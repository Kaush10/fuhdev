import { all } from '../counterplay'
import { sumStars, type Ride } from '../game'
import { gear, routes } from './economy'

// Every goal reads a lifetime total or a personal best, so nothing here can be lost again.
const count = (list: readonly boolean[]) => list.filter(Boolean).length
type Award = { name: string; goal: string; earned: (s: Ride) => boolean }
const at = (name: string, goal: string, earned: (s: Ride) => boolean): Award => ({ name, goal, earned })
const reach = (s: Ride, route: number) => s.route >= route || s.mastery > 0

export const trophies = [
  { name: 'AirPods Shattered', goal: 'Break ANC mode' },
  { name: 'Fake Call Exposed', goal: 'Catch Dev on mute' },
  { name: 'Flushed Out', goal: 'Find Dev behind Ginger' },
  { name: 'Huddle Broken', goal: 'Three beats through the friends' },
  { name: 'Blinds Down', goal: 'Snap Dev out of the window' },
  { name: 'Talk Back Better', goal: 'Parry a clapback' },
]
export const achievements: Award[] = [
  at('Library voice', 'Yell once', (s) => s.yells > 0),
  at('Hoarse', 'Yell 1,000 times', (s) => s.yells >= 1000),
  at('No voice left', 'Yell 10,000 times', (s) => s.yells >= 10_000),
  at('Deep breath', 'Land a mega', (s) => s.megas > 0),
  at('Iron lungs', 'Land 25 megas', (s) => s.megas >= 25),
  at('Wind tunnel', 'Land 250 megas', (s) => s.megas >= 250),
  at('Call and response', 'Chain a 3× echo', (s) => s.bestEcho >= 3),
  at('Glass half full', 'Chain a 5× echo', (s) => s.bestEcho >= 5),
  at('Seventh Echo', 'Chain a 7× echo', (s) => s.bestEcho >= 7),
  at('Perfect pitch', 'Time 50 echoes', (s) => s.echoes >= 50),
  at('Canyon hours', 'Time 1,000 echoes', (s) => s.echoes >= 1000),
  at('On-Beat Streak', 'Hit 8 beats in a row', (s) => s.bestGroove >= 8),
  at('Metronome', 'Hit 24 beats in a row', (s) => s.bestGroove >= 24),
  at('Read receipts off', 'Break composure', (s) => s.crashes > 0),
  at('Low battery', '10 crash outs', (s) => s.crashes >= 10),
  at('Do not disturb', '200 crash outs', (s) => s.crashes >= 200),
  ...trophies.map((t, i) => at(t.name, t.goal, (s) => !!(s.counters & (1 << i)))),
  at('Six for six', 'Break every defense', (s) => s.counters === all),
  at('Debate club', 'Parry 40 clapbacks', (s) => s.parries >= 40),
  at('Public nuisance', 'Reach 95 dB', (s) => s.peak >= 95),
  at('Bus is levitating', 'Reach 155 dB', (s) => s.peak >= 155),
  at('Next stop, space', 'Reach 205 dB', (s) => s.peak >= 205),
  at('Close the interstate', 'Reach 235 dB', (s) => s.peak >= 235),
  at('Orbital violation', 'Reach 300 dB', (s) => s.peak >= 300),
  at('Lucky stop', 'Catch a golden event', (s) => s.gold > 0),
  at('Regular service', 'Catch 10 events', (s) => s.gold >= 10),
  at('Wasn’t me', 'Act casual', (s) => s.sneaks > 0),
  at('Honor student', 'Act casual 25 times', (s) => s.sneaks >= 25),
  at('Walk home', 'Get a Silent Ride', (s) => s.kicks > 0),
  at('Group fare', 'Own 10 generators', (s) => s.mostGenerators >= 10),
  at('Standing only', 'Own 50 generators', (s) => s.mostGenerators >= 50),
  at('Fire hazard', 'Own 250 generators', (s) => s.mostGenerators >= 250),
  at('Fully loaded', `Own all ${gear.length} gear types`, (s) => s.allProps),
  at('320p PS1 Purist', 'Yell in 320p', (s) => s.purist),
  at('Connecting bus', 'Transfer once', (s) => reach(s, 1)),
  at('Crosstown', 'Reach Act II', (s) => reach(s, 4)),
  at('Last call', 'Reach Act III', (s) => reach(s, 8)),
  at('Loop one', 'Stamp 8 stops', (s) => (s.stamps & 255) === 255),
  at('Loop two', 'Stamp all 16 stops', (s) => s.stamps === 65535),
  at('Three-star line', 'Three stars on any boss', (s) => s.stars.includes(3)),
  at('Mastery', `Earn all ${routes.length * 3} stars`, (s) => sumStars(s) === routes.length * 3),
  at('Hall pass', 'Win a challenge', (s) => count(s.relics.slice(0, 6)) > 0),
  at('Full shelf', 'Win all 6 challenges', (s) => count(s.relics.slice(0, 6)) === 6),
  at('First chair', 'Train a kid to the top', (s) => Math.max(...s.crew) === 10),
  at('Lost and found', 'Unlock every loadout prop', (s) => s.props.every(Boolean)),
  at('Sound engineer', 'Light 12 lab nodes', (s) => count(s.tree) >= 12),
  at('Perfect acoustics', 'Light all 24 lab nodes', (s) => s.tree.every(Boolean)),
  at('Off the bus', 'Finish a fight', (s) => s.fights > 0),
  at('Five piece', 'Land a 10-hit combo', (s) => s.bestCombo >= 10),
  at('Not today', 'Land 10 Perfect Guards', (s) => s.guards >= 10),
  at('Extra value', 'Land 5 MAX AURA SUPERS', (s) => s.supers >= 5),
  at('Golden Fry Crown', 'Win the final stop', (s) => s.relics[6]),
  at('Closing shift', 'Clear 5 Endless rounds', (s) => s.endless >= 5),
  at('Manager’s special', 'Win on Hard', (s) => s.hardWins > 0),
  at('Transit Mastery', 'Start New Game+', (s) => s.mastery > 0),
]

export const hypeCount = (s: Ride) => achievements.filter((a) => a.earned(s)).length

// New honors pay two Street Cred each. Counting from the ride keeps this safe to call any time.
export function settle(s: Ride) {
  const earned = hypeCount(s)
  const fresh = earned - s.honors
  s.honors = earned
  s.cred += 2 * fresh
  return fresh
}
