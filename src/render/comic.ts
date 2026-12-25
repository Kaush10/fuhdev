import { Vector3, type Group, type PerspectiveCamera } from 'three'
import { lines, type banter } from '../banter'
import { canvas } from './blocks'
import type { Shot } from './bus'
import { measure, write } from './glyphs'

const ink = '#0a1029'
const backRow = [2, 4, 5, 6]
const frontRow = [7, 8]
function card(text: string, fill: string) {
  const width = measure(text) + 12
  const c = canvas(width, 18)
  c.fillStyle = ink
  c.fillRect(0, 3, width, 12)
  c.fillRect(3, 0, width - 6, 18)
  c.fillRect(1, 1, width - 2, 15)
  c.fillStyle = fill
  c.fillRect(2, 4, width - 4, 9)
  c.fillRect(4, 2, width - 8, 13)
  c.fillRect(3, 3, width - 6, 11)
  write(c, text, 6, 5, ink)
  return c.canvas
}

export function comic(layer: HTMLCanvasElement, heads: Group[], speech: ReturnType<typeof banter>) {
  const ctx = layer.getContext('2d')!
  const colors = ['#76faff', '#fff9de', '#ffdc37']
  const fills = lines.map((_, i) => colors[i === 0 ? 0 : i < 7 ? 1 : 2])
  const cards = lines.map((row, i) => row.map((line) => card(line, fills[i])))
  const point = new Vector3()
  // Only measure on layout changes. Drawing a callout never forces a HUD reflow.
  const [header, sign, status] = ['header', '#line', '#status'].map((id) => document.querySelector(id)!)
  const prompt = document.querySelector<HTMLElement>('#event')!
  let inset = 2
  let limit = 0
  const resize = new ResizeObserver(() => {
    // Phones stack the whole header above the riders. Wide screens only put the sign there.
    const above = layer.width < layer.height ? [header] : [sign, status]
    const bottom = Math.max(...above.map((node) => node.getBoundingClientRect().bottom))
    limit = Math.ceil(((bottom + 8) * layer.height) / layer.clientHeight)
    inset =
      layer.width < layer.height && !prompt.hidden && prompt.dataset.bonus === '2'
        ? Math.ceil(((prompt.getBoundingClientRect().right + 8) * layer.width) / layer.clientWidth)
        : 2
  })
  for (const node of [layer, header, sign, status, prompt]) resize.observe(node)
  let dirty = false,
    left = 0,
    right = 0,
    top = 0,
    devX = 0,
    devY = 0,
    radius = 0
  function draw(slot: typeof speech.front, camera: PerspectiveCamera, aisle: boolean, { ahead, rear }: Shot) {
    if (slot.time <= 0) return
    const { width: w, height: h } = layer
    const i = slot.rider
    const image = cards[i][slot.line]
    point.set(0, 0.58, 0).applyMatrix4(heads[i].matrixWorld).project(camera)
    if (point.z > 1 || point.z < 0 || Math.abs(point.x) > 1) return
    if (!slot.pinned && point.y > 1 - (2 * (limit + 13)) / h) return
    const tip = Math.round(((1 + point.x) * w) / 2)
    const width = Math.min(image.width, w - inset - 2)
    const x = Math.min(w - width - 2, Math.max(inset, tip - (width >> 1)))
    let y = Math.round(((1 - point.y) * h) / 2) - 24
    // In either close-up, lift the bubble above the faces behind the speaker.
    const row = rear ? backRow : ahead && i >= 9 ? frontRow : undefined
    if (row) {
      for (const rider of row) {
        point.set(0, 0.58, 0).applyMatrix4(heads[rider].matrixWorld).project(camera)
        y = Math.min(y, Math.round(((1 - point.y) * h) / 2) - 24)
      }
      if (y + 9 < limit) return
    }
    const acrossDev = x < devX + radius && x + width > devX - radius
    if (acrossDev) y = Math.min(y, devY - radius - 24)
    if (x < right && x + width > left && Math.abs(y - top) < 24) y = top - 25
    if (i < 7 && aisle) y = Math.min(y, Math.floor(h * (w < h ? 0.32 : 0.13)))
    y = Math.max(y, limit)
    if (acrossDev && y + 22 > devY - radius) return
    if (x < right && x + width > left && Math.abs(y - top) < 24) return
    if (y > h * 0.61) return
    ctx.drawImage(image, x, y, width, image.height)
    const tail = Math.max(x + 10, Math.min(x + width - 10, tip))
    ctx.fillStyle = ink
    ctx.fillRect(tail - 6, y + 17, 11, 2)
    ctx.fillRect(tail - 4, y + 19, 7, 2)
    ctx.fillRect(tail - 2, y + 21, 3, 2)
    ctx.fillStyle = fills[i]
    ctx.fillRect(tail - 4, y + 14, 7, 3)
    ctx.fillRect(tail - 2, y + 17, 3, 2)
    left = x
    right = x + width
    top = y
    dirty = true
  }
  return (camera: PerspectiveCamera, shot: Shot, aisle: boolean) => {
    if (dirty) ctx.clearRect(0, 0, layer.width, layer.height)
    dirty = false
    if (speech.back.time <= 0 && speech.front.time <= 0) return
    left = right = 0
    point.setFromMatrixPosition(heads[0].matrixWorld).applyMatrix4(camera.matrixWorldInverse)
    radius = Math.ceil((0.32 * layer.height * camera.projectionMatrix.elements[5]) / -point.z)
    point.applyMatrix4(camera.projectionMatrix)
    devX = Math.round(((1 + point.x) * layer.width) / 2)
    devY = Math.round(((1 - point.y) * layer.height) / 2)
    draw(speech.back, camera, aisle, shot)
    if (!shot.rear) draw(speech.front, camera, aisle, shot)
  }
}
