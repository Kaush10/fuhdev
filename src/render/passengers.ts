import type { Group } from 'three'
import { box, group } from './blocks'
import type { Ride } from '../game'

const navy = 0x142749,
  ink = 0x1a1426,
  skin = 0xb86a42

export function rearview(roof: Group) {
  const mirror = group(roof, -1.27, 3.046, 3.147)
  mirror.rotation.y = 0.411
  box(mirror, navy, 0, 0.397, 0, 0.061, 0.785, 0.084)
  box(mirror, 0x0b132b, 0, 0, 0, 1.04, 0.59, 0.082)
  box(mirror, 0x98cfe3, 0, 0, 0.048, 0.96, 0.51, 0.023, true)
  for (const side of [-1, 1]) {
    box(mirror, 0x45628a, side * 0.381, 0, 0.074, 0.058, 0.503, 0.015, true)
    box(mirror, 0x2055a2, side * 0.159, -0.211, 0.082, 0.29, 0.096, 0.022, true)
  }
  const head = group(mirror, 0, 0, 0.106)
  box(head, skin, 0, 0, 0, 0.474, 0.373, 0.105, true)
  box(head, 0xa55537, 0, -0.157, 0, 0.361, 0.116, 0.111, true)
  box(head, 0xef9759, 0, -0.052, 0.068, 0.064, 0.052, 0.055, true)
  box(head, navy, 0, 0.179, 0.012, 0.507, 0.131, 0.162, true)
  box(head, 0x2464ae, 0, 0.127, 0.09, 0.563, 0.045, 0.086, true)
  box(head, 0xffcb34, 0, 0.194, 0.098, 0.087, 0.047, 0.018, true)
  const smile = group(head, 0, -0.136, 0.068)
  box(smile, 0xfff4dc, 0, 0, 0, 0.129, 0.037, 0.014, true)
  const eyes = group(head, 0, 0.001, 0.061)
  const pupils = group(eyes)
  const brows = [-1, 1].map((side) => {
    box(head, 0xe68b52, side * 0.254, -0.036, 0, 0.053, 0.089, 0.061, true)
    box(head, ink, side * 0.062, -0.101, 0.073, 0.139, 0.044, 0.029, true, -side * 0.11)
    const brow = group(head, side * 0.108, 0.071, 0.081)
    box(brow, ink, 0, 0, 0, 0.156, 0.032, 0.018, true)
    box(eyes, 0xfff7dc, side * 0.106, 0, 0, 0.135, 0.069, 0.019, true)
    box(pupils, ink, side * 0.106, 0, 0.017, 0.054, 0.073, 0.018, true)
    return brow
  })
  const alert = group(mirror)
  box(alert, 0xffce1e, 0, 0, -0.05, 1.114, 0.667, 0.045, true)
  function glance(t: number, s: Ride, level: number, warning: boolean, portrait: boolean, pulse: number) {
    mirror.position.x = portrait ? -0.92 : -1.38
    mirror.scale.setScalar(portrait ? 0.61 : 0.793)
    mirror.position.y = portrait ? 3.568 : 3.046
    const amused = !warning && (s.route >= 2 || s.encore > 0)
    head.position.y = s.encore ? 0.042 - 0.084 * pulse : 0
    const squint = !warning && !amused && level >= 1
    alert.visible = warning
    smile.visible = amused
    head.rotation.y = warning ? 0.304 : amused ? 0.29 * Math.sin(t * 7) : Math.sin(t) * 0.056
    head.rotation.z = amused ? Math.sin(t * 7) * 0.091 : warning ? -0.083 : 0
    pupils.position.x = warning ? 0.041 : squint ? -0.029 : 0.02 * Math.sin(t)
    eyes.scale.y = t % 3.74 < 0.108 ? 0.12 : squint ? 0.46 : 1
    brows[0].rotation.z = warning ? -0.38 : squint ? -0.19 : 0
    brows[1].rotation.z = -brows[0].rotation.z
    brows[0].position.y = warning ? 0.093 : 0.071
  }
  return { mirror, glance }
}
