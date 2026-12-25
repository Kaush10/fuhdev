import type { Group } from 'three'
import { box, canvas, group, panel } from './blocks'
import type { Ride } from '../game'

const ink = 0x121b38,
  mint = 0x65ffce,
  gold = 0xffc423

export function earbuds(head: Group) {
  const buds = [-1, 1].map((side) => {
    const g = group(head)
    box(g, 0xb9d9ff, 0, -0.13, 0, 0.135, 0.43, 0.156, true)
    box(g, 0xffffff, 0, -0.122, 0.061, 0.11, 0.383, 0.076, true)
    box(g, 0xf7ffff, 0, 0, 0, 0.239, 0.219, 0.24, true)
    box(g, 0xffffff, -side * 0.1, 0.024, 0, 0.155, 0.164, 0.18, true)
    box(g, ink, side * 0.038, 0.051, 0.127, 0.102, 0.045, 0.02, true)
    box(g, 0x2673ff, 0, -0.276, 0.107, 0.079, 0.033, 0.026, true)
    return g
  })
  const badge = group(head, 0, 0.59, 0.47)
  const anc = canvas(32, 15)
  anc.fillStyle = '#091531'
  anc.fillRect(0, 0, 32, 15)
  anc.fillStyle = '#1769f7'
  anc.fillRect(1, 1, 30, 13)
  anc.fillStyle = '#f7ffff'
  anc.font = 'bold 12px monospace'
  anc.fillText('ANC', 5, 12)
  panel(badge, anc, 0.62, 0.29, 0, 0, 0, true)
  return (inEar: boolean, flight: number) => {
    badge.visible = inEar
    for (let i = 0; i < 2; i++) {
      const g = buds[i]
      g.visible = inEar || flight > 0
      if (!g.visible) continue
      const f = inEar ? 0 : 1 - flight
      const side = i ? 1 : -1
      g.position.set(side * (0.489 + 1.74 * f), -0.04 + f * (4.7 - 6.9 * f), 0.29 + 0.94 * f)
      g.rotation.z = side * (0.11 - 9 * f)
      g.scale.setScalar(Math.min(1, (1 - f) * 5))
    }
  }
}

export function rig(item: Group) {
  const c = canvas(36, 28)
  c.fillStyle = '#0b244a'
  c.fillRect(0, 0, 36, 28)
  c.fillStyle = '#6bffda'
  c.fillRect(2, 2, 32, 2)
  c.fillStyle = '#fffddc'
  c.font = 'bold 13px monospace'
  c.fillText('0.5x', 2, 20)
  panel(item, c, 0.344, 0.27, 0, 0.133, -0.014, true).rotation.y = Math.PI
  box(item, mint, 0, 0.103, 0.042, 0.39, 0.48, 0.035, true)
  box(item, ink, 0, 0.106, 0.09, 0.35, 0.442, 0.111)
  box(item, ink, 0, -0.22, 0.055, 0.08, 0.34, 0.083)
  for (const x of [-0.2, 0.2]) box(item, gold, x, 0.07, 0.069, 0.06, 0.173, 0.149)
  box(item, 0xff384f, -0.113, 0.278, -0.009, 0.061, 0.052, 0.042, true)
}

export function cabinGear(bus: Group, seats: Group) {
  const drum = group(seats, -0.962, 1.19, 3.33)
  drum.rotation.y = 0.66
  box(drum, ink, 0, 0, 0, 0.79, 0.444, 0.248)
  for (let i = 0; i < 8; i++)
    box(
      drum,
      i % 4 ? mint : 0xff5a33,
      (i % 4) * 0.18 - 0.27,
      i < 4 ? 0.094 : -0.094,
      0.13,
      0.14,
      0.134,
      0.024,
      true,
    )
  const chorus = group(bus),
    panels = group(bus),
    floor = group(bus)
  const beat = group(bus)
  for (const side of [-1, 1]) {
    for (const z of [-1.52, -0.04]) {
      const x = 1.45 * side
      box(chorus, ink, x, 1.115, z, 0.062, 2.184, 0.065)
      box(chorus, gold, x, 1.98, z, 0.089, 0.233, 0.095)
      box(chorus, 0xa8d6ec, x, 2.24, z, 0.212, 0.265, 0.247)
      box(chorus, ink, x, 2.221, z, 0.227, 0.061, 0.266)
      box(chorus, mint, x, 2.086, z, 0.149, 0.044, 0.149, true)
    }
    for (let i = 0; i < 6; i++) {
      const x = side * (1.28 + i * 0.17)
      box(panels, i % 2 ? 0x654f96 : ink, x, 3.664, -5.31, 0.173, 0.173, 1.782)
      box(panels, 0xc684ff, x, 3.589, -4.404, 0.127, 0.052, 0.078, true)
      box(panels, i % 2 ? 0x323363 : 0x674689, x, 2.96, -6.15, 0.174, 1.15, i % 2 ? 0.137 : 0.378)
      box(panels, 0xe88aff, x, 3.46 - (i % 3) * 0.067, -5.941, 0.112, 0.057, 0.042, true)
    }
    for (let i = -6; i <= 6; i++)
      box(
        floor,
        i % 2 ? 0xff62b3 : 0x45faff,
        side * 0.493,
        0.057,
        i * 0.53,
        0.362,
        0.015,
        0.173,
        true,
        0,
        0.01,
      )
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12
    box(beat, i % 3 ? 0x54eaff : 0xffdf38, Math.sin(a), 0.061, Math.cos(a), 0.085, 0.025, 0.114, true)
  }
  return (s: Ride, pulse: number, hit: number) => {
    drum.visible = !!s.owned[2]
    drum.scale.y = 1 + pulse * 0.147
    chorus.visible = !!s.owned[6]
    chorus.position.y = 0.087 * pulse
    panels.visible = !!s.owned[7]
    panels.position.z = hit * 0.165
    floor.visible = !!(s.owned[9] || s.encore)
    floor.scale.x = 0.7 + pulse * 0.42
    beat.scale.x = beat.scale.z = 0.46 + pulse * 0.172
  }
}
