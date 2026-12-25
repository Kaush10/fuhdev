import { cone, sub } from '../data/crew'
import { crewKit, devKit, rankOf, squad, squadOrder, tags, type Act, type Helper, type Kit, type Move } from './moves'

export const ticks = 60
export const edge = 6.4
// Both fighters always fit on a phone.
export const apart = 7
export const fullMeter = 300
export const opening = 215
const gravity = 0.0125,
  walk = 0.062,
  reach = 0.4,
  // Hitstop at or past this is a heavy blow.
  big = 9

export type Input = { move: -1 | 0 | 1; jump: boolean; guard: boolean; act: Act | null }
type Pose =
  | 'idle' | 'walk' | 'jump' | 'guard' | 'attack' | 'roll' | 'hurt' | 'launched' | 'down' | 'rise' | 'broken' | 'ko' | 'win'

// What the front seats bring with them. Every number comes from the ride.
export type Loadout = {
  lead: number
  tagTeam: number[]
  health: number
  power: number
  yell: number
  yellSpeed: number
  meter: number
  perfect: number
  // The prop each kid carries, by kid.
  props: number[]
  // Meter at the bell, ticks between tags, and what a super is worth.
  start: number
  rest: number
  finish: number
}
export type Mode = 'finale' | 'spar' | 'lab' | 'versus' | 'endless'
type Phase = 'solo' | 'squad' | 'unleashed'
// How far along Dev already is when round one starts.
const openers: Phase[] = ['solo', 'squad', 'unleashed']
export const boss = 2

const fighter = (side: 0 | 1, rider: number, kit: Kit, max: number) => ({
  side,
  rider,
  kit,
  max,
  health: max,
  x: side ? 1.9 : -1.9,
  y: 0,
  vx: 0,
  vy: 0,
  face: (side ? -1 : 1) as 1 | -1,
  guard: 100,
  meter: 0,
  pose: 'idle' as Pose,
  t: 0,
  move: null as Move | null,
  landed: false,
  stun: 0,
  safe: 0,
  slow: 0,
  want: null as Act | null,
  wantFor: 0,
  jumpFor: 0,
  guarded: 0,
  yellWait: 0,
  tagWait: 0,
  // The string in progress: hits, damage, and how much of it was new.
  combo: 0,
  comboHold: 0,
  dealt: 0,
  flair: 0,
  used: '',
  armor: false,
  tag: 0,
})
export type Fighter = ReturnType<typeof fighter>
export type Shot = { live: boolean; side: 0 | 1; x: number; y: number; vx: number; t: number; power: number; heavy: boolean }
type Partner = { live: boolean; side: 0 | 1; rider: number; prop: number; x: number; y: number; t: number; hits: number; spec: Helper }

export type FightEvent =
  | { type: 'hit'; side: 0 | 1; x: number; y: number; heavy: boolean; damage: number; combo: number; by: string }
  | { type: 'block' | 'perfect' | 'break' | 'parried' | 'shrug'; side: 0 | 1; x: number; y: number }
  | { type: 'swing' | 'land' | 'jump' | 'roll' | 'taunt' | 'shout' | 'super' | 'clash'; side: 0 | 1 }
  | { type: 'tag'; side: 0 | 1; rider: number; line: string }
  | { type: 'round'; round: number; phase: Phase }
  | { type: 'fight' }
  // `clean` is a round won without a scratch.
  | { type: 'ko'; side: 0 | 1; time: boolean; clean: boolean }
  | { type: 'unleash' }
  | { type: 'over'; won: boolean }

export type Stage = 'intro' | 'fight' | 'ko' | 'unleash' | 'over'
const busy = (f: Fighter) => f.pose === 'attack' || f.pose === 'roll'
const helpless = (f: Fighter) =>
  f.pose === 'hurt' || f.pose === 'launched' || f.pose === 'down' || f.pose === 'rise' || f.pose === 'broken' || f.pose === 'ko'
export const grounded = (f: Fighter) => f.y <= 0
export const canAct = (f: Fighter) => !busy(f) && !helpless(f) && !(f.pose === 'guard' && f.stun) && f.pose !== 'win'

export function createMatch(mode: Mode, crew: Loadout, foeHealth: number, foePower: number, tier = 0) {
  const you = fighter(0, 7 + crew.lead, crewKit, crew.health)
  const dev = fighter(1, 0, devKit, foeHealth)
  const fighters = [you, dev] as const
  const shots: Shot[] = Array.from({ length: 6 }, () => ({ live: false, side: 0, x: 0, y: 0, vx: 0, t: 0, power: 0, heavy: false }))
  const partners: Partner[] = Array.from({ length: 2 }, (_, side) => ({
    live: false, side: side as 0 | 1, rider: 0, prop: -1, x: 0, y: 0, t: 0, hits: 0, spec: tags[0],
  }))
  const events: FightEvent[] = []
  const wins = [0, 0]
  const m = {
    mode,
    tier,
    crew,
    you,
    dev,
    fighters,
    shots,
    partners,
    events,
    wins,
    round: 1,
    phase: 'solo' as Phase,
    stage: 'intro' as Stage,
    hold: 0,
    clock: 99 * ticks,
    freeze: 0,
    // Endless counts opponents. Every other mode leaves it at zero.
    cleared: 0,
    foePower,
    // Personal bests from this match.
    best: 0,
    damage: 0,
    rank: 0,
    clean: 0,
    perfects: 0,
    supers: 0,
    won: false,
    step,
    reset,
  }

  function reset() {
    m.freeze = 0
    if (mode === 'lab') {
      you.meter = fullMeter
      dev.meter = 0
    }
    for (const f of fighters) {
      Object.assign(f, {
        x: f.side ? 1.9 : -1.9, y: 0, vx: 0, vy: 0, face: f.side ? -1 : 1, guard: 100, pose: 'idle', t: 0, move: null, landed: false,
        stun: 0, safe: 0, slow: 0, want: null, wantFor: 0, jumpFor: 0, combo: 0, comboHold: 0, dealt: 0, flair: 0, used: '',
        armor: false, yellWait: 0, tagWait: mode === 'lab' ? 0 : 90,
      })
      f.health = f.max
    }
    for (const shot of shots) shot.live = false
    for (const partner of partners) partner.live = false
    m.clock = 99 * ticks
  }
  function open(phase: Phase) {
    m.phase = phase
    m.stage = 'intro'
    // The first call runs four seconds. After that he just says the number.
    m.hold = mode === 'lab' ? 40 : m.round === 1 ? opening : 130
    events.push({ type: 'round', round: m.round, phase })
  }
  open(mode === 'lab' ? 'squad' : openers[tier])
  you.meter = crew.start

  function pose(f: Fighter, next: Pose) {
    f.pose = next
    f.t = 0
    f.move = null
    f.armor = false
  }
  const other = (f: Fighter) => fighters[1 - f.side]
  const fill = (f: Fighter, amount: number) => (f.meter = Math.min(fullMeter, f.meter + amount * (f.side ? 1 : crew.meter)))

  function begin(f: Fighter, act: Act) {
    const air = f.y > 0
    if (air && act !== 'jab' && act !== 'heavy') return
    if (act === 'yell' && f.yellWait) return
    if (act === 'super' && f.meter < fullMeter) return
    if (act === 'assist' && (f.tagWait || partners[f.side].live || (f.side && m.phase === 'solo'))) return
    f.move = f.kit[air ? 'air' : act]
    f.pose = 'attack'
    f.t = 0
    f.landed = false
    f.want = null
    f.jumpFor = 0
    f.armor = !!f.side && tier === boss && f.move.name === 'heavy'
    if (act === 'super') {
      f.meter = 0
      f.safe = 40
      m.freeze = 48
      if (!f.side) m.supers++
      events.push({ type: 'super', side: f.side })
    } else if (act === 'taunt') events.push({ type: 'taunt', side: f.side })
    else if (act !== 'assist' && act !== 'parry' && act !== 'yell') events.push({ type: 'swing', side: f.side })
  }

  function call(f: Fighter) {
    const p = partners[f.side]
    p.live = true
    p.t = p.hits = 0
    p.x = f.x - f.face * 3.4
    p.y = 0
    f.tagWait = f.side ? (m.phase === 'unleashed' ? 420 : 560) : crew.rest
    if (f.side) {
      // In Endless the man in front of you can't also run in from the curb.
      if (squadOrder[f.tag % squadOrder.length] === f.rider) f.tag++
      const rider = squadOrder[f.tag++ % squadOrder.length]
      p.rider = rider
      p.prop = -1
      p.spec = squad[rider]
    } else {
      const kid = crew.tagTeam[f.tag++ % crew.tagTeam.length]
      p.rider = 7 + kid
      p.prop = crew.props[kid]
      p.spec = tags[kid]
    }
    events.push({ type: 'tag', side: f.side, rider: p.rider, line: p.spec.line })
  }
  function shoot(f: Fighter) {
    const shot = shots.find((s) => !s.live)
    if (!shot) return
    Object.assign(shot, {
      live: true, side: f.side, x: f.x + f.face * 0.8, y: 1.25, t: 0, heavy: f.side === 0 && crew.yell > 1.2,
      vx: f.face * (f.side ? (m.phase === 'unleashed' ? 0.15 : 0.115) : 0.14 * crew.yellSpeed),
      power: f.side ? 1 : crew.yell,
    })
    f.yellWait = f.side ? 130 : 46
    events.push({ type: 'shout', side: f.side })
  }

  type Blow = Pick<Move, 'damage' | 'crush' | 'stun' | 'push' | 'launch' | 'stop'>
  // Returns whether the blow was used up, whatever it did.
  function strike(from: Fighter, to: Fighter, blow: Blow, by: string, x: number, y: number) {
    if (to.safe || to.pose === 'down' || to.pose === 'rise' || to.pose === 'ko') return false
    const away = Math.sign(to.x - from.x) || from.face
    if (to.pose === 'attack' && to.move!.name === 'parry' && to.t >= to.move!.startup && to.t < to.move!.startup + to.move!.active && by !== 'super') {
      // AirPods in. He never heard it, and it costs the attacker the exchange.
      pose(from, 'hurt')
      from.stun = 34
      from.vx = -away * 0.1
      pose(to, 'idle')
      m.freeze = 9
      events.push({ type: 'parried', side: to.side, x, y })
      return true
    }
    // A corner absorbs the defender's travel. Give that space back as recoil.
    const push = (speed: number) => {
      to.vx = away * speed
      if (by !== 'shot' && by !== 'tag' && by !== 'super' && grounded(from)) {
        const blocked = speed - (edge - away * to.x) / 5
        if (blocked > 0) from.vx = -away * blocked
      }
    }
    if (to.pose === 'guard' && to.face === -away) {
      if (to.guarded && to.t <= to.guarded) {
        fill(to, 42)
        to.guard = Math.min(100, to.guard + 20)
        m.freeze = 8
        if (by !== 'shot' && by !== 'super') {
          pose(from, 'hurt')
          from.stun = 20
          from.vx = -away * 0.08
        }
        if (!to.side) m.perfects++
        events.push({ type: 'perfect', side: to.side, x, y })
        return true
      }
      to.guard -= blow.crush
      to.health = Math.max(1, to.health - blow.damage * 0.12 * (from.side ? m.foePower : crew.power))
      push(blow.push * 0.9)
      to.stun = Math.min(12, Math.floor(blow.stun / 2))
      fill(to, 6)
      m.freeze = Math.min(blow.stop, 4)
      if (to.guard <= 0) {
        to.guard = 0
        pose(to, 'broken')
        to.stun = 66
        events.push({ type: 'break', side: to.side, x, y })
      } else events.push({ type: 'block', side: to.side, x, y })
      return true
    }
    if (!from.comboHold) {
      from.combo = from.dealt = from.flair = 0
      from.used = ''
    }
    from.combo++
    from.comboHold = 75
    // Long strings scale down so nobody is ever stuck for a whole bar.
    const scaling = Math.max(0.3, 1 - 0.08 * (from.combo - 1))
    const damage = blow.damage * scaling * (from.side ? m.foePower * (m.phase === 'unleashed' ? 1.12 : 1) : crew.power)
    // Nobody goes down in the lab.
    to.health = Math.max(mode === 'lab' ? 1 : 0, to.health - damage)
    from.dealt += damage
    if (from.used.includes(by)) from.flair++
    else {
      from.flair += 3
      from.used += by + ' '
    }
    fill(from, 7 + blow.damage * 0.8)
    fill(to, 4 + blow.damage * 0.5)
    m.freeze = blow.stop
    if (!from.side) {
      m.best = Math.max(m.best, from.combo)
      m.damage = Math.max(m.damage, from.dealt)
      m.rank = Math.max(m.rank, rankOf(from.flair))
    }
    // Full aura shrugs off one light hit on the way in. A heavy, a guard or a roll still answers it.
    if (to.armor && blow.stop < big && to.health > 0) {
      to.armor = false
      events.push({ type: 'shrug', side: to.side, x, y })
      return true
    }
    push(blow.push)
    if (blow.launch || to.y > 0 || to.health <= 0) {
      pose(to, 'launched')
      to.stun = 0
      to.vy = Math.max(blow.launch, 0.09)
      to.y = Math.max(to.y, 0.02)
    } else {
      pose(to, 'hurt')
      to.stun = blow.stun
    }
    events.push({ type: 'hit', side: from.side, x, y, heavy: blow.stop >= big, damage, combo: from.combo, by })
    return true
  }

  function overlaps(from: Fighter, move: Move, to: Fighter) {
    const gap = (to.x - from.x) * from.face
    return gap > -0.3 && gap < move.reach + reach && from.y + move.high > to.y && from.y + move.low < to.y + 2.1
  }

  // A press made a moment early still counts. The super waits longest: it cost a whole meter.
  function ask(f: Fighter, { act, jump }: Input) {
    if (f.want === 'super') return
    if (jump) f.jumpFor = 9
    if (!act || (act === 'super' && f.meter < fullMeter)) return
    f.want = act
    f.wantFor = act === 'super' ? 45 : 9
  }

  function control(f: Fighter, input: Input) {
    ask(f, input)
    const foe = other(f)
    if (canAct(f)) {
      if (grounded(f)) f.face = foe.x >= f.x ? 1 : -1
      if (grounded(f) && f.jumpFor && !input.guard && (!f.want || f.want === 'jab' || f.want === 'heavy')) {
        f.jumpFor = 0
        pose(f, 'jump')
        f.vy = 0.215
        f.y = 0.01
        f.vx = input.move * 0.075
        events.push({ type: 'jump', side: f.side })
      }
      if (f.want) begin(f, f.want)
    } else if (f.pose === 'attack' && f.want === 'jab' && f.move!.next && f.landed && f.t > f.move!.startup + f.move!.active) {
      // Chains only continue off a jab that connected.
      f.move = f.kit[f.move!.next]
      f.t = 0
      f.landed = false
      f.want = null
      events.push({ type: 'swing', side: f.side })
    }
    if (!canAct(f) || !grounded(f)) return
    if (input.guard) {
      if (input.move) {
        pose(f, 'roll')
        f.vx = input.move * 0.17
        f.safe = 17
        events.push({ type: 'roll', side: f.side })
      } else if (f.pose !== 'guard') {
        pose(f, 'guard')
        f.guarded = f.side ? 0 : crew.perfect
      }
      return
    }
    if (input.move) {
      if (f.pose !== 'walk') pose(f, 'walk')
      // Backing up is slower than closing in.
      f.vx = input.move * walk * (input.move === f.face ? 1 : 0.8) * (f.side && m.phase === 'unleashed' ? 1.22 : 1) * (f.slow ? 0.5 : 1)
    } else if (f.pose !== 'idle') pose(f, 'idle')
  }

  function attack(f: Fighter) {
    const { move } = f
    if (!move) return
    const foe = other(f)
    // He plants for fourteen ticks before committing to the direction of the rush.
    if (f.side && m.phase === 'unleashed' && move.name === 'heavy' && f.t >= 14 && f.t < move.startup)
      f.vx = f.face * Math.min(0.14, Math.max(0, (foe.x - f.x) * f.face - 1))
    const on = f.t >= move.startup && f.t < move.startup + move.active
    if (f.t === move.startup) {
      f.armor = false
      if (move.name === 'yell') shoot(f)
      else if (move.name === 'assist') call(f)
    }
    if (move.damage && move.name !== 'yell' && on) {
      if (move.name === 'super') {
        if ((f.t - move.startup) % 9 === 0 && overlaps(f, move, foe)) {
          const last = f.t + 9 >= move.startup + move.active
          const damage = (last ? 9 : move.damage) * (f.side ? 1 : crew.finish)
          strike(f, foe, last ? { ...move, damage, launch: 0.24, push: 0.13, stop: 16 } : { ...move, damage }, 'super', foe.x, foe.y + 1.3)
        }
      } else if (!f.landed && overlaps(f, move, foe)) {
        const x = f.x + f.face * Math.min(move.reach, Math.abs(foe.x - f.x))
        f.landed = strike(f, foe, move, move.name, x, f.y + (move.name === 'air' ? 0.5 : 1.35))
      }
    }
    if (f.move === move && move.name !== 'air' && f.t >= move.startup + move.active + move.recovery) pose(f, 'idle')
  }

  function physics(f: Fighter) {
    // Finish a half tick before returning to full speed so startup can never be skipped.
    f.t = f.slow && f.t % 2 ? f.t + 0.5 : Math.floor(f.t) + 1
    f.x += f.vx
    if (f.y > 0 || f.vy > 0) {
      f.y += f.vy
      f.vy -= gravity
      if (f.y <= 0) {
        f.y = f.vy = 0
        events.push({ type: 'land', side: f.side })
        if (f.pose === 'launched') {
          pose(f, f.health > 0 ? 'down' : 'ko')
          f.combo = 0
          f.vx *= 0.4
        } else if (f.pose === 'jump' || f.pose === 'attack') pose(f, 'idle')
      }
    } else if (f.pose !== 'walk') f.vx *= f.pose === 'roll' ? 0.94 : 0.8
    const foe = other(f)
    f.x = Math.max(-edge, foe.x - apart, Math.min(edge, foe.x + apart, f.x))
    if (f.pose === 'walk') f.vx = 0
    if (f.pose === 'roll' && f.t >= 22) pose(f, 'idle')
    if (f.pose === 'guard' && f.stun) f.stun--
    if (f.pose === 'hurt' || f.pose === 'broken') {
      if (--f.stun <= 0) pose(f, 'idle')
    } else if (f.pose === 'down' && f.t >= 34) {
      pose(f, 'rise')
      f.safe = 44
    } else if (f.pose === 'rise' && f.t >= 20) pose(f, 'idle')
    if (f.pose !== 'guard') f.guard = Math.min(100, f.guard + 0.28)
    for (const timer of ['safe', 'slow', 'wantFor', 'jumpFor', 'yellWait', 'tagWait', 'comboHold'] as const) if (f[timer]) f[timer]--
    if (!f.wantFor) f.want = null
    if (!f.comboHold) f.combo = 0
  }

  function world() {
    for (const shot of shots) {
      if (!shot.live) continue
      shot.t++
      shot.x += shot.vx
      const target = fighters[1 - shot.side],
        owner = fighters[shot.side]
      if (Math.abs(shot.x) > edge + 2 || shot.t > 150) shot.live = false
      for (const rival of shots)
        if (rival.live && shot.live && rival.side !== shot.side && Math.abs(rival.x - shot.x) < 0.5) {
          rival.live = shot.live = false
          events.push({ type: 'clash', side: shot.side })
        }
      if (shot.live && Math.abs(target.x - shot.x) < 0.62 && target.y < 1.55) {
        const { damage, crush, stun, push, launch, stop } = owner.kit.yell
        if (strike(owner, target, { damage: damage * shot.power, crush, stun, push, launch, stop }, 'shot', shot.x, shot.y)) shot.live = false
      }
    }
    for (const p of partners) {
      if (!p.live) continue
      p.t++
      const owner = fighters[p.side],
        target = fighters[1 - p.side]
      const slam = p.rider === 2
      const twice = p.prop === sub
      // Seventeen ticks to arrive, then out the way they came. A sub-woofer stays for the drop.
      if (p.t < (twice ? 33 : 18)) {
        const goal = target.x - owner.face * (slam ? 0.2 : 0.8)
        p.x += (goal - p.x) * 0.17
        p.y = slam ? Math.sin((p.t / 18) * Math.PI) * 2.6 : 0
      } else {
        p.y = 0
        if (p.t > 40) p.x -= owner.face * 0.16
      }
      if ((p.t === 18 || (twice && p.t === 32)) && Math.abs(target.x - p.x) < 1.5) {
        const { damage, stun, push, launch, crush } = p.spec
        const floor = p.prop === cone ? Math.max(launch, 0.15) : launch
        if (strike(owner, target, { damage, stun, push, crush, launch: floor, stop: 11 }, 'tag', target.x, 1.4)) {
          p.hits++
          if (p.rider === 1 && target.pose === 'hurt') target.slow = 150
        }
      }
      if (p.t > 74) p.live = false
    }
    // Two people can't stand in the same spot.
    const gap = dev.x - you.x
    if (Math.abs(gap) < 0.78 && Math.abs(dev.y - you.y) < 1.4 && you.pose !== 'ko' && dev.pose !== 'ko' && you.pose !== 'roll' && dev.pose !== 'roll') {
      const middle = Math.max(-edge + 0.39, Math.min(edge - 0.39, (you.x + dev.x) / 2))
      const half = gap < 0 ? -0.39 : 0.39
      you.x = middle - half
      dev.x = middle + half
    }
  }

  // The lab hands everything back once a string is over.
  function refill() {
    you.meter = fullMeter
    for (const f of fighters)
      if (!other(f).comboHold && !f.stun) {
        f.health = f.max
        f.guard = 100
      }
  }
  function finishRound(loser: Fighter, time: boolean) {
    m.stage = 'ko'
    for (const shot of shots) shot.live = false
    for (const partner of partners) partner.live = false
    for (const f of fighters) if (f.pose === 'attack') pose(f, 'idle')
    m.hold = time ? 110 : 170
    if (!time && loser.pose !== 'launched' && loser.pose !== 'ko') {
      pose(loser, 'launched')
      loser.vy = 0.1
      loser.y = 0.02
    }
    const winner = other(loser)
    const clean = winner.health >= winner.max
    if (clean && loser.side) m.clean++
    if (mode === 'endless' && loser.side) m.cleared++
    events.push({ type: 'ko', side: loser.side, time, clean })
  }
  function settle() {
    const lost = you.health === 0 || you.health < dev.health
    if (mode === 'endless') {
      if (lost) return over(false)
      m.round++
      // The next one walks over from the curb while you catch your breath.
      dev.rider = [0, 1, 3, 4, 5, 6, 2][m.cleared % 7]
      dev.max = foeHealth * (1 + 0.12 * m.cleared)
      m.foePower = foePower * (1 + 0.07 * m.cleared)
      const { health } = you
      reset()
      you.health = Math.min(you.max, health + you.max * 0.3)
      dev.meter = 0
      return open(m.cleared % 7 === 0 ? 'unleashed' : m.cleared > 2 ? 'squad' : 'solo')
    }
    // Match point against Dev is where he loses it. He gets up once, unleashed, before it counts.
    if (!lost && wins[0] === 1 && m.phase !== 'unleashed') {
      const { health } = you
      reset()
      you.health = Math.min(you.max, health + you.max * 0.45)
      m.stage = 'unleash'
      m.hold = 150
      m.phase = 'unleashed'
      events.push({ type: 'unleash' })
      return
    }
    wins[lost ? 1 : 0]++
    if (wins[0] === 2 || wins[1] === 2) return over(!lost)
    m.round++
    reset()
    open(m.round >= 3 || tier === boss ? 'unleashed' : 'squad')
  }
  function over(won: boolean) {
    m.won = won
    m.stage = 'over'
    m.hold = 0
    pose(won ? you : dev, 'win')
    events.push({ type: 'over', won })
  }

  // One tick. The caller drains `events` afterwards.
  function step(player: Input, rival: Input) {
    if (m.stage === 'over') {
      for (const f of fighters) f.t++
      return
    }
    if (m.freeze > 0) {
      m.freeze--
      // Buttons pressed during hitstop still count when it lifts.
      if (m.stage === 'fight') ask(you, player)
      return
    }
    const live = m.stage === 'fight'
    if (!live && --m.hold <= 0) {
      if (m.stage === 'intro' || m.stage === 'unleash') {
        if (m.stage === 'unleash') {
          m.round = 3
          m.phase = 'unleashed'
        }
        ask(you, player)
        m.stage = 'fight'
        events.push({ type: 'fight' })
      } else settle()
      return
    }
    if (!live) {
      if (m.stage === 'ko') {
        physics(you)
        physics(dev)
      } else if (m.hold < 9) ask(you, player)
      return
    }
    control(you, player)
    control(dev, rival)
    attack(you)
    attack(dev)
    physics(you)
    physics(dev)
    world()
    if (mode === 'lab') return refill()
    m.clock--
    if (you.health <= 0 || dev.health <= 0) finishRound(you.health <= 0 ? you : dev, false)
    else if (m.clock <= 0) finishRound(you.health < dev.health ? you : dev, true)
  }
  return m
}
export type Match = ReturnType<typeof createMatch>
