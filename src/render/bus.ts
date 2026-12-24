import * as T from 'three'
import { box, canvas, group, panel } from './blocks'
import { routes } from '../data/economy'
import type { Ride } from '../game'

const navy = 0x142749,
  steel = 0xa2c5d9,
  gold = 0xffb314,
  shell = 0xe1e6e9
const stops = ['GREEN & WRIGHT', 'ILLINI UNION', 'TRANSIT PLAZA', 'PAR / FAR']

function seat(parent: T.Group, x: number, y: number, z: number, angle: number) {
  const g = group(parent, x, y, z)
  g.rotation.y = angle
  box(g, navy, 0, 0.275, 0, 0.82, 0.52, 0.61)
  box(g, 0x1256a3, 0, 0.511, 0.01, 1.04, 0.23, 0.96)
  box(g, 0x227dd5, 0, 0.6, 0.01, 0.93, 0.115, 0.93)
  box(g, 0x1a488d, 0, 1, -0.44, 1.04, 1.14, 0.169, false, 0, -0.074)
  box(g, 0x1476d0, 0, 1.065, -0.347, 0.93, 0.85, 0.134)
  box(g, 0x1a65c3, 0, 1.049, -0.531, 0.91, 0.87, 0.05)
  for (const side of [-1, 1]) {
    box(g, 0x2fa1ed, side * 0.48, 1.098, -0.427, 0.075, 0.91, 0.193)
    box(g, gold, side * 0.38, 1.618, -0.455, 0.09, 0.173, 0.112)
  }
  box(g, gold, 0, 1.714, -0.455, 0.84, 0.086, 0.112)
  for (let k = 0; k < 6; k++) {
    for (const side of [-1, 1]) {
      box(
        g,
        k % 2 ? 0x108bbf : 0x379ae0,
        (k - 2.5) * 0.134,
        1.09,
        side > 0 ? -0.273 : -0.562,
        0.043,
        0.6,
        0.02,
        false,
        0.15,
      )
    }
  }
}

function placard(parent: T.Group, text: string, bg: string, x: number, z: number) {
  const c = canvas(128, 24)
  c.fillStyle = bg
  c.fillRect(0, 0, 128, 24)
  c.fillStyle = '#fff6de'
  c.font = 'bold 16px monospace'
  c.textAlign = 'center'
  c.fillText(text, 64, 18)
  panel(parent, c, 2.1, 0.39, x, 3.275, z, true).rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2
}

export function interior(bus: T.Group) {
  const seats = group(bus),
    roof = group(bus),
    far = group(bus),
    near = group(bus)
  const rails = group(roof),
    light = group(roof),
    pa = group(roof),
    speaker = group(far)
  const straps: T.Group[] = []
  box(bus, 0x2e415b, 0, -0.095, 0, 5.2, 0.18, 13)
  for (let i = -16; i <= 16; i++) box(bus, i % 2 ? 0x4c6274 : 0x344967, i * 0.15, 0.01, 0, 0.072, 0.02, 13)
  for (const side of [-1, 1]) {
    box(bus, gold, side * 0.694, 0.023, 0, 0.044, 0.02, 12)
    const wall = side === 1 ? near : far
    box(wall, 0x22669c, side * 2.52, 0.46, 0, 0.2, 0.92, 13)
    box(wall, navy, side * 2.5, 0.979, 0, 0.18, 0.15, 13)
    box(wall, 0xff6918, side * 2.42, 0.84, 0, 0.09, 0.082, 13)
    box(wall, 0x55ad7b, side * 2.42, 0.72, 0, 0.09, 0.063, 13)
    box(wall, navy, side * 2.48, 2.92, 0, 0.17, 0.14, 13)
    box(wall, shell, side * 2.397, 3.36, 0, 0.364, 0.78, 13)
    box(wall, 0x1963ac, side * 2.214, 3.004, 0, 0.062, 0.091, 13)
    for (let i = -2; i <= 2; i++) {
      const z = i * 2.58
      placard(
        wall,
        ['RIDE MTD', 'GO ILLINI!', '22  /  MTD', 'NO YELLING', 'GREEN ST'][i + 2],
        ['#0754af', '#df4216', '#0c875c', '#bd281e', '#0450ac'][i + 2],
        side * 2.2,
        z,
      )
      box(wall, navy, side * 2.5, 1.94, z - 1.25, 0.16, 1.97, 0.168)
      box(wall, steel, side * 2.4, 1.94, z - 1.25, 0.036, 1.96, 0.06)
      box(wall, navy, side * 2.5, 2.57, z, 0.072, 0.062, 2.58)
      box(wall, gold, side * 2.317, 2.05, z - 1.25, 0.184, 0.159, 0.112)
    }
    box(wall, 0xffde16, side * 2.234, 2.05, 0, 0.042, 0.045, 13, true)
    for (const z of [-2.46, 0.49, 4.22]) {
      const pole = side * (z < -2 ? 2.19 : 1.98)
      box(wall, steel, pole, 1.91, z, 0.083, 3.82, 0.087)
      box(wall, 0xf1ffff, pole - side * 0.04, 1.91, z + 0.037, 0.025, 3.78, 0.012, true)
      box(wall, navy, pole, 1.28, z, 0.139, 0.32, 0.14)
      box(wall, 0xf85822, pole, 1.28, z + 0.078, 0.085, 0.123, 0.054)
    }
    for (const x of [0.46, 1.71]) {
      box(roof, 0x6d899e, side * x, 3.816, 0, 0.042, 0.07, 13)
    }
    box(rails, steel, side * 1.21, 3.416, 0, 0.079, 0.077, 12.9)
    for (let i = 0; i < 7; i++) {
      const z = i * 1.443 - 3.82
      box(rails, steel, side * 1.21, 3.607, z, 0.047, 0.384, 0.06)
      if (i < 2 || (side < 0 && i === 5)) continue
      const strap = group(rails, side * 1.21, 3.416, z)
      straps.push(strap)
      box(strap, navy, 0, -0.042, 0, 0.113, 0.203, 0.105)
      box(strap, gold, 0, -0.157, 0, 0.105, 0.126, 0.093)
      for (const a of [-1, 1]) box(strap, gold, 0.074 * a, -0.27, 0, 0.062, 0.247, 0.078, false, 0.41 * a)
      box(strap, 0xffc11b, 0, -0.394, 0, 0.301, 0.067, 0.082)
    }
    for (const z of [-4.62, -1.55, 1.55, 4.62]) {
      box(roof, 0x5b788d, side * 0.88, 3.767, z, 0.497, 0.11, 2.89)
      for (const d of [-0.09, 0.09])
        box(
          light,
          0xfffbdb,
          side * 0.88 + d,
          3.691,
          z + (z > 0 && z < 2 ? 0.19 : 0),
          0.125,
          0.069,
          z > 0 && z < 2 ? 2.28 : 2.66,
          true,
        )
      box(roof, navy, side * 1.94, 3.736, z, 0.4, 0.12, 0.4)
      for (let j = -2; j <= 2; j++) box(pa, 0xffbe3e, side * 1.94, 3.667, z + j * 0.062, 0.295, 0.033, 0.027, true)
    }
    seat(wall, side * 1.88, 0, -0.49, 0)
    seat(wall, side * 1.88, 0, -1.93, 0)
    seat(seats, side * 1.15, 0, 1.41, Math.PI + side * 0.42)
    seat(seats, side * 1.46, 0, 3, Math.PI + side * 0.59)
  }
  box(roof, 0xb3c9d6, 0, 3.944, 0, 5.17, 0.235, 13)
  box(bus, 0x305175, 0, 0.405, -5.44, 5.12, 0.8, 2.09)
  box(bus, navy, 0, 1.11, -6.36, 5.1, 2.28, 0.22)
  box(bus, navy, 0, 3.71, -6.36, 5.1, 0.43, 0.22)
  for (const side of [-1, 1]) {
    box(bus, navy, side * 2.36, 2.77, -6.36, 0.45, 1.62, 0.22)
    box(bus, steel, side * 1.19, 2.86, -6.36, 0.055, 1.42, 0.22)
    for (const x of [0.6, 1.84]) seat(bus, side * x, side < 0 && x === 0.6 ? 0.98 : 0.92, -5, -side * 0.083)
  }
  for (const x of [-1.28, 0, 1.28]) seat(bus, x, 0, -3.63, -x * 0.09)
  box(far, navy, -1.91, 1.48, 5.08, 1.32, 2.91, 0.155)
  box(far, 0x5583a3, -1.91, 2.06, 4.991, 1.14, 1.37, 0.041)
  box(speaker, 0x141933, -1.98, 2.21, 0.49, 0.33, 0.485, 0.27)
  box(speaker, 0xff441d, -1.98, 2.21, 0.64, 0.148, 0.123, 0.035, true)
  const mirror = group(roof, -1.133, 3.016, 3.245)
  mirror.rotation.y = 0.42
  mirror.scale.setScalar(0.79)
  box(mirror, navy, 0, 0.53, 0, 0.061, 0.96, 0.07)
  box(mirror, navy, 0, 0, 0, 0.84, 0.32, 0.094)
  box(mirror, 0x819ab2, 0, 0, 0.052, 0.76, 0.247, 0.027)
  const eyes = group(mirror)
  for (const x of [-0.16, 0.16]) {
    box(mirror, 0xffefcf, x, 0.005, 0.074, 0.16, 0.084, 0.025)
    box(eyes, navy, x, 0.005, 0.092, 0.062, 0.088, 0.016)
  }
  const chassis = group(bus)
  box(chassis, 0x144699, 0, -0.41, 0, 5.1, 0.73, 13)
  box(chassis, 0x249aff, 2.56, -0.26, 0, 0.04, 0.33, 13)
  box(chassis, 0xff7826, 2.56, -0.52, 0, 0.04, 0.11, 13, true)
  box(chassis, shell, 0, 4.02, 0, 5.1, 0.26, 13)
  box(chassis, 0x1160a8, 2.56, 3.91, 0, 0.05, 0.17, 13)
  for (const side of [-1, 1]) {
    box(chassis, 0x164898, 2.47, 1.99, side * 6.43, 0.18, 3.99, 0.17)
    box(chassis, side < 0 ? 0xff4225 : 0xffeeaa, 2.59, -0.24, side * 6.2, 0.07, 0.22, 0.39, true)
    for (let j = 0; j < 8; j++) {
      box(chassis, 0x0c1226, 2.48, -0.66, side * 4.38, 0.49, 0.44, 1.28, false, 0, (j * Math.PI) / 8)
      box(chassis, 0x657497, 2.75, -0.66, side * 4.38, 0.12, 0.28, 0.74, false, 0, (j * Math.PI) / 8)
    }
    box(chassis, 0x263458, 2.84, -0.66, side * 4.38, 0.09, 0.28, 0.28)
  }
  const marquee = group(roof, 0, 3.441, -0.55)
  box(marquee, 0x13223b, 0, 0, 0, 2.92, 0.438, 0.172)
  const sign = canvas(256, 30)
  const led = panel(marquee, sign, 2.77, 0.359, 0, 0, 0.091, true)
  let last = ''
  return (t: number, s: Ride, level: number, hit: number, cut: boolean, close: boolean) => {
    chassis.visible = cut
    roof.visible = near.visible = !cut
    rails.visible = marquee.visible = !close
    light.visible = level < 3 || hit < 0.15 || Math.sin(t * 37) > -0.38
    pa.visible = !!s.owned[8]
    speaker.visible = !!s.owned[4]
    const rattle = level >= 3 ? hit * Math.sin(t * 68) * 0.031 : 0
    near.position.x = rattle
    far.position.x = -rattle
    eyes.position.x = level ? -0.04 : 0.043 * Math.sin(t)
    straps.forEach((strap, i) => {
      const swing = 0.063 * Math.sin(t * 3 + i / 4) + (level >= 2 ? hit * 0.73 * Math.sin(t * 17 - i) : 0)
      strap.rotation.x = swing
      strap.rotation.z = swing * 0.71
    })
    const glitch = level >= 4 && (hit > 0.08 || Math.sin(t * 3) > 0)
    const label = glitch ? 'FUH YOU DEV' : routes[s.route].line + ' · ' + stops[Math.floor(t / 7) % stops.length]
    const scroll = glitch ? 0 : Math.floor(Math.max(0, (t % 7) - 4.7) * 112)
    if (last !== label + scroll) {
      last = label + scroll
      sign.fillStyle = '#180f1a'
      sign.fillRect(0, 0, 256, 30)
      sign.font = 'bold 15px monospace'
      sign.textAlign = 'center'
      sign.fillStyle = glitch ? '#ff4219' : '#ffb42a'
      for (const x of [128, 384]) sign.fillText(label, x - scroll, 21)
      sign.fillStyle = '#120b153f'
      for (let x = 0; x < 256; x += 3) sign.fillRect(x, 0, 1, 30)
      led.material.map!.needsUpdate = true
    }
  }
}
