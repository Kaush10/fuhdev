import { describe, expect, it } from 'vitest'
import { routes } from '../src/data/economy'
import { fresh, crown, type Ride } from '../src/game'
import { dice, rival, skills } from '../src/fight/ai'
import { createMatch, fullMeter, opening, type FightEvent, type Input, type Match, type Mode } from '../src/fight/engine'
import { loadout, modes, payout, startMatch } from '../src/fight/setup'

const idle: Input = { move: 0, jump: false, guard: false, act: null }
const press = (act: Input['act']): Input => ({ ...idle, act })
const block: Input = { ...idle, guard: true }

function match(mode: Mode = 'spar', s: Ride = fresh()) {
  const m = createMatch(mode, loadout(s), 100, 1)
  const log: FightEvent[] = []
  const run = (ticks: number, you: Input = idle, dev: Input = idle) => {
    for (let i = 0; i < ticks; i++) {
      m.step(you, dev)
      log.push(...m.events.splice(0))
    }
  }
  run(opening + 1)
  expect(m.stage).toBe('fight')
  const close = (gap = 1) => {
    m.you.x = -gap / 2
    m.dev.x = gap / 2
  }
  const seen = (type: FightEvent['type']) => log.filter((e) => e.type === type).length
  return { m, run, close, log, seen }
}

describe('hitboxes', () => {
  it('lands a jab in reach, once, and whiffs outside it', () => {
    const { m, run, close, seen } = match()
    close(1)
    run(1, press('jab'))
    run(12)
    expect(m.dev.health).toBeCloseTo(96)
    expect(seen('hit')).toBe(1)
    close(3)
    run(40)
    run(1, press('jab'))
    run(30)
    expect(seen('hit')).toBe(1)
  })
  it('chains jab, cross and hook into a counted three-hit combo', () => {
    const { m, run, close, log } = match()
    close(1)
    for (let i = 0; i < 14; i++) run(4, press('jab'))
    const combos = log.flatMap((e) => (e.type === 'hit' ? [e.combo] : []))
    expect(combos.slice(0, 3)).toEqual([1, 2, 3])
    expect(m.best).toBeGreaterThanOrEqual(3)
  })
  it('lets a jump clear a sonic yell', () => {
    const { m, run } = match()
    m.you.x = -2
    m.dev.x = 2
    run(1, press('yell'))
    run(18)
    run(1, idle, { ...idle, jump: true })
    run(40)
    expect(m.dev.health).toBe(100)
    run(60)
    run(1, press('yell'))
    run(80)
    expect(m.dev.health).toBeLessThan(100)
  })
  it('freezes both fighters on impact', () => {
    const { m, run, close } = match()
    close(1)
    run(1, press('heavy'))
    while (!m.freeze) run(1)
    const { x } = m.dev
    run(5)
    expect(m.dev.x).toBe(x)
    run(20)
    expect(m.dev.y).toBeGreaterThan(0)
    expect(m.dev.pose).toBe('launched')
  })
})

describe('guard', () => {
  it('turns a blocked jab into chip and drains the bar', () => {
    const { m, run, close, seen } = match()
    close(1)
    run(20, idle, block)
    run(1, press('jab'), block)
    run(12, idle, block)
    expect(seen('block')).toBe(1)
    expect(m.dev.health).toBeGreaterThan(99)
    expect(m.dev.guard).toBeLessThan(100)
  })
  it('breaks a guard with two haymakers and cannot kill through it', () => {
    const { m, run, close } = match()
    m.dev.health = 1.2
    for (let i = 0; i < 2; i++) {
      close(1)
      run(1, press('heavy'), block)
      run(42, idle, block)
    }
    expect(m.dev.pose).toBe('broken')
    expect(m.dev.health).toBe(1)
  })
  it('rewards a guard raised at the last moment with meter and a stagger', () => {
    const { m, run, close, seen } = match()
    close(1)
    run(1, idle, press('jab'))
    run(4)
    run(6, block)
    expect(seen('perfect')).toBe(1)
    expect(m.you.meter).toBeGreaterThanOrEqual(42)
    expect(m.dev.pose).toBe('hurt')
    expect(m.you.health).toBe(100)
  })
  it('rolls through a punch while invulnerable', () => {
    const { m, run, close } = match()
    close(1.2)
    run(5, idle, press('jab'))
    run(12, { ...block, move: 1 })
    expect(m.you.health).toBe(100)
  })
})

describe('super and assists', () => {
  it('spends a full meter on a multi-hit super that beats a parry', () => {
    const { m, run, close, seen } = match()
    close(2)
    run(1, press('super'))
    expect(seen('super')).toBe(0)
    m.you.meter = fullMeter
    run(1, press('super'))
    expect(m.freeze).toBeGreaterThan(30)
    run(180)
    expect(seen('super')).toBe(1)
    expect(m.you.meter).toBeLessThan(fullMeter / 2)
    expect(m.best).toBeGreaterThanOrEqual(7)
    expect(m.dev.health).toBeLessThan(75)
  })
  it('holds a super pressed mid-swing until the swing is over', () => {
    const { m, run, seen } = match()
    m.you.meter = fullMeter
    run(1, press('heavy'))
    run(4)
    run(1, press('super'))
    run(1, press('jab'))
    run(44)
    expect(seen('super')).toBe(1)
    expect(m.you.meter).toBeLessThan(fullMeter)
  })
  it('rotates the tag team and gives the sub-woofer a second hit', () => {
    const s = fresh()
    s.loadout = [-1, 3, -1, -1]
    const { m, run, close, log } = match('spar', s)
    for (let i = 0; i < 3; i++) {
      close(2)
      m.you.tagWait = 0
      run(1, press('assist'))
      run(160)
    }
    const riders = log.flatMap((e) => (e.type === 'tag' ? [e.rider] : []))
    expect(riders).toEqual([8, 9, 10])
    expect(log.filter((e) => e.type === 'hit' && e.by === 'tag')).toHaveLength(4)
  })
  it('keeps the back row out of round one', () => {
    const { m, run, seen } = match('finale')
    m.dev.tagWait = 0
    run(60, idle, press('assist'))
    expect(seen('tag')).toBe(0)
    m.phase = 'squad'
    run(60, idle, press('assist'))
    expect(seen('tag')).toBe(1)
  })
  it('hits harder with a trained crew', () => {
    const s = fresh()
    s.crew.fill(10)
    expect(loadout(s).power).toBeCloseTo(1.3)
    expect(loadout(s).health).toBe(140)
  })
})

describe('rounds', () => {
  const finish = (m: Match, side: 0 | 1) => (m.fighters[side].health = 0)
  it('runs solo, squad and an unleashed final round before the campaign can end', () => {
    const { m, run, log } = match('finale')
    finish(m, 1)
    run(320)
    expect(m).toMatchObject({ round: 2, phase: 'squad', wins: [1, 0] })
    finish(m, 1)
    run(400)
    expect(m).toMatchObject({ round: 3, phase: 'unleashed', wins: [1, 0], stage: 'fight' })
    expect(m.dev.health).toBe(m.dev.max)
    finish(m, 1)
    run(220)
    expect(m).toMatchObject({ stage: 'over', won: true })
    expect(log.map((e) => e.type)).toContain('unleash')
  })
  it('gives a timed-out round to whoever has more left', () => {
    const { m, run, log } = match()
    m.clock = 2
    m.dev.health = 30
    run(3)
    expect(log.at(-1)).toEqual({ type: 'ko', side: 1, time: true })
  })
  it('keeps your bruises in Endless and scales the next opponent', () => {
    const { m, run } = match('endless')
    m.you.health = 40
    finish(m, 1)
    run(200)
    expect(m).toMatchObject({ cleared: 1, stage: 'intro' })
    expect(m.you.health).toBe(70)
    expect(m.dev.max).toBeCloseTo(112)
    expect(m.dev.rider).toBe(1)
    finish(m, 0)
    run(400)
    expect(m).toMatchObject({ stage: 'over', won: false })
  })
})

describe('opponent', () => {
  function winRate(mode: Mode, level: number, player: keyof typeof skills) {
    let wins = 0
    for (let seed = 0; seed < 24; seed++) {
      const s = fresh()
      s.crew.fill(level)
      const { match: m, think } = startMatch(s, mode, seed)
      const you = rival(m, m.you, skills[player], dice(500 + seed))
      for (let t = 0; t < 60 * 600 && m.stage !== 'over'; t++) {
        m.step(you(), think())
        m.events.length = 0
      }
      expect(m.stage).toBe('over')
      wins += Number(m.won)
    }
    return wins / 24
  }
  it('is gentle in sparring, fair in the finale and brutal on Hard', () => {
    expect(winRate('spar', 0, 'spar')).toBeGreaterThan(0.85)
    const even = winRate('finale', 5, 'finale')
    expect(even).toBeGreaterThan(0.5)
    expect(winRate('finale', 0, 'spar')).toBeLessThan(0.4)
    expect(winRate('hard', 0, 'finale')).toBeLessThan(0.2)
  })
  it('plays the same match from the same seed', () => {
    const play = () => {
      const { match: m, think } = startMatch(fresh(), 'finale', 42)
      for (let t = 0; t < 2000; t++) m.step(idle, think())
      return [m.you.health, m.dev.x, m.clock]
    }
    expect(play()).toEqual(play())
  })
})

describe('payout', () => {
  it('awards the crown once and opens the other modes', () => {
    const s = fresh()
    s.route = 9
    s.earned = routes[9].fare
    s.owned[1] = 10
    const { match: m } = startMatch(s, 'finale', 1)
    m.won = true
    expect(modes.filter((mode) => mode.locked(s)).map((mode) => mode.mode)).toEqual(['versus', 'hard', 'endless'])
    const first = payout(s, m)
    expect(first).toMatchObject({ first: true, cred: 100 })
    expect(first.aura).toBeGreaterThan(0)
    expect(s.relics[crown]).toBe(true)
    expect(modes.some((mode) => mode.locked(s))).toBe(false)
    expect(payout(s, m)).toMatchObject({ first: false, cred: 12 })
  })
  it('pays Endless by opponents cleared', () => {
    const s = fresh()
    const { match: m } = startMatch(s, 'endless', 1)
    m.cleared = 6
    expect(payout(s, m).cred).toBe(12)
    expect(s.endless).toBe(6)
  })
})
