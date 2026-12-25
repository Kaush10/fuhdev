import type { Clip } from '../audio/clips'
import type { Ride } from '../game'
import type { Expression } from '../render/faces'

// What the front seats have on Dev and his friends. Stats run 1 to 10 and mean exactly what they say.
type Reaction = { face: Expression; name: string; clip?: Clip; seen: (s: Ride) => boolean; how: string }
type Dossier = { role: string; bio: string; stats: [string, number][]; weakness: string; reactions: Reaction[] }

const always = () => true
const crashed = (n: number) => (s: Ride) => s.crashes >= n
const broke = (move: number) => (s: Ride) => !!(s.counters & (1 << move))
const loud = (db: number) => (s: Ride) => s.peak >= db

export const dossiers: Dossier[] = [
  {
    role: 'The target',
    bio: 'CS junior. “Just trying to get to class.” Class was an hour ago.',
    stats: [['Patience', 3], ['Comebacks', 8], ['Hiding', 2]],
    weakness: 'His own name, on beat.',
    reactions: [
      { face: 'flat', name: 'Unbothered', seen: always, how: '' },
      { face: 'twitch', name: 'The eye twitch', clip: 'dev-annoyed-1', seen: loud(75), how: 'Reach 75 dB' },
      { face: 'clapback', name: 'Talks back', clip: 'dev-clapback-1', seen: broke(5), how: 'Parry a clapback' },
      { face: 'crumble', name: 'Holding it in', clip: 'dev-annoyed-2', seen: loud(95), how: 'Reach 95 dB' },
      { face: 'shout', name: 'Full crash out', clip: 'dev-crashout-1', seen: crashed(1), how: 'Crash Dev out' },
      { face: 'rage', name: 'Unleashed', clip: 'dev-fight-taunt', seen: (s) => s.fights > 0, how: 'Fight him at the final stop' },
      { face: 'dizzy', name: 'Watch the beard', clip: 'dev-fight-ko', seen: (s) => s.wins > 0, how: 'Win a fight' },
    ],
  },
  {
    role: 'Evidence team',
    bio: 'Glasses, jersey, 0.5× lens. Laughs before he helps.',
    stats: [['Patience', 6], ['Comebacks', 4], ['Hiding', 3]],
    weakness: 'Fogged lenses.',
    reactions: [
      { face: 'smirk', name: 'Recording', seen: always, how: '' },
      { face: 'laugh', name: 'Cannot hold the phone', clip: 'friend-laugh-1', seen: loud(75), how: 'Reach 75 dB' },
      { face: 'ohh', name: 'Glasses off', seen: crashed(3), how: '3 crash outs' },
    ],
  },
  {
    role: 'Cover',
    bio: 'Six foot five in a seat made for five foot nine. Useless as a wall.',
    stats: [['Patience', 7], ['Comebacks', 3], ['Hiding', 1]],
    weakness: 'Ceiling handles.',
    reactions: [
      { face: 'smirk', name: 'Folded up', seen: always, how: '' },
      { face: 'cringe', name: 'Too tall for this', clip: 'friend-ginger-1', seen: broke(2), how: 'Find Dev behind him' },
      { face: 'howl', name: 'On his knees', seen: crashed(1), how: 'Crash Dev out' },
      { face: 'battle', name: 'Ginger Slam', seen: (s) => s.fights > 0, how: 'Finish a fight' },
    ],
  },
  {
    role: 'Escape planner',
    bio: 'Fluffy bangs, one idea: pull the cord and walk.',
    stats: [['Patience', 4], ['Comebacks', 5], ['Hiding', 6]],
    weakness: 'Humidity.',
    reactions: [
      { face: 'smirk', name: 'Eyeing the door', seen: always, how: '' },
      { face: 'wide', name: 'The floor moved', seen: loud(115), how: 'Reach 115 dB' },
      { face: 'howl', name: 'Gone', seen: crashed(5), how: '5 crash outs' },
    ],
  },
  {
    role: 'Legal counsel',
    bio: 'Middle part, steady voice. Advises Dev not to look back.',
    stats: [['Patience', 8], ['Comebacks', 6], ['Hiding', 5]],
    weakness: 'He looks back.',
    reactions: [
      { face: 'idle', name: 'No comment', seen: always, how: '' },
      { face: 'laugh', name: 'Advice ignored', clip: 'friend-laugh-2', seen: loud(95), how: 'Reach 95 dB' },
      { face: 'howl', name: 'Case dismissed', seen: crashed(10), how: '10 crash outs' },
    ],
  },
  {
    role: 'Corner man',
    bio: 'Slow claps. Will hold a backpack for exactly one fight.',
    stats: [['Patience', 5], ['Comebacks', 7], ['Hiding', 4]],
    weakness: 'Any beat faster than his clap.',
    reactions: [
      { face: 'smirk', name: 'Slow clap', seen: always, how: '' },
      { face: 'ohh', name: 'That echo though', seen: (s) => s.bestEcho >= 5, how: 'Chain a 5× echo' },
      { face: 'shout', name: 'Hold his backpack', clip: 'friend-mcd-1', seen: (s) => s.fights > 0, how: 'Finish a fight' },
    ],
  },
  {
    role: 'Look-alike',
    bio: 'Messy fringe. Gets yelled at by mistake and has never corrected anyone.',
    stats: [['Patience', 9], ['Comebacks', 2], ['Hiding', 7]],
    weakness: 'Being mistaken for Dev.',
    reactions: [
      { face: 'idle', name: 'Not him', seen: always, how: '' },
      { face: 'laugh', name: 'Still not him', seen: (s) => s.yells >= 100, how: 'Yell 100 times' },
      { face: 'cringe', name: 'Broke the huddle', seen: broke(3), how: 'Break the huddle' },
    ],
  },
]
