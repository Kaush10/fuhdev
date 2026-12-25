import type { Ride } from '../game'

// Bragging rights. A badge pays nothing, so it can never bend the campaign: you wear its name in the arena.
type Badge = { name: string; goal: string; earned: (s: Ride) => boolean }
export const badges: Badge[] = [
  { name: 'Front Crew', goal: 'Take a front seat', earned: () => true },
  { name: 'Fry Royalty', goal: 'Win the Golden Fry Crown', earned: (s) => s.relics[6] },
  { name: 'Spotless', goal: 'Win a round without a scratch', earned: (s) => s.clean > 0 },
  { name: 'Large Combo', goal: 'Land 14 hits in one string', earned: (s) => s.bestCombo >= 14 },
  { name: 'Generational', goal: 'Reach the top style rank', earned: (s) => s.bestRank === 5 },
  { name: 'Off Syllabus', goal: 'Win on Hard', earned: (s) => s.hardWins > 0 },
  { name: 'Unbothered', goal: 'Beat the Crashed-Out Boss', earned: (s) => s.bossWins > 0 },
  { name: 'Night Shift', goal: 'Clear all 7 in Endless', earned: (s) => s.endless >= 7 },
  { name: 'Open 24 Hours', goal: 'Clear 14 in Endless', earned: (s) => s.endless >= 14 },
  { name: 'Gold Standard', goal: 'Win six gold cups', earned: (s) => s.cups.every((n) => n === 3) },
  { name: 'Second Lap', goal: 'Start New Game+', earned: (s) => s.mastery > 0 },
  { name: 'Route Legend', goal: 'Reach Mastery 3', earned: (s) => s.mastery >= 3 },
]
export const cupNames = ['No cup', 'Bronze cup', 'Silver cup', 'Gold cup']
