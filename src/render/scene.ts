import * as T from 'three'
import type { Duel } from '../counterplay'
import type { Golden } from '../driver'
import { force, type Ride, type Yell } from '../game'
import { bake, cabin, group, texture } from './blocks'
import { interior, type Shot } from './bus'
import { characters, type Acting } from './characters'
import { effects, tierColors, type Moment } from './effects'
import { paintPrints } from './prints'
import { journey } from '../route'
import { street } from './street'
import { banter } from '../banter'
import { comic } from './comic'
import { weather } from './weather'

export const cameras = ['Aisle POV', 'Dev Cam', 'Side Cutaway', 'Hype Orbit', 'Dev’s POV']

const still = matchMedia('(prefers-reduced-motion: reduce)').matches
export const calm = (s: Ride) => still || s.calm

// One canvas, one context. The bus and the arena take turns on it.
export function createStage(canvas: HTMLCanvasElement, layer: HTMLCanvasElement, s: Ride) {
  const context = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
  })
  if (!context) return
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: false, antialias: false })
  const camera = new T.PerspectiveCamera(54, 1, 0.04, 80)
  const prints = texture(paintPrints())
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    camera.aspect = w / h
    cabin.pixelScale.value = s.dither ? 480 / s.resolution : 0
    const scale = s.resolution / Math.max(w, h)
    renderer.setSize(Math.round(w * scale), Math.round(h * scale), false)
    const pixel = Math.max(1.55, Math.min(3, w / 420))
    layer.width = Math.round(w / pixel)
    layer.height = Math.round(h / pixel)
  }
  new ResizeObserver(resize).observe(canvas)
  resize()
  return {
    canvas,
    layer,
    renderer,
    camera,
    resize,
    // A painted backdrop fills the frame at any shape.
    fit(backdrop: T.Texture) {
      backdrop.repeat.set(Math.min(1, camera.aspect / 1.6), Math.min(1, 1.6 / camera.aspect))
      backdrop.offset.set(0.78 * (1 - backdrop.repeat.x), 0.5 * (1 - backdrop.repeat.y))
    },
    // Merges a finished set, freezes it, and compiles it before anyone has to look at it.
    settle(scene: T.Scene) {
      bake(prints)
      scene.traverse((object) => {
        if (object instanceof T.Mesh) {
          object.updateMatrix()
          object.matrixAutoUpdate = false
          if (object.material.map) renderer.initTexture(object.material.map)
        }
      })
    },
    // Offsets are in half-screens. They slide the picture without moving the eye.
    draw(scene: T.Scene, x = 0, y = 0) {
      camera.projectionMatrix.elements[8] = x
      camera.projectionMatrix.elements[9] = y
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      renderer.render(scene, camera)
    },
    photo(done: BlobCallback) {
      const photo = document.createElement('canvas')
      const scale = Math.ceil(1440 / s.resolution)
      photo.width = canvas.width * scale
      photo.height = canvas.height * scale
      const ctx = photo.getContext('2d')!
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(canvas, 0, 0, photo.width, photo.height)
      photo.toBlob(done)
    },
  }
}
export type Stage = NonNullable<ReturnType<typeof createStage>>

export type Frame = {
  dt: number
  // 0 to 4 follow the camera list. The title and the cold open bring their own shots.
  cam: number
  mode: 'title' | 'intro' | 'ride'
  // Seconds into the cold open.
  at: number
  // How much of the screen the hub hides, from the right.
  cover: number
  inhale: number
  golden: Golden
  echo: number
  next: number
  tier: number
  pulse: number
  // The timed run in progress: the countdown before it, whether Dev is in it, and who has his back.
  run?: Corner
  // A slip is up. Whatever the crew is feeling can wait for you to read it.
  hold: boolean
}
export type Corner = { ready: boolean; rival: boolean; seats: number[] }
export type Feeling = 'cheer' | 'gloat' | 'freeze'
export type Bus = ReturnType<typeof createBus>

export function createBus(stage: Stage, s: Ride, duel: Pick<Duel, 'active'>) {
  const { camera, canvas } = stage
  const scene = new T.Scene()
  const bus = group(scene)
  const road = street(scene)
  const backdrop = scene.background as T.Texture
  const trip = journey(s)
  const speech = banter()
  const cast = characters(bus, scene, speech, duel)
  const inside = interior(bus, cast.heads[0])
  const sky = weather(bus)
  const fx = effects(bus, () => calm(s))
  stage.settle(scene)
  cast.dress(s.loadout)
  const projected = new T.Vector3()
  const anchor = { x: 0, y: 0, visible: false }
  const bubbles = comic(stage.layer, cast.heads, speech)
  const moment: Moment = { t: 0, dt: 0, level: 0, tier: 0, hit: 0, pulse: 0, inhale: 0, mega: 0, shock: fx.shock }
  const shot: Shot = { outside: false, rear: false, ahead: false, portrait: false }
  const emptySeats: number[] = []
  const acting: Acting = { point: 0, laugh: 0, stunned: 0, lean: 0, heat: 0, spar: 0, rival: 0, seats: emptySeats, cheer: 0, gloat: 0, freeze: 0 }
  let feeling: Feeling = 'cheer',
    felt = 0,
    stare = 0
  let t = 0,
    lastAspect = 0,
    previous = -9,
    elapsed = 1,
    glide = 0.42,
    fov = 0,
    aside = 0,
    hidden = 0
  const from = new T.Vector3(),
    rotation = new T.Quaternion()
  const offset = new T.Vector2(),
    shift = new T.Vector2()
  const wide = (half: number) => T.MathUtils.radToDeg(2 * Math.atan(half))
  const smooth = T.MathUtils.smoothstep

  // Down the aisle onto Dev, a whip back to the front seats, then over their shoulders for the answer.
  function coldOpen(at: number, portrait: boolean) {
    const push = smooth(at, 0, 0.7)
    acting.point = smooth(at, 0.35, 0.62) * (1 - smooth(at, 3.5, 3.8))
    acting.laugh = at > 1.5 ? 1 : 0
    acting.stunned = at > 2.4 && at < 4 ? 1 : 0
    acting.lean = smooth(at, 3.9, 4.35)
    if (at < 2.55) {
      const settle = 1 - (1 - push) ** 3
      camera.position.set(0.5 * (1 - settle), 3.1 - settle * 0.5, 5.6 - settle * (portrait ? 4.7 : 5) - at * 0.16)
      camera.lookAt(0, 2.02, -3.9)
      camera.fov = portrait ? wide(0.41 / camera.aspect) + (1 - settle) * 8 : 62 - settle * 12
      return 0
    }
    camera.position.set(Math.sin(at * 0.7) * 0.06, 3.1, -2.9 + smooth(at, 3.9, 4.6) * 0.5)
    camera.lookAt(0, 1.5, 2.6)
    camera.fov = portrait ? wide(0.52 / camera.aspect) : 42
    return 1
  }

  return {
    trip,
    anchor,
    speech,
    dress: () => cast.dress(s.loadout),
    resume: road.refresh,
    breakMove(move: number) {
      speech.breakMove(move)
      cast.broken(move)
      fx.reward()
    },
    yell(result: Yell) {
      fx.yell(result.mega, !!(result.jackpot && s.encore))
      return speech.call(result)
    },
    // How everyone takes a win, a loss or a warning.
    react(how: Feeling, seconds: number) {
      feeling = how
      felt = seconds
    },
    // A silent wave down the aisle, for the title and the cold open.
    ripple: (mega = false) => fx.yell(mega, false),
    pick(x: number, y: number, tap = false) {
      return inside.props.pick(camera, x / canvas.clientWidth, y / canvas.clientHeight, tap, duel.active === 1)
    },
    postcard(done: BlobCallback) {
      // Read the freshly drawn frame before the browser discards its drawing buffer.
      for (const tag of fx.returns) tag.visible = false
      inside.props.frame(0, true)
      stage.renderer.render(scene, camera)
      stage.photo(done)
    },
    reward: fx.reward,
    frame({ dt, cam, mode, at, cover, inhale, golden, echo, next, tier, pulse, run, hold }: Frame) {
      const event = golden.active
      const slow = s.crash > 1.18 ? 0.3 : 1
      const title = mode === 'title'
      t += dt * slow
      const cue = mode === 'ride' ? trip.step(dt * slow) : undefined
      if (mode === 'title') tier = 3
      const reduced = calm(s)
      const level = force(tier)
      const hit = fx.frame(t, dt, s, level, tierColors[tier], echo, cam, next, camera.position.z)
      const mega = fx.overcharge
      Object.assign(moment, { t, dt, level, tier, hit, pulse, inhale, mega })
      acting.point = acting.laugh = acting.stunned = acting.lean = 0
      if (!hold) felt = Math.max(0, felt - dt)
      stare = T.MathUtils.clamp(stare + (run?.ready ? dt : -dt) * 4, 0, 1)
      const riding = mode === 'ride'
      acting.heat = !riding || run ? 0 : event === 2 ? 4 : golden.heat
      acting.spar = Number(riding && !!run)
      acting.rival = Number(riding && !!run?.rival)
      acting.seats = run?.seats ?? emptySeats
      acting.cheer = acting.freeze = 0
      // Kicked off the mic for the ride, the front row sits in it. Dev does not hide how he feels.
      acting.gloat = Number(riding && s.silent > 0)
      if (felt > 0) acting[feeling] = 1
      const close = title || (mode === 'ride' && cam === 1),
        cut = mode === 'ride' && cam === 2,
        ahead = mode === 'ride' && cam === 4
      const strength = reduced ? 0 : (hit * (0.15 + level * 0.142) + mega * 0.51) * (s.shake / 100)
      const rumble = Math.sin(t * 36) * strength
      const bounce =
        Math.sin(t * 2.58) * 0.027 + Math.sin(t * 9) * 0.007 + 0.067 * Math.pow(Math.max(0, Math.sin(t * 1.34)), 14)
      bus.rotation.x = reduced ? 0 : trip.dip * 0.018
      bus.position.y = bounce * trip.speed - trip.dip * 0.043 + (level >= 4 ? rumble * 0.086 : 0)
      bus.rotation.z = Math.sin(t * 1.53) * 0.01 * trip.speed + rumble * 0.009
      const aspect = camera.aspect
      const portrait = aspect < 1
      const view = title ? -2 : mode === 'intro' ? (at < 2.55 ? -3 : -4) : cam
      if (view !== previous) {
        from.copy(camera.position)
        rotation.copy(camera.quaternion)
        fov = camera.fov
        shift.copy(offset)
        elapsed = reduced || previous === -9 || view === -3 ? 1 : 0
        // The whip pan is quick, boarding flies the length of the aisle, every other cut swings.
        glide = view === -4 ? 0.24 : previous === -4 ? 0.62 : previous === -2 ? 0.78 : 0.42
        previous = view
        inside.props.pick(camera, -1, -1, false)
      }
      // Lift the riders clear of the yell console.
      const lift = cam === 0 ? 0 : portrait ? (cam === 3 ? -0.18 : -0.14) : -0.1
      offset.set(title && !portrait ? -0.434 : 0, title ? (portrait ? 0.32 - aspect * 0.96 : 0.035) : mode === 'intro' ? 0 : lift)
      const lastFov = camera.fov
      if (riding) acting.lean = smooth(stare, 0, 1)
      if (mode === 'intro') {
        shot.ahead = coldOpen(at, portrait) > 0
      } else if (close) {
        camera.position.set(0.12 * Math.sin(t * 0.65), 3.26, 0.65)
        camera.lookAt(0, title ? 2.07 : 2.304, -4.3)
        const span = title ? (portrait ? 6.15 : 9.75) : 6.29
        camera.fov = wide(Math.max(title ? 0.43 : 0.542, span / (aspect * 10.1)))
      } else if (cut) {
        const station = reduced ? 1 : 1 - trip.speed ** 2
        camera.position.set(14.3 + station * 3.4, 3.36, station * 2.51)
        camera.lookAt(0, 2.96 + station * 0.37, station * 2.51)
        camera.fov = wide(Math.max(0.33, 0.64 / aspect))
      } else if (cam === 3) {
        camera.position.set(1.35 * Math.sin(t * 0.52), 2.61 + 0.32 * Math.cos(t * 0.72), -0.32 + 1.16 * Math.cos(t * 0.52))
        camera.lookAt(0, 2.07, -4.22)
        camera.fov = portrait ? wide(0.6 / aspect) : 64
      } else if (ahead) {
        camera.position.set(0.09 * Math.sin(t * 0.8), 3.12, -3)
        camera.lookAt(0, portrait ? 1.41 : 1.53, 3)
        camera.fov = portrait ? wide(0.5 / aspect) : Math.max(46, 66 / aspect)
      } else {
        const glance = portrait && !reduced ? 1 - smooth(Math.abs(trip.inbound + 4), 5, 21) : 0
        camera.position.set(0.049 * Math.sin(t * 1.58) - 1.43 * glance, 2.742 + 0.12 * glance, 6.255)
        camera.lookAt(-2.35 * glance, 1.937, -3.55)
        camera.fov = portrait ? 91 : Math.max(55, 82 / aspect)
      }
      if (elapsed < 1) {
        elapsed = Math.min(1, elapsed + dt / glide)
        const weight = (1 - elapsed) ** 3
        camera.position.lerp(from, weight)
        camera.quaternion.slerp(rotation, weight)
        camera.fov += (fov - camera.fov) * weight
        offset.lerp(shift, weight)
      }
      // With the hub open, the picture slides over to the strip you can still see.
      aside = reduced ? Number(cover > 0) : T.MathUtils.clamp(aside + (cover > 0 ? dt : -dt) * 5, 0, 1)
      if (cover) hidden = cover
      offset.x += (hidden - offset.x) * smooth(aside, 0, 1)
      shot.portrait = portrait
      shot.outside = camera.position.x > 1.82
      if (mode !== 'intro') shot.ahead = !shot.outside && ahead && camera.position.z < 2.6
      shot.rear = !shot.outside && !shot.ahead && (close || cam === 3 || camera.position.z < 3.3)
      speech.step(dt)
      if (cue === 'doors') speech.arrive(trip.stop)
      const thunder = road.frame(t, dt, s.route, level, hit, shot, trip, s.encore, pulse)
      stage.fit(backdrop)
      sky(t, s.route, s.encore, shot.outside, trip.inbound)
      inside.frame(moment, s, shot, golden, trip)
      inside.props.frame(dt)
      const casual = mode === 'ride' && (golden.pose > 0 || (event === 2 && golden.quiet > 0.15))
      if (casual) speech.front.time = 0
      cast.animate(moment, s, shot, casual, acting)
      const tension = reduced ? 0 : inhale ** 2
      const shout = mode === 'intro' && !reduced ? smooth(at, 0.7, 0.8) * (1 - smooth(at, 1.5, 2.1)) : 0
      const zoom = 1 + strength * hit * (cut ? 0.034 : 0.115) + (s.crash && !cut ? 0.02 : 0) + tension * 0.086 + (reduced || cut ? 0 : 0.07 * smooth(stare, 0, 1))
      if (camera.zoom !== zoom || lastFov !== camera.fov || camera.aspect !== lastAspect) {
        camera.zoom = zoom
        lastAspect = camera.aspect
        camera.updateProjectionMatrix()
      }
      const shake = (level >= 4 ? strength * 0.022 : strength * 0.006) + tension * 0.003 + (shout * 0.022 * s.shake) / 100
      stage.draw(scene, offset.x + Math.sin(t * 84) * shake, offset.y + Math.cos(t * 71) * shake)
      bubbles(camera, shot, mode === 'ride' && cam === 0)
      if (event === 0 || event === 1) {
        const target = inside.eventTargets[event]
        projected.setFromMatrixPosition(target.matrixWorld).project(camera)
        anchor.x = (1 + projected.x) / 2
        anchor.y = (1 - projected.y) / 2
        anchor.visible =
          projected.z < 1 && projected.z > 0 && Math.abs(projected.x) < 1 && Math.abs(projected.y) < 1 && target.visible
      }
      return { cue, thunder }
    },
  }
}
