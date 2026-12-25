import { canvas } from './blocks'

// The bus speaks one 5×7 face: placards, street signs, callouts and every LED.
// Each number is a column, low bit at the top.
const glyphs: Record<string, number[]> = {
  A: [126, 9, 9, 9, 126],
  B: [127, 73, 73, 73, 54],
  C: [62, 65, 65, 65, 34],
  D: [127, 65, 65, 34, 28],
  E: [127, 73, 73, 73, 65],
  F: [127, 9, 9, 9, 1],
  G: [62, 65, 73, 73, 122],
  H: [127, 8, 8, 8, 127],
  I: [65, 127, 65],
  J: [32, 64, 65, 63, 1],
  K: [127, 8, 20, 34, 65],
  L: [127, 64, 64, 64],
  M: [127, 2, 12, 2, 127],
  N: [127, 4, 8, 16, 127],
  O: [62, 65, 65, 65, 62],
  P: [127, 9, 9, 9, 6],
  Q: [62, 65, 81, 33, 94],
  R: [127, 9, 25, 41, 70],
  S: [38, 73, 73, 73, 50],
  T: [1, 1, 127, 1, 1],
  U: [63, 64, 64, 64, 63],
  V: [31, 32, 64, 32, 31],
  W: [127, 32, 24, 32, 127],
  X: [99, 20, 8, 20, 99],
  Y: [3, 4, 120, 4, 3],
  Z: [97, 81, 73, 69, 67],
  '0': [62, 81, 73, 69, 62],
  '1': [66, 127, 64],
  '2': [98, 81, 73, 73, 70],
  '3': [33, 65, 69, 75, 49],
  '4': [24, 20, 18, 127, 16],
  '5': [39, 69, 69, 69, 57],
  '6': [60, 74, 73, 73, 48],
  '7': [1, 113, 9, 5, 3],
  '8': [54, 73, 73, 73, 54],
  '9': [6, 73, 73, 41, 30],
  ' ': [0, 0],
  ',': [64, 48],
  "'": [3],
  '.': [96, 96],
  '!': [95, 95],
  '?': [2, 1, 89, 9, 6],
  '&': [54, 73, 85, 34, 80],
  '-': [8, 8, 8],
  '+': [8, 8, 62, 8, 8],
  '/': [96, 24, 6, 1],
  ':': [54],
  $: [36, 42, 127, 42, 18],
  '%': [99, 19, 8, 100, 99],
  '=': [20, 20, 20, 20],
  '×': [34, 20, 8, 20, 34],
  '•': [28, 28, 28],
  '♥': [14, 31, 62, 31, 14],
  '→': [8, 8, 42, 28, 8],
}
export const measure = (text: string) => [...text].reduce((w, ch) => w + glyphs[ch].length + 1, -1)

export function write(
  c: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  size = 1,
) {
  c.fillStyle = color
  for (const ch of text) {
    for (const bits of glyphs[ch]) {
      for (let j = 0; j < 7; j++) if (bits & (1 << j)) c.fillRect(x, y + j * size, size, size)
      x += size
    }
    x += size
  }
}
export function center(
  c: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  size = 1,
) {
  write(c, text, x - Math.floor((measure(text) * size) / 2), y, color, size)
}

// Text cut to its own canvas with an even margin, ready for a panel or sprite.
export function plate(text: string, ink: string, fill: string, margin = 2, size = 1) {
  const c = canvas(measure(text) * size + margin * 2, 7 * size + margin * 2)
  c.fillStyle = fill
  c.fillRect(0, 0, c.canvas.width, c.canvas.height)
  write(c, text, margin, margin, ink, size)
  return c
}
