import { Vector3, type Group, type PerspectiveCamera } from 'three'
import { lines, type banter } from '../banter'
import { canvas } from './blocks'

// Five vertical strips per glyph, low bit at the top.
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
  R: [127, 9, 25, 41, 70],
  S: [38, 73, 73, 73, 50],
  T: [1, 1, 127, 1, 1],
  U: [63, 64, 64, 64, 63],
  V: [31, 32, 64, 32, 31],
  W: [127, 32, 24, 32, 127],
  X: [99, 20, 8, 20, 99],
  Y: [3, 4, 120, 4, 3],
  '0': [62, 81, 73, 69, 62],
  '2': [98, 81, 73, 73, 70],
  '5': [39, 69, 69, 69, 57],
  ' ': [0, 0],
  ',': [64, 48],
  "'": [3],
  '.': [96, 96],
  '!': [95, 95],
  '?': [2, 1, 89, 9, 6],
}
const ink = '#0a1029'
function card(text: string, fill: string) {
  const width = [...text].reduce((w, c) => w + glyphs[c].length + 1, 11)
  const c = canvas(width, 18)
  c.fillStyle = ink
  c.fillRect(0, 3, width, 12)
  c.fillRect(3, 0, width - 6, 18)
  c.fillRect(1, 1, width - 2, 15)
  c.fillStyle = fill
  c.fillRect(2, 4, width - 4, 9)
  c.fillRect(4, 2, width - 8, 13)
  c.fillRect(3, 3, width - 6, 11)
  c.fillStyle = ink
  let x = 6
  for (const ch of text) {
    for (const bits of glyphs[ch]) {
      for (let j = 0; j < 7; j++) if (bits & (1 << j)) c.fillRect(x, 5 + j, 1, 1)
      x++
    }
    x++
  }
  return c.canvas
}

export function comic(layer: HTMLCanvasElement, heads: Group[], speech: ReturnType<typeof banter>) {
  const ctx = layer.getContext('2d')!
  const colors = ['#76faff', '#fff9de', '#ffdc37']
  const fills = lines.map((_, i) => colors[i === 0 ? 0 : i < 7 ? 1 : 2])
  const cards = lines.map((row, i) => row.map((line) => card(line, fills[i])))
  const point = new Vector3()
  // Only measure on layout changes. Drawing a callout never forces a HUD reflow.
  const meter = document.querySelector('#decibels')!
  const status = document.querySelector('#status')!
  let limit = 0
  const resize = new ResizeObserver(() => {
    const bottom = Math.max(meter.getBoundingClientRect().bottom, status.getBoundingClientRect().bottom)
    limit = Math.ceil(((bottom + 8) * layer.height) / layer.clientHeight)
  })
  resize.observe(layer)
  resize.observe(meter)
  resize.observe(status)
  let dirty = false,
    left = 0,
    right = 0,
    top = 0,
    devX = 0,
    devY = 0,
    radius = 0
  function draw(slot: typeof speech.front, camera: PerspectiveCamera, aisle: boolean) {
    if (slot.time <= 0) return
    const { width: w, height: h } = layer
    const i = slot.rider
    const image = cards[i][slot.line]
    point.set(0, 0.58, 0).applyMatrix4(heads[i].matrixWorld).project(camera)
    if (point.z > 1 || point.z < 0 || Math.abs(point.x) > 1) return
    const tip = Math.round(((1 + point.x) * w) / 2)
    const x = Math.max(2, Math.min(w - image.width - 2, tip - (image.width >> 1)))
    let y = Math.round(((1 - point.y) * h) / 2) - 24
    const acrossDev = x < devX + radius && x + image.width > devX - radius
    if (acrossDev) y = Math.min(y, devY - radius - 24)
    if (x < right && x + image.width > left && Math.abs(y - top) < 24) y = top - 25
    if (i < 7 && aisle) y = Math.min(y, Math.floor(h * (w < h ? 0.32 : 0.25)))
    y = Math.max(y, limit)
    if (acrossDev && y + 22 > devY - radius) return
    if (x < right && x + image.width > left && Math.abs(y - top) < 24) return
    if (y > h * 0.61 || (slot.line < 2 && point.y > 1 - (2 * (limit + 13)) / h)) return
    ctx.drawImage(image, x, y)
    const tail = Math.max(x + 10, Math.min(x + image.width - 10, tip))
    ctx.fillStyle = ink
    ctx.fillRect(tail - 6, y + 17, 11, 2)
    ctx.fillRect(tail - 4, y + 19, 7, 2)
    ctx.fillRect(tail - 2, y + 21, 3, 2)
    ctx.fillStyle = fills[i]
    ctx.fillRect(tail - 4, y + 14, 7, 3)
    ctx.fillRect(tail - 2, y + 17, 3, 2)
    left = x
    right = x + image.width
    top = y
    dirty = true
  }
  return (camera: PerspectiveCamera, close: boolean, aisle: boolean) => {
    if (dirty) ctx.clearRect(0, 0, layer.width, layer.height)
    dirty = false
    if (speech.back.time <= 0 && speech.front.time <= 0) return
    left = right = 0
    point.setFromMatrixPosition(heads[0].matrixWorld).applyMatrix4(camera.matrixWorldInverse)
    radius = Math.ceil((0.32 * layer.height * camera.projectionMatrix.elements[5]) / -point.z)
    point.applyMatrix4(camera.projectionMatrix)
    devX = Math.round(((1 + point.x) * layer.width) / 2)
    devY = Math.round(((1 - point.y) * layer.height) / 2)
    draw(speech.back, camera, aisle)
    if (!close) draw(speech.front, camera, aisle)
  }
}
