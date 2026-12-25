import * as T from 'three'
import { box, group } from './blocks'
import type { Toy } from '../driver'

type Target = Toy | 'dev'

export function toys(cord: T.Group, speaker: T.Group, mirror: T.Group, dev: T.Group) {
  const ray = new T.Raycaster()
  const pointer = new T.Vector2()
  const local = new T.Ray()
  const inverse = new T.Matrix4()
  const point = new T.Vector3()
  let hover: Target | undefined
  let touched: Target | undefined,
    flash = 0
  function target(name: Target, root: T.Group, w: number, h: number, z: number) {
    const corners = group(root, 0, 0, z)
    for (const x of [-1, 1])
      for (const y of [-1, 1]) {
        box(corners, 0xfffdb0, x * (w - 0.05), y * h, 0, 0.14, 0.038, 0.032, true)
        box(corners, 0xffffff, x * w, y * (h - 0.05), 0, 0.038, 0.14, 0.032, true)
      }
    const bounds = new T.Box3(
      new T.Vector3(-w, name === 'dev' ? -1.23 : -h, name === 'dev' ? -0.4 : -0.1),
      new T.Vector3(w, h, z),
    )
    return { name, root, bounds, corners }
  }
  const all = [
    target('dev', dev, 0.716, 0.57, 0.53),
    target('mirror', mirror, 0.59, 0.36, 0.24),
    target('cord', cord, 0.34, 0.3, 0.1),
    target('speaker', speaker, 0.31, 0.31, 0.21),
  ]
  return {
    pick(camera: T.PerspectiveCamera, x: number, y: number, tap: boolean, calling = false) {
      hover = undefined
      if (x < 0) return
      pointer.set(x * 2 - 1, 1 - y * 2)
      ray.setFromCamera(pointer, camera)
      let nearest = camera.far ** 2
      for (const { root, bounds, name } of all) {
        if (name === 'dev' && !calling) continue
        if (!root.visible || !root.parent!.visible) continue
        local.copy(ray.ray).applyMatrix4(inverse.copy(root.matrixWorld).invert())
        if (!local.intersectBox(bounds, point)) continue
        const d = point.applyMatrix4(root.matrixWorld).distanceToSquared(ray.ray.origin)
        if (d < nearest) {
          nearest = d
          hover = name
        }
      }
      if (tap) {
        touched = hover
        hover = undefined
        flash = 0.45
        return touched
      }
      return hover
    },
    frame(dt: number, postcard = false) {
      flash -= dt
      for (const prop of all)
        prop.corners.visible = !postcard && (prop.name === hover || (prop.name === touched && flash > 0))
    },
  }
}
