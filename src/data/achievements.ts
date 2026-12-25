import type { Ride } from '../game'

// Every goal uses a lifetime total or a personal best so transfers never remove a bonus.
export const trophies = [
  { name: 'AirPods Shattered', goal: 'Break ANC mode' },
  { name: 'Fake Call Exposed', goal: 'Catch Dev on mute' },
  { name: 'Flushed Out', goal: 'Find Dev behind Ginger' },
]
export const achievements: { name: string; goal: string; earned: (s: Ride) => boolean }[] = [
  { name: 'Library voice', goal: 'Yell once', earned: (s) => s.yells > 0 },
  { name: 'Deep breath', goal: 'Land a mega', earned: (s) => s.megas > 0 },
  { name: 'Iron lungs', goal: 'Land 25 megas', earned: (s) => s.megas >= 25 },
  { name: 'Call and response', goal: 'Chain a 3× echo', earned: (s) => s.bestEcho >= 3 },
  { name: 'Glass half full', goal: 'Chain a 5× echo', earned: (s) => s.bestEcho >= 5 },
  { name: 'Perfect pitch', goal: 'Time 50 echoes', earned: (s) => s.echoes >= 50 },
  { name: 'Read receipts off', goal: 'Break composure', earned: (s) => s.crashes > 0 },
  { name: 'Low battery', goal: '10 crash outs', earned: (s) => s.crashes >= 10 },
  { name: 'Public nuisance', goal: 'Reach 90 dB', earned: (s) => s.peak >= 90 },
  { name: 'Bus is levitating', goal: 'Reach 150 dB', earned: (s) => s.peak >= 150 },
  { name: 'Next stop, space', goal: 'Reach 180 dB', earned: (s) => s.peak >= 180 },
  { name: 'Lucky stop', goal: 'Catch a golden event', earned: (s) => s.gold > 0 },
  { name: 'Regular service', goal: 'Catch 10 events', earned: (s) => s.gold >= 10 },
  { name: 'Wasn’t me', goal: 'Act casual', earned: (s) => s.sneaks > 0 },
  { name: 'Group fare', goal: 'Own 10 generators', earned: (s) => s.mostGenerators >= 10 },
  { name: 'Standing only', goal: 'Own 50 generators', earned: (s) => s.mostGenerators >= 50 },
  { name: 'Connecting bus', goal: 'Transfer once', earned: (s) => s.route >= 1 },
  { name: 'Frequent rider', goal: 'Ride all 5 lines', earned: (s) => s.route === 4 },
  ...trophies.map((trophy, i) => ({ ...trophy, earned: (s: Ride) => !!(s.counters & (1 << i)) })),
  { name: 'On-Beat Streak', goal: 'Hit 8 beats in a row', earned: (s) => s.bestGroove >= 8 },
  { name: 'All 10 Props Lit', goal: 'Own all 10 gear types', earned: (s) => s.allProps },
  { name: '320p PS1 Purist', goal: 'Yell in 320p', earned: (s) => s.purist },
]

export function hypePercent(s: Ride) {
  let bonus = 0
  for (const award of achievements) if (award.earned(s)) bonus += 4
  return bonus
}
