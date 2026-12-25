import { earn, hitDev, rates, thresholds, type Ride, type Toy } from './game'

export const tactics = [
  { title: 'AirPods in', icon: 'ANC', hint: 'Mega yell or 2× echo', reward: 12, damage: 25 },
  { title: 'Fake call', icon: 'SOS', hint: 'Tap Dev or yell on beat', reward: 15, damage: 40 },
  { title: 'Behind Ginger', icon: '?!', hint: 'Cord, JBL or 3× echo', reward: 18, damage: 30 },
]
export type Action = Toy | 'dev' | { mega: boolean; echo: number; groove: number }

export function counterplay(s: Ride) {
  let next = Math.max(
    0,
    tactics.findIndex((_, i) => !(s.counters & (1 << i))),
  )
  const duel = {
    active: -1,
    time: 4,
    step(dt: number, db: number) {
      if (db < thresholds[0]) {
        duel.active = -1
        duel.time = 4
        return
      }
      duel.time -= dt
      if (duel.time > 0) return
      if (duel.active >= 0) duel.end()
      else {
        duel.active = next
        next = (next + 1) % tactics.length
        duel.time = 8
      }
    },
    end() {
      duel.active = -1
      duel.time = 16
    },
    tryBreak(action: Action) {
      const move = duel.active
      if (move < 0) return
      const yell = typeof action === 'object'
      if (move === 0 && !(yell && (action.mega || action.echo >= 2))) return
      if (move === 1 && !(action === 'dev' || (yell && action.groove))) return
      if (move === 2 && !(action === 'cord' || action === 'speaker' || (yell && action.echo >= 3))) return
      duel.end()
      const { click, passive } = rates(s)
      const { reward, damage } = tactics[move]
      const burst = reward * click
      earn(s, burst)
      const jackpot = hitDev(s, damage, click, passive)
      s.counters |= 1 << move
      return { move, burst, jackpot }
    },
  }
  return duel
}
export type Duel = ReturnType<typeof counterplay>

// Transfer runs at 120 BPM. Clock values are in beats, including the fractional phase.
export const onBeat = (beat: number) => Math.abs(beat - Math.round(beat)) <= 0.18
export function grooveChain() {
  let last = -2,
    streak = 0
  return (beat: number) => {
    if (!onBeat(beat)) return 0
    const index = Math.round(beat)
    if (index !== last) streak = index === last + 1 ? streak + 1 : 1
    last = index
    return streak
  }
}
