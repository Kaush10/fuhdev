import { stops } from './route'
import { routes } from './data/economy'
import { advance, fresh, recordGear, saveKey, type Ride } from './game'

export function load(raw: string | null, now: number) {
  const blank = fresh()
  const empty = { state: blank, offline: 0, seconds: 0, valid: false }
  if (!raw) return empty
  let s: Ride
  try {
    s = JSON.parse(raw)
  } catch {
    return empty
  }
  if (
    s &&
    (s.version === undefined || s.version === 1) &&
    Array.isArray(s.bought) &&
    s.bought.length === 35
  ) {
    // v1 used the same storage key. Keep the purchase indices and any running dB boost.
    s = {
      ...s,
      echoes: 0,
      bestEcho: 0,
      sneaks: 0,
      perks: blank.perks,
      levels: blank.levels,
      storm: 0,
      version: 3,
      mostGenerators: 0,
      bought: s.bought.concat(blank.bought.slice(35)),
    }
  } else if (s?.version === 2) {
    s.version = 3
    s.mostGenerators = 0
  }
  if (s?.version === 3) {
    Object.assign(s, { version: 4, lapTime: blank.lapTime, encore: 0, pull: 0, bass: 0, glance: 0 })
  }
  if (s?.version === 4) {
    Object.assign(s, { version: 5, counters: 0, bestGroove: 0, allProps: false, purist: false })
  }
  // v5 and v6 rides both exported schema 5.
  if (s?.version === 5) Object.assign(s, { version: 6, stamps: 0 })
  if (
    !s ||
    s.version !== blank.version ||
    !Number.isSafeInteger(s.stamps) ||
    s.stamps >= 1 << stops.length ||
    !Number.isSafeInteger(s.counters) ||
    s.counters > 7 ||
    !Number.isSafeInteger(s.bestGroove) ||
    s.lapTime >= stops.length * 12 ||
    s.encore > 10 ||
    s.pull > 3 ||
    s.bass > 8 ||
    s.glance > 45 ||
    Object.keys(s).length !== Object.keys(blank).length ||
    !Object.entries(blank).every(([k, value]) => {
      const field = s[k as keyof Ride]
      if (Array.isArray(value)) {
        return (
          Array.isArray(field) &&
          field.length === value.length &&
          field.every((n) =>
            k === 'perks'
              ? n === 0 || n === 1 || n === 2
              : k === 'levels'
                ? typeof n === 'number' && n >= 0 && n <= 100
                : k === 'owned'
                  ? typeof n === 'number' && Number.isSafeInteger(n) && n >= 0
                  : typeof n === 'boolean',
          )
        )
      }
      return typeof value === 'boolean'
        ? typeof field === 'boolean'
        : typeof field === 'number' && Number.isFinite(field) && field >= 0
    }) ||
    !routes[s.route] ||
    s.damage >= 100 ||
    ![320, 480, 720].includes(s.resolution)
  )
    return empty
  recordGear(s)
  const seconds = Math.min(8 * 3600, Math.max(0, (now - s.saved) / 1000))
  const before = s.aura
  advance(s, seconds)
  return { state: s, offline: s.aura - before, seconds, valid: true }
}
export function restore() {
  try {
    return load(localStorage.getItem(saveKey), Date.now())
  } catch {
    return load(null, Date.now())
  }
}
export function save(s: Ride) {
  s.saved = Date.now()
  try {
    localStorage.setItem(saveKey, JSON.stringify(s))
  } catch {
    return false
  }
  return true
}
