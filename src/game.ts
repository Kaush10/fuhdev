import { bullhorn, cone, drink, kids, levelCost, maxLevel, props, roles, sub } from './data/crew'
import { boosts, gear, pass, routes, tuning } from './data/economy'
import { hasLap } from './data/mastery'
import { tree } from './data/tree'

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
  'Quad Echo',
  'Heard in Urbana',
  'Altgeld Cracked',
  'Seismic Illini',
  'I-74 Shutdown',
  'Statewide Advisory',
  'Orbital Violation',
]
export const thresholds = [60, 75, 95, 115, 135, 155, 180, 205, 235, 265, 300]
const relicCount = 7
export const crown = 6

export function fresh() {
  return {
    version: 8,
    // This ride. A transfer clears it.
    aura: 0,
    earned: 0,
    owned: gear.map(() => 0),
    tuned: gear.map(() => 0),
    boosts: boosts.map(() => false),
    damage: 0,
    // Live timers, in seconds.
    frenzy: 0,
    surge: 0,
    storm: 0,
    crash: 0,
    encore: 0,
    pull: 0,
    bass: 0,
    glance: 0,
    silent: 0,
    lapTime: 3,
    warnings: 0,
    // The campaign.
    route: 0,
    beaten: false,
    mastery: 0,
    stars: routes.map(() => 0),
    relics: Array.from({ length: relicCount }, () => false),
    // Best finish on each challenge: bronze, silver, gold.
    cups: Array.from({ length: crown }, () => 0),
    // Persistent progress.
    cred: 0,
    clout: 0,
    pass: pass.map(() => 0),
    tree: tree.map(() => false),
    crew: kids.map(() => 0),
    roles: kids.map((_, i) => i),
    loadout: kids.map((_, i): number => (i ? -1 : cone)),
    props: props.map((_, i) => i === cone),
    honors: 0,
    // Lifetime records.
    total: 0,
    income: [0, 0, 0, 0],
    stamps: 0,
    counters: 0,
    parries: 0,
    yells: 0,
    megas: 0,
    crashes: 0,
    gold: 0,
    sneaks: 0,
    kicks: 0,
    echoes: 0,
    bestEcho: 0,
    bestGroove: 0,
    peak: 32,
    mostGenerators: 0,
    allProps: false,
    purist: false,
    fights: 0,
    wins: 0,
    bestCombo: 0,
    bestDamage: 0,
    bestRank: 0,
    clean: 0,
    guards: 0,
    supers: 0,
    endless: 0,
    hardWins: 0,
    bossWins: 0,
    // The badge worn in the arena.
    badge: 0,
    // Preferences.
    intro: false,
    levels: [80, 80, 80, 65, 60],
    on: [true, true, true, true, true],
    mute: false,
    resolution: 480,
    dither: true,
    shake: 100,
    calm: false,
    jukebox: -1,
    saved: Date.now(),
  }
}
export type Ride = ReturnType<typeof fresh>
// What a rider sets for themselves, and keeps on any other ride.
export const settings = ({ levels, on, mute, resolution, dither, shake, calm }: Ride) => ({ levels, on, mute, resolution, dither, shake, calm })

type Source = 'click' | 'passive' | 'counter' | 'fight'
const ledger: Source[] = ['click', 'passive', 'counter', 'fight']
export function earn(s: Ride, amount: number, source: Source) {
  s.aura += amount
  s.earned += amount
  s.total += amount
  s.income[ledger.indexOf(source)] += amount
}

/* Loudness */
export function tier(db: number) {
  let i = 0
  while (i < thresholds.length && db >= thresholds[i]) i++
  return i
}
// The cabin art was drawn for seven steps. Past the fourth tier the shake climbs more gently.
export const force = (tier: number) => (tier <= 4 ? tier : 4 + ((tier - 4) * 2) / 7)

export const wearing = (s: Ride, prop: number) => s.loadout.includes(prop)
const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0)
const count = (list: readonly boolean[]) => list.filter(Boolean).length
export function volume(s: Ride) {
  const equipment = s.owned.reduce((db, n, i) => db + Math.log2(1 + n) * gear[i].db, 0)
  return Math.floor(
    32 +
      Math.min(18, 3 * Math.log2(1 + s.yells / 4)) +
      equipment +
      4 * s.route +
      sum(s.crew) +
      4 * count(s.relics) +
      (s.relics[5] ? 4 : 0) +
      (s.boosts[1] ? 6 : 0) +
      (s.tree[1] ? 6 : 0) +
      (s.tree[3] ? 8 : 0) +
      (s.tree[6] ? 12 : 0) +
      (wearing(s, bullhorn) ? 8 : 0) +
      (s.surge > 0 ? 25 : 0),
  )
}
export const sumStars = (s: Ride) => sum(s.stars)
export const mood = (s: Ride) => (s.crash ? 5 : Math.floor(s.damage / 20))

/* Multipliers */
export function stampCount(s: Ride) {
  let n = 0
  for (let bits = s.stamps; bits; bits &= bits - 1) n++
  return n
}
export const hypePercent = (s: Ride) => 2 * s.honors
const hype = (s: Ride) => (1 + hypePercent(s) / 100) * (1 + stampCount(s) / 100)
// Every line out pays double, and a finished campaign doubles everything after it.
export const lineBonus = (s: Ride, route = s.route) => 2 ** (route + s.mastery) * (s.relics[crown] ? 2 : 1)
const passLevel = (s: Ride, i: number) => pass[i].step ** s.pass[i]

// A kid in the role that suits them is worth half as much again.
export function rolePercent(s: Ride, role: number) {
  const kid = s.roles.indexOf(role)
  return s.crew[kid] * roles[role].step * (kids[kid].suits === role ? 1.5 : 1)
}
export const role = (s: Ride, i: number) => 1 + rolePercent(s, i) / 100

function clickBoost(s: Ride) {
  return (
    (s.boosts[0] ? 2 : 1) *
    (s.boosts[1] ? 2 : 1) *
    passLevel(s, 0) *
    (s.tree[0] ? 1.25 : 1) *
    (s.tree[7] ? 1.75 : 1) *
    (s.relics[5] ? 1.2 : 1) *
    role(s, 0)
  )
}
function busBoost(s: Ride) {
  return (
    (s.boosts[8] ? 2 : 1) *
    passLevel(s, 1) *
    passLevel(s, 3) *
    (s.tree[14] ? 1.3 : 1) *
    (s.tree[17] ? 1.2 : 1) *
    (s.tree[23] ? 1.5 : 1) *
    (s.relics[4] ? 1.25 : 1) *
    (wearing(s, sub) ? 1.15 : 1)
  )
}
export const gearOutput = (s: Ride, i: number) =>
  (gear[i].rate || 2) * 2 ** s.tuned[i] * lineBonus(s) * hype(s) * (i ? busBoost(s) : clickBoost(s))

const production = (s: Ride) =>
  s.owned.reduce((total, n, i) => total + gear[i].rate * n * 2 ** s.tuned[i], 0) *
  lineBonus(s) *
  busBoost(s) *
  hype(s)

// The passive share of a yell steps up 5, 12, 22 percent. No stack of multipliers can turn one tap
// into more than ten of those shares.
export const link = (s: Ride) => (s.boosts[7] ? 0.22 : s.boosts[4] ? 0.12 : s.boosts[2] ? 0.05 : 0)
type Live = { wild: number; boost: number }
const live = (s: Ride): Live => ({ wild: s.frenzy ? 7 : 1, boost: (s.storm ? 5 : 1) * (s.bass > 4 ? 2 : 1) })
const calm: Live = { wild: 1, boost: 1 }
function tap(s: Ride, factor: number, { wild, boost } = live(s)) {
  const power = factor * boost
  const hands = (1 + 2 * s.owned[0] * 2 ** s.tuned[0]) * lineBonus(s) * clickBoost(s) * hype(s)
  return Math.max(1, wild * (hands * power + production(s) * link(s) * Math.min(10, power)))
}
export const rates = (s: Ride) => ({ passive: s.silent ? 0 : production(s) * live(s).wild, click: tap(s, 1) })
// Payouts are quoted off the resting bus, so a jackpot never multiplies a frenzy.
export const resting = (s: Ride) => ({ passive: production(s), click: tap(s, 1, calm) })

export function advance(s: Ride, seconds: number) {
  // A Silent Ride only pauses the bus. Nothing already banked is touched.
  const hushed = Math.min(seconds, s.silent)
  const wild = Math.max(0, Math.min(seconds, s.frenzy) - hushed)
  earn(s, production(s) * (seconds - hushed + 6 * wild), 'passive')
  for (const timer of ['encore', 'pull', 'bass', 'glance', 'frenzy', 'surge', 'storm', 'crash', 'silent'] as const)
    s[timer] = Math.max(0, s[timer] - seconds)
}

/* Shopping */
export type Bulk = 1 | 10 | 25 | 'max'
export const cost = (s: Ride, i: number, offset = 0) =>
  Math.ceil(gear[i].cost * gear[i].growth ** (s.owned[i] + offset))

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
export function recordGear(s: Ride) {
  s.allProps ||= s.owned.every(Boolean)
  s.mostGenerators = Math.max(s.mostGenerators, sum(s.owned) - s.owned[0])
  s.peak = Math.max(s.peak, volume(s))
}
export function buyGear(s: Ride, i: number, bulk: Bulk = 1) {
  const { price, count } = quote(s, i, bulk)
  if (!count || s.aura < price) return false
  s.aura -= price
  s.owned[i] += count
  recordGear(s)
  return true
}
export const tuneCost = (s: Ride, i: number) => gear[i].cost * tuning[s.tuned[i]].price
export const canTune = (s: Ride, i: number) =>
  s.tuned[i] < tuning.length && s.owned[i] >= tuning[s.tuned[i]].need
export function tune(s: Ride, i: number) {
  if (!canTune(s, i) || s.aura < tuneCost(s, i)) return false
  s.aura -= tuneCost(s, i)
  s.tuned[i]++
  return true
}
export const canBoost = (s: Ride, i: number) => !s.boosts[i] && s.earned >= boosts[i].cost / 2
export function buyBoost(s: Ride, i: number) {
  if (!canBoost(s, i) || s.aura < boosts[i].cost) return false
  s.aura -= boosts[i].cost
  s.boosts[i] = true
  recordGear(s)
  return true
}

/* Street Cred */
export const canLight = (s: Ride, i: number) => !s.tree[i] && tree[i].from.every((n) => s.tree[n])
export function light(s: Ride, i: number) {
  if (!canLight(s, i) || s.cred < tree[i].cost) return false
  s.cred -= tree[i].cost
  s.tree[i] = true
  recordGear(s)
  return true
}
export function train(s: Ride, kid: number) {
  if (s.crew[kid] >= maxLevel || s.cred < levelCost(s.crew[kid])) return false
  s.cred -= levelCost(s.crew[kid])
  s.crew[kid]++
  recordGear(s)
  return true
}
export function unlockProp(s: Ride, prop: number) {
  if (s.props[prop] || s.cred < props[prop].cost) return false
  s.cred -= props[prop].cost
  s.props[prop] = true
  return true
}
// Taking a role or a prop off another kid hands them yours, so nothing is ever doubled up.
export function assign(s: Ride, kid: number, role: number) {
  const holder = s.roles.indexOf(role)
  s.roles[holder] = s.roles[kid]
  s.roles[kid] = role
}
export function equip(s: Ride, kid: number, prop: number) {
  if (!s.props[prop]) return false
  const holder = s.loadout.indexOf(prop)
  if (holder === kid) s.loadout[kid] = -1
  else {
    if (holder >= 0) s.loadout[holder] = s.loadout[kid]
    s.loadout[kid] = prop
  }
  recordGear(s)
  return true
}

/* Transit Clout */
export const cloutFor = (earned: number) => Math.floor(Math.cbrt(earned / 2e4))
export const passCost = (s: Ride, i: number) => pass[i].cost * 4 ** s.pass[i]
export function punch(s: Ride, i: number) {
  if (s.pass[i] >= pass[i].max || s.clout < passCost(s, i)) return false
  s.clout -= passCost(s, i)
  s.pass[i]++
  return true
}
export const fareMet = (s: Ride) => s.earned >= routes[s.route].fare
export const lastLine = routes.length - 1
// Both halves of the gate: the fare on this ride and the boss on this line.
export const ready = (s: Ride) => s.route < lastLine && fareMet(s) && s.beaten
export const finaleOpen = (s: Ride) => s.route === lastLine && fareMet(s) && s.beaten

function newRide(s: Ride) {
  s.clout += cloutFor(s.earned)
  s.beaten = false
  s.pull = s.bass = s.glance = s.silent = s.warnings = 0
  s.tuned.fill(0)
  s.boosts.fill(false).fill(hasLap(s, 1), 0, 2)
  s.owned.fill(0).fill(3 * s.pass[7] + (hasLap(s, 3) ? 4 : 0), 0, 4)
  s.earned = s.aura = s.damage = s.surge = s.storm = s.frenzy = s.crash = 0
}
export function transfer(s: Ride) {
  if (!ready(s)) return false
  newRide(s)
  s.route++
  return true
}
export function newGamePlus(s: Ride) {
  if (!finaleOpen(s) || !s.relics[crown]) return false
  s.mastery++
  newRide(s)
  s.route = 0
  return true
}

/* Yelling */
export const lungs = (s: Ride) => (s.boosts[3] ? 0.54 : 0.72) * (s.tree[2] ? 0.85 : 1)
export const lungTime = (s: Ride) => (wearing(s, drink) ? 0.936 : 1.17)
export function hitDev(s: Ride, damage: number) {
  s.damage += damage
  if (s.damage < 100) return 0
  s.damage = 0
  s.crash = 2.4
  s.crashes++
  const { click, passive } = resting(s)
  const jackpot = (6 * click + 5 * passive) * passLevel(s, 6) * (s.tree[21] ? 1.3 : 1)
  earn(s, jackpot, 'counter')
  return jackpot
}

export function yell(s: Ride, charge: number, roll = Math.random(), echo = 1, groove = 0) {
  const mega = charge >= lungs(s) && charge <= 0.94
  const crit = roll < Math.min(0.25, s.owned[3] * 0.01)
  const crits = s.tree[5] ? 3 : 2
  const power = mega
    ? Math.min(8, 3 + (s.boosts[3] ? 2 : 0) + Math.floor((charge - lungs(s)) * 14) + Number(crit))
    : crit
      ? crits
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
  const shown = s.encore && echo > 1 ? 2 * echo : echo
  const chain =
    echo > 1 ? shown * (s.boosts[6] ? 1.5 : 1) * passLevel(s, 4) * (s.tree[11] ? 1.2 : 1) * role(s, 1) : 1
  const breath = mega ? passLevel(s, 2) * (s.tree[4] ? 1.4 : 1) * (wearing(s, cone) ? 1.2 : 1) : 1
  const beat = groove ? 1 + (s.tree[8] ? 0.6 : 0.5) * role(s, 2) * (s.relics[1] ? 1.25 : 1) : 1
  const gain = tap(s, power * chain * breath * beat)
  earn(s, gain, 'click')
  const wear = ((1.2 + (db - 32) / 30) * (mega ? 4 : 1)) / (1 + s.route / 4)
  const jackpot = s.crash ? 0 : hitDev(s, wear)
  return { db, gain, mega, power, jackpot, echo: shown, groove }
}
export type Yell = ReturnType<typeof yell>
