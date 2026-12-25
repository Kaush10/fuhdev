import { thresholds, tier } from './game'
import { canvas } from './render/blocks'
import { tierColors } from './render/effects'
import { measure, write } from './render/glyphs'

const rows = 11
const amber = '#ffc845'
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
type Message = { badge: string; color: string; text: string; ink: string }

// Real destination signs are lamps behind glass. Each lamp covers whole device pixels, so the grid
// stays even at every width.
export function marquee(node: HTMLCanvasElement) {
  const screen = node.getContext('2d')!
  const lamps = canvas(1, rows)
  let grid = canvas(1, 1)
  let next: Message = { badge: '', color: amber, text: '', ink: amber }
  let last = next,
    pinned: Message | undefined
  let roll = 0,
    hold = 0,
    chase = -1

  function draw(message: Message, y: number) {
    const cols = lamps.canvas.width
    let { badge, text } = message
    const width = () => (badge ? measure(badge) + 8 : 0) + measure(text)
    // Narrow signs drop the line name first, then the "NEXT".
    if (width() > cols - 4) badge = badge.split(' ')[0]
    if (width() > cols - 4) text = text.replace(/^\S+ /, '')
    let x = Math.max(1, Math.floor((cols - width()) / 2))
    if (badge) {
      lamps.fillStyle = message.color
      lamps.fillRect(x, y, measure(badge) + 4, 9)
      write(lamps, badge, x + 2, y + 1, '#1b0d08')
      x += measure(badge) + 8
    }
    write(lamps, text, x, y + 1, message.ink)
  }
  function paint() {
    const cols = lamps.canvas.width
    lamps.fillStyle = '#301a0e'
    lamps.fillRect(0, 0, cols, rows)
    const message = pinned ?? next
    const drop = Math.round(roll * rows)
    draw(message, 1 + drop)
    if (drop) draw(last, 1 + drop - rows)
    if (chase >= 0) {
      for (let x = 0; x < cols; x++) {
        lamps.fillStyle = (x + chase) % 4 < 2 ? '#fff3b0' : '#ff5a3c'
        lamps.fillRect(x, 0, 1, 1)
        lamps.fillRect(cols - 1 - x, rows - 1, 1, 1)
      }
    }
    screen.imageSmoothingEnabled = false
    screen.drawImage(lamps.canvas, 0, 0, node.width, node.height)
    screen.drawImage(grid.canvas, 0, 0)
  }
  new ResizeObserver(() => {
    if (!node.clientWidth) return
    const cell = Math.max(2, Math.round((node.clientHeight / rows) * devicePixelRatio))
    const cols = Math.floor((node.clientWidth * devicePixelRatio) / cell)
    lamps.canvas.width = cols
    node.width = cols * cell
    node.height = rows * cell
    grid = canvas(node.width, node.height)
    grid.fillStyle = '#150b09a8'
    const gap = Math.max(1, Math.round(cell / 6))
    for (let x = 0; x < cols; x++) grid.fillRect((x + 1) * cell - gap, 0, gap, node.height)
    for (let y = 0; y < rows; y++) grid.fillRect(0, (y + 1) * cell - gap, node.width, gap)
    paint()
  }).observe(node)

  function change(from: Message) {
    last = from
    roll = still ? 0 : 1
    paint()
  }
  return {
    say(badge: string, color: string, text: string) {
      if (next.badge === badge && next.text === text) return
      const from = next
      next = { badge, color, text, ink: amber }
      if (!pinned) change(from)
    },
    flash(text: string, ink: string, seconds: number) {
      const from = pinned ?? next
      pinned = { badge: '', color: ink, text, ink }
      hold = seconds
      change(from)
    },
    step(dt: number, party: boolean) {
      if (pinned) {
        hold -= dt
        if (hold <= 0) {
          const from = pinned
          pinned = undefined
          change(from)
        }
      }
      const lap = party ? Math.floor(performance.now() / 90) : -1
      const previous = Math.round(roll * rows)
      if (roll > 0) roll = Math.max(0, roll - dt / 0.24)
      if (previous === Math.round(roll * rows) && lap === chase) return
      chase = lap
      paint()
    },
  }
}

// A yell slams the meter to its full volume. Between yells it listens to the bus.
export function meter(node: HTMLCanvasElement) {
  const c = node.getContext('2d')!
  const range = 320
  const css = tierColors.map((color) => '#' + color.toString(16).padStart(6, '0'))
  const colors: string[] = []
  const notch: boolean[] = []
  let bars = 0,
    level = 0,
    peak = 0,
    hold = 0,
    drawn = -1
  new ResizeObserver(() => {
    if (!node.clientWidth) return
    bars = Math.floor(node.clientWidth / 6)
    node.width = bars * 3
    node.height = 7
    for (let i = 0; i < bars; i++) {
      const at = (i / bars) * range
      colors[i] = css[tier(at)]
      notch[i] = thresholds.some((n) => n > at && n <= at + range / bars)
    }
    drawn = -1
  }).observe(node)
  return {
    hit(db: number) {
      level = peak = db
      hold = 0.8
    },
    step(dt: number, db: number, pulse: number, inhale: number) {
      const room = db * (0.3 + 0.13 * pulse + Math.random() * 0.05) * (1 - inhale * 0.85)
      level = Math.max(room, level - dt * 210)
      hold -= dt
      if (hold < 0) peak = Math.max(level, peak - dt * 90)
      const lit = Math.min(bars, Math.round((level / range) * bars))
      const top = Math.min(bars - 1, Math.round((peak / range) * bars))
      const state = lit * 1000 + top
      if (state === drawn) return
      drawn = state
      c.clearRect(0, 0, node.width, node.height)
      for (let i = 0; i < bars; i++) {
        const on = i < lit || i === top
        c.globalAlpha = on ? 1 : 0.2
        c.fillStyle = i === top ? '#fffbe0' : colors[i]
        const step = notch[i]
        c.fillRect(i * 3, step ? 0 : 1, 2, step ? 7 : 5)
      }
    },
  }
}
