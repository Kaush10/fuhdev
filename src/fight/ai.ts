import { canAct, edge, fullMeter, grounded, type Fighter, type Input, type Match } from './engine'
import type { Act } from './moves'

export type Skill = { react: number; guard: number; press: number; tricks: number }
export const skills: Record<string, Skill> = {
  spar: { react: 24, guard: 0.22, press: 0.5, tricks: 0.25 },
  finale: { react: 17, guard: 0.38, press: 0.68, tricks: 0.5 },
  hard: { react: 9, guard: 0.6, press: 0.86, tricks: 0.8 },
}

export const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

// Reads the same match the player sees, a few frames late, and answers with the same inputs.
export function rival(m: Match, self: Fighter, skill: Skill, random: () => number) {
  const input: Input = { move: 0, jump: false, guard: false, act: null }
  let wait = skill.react,
    guardFor = 0,
    walkFor = 0
  const foe = m.fighters[1 - self.side]
  const act = (name: Act) => (input.act = name)
  return () => {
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
      if (roll < 0.3 && !self.yellWait) act('yell')
      else if (roll < 0.36 && m.phase === 'solo') act('taunt')
      else {
        input.move = toward
        walkFor = 22
      }
    } else if (gap > 1.75) {
      if (roll < 0.14 * skill.press) act('heavy')
      else if (roll < 0.26 && grounded(foe)) {
        input.move = toward
        input.jump = true
      } else if (roll < 0.36 && !self.yellWait) act('yell')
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
