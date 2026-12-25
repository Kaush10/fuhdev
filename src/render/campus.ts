import type { Group } from 'three'
import { box, leaf } from './blocks'
import { sign } from './coach'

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
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) leaf(g, i, -8, 3.447 + i * 0.852, side * 9.08, 3.282, 1.38, 5.87 - i * 0.871)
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

const roof = 0x41567a,
  orange = 0xff7a2f,
  herb = 0x4b972d
function windows(g: Group, x: number, y: number, z: number, rows: number, cols: number, dy: number, dz: number, h: number, w: number, lit = 0xffc452) {
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) box(g, (r * 3 + c * 5) % 4 ? lit : 0x315173, x, y + r * dy, z + (c - (cols - 1) / 2) * dz, 0.12, h, w, true)
}

// Loop two, in stop order from Grainger to the stadium. Everything faces the bus from the west curb.
export const urbana: ((g: Group) => void)[] = [
  function grainger(g) {
    box(g, 0xb5653f, -10, 2.6, 0, 4, 7.4, 15)
    box(g, stone, -9.4, 2.4, 0, 4, 7.2, 5.2)
    box(g, 0x82533d, -10, 6.5, 0, 4.4, 0.4, 15.4)
    windows(g, -7.93, 1.4, -5.1, 2, 3, 2.5, 1.4, 1.7, 0.8)
    windows(g, -7.93, 1.4, 5.1, 2, 3, 2.5, 1.4, 1.7, 0.8)
    for (const z of [-1.7, 0, 1.7]) {
      box(g, ink, -7.36, 1.7, z, 0.14, 4.6, 1)
      box(g, 0xffd98a, -7.28, 2, z, 0.1, 3.6, 0.7, true)
    }
    for (let k = 0; k < 4; k++) box(g, k % 2 ? stone : 0xb5653f, -9.6, 6.6 + k * 0.95, 0, 3.2 - k * 0.6, 0.97, 4.4 - k * 0.85)
    box(g, 0xffe9b5, -8.2, 7.6, 0, 0.1, 1.2, 1.2, true)
    box(g, ink, -8.13, 7.75, 0, 0.1, 0.5, 0.1)
    box(g, ink, -8.13, 7.6, 0.17, 0.1, 0.1, 0.4)
    box(g, gold, -9.6, 10.9, 0, 0.16, 1.2, 0.16)
    sign(g, 'GRAINGER LIBRARY', -7.18, 5.66, 0, 6.4, '#5b2a1d')
  },
  function siebel(g) {
    box(g, 0x7e3f32, -10, 1.8, 0, 4, 5.8, 15)
    for (let i = -3; i <= 3; i++)
      for (let r = 0; r < 4; r++) box(g, (i + r) % 3 ? 0x4fb6d6 : 0x9df0ff, -7.7, 0.3 + r * 1.55, i * 1.35, 0.7, 1.44, 1.24, true)
    for (let i = -3; i <= 4; i++) box(g, ink, -7.3, 2.6, i * 1.35 - 0.675, 0.14, 6.5, 0.1)
    box(g, 0xcfd8e6, -8.6, 6.3, 0, 5, 0.3, 12.6)
    box(g, 0xcfd8e6, -7, 5.2, 5.6, 1.4, 0.2, 3.6)
    for (let k = 0; k < 9; k++) box(g, 0x6dffb0, -7.2, 1 + ((k * 7) % 4) * 1.2, k * 0.95 - 3.8, 0.05, 0.12, 0.5, true)
    sign(g, 'SIEBEL CENTER', -6.96, 5.7, 0, 5.6, '#132c5b')
  },
  function krannert(g) {
    for (let k = 0; k < 4; k++) box(g, k % 2 ? 0x9b5a3c : 0xb87048, -10.4 + k * 0.7, 0.2 + k * 0.05, 0, 3, 2.6 - k * 0.5, 15 - k * 0.8)
    box(g, 0x8a4c34, -10.5, 4, 0, 4, 5, 13)
    for (const z of [-4.2, 0, 4.2]) {
      box(g, ink, -8.4, 3.4, z, 0.2, 3.2, 3)
      box(g, 0xffb347, -8.3, 3.2, z, 0.12, 2.7, 2.6, true)
      for (let k = -1; k <= 1; k++) box(g, ink, -8.2, 3.2, z + k * 0.75, 0.08, 2.7, 0.08)
      box(g, 0xe2372f, -8.16, 4.3, z, 0.1, 0.5, 2.7, true)
    }
    for (const side of [-1, 1]) {
      box(g, stone, -7.2, 2.2, side * 6.6, 0.8, 6.4, 0.8)
      box(g, 0xffe9b5, -6.9, 5.7, side * 6.6, 0.6, 0.6, 0.6, true)
    }
    box(g, roof, -10, 6.7, 0, 5, 0.4, 14)
    sign(g, 'KRANNERT CENTER', -7.9, 5.6, 0, 7, '#7a1c2c')
  },
  function lincoln(g) {
    box(g, 0xe0b98a, -10, 1.6, 0, 4, 5.4, 15)
    for (let k = 0; k < 5; k++) box(g, k % 2 ? 0x2f6d4f : 0x3f8a63, -9.4, 4.4 + k * 0.36, 0, 5 - k * 0.8, 0.38, 15.4 - k * 1.4)
    for (let i = -2; i <= 2; i++) {
      box(g, ink, -7.9, 1.5, i * 2.7, 0.2, 3.4, 1.8)
      box(g, 0xffd98a, -7.8, 1.4, i * 2.7, 0.1, 2.9, 1.4, true)
      for (let s = 0; s < 4; s++) box(g, s % 2 ? stone : 0xe2372f, -6.9, 2.9, i * 2.7 + s * 0.48 - 0.72, 1.5, 0.16, 0.48, false, -0.3)
    }
    for (let k = 0; k < 6; k++) {
      const z = k * 1.5 - 3.8
      box(g, 0x8a5a34, -5.6, -0.2, z, 0.9, 0.7, 1.1)
      for (let f = 0; f < 4; f++) box(g, [0xe2372f, 0xffc23a, herb, orange][(k + f) % 4], -5.6 + (f % 2) * 0.3 - 0.15, 0.24, z + f * 0.22 - 0.33, 0.26, 0.24, 0.24)
    }
    for (let k = 0; k < 3; k++) box(g, [stone, ink, 0x2f6d4f][k], -9.4, 6.7 + k * 0.8, 0, [2, 1.7, 2.5][k], 0.82, [2.6, 2.2, 3.1][k])
    box(g, 0xffd98a, -8.5, 7.5, 0, 0.1, 0.6, 1.5, true)
    sign(g, 'LINCOLN SQUARE', -6.8, 5.55, 0, 7.4, '#1f5a41')
  },
  function japan(g) {
    for (let k = 0; k < 3; k++) leaf(g, k, -10, 0.6 + k * 1.9, 0, 3.4 - k * 0.7, 2.6, 16 - k * 3)
    box(g, 0xf7ecd4, -8.2, 1, 2.6, 2.4, 3.2, 6)
    for (let k = -3; k <= 3; k++) box(g, 0x5b3a26, -6.95, 1.1, 2.6 + k * 0.9, 0.08, 3, 0.12)
    for (let k = 0; k < 4; k++) box(g, k % 2 ? 0x35435f : roof, -8.2, 2.8 + k * 0.32, 2.6, 4.6 - k * 0.9, 0.34, 7.6 - k * 1.2)
    box(g, 0xffd98a, -6.93, 1.2, 2.6, 0.05, 1.6, 1.6, true)
    const red = 0xd8402a
    // Taller than the real one, so the gate clears the roof of the bus.
    for (const z of [-2.9, 1.8]) {
      box(g, red, -5.9, 2.8, z, 0.5, 8, 0.5)
      box(g, ink, -5.9, -0.8, z, 0.7, 0.7, 0.7)
    }
    box(g, red, -5.9, 5, -0.55, 0.36, 0.42, 6.2)
    box(g, red, -5.9, 6.8, -0.55, 0.54, 0.5, 7.4)
    for (const side of [-1, 1]) box(g, ink, -5.9, 7.3, -0.55 + side * 3.5, 0.72, 0.24, 1.7, false, 0, side * -0.16)
    box(g, ink, -5.9, 7.18, -0.55, 0.72, 0.24, 5.6)
    for (const z of [-6.8, 6.8]) {
      box(g, 0x593f3c, -5.6, 1.6, z, 0.3, 5.2, 0.3)
      for (let k = 0; k < 6; k++) box(g, k % 2 ? 0xffb3d1 : 0xff8fbd, -5.6 + ((k * 7) % 3) * 0.5 - 0.5, 4.6 + (k % 3) * 0.62, z + ((k * 5) % 4) * 0.7 - 1, 1.4, 0.8, 1.5)
    }
    sign(g, 'JAPAN HOUSE', -5.6, 5.9, -0.55, 4.2, '#1b1730')
  },
  function assembly(g) {
    for (let k = 0; k < 9; k++) {
      const w = 2 * Math.sqrt(64 - ((k - 3) * 1.12) ** 2)
      box(g, k % 2 ? 0xe8edf4 : 0xcdd6e2, -13.5, 2.4 + k * 0.72, 0, w * 0.95, 0.74, w)
    }
    box(g, 0x7f8ba6, -12.4, 0.5, 0, 9, 3, 11)
    for (let i = -7; i <= 7; i++) box(g, 0x9fb0c6, -6.2 - Math.abs(i) * 0.16, 4.3, i * 0.98, 0.3, 5, 0.18, false, 0.16)
    for (let i = -6; i <= 6; i++) box(g, i % 2 ? orange : 0x2f5fc0, -6.1 - Math.abs(i) * 0.16, 1.2, i * 1.02, 0.14, 0.5, 0.94, true)
    box(g, ink, -6, -0.1, 0, 0.6, 2, 4)
    box(g, 0xffd98a, -5.66, -0.2, 0, 0.06, 1.5, 3.4, true)
    sign(g, 'STATE FARM CENTER', -5.5, 5.75, 0, 7.8, '#8c1d2b')
  },
  function stadium(g) {
    box(g, brick, -10, 3.2, 0, 4, 8.6, 17)
    for (let i = -4; i <= 4; i++) {
      box(g, stone, -7.7, 3.6, i * 1.9, 0.6, 7.4, 0.5)
      if (i === 4) continue
      box(g, ink, -7.92, 2.2, i * 1.9 + 0.95, 0.2, 5, 1.1)
      box(g, 0xffc452, -7.85, 3.9, i * 1.9 + 0.95, 0.12, 0.9, 0.8, true)
    }
    for (const y of [7.4, 0]) box(g, stone, -7.7, y, 0, 0.8, 0.5, 17.2)
    for (let k = 0; k < 16; k++) box(g, k % 2 ? orange : 0x2f5fc0, -8.4, 7.95, k * 1.05 - 7.9, 0.6, 0.5, 0.8)
    for (const side of [-1, 1]) {
      box(g, 0x7f8ba6, -9.4, 7.8, side * 8.9, 0.4, 9, 0.4)
      box(g, ink, -9.2, 12, side * 8.9, 0.4, 2, 3)
      for (let k = 0; k < 6; k++) box(g, 0xfffbe0, -8.95, 11.5 + Math.floor(k / 3), side * 8.9 + (k % 3) - 1, 0.1, 0.7, 0.7, true)
    }
    sign(g, 'MEMORIAL STADIUM', -7.2, 6.4, 0, 8, '#13294b')
  },
]
