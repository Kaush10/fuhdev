import { bullhorn, drink, hallPass, tuner } from '../data/crew'
import { hasLap } from '../data/mastery'
import { crown, earn, resting, wearing, type Ride } from '../game'
import { dice, rival, skills } from './ai'
import { createMatch, type Input, type Loadout, type Match, type Mode } from './engine'

export const modes: { mode: Mode; name: string; brief: string; format: string; locked: (s: Ride) => boolean; need: string }[] = [
  { mode: 'finale', name: 'Final Stop', brief: 'Dev and the squad. Winner takes the Golden Fry Crown.', format: 'Best of 3', locked: () => false, need: 'Reach the end of the 999 AURA EXPRESS' },
  { mode: 'versus', name: 'Rematch', brief: 'Same lot, same Dev. You pick how mad he is.', format: 'Best of 3', locked: (s) => !s.relics[crown], need: 'Win the Final Stop' },
  { mode: 'endless', name: 'Endless Survival', brief: 'One health bar. All seven of them, each with their own style. Then all seven again.', format: 'One life', locked: (s) => !s.relics[crown], need: 'Win the Final Stop' },
  { mode: 'spar', name: 'Sparring', brief: 'An exhibition in the parking lot. He goes easy.', format: 'Best of 3', locked: () => false, need: '' },
  { mode: 'lab', name: 'Practice Lab', brief: 'No clock, no knockouts. Every hit, string and total on screen.', format: 'No limit', locked: () => false, need: '' },
]
// The rematch ladder. Each rung opens the next.
export const tiers: { name: string; brief: string; health: number; power: number; skill: keyof typeof skills; cred: number; seconds: number; locked: (s: Ride) => boolean; need: string }[] = [
  { name: 'Normal', brief: 'Alone, then with the squad, then unleashed.', health: 120, power: 1, skill: 'finale', cred: 12, seconds: 120, locked: () => false, need: '' },
  { name: 'Hard', brief: 'The squad is there from round one and Dev reads you like a syllabus.', health: 150, power: 1.3, skill: 'hard', cred: 20, seconds: 240, locked: () => false, need: '' },
  { name: 'Crashed-Out Boss', brief: 'Unleashed from the first bell. His rush shrugs off a light hit.', health: 165, power: 1.35, skill: 'boss', cred: 30, seconds: 360, locked: (s) => !s.hardWins, need: 'Win on Hard' },
]
export const drills = ['Stands', 'Guards', 'Fights']

// Bus training carries over, but skill still decides it: a maxed crew hits about half again as hard.
export function loadout(s: Ride): Loadout {
  const lead = s.roles.indexOf(0)
  const levels = s.crew.reduce((a, b) => a + b, 0)
  return {
    lead,
    tagTeam: [1, 2, 3].map((role) => s.roles.indexOf(role)),
    health: 100 + levels,
    power: 1 + levels * 0.0075,
    yell: (1 + s.crew[lead] * 0.03) * (wearing(s, bullhorn) ? 1.25 : 1),
    yellSpeed: wearing(s, tuner) ? 1.35 : 1,
    meter: wearing(s, drink) ? 1.25 : 1,
    perfect: (wearing(s, hallPass) ? 11 : 7) + (hasLap(s, 4) ? 3 : 0),
    props: s.loadout,
    start: hasLap(s, 0) ? 100 : 0,
    rest: hasLap(s, 2) ? 360 : 480,
    finish: hasLap(s, 5) ? 1.15 : 1,
  }
}

const still: Input = { move: 0, jump: false, guard: false, act: null }
const turtle: Input = { ...still, guard: true }
export function startMatch(s: Ride, mode: Mode, tier = 0, seed = Math.floor(Math.random() * 1e9)) {
  const rung = tiers[tier]
  // Later laps make him meaner. Endless stays put, so a streak means the same thing on every lap.
  const [health, power, lap] = { finale: [120, 1, 0.25], versus: [rung.health, rung.power, tier ? 0.08 : 0.25], endless: [70, 0.8, 0], spar: [90, 0.7, 0], lab: [120, 0.7, 0] }[mode]
  const friendly = mode === 'spar' || mode === 'lab'
  const grit = 1 + Math.min(s.mastery, 2) * lap
  const match = createMatch(mode, loadout(s), health * grit, power * grit, tier)
  const fight = rival(match, match.dev, skills[friendly ? 'spar' : rung.skill], dice(seed))
  // What the lab dummy is doing, by drill.
  const brain = { drill: mode === 'lab' ? 0 : 2 }
  return { match, brain, think: () => [still, turtle][brain.drill] ?? fight() }
}

// Personal bests stand even when a run is walked away from.
export function record(s: Ride, m: Match) {
  s.bestCombo = Math.max(s.bestCombo, m.best)
  s.bestDamage = Math.max(s.bestDamage, Math.round(m.damage))
  s.bestRank = Math.max(s.bestRank, m.rank)
  s.endless = Math.max(s.endless, m.cleared)
}
// Records what the match was worth. The crown is only won once.
export function payout(s: Ride, m: Match) {
  const { cleared } = m
  const rung = tiers[m.tier]
  s.fights++
  record(s, m)
  s.clean += m.clean
  s.guards += m.perfects
  s.supers += m.supers
  const first = m.mode === 'finale' && m.won && !s.relics[crown]
  const purse = { finale: [first ? 100 : 12, 600], versus: [rung.cred, rung.seconds], endless: [2 * cleared, 40 * cleared], spar: [2, 20], lab: [0, 0] }[m.mode]
  const [cred, seconds] = m.won || cleared ? purse : [0, 0]
  if (m.won) s.wins++
  if (m.won && m.mode === 'versus') {
    if (m.tier === 1) s.hardWins++
    if (m.tier === 2) s.bossWins++
  }
  const { passive, click } = resting(s)
  const aura = seconds * passive + (seconds ? 20 * click : 0)
  if (m.mode === 'finale' && m.won) s.relics[crown] = true
  s.cred += cred
  earn(s, aura, 'fight')
  return { cred, aura, first }
}
