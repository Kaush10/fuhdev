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
  const mic = group(mirror, 0.333, -0.084, 0.18)
  box(mic, ink, 0, 0, 0, 0.166, 0.225, 0.052, true)
  box(mic, skin, 0, -0.128, 0, 0.185, 0.129, 0.071, true)
  for (const y of [-0.03, 0.015, 0.06]) box(mic, 0x99c6db, 0, y, 0.03, 0.1, 0.016, 0.01, true)
  const tap = group(mic)
  box(tap, 0xffb168, 0.046, 0, 0.046, 0.116, 0.052, 0.025, true)
  const ping = group(mic)
  for (const side of [-1, 1])
    box(ping, 0xffed54, 0.065 * side, 0.19, 0, 0.039, 0.097, 0.034, true, -side * 0.57)
  function glance(t: number, s: Ride, heat: number, warning: boolean, portrait: boolean, pulse: number) {
    mirror.position.x = portrait ? -0.92 : -1.38
    mirror.scale.setScalar(portrait ? 0.61 : 0.793)
    mirror.position.y = portrait ? 3.568 : 3.046
    const amused = !warning && heat < 1 && (s.route >= 2 || s.encore > 0)
    const glare = heat >= 2
    const peek = heat >= 1 || warning
    const blink = peek ? t % 2.2 < 0.12 : t % 3.74 < 0.108
    mic.visible = heat >= 3 || warning
    if (mic.visible) {
      const knock = warning ? 0 : Math.max(0, Math.sin((heat - 3) * Math.PI * 4))
      tap.position.y = 0.095 - 0.113 * knock
      mic.rotation.z = 0.22 - 0.135 * knock
      ping.visible = knock > 0.7
    }
    head.position.x = mic.visible ? -0.063 : 0
    head.position.y = s.encore ? 0.042 - 0.084 * pulse : 0
    alert.visible = warning || (mic.visible && ping.visible)
    smile.visible = amused
    head.rotation.y = peek ? 0.31 : amused ? 0.29 * Math.sin(t * 7) : Math.sin(t) * 0.056
    head.rotation.z = amused ? Math.sin(t * 7) * 0.091 : peek ? -0.083 : 0
    pupils.position.x = peek ? 0.04 : 0.02 * Math.sin(t)
    eyes.scale.y = blink ? 0.12 : glare ? 0.46 : peek ? 1.24 : 1
    brows[0].rotation.z = warning || glare ? -0.38 : peek ? 0.16 : 0
    brows[1].rotation.z = -brows[0].rotation.z
    brows[0].position.y = peek ? 0.093 : 0.071
  }
  return { mirror, glance }
}
