import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { fullMeter, opening, type FightEvent, type Fighter, type Match } from '../fight/engine'
import { rankOf, squad, tags } from '../fight/moves'
import type { Ride } from '../game'
import { box, cabin, canvas, group, panel, rig, texture, weld } from './blocks'
import { coach } from './coach'
import type { Expression } from './faces'
import { figure, type Figure, type StanceName } from './figure'
import { center, measure, write } from './glyphs'
import { batch, dithered, grain, juice, place, sent } from './juice'
import { calm, type Stage } from './scene'
import { paintSky, skies, skyCanvas } from './sky'
import { faceCell, loadoutProps, sheet } from './wardrobe'

const gold = 0xffc21a,
  red = 0xd2202a,
  brick = 0x7c3a30

// Join the ends of each segment so there are no dark gaps on the steep sides.
function arches(parent: T.Object3D, x: number, y: number, z: number, size: number) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12
      const dx = (Math.cos(a) - Math.cos(b)) * 0.5
      const dy = (Math.sin(b) - Math.sin(a)) * 1.5
      const cx = side * 0.5 - Math.cos(a) * 0.5 + dx / 2
      const cy = Math.sin(a) * 1.5 + dy / 2
      box(parent, i === 5 || i === 6 ? 0xffde57 : gold, x + cx * size, y + cy * size, z,
        (Math.hypot(dx, dy) + 0.055) * size, 0.215 * size, 0.2 * size, true, Math.atan2(dy, dx))
    }
  }
}

function storefront(parent: T.Object3D) {
  const g = group(parent, 6.1, 0, -9.6)
  box(g, brick, 0, 2, -2.4, 13.2, 4, 4.8)
  box(g, 0x5c2a26, 0, 0.35, 0.06, 13.3, 0.7, 0.2)
  for (let k = 0; k < 9; k++) box(g, 0x8f4a3c, 0, 0.8 + k * 0.36, 0.02, 13.22, 0.03, 0.06)
  // Mansard roof with lit ribs.
  for (let k = 0; k < 5; k++) box(g, k % 2 ? 0xa81c26 : red, 0, 4.1 + k * 0.3, -0.05 - k * 0.24, 13.9 - k * 0.34, 0.32, 0.5)
  for (const i of [-6, -5, -4, 5, 6]) box(g, 0xffe9a8, i * 1.06, 4.72, -0.28, 0.12, 1.42, 0.12, true, 0, -0.66)
  box(g, 0xfff3d2, 0, 3.86, 0.3, 14, 0.14, 0.66, true)
  box(g, 0x3b2030, 0, 3.72, 0.2, 13.8, 0.12, 0.8)
  // Counter, menu and the night shift, painted at window resolution.
  const c = canvas(196, 46)
  const dot = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  dot('#ffd587', 0, 0, 196, 46)
  dot('#ffe9b8', 0, 0, 196, 9)
  for (let i = 0; i < 9; i++) {
    dot('#3a1c22', 10 + i * 21, 6, 18, 9)
    dot(['#ff7a2f', '#ffcf3f', '#7ddb6a'][i % 3], 12 + i * 21, 8, 6, 5)
    dot('#fff3d6', 20 + i * 21, 8, 6, 1)
    dot('#fff3d6', 20 + i * 21, 11, 5, 1)
  }
  dot('#b3472e', 0, 31, 196, 15)
  dot('#e9a24a', 0, 30, 196, 2)
  const people: [number, string, string][] = [[24, '#3a1c22', '#d2202a'], [66, '#3a1c22', '#d2202a'], [112, '#4a2c3a', '#364a7a'], [131, '#4a2c3a', '#5a3a6a'], [170, '#3a1c22', '#d2202a']]
  for (const [x, dark, top] of people) {
    dot(dark, x, 16, 8, 8)
    dot(top, x - 2, 24, 12, 8)
    if (top === '#d2202a') dot('#ffcf3f', x - 1, 15, 10, 2)
  }
  for (const x of [88, 148]) {
    dot('#2a1a2a', x, 24, 9, 7)
    dot('#8effe0', x + 1, 25, 7, 4)
  }
  panel(g, c, 11.4, 2.6, 0, 2.06, 0.2, true)
  for (const x of [-5.75, -3.8, -1.9, 0, 1.9, 3.8, 5.75]) box(g, 0x2c1a28, x, 2.06, 0.24, 0.12, 2.7, 0.1)
  for (const y of [0.76, 3.38]) box(g, 0x2c1a28, 0, y, 0.24, 11.6, 0.12, 0.1)
  // Doors, with the lobby spilling out of them.
  for (const x of [-0.52, 0.52]) {
    box(g, 0x2c1a28, x, 1.45, 0.3, 1.02, 2.9, 0.1)
    box(g, 0xffe3a0, x, 1.55, 0.34, 0.8, 2.4, 0.06, true)
    box(g, 0xd8dfe8, x * 0.3, 1.3, 0.4, 0.05, 0.6, 0.06)
  }
  const name = canvas(measure("MCDONALD'S") + 6, 11)
  write(name, "MCDONALD'S", 3, 2, '#fffbe8')
  panel(g, name, 5.6, 0.95, 1.9, 4.78, 0.42, true)
  arches(g, -2.4, 4.2, 0.45, 0.72)
  const poster = canvas(30, 40)
  poster.fillStyle = '#d2202a'
  poster.fillRect(0, 0, 30, 40)
  for (const [color, x, y, w, h] of [['#ffcf3f', 7, 6, 16, 3], ['#e9a24a', 6, 9, 18, 5], ['#7ddb6a', 5, 14, 20, 2], ['#5c2a1a', 6, 16, 18, 4], ['#e9a24a', 7, 20, 16, 4]] as const) {
    poster.fillStyle = color
    poster.fillRect(x, y, w, h)
  }
  center(poster, 'OPEN', 15, 29, '#fff3d6')
  panel(g, poster, 0.9, 1.2, -6.15, 2, 0.16, true)
  panel(g, poster, 0.9, 1.2, 6.15, 2, 0.16, true)
}

// Returns the sheet of dark that drops over the menu when its ballast stutters.
function driveThru(parent: T.Object3D) {
  // High enough to read over the heads of Dev's row.
  const g = group(parent, 6.3, 0.8, -4.7)
  g.rotation.y = -0.34
  box(g, 0x2c2440, 0, 1.75, 0, 2.7, 2.6, 0.3)
  box(g, 0x1b1730, -0.9, -0.1, 0, 0.2, 1.4, 0.2)
  box(g, 0x1b1730, 0.9, -0.1, 0, 0.2, 1.4, 0.2)
  box(g, gold, 0, 3.12, 0, 2.9, 0.16, 0.4, true)
  const c = canvas(84, 76)
  c.fillStyle = '#fff0c4'
  c.fillRect(0, 0, 84, 76)
  c.fillStyle = '#d2202a'
  c.fillRect(0, 0, 84, 12)
  center(c, 'ORDER HERE', 42, 3, '#fff6dc')
  const rows: [string, string, string][] = [['#1 DAVE', '#ff7a2f', '6.99'], ['FRIES', '#ffcf3f', '2.22'], ['NUGGETS', '#e9a24a', '4.20'], ['SHAKE', '#ff8fb8', 'BROKE']]
  rows.forEach(([item, color, price], i) => {
    c.fillStyle = color
    c.fillRect(4, 17 + i * 15, 9, 9)
    write(c, item.replace('#', ''), 16, 18 + i * 15, '#3a1c22')
    write(c, price, 81 - measure(price), 18 + i * 15, '#b3212a')
  })
  panel(g, c, 2.44, 2.2, 0, 1.78, 0.17, true)
  box(g, 0x33415f, 1.75, 0.35, 0.2, 0.42, 2.3, 0.42)
  box(g, 0x0d1024, 1.75, 1.16, 0.42, 0.3, 0.3, 0.02)
  box(g, 0x6dffb0, 1.75, 0.86, 0.42, 0.2, 0.07, 0.02, true)
  const gloom = new T.Mesh(new T.PlaneGeometry(2.44, 2.2), new T.MeshBasicMaterial({ color: 0x0a0618, transparent: true, opacity: 0, depthWrite: false }))
  gloom.position.set(0, 1.78, 0.18)
  g.add(gloom)
  return gloom
}

function car(parent: T.Object3D, x: number, z: number, color: number, yaw: number) {
  const g = group(parent, x, 0, z)
  g.rotation.y = yaw
  const dark = new T.Color(color).multiplyScalar(0.62).getHex()
  box(g, color, 0, 0.62, 0, 3.7, 0.56, 1.55)
  box(g, dark, 0, 0.36, 0, 3.74, 0.16, 1.58)
  box(g, 0x141c36, -0.1, 1.1, 0, 2.1, 0.5, 1.36)
  box(g, 0x6d88b8, -0.1, 1.14, 0.69, 1.86, 0.32, 0.02, true)
  box(g, color, -0.1, 1.38, 0, 1.82, 0.1, 1.32)
  box(g, dark, -0.1, 1.1, 0.7, 0.09, 0.5, 0.03)
  for (const side of [-1, 1]) {
    box(g, 0x0c1024, side * 1.18, 0.32, 0, 0.62, 0.64, 1.62)
    box(g, 0x9fb2c8, side * 1.18, 0.32, 0.82, 0.3, 0.3, 0.02)
    box(g, side > 0 ? 0xfff3b0 : 0xff3a30, side * 1.86, 0.68, 0.5, 0.04, 0.16, 0.32, true)
    box(g, side > 0 ? 0xfff3b0 : 0xff3a30, side * 1.8, 0.68, 0.79, 0.14, 0.13, 0.02, true)
  }
  weld(g)
}

function lamp(parent: T.Object3D, x: number, z: number) {
  box(parent, 0x1b1d38, x, 2.7, z, 0.13, 5.4, 0.13)
  box(parent, 0x2c2f52, x, 0.25, z, 0.36, 0.5, 0.36)
  box(parent, 0x1b1d38, x + 0.45, 5.36, z, 1.1, 0.1, 0.1)
  box(parent, 0x2c2f52, x + 0.95, 5.3, z, 0.62, 0.16, 0.36)
  box(parent, 0xfff0b0, x + 0.95, 5.2, z, 0.5, 0.08, 0.28, true)
}

// Wet asphalt. Clear where a puddle mirrors the lot, nearly solid where it has dried.
function asphalt() {
  const w = 384,
    h = 192
  const c = canvas(w, h)
  const image = c.createImageData(w, h)
  const puddles = [[96, 66, 46, 11], [206, 74, 58, 12], [300, 62, 40, 9], [150, 104, 36, 9], [252, 118, 44, 9], [66, 122, 34, 8], [350, 96, 32, 9], [186, 42, 40, 6]]
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let pool = 0
      for (const [px, py, rx, ry] of puddles) {
        const edge = 1.25 - Math.hypot((x - px) / rx, (y - py) / ry) + Math.sin(x * 0.21 + y * 0.4) * 0.05 + Math.sin(x * 0.07 - y * 0.3) * 0.06
        pool = Math.max(pool, Math.min(1, edge * 2.4))
      }
      const speck = (x * 73 + y * 151 + ((x * y) % 17) * 31) % 23
      const k = (y * w + x) * 4
      const shade = speck === 0 ? 1.6 : speck < 4 ? 1.22 : 1
      image.data[k] = 34 * shade
      image.data[k + 1] = 36 * shade
      image.data[k + 2] = 68 * shade
      const step = Math.round(pool * 4 + (grain(x, y) - 0.5) * 0.9) / 4
      image.data[k + 3] = 255 * (0.86 - Math.max(0, Math.min(1, step)) * 0.4)
    }
  c.putImageData(image, 0, 0)
  // Parking bays and an arrow to the window.
  c.globalAlpha = 0.75
  c.fillStyle = '#d9c36a'
  for (const x of [40, 120, 200, 280, 360]) for (let y = 4; y < 44; y++) if ((x + y * 3) % 7) c.fillRect(x + Math.floor(y / 5), y, 2, 1)
  return c
}

function word(text: string, ink: string, size = 3) {
  const c = canvas(measure(text) * size + 6, 7 * size + 9)
  for (let y = 0; y <= 9; y += 3) for (let x = 0; x <= 6; x += 3) write(c, text, x, y, '#10132e', size)
  write(c, text, 3, 3, ink, size)
  const material = new T.SpriteMaterial({ map: texture(c), depthTest: false, depthWrite: false, transparent: true })
  const sprite = new T.Sprite(material)
  sprite.renderOrder = 6
  sprite.visible = false
  return { sprite, wide: c.canvas.width / c.canvas.height, x: 0, life: 0, span: 0.7, size: 0.4, rise: 0 }
}
type Word = ReturnType<typeof word>
const live = (word: Word) => word.life > 0

const wound: Partial<Record<Fighter['pose'], [StanceName, Expression, number]>> = {
  hurt: ['hurt', 'hurt', 34],
  launched: ['air', 'hurt', 18],
  down: ['down', 'dizzy', 26],
  ko: ['down', 'dizzy', 26],
  rise: ['rise', 'battle', 16],
  broken: ['broken', 'dizzy', 14],
  guard: ['guard', 'battle', 44],
  jump: ['jump', 'battle', 22],
  roll: ['roll', 'battle', 40],
  win: ['win', 'howl', 10],
}
// Coil, contact, follow-through, and the limb that leaves a trail.
type Limb = 'left' | 'right' | 'foot' | 'swung'
const blows: Record<string, [StanceName, StanceName, StanceName, Limb?]> = {
  jab: ['jabWind', 'jab', 'jabWind', 'left'],
  cross: ['crossWind', 'cross', 'crossWind', 'right'],
  hook: ['hookWind', 'hook', 'hookEnd', 'right'],
  heavy: ['heavyWind', 'heavy', 'heavyEnd', 'right'],
  swing: ['swingWind', 'swing', 'swingEnd', 'swung'],
  slam: ['slamWind', 'slam', 'slam', 'right'],
  air: ['jump', 'kick', 'jump', 'foot'],
  yell: ['inhale', 'yell', 'yell'],
  clapback: ['clapWind', 'clapback', 'clapback'],
  super: ['charge', 'roar', 'roar'],
  parry: ['parry', 'parry', 'idle'],
  taunt: ['taunt', 'taunt', 'idle'],
  assist: ['point', 'point', 'idle'],
}
// How each blow reads on whoever took it.
const felt: Record<string, StanceName> = { jab: 'snapped', cross: 'folded', hook: 'spun', heavy: 'spun', air: 'folded', shot: 'blown', super: 'jolted', drum: 'jolted', flash: 'dazed', tag: 'spun' }
// The way in and the hit, by rider. Everyone who runs in does his own thing.
const helpers: Record<number, [StanceName, StanceName]> = {
  1: ['idle', 'snapshot'], 2: ['slamWind', 'slam'], 3: ['shoulder', 'shoulder'], 5: ['clapWind', 'clapback'],
  7: ['shoulder', 'shoulder'], 8: ['heavyWind', 'heavy'], 9: ['drumLeft', 'drumLeft'], 10: ['idle', 'snapshot'],
}
const flashes = (rider: number) => rider === 1 || rider === 10
// Who does what on the curb when it goes their way.
const party: StanceName[] = ['win', 'film', 'win', 'pump', 'clap', 'clap', 'pump', 'win', 'pump', 'drumLeft', 'film']

const curb = -2.35
// Where the crowd stands: the front seats by the bus, Dev's row by the arches.
const spots: Record<number, [number, number]> = {
  0: [2.5, curb], 1: [4.1, curb - 0.35], 2: [5.2, curb - 1], 3: [6.2, curb - 0.15], 4: [7.4, curb - 0.6], 5: [3.2, curb - 1.15], 6: [8.5, curb - 0.1],
  7: [-2.4, curb], 8: [-3.6, curb - 0.3], 9: [-5, curb - 0.05], 10: [-6.2, curb - 0.3],
}

export type Arena = ReturnType<typeof createArena>
export function createArena(stage: Stage, s: Ride) {
  const { camera } = stage
  const scene = new T.Scene()
  const night = skyCanvas()
  paintSky(night, skies[4])
  const backdrop = texture(night)
  scene.background = backdrop
  // The same rig of lights as the bus, so both scenes share compiled shaders.
  scene.add(new T.HemisphereLight(0xdfe4ff, 0x4a4470, 1.55))
  const key = new T.DirectionalLight(0xfff0d0, 1.7)
  key.position.set(-2.4, 5, 7)
  scene.add(key)
  const front = new T.PointLight(0xffb84a, 60, 16)
  front.position.set(3.2, 3.4, -4.4)
  const flare = new T.PointLight(0xffe27a, 0, 9)
  scene.add(front, flare)

  const lot = group(scene)
  const bus = coach(lot)
  bus.position.set(-9.1, 1.25, -5.4)
  bus.rotation.y = Math.PI / 2
  bus.scale.setScalar(0.92)
  // Lit steps inside the open door.
  const door = group(bus, -1.36, 0, 4.64)
  box(door, 0xffe2a0, 0.5, 1.25, 0, 0.1, 2.6, 1.7, true)
  box(door, 0x33507e, 0.2, -0.16, 0, 0.6, 0.18, 1.7)
  box(door, 0x4a6a9c, 0.36, 0.14, 0, 0.4, 0.18, 1.7)
  box(door, 0xffd23f, -0.12, -0.08, 0, 0.04, 0.06, 1.7, true)
  box(door, 0xf6ae36, 0.3, 1.1, 0.62, 0.05, 1.5, 0.05)
  const leaves = [-1, 1].map((side) => {
    const leaf = group(door, -0.2, 0, side * 0.9)
    box(leaf, 0x243550, 0, 1.2, side * -0.44, 0.08, 2.7, 0.88)
    box(leaf, 0x5195b2, -0.05, 1.5, side * -0.44, 0.02, 1.6, 0.66, true)
    return { leaf, side }
  })
  // Hazards on: amber corners and side repeaters, in their own group so they can blink.
  const hazard = group(bus)
  for (const [x, y, z] of [[-1.3, 0.02, 6.1], [1.3, 0.02, 6.1], [-1.56, 0.02, 5.7], [-1.56, 0.02, 1.7], [-1.56, 0.02, -2.3], [-1.3, 3.02, 5.94], [1.3, 3.02, 5.94]]) box(hazard, 0xffb52b, x, y, z, 0.28, 0.2, 0.28, true)
  storefront(lot)
  const gloom = driveThru(lot)
  car(lot, 7.2, -7.1, 0x2f8f9f, 0.12)
  car(lot, 12.2, -3.6, 0xe0a03a, -0.2)
  car(lot, -15.2, -2.6, 0x9c3a6a, 0.1)
  lamp(lot, -3.5, -3.1)
  lamp(lot, 9.9, -3.2)
  // Curb, sidewalk, and the sign you can see from the Quad.
  box(lot, 0x6f7396, 0, 0.05, -5, 40, 0.1, 4.7)
  box(lot, 0xa9adc6, 0, 0.06, -2.62, 40, 0.13, 0.16)
  for (let i = -9; i <= 9; i++) box(lot, 0x565a7c, i * 2.1, 0.103, -5, 0.05, 0.01, 4.6)
  const sign = group(lot, -1.5, 2.75, -7.4)
  box(sign, 0x3a3f66, 0, -1.4, 0, 0.34, 2.8, 0.34)
  box(sign, red, 0, 0, 0, 3.1, 0.95, 0.4)
  box(sign, 0xfff3d2, 0, 0.52, 0.18, 3.2, 0.08, 0.1, true)
  const plate = canvas(66, 17)
  plate.fillStyle = '#d2202a'
  plate.fillRect(0, 0, 66, 17)
  center(plate, 'GREEN ST', 33, 1, '#fff6dc')
  center(plate, 'OPEN 24 HRS', 33, 9, '#ffcf3f')
  panel(sign, plate, 3, 0.8, 0, 0, 0.22, true)
  arches(sign, 0, 0.6, 0.1, 0.95)
  // Everything taller than the lot sits in the dark behind it.
  for (const [x, w, h] of [[-13, 6, 9], [-6.6, 5, 6.4], [13.5, 6, 8], [17, 5, 11]]) {
    box(lot, 0x1a1c40, x, h / 2, -14.6, w, h, 2)
    for (let k = 0; k < 18; k++) if ((k * 7 + Math.round(x)) % 3) box(lot, k % 4 ? 0xffc65c : 0x8fb8ff, x - w / 2 + 0.7 + (k % 5) * (w / 5.4), h - 0.8 - Math.floor(k / 5) * 1.3, -13.58, 0.4, 0.5, 0.02, true)
  }

  const joints: T.Group[] = []
  const cast: Figure[] = Array.from({ length: 11 }, (_, i) => figure(scene, i, joints))
  const gear = loadoutProps(cast[7].body)
  joints.push(...gear.joints)
  const bones = rig(scene, joints, sheet())
  stage.settle(scene)

  // The mirror: the same meshes upside down, under a sheet of wet asphalt.
  const mirror = group(scene)
  mirror.scale.y = -1
  lot.updateMatrixWorld(true)
  const blinkers = [...hazard.children]
  const hazards = [[-1.6, 0.02, 5.7], [-1.6, 0.02, 1.7]].map(([x, y, z]) => hazard.localToWorld(new T.Vector3(x, y, z)).toArray())
  const menu = gloom.getWorldPosition(new T.Vector3())
  lot.traverse((object) => {
    if (!(object instanceof T.Mesh) || object === gloom) return
    const copy = new T.Mesh(object.geometry, object.material)
    copy.matrixAutoUpdate = false
    copy.matrix.copy(object.matrixWorld)
    mirror.add(copy)
    if (object.parent === hazard) blinkers.push(copy)
  })
  for (const mesh of bones.meshes) {
    const copy = new T.Mesh(mesh.geometry, mesh.material)
    copy.frustumCulled = false
    mirror.add(copy)
  }
  const ground = new T.Mesh(
    new T.PlaneGeometry(44, 22).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map: texture(asphalt()), transparent: true, depthWrite: false }),
  )
  ground.position.set(0, 0.005, 2)
  ground.renderOrder = 1
  // Phones back the camera up far enough to need a second slab.
  const slab = ground.clone()
  slab.position.z = 24
  scene.add(ground, slab)

  const soft = texture(dithered(48, 48, (x, y) => 0.95 - Math.hypot(x - 23.5, y - 23.5) / 24))
  const halo = (x: number, y: number, z: number, size: number, color: number, opacity: number) => {
    const sprite = new T.Sprite(new T.SpriteMaterial({ map: soft, color, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending }))
    sprite.position.set(x, y, z)
    sprite.scale.setScalar(size)
    sprite.renderOrder = 2
    scene.add(sprite)
    return sprite
  }
  halo(-2.55, 5.15, -3, 3.2, 0xffd98a, 0.4)
  halo(10.85, 5.15, -3.1, 3.2, 0xffd98a, 0.4)
  const signGlow = halo(-1.5, 4.35, -7.8, 4.6, 0xffb01d, 0.42)
  for (const z of [-4.5, -6.3]) halo(-3.4, 1.6, z, 1.5, 0xfff3b0, 0.6)
  const amber = hazards.map(([x, y, z]) => halo(x + 0.06, y, z + 0.12, 2.4, 0xff9a1c, 0.95))
  const menuGlow = halo(menu.x, menu.y, menu.z + 0.3, 5, 0xffdf9a, 0.24)

  // Light lying on wet asphalt: a broken streak from each source toward whoever is looking.
  const gleams: [number, number, number, number, number][] = [
    // x, width, length, color, brightness
    [-1.5, 1.5, 5.4, 0xff4a2a, 0.5], [-2.55, 0.6, 5, 0xffd98a, 0.6], [2.1, 2.6, 4.2, 0xffc46a, 0.34], [5.4, 2.6, 4.4, 0xffc46a, 0.36], [8, 2.4, 4, 0xff5a3a, 0.3],
    [menu.x, 1.6, 4.6, 0xffe2a0, 0.5], [10.8, 0.6, 5, 0xffd98a, 0.6], [-3.6, 0.9, 5.4, 0xfff0b0, 0.5], [-3.9, 0.8, 5, 0xff9a1c, 0.9], [-6.6, 0.7, 4.4, 0xff9a1c, 0.8], [-7.4, 2.4, 3.4, 0xffd98a, 0.24],
  ]
  const streak = texture(dithered(24, 96, (x, y) => (1 - Math.abs(x - 11.5) / 12) * Math.sin((1 - y / 96) ** 0.7 * Math.PI) * (0.5 + 0.5 * Math.sin(y * 0.9 + Math.sin(x * 0.7) * 1.4))))
  const shine = batch(scene, new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), gleams.length + 1, 2,
    new T.MeshBasicMaterial({ map: streak, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
  // Rain lands. Each ring lives half a second somewhere new.
  const drops = 26
  const rings = batch(scene, new T.RingGeometry(0.78, 1, 9).rotateX(-Math.PI / 2), drops, 2, new T.MeshBasicMaterial({ transparent: true, opacity: 0.34, depthWrite: false }))

  // Light rain, two sheets deep.
  const drizzle = canvas(64, 64)
  for (let i = 0; i < 26; i++) {
    drizzle.fillStyle = i % 3 ? '#a9c4ff66' : '#e6efffaa'
    drizzle.fillRect((i * 29) % 64, (i * 47) % 64, 1, 5 + (i % 3) * 2)
  }
  const rain = [
    [2.2, 5],
    [-1.8, 3],
  ].map(([z, repeat]) => {
    const map = texture(drizzle)
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.repeat.set(repeat * 2, repeat)
    const sheet = new T.Mesh(new T.PlaneGeometry(30, 11), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
    sheet.position.set(0, 4.6, z)
    sheet.renderOrder = 3
    scene.add(sheet)
    return map
  })

  const paint = new T.Color()
  const shadows = batch(
    scene, new T.CircleGeometry(0.5, 10).rotateX(-Math.PI / 2), 11, 2,
    new T.MeshBasicMaterial({ color: 0x070818, transparent: true, opacity: 0.5, depthWrite: false }),
  )
  shadows.count = 11
  const fx = juice(scene)

  // Sound you can see: nested arcs that open in the direction they travel.
  const arcs: T.BufferGeometry[] = []
  for (let ring = 0; ring < 3; ring++)
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.2,
        r = 0.42 + ring * 0.27
      arcs.push(new T.BoxGeometry(0.1, r * 0.2 + 0.03, 0.16).rotateZ(a).translate(Math.cos(a) * r - 0.6, Math.sin(a) * r, 0))
    }
  const waves = batch(scene, mergeGeometries(arcs), 22, 5)
  const shotColors = [[0xffffff, 0xffe02f, 0x48c8ff], [0xffd04a, 0xff7a3a, 0xff3a3a]]
  const superColors = [[0xffe02f, 0xffffff, 0x48f0ff, 0xff48a8], [0xff3a3a, 0xffffff, 0xffa04a, 0xff48a8]]
  const flames = batch(scene, new T.BoxGeometry(), 64, 4)

  const words: Word[] = []
  const say = (text: string, ink: string, size = 3) => {
    const made = word(text, ink, size)
    stage.renderer.initTexture(made.sprite.material.map!)
    scene.add(made.sprite)
    words.push(made)
    return made
  }
  const pop = (w: Word, x: number, y: number, size: number, span = 0.7, rise = 0.6) => {
    w.sprite.position.set(x, y, 1.1)
    w.x = x
    w.life = w.span = span
    w.size = size
    w.rise = rise
  }
  const impact = {
    light: ['BAP!', 'POW!', 'THWACK!'].map((text) => say(text, '#fff3a0')),
    heavy: ['WHAM!', 'BONK!', 'KRAK!'].map((text) => say(text, '#ff9a3a')),
    block: say('CLANK!', '#8fe9ff'),
    perfect: say('PERFECT GUARD!', '#6dffb0'),
    break: say('GUARD BREAK!', '#ff6a5a'),
    parried: say('AIRPODS PARRY!', '#d6f1ff'),
    shrug: say('NOPE!', '#ff6a5a'),
    clash: say('TOO LOUD!', '#ffe02f'),
  }
  // One at a time, over their heads: a long combo must not bury the fighters in its own words.
  const smack = (w: Word, x: number, y: number, size: number, span?: number) => {
    for (const other of words) other.life = 0
    pop(w, x, Math.max(2.94, y + 0.95), size, span)
  }
  const tagLines = new Map<number, Word>([
    ...tags.map(({ line }, i) => [7 + i, say(line, '#6ffbff')] as const),
    ...Object.entries(squad).map(([rider, { line }]) => [Number(rider), say(line, '#ffb06a')] as const),
  ])
  const banners = [say('FUH YOU DEV!', '#fff3a0'), say('GO BACK TO MIDDLE SCHOOL!', '#ffb06a')]
  const shotWords = Array.from({ length: 6 }, () => {
    const sprite = banners[0].sprite.clone()
    scene.add(sprite)
    return sprite
  })

  const dark = new T.Mesh(new T.PlaneGeometry(60, 30), new T.MeshBasicMaterial({ color: 0x05030f, transparent: true, opacity: 0, depthWrite: false }))
  dark.position.set(0, 6, -1.6)
  dark.renderOrder = 3
  // Speed lines behind a super. They turn in steps, like a drawn cel.
  const lines = canvas(160, 160)
  for (let y = 0; y < 160; y++)
    for (let x = 0; x < 160; x++) {
      const dx = x - 79.5, dy = y - 79.5
      const r = Math.hypot(dx, dy) / 80
      const wedge = Math.floor(((Math.atan2(dy, dx) / Math.PI + 1) * 36 + (r > 0.5 ? 0.5 : 0)) % 72)
      if (r < 0.26 + ((wedge * 13) % 7) * 0.03 || (wedge * 29) % 5 > 1) continue
      lines.fillStyle = (wedge * 7) % 3 ? '#ffffff' : '#ffffff88'
      lines.fillRect(x, y, 1, 1)
    }
  const speed = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: texture(lines), transparent: true, depthWrite: false }))
  speed.position.z = -1.2
  speed.scale.setScalar(9)
  speed.renderOrder = 3
  speed.visible = false
  scene.add(dark, speed)
  for (const map of [soft, streak, speed.material.map!, ...fx.textures, ...rain]) stage.renderer.initTexture(map)

  const target = new T.Vector3(),
    eye = new T.Vector3(),
    look = new T.Vector3()
  const hand = [new T.Vector3(), new T.Vector3()],
    before = [new T.Vector3(), new T.Vector3()]
  const swung = [false, false],
    // What each fighter was last hit by, and how hard the body is still giving.
    reel: StanceName[] = ['hurt', 'hurt'],
    give = [0, 0],
    cheer = [0, 0],
    hype = [0, 0]
  let t = 0,
    wordTurn = 0,
    hit = 0,
    punch = 0,
    shove = 0,
    dim = 0,
    snap = true,
    superBy = -1,
    superAt = 9,
    koAt = 9,
    awe = 0

  // The rush and the back row's own heavies don't look like a jab from the front seats.
  function blowOf(f: Fighter) {
    const name = f.move!.name
    if (name === 'heavy' && f.rider === 0) return 'swing'
    if (name === 'heavy' && f.rider === 2) return 'slam'
    return name === 'yell' && f.side ? 'clapback' : name
  }
  const cause = (e: { by: string; side: 0 | 1 }, m: Match) => {
    const { rider } = m.partners[e.side]
    return e.by !== 'tag' ? e.by : flashes(rider) ? 'flash' : rider === 9 || rider === 5 ? 'drum' : 'tag'
  }

  function perform(f: Fighter, dt: number, m: Match) {
    const fig = cast[f.rider]
    const { move } = f
    const raging = !!f.side && m.phase === 'unleashed'
    let stance: StanceName = raging ? 'seethe' : 'idle',
      face: Expression = f.health < f.max * 0.3 ? 'cringe' : 'battle',
      rate = 14,
      stride = 0,
      spin = 0,
      limb: Limb | undefined
    const gathering = move?.name === 'super' && f.t < move.startup
    if (move) {
      const blow = blowOf(f)
      const [coil, contact, after, reach] = blows[blow]
      const winding = f.t < move.startup
      const on = f.t < move.startup + move.active
      const settling = f.t < move.startup + move.active + move.recovery * 0.6
      // Gather, rear back, then let it go.
      stance = gathering ? (superAt < 0.42 ? 'charge' : 'inhale') : winding ? coil : on ? contact : settling ? after : stance
      rate = gathering ? 13 : winding ? 60 / Math.max(3, move.startup) + 12 : on ? 58 : settling ? 20 : 12
      face = move.name === 'taunt' || move.name === 'parry' ? 'smug' : winding ? 'puff' : move.name === 'yell' || move.name === 'super' ? 'howl' : 'shout'
      if (blow === 'super' && !winding && !calm(s)) spin = Math.sin(t * 70) * 0.03
      if (!winding && f.t < move.startup + move.active + 3) limb = reach
    } else if (f.pose === 'walk') {
      stride = f.t * 0.24 * Math.sign(f.vx * f.face || 1)
    } else if (wound[f.pose]) {
      ;[stance, face, rate] = wound[f.pose]!
      if (f.pose === 'hurt') {
        // Snap into the blow, then stand back up before the stun ends.
        stance = f.stun > 7 ? reel[f.side] : raging ? 'seethe' : 'idle'
        rate = f.stun > 7 ? 62 : 13
      }
      if (f.pose === 'roll') spin = Math.min(1, f.t / 22) * Math.PI * 2 * Math.sign(f.vx * f.face || 1)
      if (f.pose === 'launched') spin = -Math.min(0.9, f.t * 0.035)
    } else if (m.stage === 'intro' && m.hold < 60 && f.side) face = 'rage'
    if (raging && !f.stun && f.pose !== 'ko' && f.pose !== 'down') face = 'rage'
    if (m.stage === 'unleash' && f.side) {
      stance = m.hold > 84 ? 'charge' : m.hold > 60 ? 'inhale' : 'roar'
      rate = 16
      face = 'rage'
    }
    fig.root.position.set(f.x, 0, f.side ? 0.02 : 0)
    const posing = gathering || stance === 'taunt' || stance === 'win' || m.stage === 'intro' || m.stage === 'unleash'
    const yaw = f.face * (posing ? 0.35 : 0.98)
    fig.root.rotation.y += (yaw - fig.root.rotation.y) * (1 - Math.exp(-22 * dt))
    const breath = Math.sin(t * (raging ? 12 : 5.2) + f.side * 2) * (raging ? 0.035 : 0.02)
    // Hit-stop shakes whoever is being hit, hardest at the start.
    if (m.freeze && !calm(s) && (f.stun || f.pose === 'launched')) fig.root.position.x += Math.sin(t * 160) * 0.075 * Math.min(1, m.freeze / 9)
    give[f.side] *= Math.exp(-11 * dt)
    fig.squash(give[f.side])
    fig.pose(stance, rate, dt, f.y + (stance === 'idle' || stance === 'seethe' ? breath : 0), stride, 0, spin)
    fig.look = face
    if (fig.worn && fig.swung) {
      fig.swung.visible = !!move && blowOf(f) === 'swing'
      fig.worn.visible = !fig.swung.visible
    }
    const mitt = limb === 'left' ? fig.left : fig.right
    fig.left.scale.setScalar(limb === 'left' ? 1.45 : 1)
    fig.right.scale.setScalar(limb === 'right' ? 1.45 : 1)
    if (limb) {
      ;(limb === 'foot' ? fig.foot : limb === 'swung' ? fig.swung! : mitt).getWorldPosition(hand[f.side])
      if (swung[f.side] && !m.freeze) fx.smear(before[f.side], hand[f.side], limb === 'swung' ? 0.5 : 0.24, f.side ? (raging ? 0xff4a3a : 0xffa04a) : move!.stop >= 9 ? 0xff9a3a : 0x6ffbff)
      before[f.side].copy(hand[f.side])
    }
    swung[f.side] = !!limb
    // Being thrown back across a wet lot kicks something up.
    if (!m.freeze && f.y <= 0 && Math.abs(f.vx) > 0.045 && f.pose !== 'walk' && f.t % 3 === 0) fx.dust(f.x, 0, 2, 1.2, undefined, -Math.sign(f.vx))
  }
  function crowd(i: number, dt: number, m: Match, middle: number) {
    const fig = cast[i]
    const side = i < 7 ? 1 : 0
    const [x, z] = spots[i]
    const won = m.stage === 'over' && m.won === !side
    const lost = m.stage === 'over' && !won
    const happy = won || cheer[side] > (i % 4) * 0.08,
      upset = lost || cheer[1 - side] > (i % 4) * 0.08
    // Everyone on their side moves to the same 130 BPM.
    const beat = Math.sin(t * 6.8 + i * 0.35)
    const buzz = hype[side]
    const chanting = m.stage === 'intro' || buzz > 0.5
    let stance: StanceName = 'relaxed'
    if (awe > 0) stance = i % 3 ? 'brace' : 'gasp'
    else if (happy) stance = party[i]
    else if (upset) stance = i % 2 ? 'gasp' : 'brace'
    else if (chanting) stance = beat > 0 === (i % 2 > 0) ? 'pump' : 'clap'
    else if ((i * 5 + Math.floor(t / 2.4)) % 4 === 0) stance = flashes(i) ? 'film' : 'clap'
    if (stance === 'drumLeft' && beat < 0) stance = 'drumRight'
    const hop = happy ? Math.abs(Math.sin(t * 8.6 + i)) * (0.12 + (won ? 0.12 : cheer[side] * 0.1)) : chanting ? Math.max(0, beat) * 0.07 : 0
    fig.root.position.set(x, 0.1, z)
    // Heads follow the fight along the curb.
    const yaw = Math.atan2(middle - x, 3.4) * 0.72
    fig.root.rotation.y += (yaw - fig.root.rotation.y) * (1 - Math.exp(-5 * dt))
    fig.squash(0)
    fig.pose(stance, happy || upset ? 18 : 11, dt, hop, 0, Math.sin(t * 2.6 + i) * 0.04)
    fig.look = awe > 0 ? 'ohh' : happy ? (i % 2 ? 'howl' : 'shout') : upset ? (i % 2 ? 'ohh' : 'cringe') : stance === 'relaxed' ? (side ? 'smirk' : 'battle') : 'shout'
    fig.left.scale.setScalar(1)
    fig.right.scale.setScalar(1)
    if (fig.worn && fig.swung) {
      fig.worn.visible = true
      fig.swung.visible = false
    }
    return happy ? 0.18 : upset || chanting ? 0.36 : 0.52
  }

  return {
    // Repaint the grade for night, and put the camera down without a swing.
    enter() {
      cabin.shade.value.setRGB(0.62, 0.58, 1.16)
      cabin.sunlit.value.setRGB(1.18, 1.03, 0.86)
      cabin.wave.value.z = 0
      gear.dress(s.loadout, (kid, mount) => cast[7 + kid][mount === 'left' || mount === 'right' ? mount : mount === 'head' ? 'head' : 'body'])
      stage.layer.getContext('2d')!.clearRect(0, 0, stage.layer.width, stage.layer.height)
      camera.zoom = 1
      this.reset()
    },
    reset() {
      snap = true
      koAt = superAt = 9
      dim = hit = punch = shove = awe = 0
      cheer.fill(0)
      hype.fill(0)
      give.fill(0)
      swung.fill(false)
      for (const w of words) w.life = 0
      fx.clear()
      superBy = -1
    },
    on(e: FightEvent, m: Match) {
      if (e.type === 'hit') {
        const from = m.fighters[e.side],
          to = m.fighters[1 - e.side]
        const dir = Math.sign(to.x - from.x) || 1
        const color = e.side ? 0xffb04a : 0xffe02f
        const why = cause(e, m)
        reel[1 - e.side] = felt[why]
        give[1 - e.side] = e.heavy ? 0.34 : 0.16
        fx.burst(e.x, e.y, e.heavy ? 20 : 9, color, e.heavy ? 7.4 : 5, dir)
        fx.star(e.x, e.y, why === 'flash' ? 4.6 : e.heavy ? 2.5 : 1.5, why === 'flash' ? 0xffffff : e.heavy ? (e.side ? 0xff7a4a : 0xffd94a) : 0xfff6c8, e.heavy ? 0.24 : 0.14)
        if (e.heavy) {
          fx.dust(to.x, 0, 12, 3.4)
          punch = 1
          shove = dir
        } else if (e.by !== 'super') punch = Math.max(punch, 0.3)
        const set = e.heavy ? impact.heavy : impact.light
        if (e.by !== 'super' || e.heavy) smack(set[wordTurn++ % 3], e.x, e.y, e.heavy ? 0.46 : 0.33)
        hit = e.heavy ? 1 : Math.max(hit, 0.45)
        cheer[e.side] = Math.max(cheer[e.side], e.heavy ? 1.3 : 0.5)
        cheer[1 - e.side] = 0
        hype[e.side] = Math.min(1, 0.2 + rankOf(from.flair) * 0.28)
      } else if (e.type === 'block' || e.type === 'perfect' || e.type === 'break' || e.type === 'parried' || e.type === 'shrug') {
        const hard = e.type !== 'block'
        fx.burst(e.x, e.y, hard ? 20 : 7, e.type === 'break' || e.type === 'shrug' ? 0xff6a5a : 0x8fe9ff, hard ? 5.4 : 3, hard ? 0 : e.side ? -1 : 1)
        fx.star(e.x, e.y, hard ? 2.2 : 1.1, e.type === 'break' || e.type === 'shrug' ? 0xff6a5a : e.type === 'perfect' ? 0x6dffb0 : 0x8fe9ff, hard ? 0.22 : 0.12)
        smack(impact[e.type], e.x, e.y, hard ? 0.5 : 0.34, 0.8)
        hit = Math.max(hit, hard ? 0.6 : 0.15)
        give[e.side] = 0.08
        if (hard) {
          punch = Math.max(punch, 0.6)
          cheer[e.side ? 1 : 0] = e.type === 'break' ? 0 : 0.9
          if (e.type === 'break') cheer[1 - e.side] = 1.1
        }
      } else if (e.type === 'clash') {
        const shot = m.shots[0]
        fx.burst(shot.x, 1.4, 24, 0xffe02f, 6)
        fx.star(shot.x, 1.4, 2.6, 0xffe02f, 0.24)
        smack(impact.clash, shot.x, 1.6, 0.5)
      } else if (e.type === 'tag') {
        cheer[e.side] = Math.max(cheer[e.side], 0.8)
        if (e.rider !== 2) smack(tagLines.get(e.rider)!, m.fighters[1 - e.side].x, 1.8, 0.38, 0.75)
      } else if (e.type === 'super') {
        superBy = e.side
        superAt = 0
        awe = 1
        cheer[e.side] = 2.4
        fx.dust(m.fighters[e.side].x, 0, 12, 3)
      } else if (e.type === 'swing') {
        const f = m.fighters[e.side]
        if (f.move && f.move.stop >= 9 && f.y <= 0) fx.dust(f.x, 0, 6, 1.8, undefined, -f.face)
      } else if (e.type === 'jump' || e.type === 'roll') fx.dust(m.fighters[e.side].x, 0, 8, 2)
      else if (e.type === 'land') {
        const f = m.fighters[e.side]
        const flat = f.pose === 'down' || f.pose === 'ko'
        fx.dust(f.x, 0, flat ? 18 : 7, flat ? 3.8 : 2)
        if (flat) {
          fx.burst(f.x, 0.1, 14, 0x9fc4ff, 3.2)
          give[e.side] = 0.2
          hit = Math.max(hit, 0.5)
        }
      } else if (e.type === 'ko') {
        koAt = 0
        hit = 1.4
        punch = 1
        cheer[1 - e.side] = 4
        cheer[e.side] = 0
        fx.burst(m.fighters[e.side].x, 1.4, 40, 0xffe02f, 8)
        fx.star(m.fighters[e.side].x, 1.3, 4, 0xffffff, 0.3)
      } else if (e.type === 'unleash') {
        hit = 1.4
        cheer[1] = 2.4
        fx.burst(m.dev.x, 1.2, 40, 0xff4a3a, 8)
        fx.dust(m.dev.x, 0, 16, 4)
      } else if (e.type === 'round') hype.fill(0)
    },
    // Without a match this is the arrival: `at` runs from the doors opening to the fighters squaring up.
    frame(dt: number, m: Match, at: number) {
      t += dt
      const arriving = at < arrival
      const portrait = camera.aspect < 1
      const still = calm(s)
      superAt += dt
      koAt += dt
      hit = Math.max(0, hit - dt * 3.2)
      punch *= Math.exp(-9 * dt)
      awe = Math.max(0, awe - dt)
      for (let side = 0; side < 2; side++) {
        cheer[side] = Math.max(0, cheer[side] - dt)
        if (!m.fighters[side].comboHold) hype[side] = Math.max(0, hype[side] - dt * 0.8)
      }
      const middle = (m.you.x + m.dev.x) / 2
      const open = T.MathUtils.smoothstep(at, 0.5, 1.2)
      for (const { leaf, side } of leaves) leaf.rotation.y = side * open * 1.5
      bus.position.y = 1.25 + Math.sin(t * 9) * 0.006

      for (let i = 0; i < 11; i++) {
        const f = i === m.you.rider ? m.you : i === m.dev.rider ? m.dev : null
        const p = m.partners[0].live && m.partners[0].rider === i ? m.partners[0] : m.partners[1].live && m.partners[1].rider === i ? m.partners[1] : null
        const fig = cast[i]
        let back = 0
        if (f) perform(f, dt, m)
        else if (p) {
          const owner = m.fighters[p.side]
          const [approach, strike] = helpers[i]
          const slam = i === 2
          const near = p.t >= (slam ? 14 : 15) && p.t < 40
          const leaving = p.t >= 40
          fig.root.position.set(p.x, 0, 0.55)
          fig.root.rotation.y = owner.face * (leaving ? -1.2 : flashes(i) && near ? 0.7 : 1.12)
          const stance = near ? (strike === 'drumLeft' && Math.floor(p.t / 4) % 2 ? 'drumRight' : strike) : leaving ? 'idle' : approach
          fig.squash(slam && p.t >= 18 && p.t < 26 ? 0.2 * (1 - (p.t - 18) / 8) : 0)
          fig.pose(stance, near ? 48 : 20, dt, p.y, near || slam ? 0 : p.t * 0.5)
          fig.right.scale.setScalar(near && !flashes(i) ? 1.4 : 1)
          fig.look = 'howl'
          if (p.t === 18 && !m.freeze) fx.dust(p.x, 0, slam ? 18 : 5, slam ? 5 : 2)
        } else back = crowd(i, dt, m, middle)
        if (arriving) {
          // They come off the bus in single file while Dev's row waits under the sign.
          const kid = i - 7
          if (kid >= 0) {
            const k = T.MathUtils.clamp((at - 1 - kid * 0.4) / 1.5, 0, 1)
            const gx = f ? f.x : spots[i][0], gz = f ? 0 : spots[i][1]
            fig.root.visible = k > 0
            fig.root.position.set(T.MathUtils.lerp(-4.75, gx, k), k < 0.2 ? 0.35 : 0.1 * (gz ? 1 : 0), T.MathUtils.lerp(-4.2, gz, k))
            fig.root.rotation.y = k < 1 ? 0.5 : fig.root.rotation.y
            if (k < 1) fig.pose('idle', 14, dt, 0, at * 10 + kid)
          } else if (i === 0 && at > 2.5) {
            fig.pose('point', 9, dt)
            fig.look = 'rage'
          }
        } else fig.root.visible = true
        const blink = (t * 0.7 + i * 0.37) % 1 > 0.965
        faceCell(bones, fig.face, i, fig.look, false, blink)
        // The crowd stands back from the light so the fight reads first. A cheer steps into it.
        for (let j = fig.own[0]; j < fig.own[1]; j++) bones.dim(j, arriving ? 0 : back)
        const height = f ? f.y : p ? p.y : 0
        place(shadows, i, fig.root.position.x, 0.02 + (f || p ? 0 : 0.1), fig.root.position.z, fig.root.visible ? 1.25 - Math.min(0.7, height * 0.3) : 0)
      }
      sent(shadows)
      fx.frame(dt)

      const reach = Math.tan(T.MathUtils.degToRad(19)) * (camera.position.z - 1.1) * camera.aspect * 0.92
      const freezing = !!m.freeze && superAt < 1
      const announcing = portrait && (freezing || words.some(live))
      waves.count = 0
      for (let i = 0; i < m.shots.length; i++) {
        const shot = m.shots[i]
        const banner = shotWords[i]
        banner.visible = shot.live && !announcing
        if (!shot.live) continue
        const { sprite, wide } = banners[shot.side]
        const tall = Math.min(2 * reach / wide, portrait ? 0.38 : 0.32)
        const room = reach - tall * wide / 2
        banner.material = sprite.material
        banner.scale.set(tall * wide, tall, 1)
        banner.position.set(T.MathUtils.clamp(shot.x, camera.position.x - room, camera.position.x + room), 2.95, 1.1)
        const dir = Math.sign(shot.vx)
        for (let k = 0; k < 3; k++) {
          const grow = Math.min(1, shot.t / 7) * (shot.heavy ? 1.4 : 1.15) * (1 - k * 0.24) * (1 + Math.sin(shot.t * 0.9 - k) * 0.08)
          place(waves, waves.count, shot.x - dir * k * 0.55, shot.y, 0.3, grow, grow, dir < 0 ? Math.PI : 0)
          waves.setColorAt(waves.count++, paint.setHex(shotColors[shot.side][k]))
        }
      }
      const caster = superBy >= 0 ? m.fighters[superBy] : null
      const blasting = caster?.move?.name === 'super' && caster.t >= caster.move.startup && caster.t < caster.move.startup + caster.move.active
      if (blasting) {
        for (let k = 0; k < 7; k++) {
          const travel = (caster.t / 30 + k / 7) % 1
          const size = 0.6 + travel * 1.7
          place(waves, waves.count, caster.x + caster.face * (0.9 + travel * 7.6), 1.35, 0.35, size, size, caster.face < 0 ? Math.PI : 0)
          waves.setColorAt(waves.count++, paint.setHex(superColors[caster.side][k % 4]))
        }
        if (caster.t % 4 === 0) fx.dust(caster.x + caster.face * 0.7, 0, 2, 4.4, undefined, caster.face)
      }
      sent(waves)

      // Pack only the lit side of the aura into the instance buffer.
      flames.count = 0
      for (const f of m.fighters) {
        const casting = caster === f && superAt < 0.85
        if (f.pose === 'ko' || !(f.side && m.phase === 'unleashed' || f.meter >= fullMeter || casting)) continue
        const tall = casting ? 1.7 : 1
        for (let i = f.side; i < 64; i += 2) {
          const rise = (t * (1.1 + (i % 7) * 0.13) * tall + i * 0.618) % 1
          const a = i * 1.3
          place(flames, flames.count, f.x + Math.cos(a) * (0.66 - rise * 0.3) * tall ** 0.5, f.y + rise * 2.7 * tall ** 0.4, Math.sin(a) * 0.4 - (casting ? 0.62 : 0.1),
            (0.15 * (1 - rise) + 0.02) * tall ** 0.5, (0.42 * (1 - rise) + 0.04) * tall)
          flames.setColorAt(flames.count++, paint.setHex(f.side ? (i % 6 < 3 ? 0xff3a3a : 0xffc21a) : i % 6 < 3 ? 0x48f0ff : 0xfff3b0))
        }
      }
      sent(flames)

      for (const w of words) {
        // The close-up belongs to whoever is winding up.
        if (freezing) w.life = 0
        w.sprite.visible = w.life > 0
        if (!w.sprite.visible) continue
        w.life -= dt
        const age = 1 - w.life / w.span
        const space = portrait ? reach * 0.4 : reach
        const size = Math.min((2 * space) / w.wide, w.size * (1 + 0.55 * Math.max(0, 1 - age * 7)))
        const room = space - (size * w.wide) / 2
        w.sprite.scale.set(size * w.wide, size, 1)
        w.sprite.position.x = T.MathUtils.clamp(w.x, camera.position.x - room, camera.position.x + room)
        if (portrait) w.sprite.position.y = look.y + reach / camera.aspect * (0.29 + age * 0.07)
        else w.sprite.position.y = Math.min(w.sprite.position.y + w.rise * dt, look.y + reach / camera.aspect * 0.62)
        w.sprite.material.opacity = age > 0.85 ? 0.5 : 1
      }

      dim += ((freezing ? 0.94 : blasting ? 0.6 : 0) - dim) * (1 - Math.exp(-18 * dt))
      dark.material.opacity = dim
      dark.visible = dim > 0.01
      speed.visible = freezing && !!caster && !still
      if (speed.visible && caster) {
        speed.position.set(caster.x, 1.5, -1.2)
        speed.rotation.z = Math.floor(superAt * 20) * 1.1
        speed.material.color.setHex(caster.side ? 0xc02a2a : 0x3a7ad8)
      }
      rain[0].offset.set(t * 0.16, t * 2.1)
      rain[1].offset.set(t * 0.1, t * 1.5)
      signGlow.material.opacity = still ? 0.4 : 0.4 + Math.sin(t * 3) * 0.03 + (Math.sin(t * 37) > 0.985 ? -0.2 : 0)
      flare.intensity = (still ? 0 : hit * 26) + (blasting ? 30 : freezing ? 9 : 0)
      flare.position.set(middle, 2, 1.6)
      // A tired ballast: mostly on, with a stutter every few seconds.
      const stutter = !still && t % 5.3 > 4.7 ? Number(Math.sin(t * 61) + Math.sin(t * 97) > 0.2) : 1
      gloom.material.opacity = stutter ? 0 : 0.55
      gloom.visible = !stutter
      menuGlow.material.opacity = 0.08 + stutter * 0.16
      const blinking = still || t % 0.92 < 0.46
      for (const lamp of blinkers) lamp.visible = blinking
      for (const sprite of amber) sprite.visible = blinking
      for (let i = 0; i < gleams.length; i++) {
        const [x, width, length, color, bright] = gleams[i]
        const on = i === 5 ? 0.35 + stutter * 0.65 : i === 8 || i === 9 ? Number(blinking) : 1
        const ripple = still ? 1 : 0.86 + 0.14 * Math.sin(Math.floor(t * 11) * 1.7 + i * 2.3)
        place(shine, i, x, 0.012, -2.5, width * ripple, 1, 0, Math.atan2(camera.position.x - x, camera.position.z + 2.5), length)
        shine.setColorAt(i, paint.setHex(color).multiplyScalar(bright * on * (1 - dim * 0.8)))
      }
      // A big hit lights the ground too.
      place(shine, gleams.length, middle, 0.014, -1.4, 3.4, 1, 0, 0, 4)
      shine.setColorAt(gleams.length, paint.setHex(blasting && !caster.side ? 0x48c8ff : 0xffc85a).multiplyScalar(Math.min(0.8, hit * 0.7 + (blasting ? 0.5 : 0))))
      shine.count = gleams.length + 1
      sent(shine)
      for (let i = 0; i < drops; i++) {
        const clock = t * 2 + i * 0.618
        const turn = Math.floor(clock),
          age = clock - turn
        const x = middle + ((((turn * 7.13 + i * 3.77) % 1) + 1) % 1 - 0.5) * 15
        place(rings, i, x, 0.013, -2.1 + (((turn * 3.31 + i * 1.93) % 1) + 1) % 1 * 5.4, 0.04 + age * 0.26)
      }
      rings.count = still ? 0 : drops
      sent(rings)

      // Hold both fighters in frame, and never cut wider than the lot.
      const gap = Math.abs(m.you.x - m.dev.x)
      const half = Math.tan(T.MathUtils.degToRad(19))
      const span = Math.max(portrait ? 3.6 : 5.6, gap + (portrait ? 2.85 : 3.4))
      const distance = Math.min(portrait ? 40 : 13.5, Math.max(portrait ? 7.8 : 7.9, span / (2 * half * camera.aspect)))
      target.set(middle * 0.96, portrait ? 1.5 : 1.8 + (distance - 7.9) * 0.08, 0)
      eye.set(middle * 0.92, target.y + 0.5 + distance * 0.02, distance)
      let rush = 5.5
      if (arriving) {
        const pan = T.MathUtils.smoothstep(at, 1.8, 3.8)
        target.set(T.MathUtils.lerp(-3.4, 0.6, pan), T.MathUtils.lerp(1.7, 2.5, pan), T.MathUtils.lerp(-4, -2, pan))
        eye.set(T.MathUtils.lerp(-1.6, 1.4, pan), 1.9, (portrait ? 8 : 5.2) + pan * (portrait ? 9 : 3.6))
      } else if (!still && superAt < 0.8 && caster) {
        // From the ground up, with the face between the health bars and the name of the move.
        const creep = superAt * 0.5
        target.set(caster.x + caster.face * (portrait ? 0.1 : 0.35), portrait ? 1.5 : 1.42, 0)
        eye.set(caster.x + caster.face * 1.5, 0.8, (portrait ? 7.3 : 5) - creep)
        rush = 17
      } else if (m.stage === 'ko' && koAt < 2.2) {
        const loser = m.fighters[m.you.health < m.dev.health ? 0 : 1]
        target.set(loser.x * 0.8 + middle * 0.2 - loser.face * 0.7, 1.1 + loser.y * 0.4, 0)
        eye.set(target.x, 1.7, portrait ? 9 : 6.2)
      } else if (m.stage === 'unleash' || (m.stage === 'intro' && m.round === 1 && m.hold > opening - 70)) {
        target.set(m.dev.x - 0.2, 1.6, 0)
        eye.set(m.dev.x - 1.3, 1.5, portrait ? 7.8 : 5.6)
      } else if (m.stage === 'over') {
        // The winner stands clear of the results card: beside it on a desk, above it on a phone.
        const winner = m.fighters[m.won ? 0 : 1]
        const beside = portrait ? 0 : 1.15
        target.set(winner.x + beside, portrait ? 0.9 : 1.6, 0)
        eye.set(winner.x + beside + Math.sin(t * 0.4) * 1.1, 1.8, portrait ? 8 : 5.6)
      }
      const ease = snap || still ? 1 : 1 - Math.exp(-rush * dt)
      snap = false
      camera.position.lerp(eye, ease)
      look.lerp(target, ease)
      camera.lookAt(look)
      // A heavy blow leans the lens in for a few frames.
      camera.fov = 38 - (still ? 0 : punch * 2.6 * (s.shake / 100))
      camera.updateProjectionMatrix()
      slab.visible = camera.position.z > 13
      stage.fit(backdrop)
      const loose = still ? 0 : s.shake / 100
      const shake = (hit * 0.018 + (blasting ? 0.008 : 0)) * loose
      // Thumbs live at the bottom of a phone, so the fight sits above them.
      stage.draw(scene, Math.sin(t * 91) * shake - shove * punch * 0.03 * loose, (portrait ? -0.16 : -0.06) + Math.cos(t * 77) * shake)
    },
  }
}
// Seconds from the doors opening to the first bell.
export const arrival = 6.1
