import * as T from 'three'
import { box, canvas, group, panel } from './blocks'
import { center, measure } from './glyphs'

const navy = 0x243550,
  orange = 0xff6522

export function sign(parent: T.Group, words: string, x: number, y: number, z: number, width: number, bg: string, yaw = x === 0 ? 0 : Math.PI / 2, ink = '#fff4cf') {
  const w = Math.max(74, measure(words) + 9)
  const c = canvas(w, Math.round(w * 0.15))
  c.fillStyle = bg
  c.fillRect(0, 0, w, c.canvas.height)
  center(c, words, w / 2, Math.round((c.canvas.height - 7) / 2), ink)
  panel(parent, c, width, width * 0.15, x, y, z, true).rotation.y = yaw
}

// A whole MTD bus from outside, nose toward +z. Riders board on its right, the −x side.
export function coach(parent: T.Object3D) {
  const g = group(parent)
  box(g, 0xe2f3ff, 0, 1.09, 0, 2.93, 3.95, 11.83)
  box(g, 0xf6fbff, 0, 3.1, 0, 2.7, 0.14, 11.5)
  box(g, 0x1155a9, 0, 0.26, 0, 3.02, 1.7, 11.94)
  box(g, 0x0c1328, 0, -0.62, 0, 2.8, 0.3, 11.6)
  box(g, navy, 0, 1.62, 5.94, 2.82, 2.35, 0.22)
  box(g, 0xcfdcea, 0, 3.28, -2.2, 1.7, 0.34, 2.6)
  box(g, 0x9fb2c8, 0, 3.28, 2.4, 1.3, 0.26, 1.3)
  for (const side of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      // The front bay on the right is the door.
      if (side < 0 && i === 2) continue
      const z = 2.32 * i
      box(g, 0x10264f, side * 1.486, 1.94, z, 0.104, 1.61, 2.203)
      box(g, 0x5195b2, side * 1.55, 2.242, z, 0.067, 0.762, 2.032, true)
      box(g, 0xffd98a, side * 1.55, 1.52, z, 0.06, 0.6, 2.032, true)
      box(g, 0xffbc3c, side * 1.551, 2.532, z, 0.082, 0.088, 2.066, true)
      for (let k = 0; k < 3; k++)
        if ((i + k + side) % 3) {
          box(g, 0x2a2140, side * 1.585, 1.62, z + k * 0.62 - 0.62, 0.03, 0.42, 0.36)
          box(g, [0x8a5136, 0xd9946a, 0xf0bd92][(k + i + 4) % 3], side * 1.59, 1.93, z + k * 0.62 - 0.62, 0.03, 0.25, 0.27)
        }
    }
    box(g, orange, side * 1.52, 0.831, 0, 0.081, 0.228, 11.94, true)
    box(g, 0x465e83, side * 0.688, 1.42, 6.07, 1.287, 1.62, 0.084)
    box(g, 0x7fc4e6, side * 0.72, 1.75, 6.118, 1.05, 0.5, 0.02, true)
    box(g, 0xffffbd, side * 1.072, 0.347, 6.08, 0.542, 0.312, 0.17, true)
    box(g, 0xff9c2a, side * 1.3, 0.02, 6.08, 0.24, 0.13, 0.1, true)
    box(g, 0xff2f2f, side * 1.2, 0.35, -5.98, 0.36, 0.4, 0.08, true)
    for (const z of [-3.924, 3.4]) {
      box(g, navy, side * 1.5, -0.45, z, 0.22, 1.35, 1.56)
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 4
        box(g, 0x0c1024, side * 1.56, -0.58, z, 0.26, 1.16, 0.5, false, 0, a)
        box(g, 0x9fbddc, side * 1.67, -0.58, z, 0.08, 0.6, 0.28, false, 0, a)
      }
      box(g, 0x33415f, side * 1.72, -0.58, z, 0.05, 0.18, 0.18)
    }
    box(g, 0x0c1024, side * 1.66, 2.3, 5.9, 0.24, 0.62, 0.12)
  }
  box(g, 0x0c1328, 0, -0.42, 6.03, 2.5, 0.42, 0.1)
  box(g, 0xd8e2ee, 0, -0.42, 6.1, 1.1, 0.24, 0.02)
  sign(g, 'MTD  •  22', 1.599, 1.2, 0, 3.2, '#164ea1')
  sign(g, '22 ILLINI', 0, 2.745, 6.081, 2.5, '#170b0b', 0, '#ffb52b')
  return g
}
