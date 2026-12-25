import { routes } from '../data/economy'
import { lastLine, type Ride } from '../game'
import { canvas } from '../render/blocks'
import { center, measure, write } from '../render/glyphs'

// Champaign–Urbana on a 200 by 120 grid: north is up, Green Street runs through the middle.
type Point = readonly [number, number]
const paths: Point[][] = [
  [[90, 50], [114, 50], [114, 84], [90, 84], [90, 96], [68, 96], [68, 50], [90, 50]],
  [[26, 32], [90, 32], [90, 46], [136, 46], [136, 14], [158, 14]],
  [[50, 60], [50, 14], [110, 14], [110, 42], [178, 42], [178, 64]],
  [[68, 112], [94, 112], [94, 68], [136, 68], [136, 100], [158, 100]],
  [[8, 50], [192, 50]],
  [[26, 6], [26, 96], [50, 96], [50, 78], [86, 78]],
  [[8, 64], [64, 64], [64, 72], [158, 72], [158, 24], [192, 24]],
  [[26, 108], [118, 108], [118, 28], [170, 28], [170, 6]],
  [[40, 6], [40, 90], [150, 90], [150, 56], [178, 56], [178, 80]],
  [[6, 104], [44, 82], [84, 60], [124, 40], [160, 20], [196, 4]],
]
export const arches: Point = [58, 42]
export const width = 200,
  height = 120

const walk = (path: Point[], visit: (x: number, y: number) => void) => {
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1],
      [bx, by] = path[i]
    const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay))
    for (let k = 0; k <= steps; k++) visit(Math.round(ax + ((bx - ax) * k) / steps), Math.round(ay + ((by - ay) * k) / steps))
  }
}

function paintTown() {
  const c = canvas(width, height)
  const dot = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  dot('#141c3f', 0, 0, width, height)
  const streets = [14, 32, 50, 68, 84, 96],
    avenues = [26, 50, 68, 90, 114, 136, 158, 178]
  // City blocks, a few of them with the lights on.
  for (let i = 0; i <= avenues.length; i++)
    for (let j = 0; j <= streets.length; j++) {
      const x = i ? avenues[i - 1] + 2 : 2,
        y = j ? streets[j - 1] + 2 : 2
      const w = (avenues[i] ?? width - 1) - x - 1,
        h = (streets[j] ?? height - 1) - y - 1
      dot('#243063', x, y, w, h)
      for (let k = 0; k < (w * h) / 42; k++) {
        const seed = i * 31 + j * 17 + k * 7
        const bx = x + 1 + ((seed * 13) % Math.max(1, w - 5)),
          by = y + 1 + ((seed * 7) % Math.max(1, h - 4))
        dot(seed % 5 ? '#33427c' : '#465498', bx, by, 4, 3)
        if (seed % 3 === 0) dot('#ffc65c', bx + 1, by + 1, 1, 1)
      }
    }
  for (const y of streets) dot('#0d1330', 0, y - 1, width, 2)
  for (const x of avenues) dot('#0d1330', x - 1, 0, 2, height)
  // Boneyard Creek, the Quad, the south farms.
  for (let x = 0; x < width; x++) dot('#2f7fc4', x, 23 + Math.round(Math.sin(x * 0.09) * 3 + (x > 120 ? (x - 120) * 0.12 : 0)), 1, 2)
  dot('#2f7a4c', 95, 55, 16, 26)
  for (let k = 0; k < 13; k++) dot('#8fc27a', 96 + k, 57 + k * 2 - (k > 6 ? 1 : 0), 1, 1)
  for (let k = 0; k < 13; k++) dot('#8fc27a', 109 - k, 57 + k * 2 - (k > 6 ? 1 : 0), 1, 1)
  for (let k = 0; k < 46; k++) dot(k % 2 ? '#2f7a4c' : '#256340', 118 + ((k * 23) % 78), 100 + ((k * 11) % 18), 3, 2)
  // Altgeld, Foellinger, the stadium, State Farm Center, Krannert, Grainger.
  dot('#d9c7a0', 96, 50, 3, 7)
  dot('#ffe9a8', 97, 48, 1, 2)
  dot('#b9c6e8', 99, 82, 9, 3)
  dot('#7fd0e8', 101, 80, 5, 2)
  dot('#c98a6a', 52, 98, 13, 9)
  dot('#3f9a5a', 55, 100, 7, 5)
  for (const [x, w] of [[73, 14], [75, 10], [77, 6]]) dot('#e4e9f6', x, 106 - (14 - w) / 2, w, 2)
  dot('#caa07a', 120, 36, 11, 6)
  dot('#ffe2a0', 121, 38, 9, 1)
  dot('#d98a5a', 96, 28, 13, 5)
  dot('#ffc65c', 98, 30, 9, 1)
  return c.canvas
}

let town: HTMLCanvasElement | undefined
export function paintMap(c: CanvasRenderingContext2D, s: Ride, chosen: number, tick: number) {
  town ??= paintTown()
  c.drawImage(town, 0, 0)
  const dot = (color: string, x: number, y: number, size: number) => {
    c.fillStyle = color
    c.fillRect(x - (size >> 1), y - (size >> 1), size, size)
  }
  for (const [name, x, y] of [['CHAMPAIGN', 3, 3], ['URBANA', 163, 109]] as const) {
    c.fillStyle = '#0a0d20'
    c.fillRect(x - 2, y - 2, measure(name) + 4, 11)
    write(c, name, x, y, '#aeb9ee')
  }
  const reached = (i: number) => i <= s.route || s.mastery > 0
  const order = paths.map((_, i) => i).filter((i) => i !== chosen)
  for (const i of [...order, ...(chosen < paths.length ? [chosen] : [])]) {
    const on = i === chosen
    if (on) walk(paths[i], (x, y) => dot('#0a0d20', x, y, 5))
    let n = 0
    walk(paths[i], (x, y) => {
      // Lines you have not reached yet are still on the drawing board.
      if (reached(i) || on || n % 4 < 2) dot(reached(i) || on ? routes[i].color : '#7486cf', x, y, on ? 3 : reached(i) ? 2 : 1)
      n++
    })
    for (const [x, y] of paths[i]) {
      dot('#0a0d20', x, y, on ? 7 : 3)
      if (on) dot('#fff6df', x, y, 5)
      if (on) dot(routes[i].color, x, y, 3)
    }
  }
  // The final stop waits on Green, dark until the last line is done.
  const [ax, ay] = arches
  const lit = s.route === lastLine || s.mastery > 0 || chosen === paths.length
  c.fillStyle = '#0a0d20'
  c.fillRect(ax - 8, ay - 7, 17, 13)
  c.fillStyle = lit ? '#d2202a' : '#3a2440'
  c.fillRect(ax - 7, ay - 6, 15, 11)
  c.fillStyle = lit && (chosen !== paths.length || tick % 4) ? '#ffc72c' : '#7a5a3a'
  for (const side of [-3, 3]) for (const [x, y, h] of [[-2, -1, 5], [-1, -3, 2], [0, -4, 1], [1, -3, 2], [2, -1, 5]]) c.fillRect(ax + side + x, ay + y, 1, h)
  if (chosen >= paths.length) return
  // A tiny bus runs the chosen line.
  const spots: Point[] = []
  walk(paths[chosen], (x, y) => void spots.push([x, y]))
  const lapped = (tick * 2) % (spots.length * 2)
  const [bx, by] = spots[lapped < spots.length ? lapped : spots.length * 2 - 1 - lapped]
  c.fillStyle = '#0a0d20'
  c.fillRect(bx - 5, by - 4, 11, 8)
  c.fillStyle = '#f6fbff'
  c.fillRect(bx - 4, by - 3, 9, 3)
  c.fillStyle = '#1155a9'
  c.fillRect(bx - 4, by, 9, 3)
  c.fillStyle = '#ff6522'
  c.fillRect(bx - 4, by, 9, 1)
  const number = routes[chosen].line.split(' ')[0]
  const [nx, ny] = paths[chosen][0]
  const wide = measure(number) + 4
  const x = Math.min(width - wide - 1, Math.max(1, nx + 5)),
    y = Math.min(height - 12, Math.max(1, ny - 13))
  c.fillStyle = '#0a0d20'
  c.fillRect(x - 1, y - 1, wide + 2, 13)
  c.fillStyle = routes[chosen].color
  c.fillRect(x, y, wide, 11)
  center(c, number, x + wide / 2, y + 2, '#161c42')
}

export function nearest(x: number, y: number) {
  if (Math.abs(x - arches[0]) < 10 && Math.abs(y - arches[1]) < 9) return paths.length
  let best = 9,
    found = -1
  paths.forEach((path, i) =>
    walk(path, (px, py) => {
      const gap = Math.hypot(px - x, py - y)
      if (gap < best) {
        best = gap
        found = i
      }
    }),
  )
  return found
}
