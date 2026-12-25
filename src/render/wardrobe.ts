import * as T from 'three'
import { roster, type Rider } from '../data/roster'
import { box, canvas, decal, group, type rig, texture, tint, weld } from './blocks'
import { face, faces, type Expression } from './faces'
import { center, write } from './glyphs'

export function cut(head: T.Group, r: Rider) {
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

/* One atlas for all eleven riders: faces across, four rows each, then a column of clothes. */
const cellWidth = 1 / (faces.length + 1)
const cellHeight = 1 / (roster.length * 4)
const region = (rider: number, row: number) => [1 - cellWidth, 1 - (rider * 4 + row + 1) * cellHeight, cellWidth, cellHeight]
export function faceCell(cast: ReturnType<typeof rig>, joint: number, rider: number, expression: Expression, look: boolean, blink: boolean) {
  const row = (blink ? 2 : 0) + (look ? 1 : 0)
  cast.cell(joint, faces.indexOf(expression) * cellWidth, 1 - (rider * 4 + row + 1) * cellHeight)
}

let atlas: T.CanvasTexture | undefined
export function sheet() {
  if (atlas) return atlas
  const c = canvas((faces.length + 1) * 32, roster.length * 128)
  roster.forEach((r, i) => {
    const glance = i ? (i % 2 ? 1 : -1) : -1
    faces.forEach((expression, col) => {
      for (let row = 0; row < 4; row++) {
        c.setTransform(1, 0, 0, 1, col * 32, i * 128 + row * 32)
        face(r, expression, row % 2 ? glance : 0, row >= 2, c)
      }
    })
    clothes(c, r, i)
  })
  return (atlas = texture(c))
}

const css = (color: number) => '#' + color.toString(16).padStart(6, '0')
// Row 0 is the front of the top, 1 the back, 2 the jeans, 3 a sneaker from the side.
function clothes(c: CanvasRenderingContext2D, r: Rider, i: number) {
  const at = (row: number) => c.setTransform(1, 0, 0, 1, faces.length * 32, i * 128 + row * 32)
  const mark = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const ink = '#1a1830',
    fold = css(tint(r.top, 0.74)),
    sheen = css(tint(r.top, r.top > 0x800000 ? 1.08 : 1.7))
  for (const row of [0, 1]) {
    at(row)
    // Creases under each arm and a hem.
    for (const [x, y, w] of [[1, 9, 5], [3, 12, 4], [26, 10, 5], [25, 13, 4], [4, 25, 7], [20, 24, 8]]) mark(fold, x, y, w, 1)
    mark(sheen, 6, 4, 1, 9)
    mark(fold, 0, 30, 32, 2)
  }
  at(0)
  if (r.name === 'Dev') {
    // An overshirt with a pen he will need for class.
    mark('#c9a878', 15, 0, 2, 30)
    for (const y of [5, 12, 19, 26]) mark('#6b4a35', 15, y, 2, 2)
    mark('#d8b986', 20, 9, 8, 8)
    mark('#a98458', 20, 9, 8, 1)
    mark('#2f6fd0', 24, 6, 1, 5)
    for (const side of [0, 1]) for (let k = 0; k < 5; k++) mark('#fff8e2', side ? 17 + k : 14 - k, k, 1, 5 - k)
  } else if (r.print === 'jersey') {
    for (let k = 0; k < 8; k++) for (const dir of [-1, 1]) mark(ink, 15 + dir * k, 8 - k, 3, 3)
    for (const x of [0, 28]) mark(ink, x, 0, 4, 32)
    mark(ink, 7, 13, 18, 2)
    mark(ink, 10, 16, 12, 2)
    for (const x of [9, 17]) {
      mark(ink, x, 20, 6, 9)
      mark('white', x + 2, 22, 2, 5)
    }
  } else if (r.name === 'Ginger') {
    for (const y of [11, 15]) mark('#e8fff4', 0, y, 32, 2)
    mark('#ffcb3b', 21, 5, 5, 4)
  } else if (r.name === 'Fluffy') {
    mark('#f4efe2', 7, 9, 18, 13)
    mark(ink, 9, 11, 14, 6)
    for (const x of [10, 14, 18]) mark('#ff7a5c', x, 12 + (x % 3), 3, 4)
    for (const x of [9, 15, 20]) mark(ink, x, 19, 3, 1)
  } else if (r.print === 'graphic') {
    mark('#1451bc', 4, 10, 24, 12)
    mark('#ff6325', 9, 13, 9, 10)
    mark('white', 13, 16, 15, 2)
  } else if (r.print === 'varsity') {
    mark('#fff2ca', 15, 0, 2, 30)
    for (const y of [6, 14, 22]) mark('#ffc943', 15, y, 2, 2)
    mark('#fff2ca', 20, 7, 8, 9)
    mark('#ff5e27', 22, 9, 5, 2)
    mark('#ff5e27', 22, 9, 2, 5)
    mark('#ff5e27', 22, 13, 5, 2)
    mark('#fff2ca', 0, 27, 32, 1)
  } else if (r.print === 'vest') {
    for (const y of [5, 11, 17, 23]) {
      mark(css(tint(r.top, 0.6)), 0, y, 32, 1)
      mark(css(tint(r.top, 1.35)), 0, y + 1, 32, 1)
    }
    mark('#e8e2ff', 15, 0, 2, 30)
    mark('#ffcf3f', 21, 7, 6, 3)
  } else {
    // Hoodies: strings, a kangaroo pocket, and a mark each.
    for (const x of [10, 21]) {
      mark('#ffeacd', x, 1, 1, 10)
      mark('#fff', x, 11, 1, 2)
    }
    mark(fold, 5, 21, 22, 9)
    mark(css(tint(r.top, 0.6)), 5, 21, 22, 1)
    if (r.name === 'Jay') write(c, '22', 11, 13, '#fff2d6')
    else if (r.name === 'Fringe') write(c, 'ILL', 8, 13, '#ff7a2f')
    else if (r.name === 'Z') for (const [x, y, w, h] of [[15, 12, 2, 7], [12, 14, 8, 2], [13, 17, 2, 2], [17, 17, 2, 2]]) mark('#fff6a8', x, y, w, h)
    else mark('#8fb0ff', 12, 14, 8, 2)
  }
  at(1)
  const back: Record<string, [string, string]> = {
    Jersey: ['11', ink], Dev: ['CS', '#a98458'], Cam: ['CAM', '#fff2ca'], Jay: ['22', '#fff2d6'], Mo: ['MO', '#ffcf3f'], Z: ['Z', '#fff6a8'],
    Wavy: ['OK', '#1451bc'], Fringe: ['ILL', '#ff7a2f'],
  }
  const print = back[r.name]
  if (print) center(c, print[0], 16, 9, print[1], print[0].length > 2 ? 1 : 2)
  at(2)
  const denim = css(tint(r.pants, 0.7)),
    stitch = css(tint(r.pants, 1.55))
  mark(denim, 0, 0, 32, 2)
  mark(denim, 15, 2, 1, 30)
  for (const x of [2, 29]) for (let y = 3; y < 32; y += 3) mark(stitch, x, y, 1, 2)
  mark(denim, 6, 14, 9, 1)
  mark(denim, 19, 16, 8, 1)
  if (i % 3 === 0) {
    // Bought with the hole already in it.
    mark(css(r.skin), 7, 18, 8, 4)
    for (const x of [8, 11, 13]) mark('#e8e6f5', x, 18, 1, 4)
  }
  at(3)
  const stripe = css([0xff5823, 0x2366a4, 0x2db889, 0xe2372f][i % 4])
  mark(stripe, 8, 12, 14, 2)
  mark(stripe, 12, 8, 3, 6)
  mark(stripe, 17, 8, 3, 6)
  mark('#d5cbb4', 23, 6, 9, 14)
  for (const y of [5, 9]) mark('#ffffff', 20, y, 5, 1)
  mark('#253354', 0, 22, 32, 4)
  mark('#e9dfc8', 0, 20, 32, 2)
}

export function headOf(head: T.Group, r: Rider) {
  box(head, r.skin, 0, 0.014, 0, 0.785, 0.729, 0.718)
  box(head, r.skin, 0, -0.163, 0.006, 0.716, 0.451, 0.744)
  cut(head, r)
  if (r.name === 'Dev') {
    box(head, r.hair, 0, -0.358, 0.1, 0.71, 0.147, 0.58)
    for (const side of [-1, 1]) box(head, r.hair, side * 0.392, -0.239, 0.17, 0.032, 0.251, 0.409)
  }
  if (r.name === 'Cam') box(head, 0xffd450, 0.43, -0.16, 0.02, 0.03, 0.06, 0.06)
  decal(head, [0, 0, cellWidth, cellHeight], 0, 0, 0.389, 0.786, 0.783)
}

export function torso(body: T.Group, i: number, h: number, width: number) {
  const r = roster[i]
  const { top, print } = r
  box(body, top, 0, h / 2, 0, width, h, 0.467)
  box(body, tint(top, 0.71), 0, 0.053, 0, width + 0.019, 0.093, 0.489)
  box(body, tint(r.skin, 0.64), 0, h, 0, 0.347, 0.328, 0.34)
  box(body, tint(top, 0.62), 0, h - 0.023, 0.01, 0.461, 0.093, 0.467)
  if (print === 'hood') box(body, tint(top, 0.81), 0, h - 0.061, -0.245, 0.797, 0.253, 0.356)
  if (print === 'vest')
    for (let j = 0; j < 4; j++) box(body, 0x30234c, 0, j * 0.18 + 0.104, 0, 0.776, 0.158, 0.44)
  decal(body, region(i, 0), 0, h / 2, 0.237, width - 0.014, h)
  decal(body, region(i, 1), 0, h / 2, -0.237, width - 0.014, h, Math.PI)
}
export function backpack(body: T.Group, color: number, h: number) {
  box(body, color, 0, 0.349, -0.359, 0.65, 0.675, 0.27)
  box(body, tint(color, 1.51), 0, 0.276, -0.521, 0.542, 0.337, 0.117)
  box(body, 0xf6ae36, 0.062, 0.399, -0.584, 0.381, 0.025, 0.029)
  box(body, 0xf8d159, 0.209, 0.353, -0.599, 0.043, 0.115, 0.027)
  box(body, tint(color, 0.7), 0, 0.7, -0.36, 0.2, 0.06, 0.08)
  for (const side of [-1, 1]) box(body, color, side * 0.26, h - 0.19, 0, 0.096, 0.44, 0.529)
}

// Sleeve and forearm run one unit along y; `segment` stretches them between joints.
export function sleeves(upper: T.Group, lower: T.Group, hand: T.Group, r: Rider, side: number) {
  const varsity = r.print === 'varsity',
    sleeve = varsity ? 0xfff2ca : r.top
  const long = r.print === 'hood' || varsity || r.print === 'vest'
  box(upper, sleeve, 0, 0.436, 0, 0.229, 1.245, 0.319)
  box(upper, varsity ? 0xff5e27 : r.print === 'jersey' ? 0x161931 : tint(sleeve, 0.72), 0, 0.91, 0, 0.238, 0.168, 0.331)
  if (r.print === 'jersey') box(upper, r.skin, 0, 0.8, 0, 0.222, 0.52, 0.3)
  box(lower, long ? sleeve : r.skin, 0, 0.44, 0, 0.203, 1.136, 0.224)
  if (long) box(lower, tint(r.top, 0.73), 0, 0.87, 0, 0.224, 0.221, 0.228)
  if (r.name === 'Dev' && side === 1) {
    box(lower, 0x1b1730, 0, 0.86, 0, 0.226, 0.17, 0.246)
    box(lower, 0x6ffbff, side * 0.11, 0.86, 0, 0.02, 0.12, 0.12, true)
  }
  box(hand, r.skin, 0, 0, 0, 0.18, 0.232, 0.18)
  box(hand, tint(r.skin, 0.86), -side * 0.079, -0.029, 0.078, 0.099, 0.132, 0.136)
  for (let j = -1; j <= 1; j++) box(hand, tint(r.skin, 1.12), 0, j * 0.054, 0.092, 0.159, 0.042, 0.029)
}

function sneaker(parent: T.Group, i: number, x: number, y: number, z: number) {
  const accent = [0xff5823, 0x2366a4, 0x2db889, 0xe2372f][i % 4]
  box(parent, 0xfdf2d7, x, y, z, 0.345, 0.187, 0.5)
  box(parent, 0xe9dfc8, x, y - 0.03, z + 0.24, 0.35, 0.14, 0.13)
  box(parent, 0x253354, x, y - 0.08, z + 0.02, 0.359, 0.052, 0.6)
  box(parent, 0xffffff, x, y - 0.048, z + 0.02, 0.357, 0.022, 0.596)
  box(parent, accent, x, y + 0.075, z - 0.215, 0.3, 0.11, 0.09)
  for (let k = 0; k < 3; k++) box(parent, 0xffffff, x, y + 0.1, z + 0.02 + k * 0.075, 0.19, 0.02, 0.032)
  for (const side of [-1, 1])
    decal(parent, region(i, 3), x + side * 0.176, y + 0.005, z, 0.5, 0.2, (side * Math.PI) / 2)
}
// Folded into the seat and never moving, so both legs share one joint.
export function seatedLegs(legs: T.Group, i: number) {
  const { pants } = roster[i]
  for (const side of [-1, 1]) {
    box(legs, pants, side * 0.209, 0.626, 0.243, 0.353, 0.307, 0.862)
    box(legs, pants, side * 0.209, 0.393, 0.529, 0.324, 0.593, 0.307)
    box(legs, tint(pants, 0.68), side * 0.209, 0.245, 0.532, 0.333, 0.077, 0.329)
    decal(legs, region(i, 2), side * 0.209, 0.5, 0.686, 0.32, 0.38)
    decal(legs, region(i, 2), side * 0.209, 0.782, 0.36, 0.34, 0.6, 0, -Math.PI / 2)
    sneaker(legs, i, side * 0.21, 0.13, 0.619)
  }
}
export function standingLeg(thigh: T.Group, shin: T.Group, foot: T.Group, i: number) {
  const { pants } = roster[i]
  box(thigh, pants, 0, 0.47, 0, 0.32, 1.12, 0.34)
  box(shin, pants, 0, 0.44, 0, 0.29, 1.04, 0.31)
  box(shin, tint(pants, 0.68), 0, 0.9, 0, 0.305, 0.13, 0.325)
  box(shin, tint(pants, 1.3), 0, 0.06, 0.15, 0.2, 0.14, 0.03)
  sneaker(foot, i, 0, 0.03, 0.09)
}

const up = new T.Vector3(0, 1, 0)
const direction = new T.Vector3()
export function segment(limb: T.Group, from: T.Vector3, to: T.Vector3) {
  direction.subVectors(to, from)
  limb.position.copy(from)
  limb.scale.y = direction.length()
  limb.quaternion.setFromUnitVectors(up, direction.normalize())
}

/* Loadout props. Each hangs off whichever kid is carrying it, on the bus and on the sidewalk. */
type Mount = 'head' | 'body' | 'left' | 'right'
const mounts: Mount[] = ['head', 'right', 'left', 'body', 'body', 'left']
export function loadoutProps(parent: T.Group) {
  const [cone, horn, mic, bass, pass, can] = mounts.map(() => group(parent))
  box(cone, 0x2a2438, 0, 0.6, 0, 0.92, 0.07, 0.92)
  for (let k = 0; k < 6; k++) {
    const size = 0.62 - k * 0.093
    box(cone, k === 2 || k === 4 ? 0xfff6df : 0xff6a1c, 0, 0.7 + k * 0.13, 0, size, 0.136, size)
  }
  box(horn, 0x20294d, 0, -0.02, 0.06, 0.09, 0.26, 0.1)
  for (let k = 0; k < 6; k++) {
    const size = 0.15 + k * 0.066
    box(horn, k === 5 ? 0xff4325 : k % 2 ? 0xfff6ca : 0xe9e2f2, 0, 0.17, k * 0.095 - 0.03, size, size, 0.1)
  }
  box(horn, 0x5b2140, 0, 0.17, 0.51, 0.36, 0.36, 0.02)
  box(horn, 0x6dffb0, 0.05, 0.02, 0, 0.04, 0.05, 0.05, true)
  box(mic, 0x1b1730, 0, 0.02, 0.04, 0.1, 0.34, 0.1)
  box(mic, 0xd79bff, 0, 0.12, 0.04, 0.12, 0.05, 0.12, true)
  box(mic, 0xc9cfe0, 0, 0.27, 0.04, 0.19, 0.19, 0.19)
  box(mic, 0x7d86a3, 0, 0.27, 0.04, 0.2, 0.04, 0.2)
  for (let k = 0; k < 4; k++) box(mic, [0xff5c99, 0xffe02f, 0x6dffb0, 0x6ffbff][k], k * 0.05 - 0.075, 0.41 + (k % 2) * 0.05, 0.04, 0.034, 0.08 + (k % 3) * 0.04, 0.034, true)
  box(bass, 0x1b1730, 0, 0.38, -0.43, 0.82, 0.84, 0.38)
  box(bass, 0x3a3357, 0, 0.38, -0.625, 0.72, 0.74, 0.02)
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 8
    box(bass, 0x0d1024, 0, 0.36, -0.64, 0.52, 0.21, 0.03, false, a)
    box(bass, 0x8a93b8, 0, 0.36, -0.66, 0.26, 0.105, 0.02, false, a)
  }
  box(bass, 0xff5a3c, 0, 0.36, -0.676, 0.09, 0.09, 0.02, true)
  for (const x of [-0.3, 0.3]) box(bass, 0x6ffbff, x, 0.7, -0.64, 0.08, 0.05, 0.02, true)
  for (const x of [-0.1, 0.1]) box(pass, 0x2f6fd0, x, 0.56, 0.262, 0.03, 0.34, 0.02, false, x * 2.4)
  box(pass, 0xfff6df, 0, 0.34, 0.275, 0.34, 0.22, 0.03)
  box(pass, 0xe2372f, 0, 0.41, 0.293, 0.3, 0.05, 0.01)
  for (const y of [0.35, 0.3]) box(pass, 0x1b1730, 0, y, 0.293, 0.24, 0.02, 0.01)
  box(can, 0x6dffb0, 0, 0.08, 0.06, 0.16, 0.34, 0.16)
  box(can, 0x12243f, 0, 0.08, 0.06, 0.166, 0.14, 0.166)
  box(can, 0xffe02f, 0, 0.08, 0.146, 0.05, 0.12, 0.01, true)
  box(can, 0xdfe6ef, 0, 0.26, 0.06, 0.13, 0.03, 0.13)
  const joints = [cone, horn, mic, bass, pass, can]
  // Hands each prop to its kid, or puts it away.
  function dress(loadout: number[], anchor: (kid: number, mount: Mount) => T.Group) {
    joints.forEach((prop, i) => {
      const kid = loadout.indexOf(i)
      prop.visible = kid >= 0
      if (kid >= 0) anchor(kid, mounts[i]).add(prop)
    })
  }
  return { joints, dress }
}
