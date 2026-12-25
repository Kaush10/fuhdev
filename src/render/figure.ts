import * as T from 'three'
import { roster } from '../data/roster'
import { box, group } from './blocks'
import { type Expression } from './faces'
import { backpack, headOf, segment, sleeves, standingLeg, torso } from './wardrobe'

// hip height, lean, twist, roll, nod · left hand xyz · right hand xyz · left foot y z · right foot y z · tip
type Stance = readonly number[]
const hands = 5,
  feet = 11,
  tip = 15
const idle = [0.9, 0.12, -0.15, 0, -0.05, -0.22, 0.6, 0.6, 0.26, 0.5, 0.42, 0, 0.3, 0, -0.32, 0]
const from = (base: Stance, changes: Partial<Record<number, number>>) => base.map((n, i) => changes[i] ?? n)
const reach = (base: Stance, left: number[] | null, right: number[] | null, rest: Record<number, number> = {}) =>
  from(base, {
    ...(left && { 5: left[0], 6: left[1], 7: left[2] }),
    ...(right && { 8: right[0], 9: right[1], 10: right[2] }),
    ...rest,
  })

const stances = {
  idle,
  relaxed: reach(idle, [-0.42, 0.04, 0.08], [0.42, 0.04, 0.08], { 0: 0.93, 1: 0, 2: 0, 12: 0.06, 14: -0.06 }),
  guard: reach(idle, [-0.15, 0.8, 0.46], [0.15, 0.78, 0.44], { 0: 0.8, 1: 0.16, 2: 0, 4: 0.16 }),
  jump: reach(idle, [-0.5, 0.86, 0.2], [0.5, 0.92, 0.1], { 11: 0.34, 12: 0.2, 13: 0.44, 14: -0.16 }),
  jabWind: reach(idle, [-0.3, 0.58, 0.3], null, { 2: -0.35 }),
  jab: reach(idle, [-0.04, 0.68, 1.32], null, { 1: 0.24, 2: 0.42, 12: 0.52 }),
  crossWind: reach(idle, null, [0.42, 0.6, 0.1], { 2: 0.3 }),
  cross: reach(idle, [-0.3, 0.6, 0.3], [0.04, 0.68, 1.4], { 1: 0.3, 2: -0.55, 14: -0.1, 12: 0.42 }),
  hookWind: reach(idle, null, [0.86, 0.5, -0.1], { 0: 0.8, 2: -0.7 }),
  hook: reach(idle, [-0.36, 0.5, 0.2], [-0.2, 0.78, 1.16], { 1: 0.2, 2: 1, 3: 0.14, 12: 0.5, 14: 0 }),
  heavyWind: reach(idle, [-0.3, 0.7, 0.4], [0.5, -0.12, -0.2], { 0: 0.6, 1: 0.46, 2: -0.6 }),
  heavy: reach(idle, [-0.42, 0.3, 0.1], [0.04, 1.42, 0.76], { 0: 1.04, 1: -0.16, 2: 0.7, 4: -0.3, 12: 0.4, 13: 0.1 }),
  swingWind: reach(idle, [0.3, 1.1, -0.4], [0.62, 1.16, -0.56], { 0: 0.84, 1: -0.3, 2: -1 }),
  swing: reach(idle, [-0.3, 0.4, 0.9], [0.02, 0.5, 1.26], { 0: 0.76, 1: 0.44, 2: 0.9, 12: 0.6 }),
  kick: reach(idle, [-0.6, 0.7, 0], [0.6, 0.6, -0.1], { 1: -0.4, 11: 0.4, 12: 0.1, 13: 0.62, 14: 1.12 }),
  inhale: reach(idle, [-0.34, 0.9, 0.3], [0.34, 0.9, 0.3], { 0: 0.94, 1: -0.34, 2: 0, 4: -0.24 }),
  yell: reach(idle, [-0.27, 1, 0.52], [0.27, 1, 0.52], { 0: 0.78, 1: 0.36, 2: 0, 4: -0.36, 12: 0.46, 14: -0.5 }),
  charge: reach(idle, [-0.36, 0.1, 0.34], [0.36, 0.1, 0.34], { 0: 0.62, 1: 0.5, 2: 0, 12: 0.4, 14: -0.46 }),
  parry: reach(idle, [-0.3, 0.5, 0.4], [0.46, 1.06, 0.12], { 1: -0.1, 2: 0.1, 3: 0.1, 4: -0.1 }),
  taunt: reach(idle, [-0.86, 0.5, 0.36], [0.86, 0.5, 0.36], { 0: 0.94, 1: -0.2, 2: 0, 4: -0.12, 12: 0.1, 14: -0.1 }),
  roll: reach(idle, [-0.2, 0.3, 0.5], [0.2, 0.3, 0.5], { 0: 0.42, 1: 1, 4: 0.5, 11: 0.1, 13: 0.1 }),
  hurt: reach(idle, [-0.56, 0.66, 0.1], [0.5, 0.42, -0.1], { 0: 0.84, 1: -0.44, 2: 0.36, 4: -0.42 }),
  air: reach(idle, [-0.7, 0.7, 0.1], [0.7, 0.8, 0], { 1: -0.4, 4: -0.4, 11: 0.4, 12: 0.4, 13: 0.2, 14: 0.2, 15: -1.15 }),
  down: reach(idle, [-0.72, 0.62, 0], [0.76, 0.34, 0], { 1: -0.08, 4: 0.1, 11: 0.06, 12: 0.1, 13: 0.02, 14: -0.04, 15: -1.5 }),
  rise: reach(idle, [-0.4, -0.1, 0.5], [0.3, 0.2, 0.4], { 0: 0.52, 1: 0.8, 4: -0.4 }),
  broken: reach(idle, [-0.42, 0, 0.16], [0.42, 0.02, 0.1], { 0: 0.84, 1: 0.2, 4: 0.42 }),
  win: reach(idle, [-0.44, 1.36, 0.1], [0.44, 1.36, 0.1], { 0: 0.95, 1: -0.12, 2: 0, 4: -0.2, 12: 0.08, 14: -0.08 }),
  clap: reach(idle, [-0.09, 0.62, 0.6], [0.09, 0.62, 0.6], { 0: 0.93, 1: 0.04, 2: 0, 12: 0.06, 14: -0.06 }),
  pump: reach(idle, [-0.4, 0.06, 0.1], [0.44, 1.3, 0.3], { 0: 0.93, 1: 0, 2: 0, 12: 0.06, 14: -0.06 }),
  film: reach(idle, [-0.3, 0.2, 0.2], [0.3, 1, 0.62], { 0: 0.92, 1: -0.04, 2: 0, 12: 0.08, 14: -0.08 }),
  point: reach(idle, [-0.4, 0.06, 0.1], [0.2, 0.86, 1.16], { 0: 0.92, 1: 0.24, 2: -0.3, 4: -0.1 }),
} satisfies Record<string, Stance>
export type StanceName = keyof typeof stances

const scales = [1, 0.95, 1, 0.95, 1, 1, 1, 0.92, 0.96, 0.85, 0.92]
const a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3()

// Two rigid halves of a limb. The joint bows out along `bend` by whatever length is left over.
function limb(upper: T.Group, lower: T.Group, start: T.Vector3, end: T.Vector3, length: number, bend: T.Vector3) {
  c.addVectors(start, end).multiplyScalar(0.5)
  const half = start.distanceTo(end) / 2
  c.addScaledVector(bend, Math.sqrt(Math.max(0, length * length - half * half)))
  segment(upper, start, c)
  segment(lower, c, end)
}
const elbows = [new T.Vector3(-0.72, -0.62, -0.2).normalize(), new T.Vector3(0.72, -0.62, -0.2).normalize()]
const knees = [new T.Vector3(-0.22, 0.1, 0.97).normalize(), new T.Vector3(0.22, 0.1, 0.97).normalize()]

export function figure(parent: T.Object3D, i: number, joints: T.Group[]) {
  const r = roster[i]
  const joint = (at: T.Object3D, x = 0, y = 0, z = 0) => {
    const g = group(at, x, y, z)
    joints.push(g)
    return g
  }
  const tall = i === 2
  const h = tall ? 1.04 : 0.745,
    width = i === 4 ? 0.64 : 0.734,
    leg = tall ? 0.52 : 0.43,
    lift = tall ? 1.2 : 1
  const root = group(parent)
  root.scale.setScalar(scales[i])
  const tilt = group(root)
  const body = joint(tilt)
  torso(body, i, h, width)
  const face = joints.length
  const head = joint(body, 0, h + 0.462, 0.035)
  headOf(head, r)
  const arms = [-1, 1].map((side) => {
    const [upper, lower, hand] = [joint(body), joint(body), joint(body)]
    sleeves(upper, lower, hand, r, side)
    return { upper, lower, hand, shoulder: new T.Vector3(side * (width / 2 + 0.061), h - 0.074, 0) }
  })
  const legs = [-1, 1].map((side) => {
    const [thigh, shin, foot] = [joint(tilt), joint(tilt), joint(tilt)]
    standingLeg(thigh, shin, foot, i)
    return { side, thigh, shin, foot }
  })
  // Dev swings his; the other riders left theirs on the bus.
  const worn = i === 0 ? joint(body) : null
  const swung = i === 0 ? joint(arms[1].hand, 0, -0.1, 0.1) : null
  if (worn && swung) {
    backpack(worn, 0x2c6e8f, h)
    box(swung, 0x2c6e8f, 0, -0.44, 0.1, 0.72, 0.8, 0.44)
    box(swung, 0x3f93bb, 0, -0.5, 0.35, 0.6, 0.44, 0.14)
    box(swung, 0xf6ae36, 0, -0.38, 0.43, 0.44, 0.03, 0.02)
    box(swung, 0x1d4a62, 0, 0.02, 0.06, 0.12, 0.24, 0.08)
    swung.visible = false
  }
  const now = [...idle]
  const own = [joints.length - (i ? 14 : 16), joints.length]
  return {
    i, root, body, head, face, worn, swung, own,
    look: 'idle' as Expression,
    left: arms[0].hand,
    right: arms[1].hand,
    // Eases toward a stance. `stride` swings the legs through a step, `y` is height off the ground,
    // `spin` is how far through a tumble.
    pose(name: StanceName, rate: number, dt: number, y = 0, stride = 0, sway = 0, spin = 0) {
      const goal: Stance = stances[name]
      const k = 1 - Math.exp(-rate * dt)
      for (let n = 0; n < 16; n++) now[n] += (goal[n] - now[n]) * k
      const flat = Math.min(1, Math.abs(now[tip]) / 1.5)
      const hip = now[0] * lift + Math.abs(Math.sin(stride)) * 0.05
      const pivot = 0.9 - flat * 0.62
      tilt.position.y = y + pivot
      tilt.rotation.x = now[tip] + spin
      body.position.set(0, hip - 0.9, 0)
      body.rotation.set(now[1], now[2], now[3] + sway)
      head.rotation.set(now[4] - now[1] * 0.5, -now[2] * 0.7, -sway * 0.6)
      arms.forEach(({ upper, lower, hand, shoulder }, n) => {
        const at = hands + n * 3
        a.set(now[at], (now[at + 1] * h) / 0.745, now[at + 2])
        limb(upper, lower, shoulder, a, 0.42, elbows[n])
        hand.position.copy(a)
        hand.rotation.x = -0.4
      })
      legs.forEach(({ side, thigh, shin, foot }, n) => {
        const swing = stride ? Math.sin(stride + n * Math.PI) : 0
        const up = now[feet + n * 2] + (stride ? Math.max(0, Math.cos(stride + n * Math.PI)) * 0.2 : 0)
        a.set(side * 0.18, hip - 0.86, 0)
        b.set(side * 0.21, up + 0.16 - 0.9, stride ? swing * 0.4 : now[feet + 1 + n * 2])
        limb(thigh, shin, a, b, leg, knees[n])
        foot.position.set(b.x, b.y - 0.06, b.z)
        foot.rotation.x = up > 0.3 ? 0.4 : 0
      })
    },
  }
}
export type Figure = ReturnType<typeof figure>
