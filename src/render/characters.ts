import * as T from 'three'
import { earbuds, viewfinder } from './gear'
import { clapback, glare, huddle, type Duel } from '../counterplay'
import { roster, type Rider } from '../data/roster'
import { box, group, rig, weld } from './blocks'
import type { Shot } from './bus'
import type { Moment } from './effects'
import { devFaces, type Expression } from './faces'
import { backpack, faceCell, headOf, loadoutProps, seatedLegs, segment, sheet, sleeves, torso } from './wardrobe'
import type { banter } from '../banter'
import { mood, type Ride } from '../game'

// Stage directions. The first four come from the cold open, and all of it rests at zero on a normal ride.
export type Acting = {
  point: number
  laugh: number
  stunned: number
  lean: number
  // 0 to 4, the way the driver counts it.
  heat: number
  // A timed run is on, whether Dev is in it, and which seats have his back.
  spar: number
  rival: number
  seats: number[]
  // How the last thing landed: the kids won, Dev won, or she caught everybody.
  cheer: number
  gloat: number
  freeze: number
}

type Act = {
  phase: number
  point: number
  huddle: number
  holding: number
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
  fists: boolean
  hiding: boolean
  cheer: boolean
  slump: boolean
}
function arm(
  joint: (parent: T.Group) => T.Group,
  body: T.Group,
  r: Rider,
  side: number,
  h: number,
  width: number,
) {
  const shoulder = new T.Vector3(side * (width / 2 + 0.061), h - 0.074, 0)
  const elbow = new T.Vector3(),
    wrist = new T.Vector3()
  const upper = joint(body),
    lower = joint(body),
    hand = joint(body)
  sleeves(upper, lower, hand, r, side)
  const cuff = r.name === 'Jay' ? joint(hand) : null
  if (cuff) {
    box(cuff, r.skin, -side * 0.026, 0.119, 0.059, 0.218, 0.214, 0.153, false, side * 0.261)
    box(cuff, 0xffbd22, 0, -0.116, 0, 0.264, 0.09, 0.264, true)
    box(cuff, 0xfff4be, 0, -0.051, 0, 0.248, 0.04, 0.249, true)
  }
  const foam = r.name === 'Cam' && side === 1 ? joint(hand) : null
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
  const call = dev && side === -1 ? joint(hand) : null
  const item = camera || lead || call ? joint(hand) : null
  const flash = camera && item ? joint(item) : null
  const screen = call && joint(call)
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
      viewfinder(item)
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
  const pointing = side === (r.name === 'Jay' || r.name === 'Z' || dev ? 1 : -1) && (dev || 'age' in r)
  const finger = pointing ? joint(hand) : null
  if (finger) box(finger, r.skin, 0, 0.082, 0.178, 0.084, 0.088, dev ? 0.36 : 0.231)
  return (t: number, s: Ride, act: Act) => {
    const { phase, shout, laugh, beat, hit, bend, calling, exposed, riot, fumble } = act
    // The evidence goes behind their backs the second she reaches for the mic.
    const away = act.casual || act.hiding
    // A loadout prop takes over the hand it sits in: right for a horn, left for a mic or a can.
    const holding = act.holding & (side === 1 ? 1 : 2)
    if (call && screen) {
      call.visible = calling || exposed
      screen.visible = calling
    }
    if (foam) foam.visible = !away && !!s.owned[1] && !holding
    if (cuff) cuff.visible = !act.hiding && !act.slump && !!s.owned[0] && !holding
    const mic = lead && !away && !!s.owned[5] && !holding
    const phone = call && !call.visible && !act.fists && !act.cheer && (phase < 3 || phase === 4)
    const recording = camera && !away && !!s.owned[3] && !holding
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
    if (finger) finger.visible = dev ? act.point > 0.5 : shout && !recording && !cuff?.visible && !holding
    if (act.casual) {
      // Both hands on the knees. Nobody here has ever seen a megaphone.
      elbow.set(side * 0.46, h - 0.49, 0.06)
      wrist.set(side * 0.19, 0.18, 0.51)
      hand.rotation.x = -1.43
    } else if (dev && side === 1 && act.point > 0) {
      // Straight down the aisle, no notes.
      const jab = Math.sin(t * 13) * 0.05
      elbow.set(0.5 + act.point * 0.24, h - 0.2 + act.point * 0.1, 0.16 + act.point * 0.24)
      wrist.set(0.4 + act.point * 0.34, h - 0.4 + act.point * 1.02 + jab, 0.4 + act.point * 0.5 + jab)
      hand.rotation.set(-0.5, -0.2, 0)
    } else if (act.cheer && !holding) {
      elbow.set(side * 0.66, h + 0.3, 0.12)
      wrist.set(side * (dev ? 0.42 : 0.6), h + (dev ? 0.4 : 0.76) + beat * 0.1, dev ? 0.02 : 0.16)
      hand.rotation.z = -side * 0.2
    } else if (act.slump && !holding) {
      elbow.set(side * 0.47, h - 0.52, 0.08)
      wrist.set(side * 0.36, 0.06, 0.3)
    } else if (act.hiding && !holding) {
      // One hand over the mouth, the other behind the back.
      elbow.set(side * 0.56, h - (side === 1 ? 0.14 : 0.42), side === 1 ? 0.36 : -0.1)
      wrist.set(side * (side === 1 ? 0.08 : 0.2), h + (side === 1 ? 0.18 : -0.5), side === 1 ? 0.6 : -0.36)
      hand.rotation.z = side === 1 ? 1.2 : 0
    } else if (holding) {
      elbow.set(side * 0.55, h - 0.16, 0.36)
      wrist.set(side * (shout ? 0.24 : 0.42), h + (shout ? 0.1 : -0.12) + beat * 0.02, 0.56)
      hand.rotation.set(shout ? -0.1 : 0.1, side === 1 ? -0.2 : 0.2, 0)
    } else if (act.huddle > 0 && !dev) {
      // Arms up in front of Dev like a wall that has never been tested.
      elbow.set(side * 0.62, h + 0.02, 0.3)
      wrist.set(side * (0.44 - act.huddle * 0.2), h + 0.3 * act.huddle + beat * 0.05, 0.62)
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
    } else if (act.fists) {
      // Guard up, one shoulder forward, bouncing.
      const jab = Math.max(0, Math.sin(t * 5.2 + side * 1.6)) ** 6
      elbow.set(side * 0.58, h - 0.24, 0.32)
      wrist.set(side * (0.27 - jab * 0.1), h + 0.05 + beat * 0.03, 0.52 + jab * 0.34)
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

export function characters(bus: T.Group, scene: T.Scene, speech: ReturnType<typeof banter>, duel: Pick<Duel, 'active'>) {
  let lean = 0,
    peek = 0,
    reaction = -1,
    remaining = 0,
    duck = 0,
    close = 0,
    turn = 0,
    point = 0,
    nerve = 0
  const heads: T.Group[] = []
  const joints: T.Group[] = []
  const joint = (parent: T.Group) => {
    const g = group(parent)
    joints.push(g)
    return g
  }
  const hands: T.Group[][] = []
  const bodies: T.Group[] = []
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
  let rear = 0
  const rides = roster.map((r, i) => {
    const [x, y, z] = positions[i]
    const front = i >= 7,
      dev = i === 0,
      tall = i === 2
    if (i === 7) rear = joints.length
    const parent = front ? frontRow : bus
    const base = group(parent, x, y, z)
    base.rotation.y = front ? Math.PI + Math.sign(x) * (i < 9 ? 0.883 : 0.589) : -x * 0.101
    if (i === 1 || i === 3) base.scale.setScalar(0.944)
    if (front) base.scale.setScalar(i === 9 ? 0.855 : i === 8 ? 0.963 : 0.919)
    const h = tall ? 1.116 : i >= 4 && i <= 6 ? 0.624 : 0.745,
      width = i === 4 ? 0.64 : 0.734
    const body = joint(base)
    body.position.y = 0.71
    bodies.push(body)
    torso(body, i, h, width)
    const legs = group(parent, x, y, z)
    seatedLegs(legs, i)
    if (front) backpack(body, [0x82243c, 0x124191, 0x25243c, 0x1e3457][i - 7], h)
    // Feet and legs are stationary on the seat. Batch them by camera visibility.
    legs.rotation.copy(base.rotation)
    legs.scale.copy(base.scale)
    weld(legs)
    base.updateMatrix()
    base.matrixAutoUpdate = false
    const neck = h + (tall ? 0.507 : 0.462)
    const face = joints.length
    const head = joint(body)
    head.position.set(0, neck, 0.035)
    heads.push(head)
    headOf(head, r)
    const act = {} as Act
    const arms = [-1, 1].map((side) => {
      const from = joints.length
      const move = arm(joint, body, r, side, h, width)
      ;(hands[i] ??= []).push(joints[from + 2])
      return move
    })
    let since = 9,
      squash = 0,
      speed = 0
    return ({ t, dt, level, inhale, mega, shock, hit: called }: Moment, s: Ride, phase: number, casual: boolean, acting: Acting) => {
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
      if (dev && point > 0.4) phase = 0
      const crash = phase === 5,
        beat = Math.sin(t * 12 + i * 1.71),
        riot = Math.max(acting.laugh * 0.8, acting.gloat, acting.rival * 0.45, Math.min(1, (level - 1) / 4))
      const slot = front ? speech.front : speech.back
      const talking = slot.rider === i && slot.time > 0
      const answer =
        front && !casual && !acting.stunned && !acting.gloat && !acting.freeze &&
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
          acting.laugh > 0 ||
          acting.gloat > 0 ||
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
      // Two of the four spot the mirror first. Everyone has seen it by the time the mic is out.
      const spooked = front && !answer && !casual && (acting.freeze > 0 || acting.heat >= (i % 2 ? 2 : 3))
      const corner = !front && !dev && acting.rival > 0.5 && acting.seats.includes(i)
      const guard = !crash && ((front && acting.spar > 0.5 && !answer && !spooked) || (dev && acting.rival > 0.5 && phase < 3) || corner)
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
        ? (talking ? 0.25 : 0) + hit * 0.34 - inhale * 0.3 - acting.stunned * 0.14 + acting.lean * 0.3
        : dev
          ? (crash ? -0.28 : phase === 3 ? 0.1 : phase === 2 ? 0.06 + 0.02 * beat : 0) -
            hit * (0.09 + level * 0.035) -
            mega * 0.12
          : bend * 0.74 + beat * shake - hit * (0.1 + level * 0.02)
      body.rotation.y = i === 1 && laugh ? 0.3 : front && talking ? -Math.sign(x) * 0.18 : 0
      if (guard) {
        body.rotation.x += (corner ? 0.2 : 0.13) + 0.05 * beat
        body.position.y += Math.abs(Math.sin(t * 5.2 + i)) * 0.07 + (corner ? 0.2 : 0)
      }
      if (front) {
        body.position.y += acting.cheer * (0.06 + 0.2 * Math.abs(Math.sin(t * 8 + i * 1.3))) - (spooked ? nerve * 0.13 : 0) - acting.gloat * 0.08
        body.rotation.x += acting.gloat * 0.34 + (spooked ? 0.12 : 0)
      } else if (dev) {
        body.rotation.x += acting.cheer * 0.3 - acting.gloat * 0.22
        body.position.y -= acting.cheer * 0.12
      }
      head.position.y = neck + 0.014 * Math.sin(4 * t + i) - (sink || acting.cheer * +dev > 0 ? 0.16 : spooked ? 0.09 : 0)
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
      if (front && !answer) {
        // Over the shoulder at the mirror, then straight back like nothing happened.
        if (spooked) head.rotation.y = Math.sign(x) * (acting.freeze || Math.sin(t * 3.1 + i * 2) > -0.35 ? 1.5 : 0.3)
        else head.rotation.y *= 1 - Math.max(acting.spar, acting.gloat)
        head.rotation.x += acting.gloat * 0.34
      } else if (dev) head.rotation.x += acting.cheer * 0.26 - acting.gloat * 0.1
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
        body.rotation.x += point * 0.36
        body.position.z += point * 0.3
        body.position.y += point * 0.1
        head.rotation.x -= point * 0.5
        head.rotation.y *= 1 - point
        // Forehead to the glass, back to the bus.
        body.rotation.y += turn * 0.92
        head.rotation.y += turn * 0.55
        body.position.x += turn * 0.3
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
      if (!front && !dev) {
        // The huddle closes from both sides and leaves one gap, on the beat.
        if (!tall) body.position.x = body.position.z = 0
        body.position.x -= Math.sign(x) * close * (Math.abs(x) > 1.5 ? 0.62 : tall ? -0.2 : 0.34)
        body.position.z += close * (z < -4 ? 0.62 : 0.2)
        body.rotation.y += Math.sign(x) * close * 0.3
      }
      // The two behind lean into the aisle for the reaction and the answer. Before a run they clear it instead.
      if (front && i < 9) body.rotation.z -= Math.sign(x) * (acting.spar ? -0.22 : 0.54) * Math.max(acting.stunned, acting.lean)
      if (front && acting.lean) {
        // Eyes locked on Dev the whole way in.
        head.rotation.x = -0.06 - acting.lean * 0.24
        head.rotation.y *= 1 - acting.lean
      }
      if (front) {
        // From the back seat, Jay and Cam lean around the other two to answer Dev.
        if (i < 9) {
          body.position.x = Math.sign(x) * peek * 0.26
          body.position.z = peek * 0.18
          body.position.y += peek * 0.21
          body.rotation.z -= Math.sign(x) * peek * 0.35
          body.rotation.x += peek * (0.18 - body.rotation.x * 0.6)
          head.rotation.z = Math.sign(x) * peek * 0.27
        }
        if (!spooked) head.rotation.y = T.MathUtils.lerp(head.rotation.y, -Math.sign(x) * (i < 9 ? 0.65 : 0.28), peek)
        head.rotation.x -= peek * (body.rotation.x + 0.12)
      }
      if (acting.stunned && front) {
        head.rotation.set(-0.06, 0, Math.sin(t * 31 + i) * 0.014)
        body.position.y = 0.71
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
      const expression: Expression = casual || (front && acting.stunned > 0) || (spooked && acting.freeze > 0) ? 'wide' : dev && point > 0.4
        ? chatter || acting.point > 0
          ? 'clapback'
          : 'smug'
        : dev
        ? turn > 0.4
          ? 'flat'
          : wince
          ? 'cringe'
          : acting.cheer > 0 && !crash
          ? 'crumble'
          : (acting.gloat > 0 || acting.freeze > 0 || acting.heat >= 3) && phase < 4
          ? 'smug'
          : guard && !stunned
          ? 'battle'
          : stunned && phase < 4
            ? 'wide'
            : devFaces[phase]
        : strain > 0.02
          ? 'puff'
          : front && acting.cheer > 0
          ? chatter ? 'howl' : 'shout'
          : front && acting.gloat > 0
          ? 'flat'
          : spooked
          ? acting.heat >= 3 ? 'cringe' : 'ohh'
          : (front && acting.lean > 0.3 && !answer) || (guard && !talking && !(corner && laugh))
          ? 'battle'
          : !front && (acting.cheer > 0 || acting.freeze > 0 || (acting.heat >= 3 && !laugh))
          ? 'ohh'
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
      faceCell(cast, face, i, expression, look, blink && !acting.stunned)
      act.casual = casual
      act.point = dev ? point : 0
      act.huddle = front ? 0 : close
      act.holding = front ? held[i - 7] : 0
      act.phase = phase
      act.shout = answer
      act.laugh = laugh
      act.beat = beat
      act.hit = hit
      act.bend = bend
      act.calling = duel.active === 1
      act.exposed = reaction === 1 && remaining > 0
      act.riot = riot
      act.fists = guard
      act.hiding = spooked && (acting.heat >= 3 || acting.freeze > 0)
      // Hands in the air for the kids, on the head for Dev and anyone who bet on him.
      act.cheer = front ? acting.cheer > 0 : dev && (acting.cheer > 0 || acting.gloat > 0) && !crash && phase < 4
      act.slump = front && acting.gloat > 0
      act.fumble = dev && level >= 3 && since < 0.62 ? since / 0.62 : 0
      for (const move of arms) move(t, s, act)
    }
  })
  const gear = loadoutProps(frontRow)
  joints.push(...gear.joints)
  const cast = rig(scene, joints, sheet(), rear)
  const buds = earbuds(heads[0])
  const held = [0, 0, 0, 0]
  function dress(loadout: number[]) {
    gear.dress(loadout, (kid, mount) => {
      const i = 7 + kid
      return mount === 'head' ? heads[i] : mount === 'body' ? bodies[i] : hands[i][mount === 'left' ? 0 : 1]
    })
    loadout.forEach((prop, kid) => (held[kid] = prop === 1 ? 1 : prop === 2 || prop === 5 ? 2 : 0))
  }
  function broken(move: number) {
    reaction = move
    remaining = 1
  }
  const ease = (value: number, on: boolean, dt: number, rise: number, fall: number) =>
    Math.max(0, Math.min(1, value + dt * (on ? rise : -fall)))
  function animate(m: Moment, s: Ride, { rear: back, outside, ahead }: Shot, casual: boolean, acting: Acting) {
    peek = ease(peek, ahead && !acting.stunned && !acting.lean && !casual, m.dt, 5, 7)
    lean = ease(lean, outside, m.dt, 5, 7)
    remaining = Math.max(0, remaining - m.dt)
    duck = ease(duck, duel.active === 2, m.dt, 2.9, 6.2)
    close = ease(close, duel.active === huddle, m.dt, 3.4, 5)
    turn = ease(turn, duel.active === glare, m.dt, 3, 6)
    point = acting.point || ease(point, duel.active === clapback, m.dt, 5, 6)
    nerve = ease(nerve, acting.heat >= 2 || acting.freeze > 0, m.dt, 4, 3)
    buds(duel.active === 0, reaction === 0 ? remaining : 0)
    cast.only(back)
    frontRow.visible = !back
    const phase = mood(s)
    for (let i = 0; i < (back ? 7 : rides.length); i++) rides[i](m, s, phase, casual && i >= 7, acting)
  }
  return { animate, heads, broken, dress }
}
