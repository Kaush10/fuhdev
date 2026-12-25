import type { Group } from 'three'
import { box } from './blocks'

const brick = 0xa6543b,
  cap = 0xeeb575,
  stone = 0xffe2b3,
  ink = 0x21314f

export function altgeld(g: Group) {
  const z = -4.8
  box(g, brick, -9, 3.59, z, 3.7, 9.1, 3.89)
  for (const side of [-1, 1]) {
    const corner = z + side * 1.87
    box(g, 0xca714b, -7.21, 3.73, corner, 0.76, 9.32, 0.54)
    box(g, cap, -7.21, 8.47, corner, 0.84, 0.278, 0.72)
    box(g, 0x82533d, -7.21, 8.83, corner, 0.426, 0.52, 0.454)
    box(g, cap, -7.21, 9.15, corner, 0.224, 0.28, 0.236)
  }
  for (const y of [2.1, 4.85, 5.27, 7.71, 8.07]) box(g, cap, -9, y, z, 4.21, 0.157, 4.26)
  for (let i = -2; i <= 2; i++) box(g, brick, -7.08, 8.32, z + i * 0.645, 0.446, 0.54, 0.36)
  for (let i = -1; i <= 1; i++) {
    const a = z + i * 0.969
    box(g, ink, -7.091, 6.28, a, 0.19, 1.76, 0.63)
    box(g, ink, -7.091, 7.21, a, 0.19, 0.229, 0.382)
    box(g, cap, -6.996, 7.47, a, 0.23, 0.25, 0.483)
    box(g, 0xffc452, -6.97, 6.15, a, 0.16, 0.576, 0.37, true)
    box(g, 0xfe9d28, -6.97, 5.89, a, 0.17, 0.132, 0.528, true)
    box(g, ink, -7.1, 3.68, a, 0.267, 1.47, 0.416)
  }
  box(g, ink, -7.07, 0.25, z, 0.24, 2.47, 1.49)
  box(g, ink, -7.08, 1.54, z, 0.25, 0.32, 1.05)
}

export function foellinger(g: Group) {
  box(g, brick, -10, 1.61, 0, 4.11, 5.2, 14)
  for (let i = -4; i <= 4; i++) {
    const z = i * 1.424
    box(g, ink, -7.86, 1.46, z, 0.23, 3.14, 0.93)
    box(g, stone, -6.91, 1.65, z, 0.515, 4.3, 0.47)
    for (const y of [3.58, -0.33]) box(g, stone, -6.91, y, z, 0.691, 0.293, 0.719)
  }
  for (let i = 0; i < 3; i++) box(g, stone, -6.66, -0.84 + i * 0.161, 0, 3 - i * 0.573, 0.176, 14)
  box(g, stone, -7.8, 3.951, 0, 2.91, 0.57, 14.28)
  for (let i = 0; i < 8; i++) {
    const width = 2 * Math.sqrt(20 - (i * 0.59) ** 2)
    box(g, i % 2 ? 0x397f86 : 0x66a6a4, -10, 4.65 + i * 0.434, 0, width, 0.476, width, true)
    box(g, i % 2 ? stone : 0xe9bb90, -6.9, 4.3 + i * 0.251, 0, 1.154, 0.295, 14.42 - i * 1.87)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      box(
        g,
        [0x216743, 0x4b972d, 0x8ebe36][i],
        -8,
        3.447 + i * 0.852,
        side * 9.08,
        3.282,
        1.38,
        5.87 - i * 0.871,
      )
  }
  box(g, stone, -10, 8.11, 0, 1.651, 0.66, 1.68)
  box(g, 0x487185, -10, 8.52, 0, 1.96, 0.26, 1.96)
  box(g, gold, -10, 8.97, 0, 0.137, 0.65, 0.137)
}

const gold = 0xffc844
export function terminal(g: Group) {
  for (let i = -4; i <= 4; i++) {
    box(g, i % 2 ? 0x32709c : 0x509cbb, -6.72, 2.707, i * 1.17, 1.681, 7.32, 1.14, true)
    box(g, ink, -5.83, 2.67, i * 1.17 - 0.565, 0.15, 7.35, 0.093)
    box(g, 0x87e5ec, -5.815, 4.63, i * 1.17 + 0.26, 0.044, 2.8, 0.103, true)
  }
  for (const y of [1.12, 3, 4.79, 6.336]) box(g, ink, -5.82, y, 0, 0.22, 0.129, 10.63)
  for (let i = 0; i < 5; i++) {
    const w = 11.6 - 2.01 * i
    box(g, 0x1a4e74, -6.68, 6.516 + 0.291 * i, 0, 2.88, 0.307, w)
  }
  for (let i = 0; i < 8; i++) {
    box(g, ink, -5.02, 5.79, 0, 0.316, 2.89, 1.68, false, 0, (i * Math.PI) / 8)
    box(g, 0xffeeab, -4.86, 5.79, 0, 0.119, 2.56, 1.532, true, 0, (i * Math.PI) / 8)
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    box(g, ink, -4.74, 5.79 + Math.cos(a) * 1.13, Math.sin(a) * 1.13, 0.075, 0.17, 0.115, false, 0, a)
  }
  box(g, ink, -4.7, 6.205, 0, 0.167, 0.93, 0.117)
  box(g, ink, -4.7, 5.95, 0.284, 0.158, 0.159, 0.806, false, 0, -0.512)
}

export function neon(g: Group, z: number, color: number) {
  box(g, ink, -7.6, 2.16, z, 0.66, 1.35, 4.68)
  for (const y of [1.54, 2.8]) box(g, color, -7.207, y, z, 0.18, 0.116, 4.63, true)
  for (let i = -4; i <= 4; i++)
    box(g, i % 2 ? color : stone, -7.04, 1.22, z + i * 0.51, 2.023, 0.291, 0.503, true, -0.24)
  for (let j = 0; j < 3; j++) {
    const a = z + j * 0.649 - 0.751
    const y = 0.902 + (j % 2) * 0.251
    box(g, ink, -5.941, -0.49, a, 0.36, 1, 0.414)
    box(g, j === 1 ? color : 0x2461ab, -5.941, y - 0.571, a, 0.466, 0.882, 0.55)
    box(g, j ? 0xd48b63 : 0xffbc85, -5.94, y, a, 0.437, 0.464, 0.437)
    box(g, ink, -5.94, y + 0.211, a, 0.468, 0.148, 0.472)
  }
}
