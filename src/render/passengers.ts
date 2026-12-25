import type { Group } from 'three'
import { box, group, weld } from './blocks'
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
  function glance(t: number, s: Ride, level: number, warning: boolean, portrait: boolean) {
    mirror.position.x = portrait ? -0.92 : -1.38
    mirror.scale.setScalar(portrait ? 0.61 : 0.793)
    mirror.position.y = portrait ? 3.568 : 3.046
    const amused = !warning && s.route >= 2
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

export function passengers(bus: Group) {
  // Bake each row into one mesh, including both riders and their raised fists.
  const rows = [-0.49, -1.93].map((z, i) => {
    const row = group(bus, 0, 0, z)
    for (const side of [-1, 1]) {
      const x = side * 1.85
      const tone = side < 0 ? 0xb75b33 : 0xe79a60
      const coat = (side < 0 ? [0x258d80, 0xff7333] : [0xb44832, 0x5154a0])[i]
      const rider = group(row, x, 0.56 + i * 0.087, 0.16)
      rider.rotation.y = -side * 0.28
      box(rider, coat, 0, 1.14, 0, 0.68, 0.97, 0.55)
      box(rider, tone, 0, 1.85, 0.03, 0.61, 0.62, 0.61)
      box(rider, ink, 0, 2.126, 0, 0.68, 0.21, 0.7)
      box(rider, ink, 0, 1.969, -0.191, 0.68, 0.39, 0.35)
      box(rider, ink, 0, 1.709, 0.35, 0.226, 0.131, 0.047)
      box(rider, 0xfff4dc, 0, 1.747, 0.38, 0.216, 0.043, 0.021)
      for (const a of [-1, 1]) {
        box(rider, ink, a * 0.139, 1.89, 0.35, 0.069, 0.092, 0.023)
        box(rider, ink, a * 0.313, 1.89, 0.241, 0.036, 0.098, 0.065)
        box(rider, navy, a * 0.175, 0.549, 0.11, 0.313, 0.47, 0.57)
        box(rider, navy, a * 0.175, 0.037, 0.332, 0.313, 0.91, 0.26)
        box(rider, 0xe6e0cf, a * 0.175, -0.393, 0.419, 0.321, 0.19, 0.416)
        const forward = a === side
        box(
          rider,
          coat,
          a * 0.381,
          1.57,
          0.123,
          0.192,
          0.56,
          0.239,
          false,
          -a * 0.266,
          forward ? 0.93 : -0.52,
        )
        box(
          rider,
          tone,
          a * 0.434,
          1.97,
          forward ? 0.46 : -0.137,
          0.176,
          0.55,
          0.183,
          false,
          0,
          forward ? 0.41 : -0.41,
        )
        box(rider, tone, a * 0.434, 2.269, forward ? 0.56 : -0.236, 0.222, 0.23, 0.238)
      }
      weld(rider)
    }
    return row
  })
  return (t: number, s: Ride, hit: number, close: boolean) => {
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      row.visible = !close && !!(s.owned[9] || (!i && s.owned[6]))
      if (row.visible) {
        row.position.y = (0.045 + hit * 0.061) * (1 + Math.sin(t * 9 + i * 2))
        row.rotation.x = -0.074 * Math.sin(t * 6 + i)
      }
    }
  }
}
