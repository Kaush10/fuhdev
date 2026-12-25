import type { Group } from 'three'
import { box, group, weld } from './blocks'
import type { Ride } from '../game'

const ink = 0x121b38,
  gold = 0xffc423,
  orange = 0xff6a1c,
  blue = 0x2461c9

function drum(parent: Group, color: number, x: number, y: number, z: number, size: number) {
  const g = group(parent, x, y, z)
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 4
    const tilt = group(g)
    tilt.rotation.y = a
    box(tilt, color, 0, 0, 0, size, size * 0.62, size * 0.42)
    box(tilt, 0xfff6df, 0, size * 0.32, 0, size * 0.96, 0.03, size * 0.4)
    for (const edge of [-1, 1]) box(tilt, gold, 0, edge * size * 0.3, 0, size * 1.05, 0.045, size * 0.44)
    weld(tilt)
  }
  weld(g)
}
function dish(parent: Group, size: number) {
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 4
    box(parent, 0xe9edf8, 0, 0, 0, size, size * 0.42, 0.06, false, a)
    box(parent, 0x9aa7d0, 0, 0, 0.04, size * 0.72, size * 0.3, 0.03, false, a)
  }
  box(parent, 0x59668a, 0, 0, size * 0.24, 0.05, 0.05, size * 0.5)
  box(parent, 0xff4fd8, 0, 0, size * 0.5, 0.13, 0.13, 0.13, true)
}

// The last six rungs of the ladder. Each one is a thing you can point at.
export function rack(bus: Group, roof: Group, top: Group) {
  // 11. Rooftop Siren Array: beacons on the ceiling, matched by a bar outside.
  const sirens = group(roof)
  const beacons = [-1, 1].map((side) => {
    box(sirens, ink, side * 0.98, 3.7, -2.5, 0.5, 0.12, 0.5)
    const lamp = group(sirens, side * 0.98, 3.5, -2.5)
    box(lamp, side > 0 ? 0x2f7bff : 0xff2f3f, 0, 0, 0, 0.32, 0.28, 0.32, true)
    box(lamp, 0xfff6df, 0, 0, 0.17, 0.2, 0.2, 0.03, true)
    box(lamp, side > 0 ? 0x9fd0ff : 0xffb0a0, 0, 0, 0.5, 0.26, 0.05, 0.6, true)
    return lamp
  })
  const bar = group(top, 0, 4.26, 1.6)
  box(bar, ink, 0, 0, 0, 2.4, 0.16, 0.5)
  for (let k = -2; k <= 2; k++) box(bar, k % 2 ? 0x2f7bff : 0xff2f3f, k * 0.46, 0.2, 0, 0.38, 0.28, 0.42, true)

  // 12. Drumline: snares slung off the grab rails, sticks going.
  const line = group(roof)
  const sticks = [-1, 1].map((side) => {
    drum(line, side > 0 ? blue : orange, side * 1.52, 2.98, -2.05, 0.6)
    drum(line, side > 0 ? orange : blue, side * 1.72, 2.98, -0.72, 0.52)
    for (const z of [-2.05, -0.72]) box(line, ink, side * 1.4, 3.32, z, 0.05, 0.42, 0.05)
    const pair = group(line, side * 1.52, 3.24, -1.8)
    for (const x of [-0.13, 0.13]) {
      box(pair, 0xf3d9a0, x, 0.06, 0.02, 0.045, 0.045, 0.52, false, 0, 0.3)
      box(pair, 0xfff6df, x, -0.02, -0.24, 0.075, 0.075, 0.09)
    }
    return pair
  })

  // 13. Altgeld Bell Tap.
  const bell = group(roof, 0, 3.72, -1.75)
  box(bell, ink, 0, -0.02, 0, 0.5, 0.1, 0.2)
  const bronze = [0x8a5a1f, 0xb8812f, 0xd9a441, 0xf0c25a]
  ;[0.2, 0.3, 0.38, 0.43, 0.54].forEach((w, k) => {
    box(bell, bronze[Math.min(3, k)], 0, -0.13 - k * 0.1, 0, w, 0.11, w)
    box(bell, 0xffe39a, w * 0.22, -0.13 - k * 0.1, w / 2 + 0.004, w * 0.16, 0.09, 0.01, true)
  })
  box(bell, 0x5a3a16, 0, -0.62, 0, 0.13, 0.13, 0.13)

  // 14. Grainger Tesla Coil, borrowed.
  const coil = group(bus)
  const arcs = [0, 1].map(() => group(coil))
  for (const side of [-1, 1]) {
    const x = side * 2.12,
      z = -2.92
    box(coil, ink, x, 1.05, z, 0.44, 0.3, 0.44)
    box(coil, 0x263a63, x, 1.6, z, 0.17, 1, 0.17)
    for (let k = 0; k < 7; k++) box(coil, k % 2 ? 0xd9803a : 0xf0a35c, x, 1.24 + k * 0.12, z, 0.24, 0.07, 0.24)
    box(coil, 0xc9d6ea, x, 2.18, z, 0.5, 0.17, 0.5)
    box(coil, 0xf4f9ff, x, 2.2, z, 0.42, 0.24, 0.42)
    arcs.forEach((arc, n) => {
      let px = x,
        py = 2.3
      for (let k = 0; k < 6; k++) {
        const dx = -side * (0.1 + ((k * 7 + n * 5) % 5) * 0.05) * (k % 2 ? -0.5 : 1),
          dy = 0.17
        box(arc, k % 2 ? 0xd9f6ff : 0x9a7bff, px + dx / 2, py + dy / 2, z + 0.06 * n, 0.045, Math.hypot(dx, dy) + 0.03, 0.045, true, -Math.atan2(dx, dy))
        px += dx
        py += dy
      }
    })
  }

  // 15. Memorial Stadium Wave: card stunts along both sills.
  const cards = Array.from({ length: 5 }, (_, i) => {
    const set = group(bus)
    for (const side of [-1, 1])
      for (let k = 0; k < 3; k++) {
        const z = 2.1 - (i + k * 5) * 0.33
        const color = (i + k) % 2 ? orange : blue
        box(set, 0xf6bd86, side * 2.22, 0.98, z, 0.09, 0.2, 0.09)
        box(set, color, side * 2.2, 1.2, z, 0.04, 0.32, 0.27, true)
        box(set, 0xfff6df, side * 2.178, 1.2, z, 0.01, 0.07, 0.17, true)
      }
    return set
  })

  // 16. Orbital Aura Dish.
  const orbit = group(bus, 0.66, 3.36, -5.75)
  dish(orbit, 0.92)
  const beam = group(orbit)
  for (let k = 0; k < 5; k++) box(beam, k % 2 ? 0xffd0fa : 0xff4fd8, 0, 0, 0.62 + k * 0.17, 0.05 + k * 0.03, 0.05 + k * 0.03, 0.1, true)
  const mast = group(top, -1.2, 4.75, -3.6)
  box(top, 0x59668a, -1.2, 4.3, -3.6, 0.14, 0.7, 0.14)
  dish(mast, 1.5)

  const owned = [sirens, line, bell, coil, , orbit] as const
  return (s: Ride, t: number, pulse: number, hit: number, outside: boolean, close: boolean, ahead: boolean) => {
    owned.forEach((item, i) => item && (item.visible = !outside && !!s.owned[10 + i]))
    if (ahead) bell.visible = false
    bar.visible = !!s.owned[10]
    mast.visible = !!s.owned[15]
    if (outside) {
      mast.rotation.set(-0.5, t * 0.8, 0)
      bar.scale.y = Math.sin(t * 13) > 0 ? 1 : 0.8
    }
    for (let i = 0; i < 2; i++) {
      beacons[i].rotation.y = t * 7 + i * Math.PI
      sticks[i].rotation.x = -0.12 + pulse * 0.42
      arcs[i].visible = Math.sin(t * 23 + i * 2.6) > (hit > 0.1 ? -0.7 : 0.35)
    }
    line.position.y = close ? 0.2 : 0
    bell.rotation.z = Math.sin(t * 5) * (0.06 + hit * 0.7)
    cards.forEach((set, i) => {
      set.visible = !!s.owned[14]
      set.position.y = Math.max(0, Math.sin(t * 4.2 - i * 1.25)) * 0.36
    })
    orbit.rotation.set(0.1, Math.sin(t * 0.9) * 0.7, 0)
    beam.visible = pulse > 0.45
  }
}
