import * as T from 'three'
import { bake, group } from './blocks'
import { interior } from './bus'
import { characters } from './characters'
import { effects } from './effects'
import { journey } from './route'
import { street } from './street'
import type { Ride } from '../game'

export const cameras = ['Aisle POV', 'Dev Cam', 'Side Cutaway', 'Hype Orbit']

export function createScene(canvas: HTMLCanvasElement, s: Ride) {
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
  const trip = journey()
  const inside = interior(bus)
  const animate = characters(bus, scene)
  const fx = effects(bus)
  bake()
  // All block meshes and textured panels move with their parent joints.
  scene.traverse((object) => {
    if (object instanceof T.Mesh) {
      object.updateMatrix()
      object.matrixAutoUpdate = false
    }
  })
  const camera = new T.PerspectiveCamera(54, 1, 0.04, 80)
  const projected = new T.Vector3()
  const anchor = { x: 0, y: 0, visible: false }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    camera.aspect = w / h
    const scale = s.resolution / Math.max(w, h)
    renderer.setSize(Math.round(w * scale), Math.round(h * scale), false)
  }
  new ResizeObserver(resize).observe(canvas)
  resize()
  let t = 0,
    lastAspect = 0
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  return {
    resize,
    yell: fx.yell,
    reward: fx.reward,
    anchor,
    trip,
    frame(
      dt: number,
      cam: number,
      title: boolean,
      inhale: number,
      event: number,
      remaining: number,
      echo: number,
      next: number,
      level: number,
    ) {
      const slow = s.crash > 1.18 ? 0.3 : 1
      t += dt * slow
      const cue = title ? undefined : trip.step(dt * slow)
      const hit = fx.frame(t, dt, s, level, echo, cam, next)
      const mega = fx.overcharge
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
      road(t, s.route, level, hit, cut, close, trip)
      inside.frame(t, s, level, hit, cut, close, event, remaining, camera.aspect < 1, trip, mega)
      animate(t, s, level, hit, inhale, mega, close)
      const aspect = camera.aspect
      const portrait = aspect < 1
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
        camera.lookAt(0, 2.23 + station * 0.19, station * 2.51)
        camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.max(0.33, 0.7 / aspect)))
      } else if (cam === 3) {
        camera.position.set(
          1.53 * Math.sin(t * 0.52),
          2.44 + 0.43 * Math.cos(t * 0.72),
          -0.69 + 1.4 * Math.cos(t * 0.52),
        )
        camera.lookAt(0, 2.07, -4.22)
        camera.fov = portrait ? 85 : 64
      } else {
        camera.position.set(0.049 * Math.sin(t * 1.58), 2.742, 6.255)
        camera.lookAt(0, 1.937, -3.55)
        camera.fov = portrait ? 91 : Math.max(55, 82 / aspect)
      }
      const tension = reduced ? 0 : inhale ** 2
      const zoom = 1 + force * (cut ? 0.025 : 0.087) + (s.crash && !cut ? 0.02 : 0) + tension * 0.086
      if (camera.zoom !== zoom || lastFov !== camera.fov || camera.aspect !== lastAspect) {
        camera.zoom = zoom
        lastAspect = camera.aspect
        camera.updateProjectionMatrix()
      }
      const shake = (level >= 4 ? force * 0.022 : force * 0.006) + tension * 0.003
      camera.projectionMatrix.elements[8] = title && !portrait ? -0.434 : Math.sin(t * 84) * shake
      camera.projectionMatrix.elements[9] = title ? (portrait ? 0.145 : 0.035) : Math.cos(t * 71) * shake
      renderer.render(scene, camera)
      if (event >= 0) {
        projected.setFromMatrixPosition(inside.eventTargets[event].matrixWorld).project(camera)
        anchor.x = (1 + projected.x) / 2
        anchor.y = (1 - projected.y) / 2
        anchor.visible =
          projected.z < 1 &&
          projected.z > 0 &&
          Math.abs(projected.x) < 1 &&
          Math.abs(projected.y) < 1 &&
          (!(cut || close) || event !== 2)
      }
      return cue
    },
  }
}
