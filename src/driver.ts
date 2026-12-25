import { hallPass } from './data/crew'
import { earn, rates, resting, role, volume, wearing, type Ride } from './game'

export const events = ['Golden Pull-Cord', 'Green St Hype Stop', 'Act casual!']
export const hushSeconds = (s: Ride) => (s.tree[16] ? 2 : 2.5)
export const strikes = 3

export function bonus(s: Ride, which: number) {
  s.gold++
  if (which === 0) {
    s.frenzy = 20 + 5 * s.pass[5]
    return 0
  }
  const { passive, click } = resting(s)
  if (which === 1) {
    const cash = 20 * passive + 15 * click
    s.storm = 12
    earn(s, cash, 'counter')
    return cash
  }
  // A long idle bank cannot keep paying compound interest at every glance.
  const share = Math.min(s.aura * 0.1, 120 * passive + 60 * click)
  const cash = Math.max(25 * click, share) * role(s, 3) * (s.tree[20] ? 1.6 : 1) * (s.relics[0] ? 1.5 : 1)
  s.sneaks++
  s.cred += 3
  s.warnings = 0
  earn(s, cash, 'counter')
  return cash
}

// The third warning kicks the noise off the bus. Passive Aura waits; the bank never moves.
export function warn(s: Ride) {
  s.warnings++
  if (s.warnings < strikes) return s.warnings
  s.warnings = 0
  s.kicks++
  s.silent = s.tree[22] ? 7 : 12
  return strikes
}

type Verdict = 'hushed' | 'ignored' | undefined
export function goldenEvents(s: Ride) {
  let next = s.gold % events.length
  const bus = {
    active: -1,
    time: 18,
    quiet: 0,
    heat: 0,
    pose: 0,
    checkMirror() {
      if (s.glance || bus.active !== -1) return
      s.glance = 45
      bus.active = 2
      bus.time = 6
      bus.heat = 0
      return 'quiet' as const
    },
    end() {
      bus.active = -1
      bus.time = 29 + Math.random() * 12
      bus.quiet = 0
    },
    step(seconds: number, holding: boolean, db = volume(s)): Verdict {
      bus.pose = Math.max(0, bus.pose - seconds)
      bus.time -= seconds
      if (bus.time <= 0) {
        if (bus.active >= 0) {
          const ignored = bus.active === 2
          bus.end()
          return ignored ? 'ignored' : undefined
        }
        bus.active = next
        next = (next + 1) % events.length
        bus.time = 12
      } else if (bus.active === 2) {
        bus.quiet = holding ? 0 : bus.quiet + seconds
        if (bus.quiet >= hushSeconds(s)) return 'hushed'
      } else if (bus.active === -1 && !s.glance) {
        // Even a fully upgraded bus gets a glance, a glare and two mic taps before the check.
        const limit = db >= 75 ? 4 : db >= 60 ? 2 : db >= 40 ? 1 : 0
        const calm = (s.tree[18] ? 1.2 : 1) * (wearing(s, hallPass) ? 1.3 : 1)
        bus.heat = Math.min(limit, bus.heat + seconds / (1.65 * calm))
        if (bus.heat >= 4) bus.checkMirror()
      }
    },
  }
  return bus
}
export type Golden = ReturnType<typeof goldenEvents>

export type Toy = 'cord' | 'speaker' | 'mirror'
export function playToy(s: Ride, toy: Toy, event: Golden) {
  if (toy === 'cord') {
    if (s.pull && event.active !== 0) return
    s.pull = 3
    if (event.active === 0) return 'gold'
    const cash = 5 * rates(s).click
    earn(s, cash, 'click')
    return cash
  }
  if (toy === 'speaker') {
    if (!s.owned[4] || s.bass) return
    s.bass = 8
    return 'bass'
  }
  return event.checkMirror()
}
