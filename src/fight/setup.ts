import { bullhorn, drink, hallPass, tuner } from '../data/crew'
import { crown, earn, resting, wearing, type Ride } from '../game'
import { dice, rival, skills } from './ai'
import { createMatch, type Loadout, type Match, type Mode } from './engine'

export const modes: { mode: Mode; name: string; brief: string; locked: (s: Ride) => boolean; need: string }[] = [
  { mode: 'finale', name: 'Final Stop', brief: 'Best of three against Dev and the squad. Winner takes the Golden Fry Crown.', locked: () => false, need: 'Reach the end of the 999 AURA EXPRESS' },
  { mode: 'spar', name: 'Sparring', brief: 'An exhibition in the parking lot. Learn the buttons, keep the bruises.', locked: () => false, need: '' },
  { mode: 'versus', name: 'Versus', brief: 'The full rematch, any time you want it.', locked: (s) => !s.relics[crown], need: 'Win the Final Stop' },
  { mode: 'hard', name: 'Hard Mode', brief: 'The squad shows up in round one and Dev reads you like a syllabus.', locked: (s) => !s.relics[crown], need: 'Win the Final Stop' },
  { mode: 'endless', name: 'Endless Survival', brief: 'One health bar. All seven of them. Then all seven again.', locked: (s) => !s.relics[crown], need: 'Win the Final Stop' },
]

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
    perfect: wearing(s, hallPass) ? 11 : 7,
    props: s.loadout,
  }
}

export function startMatch(s: Ride, mode: Mode, seed = Math.floor(Math.random() * 1e9)) {
  const tough = { spar: [90, 0.7], finale: [120, 1], versus: [120, 1], hard: [150, 1.3], endless: [70, 0.8] }[mode]
  const grit = mode === 'spar' ? 1 : 1 + Math.min(s.mastery, 2) * 0.25
  const match = createMatch(mode, loadout(s), tough[0] * grit, tough[1] * grit)
  const skill = skills[mode === 'spar' || mode === 'hard' ? mode : 'finale']
  return { match, think: rival(match, match.dev, skill, dice(seed)) }
}

// Records what the match was worth. The crown is only won once.
export function payout(s: Ride, m: Match) {
  s.fights++
  s.bestCombo = Math.max(s.bestCombo, m.best)
  s.guards += m.perfects
  s.supers += m.supers
  const first = m.mode === 'finale' && m.won && !s.relics[crown]
  let cred = 0
  if (m.mode === 'endless') {
    cred = 2 * m.cleared
    s.endless = Math.max(s.endless, m.cleared)
  } else if (m.won) {
    s.wins++
    cred = { finale: first ? 100 : 12, spar: 2, versus: 12, hard: 20 }[m.mode]
    if (m.mode === 'hard') s.hardWins++
  }
  const { passive, click } = resting(s)
  const seconds = m.won || m.cleared ? { finale: 600, spar: 20, versus: 120, hard: 240, endless: 40 * m.cleared }[m.mode] : 0
  const aura = seconds * passive + (seconds ? 20 * click : 0)
  if (m.mode === 'finale' && m.won) s.relics[crown] = true
  s.cred += cred
  earn(s, aura, 'fight')
  return { cred, aura, first }
}
