import type { Group } from 'three'
import { box, canvas, group, panel } from './blocks'
import { center, plate } from './glyphs'

const navy = 0x142749,
  steel = 0xa2c5d9,
  gold = 0xffb314,
  uniform = 0x2055a2,
  skin = 0xb86a42

// Blades park flat and sweep together. Shared by the windshield and the back window.
export function wiper(parent: Group, x: number, y: number, z: number, length: number) {
  const arm = group(parent, x, y, z)
  box(arm, 0x0c1024, 0, 0, 0, 0.13, 0.13, 0.09)
  box(arm, 0x0c1024, 0, length * 0.3, 0, 0.05, length * 0.6, 0.05)
  box(arm, 0x232c46, 0, length * 0.66, 0.02, 0.075, length * 0.68, 0.05)
  box(arm, 0x59668a, 0.02, length * 0.66, 0.05, 0.02, length * 0.68, 0.02)
  return arm
}

// The front of the bus: windshield, dash, farebox, and the one adult on board.
export function cockpit(bus: Group) {
  const front = group(bus)
  box(front, 0x22669c, 0, 0.55, 6.45, 5.1, 1.1, 0.2)
  box(front, navy, 0, 1.17, 6.42, 5.1, 0.16, 0.26)
  box(front, 0x1a2a4c, 0, 3.5, 6.45, 5.1, 0.72, 0.2)
  box(front, 0x0d1630, 0, 3.1, 6.38, 5.1, 0.08, 0.3)
  for (const x of [-2.47, 2.47]) box(front, navy, x, 2.2, 6.45, 0.2, 2, 0.22)
  box(front, navy, -0.1, 2.2, 6.47, 0.07, 1.9, 0.12)
  panel(front, plate('THANK YOUR DRIVER', '#ffcf3f', '#0d1630', 3), 2.3, 0.27, -1, 3.5, 6.34, true).rotation.y = Math.PI
  // Dash: a dark shelf with everything lit that needs to be, and one thing that does not.
  box(front, 0x16213f, 0.4, 1.28, 6.05, 4.1, 0.2, 0.72)
  box(front, 0x263a63, 0.4, 1.395, 6.02, 4.1, 0.03, 0.66)
  box(front, 0x0c1328, 1.15, 1.47, 6, 1.3, 0.22, 0.32, false, 0, -0.35)
  for (let k = 0; k < 3; k++) box(front, [0x6ffbff, 0x6dffb0, 0xffb323][k], 0.78 + k * 0.37, 1.5, 5.83, 0.24, 0.13, 0.03, true, 0, -0.35)
  for (let k = 0; k < 5; k++) box(front, k % 2 ? 0xff5a3c : 0x6dffb0, 2 + (k % 3) * 0.14, 1.43, 5.8 + Math.floor(k / 3) * 0.12, 0.07, 0.03, 0.07, true)
  box(front, 0xff8d3c, -0.9, 1.49, 6.02, 0.17, 0.19, 0.17)
  box(front, 0xffcf3f, -0.9, 1.63, 6.02, 0.11, 0.1, 0.11)
  for (const x of [-1, -0.8]) box(front, 0x1b1730, x, 1.53, 5.93, 0.03, 0.03, 0.02)

  // Seat and driver, seen from the riders' side.
  const x = 1.15
  box(front, navy, x, 0.55, 4.86, 0.9, 1.05, 0.86)
  box(front, 0x1256a3, x, 1.55, 4.5, 0.86, 1.1, 0.16)
  box(front, gold, x, 2.13, 4.5, 0.6, 0.07, 0.17)
  const driver = group(front, x, 0, 4.92)
  box(driver, uniform, 0, 1.62, 0, 0.8, 0.94, 0.52)
  box(driver, 0x173f7c, 0, 2.05, 0, 0.84, 0.12, 0.55)
  box(driver, 0xffe9b0, 0.42, 1.86, 0.02, 0.02, 0.16, 0.2)
  const head = group(driver, 0, 2.49, 0.03)
  box(head, skin, 0, 0, 0, 0.62, 0.64, 0.62)
  box(head, 0x2b2036, 0, 0.06, -0.09, 0.66, 0.42, 0.5)
  for (const side of [-1, 1]) box(head, 0xa55d38, side * 0.33, -0.05, 0.05, 0.06, 0.17, 0.13)
  box(head, 0x23162a, 0.312, 0.06, 0.16, 0.02, 0.09, 0.07)
  box(head, 0x23162a, 0, -0.17, 0.312, 0.4, 0.06, 0.03)
  box(head, navy, 0, 0.32, -0.01, 0.7, 0.2, 0.7)
  box(head, uniform, 0, 0.24, 0.42, 0.66, 0.06, 0.3)
  box(head, 0xffcb34, 0, 0.35, 0.35, 0.12, 0.09, 0.02, true)
  for (const side of [-1, 1]) {
    box(driver, uniform, side * 0.47, 1.76, 0.2, 0.22, 0.3, 0.56, false, 0, 0.35)
    box(driver, skin, side * 0.4, 1.68, 0.52, 0.17, 0.17, 0.42, false, 0, -0.1)
  }
  const wheel = group(front, x, 1.7, 5.62)
  wheel.rotation.x = -0.5
  const rim = group(wheel)
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6
    box(rim, 0x0c1024, Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0, 0.09, 0.26, 0.09, false, a)
  }
  for (const a of [0.3, Math.PI - 0.3, -Math.PI / 2]) box(rim, 0x59668a, Math.cos(a) * 0.23, Math.sin(a) * 0.23, 0, 0.44, 0.06, 0.05, false, a)
  box(rim, uniform, 0, 0, -0.02, 0.2, 0.2, 0.08)
  for (const side of [-1, 1]) {
    box(rim, skin, side * 0.45, 0.1, -0.06, 0.19, 0.2, 0.17)
    for (let k = 0; k < 3; k++) box(rim, 0xc97a4e, side * 0.45, 0.04 + k * 0.06, -0.15, 0.17, 0.04, 0.03)
  }

  // The farebox glows for exact change it will never see.
  const farebox = group(front, -0.42, 0, 5.12)
  box(farebox, 0x263a63, 0, 0.5, 0, 0.36, 1, 0.36)
  box(farebox, 0x3b5688, 0, 1.18, 0, 0.56, 0.52, 0.46)
  box(farebox, 0x0c1328, 0, 1.22, -0.236, 0.46, 0.36, 0.02)
  const screen = canvas(30, 22)
  screen.fillStyle = '#062b2a'
  screen.fillRect(0, 0, 30, 22)
  center(screen, 'TAP', 15, 2, '#6dffb0')
  center(screen, '$1 OK', 15, 12, '#ffcf3f')
  panel(farebox, screen, 0.42, 0.31, 0, 1.22, -0.25, true).rotation.y = Math.PI
  box(farebox, 0x20294d, 0, 1.5, 0, 0.4, 0.14, 0.34)
  box(farebox, steel, 0, 1.575, -0.05, 0.24, 0.02, 0.1)
  const glow = group(farebox)
  box(glow, 0x6dffb0, 0, 1.465, -0.24, 0.5, 0.05, 0.03, true)
  for (const side of [-1, 1]) box(glow, 0x6dffb0, side * 0.29, 1.19, 0, 0.02, 0.44, 0.34, true)
  for (const z of [4.52, 6.2]) {
    box(front, steel, 0.42, 1.97, z, 0.08, 3.7, 0.08)
    box(front, gold, 0.42, 1.75, z, 0.11, 0.9, 0.1)
  }
  box(front, steel, 0.42, 1.1, 5.36, 0.06, 0.06, 1.7)

  const blades = [wiper(front, -1.55, 1.28, 6.3, 1.5), wiper(front, 1.05, 1.28, 6.3, 1.5)]
  return (t: number, wet: boolean, speed: number, watching: number) => {
    // Small corrections at speed, a full turn of the wheel into the stop.
    rim.rotation.z = Math.sin(t * 1.53) * 0.16 * speed + Math.sin(t * 5.1) * 0.02 + (1 - speed) * 0.5
    head.rotation.y = watching ? 0.75 : Math.sin(t * 0.7) * 0.13
    head.position.y = 2.49 + Math.sin(t * 9) * 0.008 * speed
    glow.visible = Math.sin(t * 3) > -0.6
    for (const blade of blades) blade.rotation.z = wet ? -0.15 + Math.sin(t * 3.4) * 0.95 : -1.45
  }
}
