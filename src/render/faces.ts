import { roster, type Rider } from '../data/roster'
import { canvas, tint } from './blocks'

export const faces = [
  'idle',
  'smirk',
  'wide',
  'laugh',
  'howl',
  'ohh',
  'puff',
  'shout',
  'flat',
  'twitch',
  'cringe',
  'crumble',
  'clapback',
  'battle',
  'smug',
  'hurt',
  'dizzy',
  'rage',
] as const
export type Expression = (typeof faces)[number]
// Composure drains one face at a time: deadpan, side-eye, twitch, wince, wobble, scream.
export const devFaces: Expression[] = ['flat', 'smirk', 'twitch', 'cringe', 'crumble', 'shout']

export function face(r: Rider, expression: Expression, glance: number, blink: boolean, c = canvas(32, 32)) {
  function dot(color: number, x: number, y: number, w: number, h: number) {
    c.fillStyle = '#' + color.toString(16).padStart(6, '0')
    c.fillRect(x, y, w, h)
  }
  const { skin, hair, name } = r
  const shadow = tint(skin, 0.67),
    deep = tint(skin, 0.34),
    light = tint(skin, 1.23)
  const ink = 0x191329,
    cream = 0xfff9df,
    tear = 0x8df0ff,
    tongue = 0xff655e
  const is = (...options: Expression[]) => options.includes(expression)
  const laugh = is('laugh', 'howl'),
    wide = is('wide', 'ohh', 'shout'),
    squeeze = laugh || is('cringe', 'puff'),
    heavy = is('flat', 'smirk', 'smug'),
    upset = is('cringe', 'crumble', 'twitch', 'hurt'),
    fierce = is('battle', 'clapback', 'rage')
  dot(skin, 0, 0, 32, 32)
  dot(shadow, 0, 0, 32, 7)
  dot(shadow, 0, 0, 2, 32)
  dot(light, 2, 8, 1, 11)
  dot(shadow, 30, 0, 2, 32)
  dot(shadow, 0, 29, 32, 3)
  dot(light, 11, 8, 9, 2)
  for (const left of [true, false]) {
    const x = left ? 5 : 20
    const brow = name === 'Ginger' ? 0xa33518 : hair
    // Raised for surprise, one cocked for a side-eye, flat and low for a deadpan.
    const y = is('ohh') ? 6 : wide ? 7 : is('flat') ? 12 : fierce ? 11 : is('smug') ? (left ? 8 : 11) : glance && left ? 8 : laugh || upset ? 9 : 11
    dot(brow, x, y, 7, 2)
    if (upset) dot(brow, left ? x + 5 : x - 1, y - 1, 3, 2)
    else if (!is('flat')) dot(brow, x + (left ? -1 : 6), y + 1, 2, 2)
    if (is('shout', 'cringe')) dot(ink, left ? 10 : 19, y + 2, 3, 2)
    if (fierce) {
      // Brows hammered down toward the nose.
      dot(brow, left ? x + 3 : x, y + 1, 4, 2)
      dot(brow, left ? x + 5 : x - 1, y + 2, 3, 2)
      if (is('clapback')) dot(brow, left ? x + 6 : x - 2, y + 4, 3, 2)
      dot(deep, left ? 14 : 16, 11, 2, 4)
    }
    dot(shadow, x - 1, 15, 9, 5)
    const half = heavy || (expression === 'twitch' && left)
    if (is('dizzy')) {
      // Two pixel spirals.
      dot(cream, x, 12, 7, 8)
      for (const [a, b, w, h] of [[0, 0, 7, 1], [6, 0, 1, 8], [0, 7, 7, 1], [0, 2, 1, 6], [0, 2, 5, 1], [4, 2, 1, 4], [2, 5, 3, 1]])
        dot(ink, x + a, 12 + b, w, h)
    } else if (is('hurt') && left) {
      for (let k = 0; k < 4; k++) for (const row of [13 + k, 19 - k]) dot(ink, x + 1 + k, row, 2, 1)
    } else if (blink || squeeze) {
      // Laughs arch up; winces fold down toward the nose.
      dot(ink, x, 16, 7, 2)
      if (laugh) {
        dot(ink, x + 1, 15, 5, 1)
        dot(ink, x - 1, 17, 1, 2)
        dot(ink, x + 7, 17, 1, 2)
        dot(shadow, x + 1, 17, 5, 1)
      } else if (squeeze) {
        dot(ink, left ? x + 5 : x, 15, 2, 4)
        dot(ink, left ? x : x + 5, 14, 2, 2)
      }
    } else {
      const top = wide ? 12 : half ? 16 : fierce ? 15 : 14
      dot(ink, x, top - 1, 7, 1)
      dot(is('rage') ? 0xffe14d : cream, x, top, 7, 20 - top)
      const pupil = x + 2 + glance * 2
      const small = is('wide', 'ohh', 'twitch') && !half
      dot(ink, pupil, small ? 15 : Math.max(top, 14), small ? 2 : 3, small ? 3 : 20 - Math.max(top, 14))
      dot(is('rage') ? 0xff2b1f : 0xffffff, pupil, Math.max(top, 14), 1, 1)
      if (half) {
        dot(shadow, x, 14, 7, 1)
        dot(ink, x - 1, 15, 9, 1)
      }
      if (is('crumble')) {
        dot(tear, x, 18, 7, 2)
        dot(0xffffff, x + 1, 18, 2, 1)
        dot(tear, left ? x : x + 5, 20, 2, 5)
      }
    }
    if (laugh) dot(tear, left ? 3 : 27, 18, 2, expression === 'howl' ? 8 : 4)
    dot(tint(skin, 0.86), x - 1, 21, 7, 1)
    dot(is('cringe', 'puff', 'shout', 'rage', 'hurt') || laugh ? 0xf0705a : shadow, x, 21, 4, 1)
    if (is('rage')) dot(0xff5a3c, left ? 3 : 23, 22, 6, 1)
    if (name === 'Ginger') for (let k = 0; k < 4; k++) dot(0xc25c36, x + k * 2, 21 + (k % 2) * 2, 1, 1)
    if (name === 'Jersey') {
      // Glasses hop off his nose when he loses it.
      const slip = laugh ? 1 : 0
      for (const row of [12 + slip, 20 + slip]) dot(ink, x - 2, row, 11, 1)
      for (const col of [-2, 8]) dot(ink, x + col, 12 + slip, 1, 8)
      dot(ink, 13, 15 + slip, 6, 1)
      dot(ink, left ? 0 : 28, 14, 4, 1)
      dot(0xe6fbff, x - 1, 13 + slip, 3, 1)
      dot(0xbbeafa, x - 1, 14 + slip, 1, 2)
    }
  }
  dot(shadow, 14, 17, 3, 4)
  dot(deep, 14, 20, 5, 1)
  dot(light, 15, 18, 3, 2)
  if (name === 'Dev') {
    dot(hair, 0, 26, 32, 6)
    for (let n = 0; n < 3; n++) {
      dot(hair, n * 3, 17 + n * 3, 4, 13 - n)
      dot(hair, 28 - n * 3, 17 + n * 3, 4, 13 - n)
    }
    dot(hair, 10, 22, 12, 3)
    dot(hair, 8, 23, 16, 3)
    for (const [x, y] of [
      [3, 25],
      [6, 29],
      [12, 30],
      [19, 30],
      [25, 29],
      [28, 25],
    ])
      dot(tint(hair, 2.6), x, y, 2, 1)
  } else if (name === 'Jersey') {
    for (let x = 1; x < 32; x += 2) dot(deep, x, 29 - Math.floor(Math.abs(x - 16) / 4), 1, 2)
  }
  if (is('cringe', 'crumble', 'shout') && name === 'Dev') {
    dot(tear, 26, 9, 2, 4)
    dot(0xffffff, 26, 11, 1, 1)
    dot(tear, 3, 12, 1, 3)
  }
  // An open mouth needs its own colour or it disappears into the beard.
  const maw = name === 'Dev' ? 0x7a1f2e : ink
  if (is('rage')) {
    // Vein, steam, and every tooth he owns.
    for (const [x, y, w, h] of [[23, 7, 5, 1], [25, 5, 1, 5]]) dot(0xe2372f, x, y, w, h)
    dot(maw, 7, 22, 18, 9)
    dot(cream, 8, 23, 16, 2)
    dot(cream, 8, 28, 16, 2)
    for (let x = 10; x < 24; x += 3) for (const y of [23, 28]) dot(ink, x, y, 1, 2)
    dot(tongue, 11, 26, 10, 2)
  } else if (is('clapback')) {
    // Mid-shout, corners dragged down.
    dot(maw, 12, 20, 8, 2)
    dot(maw, 10, 22, 12, 3)
    dot(maw, 8, 25, 16, 3)
    dot(cream, 12, 21, 8, 1)
    dot(cream, 10, 27, 12, 1)
    dot(tongue, 11, 24, 10, 3)
  } else if (is('battle')) {
    dot(ink, 9, 23, 14, 6)
    dot(cream, 10, 24, 12, 4)
    dot(ink, 10, 26, 12, 1)
    for (const x of [12, 15, 18, 21]) dot(deep, x, 24, 1, 4)
  } else if (is('smug')) {
    dot(ink, 10, 25, 11, 2)
    dot(ink, 20, 23, 3, 2)
    dot(ink, 22, 21, 2, 2)
    dot(cream, 12, 25, 8, 1)
  } else if (is('hurt')) {
    dot(ink, 10, 23, 10, 6)
    dot(ink, 19, 24, 4, 4)
    dot(cream, 11, 24, 9, 1)
    dot(tongue, 12, 27, 7, 1)
    dot(tear, 26, 14, 2, 4)
  } else if (is('dizzy')) {
    for (let k = 0; k < 6; k++) dot(ink, 9 + k * 2, 24 + (k % 2) * 2, 2, 2)
    dot(tongue, 16, 27, 5, 4)
    dot(tint(tongue, 0.7), 18, 27, 1, 3)
  } else if (is('howl', 'shout')) {
    dot(maw, 8, 22, 16, 9)
    dot(cream, 9, 22, 14, 2)
    dot(tongue, 11, 27, 10, 3)
  } else if (laugh) {
    dot(ink, 9, 23, 14, 6)
    dot(cream, 10, 23, 12, 2)
    dot(tongue, 12, 27, 8, 2)
  } else if (is('ohh')) {
    dot(ink, 12, 22, 8, 8)
    dot(ink, 11, 24, 10, 4)
    dot(tongue, 13, 27, 6, 2)
  } else if (is('puff')) {
    dot(light, 2, 22, 6, 5)
    dot(light, 24, 22, 6, 5)
    dot(0xf0705a, 3, 24, 4, 2)
    dot(0xf0705a, 25, 24, 4, 2)
    dot(ink, 14, 24, 4, 3)
  } else if (is('wide')) {
    dot(ink, 13, 23, 6, 5)
    dot(0xdf7669, 15, 27, 3, 1)
  } else if (is('cringe')) {
    dot(ink, 9, 23, 14, 5)
    dot(cream, 10, 24, 12, 3)
    dot(deep, 11, 25, 10, 1)
    for (const x of [13, 16, 19]) dot(deep, x, 24, 1, 3)
  } else if (is('crumble', 'twitch')) {
    // A wobbling line, one pixel off per step.
    for (let k = 0; k < 6; k++) dot(name === 'Dev' ? 0xf2a57e : ink, 10 + k * 2, 25 + (k % 2), 2, 1)
    if (is('crumble')) for (let k = 0; k < 6; k++) dot(ink, 10 + k * 2, 26 + (k % 2), 2, 2)
  } else if (expression === 'smirk' && name !== 'Dev') {
    dot(ink, 10, 24, 12, 3)
    dot(cream, 11, 24, 10, 2)
    dot(ink, 21, 22, 2, 3)
  } else {
    dot(name === 'Dev' ? 0xd98a66 : deep, 11, 25, 10, 1)
    dot(ink, 11, 26, 10, 1)
  }
  return c
}

// Mugshots borrow a flat version of the hair that lives in 3D on the bus.
export function portrait(i: number, expression: Expression, glance = 0) {
  const r = roster[i]
  const c = canvas(32, 32)
  const beanie = r.style === 'beanie'
  const hair = beanie ? 0xf09a1a : r.hair
  const css = (color: number) => '#' + color.toString(16).padStart(6, '0')
  const high = css(tint(hair, beanie || r.name === 'Ginger' ? 1.35 : 2.2))
  c.fillStyle = css(tint(r.top, 0.85))
  c.fillRect(3, 29, 26, 3)
  c.drawImage(face(r, expression, glance, false).canvas, 3, 6, 26, 26)
  c.fillStyle = css(hair)
  const drop = { part: 13, fringe: 11, fluff: 12, locs: 20, twists: 13 }[r.style as string] ?? 9
  c.fillRect(1, 2, 30, 8)
  c.fillRect(4, 0, 24, 4)
  for (const x of [1, 28]) c.fillRect(x, 8, 3, drop)
  if (beanie) {
    c.fillStyle = high
    c.fillRect(0, 7, 32, 5)
    c.fillStyle = '#fff5da'
    c.fillRect(13, 8, 6, 3)
    return c
  }
  if (r.style === 'part') for (const side of [-1, 1]) for (let k = 0; k < 6; k++) c.fillRect(16 + side * (2 + k * 2) - 1, 9, 3, 1 + k)
  else if (r.style !== 'fade' && r.style !== 'quiff') for (let x = 4; x < 28; x += 4) c.fillRect(x, 10, 3, 1 + ((x * 3) % 4))
  c.fillStyle = high
  for (const [x, y, w] of [[5, 2, 7], [15, 1, 6], [22, 4, 6], [3, 6, 4], [11, 6, 7]]) c.fillRect(x, y, w, 1)
  if (r.style === 'locs' || r.style === 'twists') for (const x of [1, 6, 11, 17, 23, 28]) c.fillRect(x, 9, 2, 2)
  return c
}
