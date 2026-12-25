import * as T from 'three'
import { earbuds, rig } from './gear'
import type { Duel } from '../counterplay'
import { roster, type Rider } from '../data/roster'
import { box, canvas, group, panel, tint, movingBlocks, weld } from './blocks'
import type { banter } from '../banter'
import { mood, type Ride } from '../game'

const faces = ['idle', 'smirk', 'wide', 'laugh', 'cringe', 'shout'] as const
type Expression = (typeof faces)[number]
const devFaces: Expression[] = ['idle', 'smirk', 'idle', 'cringe', 'cringe', 'shout']

export function portrait(phase: number) {
  return face(roster[0], devFaces[phase], phase === 1 ? -1 : 0, false)
}

function face(r: Rider, expression: Expression, glance: number, blink: boolean, c = canvas(32, 32)) {
  function dot(color: number, x: number, y: number, w: number, h: number) {
    c.fillStyle = '#' + color.toString(16).padStart(6, '0')
    c.fillRect(x, y, w, h)
  }
  const { skin, hair, name } = r
  const shadow = tint(skin, 0.67),
    deep = tint(skin, 0.34),
    light = tint(skin, 1.23)
  const ink = 0x191329,
    cream = 0xfff9df
  const laugh = expression === 'laugh',
    wince = expression === 'cringe'
  const shout = expression === 'shout',
    wide = expression === 'wide' || shout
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
    const y = wide || (glance && left) ? 8 : laugh ? 10 : 11
    dot(brow, x, y, 7, 2)
    dot(brow, x + (left !== wince ? -1 : 6), y + 1, 2, 2)
    if (shout || wince) dot(ink, left ? 10 : 19, y + 2, 3, 2)
    dot(shadow, x - 1, 15, 9, 5)
    if (blink || laugh || wince) {
      dot(ink, x, 16, 7, 2)
      dot(ink, x + 2, 15, 3, 1)
      if (wince) dot(ink, left ? x : x + 5, 14, 2, 5)
      if (laugh) dot(0x81f4ff, left ? 4 : 26, 18, 2, 3)
    } else {
      const top = wide ? 13 : 15
      dot(ink, x, top - 1, 7, 1)
      dot(cream, x, top, 7, 19 - top)
      const pupil = x + 2 + glance * 2
      dot(ink, pupil, wide ? 14 : 15, 3, wide ? 4 : 5)
      dot(0xffffff, pupil, 15, 1, 1)
    }
    dot(tint(skin, 0.86), x - 1, 20, 7, 2)
    dot(wince ? 0xff7761 : shadow, x, 21, 3, 1)
    if (name === 'Ginger') for (let k = 0; k < 4; k++) dot(0xc25c36, x + k * 2, 20 + (k % 2) * 2, 1, 1)
    if (name === 'Jersey') {
      for (const row of [12, 20]) dot(ink, x - 2, row, 11, 1)
      for (const col of [-2, 8]) dot(ink, x + col, 12, 1, 8)
      dot(ink, 13, 15, 6, 1)
      dot(ink, left ? 0 : 28, 14, 4, 1)
      dot(0xbbeafa, x - 1, 13, 3, 1)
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
    dot(tint(hair, 2.2), 10, 30, 12, 1)
  } else if (name === 'Jersey') {
    for (let x = 1; x < 32; x += 2) dot(deep, x, 29 - Math.floor(Math.abs(x - 16) / 4), 1, 2)
  }
  if (laugh || shout) {
    dot(ink, 9, 23, 14, 6)
    dot(cream, 10, 23, 12, 2)
    dot(0xff655e, 12, 27, 8, 2)
  } else if (wide) {
    dot(ink, 13, 23, 6, 5)
    dot(0xdf7669, 15, 27, 3, 1)
  } else if (wince) {
    dot(ink, 9, 23, 14, 5)
    dot(cream, 10, 24, 12, 3)
    dot(deep, 11, 25, 10, 1)
  } else if (expression === 'smirk') {
    dot(ink, 10, 24, 12, 3)
    dot(cream, 11, 24, 10, 2)
    dot(ink, 21, 22, 2, 3)
  } else {
    dot(name === 'Dev' ? 0xcf7957 : deep, 11, 25, 10, 1)
    dot(ink, 11, 26, 10, 1)
  }
  return c
}

function cut(head: T.Group, r: Rider) {
  const { style, hair } = r
  const high = tint(hair, 1.8),
    low = tint(hair, 0.66)
  box(head, low, 0, 0.11, -0.23, 0.8, 0.63, 0.39)
  box(head, hair, 0, 0.343, 0, 0.84, 0.25, 0.79)
  for (const side of [-1, 1]) {
    box(head, hair, side * 0.391, 0.2, 0.06, 0.094, 0.31, 0.53)
    box(head, r.skin, side * 0.411, -0.054, 0, 0.116, 0.212, 0.16)
    box(head, tint(r.skin, 0.56), side * 0.47, -0.06, 0.01, 0.012, 0.11, 0.075)
  }
  if (style === 'beanie') {
    box(head, 0xe7790e, 0, 0.398, 0, 0.94, 0.34, 0.89)
    box(head, 0xffae13, 0, 0.302, 0, 0.994, 0.165, 0.957)
    box(head, 0xffbd1a, 0, 0.582, 0, 0.78, 0.15, 0.76)
    box(head, 0xffd450, 0, 0.681, 0, 0.53, 0.069, 0.52)
    for (let j = -5; j <= 5; j++) {
      box(head, 0xffca28, j * 0.084, 0.313, -0.487, 0.023, 0.12, 0.02)
      box(head, 0xffca28, -0.498, 0.31, j * 0.077, 0.013, 0.12, 0.023)
    }
    box(head, 0xfff5da, -0.016, 0.31, -0.5, 0.19, 0.136, 0.025)
    box(head, 0x162843, -0.016, 0.31, -0.515, 0.12, 0.067, 0.021)
    return
  }
  if (style === 'fade') {
    box(head, hair, 0, 0.502, 0, 0.836, 0.371, 0.795)
    box(head, high, 0, 0.676, 0, 0.729, 0.078, 0.69)
    for (const side of [-1, 1]) {
      box(head, 0x69402e, side * 0.43, 0.142, 0, 0.028, 0.089, 0.65)
      box(head, 0xc87a4b, side * 0.448, 0.183, -0.126, 0.021, 0.027, 0.305, false, 0, -0.23)
    }
    for (let j = -3; j <= 3; j++)
      box(head, j % 2 ? low : high, j * 0.116, 0.579, -0.392, 0.117, 0.22 + (j % 2) * 0.033, 0.059)
    return
  }
  const locs = style === 'locs',
    twists = style === 'twists'
  if (locs || twists) {
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12,
        wave = Math.sin(i * 4.2)
      const length = (locs ? 0.81 : 0.46) + 0.13 * wave - 0.57 * Math.max(0, Math.cos(a))
      const braid = group(head, 0.46 * Math.sin(a), 0.49, 0.45 * Math.cos(a))
      braid.rotation.y = a
      braid.rotation.x = twists ? -0.43 + wave * 0.33 : -0.12
      braid.rotation.z = wave * (twists ? 0.39 : 0.13)
      box(braid, i % 2 ? hair : high, 0, -length * 0.44, 0, 0.105, length, 0.126)
      box(braid, i % 3 ? low : 0xf2ac35, 0, -length * 0.91, 0, 0.097, 0.087, 0.107)
      box(braid, high, 0, 0.016, -0.098, 0.17, 0.115, 0.263, false, 0, -0.31)
      weld(braid)
    }
    return
  }
  const curl = style === 'curls' || style === 'ginger'
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.098,
      wave = Math.sin(i * 8 + hair)
    const crown = 0.49 - 0.75 * x * x + wave * 0.045
    for (let j = -2; j < 2; j++) {
      const k = Math.cos(j * 7 + i * 4)
      const lift = style === 'quiff' ? 0.12 + j * 0.067 : style === 'waves' ? -0.086 : 0.032
      box(
        head,
        k > 0.19 ? high : hair,
        x,
        crown + lift + 0.05 * k,
        j * 0.18,
        0.17,
        0.201,
        0.218,
        false,
        k * 0.44,
        wave * 0.31,
      )
    }
    if (curl) {
      for (let j = 0; j < 2; j++) {
        const y = crown - 0.227 + j * 0.157 + Math.cos(i * 4 + j) * 0.043
        box(head, (i + j) % 3 ? hair : high, x, y, 0.396, 0.174, 0.173, 0.18, false, wave + j)
        box(head, j ? high : low, x - 0.032, y + 0.035, 0.494, 0.079, 0.06, 0.034, false, -wave)
      }
    } else if (style === 'part') {
      if (!i) continue
      box(
        head,
        i % 2 ? hair : high,
        x,
        0.48 - Math.abs(x) * 0.52,
        0.379,
        0.181,
        0.325,
        0.225,
        false,
        Math.sign(x) * (0.96 - Math.abs(x) * 2),
      )
    } else {
      const bang = style === 'fringe',
        fluffy = style === 'fluff',
        quiff = style === 'quiff'
      const y = crown - (bang ? 0.109 : fluffy ? 0.136 : quiff ? 0.016 : 0.139)
      box(
        head,
        i % 3 ? hair : high,
        x,
        y,
        0.385 + wave * 0.032,
        0.161,
        fluffy ? 0.347 : 0.238,
        0.182,
        false,
        bang ? -0.43 + wave * 0.49 : quiff ? -0.41 : wave * 0.38,
        quiff ? -0.56 : 0.15,
      )
      if (bang || fluffy)
        box(
          head,
          i % 2 ? low : hair,
          x + 0.018,
          y - 0.061,
          0.455,
          0.098,
          0.155 + wave * 0.073,
          0.123,
          false,
          wave * 0.39 - 0.26,
        )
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

const up = new T.Vector3(0, 1, 0)
const direction = new T.Vector3()
function segment(mesh: T.Group, from: T.Vector3, to: T.Vector3) {
  direction.subVectors(to, from)
  mesh.position.copy(from)
  mesh.scale.y = direction.length()
  mesh.quaternion.setFromUnitVectors(up, direction.normalize())
}

function arm(
  piece: ReturnType<typeof movingBlocks>['add'],
  body: T.Group,
  r: Rider,
  side: number,
  h: number,
  width: number,
) {
  const shoulder = new T.Vector3(side * (width / 2 + 0.061), h - 0.074, 0)
  const elbow = new T.Vector3(),
    wrist = new T.Vector3()
  const upper = group(body),
    lower = group(body),
    hand = group(body)
  const varsity = r.print === 'varsity',
    sleeve = varsity ? 0xfff2ca : r.top
  const long = r.print === 'hood' || varsity || r.print === 'vest'
  piece(upper, sleeve, 0, 0.436, 0, 0.229, 1.245, 0.319)
  piece(
    upper,
    varsity ? 0xff5e27 : r.print === 'jersey' ? 0x161931 : tint(sleeve, 0.72),
    0,
    0.91,
    0,
    0.238,
    0.168,
    0.331,
  )
  piece(lower, long ? sleeve : r.skin, 0, 0.44, 0, 0.203, 1.136, 0.224)
  if (long) piece(lower, tint(r.top, 0.73), 0, 0.87, 0, 0.224, 0.221, 0.228)
  piece(hand, r.skin, 0, 0, 0, 0.18, 0.232, 0.18)
  piece(hand, tint(r.skin, 0.86), -side * 0.079, -0.029, 0.078, 0.099, 0.132, 0.136)
  for (let j = -1; j <= 1; j++) piece(hand, tint(r.skin, 1.12), 0, j * 0.054, 0.092, 0.159, 0.042, 0.029)
  const cuff = r.name === 'Jay' ? group(hand) : null
  if (cuff) {
    box(cuff, r.skin, -side * 0.026, 0.119, 0.059, 0.218, 0.214, 0.153, false, side * 0.261)
    box(cuff, 0xffbd22, 0, -0.116, 0, 0.264, 0.09, 0.264, true)
    box(cuff, 0xfff4be, 0, -0.051, 0, 0.248, 0.04, 0.249, true)
  }
  const foam = r.name === 'Cam' && side === 1 ? group(hand) : null
  if (foam) {
    box(foam, 0xff6421, 0, 0.165, 0, 0.38, 0.395, 0.168)
    box(foam, 0xff6421, 0.118, 0.516, 0, 0.145, 0.362, 0.168)
    box(foam, 0xff9b27, -0.189, 0.082, 0, 0.154, 0.215, 0.189, false, 0.492)
    for (const z of [-0.093, 0.093]) {
      box(foam, 0xfffee2, 0, 0.16, z, 0.067, 0.245, 0.024, true)
      box(foam, 0xfffee2, 0, 0.057, z, 0.195, 0.052, 0.024, true)
    }
  }
  const camera = r.name === 'Z' && side === 1,
    lead = r.name === 'Jay' && side === -1,
    dev = r.name === 'Dev'
  const call = dev && side === -1 ? group(hand) : null
  const item = camera || lead || call ? group(hand) : null
  const flash = camera && item ? group(item) : null
  const screen = call && group(call)
  if (call && screen) {
    box(call, 0x57f7ff, 0, 0.137, 0.072, 0.324, 0.57, 0.121, true)
    box(call, 0x081127, 0, 0.137, 0.14, 0.283, 0.506, 0.038, true)
    box(call, 0x6e9fbe, 0, 0.353, 0.163, 0.119, 0.023, 0.01, true)
    for (let i = -2; i <= 2; i++)
      box(screen, 0x65ff8b, i * 0.047, 0.146, 0.164, 0.027, i % 2 ? 0.184 : 0.079, 0.01, true)
  }
  if (item && (call || camera)) {
    box(item, 0x10142b, 0, 0.105, 0.065, 0.264, 0.429, 0.062)
    box(item, 0x503e60, 0, 0.105, 0.103, 0.24, 0.405, 0.023)
    box(item, 0x61e5ff, 0, 0.105, 0.029, 0.234, 0.376, 0.013, true)
    for (const x of [-0.075, -0.008]) box(item, 0xa0bedc, x, 0.243, 0.125, 0.049, 0.052, 0.03)
    box(item, 0xffbf31, 0, 0.061, 0.119, 0.079, 0.079, 0.02, true, 0.79)
    if (flash) {
      rig(item)
      for (let j = 0; j < 4; j++)
        box(flash, 0xfffee4, 0, 0.268, 0.155, 0.06, 0.75 - j * 0.09, 0.039, true, j * 0.785)
      box(flash, 0xd9ffff, 0, 0.268, -0.01, 0.39, 0.062, 0.054, true)
    }
  } else if (item) {
    box(item, 0x20294d, 0, 0.132, 0, 0.116, 0.302, 0.126)
    for (let j = 0; j < 6; j++) {
      const size = 0.163 + j * 0.082
      box(item, j === 5 || j === 1 ? 0xff4325 : 0xfff6ca, 0, 0.26, j * 0.103, size, size, 0.11)
    }
    box(item, 0x59203a, 0, 0.26, 0.577, 0.48, 0.48, 0.03)
    box(item, 0xffbe21, 0, 0.26, 0.6, 0.193, 0.193, 0.06)
  }
  const pointing = 'age' in r && side === (r.name === 'Jay' || r.name === 'Z' ? 1 : -1)
  const finger = pointing ? group(hand) : null
  if (finger) box(finger, r.skin, 0, 0.082, 0.178, 0.084, 0.088, 0.231)
  return (
    t: number,
    s: Ride,
    phase: number,
    shout: boolean,
    laugh: boolean,
    beat: number,
    hit: number,
    bend: number,
    calling: boolean,
    exposed: boolean,
  ) => {
    if (call && screen) {
      call.visible = calling || exposed
      screen.visible = calling
    }
    if (foam) foam.visible = !!s.owned[1]
    if (cuff) cuff.visible = !!s.owned[0]
    const mic = lead && !!s.owned[5]
    const phone = call && !call.visible && (phase < 3 || phase === 4)
    const recording = camera && !!s.owned[3]
    if (item) item.visible = phone || mic || recording
    if (flash) flash.visible = recording && (hit > 0.87 || Math.sin(t * 5) > 0.96)
    hand.rotation.set(0, 0, 0)
    elbow.set(side * (width / 2 + 0.116), h - 0.437, 0.107)
    wrist.set(side * 0.352, h - 0.605, 0.453 + beat * 0.032)
    if (finger) finger.visible = shout && !recording && !cuff?.visible
    if (cuff?.visible && !mic) {
      elbow.set(side * 0.569, h - 0.032, 0.36)
      wrist.set(side * 0.336, h + 0.203 + hit * 0.104, 0.485)
      hand.rotation.set(-0.271, side * 0.41, side * 0.33)
    } else if (finger?.visible) {
      elbow.set(side * 0.47, h + 0.22, 0.382)
      wrist.set(side * 0.419, h + 0.58, 0.76)
      hand.rotation.set(-0.39, -side * 0.27, 0)
    } else if (call?.visible) {
      elbow.set(-0.72, h - 0.186, 0.31)
      wrist.set(exposed ? -0.438 : -0.597, h + (exposed ? 0.136 : 0.282), exposed ? 0.742 : 0.247)
      hand.rotation.set(0, exposed ? 0.18 : 0.311, exposed ? 0.14 : -0.082)
    } else if (foam?.visible) {
      elbow.set(0.557, h + 0.062, 0.25)
      wrist.set(0.53, h + 0.416 + beat * 0.137, 0.347)
      hand.rotation.z = -0.21 + beat * 0.14
    } else if (phone) {
      const scroll = phase === 2 || phase === 4
      wrist.set(-0.217, h + (scroll ? 0.072 : -0.16) + beat * (scroll ? 0.047 : 0.012), 0.666)
      elbow.z = 0.309
      hand.rotation.set(scroll ? -0.07 + beat * 0.154 : -0.34, 0.223, -0.09)
    } else if (recording) {
      elbow.set(0.606, h + 0.057, 0.371)
      wrist.set(0.6, h + 0.481 + beat * 0.04, 0.536)
      hand.rotation.y = -0.42
    } else if (mic) {
      elbow.set(-0.533, h - 0.211, 0.338)
      wrist.set(-0.233, h - 0.021, 0.51)
      hand.rotation.x = shout ? -0.098 : 0.222
    } else if (dev && phase === 3) {
      elbow.set(side * 0.692, h + 0.024, 0.185)
      wrist.set(side * 0.51, h + 0.39, 0.048)
      hand.rotation.z = side * 0.28
    } else if (shout) {
      elbow.set(side * 0.59, h - 0.006, 0.389)
      wrist.set(side * 0.287, h + 0.266, 0.514)
      hand.rotation.set(-0.29, side * 0.65, side * 0.482)
    } else if (r.name === 'Jersey' && side === 1 && laugh) {
      elbow.set(0.61, h - 0.21, 0.21)
      wrist.set(0.877 + beat * 0.127, h - 0.09, 0.12)
      hand.rotation.z = -1.14
    } else if (r.name === 'Ginger' && bend) {
      // Bring the wrist down onto the fixed knee as the torso folds forward.
      const y = 0.204 + 0.31 * (0.5 + 0.5 * beat)
      const angle = body.rotation.x
      wrist.set(
        side * 0.263,
        y * Math.cos(angle) + 0.55 * Math.sin(angle),
        0.55 * Math.cos(angle) - y * Math.sin(angle),
      )
      elbow.set(side * 0.54, h - 0.344, 0.21)
      hand.rotation.z = side * 1.38
    } else if ((dev && phase === 5) || (laugh && r.name !== 'Ginger' && side === 1)) {
      elbow.set(side * 0.675, h + 0.17, 0.17)
      wrist.set(side * (0.685 + beat * 0.069), h + 0.601 + beat * 0.089, 0.258)
      hand.rotation.z = -side * 0.28
    } else if (r.name === 'Mo' && s.owned[2]) {
      wrist.set(side * 0.17, h - 0.052 + side * beat * 0.172, 0.573)
    } else if (dev && (phase === 2 || phase === 4)) {
      wrist.set(-0.056, h + 0.121 + Math.sin(19 * t) * 0.109, 0.59)
      elbow.z = 0.312
    }
    segment(upper, shoulder, elbow)
    segment(lower, elbow, wrist)
    hand.position.copy(wrist)
  }
}

export function characters(bus: T.Group, scene: T.Scene, speech: ReturnType<typeof banter>, duel: Duel) {
  let reaction = -1,
    remaining = 0,
    duck = 0
  const heads: T.Group[] = []
  const limbs = movingBlocks()
  const positions = [
    [0, 0, -3.55],
    [-1.28, 0, -3.63],
    [-0.61, 0.98, -5],
    [1.28, 0, -3.63],
    [-1.84, 0.92, -5],
    [0.6, 0.92, -5],
    [1.84, 0.92, -5],
    [1.42, 0, 2.88],
    [-1.42, 0, 2.96],
    [-1.22, 0, 1.36],
    [1.22, 0, 1.35],
  ]
  const frontRow = group(bus)
  let rearLimbs = 0
  const rides = roster.map((r, i) => {
    const [x, y, z] = positions[i]
    const front = i >= 7,
      dev = i === 0,
      tall = i === 2
    if (i === 7) rearLimbs = limbs.blocks.length
    const parent = front ? frontRow : bus
    const base = group(parent, x, y, z)
    base.rotation.y = front ? Math.PI + Math.sign(x) * (i < 9 ? 0.883 : 0.589) : -x * 0.101
    if (i === 1 || i === 3) base.scale.setScalar(0.944)
    if (front) base.scale.setScalar(i === 9 ? 0.855 : i === 8 ? 0.963 : 0.919)
    const h = tall ? 1.116 : i >= 4 && i <= 6 ? 0.624 : 0.745,
      width = i === 4 ? 0.64 : 0.734
    const body = group(base, 0, 0.71)
    const { top, pants } = r
    box(body, top, 0, h / 2, 0, width, h, 0.467)
    box(body, tint(top, 0.71), 0, 0.053, 0, width + 0.019, 0.093, 0.489)
    box(body, tint(r.skin, 0.64), 0, h, 0, 0.347, 0.328, 0.34)
    box(body, tint(top, 0.62), 0, h - 0.023, 0.01, 0.461, 0.093, 0.467)
    if (r.print === 'hood') box(body, tint(top, 0.81), 0, h - 0.061, -0.245, 0.797, 0.253, 0.356)
    shirt(body, r, h)
    const legs = group(parent, x, y, z)
    for (const side of [-1, 1]) {
      box(body, tint(top, 0.83), side * 0.28, 0.148, 0.236, 0.109, 0.032, 0.014, false, side * 0.472)
      box(legs, pants, side * 0.209, 0.626, 0.243, 0.353, 0.307, 0.862)
      box(legs, pants, side * 0.209, 0.393, 0.529, 0.324, 0.593, 0.307)
      box(legs, tint(pants, 1.36), side * 0.209, 0.488, 0.689, 0.26, 0.064, 0.016)
      box(legs, tint(pants, 0.68), side * 0.209, 0.245, 0.532, 0.333, 0.077, 0.329)
      box(legs, 0xfdf2d7, side * 0.21, 0.13, 0.619, 0.355, 0.207, 0.552)
      box(legs, 0x253354, side * 0.21, 0.058, 0.619, 0.359, 0.048, 0.561)
      box(legs, i % 2 ? 0xff5823 : 0x2366a4, side * 0.21, 0.136, 0.899, 0.146, 0.039, 0.015)
    }
    if (front) {
      const bag = [0x82243c, 0x124191, 0x25243c, 0x1e3457][i - 7]
      box(body, bag, 0, 0.349, -0.359, 0.65, 0.675, 0.27)
      box(body, tint(bag, 1.51), 0, 0.276, -0.521, 0.542, 0.337, 0.117)
      box(body, 0xf6ae36, 0.062, 0.399, -0.584, 0.381, 0.025, 0.029)
      box(body, 0xf8d159, 0.209, 0.353, -0.599, 0.043, 0.115, 0.027)
      for (const side of [-1, 1]) box(body, bag, side * 0.26, h - 0.19, 0, 0.096, 0.44, 0.529)
      if (i === 9)
        for (let j = 0; j < 4; j++) box(body, 0x30234c, 0, j * 0.18 + 0.104, 0, 0.776, 0.158, 0.566)
      if (i === 8)
        for (const d of [-1, 1])
          box(body, 0xffc943, d * 0.063, 0.297, -0.598, 0.092, 0.202, 0.022, true, d * 0.573)
    }
    // Feet and legs are stationary on the seat. Batch them by camera visibility.
    legs.rotation.copy(base.rotation)
    legs.scale.copy(base.scale)
    weld(legs)
    base.updateMatrix()
    base.matrixAutoUpdate = false
    const neck = h + (tall ? 0.507 : 0.462)
    const head = group(body, 0, neck, 0.035)
    heads.push(head)
    box(head, r.skin, 0, 0.014, 0, 0.785, 0.729, 0.718)
    box(head, r.skin, 0, -0.163, 0.006, 0.716, 0.451, 0.744)
    cut(head, r)
    if (dev) {
      box(head, r.hair, 0, -0.358, 0.1, 0.71, 0.147, 0.58)
      for (const side of [-1, 1]) box(head, r.hair, side * 0.392, -0.239, 0.17, 0.032, 0.251, 0.409)
    }
    const jaw = group(head, 0, -0.169, 0.407)
    box(jaw, 0x281524, 0, -0.081, 0, 0.337, 0.167, 0.058)
    box(jaw, 0xfff4dd, 0, -0.028, 0.031, 0.306, 0.055, 0.015)
    box(jaw, 0xf26462, 0, -0.139, 0.033, 0.212, 0.052, 0.015)
    // Upload one sprite sheet per rider. Blinks and reactions only change UVs.
    const sheet = canvas(faces.length * 32, 128)
    const glance = dev ? -1 : -Math.sign(x)
    faces.forEach((expression, col) => {
      for (let row = 0; row < 4; row++) {
        sheet.setTransform(1, 0, 0, 1, col * 32, row * 32)
        face(r, expression, row % 2 ? glance : 0, row >= 2, sheet)
      }
    })
    const map = panel(head, sheet, 0.786, 0.783, 0, 0, 0.389).material.map!
    map.repeat.set(1 / faces.length, 0.25)
    const arms = [-1, 1].map((side) => arm(limbs.add, body, r, side, h, width))
    return (t: number, s: Ride, phase: number, level: number, hit: number, inhale: number, mega: number) => {
      const wince = remaining > 0 && reaction === 0
      if (dev && (duel.active !== -1 || remaining > 0)) phase = 0
      const crash = phase === 5,
        beat = Math.sin(t * 12 + i * 1.71)
      const slot = front ? speech.front : speech.back
      const talking = slot.rider === i && slot.time > 0
      const answer =
        front &&
        (talking ||
          hit > 0.112 ||
          (i === 8 && s.owned[1] > 0 && beat > 0.29) ||
          (s.owned[6] > 0 && beat > 0.01))
      const laugh =
        !dev &&
        !front &&
        (talking ||
          crash ||
          mega > 0.09 ||
          phase >= 3 ||
          (level >= 2 && Math.sin(t * 3.4 + i) > 1.04 - level * 0.36))
      const bend =
        tall && laugh
          ? Math.max(mega, crash ? Math.sin(Math.PI * (1 - s.crash / 2.4)) : talking ? 0.59 : 0)
          : 0
      const shake = laugh || answer || crash ? 0.053 + level * 0.007 : 0.009
      const sway = Math.sin(t * 2.4 + i)
      const sink = dev && (phase === 4 || mega > 0.1)
      body.position.y = 0.71 + Math.abs(beat) * shake + (dev && crash ? 0.191 : sink ? -0.212 : 0)
      body.rotation.z = sway * (shake + 0.017) + beat * shake * 0.52
      body.rotation.x = front
        ? (talking ? 0.25 : 0) + hit * 0.29 - inhale * 0.276
        : dev
          ? crash
            ? -0.28
            : sink
              ? 0.306
              : phase === 3
                ? 0.155
                : phase === 2
                  ? 0.197 + 0.031 * beat
                  : -hit * 0.181
          : bend * 0.82 + beat * shake - hit * 0.118
      body.rotation.y = i === 1 && laugh ? 0.22 : front && talking ? -Math.sign(x) * 0.18 : 0
      head.position.y = neck + 0.014 * Math.sin(4 * t + i) - (sink ? 0.049 : 0)
      head.rotation.x = dev
        ? phase === 0
          ? 0.104
          : phase === 2
            ? 0.226
            : phase === 4
              ? 0.196
              : crash
                ? -0.2 + beat * 0.113
                : 0
        : laugh || answer
          ? -0.127
          : 0.012
      const glanceBack = Math.max(0, Math.sin(t * 1.5 + i * 2.67))
      head.rotation.y = front
        ? Math.sign(x) * (answer ? 0.123 : 0.558 + glanceBack * 0.934)
        : dev
          ? phase === 1
            ? -0.416
            : phase === 2
              ? 0.106
              : crash
                ? 0.19 * beat
                : 0.037 * sway
          : -x * (laugh ? 0.208 : 0.056) + 0.114 * sway
      if (dev) {
        body.position.x = -0.119 * duck
        body.position.y -= 0.39 * duck
        body.position.z = -0.576 * duck
        body.rotation.z -= duck * 0.077
        if (reaction === 2 && remaining > 0)
          body.position.y += Math.sin(remaining * Math.PI * 2) * remaining * 0.32
        if (wince) head.rotation.z = Math.sin(remaining * 35) * remaining * 0.25
        else head.rotation.z = 0
      } else if (tall) {
        body.position.z = duck * 1.525
        body.position.y -= duck * 0.48
        body.rotation.x += duck * 0.43
        body.rotation.z += duck * 0.08
      }
      const look = dev ? phase === 1 : !front && sway >= 0.09
      const expression: Expression = dev
        ? (wince || sink) && !crash
          ? 'cringe'
          : hit > 0.716 && phase < 3
            ? 'wide'
            : devFaces[phase]
        : answer
          ? 'shout'
          : laugh
            ? 'laugh'
            : hit > 0.49
              ? 'wide'
              : sway > 0.28
                ? 'idle'
                : 'smirk'
      const blink = (t + i * 0.795) % 4.13 < 0.102
      const row = (blink ? 2 : 0) + (look ? 1 : 0)
      map.offset.set(faces.indexOf(expression) / faces.length, (3 - row) * 0.25)
      jaw.visible = expression === 'laugh' || expression === 'shout'
      jaw.scale.y = 1.02 + beat * 0.263
      for (const move of arms)
        move(t, s, phase, answer, laugh, beat, hit, bend, duel.active === 1, reaction === 1 && remaining > 0)
    }
  })
  const buds = earbuds(heads[0])
  const hands = limbs.mount(scene)
  function broken(move: number) {
    reaction = move
    remaining = 1
  }
  function animate(
    t: number,
    dt: number,
    s: Ride,
    level: number,
    hit: number,
    inhale: number,
    mega: number,
    close: boolean,
  ) {
    remaining = Math.max(0, remaining - dt)
    duck = Math.max(0, Math.min(1, duck + dt * (duel.active === 2 ? 2.9 : -6.2)))
    buds(duel.active === 0, reaction === 0 ? remaining : 0)
    hands.count = close ? rearLimbs : limbs.blocks.length
    frontRow.visible = !close
    const phase = mood(s)
    for (let i = 0; i < (close ? 7 : rides.length); i++) rides[i](t, s, phase, level, hit, inhale, mega)
  }
  return { animate, heads, broken }
}
