import type { Ride } from '../game'

// One punch per finished campaign. None of them exist on a first lap, so the first lap never changes.
export const laps = [
  { name: 'Loyalty Card', perk: 'Start every fight with a bar of MAX AURA' },
  { name: 'Exact Change', perk: 'Keep your first two upgrades on every transfer' },
  { name: 'Speed Dial', perk: 'Crew Tags come back 25% sooner' },
  { name: 'Group Rate', perk: 'Start each line with 4 more of the first four items' },
  { name: 'Late Shift', perk: 'Perfect Guards last three frames longer' },
  { name: 'Off Menu', perk: 'MAX AURA SUPERS hit 15% harder' },
]
export const hasLap = (s: Ride, lap: number) => s.mastery > lap
