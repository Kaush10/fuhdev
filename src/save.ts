import { all } from './counterplay'
import { maxLevel } from './data/crew'
import { settle } from './data/achievements'
import { pass, routes, tuning } from './data/economy'
import { badges } from './data/badges'
import { advance, cloutFor, crown, fresh, recordGear, type Ride } from './game'
import { playtesting, unlocked } from './playtest'
import { stops } from './route'

export const saveKey = 'fuhdev.ride.v1'
export const slots = 3
export const slotKey = 'fuhdev.slot'
export const keyFor = (slot: number) => (slot ? saveKey + '.' + (slot + 1) : saveKey)

// The storage layout v7 wrote. v1 to v6 rides are brought up to it before the move to 2.0.
const legacy = {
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
  perks: [0, 0, 0, 0],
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
  owned: Array<number>(10).fill(0),
  bought: Array<boolean>(39).fill(false),
  damage: 0,
  frenzy: 0,
  surge: 0,
  storm: 0,
  crash: 0,
  saved: 0,
  voice: true,
  sfx: true,
  beat: true,
  mute: false,
  resolution: 480,
}
type Legacy = typeof legacy
type Fields = Record<string, unknown>

// Highest legal value per field. Everything else only has to be a finite number from zero up.
const whole = new Set(['stamps', 'counters', 'route', 'owned', 'tuned', 'pass', 'crew', 'stars', 'cred', 'clout', 'honors', 'mastery', 'bestGroove', 'perks', 'roles', 'loadout', 'jukebox', 'warnings', 'cups', 'badge', 'bestDamage', 'bestRank'])
const shared = { encore: 10, pull: 3, bass: 8, glance: 45, damage: 100, levels: 100 }
const legacyCaps: Record<string, number> = { ...shared, stamps: 255, counters: 7, route: 4, perks: 2, lapTime: 96 }
const caps: Record<string, number> = {
  ...shared,
  stamps: 65535,
  counters: all,
  route: routes.length - 1,
  tuned: tuning.length,
  crew: maxLevel,
  pass: Math.max(...pass.map((p) => p.max)),
  stars: 3,
  cups: 3,
  badge: badges.length - 1,
  bestRank: 5,
  roles: 3,
  loadout: 5,
  jukebox: 3,
  warnings: 2,
  silent: 12,
  shake: 100,
  lapTime: stops.length * 12,
}

function shaped<T extends object>(value: unknown, template: T, limits: Record<string, number>): value is T {
  if (!value || typeof value !== 'object') return false
  const fields = value as Fields
  const fits = (key: string, sample: unknown, field: unknown) => {
    if (typeof sample !== 'number') return typeof field === typeof sample
    if (typeof field !== 'number' || !Number.isFinite(field)) return false
    if (whole.has(key) && !Number.isSafeInteger(field)) return false
    return field >= (key === 'loadout' || key === 'jukebox' ? -1 : 0) && field <= (limits[key] ?? Infinity)
  }
  return (
    Object.keys(fields).length === Object.keys(template).length &&
    Object.entries(template).every(([key, sample]) => {
      const field = fields[key]
      if (!Array.isArray(sample)) return fits(key, sample, field)
      return Array.isArray(field) && field.length === sample.length && field.every((n) => fits(key, sample[0], n))
    })
  )
}
const permutation = (list: number[]) => new Set(list).size === list.length

function toLegacy(s: Fields) {
  // v1 carried no version. Keep the purchase indices and any running dB boost.
  if ((s.version === undefined || s.version === 1) && Array.isArray(s.bought) && s.bought.length === 35) {
    const { echoes, bestEcho, sneaks, perks, levels, storm, mostGenerators } = legacy
    s = { ...s, echoes, bestEcho, sneaks, perks, levels, storm, mostGenerators, version: 3 }
    s.bought = [...(s.bought as boolean[]), false, false, false, false]
  }
  if (s.version === 2) s = { ...s, version: 3, mostGenerators: 0 }
  if (s.version === 3) s = { ...s, version: 4, lapTime: 3, encore: 0, pull: 0, bass: 0, glance: 0 }
  if (s.version === 4) s = { ...s, version: 5, counters: 0, bestGroove: 0, allProps: false, purist: false }
  // v5 and v6 rides both exported schema 5.
  if (s.version === 5) s = { ...s, version: 6, stamps: 0 }
  return s
}

// v7's eight stamp choices, as levels on the 2.0 pass.
const stamped = [[0], [1], [2], [3], [4], [5], [0, 0], [1, 1]]
function modernize(old: Legacy): Ride {
  const { version, perks, levels, bought, owned, voice, sfx, beat, ...same } = old
  const s: Ride = { ...fresh(), ...same }
  owned.forEach((n, i) => (s.owned[i] = n))
  owned.forEach((_, i) => (s.tuned[i] = [5, 15, 25].filter((from) => bought[from + i]).length))
  ;[0, 1, 2, 3, 4, 35, 36, 37, 38].forEach((from, i) => (s.boosts[i] = bought[from]))
  perks.forEach((choice, line) => {
    if (choice) for (const i of stamped[line * 2 + choice - 1]) s.pass[i]++
  })
  // Every transfer already made counts as that line's boss beaten and its Clout earned.
  for (let i = 0; i < s.route; i++) {
    s.stars[i] = 1
    s.clout += cloutFor(routes[i].fare)
  }
  s.cred = Math.min(60, s.crashes) + 3 * Math.min(20, s.sneaks)
  s.levels = [levels[0], levels[0], levels[1], levels[2], 60]
  s.on = [voice, voice, sfx, beat, sfx]
  return s
}

// 2.0 and 2.1 wrote schema 7. Every relic already won counts as a bronze cup.
function bronze(old: Fields): Fields {
  const { relics } = old
  return { ...old, version: 8, cups: Array.isArray(relics) && relics.slice(0, crown).map(Number), bestDamage: 0, bestRank: 0, clean: 0, bossWins: 0, badge: 0 }
}

export function parse(raw: string | null): Ride | undefined {
  let data: unknown
  try {
    data = JSON.parse(raw ?? '')
  } catch {
    return
  }
  if (!data || typeof data !== 'object') return
  if ((data as Fields).version === 7) data = bronze(data as Fields)
  if ((data as Fields).version !== fresh().version) {
    const old = toLegacy(data as Fields)
    if (old.version !== legacy.version || !shaped(old, legacy, legacyCaps)) return
    data = modernize(old)
  }
  if (!shaped(data, fresh(), caps)) return
  const s = data
  const props = s.loadout.filter((p) => p >= 0)
  if (!permutation(s.roles) || !permutation(props) || !props.every((p) => s.props[p])) return
  if (s.pass.some((n, i) => n > pass[i].max) || ![320, 480, 720].includes(s.resolution)) return
  if (s.damage >= 100 || s.lapTime >= caps.lapTime) return
  return s
}

export function load(raw: string | null, now: number) {
  const state = parse(raw)
  if (!state) return { state: fresh(), offline: 0, seconds: 0, valid: false }
  recordGear(state)
  settle(state)
  const seconds = Math.min(8 * 3600, Math.max(0, (now - state.saved) / 1000))
  const before = state.aura
  advance(state, seconds)
  return { state, offline: state.aura - before, seconds, valid: true }
}

/* Browser storage. Private windows can refuse every call. */
export function readSlot(slot: number) {
  try {
    return localStorage.getItem(keyFor(slot))
  } catch {
    return null
  }
}
export function activeSlot() {
  try {
    const slot = Number(localStorage.getItem(slotKey))
    return slot > 0 && slot < slots ? Math.floor(slot) : 0
  } catch {
    return 0
  }
}
// Every write goes through here. A playtest ride lives in memory, so none of the real slots can change under it.
function write(key: string, value: string) {
  if (playtesting()) return true
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}
let tell = () => {}
export const onSave = (then: () => void) => (tell = then)
export const useSlot = (slot: number) => write(slotKey, String(slot))
export function restore() {
  const own = load(readSlot(activeSlot()), Date.now())
  return playtesting() ? { state: unlocked(own.state), offline: 0, seconds: 0, valid: true } : own
}
// This device alone. The bus does this every few seconds, too often for the cloud.
export function keep(s: Ride, slot = activeSlot()) {
  const saved = Date.now()
  if (!write(keyFor(slot), JSON.stringify({ ...s, saved }))) return false
  s.saved = saved
  return true
}
export function save(s: Ride, slot?: number) {
  const kept = keep(s, slot)
  if (kept) tell()
  return kept
}

export function switchSlot(current: Ride, next: Ride, slot: number) {
  // Commit the slot pointer last. Failed writes must never redirect the next autosave.
  return save(current) && save(next, slot) && useSlot(slot)
}
