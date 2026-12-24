import * as T from 'three'
import { roster, type Rider } from '../data/roster'
import { box, canvas, group, panel, tint } from './blocks'
import type { Ride } from '../game'

export function face(r: Rider, laugh: number, glance: number, blink: boolean) {
  const c = canvas(32, 32)
  const rect = (color: number, x: number, y: number, w: number, h: number) => {
    c.fillStyle = '#' + color.toString(16).padStart(6, '0')
    c.fillRect(x, y, w, h)
  }
  const skin = r.skin,
    hair = r.hair,
    ink = 0x20182b
  const shadow = tint(skin, 0.64),
    deep = tint(skin, 0.36)
  rect(skin, 0, 0, 32, 32)
  rect(shadow, 0, 0, 32, 8)
  rect(shadow, 0, 0, 2, 32)
  rect(shadow, 30, 0, 2, 32)
  rect(shadow, 0, 29, 32, 3)
  for (const x of [5, 20]) {
    const brow = r.name === 'Ginger' ? 0xa33518 : hair
    const y = (glance && x === 5 ? 9 : 11) - (laugh === 2 ? 2 : 0)
    rect(brow, x, y, 7, 2)
    rect(brow, x === 5 ? 4 : 26, y + 1, 2, 2)
    rect(shadow, x, 15, 7, 5)
    if (blink || laugh === 2) {
      rect(ink, x, 16, 7, 2)
      rect(ink, x + 2, 15, 3, 1)
    } else {
      rect(0xfff7e4, x, 15, 7, 4)
      const iris = x + 2 + glance * 2
      rect(ink, iris, 14, 3, 5)
      rect(0xffffff, iris, 15, 1, 1)
    }
    rect(tint(skin, 0.84), x - 1, 20, 7, 2)
    rect(shadow, x, 21, 2, 1)
    if (r.name === 'Jersey') {
      rect(ink, x - 2, 13, 11, 1)
      rect(ink, x - 2, 20, 11, 1)
      for (const a of [-2, 8]) rect(ink, x + a, 13, 1, 7)
      rect(ink, 13, 15, 6, 1)
      rect(ink, x === 5 ? 0 : 28, 14, 4, 1)
    }
  }
  rect(shadow, 14, 17, 3, 4)
  rect(deep, 14, 20, 5, 1)
  rect(tint(skin, 1.25), 15, 18, 3, 2)
  if (r.name === 'Dev') {
    rect(hair, 0, 26, 32, 6)
    for (const x of [0, 27]) {
      rect(hair, x, 17, 5, 15)
      rect(hair, x === 0 ? 4 : 23, 23, 5, 6)
      rect(hair, x === 0 ? 8 : 20, 24, 4, 6)
    }
    rect(hair, 10, 22, 12, 3)
    rect(hair, 8, 23, 16, 3)
    rect(tint(hair, 2.2), 10, 29, 12, 1)
  } else if (r.name === 'Jersey') {
    for (let x = 1; x < 32; x += 2) rect(deep, x, 29 - Math.floor(Math.abs(x - 16) / 4), 1, 2)
  }
  if (laugh === 2) {
    rect(ink, 9, 23, 14, 6)
    rect(0xfffaf0, 10, 23, 12, 2)
    rect(0xf75a59, 12, 27, 8, 2)
  } else {
    rect(ink, 10, 24, 13, 3)
    rect(0xfff9e5, 11, 24, 11, laugh ? 2 : 1)
    rect(ink, 22, 23, 2, 2)
    if (!laugh && r.name === 'Dev') rect(0xc37753, 12, 26, 8, 1)
  }
  return c
}

function cut(head: T.Group, r: Rider) {
  const { style, hair } = r
  const high = tint(hair, 1.65)
  box(head, hair, 0, 0.1, -0.22, 0.85, 0.69, 0.4)
  box(head, hair, 0, 0.345, 0, 0.88, 0.27, 0.83)
  for (const side of [-1, 1]) {
    box(head, hair, side * 0.395, 0.19, 0.08, 0.1, 0.32, 0.55)
    box(head, r.skin, side * 0.422, -0.064, 0, 0.11, 0.22, 0.16)
    box(head, tint(r.skin, 0.56), side * 0.48, -0.063, 0.01, 0.012, 0.11, 0.075)
  }
  if (style === 'beanie') {
    box(head, 0xffbb20, 0, 0.43, 0, 0.92, 0.32, 0.89)
    box(head, 0xf48919, 0, 0.3, 0, 0.99, 0.15, 0.96)
    box(head, 0xffd148, 0, 0.61, 0, 0.72, 0.09, 0.72)
    box(head, 0x192541, 0.21, 0.305, 0.49, 0.15, 0.11, 0.03)
    return
  }
  if (style === 'fade') {
    box(head, hair, 0, 0.49, 0, 0.81, 0.31, 0.78)
    box(head, high, 0, 0.655, 0, 0.72, 0.05, 0.7)
    for (const side of [-1, 1]) box(head, 0x57342a, side * 0.432, 0.162, 0, 0.04, 0.04, 0.69)
    return
  }
  const locs = style === 'locs',
    twists = style === 'twists'
  const fluffy = style === 'fluff' || style === 'curls'
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.103
    const wave = Math.sin(i * 8 + hair)
    const part = style === 'part'
    const y = 0.38 + wave * 0.05 - 0.63 * x * x + (part ? 0.13 - Math.abs(x) * 0.46 : 0)
    const length = locs || twists ? 0.35 : style === 'fringe' || fluffy ? 0.34 + wave * 0.08 : 0.27
    box(
      head,
      i % 3 ? hair : high,
      x,
      y,
      0.37 + wave * 0.04,
      0.158,
      length,
      0.18,
      false,
      part ? x * 1.8 : wave * 0.32,
      style === 'quiff' ? -0.5 : 0.15,
    )
    for (const z of [0.16, -0.1, -0.32]) {
      box(
        head,
        i % 2 ? high : hair,
        x,
        y + 0.1,
        z,
        0.19,
        fluffy || twists || style === 'quiff' ? 0.33 : 0.18,
        0.24,
        false,
        wave * 0.33,
      )
    }
    if (locs || twists) {
      for (const side of [-1, 1]) {
        const len = (locs ? 0.85 : 0.42) + wave * 0.16
        box(head, i % 2 ? high : hair, side * 0.45, 0.42 - len / 2, x, 0.14, len, 0.11, false, wave * 0.17)
        box(head, i % 3 ? hair : 0xe99a30, x, 0.44 - len, -0.433, 0.1, 0.09, 0.1)
        box(head, i % 2 ? hair : high, x, 0.48 - len / 2, -0.44, 0.11, len, 0.12)
      }
    }
  }
}

function shirt(body: T.Group, r: Rider, height: number) {
  const c = canvas(32, 32)
  const mark = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const ink = '#1a1830'
  if (r.print === 'jersey') {
    for (let i = 0; i < 8; i++) for (const dir of [-1, 1]) mark(ink, 15 + dir * i, 8 - i, 3, 3)
    for (const x of [0, 28]) mark(ink, x, 0, 4, 32)
    mark(ink, 7, 13, 18, 2)
    mark(ink, 10, 16, 12, 2)
    for (const x of [9, 17]) {
      mark(ink, x, 20, 6, 9)
      mark('white', x + 2, 22, 2, 5)
    }
  } else if (r.print === 'graphic') {
    mark('#1451bc', 4, 10, 24, 12)
    mark('#ff6325', 9, 13, 9, 10)
    mark('white', 13, 16, 15, 2)
  } else if (r.print === 'hood') {
    for (const x of [10, 21]) mark('#ffeacd', x, 2, 1, 11)
    mark('#0002', 5, 22, 22, 8)
  } else return
  panel(body, c, 0.72, height, 0, height / 2, 0.237)
}

export function characters(bus: T.Group) {
  const positions = [
    [0, 0, -3.55],
    [-1.28, 0, -3.63],
    [-0.6, 0.98, -5],
    [1.28, 0, -3.63],
    [-1.84, 0.92, -5],
    [0.6, 0.92, -5],
    [1.84, 0.92, -5],
    [1.46, 0, 2.95],
    [-1.46, 0, 3.1],
    [-1.15, 0, 1.42],
    [1.15, 0, 1.36],
  ]
  const rides = roster.map((r, i) => {
    const front = i >= 7
    const [x, y, z] = positions[i]
    const base = group(bus, x, y, z)
    base.rotation.y = front ? Math.PI + x * 0.41 : -x * 0.09
    if (i === 1 || i === 3) base.scale.setScalar(0.94)
    if (front) base.scale.setScalar(i === 9 ? 0.86 : 0.94)
    const body = group(base, 0, 0.71)
    const h = i === 2 ? 1.092 : 0.745
    const width = i === 4 ? 0.64 : 0.74
    const hoodie = r.print === 'hood'
    box(body, r.top, 0, h / 2, 0, width, h, 0.47)
    box(body, tint(r.top, 0.7), 0, 0.055, 0, width + 0.025, 0.09, 0.49)
    box(body, tint(r.skin, 0.62), 0, h, 0, 0.36, i === 2 ? 0.51 : 0.32, 0.35)
    box(body, tint(r.top, 0.72), 0, h - 0.015, 0.02, 0.46, 0.08, 0.45)
    if (hoodie) box(body, tint(r.top, 0.82), 0, h - 0.06, -0.25, 0.79, 0.27, 0.35)
    shirt(body, r, h)
    if (front) {
      const bag = i === 8 ? 0x11438e : i === 7 ? 0x932c32 : 0x28233e
      box(body, bag, 0, 0.33, -0.32, 0.66, 0.69, 0.25)
      box(body, tint(bag, 1.45), 0, 0.23, -0.47, 0.54, 0.31, 0.12)
      box(body, 0xffd249, 0.12, 0.24, -0.54, 0.15, 0.075, 0.02)
      for (const side of [-1, 1]) box(body, bag, side * 0.26, h - 0.19, 0, 0.095, 0.43, 0.51)
      if (i === 9) for (let j = 0; j < 4; j++) box(body, 0x23223b, 0, j * 0.18 + 0.1, 0, 0.775, 0.16, 0.55)
    }
    const neck = h + (i === 2 ? 0.56 : 0.46)
    const head = group(body, 0, neck, 0.035)
    box(head, r.skin, 0, 0, 0, 0.8, 0.8, 0.76)
    cut(head, r)
    if (i === 0) {
      box(head, r.hair, 0, -0.365, 0.1, 0.76, 0.14, 0.58)
      for (const side of [-1, 1]) box(head, r.hair, side * 0.4, -0.265, 0.16, 0.02, 0.27, 0.44)
    }
    const skin = face(r, 0, 0, false)
    const paint = panel(head, skin, 0.8, 0.8, 0, 0, 0.393)
    let expression = ''
    const arms = [-1, 1].map((side) => {
      const arm = group(body, side * (width / 2 + 0.07), h - 0.13, 0)
      const sleeve = i === 8 ? 0xfff4da : r.top
      box(arm, sleeve, 0, -0.075, 0, 0.235, 0.39, 0.4)
      if (i === 1 || i === 8) box(arm, i === 1 ? 0x15142a : 0xf65b24, 0, -0.18, 0, 0.24, 0.055, 0.41)
      box(arm, hoodie || front ? sleeve : r.skin, 0, -0.385, 0.02, 0.198, 0.38, 0.24)
      box(arm, r.skin, 0, -0.6, 0.085, 0.22, 0.22, 0.24)
      box(arm, r.skin, -side * 0.088, -0.56, 0.19, 0.1, 0.13, 0.13)
      box(base, r.pants, side * 0.21, 0.626, 0.24, 0.355, 0.31, 0.86)
      box(base, r.pants, side * 0.21, 0.39, 0.528, 0.326, 0.59, 0.31)
      box(base, 0xfbf0db, side * 0.21, 0.128, 0.61, 0.355, 0.21, 0.55)
      box(base, 0x283960, side * 0.21, 0.061, 0.61, 0.36, 0.055, 0.56)
      box(base, r.pants, side * 0.21, 0.2, 0.761, 0.198, 0.08, 0.07)
      return arm
    })
    const prop = group(arms[0], 0, -0.7, 0.04)
    const flash = group(prop)
    if (i === 0 || i === 10) {
      box(prop, 0x16182e, 0, 0, 0, 0.272, 0.066, 0.46)
      box(prop, 0x60dcff, 0, 0.036, 0, 0.232, 0.01, 0.414, true)
      box(prop, 0x878ca3, 0.065, -0.04, -0.122, 0.094, 0.025, 0.097)
      if (i === 10) box(flash, 0xfffef1, 0, -0.1, -0.14, 0.43, 0.18, 0.36, true)
    } else if (i === 7) {
      for (let j = 0; j < 5; j++) {
        const size = 0.19 + j * 0.083
        box(prop, j === 4 ? 0xff3327 : 0xfff0d3, 0, -j * 0.1, 0.085, size, 0.105, size)
      }
      box(prop, 0x501c32, 0, -0.46, 0.085, 0.44, 0.02, 0.44)
    }
    return (t: number, s: Ride, level: number, hit: number, inhale: number) => {
      const crash = s.crash > 0,
        rocking = Math.sin(t * 11 + i * 1.7)
      const laugh = crash || ((level >= 2 || s.damage >= 75) && i !== 0 && !front)
      const yell = front && (hit > 0.1 || (!!s.owned[1] && i === 8 && rocking > 0.3) || (!!s.owned[6] && rocking > 0))
      const energy = crash ? 0.19 : laugh || yell ? 0.04 + level * 0.018 : 0.008
      body.position.y = 0.71 + Math.abs(rocking) * energy
      body.rotation.z = Math.sin(t * 2 + i) * (0.027 + energy)
      body.rotation.x = front ? hit * 0.28 - inhale * 0.24 : i === 0 && level >= 3 ? 0.29 : rocking * energy
      head.position.y = neck + 0.018 * Math.sin(4 * t + i) - (i === 0 && level >= 3 && !crash ? 0.14 : 0)
      head.rotation.x =
        i === 0 && (!level || (s.damage >= 50 && s.damage < 75)) && !crash ? 0.25 : laugh || yell ? -0.16 : 0.02
      head.rotation.y =
        (front
          ? (x > 0 ? 1 : -1) * (0.65 + 0.36 * Math.sin(1.4 * t + i))
          : i === 0 && level === 1
            ? -0.29
            : laugh
              ? -x * 0.16
              : 0) +
        0.055 * Math.sin(t * 2 + i)
      const look = i === 0 && (level === 1 || (s.damage >= 25 && s.damage < 50)) ? -1 : 0
      const smile = laugh || yell ? 2 : level || i ? 1 : 0
      const blink = (t + i * 0.79) % 4.1 < 0.105
      const key = '' + look + smile + blink
      if (key !== expression) {
        expression = key
        skin.drawImage(face(r, smile, look, blink).canvas, 0, 0)
        paint.material.map!.needsUpdate = true
      }
      const scroll = i === 0 && s.damage >= 50 && s.damage < 75
      prop.visible = i === 0 ? !crash && (scroll || level < 3) : i === 10 ? !!s.owned[3] : i === 7 && !!s.owned[5]
      flash.visible = Math.sin(t * 5) > 0.9
      arms.forEach((arm, j) => {
        const sign = j ? 1 : -1
        const up = crash || (yell && (i === 8 || s.owned[0])) || (laugh && j === i % 2)
        const propUp = prop.visible && !j
        arm.rotation.x = propUp
          ? i === 0
            ? -1.74 + (scroll ? rocking * 0.19 : 0)
            : -1.86
          : up
            ? -2.34 + rocking * 0.38
            : front && i === 9 && s.owned[2]
              ? -1 + 0.54 * Math.sin(t * 10 + j * 3)
              : front && yell
                ? -1.72
                : -0.53 + rocking * 0.055
        const nudge = laugh && ((i === 1 && j === 1) || (i === 3 && j === 0))
        if (nudge) arm.rotation.x = -0.96
        arm.rotation.y = -sign * (nudge ? 1.21 : propUp || up ? 0.64 : 0.21)
        arm.rotation.z = sign * (nudge ? 0.98 + rocking * 0.25 : up ? 0.18 : 0.04)
      })
    }
  })
  return (t: number, s: Ride, level: number, hit: number, inhale: number) =>
    rides.forEach((animate) => animate(t, s, level, hit, inhale))
}
