import * as T from 'three'
import type { Duel } from '../counterplay'
import { bake, cabin, group } from './blocks'
import { interior } from './bus'
import { characters } from './characters'
import { effects, type Moment } from './effects'
import { paintPrints } from './prints'
import { journey } from '../route'
import { street } from './street'
import { banter } from '../banter'
import type { goldenEvents, Ride, yell } from '../game'
import { comic } from './comic'
import { weather } from './weather'

export const cameras = ['Aisle POV', 'Dev Cam', 'Side Cutaway', 'Hype Orbit']

export function createScene(canvas: HTMLCanvasElement, layer: HTMLCanvasElement, s: Ride, duel: Duel) {
  const context = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
  })
  if (!context) return
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: false, antialias: false })
  const scene = new T.Scene()
  const bus = group(scene)
  const road = street(scene)
  const backdrop = scene.background as T.Texture
  const trip = journey(s)
  const speech = banter()
  const { animate, heads, broken } = characters(bus, scene, speech, duel)
  const inside = interior(bus, heads[0])
  const sky = weather(bus)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const fx = effects(bus, reduced)
  bake(paintPrints())
  // All block meshes and textured panels move with their parent joints.
  scene.traverse((object) => {
    if (object instanceof T.Mesh) {
      object.updateMatrix()
      object.matrixAutoUpdate = false
      if (object.material.map) renderer.initTexture(object.material.map)
    }
  })
  const camera = new T.PerspectiveCamera(54, 1, 0.04, 80)
  const projected = new T.Vector3()
  const anchor = { x: 0, y: 0, visible: false }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    camera.aspect = w / h
    backdrop.repeat.set(Math.min(1, camera.aspect / 1.6), Math.min(1, 1.6 / camera.aspect))
    backdrop.offset.set(0.78 * (1 - backdrop.repeat.x), 0.5 * (1 - backdrop.repeat.y))
    cabin.pixelScale.value = 480 / s.resolution
    const scale = s.resolution / Math.max(w, h)
    renderer.setSize(Math.round(w * scale), Math.round(h * scale), false)
    const pixel = Math.max(1.55, Math.min(3, w / 420))
    layer.width = Math.round(w / pixel)
    layer.height = Math.round(h / pixel)
  }
  new ResizeObserver(resize).observe(canvas)
  resize()
  const bubbles = comic(layer, heads, speech)
  const moment: Moment = { t: 0, dt: 0, level: 0, hit: 0, pulse: 0, inhale: 0, mega: 0, shock: fx.shock }
  let t = 0,
    lastAspect = 0
  const from = new T.Vector3(),
    rotation = new T.Quaternion()
  const offset = new T.Vector2(),
    shift = new T.Vector2()
  let previous = -1,
    elapsed = 1,
    glide = 0.42,
    fov = 0
  return {
    resize,
    tier: speech.tier,
    mood: speech.mood,
    defend: speech.defend,
    breakMove(move: number) {
      speech.breakMove(move)
      broken(move)
      fx.reward()
    },
    yell(result: ReturnType<typeof yell>) {
      fx.yell(result.mega, !!(result.jackpot && s.encore))
      return speech.call(result)
    },
    pick(x: number, y: number, tap = false) {
      return inside.props.pick(
        camera,
        x / canvas.clientWidth,
        y / canvas.clientHeight,
        tap,
        duel.active === 1,
      )
    },
    postcard(done: BlobCallback) {
      // Read the freshly drawn frame before the browser discards its drawing buffer.
      for (const tag of fx.returns) tag.visible = false
      inside.props.frame(0, true)
      renderer.render(scene, camera)
      const photo = document.createElement('canvas')
      const scale = Math.ceil(1440 / s.resolution)
      photo.width = canvas.width * scale
      photo.height = canvas.height * scale
      const ctx = photo.getContext('2d')!
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(canvas, 0, 0, photo.width, photo.height)
      photo.toBlob(done)
    },
    reward: fx.reward,
    tease: () => fx.yell(false, false),
    anchor,
    trip,
    frame(
      dt: number,
      cam: number,
      title: boolean,
      inhale: number,
      golden: ReturnType<typeof goldenEvents>,
      echo: number,
      next: number,
      level: number,
      pulse: number,
    ) {
      const event = golden.active
      const slow = s.crash > 1.18 ? 0.3 : 1
      t += dt * slow
      const cue = title ? undefined : trip.step(dt * slow)
      if (title) level = 3
      const hit = fx.frame(t, dt, s, level, echo, cam, next, camera.position.z)
      const mega = fx.overcharge
      moment.t = t
      moment.dt = dt
      moment.level = level
      moment.hit = hit
      moment.pulse = pulse
      moment.inhale = inhale
      moment.mega = mega
      const close = title || cam === 1,
        cut = !title && cam === 2
      const force = reduced ? 0 : hit * (0.15 + level * 0.142) + mega * 0.51
      const rumble = Math.sin(t * 36) * force
      const bounce =
        Math.sin(t * 2.58) * 0.027 +
        Math.sin(t * 9) * 0.007 +
        0.067 * Math.pow(Math.max(0, Math.sin(t * 1.34)), 14)
      bus.rotation.x = reduced ? 0 : trip.dip * 0.018
      bus.position.y = bounce * trip.speed - trip.dip * 0.043 + (level >= 4 ? rumble * 0.086 : 0)
      bus.rotation.z = Math.sin(t * 1.53) * 0.01 * trip.speed + rumble * 0.009
      const view = title ? -2 : cam
      if (view !== previous) {
        from.copy(camera.position)
        rotation.copy(camera.quaternion)
        fov = camera.fov
        shift.copy(offset)
        elapsed = reduced || previous === -1 ? 1 : 0
        // Boarding flies back down the aisle; every other cut is a quick swing.
        glide = previous === -2 ? 0.78 : 0.42
        previous = view
        inside.props.pick(camera, -1, -1, false)
      }
      const aspect = camera.aspect
      const portrait = aspect < 1
      // Lift the riders clear of the yell console.
      const lift = cam === 0 ? 0 : cam === 3 ? -0.08 : cam === 1 && portrait ? -0.17 : -0.1
      offset.set(title && !portrait ? -0.434 : 0, title ? (portrait ? 0.145 : 0.035) : lift)
      const lastFov = camera.fov
      if (close) {
        camera.position.set(0.12 * Math.sin(t * 0.65), 3.26, 0.65)
        camera.lookAt(0, title ? 2.07 : 2.304, -4.3)
        const span = title ? (portrait ? 5.45 : 9.75) : 6.29
        camera.fov = T.MathUtils.radToDeg(
          2 * Math.atan(Math.max(title ? 0.43 : 0.542, span / (aspect * 10.1))),
        )
      } else if (cut) {
        const station = reduced ? 1 : 1 - trip.speed ** 2
        camera.position.set(14.3 + station * 3.4, 3.36, station * 2.51)
        camera.lookAt(0, 2.96 + station * 0.37, station * 2.51)
        camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.max(0.33, 0.64 / aspect)))
      } else if (cam === 3) {
        camera.position.set(
          1.35 * Math.sin(t * 0.52),
          2.61 + 0.32 * Math.cos(t * 0.72),
          -0.32 + 1.16 * Math.cos(t * 0.52),
        )
        camera.lookAt(0, 2.07, -4.22)
        camera.fov = portrait ? 85 : 64
      } else {
        const glance =
          portrait && !reduced ? 1 - T.MathUtils.smoothstep(Math.abs(trip.inbound + 4), 5, 21) : 0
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
      const outside = camera.position.x > 1.82
      const rear = !outside && (close || cam === 3 || camera.position.z < 3.3)
      speech.step(dt)
      if (cue === 'doors') speech.arrive(trip.stop)
      road(t, s.route, level, hit, outside, rear, trip, s.encore, pulse)
      sky(t, s.route, s.encore, outside, trip.inbound)
      inside.frame(moment, s, outside, rear, golden, portrait, trip)
      inside.props.frame(dt)
      const casual = golden.pose > 0 || (event === 2 && golden.quiet > 0.15)
      if (casual) speech.front.time = 0
      animate(moment, s, rear, casual, outside)
      const tension = reduced ? 0 : inhale ** 2
      const zoom = 1 + force * hit * (cut ? 0.034 : 0.115) + (s.crash && !cut ? 0.02 : 0) + tension * 0.086
      if (camera.zoom !== zoom || lastFov !== camera.fov || camera.aspect !== lastAspect) {
        camera.zoom = zoom
        lastAspect = camera.aspect
        camera.updateProjectionMatrix()
      }
      const shake = (level >= 4 ? force * 0.022 : force * 0.006) + tension * 0.003
      camera.projectionMatrix.elements[8] = offset.x + Math.sin(t * 84) * shake
      camera.projectionMatrix.elements[9] = offset.y + Math.cos(t * 71) * shake
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      renderer.render(scene, camera)
      bubbles(camera, rear, cam === 0)
      if (event === 0 || event === 1) {
        projected.setFromMatrixPosition(inside.eventTargets[event].matrixWorld).project(camera)
        anchor.x = (1 + projected.x) / 2
        anchor.y = (1 - projected.y) / 2
        anchor.visible =
          projected.z < 1 &&
          projected.z > 0 &&
          Math.abs(projected.x) < 1 &&
          Math.abs(projected.y) < 1 &&
          inside.eventTargets[event].visible
      }
      return cue
    },
  }
}
