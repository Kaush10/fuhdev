import * as T from 'three'
import { earbuds, rig } from './gear'
import type { Duel } from '../counterplay'
import { roster, type Rider } from '../data/roster'
import { batchRiders, box, canvas, decal, group, tint, movingBlocks, weld } from './blocks'
import type { Moment } from './effects'
import { devFaces, face, faces, type Expression } from './faces'
import type { banter } from '../banter'
import { mood, type Ride } from '../game'

function cut(head: T.Group, r: Rider) {
  const { style, hair } = r
  const high = tint(hair, hair > 0x500000 ? 1.5 : 3.4),
    low = tint(hair, 0.66)
  if (style !== 'fade') box(head, low, 0, 0.11, -0.23, 0.8, 0.63, 0.39)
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
    // Skin fades into hair a row at a time, then a sponge-curl top.
    const blend = (k: number) => new T.Color(tint(r.skin, 0.72)).lerp(new T.Color(low), k).getHex()
    for (let k = 0; k < 5; k++) box(head, blend(k / 5), 0, -0.2 + k * 0.1, -0.05, 0.81 + k * 0.007, 0.105, 0.75)
    for (const side of [-1, 1])
      box(head, 0xc87a4b, side * 0.425, 0.14, -0.14, 0.021, 0.03, 0.34, false, 0, -0.23)
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 6; j++) {
        const x = (i - 2.5) * 0.146,
          z = (j - 2.5) * 0.138
        const curl = Math.sin(i * 4.1 + j * 7.3)
        const color = curl > 0.3 ? tint(hair, 5.6) : curl < -0.4 ? hair : high
        const crown = 0.63 - 0.32 * (x * x + z * z) + curl * 0.034
        box(head, color, x, crown, z, 0.155, 0.17, 0.148, false, curl * 0.4)
        if (i === 0 || i === 5) box(head, color, x * 1.14, 0.41 + curl * 0.02, z, 0.12, 0.25, 0.144)
        if (j === 0 || j === 5) box(head, color, x, 0.41 - curl * 0.02, z * 1.17, 0.152, 0.25, 0.11)
      }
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
const cellWidth = 1 / (faces.length + 1)
const cellHeight = 1 / (roster.length * 4)

function shirt(body: T.Group, r: Rider, height: number, c: CanvasRenderingContext2D, row: number) {
  c.setTransform(1, 0, 0, 1, faces.length * 32, row * 128)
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
  decal(body, [1 - cellWidth, 1 - (row * 4 + 1) * cellHeight, cellWidth, cellHeight], 0, height / 2, 0.237, 0.72, height)
}

type Act = {
  phase: number
  casual: boolean
  shout: boolean
  laugh: boolean
  beat: number
  hit: number
  bend: number
  calling: boolean
  exposed: boolean
  riot: number
  fumble: number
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
  return (t: number, s: Ride, act: Act) => {
    const { phase, shout, laugh, beat, hit, bend, calling, exposed, riot, fumble } = act
    if (call && screen) {
      call.visible = calling || exposed
      screen.visible = calling
    }
    if (foam) foam.visible = !act.casual && !!s.owned[1]
    if (cuff) cuff.visible = !!s.owned[0]
    const mic = lead && !act.casual && !!s.owned[5]
    const phone = call && !call.visible && (phase < 3 || phase === 4)
    const recording = camera && !act.casual && !!s.owned[3]
    if (item) item.visible = phone || mic || recording
    if (item && dev) {
      // Loud enough and the phone leaves his hand for a full spin.
      item.position.y = Math.sin(fumble * Math.PI) * 0.92
      item.rotation.z = fumble * Math.PI * 4
    }
    if (flash) flash.visible = recording && (hit > 0.87 || Math.sin(t * 5) > 0.96)
    hand.rotation.set(0, 0, 0)
    elbow.set(side * (width / 2 + 0.116), h - 0.437, 0.107)
    wrist.set(side * 0.352, h - 0.605, 0.453 + beat * 0.032)
    if (finger) finger.visible = shout && !recording && !cuff?.visible
    if (act.casual) {
      // Both hands on the knees. Nobody here has ever seen a megaphone.
      elbow.set(side * 0.46, h - 0.49, 0.06)
      wrist.set(side * 0.19, 0.18, 0.51)
      hand.rotation.x = -1.43
    } else if (cuff?.visible && !mic) {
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
      const juggle = fumble ? 0.16 * Math.sin(t * 24) : 0
      wrist.set(-0.217 + juggle, h - (scroll ? 0.1 : 0.17) + beat * (scroll ? 0.03 : 0.012), 0.7)
      elbow.z = 0.309
      hand.rotation.set(scroll ? -0.2 + beat * 0.12 : -0.34, 0.223, -0.09)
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
    } else if (r.name === 'Jersey' && laugh) {
      // One arm presents Dev to the bus, the other asks for more.
      if (side === 1) {
        elbow.set(0.61, h - 0.21, 0.21)
        wrist.set(0.9 + beat * 0.14, h - 0.07, 0.16)
        hand.rotation.z = -1.14
      } else {
        elbow.set(-0.64, h + 0.1, 0.2)
        wrist.set(-0.56, h + 0.36 + riot * 0.24 + beat * 0.17, 0.3)
      }
    } else if (r.name === 'Fluffy' && laugh && riot > 0.2) {
      elbow.set(side * 0.86, h + 0.5, 0.12)
      wrist.set(side * 0.4, h + 0.86 + beat * 0.03, 0.2)
      hand.rotation.z = side * 0.9
    } else if (r.name === 'Curtains' && laugh && side === 1) {
      elbow.set(0.55, h - 0.12, 0.36)
      wrist.set(0.1, h + 0.17 + beat * 0.02, 0.62)
      hand.rotation.z = 1.2
    } else if (r.name === 'Wavy' && laugh) {
      const clap = Math.abs(Math.sin(t * (5 + riot * 6)))
      elbow.set(side * 0.6, h - 0.3, 0.3)
      wrist.set(side * (0.1 + clap * 0.32), h - 0.02, 0.64)
    } else if (r.name === 'Fringe' && laugh && riot > 0.5) {
      elbow.set(side * 0.72, h + 0.06, 0.18)
      wrist.set(side * 0.52, h + 0.4, 0.06)
      hand.rotation.z = side * 0.28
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
      wrist.set(-0.056, h - 0.06 + Math.sin(19 * t) * 0.06, 0.66)
      elbow.z = 0.312
    }
    segment(upper, shoulder, elbow)
    segment(lower, elbow, wrist)
    hand.position.copy(wrist)
  }
}

export function characters(bus: T.Group, scene: T.Scene, speech: ReturnType<typeof banter>, duel: Duel) {
  let lean = 0,
    reaction = -1,
    remaining = 0,
    duck = 0
  const heads: T.Group[] = []
  const limbs = movingBlocks()
  const joints: T.Group[] = []
  const sheet = canvas((faces.length + 1) * 32, roster.length * 128)
  const tilt = [0.05, 0, 0.12, 0.04, -0.02]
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
    shirt(body, r, h, sheet, i)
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
    // The last column holds shirts. Blinks and reactions only change the face cell.
    joints.push(body, head)
    const glance = dev ? -1 : -Math.sign(x)
    faces.forEach((expression, col) => {
      for (let row = 0; row < 4; row++) {
        sheet.setTransform(1, 0, 0, 1, col * 32, i * 128 + row * 32)
        face(r, expression, row % 2 ? glance : 0, row >= 2, sheet)
      }
    })
    decal(head, [0, 0, cellWidth, cellHeight], 0, 0, 0.389, 0.786, 0.783)
    const act = {} as Act
    const arms = [-1, 1].map((side) => arm(limbs.add, body, r, side, h, width))
    let since = 9,
      squash = 0,
      speed = 0
    return ({ t, dt, level, inhale, mega, shock, hit: called }: Moment, s: Ride, phase: number, casual: boolean) => {
      // The front row fires on the tap. Everyone else waits for the wave to reach their seat.
      since += dt
      if (front ? shock.fired : shock.passes(z)) {
        since = 0
        speed += (front ? 5.2 : dev ? -7.4 : -5.8) * (0.6 + level * 0.13) * (front ? 1 : shock.power)
      }
      speed -= (squash * 620 + speed * 16) * dt
      squash = Math.max(-0.3, Math.min(0.3, squash + speed * dt))
      const hit = front ? called : Math.max(0, 1 - since * 1.42)
      const wince = remaining > 0 && reaction === 0
      if (dev && (duel.active !== -1 || remaining > 0)) phase = 0
      const crash = phase === 5,
        beat = Math.sin(t * 12 + i * 1.71),
        riot = Math.max(0, Math.min(1, (level - 1) / 4))
      const slot = front ? speech.front : speech.back
      const talking = slot.rider === i && slot.time > 0
      const answer =
        front && !casual &&
        (talking ||
          hit > 0.112 ||
          (i === 8 && s.owned[1] > 0 && beat > 0.29) ||
          (s.owned[6] > 0 && beat > 0.01))
      const laugh =
        !dev &&
        !front &&
        since > 0.16 &&
        (talking ||
          crash ||
          mega > 0.09 ||
          phase >= 3 ||
          (level >= 1 && hit > 0.05) ||
          (level >= 2 && Math.sin(t * 3.4 + i) > 1.04 - level * 0.36))
      // Ginger folds onto his knees, comes up for air, sees Dev and goes again.
      const bend =
        tall && laugh
          ? Math.max(mega, crash ? Math.sin(Math.PI * (1 - s.crash / 2.4)) : talking ? 0.62 : 0.15 + riot * 0.6) *
            (0.62 + 0.38 * Math.sin(t * 3.7))
          : 0
      const shake = laugh || answer || crash ? 0.053 + level * 0.007 : 0.009
      const sway = Math.sin(t * 2.4 + i)
      const sink = dev && phase === 4
      const strain = front ? inhale ** 2 : 0
      body.scale.set(
        1 - squash * 0.5 + strain * 0.15 + Math.sin(t * 61) * strain * 0.02,
        1 + squash + strain * 0.05,
        1 - squash * 0.5 + strain * 0.15,
      )
      body.position.y =
        0.71 + Math.abs(beat) * shake + riot * (laugh ? 0.05 : 0) + (dev && crash ? 0.191 : sink ? -0.2 : 0)
      body.rotation.z = sway * (shake + 0.017) + beat * shake * 0.52
      body.rotation.x = front
        ? (talking ? 0.25 : 0) + hit * 0.34 - inhale * 0.3
        : dev
          ? (crash ? -0.28 : phase === 3 ? 0.1 : phase === 2 ? 0.06 + 0.02 * beat : 0) -
            hit * (0.09 + level * 0.035) -
            mega * 0.12
          : bend * 0.74 + beat * shake - hit * (0.1 + level * 0.02)
      body.rotation.y = i === 1 && laugh ? 0.3 : front && talking ? -Math.sign(x) * 0.18 : 0
      head.position.y = neck + 0.014 * Math.sin(4 * t + i) - (sink ? 0.16 : 0)
      head.rotation.x = dev
        ? (crash ? -0.2 + beat * 0.113 : tilt[phase]) - hit * 0.14
        : laugh
          ? -0.1 - bend * 0.62 + beat * 0.05 * riot
          : answer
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
        body.position.x = 0.14 * duck + (crash ? Math.sin(t * 47) * 0.022 : 0)
        body.position.y -= 0.3 * duck
        // In cutaway Dev leans past Fluffy to look out of the open side.
        body.position.z = -0.576 * duck * (1 - lean) + 0.46 * lean
        body.rotation.x += 0.34 * lean
        head.rotation.x -= 0.34 * lean
        head.rotation.y += 1.06 * lean
        body.rotation.z -= duck * 0.077
        if (reaction === 2 && remaining > 0)
          body.position.y += Math.sin(remaining * Math.PI * 2) * remaining * 0.32
        head.rotation.z = wince
          ? Math.sin(remaining * 35) * remaining * 0.25
          : phase === 2
            ? 0.05 * Math.sign(Math.sin(t * 9))
            : 0
      } else if (tall) {
        body.position.x = -0.19 * duck
        body.position.z = duck * 1.525
        body.position.y -= duck * 0.48
        body.rotation.x += duck * 0.43
        body.rotation.z += duck * 0.08
      }
      if (casual) {
        body.rotation.set(0, 0, 0)
        body.position.y = 0.8
        body.scale.set(0.96, 1.084, 0.96)
        head.position.y = neck
        head.rotation.set(-0.08, Math.sign(x) * 1.2, 0)
      }
      const look = casual || (dev ? phase === 1 : !front && sway >= 0.09)
      const stunned = !front && since < 0.3 && !crash && (level > 0 || !dev)
      const chatter = Math.sin(t * 23 + i * 2) > 0
      const expression: Expression = casual ? 'wide' : dev
        ? wince
          ? 'cringe'
          : stunned && phase < 4
            ? 'wide'
            : devFaces[phase]
        : strain > 0.02
          ? 'puff'
          : answer
            ? chatter || talking
              ? 'shout'
              : 'ohh'
            : stunned
              ? 'wide'
              : laugh
                ? i === 1 && Math.sin(t * 2.3) > 0
                  ? 'ohh'
                  : chatter && (riot > 0.2 || crash || mega > 0)
                    ? 'howl'
                    : 'laugh'
                : sway > 0.28
                  ? 'idle'
                  : 'smirk'
      const blink = (t + i * 0.795) % 4.13 < (dev && phase === 0 ? 0.24 : 0.102)
      const row = (blink ? 2 : 0) + (look ? 1 : 0)
      cast.cells[2 * i + 1].set(faces.indexOf(expression) * cellWidth, 1 - (i * 4 + row + 1) * cellHeight)
      act.casual = casual
      act.phase = phase
      act.shout = answer
      act.laugh = laugh
      act.beat = beat
      act.hit = hit
      act.bend = bend
      act.calling = duel.active === 1
      act.exposed = reaction === 1 && remaining > 0
      act.riot = riot
      act.fumble = dev && level >= 3 && since < 0.62 ? since / 0.62 : 0
      for (const move of arms) move(t, s, act)
    }
  })
  const cast = batchRiders(scene, joints, 7 * 2, sheet)
  const buds = earbuds(heads[0])
  const hands = limbs.mount(scene)
  function broken(move: number) {
    reaction = move
    remaining = 1
  }
  function animate(m: Moment, s: Ride, close: boolean, casual: boolean, outside: boolean) {
    lean = Math.max(0, Math.min(1, lean + m.dt * (outside ? 5 : -7)))
    remaining = Math.max(0, remaining - m.dt)
    duck = Math.max(0, Math.min(1, duck + m.dt * (duel.active === 2 ? 2.9 : -6.2)))
    buds(duel.active === 0, reaction === 0 ? remaining : 0)
    hands.count = close ? rearLimbs : limbs.blocks.length
    cast.frame(close)
    frontRow.visible = !close
    const phase = mood(s)
    for (let i = 0; i < (close ? 7 : rides.length); i++) rides[i](m, s, phase, casual && i >= 7)
  }
  return { animate, heads, broken }
}
