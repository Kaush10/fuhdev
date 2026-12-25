import { clapback, glare, huddle, tactics } from '../counterplay'

// One rulebook drives every timed run on the bus. A run is won at `goal` and lost at `strikes` or time.
export type Rules = {
  name: string
  brief: string
  seconds: number
  goal: number
  unit: string
  strikes: number
  // Dev's moves for this run, and the pause between them.
  tactics?: number[]
  rest?: number
  // How often the driver looks up.
  glance?: number
  // Score lost every second.
  drain?: number
  // Points per action. Boss runs count composure instead.
  points: Partial<Record<'yell' | 'beat' | 'mega' | 'break' | 'parry' | 'hush' | 'crash', number>>
  offBeatStrikes?: boolean
}

export const challenges: (Rules & { relic: string; perk: string; cred: number })[] = [
  {
    name: 'Substitute Driver',
    brief: 'She looks up every few seconds. Yell when she drives, freeze when she stares.',
    seconds: 60, goal: 45, unit: 'yells', strikes: 3, glance: 7,
    points: { yell: 1, hush: 5 },
    relic: 'Sub’s Clipboard', perk: '+50% stealth payouts', cred: 15,
  },
  {
    name: 'Rhythm Lockdown',
    brief: 'Only the beat counts. One off-beat yell is a strike.',
    seconds: 45, goal: 30, unit: 'beats', strikes: 5, offBeatStrikes: true,
    points: { beat: 1 },
    relic: 'Gold Metronome', perk: '+25% on-beat yells', cred: 18,
  },
  {
    name: 'Noise-Cancelling Boss Rush',
    brief: 'Dev runs every defense back to back. Break seven.',
    seconds: 90, goal: 7, unit: 'breaks', strikes: 3, tactics: [0, 2, 1, huddle, 0, glare], rest: 1.5,
    points: { break: 1, parry: 1 },
    relic: 'Cracked AirPod', perk: '+40% counter payouts', cred: 22,
  },
  {
    name: 'Middle School Rematch',
    brief: 'He brought notes. Parry six clapbacks.',
    seconds: 60, goal: 6, unit: 'parries', strikes: 3, tactics: [clapback], rest: 2.2,
    points: { parry: 1 },
    relic: 'Detention Slip', perk: 'Clapback parries pay double', cred: 25,
  },
  {
    name: 'Rush Hour Standing Room',
    brief: 'Nobody can breathe. Land megas before the crowd swallows them.',
    seconds: 60, goal: 40, unit: 'elbow room', strikes: 3, drain: 0.7, tactics: [2, glare], rest: 9,
    points: { yell: 0.4, mega: 5, break: 6 },
    relic: 'Bent Strap', perk: '+25% Aura/sec', cred: 28,
  },
  {
    name: 'Midnight Decibel Marathon',
    brief: 'The meter leaks all night. Fill it before the last stop.',
    seconds: 75, goal: 100, unit: '% loud', strikes: 3, drain: 3.2, glance: 19,
    points: { yell: 0.9, beat: 1.6, mega: 6, hush: 8 },
    relic: 'Blown Speaker', perk: 'Another +4 dB and +20% yell power', cred: 35,
  },
]

const everything = tactics.map((_, i) => i)
// `seconds` are the friends in Dev's corner, by seat. They get up for it.
export const bosses = [
  { name: 'Dev, Unbothered', taunt: 'He has one earbud in and zero respect.', tactics: [0, 1], seconds: [] },
  { name: 'Dev & Jersey', taunt: 'The glasses see everything.', tactics: [1, 0, 2], seconds: [1] },
  { name: 'Dev & Curtains', taunt: 'They rehearsed comebacks at brunch.', tactics: [clapback, 1], seconds: [4] },
  { name: 'Dev & Fluffy', taunt: 'Snow day. Nobody is leaving this bus.', tactics: [glare, 0, 1], seconds: [3] },
  { name: 'Dev & Ginger', taunt: 'Six foot five of cover.', tactics: [2, huddle, 0], seconds: [2] },
  { name: 'Dev & Wavy', taunt: 'Slow claps you can feel.', tactics: [clapback, 2, huddle], seconds: [5] },
  { name: 'Dev & Fringe', taunt: 'Sunny out. Blinds down.', tactics: [glare, clapback, 0], seconds: [6] },
  { name: 'The Whole Back Row', taunt: 'Seven of them. One huddle.', tactics: [huddle, clapback, 2, glare], seconds: [1, 2, 3, 4, 5, 6] },
  { name: 'Dev, Main Character', taunt: 'He thinks the music is for him.', tactics: [5, 0, 3, 1, 4, 2], seconds: [1, 2] },
  { name: 'Dev, Final Form', taunt: 'Last line before Green Street.', tactics: everything.toReversed(), seconds: [1, 2, 3, 4, 5, 6] },
]
// The loudness each boss expects. Training, the lab and relics carry you past it.
export const parDb = [70, 90, 105, 120, 140, 158, 176, 194, 212, 230]
export function bossRules(route: number, mastery: number): Rules {
  const { name, taunt, tactics } = bosses[route]
  return {
    name,
    brief: taunt,
    seconds: 75,
    // The clock stays at 75 seconds even on later laps.
    goal: Math.round((70 + 16 * route) * (1 + Math.min(mastery, 2) / 2)),
    unit: 'composure',
    strikes: 3,
    tactics,
    rest: 6 - route * 0.3,
    drain: 0.5,
    points: {},
  }
}
export const bossCred = (route: number) => 10 + 4 * route
export const tally = (n: number | string, unit: string) => n + (unit[0] === '%' ? '' : ' ') + unit
