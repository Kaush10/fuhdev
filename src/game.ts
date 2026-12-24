import { gear, routes, shelf } from './data/economy'

export const saveKey = 'fuhdev.ride.v1'
export const moods = ['Unbothered', 'Side-Eye', 'Fake Scrolling Phone', 'Friends Dying Laughing', 'CRASH OUT!']
export const tiers = [
  'Front-Seat Murmur',
  'Caught His Attention',
  'Aisle Rattler',
  'Window Wrecker',
  'Suspension Damage',
  'Orbital Violation',
]
export const events = ['Golden Pull-Cord', 'Green St Crowd', 'Mirror Side-Eye']
export const cheers = ['7× AURA • 15s', '+25 dB • 20s', 'ACT CASUAL!']
export function fresh() {
  return {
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
export const cost = (s: Ride, i: number) => Math.ceil(gear[i].cost * 1.16 ** s.owned[i])
export const tier = (db: number) => [55, 75, 95, 115, 150].filter((t) => db >= t).length
export const mood = (s: Ride) => (s.crash ? 4 : Math.floor(s.damage / 25))
export const ready = (s: Ride) => s.route < routes.length - 1 && s.earned >= routes[s.route + 1].cost

export function volume(s: Ride) {
  const equipment = s.owned.reduce((sum, n, i) => sum + Math.log2(1 + n) * gear[i].db, 0)
  return Math.floor(
    32 + Math.min(18, 3 * Math.log2(1 + s.yells / 4)) + equipment + (s.bought[1] ? 6 : 0) + (s.surge > 0 ? 25 : 0),
  )
}

export function multiplier(s: Ride, i: number) {
  return 2 ** [5, 15, 25].filter((offset) => s.bought[i + offset]).length
}
export function rates(s: Ride) {
  const boost = clout(s) * (s.frenzy > 0 ? 7 : 1)
  const passive = s.owned.reduce((sum, n, i) => sum + gear[i].rate * n * multiplier(s, i), 0) * boost
  const hands = 1 + 2 * s.owned[0] * multiplier(s, 0)
  const link = (s.bought[2] ? 0.12 : 0) + (s.bought[4] ? 0.38 : 0)
  return {
    passive,
    click: Math.floor((hands * boost + passive * link) * (s.bought[0] ? 2 : 1) * (s.bought[1] ? 2 : 1)),
  }
}

function earn(s: Ride, amount: number) {
  s.aura += amount
  s.earned += amount
  s.total += amount
}

export function advance(s: Ride, seconds: number) {
  const { passive } = rates(s)
  const extra = seconds > s.frenzy && s.frenzy ? ((seconds - s.frenzy) * 6) / 7 : 0
  earn(s, passive * (seconds - extra))
  s.frenzy = Math.max(0, s.frenzy - seconds)
  s.surge = Math.max(0, s.surge - seconds)
  s.crash = Math.max(0, s.crash - seconds)
}

export function unlocked(s: Ride, i: number) {
  const u = shelf[i]
  return 'index' in u ? s.owned[u.index] >= u.need : s.earned >= u.cost / 2
}
export function buy(s: Ride, i: number, upgrade = false) {
  const price = upgrade ? shelf[i].cost : cost(s, i)
  if (s.aura < price || (upgrade && (!unlocked(s, i) || s.bought[i]))) return false
  s.aura -= price
  if (upgrade) s.bought[i] = true
  else s.owned[i]++
  s.peak = Math.max(s.peak, volume(s))
  return true
}
export function transfer(s: Ride) {
  if (!ready(s)) return false
  s.route++
  s.owned.fill(0)
  s.bought.fill(false)
  s.earned = s.aura = s.damage = s.surge = s.frenzy = s.crash = 0
  return true
}
export function bonus(s: Ride, which: number) {
  s.gold++
  if (which === 0) s.frenzy = 15
  if (which === 1) s.surge = 20
  s.peak = Math.max(s.peak, volume(s))
  if (which !== 2) return 0
  const { passive, click } = rates(s)
  const cash = 45 * passive + 30 * click
  earn(s, cash)
  return cash
}

export const lungs = (s: Ride) => (s.bought[3] ? 0.54 : 0.72)
export function yell(s: Ride, charge: number, roll = Math.random()) {
  const { click, passive } = rates(s)
  const mega = charge >= lungs(s) && charge <= 0.94
  const crit = roll < Math.min(0.3, s.owned[3] * 0.02)
  const power = mega
    ? Math.min(8, 3 + Number(s.bought[3]) * 2 + Math.floor((charge - lungs(s)) * 14) + Number(crit))
    : crit
      ? 2
      : 1
  s.yells++
  if (mega) s.megas++
  const db = volume(s)
  s.peak = Math.max(s.peak, db)
  const gain = click * power
  earn(s, gain)
  let jackpot = 0
  if (!s.crash) {
    s.damage += (1.4 + (db - 32) / 9) * (mega ? 4 : 1)
    if (s.damage >= 100) {
      s.damage = 0
      s.crash = 2.4
      s.crashes++
      jackpot = 20 * click + 16 * passive
      earn(s, jackpot)
    }
  }
  return { db, gain, mega, power, jackpot }
}
