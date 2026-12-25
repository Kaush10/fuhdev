// Frame data at 60 ticks a second. `reach` is measured from the attacker's centre.
type MoveName = 'jab' | 'cross' | 'hook' | 'heavy' | 'air' | 'yell' | 'super' | 'parry' | 'taunt' | 'assist'
export type Act = 'jab' | 'heavy' | 'yell' | 'assist' | 'super' | 'parry' | 'taunt'
export type Move = {
  name: MoveName
  startup: number
  active: number
  recovery: number
  reach: number
  low: number
  high: number
  damage: number
  // Guard drained when blocked. 100 empties the bar.
  crush: number
  stun: number
  push: number
  // Upward speed. Anything above zero leaves the target on the floor.
  launch: number
  stop: number
  next?: MoveName
}
const move = (name: MoveName, m: Partial<Move>): Move => ({
  name, startup: 4, active: 3, recovery: 9, reach: 1.3, low: 0.7, high: 1.9, damage: 0, crush: 8, stun: 16, push: 0.05, launch: 0, stop: 5, ...m,
})
export type Kit = Record<MoveName, Move>

export const crewKit: Kit = {
  jab: move('jab', { damage: 4, next: 'cross' }),
  cross: move('cross', { damage: 4, recovery: 10, reach: 1.4, next: 'hook' }),
  hook: move('hook', { startup: 6, active: 4, recovery: 16, reach: 1.5, damage: 7, crush: 16, stun: 22, push: 0.13, stop: 9 }),
  heavy: move('heavy', { startup: 13, active: 5, recovery: 21, reach: 1.6, high: 2.6, damage: 12, crush: 55, stun: 30, push: 0.075, launch: 0.17, stop: 13 }),
  air: move('air', { startup: 3, active: 26, recovery: 4, reach: 1.15, low: -0.9, high: 0.9, damage: 8, crush: 18, stun: 20, push: 0.08, stop: 7 }),
  yell: move('yell', { startup: 11, active: 1, recovery: 20, damage: 9, crush: 20, stun: 20, push: 0.1, stop: 7 }),
  super: move('super', { startup: 6, active: 78, recovery: 26, reach: 6.4, low: 0, high: 3.4, damage: 5, crush: 10, stun: 18, push: 0.035, stop: 3 }),
  parry: move('parry', { startup: 2, active: 22, recovery: 16 }),
  taunt: move('taunt', { startup: 10, active: 40, recovery: 14 }),
  assist: move('assist', { startup: 6, active: 1, recovery: 9 }),
}
export const devKit: Kit = {
  ...crewKit,
  jab: move('jab', { startup: 6, damage: 4, reach: 1.45, recovery: 12, next: 'cross' }),
  cross: move('cross', { startup: 6, damage: 5, reach: 1.5, recovery: 19, push: 0.09, stun: 18 }),
  // The backpack comes all the way around.
  heavy: move('heavy', { startup: 21, active: 6, recovery: 26, reach: 1.95, damage: 13, crush: 42, stun: 28, push: 0.15, launch: 0.12, stop: 14 }),
  // "Go back to middle school!" barely hurts. It clears the sidewalk.
  yell: move('yell', { startup: 20, active: 1, recovery: 28, damage: 7, crush: 26, stun: 20, push: 0.24, stop: 7 }),
}

export type Helper = { damage: number; stun: number; push: number; launch: number; crush: number; line: string }
// Jay, Cam, Mo and Z each hit differently before their loadout adds to it.
export const tags: Helper[] = [
  { damage: 10, stun: 24, push: 0.17, launch: 0, crush: 35, line: 'SHOULDER CHECK!' },
  { damage: 9, stun: 26, push: 0.05, launch: 0.19, crush: 30, line: 'FOAM UPPERCUT!' },
  { damage: 8, stun: 36, push: 0.02, launch: 0, crush: 40, line: 'DRUM ROLL!' },
  { damage: 5, stun: 58, push: 0, launch: 0, crush: 25, line: '0.5× FLASH!' },
]
// Dev's back row, by roster seat: Ginger drops in, Jersey's flash slows you down, the rest charge.
export const squad: Record<number, Helper> = {
  1: { damage: 3, stun: 40, push: 0, launch: 0, crush: 20, line: 'SAY CHEESE!' },
  2: { damage: 11, stun: 26, push: 0.09, launch: 0.13, crush: 45, line: 'GINGER SLAM!' },
  3: { damage: 7, stun: 22, push: 0.16, launch: 0, crush: 28, line: 'FLUFFY RUSH!' },
  5: { damage: 7, stun: 22, push: 0.16, launch: 0, crush: 28, line: 'SLOW CLAP!' },
}
export const squadOrder = [2, 1, 3, 5]

// Style counts variety. A move new to the string is worth three, a repeat one.
export const ranks = ['VALID', 'COLD', 'COOKING', 'UNHINGED', 'GENERATIONAL']
const steps = [5, 9, 14, 19, 25]
export function rankOf(flair: number) {
  let rank = 0
  while (rank < steps.length && flair >= steps[rank]) rank++
  return rank
}
