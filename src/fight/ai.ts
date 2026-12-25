import { canAct, edge, fullMeter, grounded, type Fighter, type Input, type Match } from './engine'
import type { Act } from './moves'

// `yells` and `jumps` lean his mid-range choices. Everyone but the specialists leaves them alone.
export type Skill = { react: number; guard: number; press: number; tricks: number; yells?: number; jumps?: number }
export const skills: Record<string, Skill> = {
  spar: { react: 24, guard: 0.22, press: 0.5, tricks: 0.25 },
  finale: { react: 17, guard: 0.38, press: 0.68, tricks: 0.5 },
  hard: { react: 9, guard: 0.6, press: 0.86, tricks: 0.8 },
  boss: { react: 8, guard: 0.5, press: 0.95, tricks: 0.95 },
}
// Endless brings the whole back row, and no two of them fight alike.
export const styles: Record<number, Skill & { style: string }> = {
  0: { style: 'All-rounder', react: 17, guard: 0.38, press: 0.68, tricks: 0.5 },
  1: { style: 'Counter puncher', react: 12, guard: 0.62, press: 0.55, tricks: 0.7 },
  2: { style: 'Heavy hitter', react: 20, guard: 0.3, press: 0.95, tricks: 0.6 },
  3: { style: 'Rushdown', react: 13, guard: 0.2, press: 0.9, tricks: 0.4 },
  4: { style: 'High flyer', react: 16, guard: 0.3, press: 0.7, tricks: 0.4, jumps: 0.24 },
  5: { style: 'Trash talker', react: 16, guard: 0.36, press: 0.6, tricks: 0.5, yells: 0.26 },
  6: { style: 'Turtle', react: 14, guard: 0.72, press: 0.5, tricks: 0.5, yells: 0.1 },
}

export const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

// Reads the same match the player sees, a few frames late, and answers with the same inputs.
export function rival(m: Match, self: Fighter, base: Skill, random: () => number) {
  const input: Input = { move: 0, jump: false, guard: false, act: null }
  let wait = base.react,
    guardFor = 0,
    walkFor = 0
  const foe = m.fighters[1 - self.side]
  const act = (name: Act) => (input.act = name)
  return () => {
    const skill = m.mode === 'endless' && self.side ? styles[self.rider] : base
    const { yells = 0, jumps = 0 } = skill
    input.act = null
    input.jump = false
    if (m.stage !== 'fight') {
      guardFor = walkFor = 0
      wait = skill.react
      input.guard = false
      input.move = 0
      return input
    }
    if (m.freeze) return input
    if (guardFor > 0) guardFor--
    input.guard = guardFor > 0
    if (walkFor > 0) walkFor--
    else input.move = 0
    if (!canAct(self)) {
      // Mash the second jab when the first one lands.
      if (self.pose === 'attack' && self.landed && self.move?.next && random() < skill.press) act('jab')
      return input
    }
    if (--wait > 0) return input
    const wild = m.phase === 'unleashed' ? 0.6 : 1
    wait = Math.round(skill.react * wild * (0.6 + random() * 0.8))
    const gap = Math.abs(foe.x - self.x),
      toward = (foe.x > self.x ? 1 : -1) as 1 | -1
    const roll = random()
    const incoming = m.shots.some((s) => s.live && s.side !== self.side && Math.abs(s.x - self.x) < 2.4 && Math.sign(s.vx) === Math.sign(self.x - s.x))
    const swinging = foe.pose === 'attack' && foe.move!.name !== 'taunt' && gap < 2.3
    if ((incoming || swinging) && roll < skill.guard) {
      input.move = 0
      walkFor = 0
      if (incoming && random() < 0.4) input.jump = true
      else {
        guardFor = 20
        input.guard = true
      }
      return input
    }
    if (self.meter >= fullMeter && gap < 4 && !foe.safe && m.phase !== 'solo' && roll < 0.5) return act('super'), input
    if (!self.tagWait && roll < skill.tricks * 0.5 && (self.side === 0 || m.phase !== 'solo')) return act('assist'), input
    if (gap > 3) {
      if (roll < 0.3 + yells && !self.yellWait) act('yell')
      else if (roll < 0.36 && m.phase === 'solo') act('taunt')
      else {
        input.move = toward
        walkFor = 22
      }
    } else if (gap > 1.75) {
      if (roll < 0.14 * skill.press) act('heavy')
      else if (roll < 0.26 + jumps && grounded(foe)) {
        input.move = toward
        input.jump = true
      } else if (roll < 0.36 + jumps + yells && !self.yellWait) act('yell')
      else {
        input.move = roll < 0.9 ? toward : ((-toward) as 1 | -1)
        walkFor = 10
      }
    } else if (roll < skill.press * 0.62) act('jab')
    else if (roll < skill.press * 0.86) act('heavy')
    else if (roll < skill.press * 0.86 + 0.08 * skill.tricks * 2) act('parry')
    else if (Math.abs(self.x) < edge - 1) {
      input.move = (-toward) as 1 | -1
      walkFor = 16
    }
    // Catch the end of a jump with a kick.
    if (!grounded(self) && gap < 1.8) act('jab')
    return input
  }
}
