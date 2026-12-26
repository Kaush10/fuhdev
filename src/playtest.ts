import { all } from './counterplay'
import { settle } from './data/achievements'
import { maxLevel } from './data/crew'
import { pass, tuning } from './data/economy'
import { laps } from './data/mastery'
import { fresh, lastLine, recordGear, settings, type Ride } from './game'

// The address is the only switch, so a reload keeps the mode and a clean link always opens the real ride.
export const playtesting = () => new URLSearchParams(globalThis.location?.search).get('playtest') === '1'
export function setPlaytest(on: boolean) {
  const next = new URL(location.href)
  if (on) next.searchParams.set('playtest', '1')
  else next.searchParams.delete('playtest')
  // Replacing the entry keeps Back from reviving a stale copy of the other ride.
  location.replace(next)
}

// A finished game to throw around: every line, lap, relic, honor and badge. Only the settings come from the player.
export function unlocked(own: Ride): Ride {
  const s = fresh()
  Object.assign(s, settings(own), {
    aura: 1e30, earned: 1e30, total: 1e30,
    route: lastLine, beaten: true, mastery: laps.length, cred: 9999, clout: 99999,
    pass: pass.map((p) => p.max), loadout: [0, 1, 3, 5],
    stamps: 65535, counters: all, parries: 40, yells: 10_000, megas: 250, crashes: 200, gold: 10, sneaks: 25, kicks: 1,
    echoes: 1000, bestEcho: 7, bestGroove: 24, purist: true,
    fights: 50, wins: 40, bestCombo: 20, bestDamage: 100, bestRank: 5, clean: 1, guards: 10, supers: 5,
    endless: 14, hardWins: 1, bossWins: 1, intro: true,
  })
  s.owned.fill(60)
  s.tuned.fill(tuning.length)
  s.stars.fill(3)
  s.cups.fill(3)
  s.crew.fill(maxLevel)
  for (const list of [s.boosts, s.relics, s.tree, s.props]) list.fill(true)
  recordGear(s)
  settle(s)
  return s
}
