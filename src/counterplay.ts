import type { Toy } from './driver'
import { earn, hitDev, resting, thresholds, type Ride } from './game'

// Dev's six ways out. `tap` moves break on a yell, the rest on a toy or on Dev himself.
export const tactics = [
  { title: 'AirPods in', icon: 'ANC', hint: 'Mega yell or 2× echo', reward: 6, damage: 18 },
  { title: 'Fake call', icon: 'SOS', hint: 'Tap Dev or yell on beat', reward: 7, damage: 24 },
  { title: 'Behind Ginger', icon: '?!', hint: 'Cord, JBL or 3× echo', reward: 8, damage: 20 },
  { title: 'Friends huddle', icon: '×3', hint: 'Three on-beat yells in a row', reward: 10, damage: 26 },
  { title: 'Window glare', icon: 'ZZZ', hint: 'Pull the cord or hit the JBL', reward: 8, damage: 20 },
  { title: 'Dev claps back', icon: 'HEY', hint: 'Wait for green, then yell', reward: 12, damage: 30 },
]
export const huddle = 3,
  glare = 4,
  clapback = 5
export const all = (1 << tactics.length) - 1
export type Action = Toy | 'dev' | { mega: boolean; echo: number; groove: number }

// Dev gets his line out first. The counter window opens on the last word.
export const parry = { grace: 0.35, from: 1.3, to: 2.2 }
const parryEnd = (s: Ride) => parry.to + (s.tree[12] ? 0.2 : 0)

export type Turn = { raised: number } | { missed: number }
export function counterplay(s: Ride, order = tactics.map((_, i) => i), rest = 16) {
  let next = Math.max(
    0,
    order.findIndex((i) => !(s.counters & (1 << i))),
  )
  let lastBeat = 0
  const duel = {
    active: -1,
    time: 4,
    age: 0,
    streak: 0,
    get open() {
      return duel.active === clapback && duel.age >= parry.from && duel.age <= parryEnd(s)
    },
    step(dt: number, db: number): Turn | undefined {
      if (db < thresholds[0]) {
        duel.active = -1
        duel.time = 4
        return
      }
      duel.time -= dt
      duel.age += dt
      if (duel.time > 0) return
      if (duel.active >= 0) {
        const missed = duel.active
        duel.end()
        return { missed }
      }
      duel.active = order[next]
      next = (next + 1) % order.length
      duel.time = duel.active === clapback ? parryEnd(s) : 8
      duel.age = duel.streak = lastBeat = 0
      return { raised: duel.active }
    },
    end() {
      duel.active = -1
      duel.time = rest
    },
    // Returns the win, a missed parry, or nothing when the action does not touch this move.
    tryBreak(action: Action) {
      const move = duel.active
      if (move < 0) return
      const yell = typeof action === 'object'
      if (move === 0 && !(yell && (action.mega || action.echo >= 2))) return
      if (move === 1 && !(action === 'dev' || (yell && action.groove))) return
      if (move === 2 && !(action === 'cord' || action === 'speaker' || (yell && action.echo >= 3))) return
      if (move === huddle) {
        if (!yell) return
        // Extra taps on the same beat neither help nor hurt.
        if (!action.groove) duel.streak = 0
        else if (action.groove !== lastBeat) duel.streak = action.groove === lastBeat + 1 ? duel.streak + 1 : 1
        lastBeat = action.groove
        if (duel.streak < 3) return
      }
      if (move === glare && !(action === 'cord' || action === 'speaker')) return
      if (move === clapback) {
        if (!yell || duel.age < parry.grace) return
        if (!duel.open) {
          duel.end()
          return { missed: move }
        }
        s.parries++
        s.cred++
      }
      duel.end()
      const { reward, damage } = tactics[move]
      const burst =
        reward *
        resting(s).click *
        (s.tree[19] ? 1.3 : 1) *
        (s.relics[2] ? 1.4 : 1) *
        (move === clapback && s.relics[3] ? 2 : 1)
      earn(s, burst, 'counter')
      const jackpot = s.crash ? 0 : hitDev(s, damage)
      s.counters |= 1 << move
      return { move, burst, jackpot }
    },
  }
  return duel
}
export type Duel = ReturnType<typeof counterplay>
