import { hypePercent } from './data/achievements'
import { branches, gear, routes, shelf } from './data/economy'

export const saveKey = 'fuhdev.ride.v1'
export const moods = [
  'Unbothered',
  'Side-Eye',
  'Fake Scrolling Phone',
  'Covering Ears',
  'Sinking Into Seat',
  'FULL CRASH OUT',
]
export const tiers = [
  'Front-Seat Murmur',
  'Caught His Attention',
  'Aisle Rattler',
  'Window Wrecker',
  'Suspension Damage',
  'Orbital Violation',
  'Heard in Urbana',
]
export const hushSeconds = 2.5
export const events = ['Golden Pull-Cord', 'Green St Hype Stop', 'Act casual!']
export function fresh() {
  return {
    version: 6,
    stamps: 0,
    counters: 0,
    bestGroove: 0,
    allProps: false,
    purist: false,
    lapTime: 3,
    encore: 0,
    pull: 0,
    bass: 0,
    glance: 0,
    mostGenerators: 0,
    echoes: 0,
    bestEcho: 0,
    sneaks: 0,
    perks: branches.map(() => 0),
    levels: [80, 80, 65],
    aura: 0,
    earned: 0,
    total: 0,
    route: 0,
    yells: 0,
    megas: 0,
    crashes: 0,
    gold: 0,
    peak: 32,
    owned: gear.map(() => 0),
    bought: shelf.map(() => false),
    damage: 0,
    frenzy: 0,
    surge: 0,
    storm: 0,
    crash: 0,
    saved: Date.now(),
    voice: true,
    sfx: true,
    beat: true,
    mute: false,
    resolution: 480,
  }
}
export type Ride = ReturnType<typeof fresh>
export const clout = (s: Ride) => 4 ** s.route
export type Bulk = 1 | 10 | 'max'
export const cost = (s: Ride, i: number, offset = 0) =>
  Math.ceil(gear[i].cost * 1.16 ** (s.owned[i] + offset))

// Round each term just as a single purchase would, including the last affordable copy.
export function quote(s: Ride, i: number, bulk: Bulk) {
  let price = 0,
    count = 0
  while (bulk === 'max' || count < bulk) {
    const next = price + cost(s, i, count)
    if (bulk === 'max' && next > s.aura) break
    price = next
    count++
  }
  return { price, count }
}

export const thresholds = [60, 75, 95, 120, 150, 180]
export function tier(db: number) {
  let i = 0
  while (i < thresholds.length && db >= thresholds[i]) i++
  return i
}
export const mood = (s: Ride) => (s.crash ? 5 : Math.floor(s.damage / 20))
export const ready = (s: Ride) => s.route < routes.length - 1 && s.earned >= routes[s.route + 1].cost

export function volume(s: Ride) {
  const equipment = s.owned.reduce((sum, n, i) => sum + Math.log2(1 + n) * gear[i].db, 0)
  return Math.floor(
    32 +
      Math.min(18, 3 * Math.log2(1 + s.yells / 4)) +
      equipment +
      (s.bought[1] ? 6 : 0) +
      (s.surge > 0 ? 25 : 0),
  )
}

export function recordGear(s: Ride) {
  const generators = s.owned.reduce((sum, count, i) => (i ? sum + count : sum), 0)
  s.allProps ||= s.owned.every(Boolean)
  s.mostGenerators = Math.max(s.mostGenerators, generators)
  s.peak = Math.max(s.peak, volume(s))
}
export function stampCount(s: Ride) {
  let count = 0
  for (let bits = s.stamps; bits; bits &= bits - 1) count++
  return count
}
const hype = (s: Ride) => (1 + hypePercent(s) / 100) * (1 + stampCount(s) / 100)

function multiplier(s: Ride, i: number) {
  return (s.bought[i + 5] ? 2 : 1) * (s.bought[i + 15] ? 2 : 1) * (s.bought[i + 25] ? 2 : 1)
}
function clickBoost(s: Ride) {
  const [teal, , , express] = s.perks
  return (teal === 1 ? 2 : 1) * (express === 1 ? 3 : 1) * (s.bought[0] ? 2 : 1) * (s.bought[1] ? 2 : 1)
}
function busBoost(s: Ride) {
  const [teal, gold, , express] = s.perks
  return (teal === 2 ? 2 : 1) * (gold === 2 ? 2 : 1) * (express === 2 ? 3 : 1) * (s.bought[38] ? 2 : 1)
}
export function gearOutput(s: Ride, i: number) {
  return (gear[i].rate || 2) * multiplier(s, i) * clout(s) * hype(s) * (i ? busBoost(s) : clickBoost(s))
}
function production(s: Ride) {
  return s.owned.reduce((sum, n, i) => sum + gear[i].rate * n * multiplier(s, i), 0) * clout(s) * busBoost(s)
}
export function rates(s: Ride) {
  const boost = s.frenzy ? 7 : 1
  const passive = production(s) * boost
  const hands = (1 + 2 * s.owned[0] * multiplier(s, 0)) * clout(s)
  const link = (s.bought[2] ? 0.12 : 0) + (s.bought[4] ? 0.38 : 0) + (s.bought[37] ? 0.5 : 0)
  const click = Math.floor((hands * boost + passive * link) * clickBoost(s) * (s.storm ? 5 : 1))
  const bonus = hype(s)
  return { passive: passive * bonus, click: click * bonus * (s.bass > 4 ? 2 : 1) }
}

export function earn(s: Ride, amount: number) {
  s.aura += amount
  s.earned += amount
  s.total += amount
}

export function advance(s: Ride, seconds: number) {
  earn(s, production(s) * hype(s) * (seconds + 6 * Math.min(seconds, s.frenzy)))
  s.encore = Math.max(0, s.encore - seconds)
  s.pull = Math.max(0, s.pull - seconds)
  s.bass = Math.max(0, s.bass - seconds)
  s.glance = Math.max(0, s.glance - seconds)
  s.frenzy = Math.max(0, s.frenzy - seconds)
  s.surge = Math.max(0, s.surge - seconds)
  s.storm = Math.max(0, s.storm - seconds)
  s.crash = Math.max(0, s.crash - seconds)
}

export function unlocked(s: Ride, i: number) {
  const u = shelf[i]
  return 'index' in u ? s.owned[u.index] >= u.need : s.earned >= u.cost / 2
}
export function buy(s: Ride, i: number, upgrade = false, bulk: Bulk = 1) {
  const { price, count } = upgrade ? { price: shelf[i].cost, count: 1 } : quote(s, i, bulk)
  if (!count || s.aura < price || (upgrade && (!unlocked(s, i) || s.bought[i]))) return false
  s.aura -= price
  if (upgrade) s.bought[i] = true
  else s.owned[i] += count
  recordGear(s)
  return true
}
export function transfer(s: Ride) {
  if (!ready(s)) return false
  s.route++
  s.pull = s.bass = s.glance = 0
  s.owned.fill(0)
  s.bought.fill(false)
  s.earned = s.aura = s.damage = s.surge = s.storm = s.frenzy = s.crash = 0
  return true
}
export function stamp(s: Ride, line: number, choice: number) {
  if (line >= s.route || s.perks[line]) return false
  s.perks[line] = choice
  return true
}

export function bonus(s: Ride, which: number) {
  if (which === 0) {
    s.gold++
    s.frenzy = s.perks[2] === 2 ? 40 : 20
    return 0
  }
  const { passive, click } = rates(s)
  const cash = which === 1 ? 45 * passive + 30 * click : Math.max(30 * click, Math.ceil(s.aura * 0.15))
  s.gold++
  if (which === 1) s.storm = 12
  else s.sneaks++
  earn(s, cash)
  return cash
}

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
    step(seconds: number, holding: boolean, db = volume(s)) {
      bus.pose = Math.max(0, bus.pose - seconds)
      bus.time -= seconds
      if (bus.time <= 0) {
        if (bus.active >= 0) bus.end()
        else {
          bus.active = next
          next = (next + 1) % events.length
          bus.time = 12
        }
      } else if (bus.active === 2) {
        bus.quiet = holding ? 0 : bus.quiet + seconds
        return bus.quiet >= hushSeconds
      } else if (bus.active === -1 && !s.glance) {
        // Even a fully upgraded bus gets a glance, a glare and two mic taps before the check.
        const limit = db >= 75 ? 4 : db >= 60 ? 2 : db >= 40 ? 1 : 0
        bus.heat = Math.min(limit, bus.heat + seconds / 1.65)
        if (bus.heat >= 4) bus.checkMirror()
      }
      return false
    },
  }
  return bus
}

export type Toy = 'cord' | 'speaker' | 'mirror'
export function playToy(s: Ride, toy: Toy, event: ReturnType<typeof goldenEvents>) {
  if (toy === 'cord') {
    if (s.pull && event.active !== 0) return
    s.pull = 3
    if (event.active === 0) return 'gold'
    const cash = 5 * rates(s).click
    earn(s, cash)
    return cash
  }
  if (toy === 'speaker') {
    if (!s.owned[4] || s.bass) return
    s.bass = 8
    return 'bass'
  }
  return event.checkMirror()
}

export const bounceTime = 0.64
export function echoWindow(s: Ride) {
  const chain = [1, 2, 3, 5]
  let index = 0
  let started = -2
  const window = { progress: 0, active: false, ready: false, next: 2 }
  function phase(now: number) {
    const elapsed = now - started
    const progress = elapsed / bounceTime
    const active = elapsed <= bounceTime + (s.bought[35] ? 0.36 : 0.24) + (s.owned[7] ? 0.08 : 0)
    window.progress = progress
    window.active = active
    window.ready = active && progress >= 1
    window.next = chain[Math.min(index + 1, 3)]
    return window
  }
  return {
    phase,
    tap(now: number) {
      phase(now)
      if (window.active && !window.ready) return 1
      index = window.ready ? Math.min(3, index + 1) : 0
      started = now
      return chain[index]
    },
  }
}

export const lungs = (s: Ride) => (s.bought[3] ? 0.54 : 0.72)
export function hitDev(s: Ride, damage: number, click: number, passive: number) {
  s.damage += damage
  if (s.damage < 100) return 0
  s.damage = 0
  s.crash = 2.4
  s.crashes++
  const jackpot = 20 * click + 16 * passive
  earn(s, jackpot)
  return jackpot
}

export function yell(s: Ride, charge: number, roll = Math.random(), echo = 1, groove = 0) {
  const { click, passive } = rates(s)
  const mega = charge >= lungs(s) && charge <= 0.94
  const crit = roll < Math.min(0.3, s.owned[3] * 0.02)
  const power = mega
    ? Math.min(8, 3 + Number(s.bought[3]) * 2 + Math.floor((charge - lungs(s)) * 14) + Number(crit))
    : crit
      ? 2
      : 1
  s.yells++
  s.purist ||= s.resolution === 320
  s.bestGroove = Math.max(s.bestGroove, groove)
  if (mega) s.megas++
  const db = volume(s)
  s.peak = Math.max(s.peak, db)
  if (echo > 1) {
    s.echoes++
    s.bestEcho = Math.max(s.bestEcho, echo)
  }
  const factor = s.encore && echo > 1 ? 2 * echo : echo
  const chainPower = echo > 1 ? factor * (s.bought[36] ? 2 : 1) * (s.perks[2] === 1 ? 2 : 1) : 1
  const gain = click * power * chainPower * (mega && s.perks[1] === 1 ? 2 : 1) * (groove ? 1.5 : 1)
  earn(s, gain)
  const damage = (1.4 + (db - 32) / 9) * (mega ? 4 : 1)
  const jackpot = s.crash ? 0 : hitDev(s, damage, click, passive)
  return { db, gain, mega, power, jackpot, echo: factor, groove }
}
