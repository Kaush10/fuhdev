import { describe, expect, it } from 'vitest'
import { routes } from '../src/data/economy'
import { fresh, crown, type Ride } from '../src/game'
import { dice, rival, skills } from '../src/fight/ai'
import { createMatch, edge, fullMeter, opening, type FightEvent, type Input, type Match, type Mode } from '../src/fight/engine'
import { rankOf } from '../src/fight/moves'
import { loadout, modes, payout, record, startMatch, tiers } from '../src/fight/setup'
import { badges } from '../src/data/badges'

const idle: Input = { move: 0, jump: false, guard: false, act: null }
const press = (act: Input['act']): Input => ({ ...idle, act })
const block: Input = { ...idle, guard: true }

function match(mode: Mode = 'spar', s: Ride = fresh(), tier = 0) {
  const m = createMatch(mode, loadout(s), 100, 1, tier)
  const log: FightEvent[] = []
  const run = (ticks: number, you: Input = idle, dev: Input = idle) => {
    for (let i = 0; i < ticks; i++) {
      m.step(you, dev)
      log.push(...m.events.splice(0))
    }
  }
  run(mode === 'lab' ? 41 : opening + 1)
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
    run(200)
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
  it('lets a sustained guard stop the flash from slowing movement', () => {
    const { m, run, close, seen } = match('versus', fresh(), 1)
    m.dev.tag = 1
    close()
    run(1, block, press('assist'))
    run(26, block)
    expect(seen('block')).toBe(1)
    expect(m.you.slow).toBe(0)
  })
  it.each(['yell', 'assist', 'super'] as const)('keeps the %s active frame when Jersey’s slow expires mid-windup', (act) => {
    const { m, run, close, seen } = match()
    close()
    m.you.slow = 2
    m.you.meter = fullMeter
    run(1, press(act))
    run(80)
    expect(seen(act === 'yell' ? 'shout' : act === 'assist' ? 'tag' : 'hit')).toBeGreaterThan(0)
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
  it('keeps the deciding round unleashed if Dev wins his comeback', () => {
    const { m, run } = match('finale')
    for (const side of [1, 1, 0] as const) {
      finish(m, side)
      run(330)
    }
    expect(m).toMatchObject({ wins: [1, 1], stage: 'fight', phase: 'unleashed' })
    finish(m, 0)
    run(200)
    expect(m).toMatchObject({ stage: 'over', won: false })
  })
  it('gives a timed-out round to whoever has more left', () => {
    const { m, run, log } = match()
    m.clock = 2
    m.dev.health = 30
    run(3)
    expect(log.at(-1)).toEqual({ type: 'ko', side: 1, time: true, clean: true })
  })
  it('banks each Endless knockout before a walk-away and carries only your meter to the next bell', () => {
    const s = fresh()
    const { m, run } = match('endless', s)
    for (const [i, rider] of [0, 1, 3, 4, 5, 6, 2].entries()) {
      expect(m.dev.rider).toBe(rider)
      m.you.meter = 175
      m.dev.meter = fullMeter
      finish(m, 1)
      run(1)
      record(s, m)
      expect(s.endless).toBe(i + 1)
      run(300)
      expect([m.you.meter, m.dev.meter]).toEqual([175, 0])
    }
    expect([m.dev.rider, m.phase]).toEqual([0, 'unleashed'])
  })
  it('ends an Endless double knockout without reviving the player', () => {
    const { m, run } = match('endless')
    m.you.health = m.dev.health = 0
    run(200)
    expect(m).toMatchObject({ stage: 'over', won: false, cleared: 0 })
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

describe('difficulty tiers', () => {
  it.each([
    [0, 'solo', 'squad'],
    [1, 'squad', 'squad'],
    [2, 'unleashed', 'unleashed'],
  ])('tier %i opens %s and follows with %s', (tier, first, second) => {
    const { m, run } = match('versus', fresh(), tier)
    expect(m.phase).toBe(first)
    m.dev.health = 0
    run(320)
    if (tier < 2) expect(m).toMatchObject({ round: 2, phase: second })
    else expect(m).toMatchObject({ stage: 'fight', phase: second, wins: [1, 0] })
  })
  it('lets the boss shrug off one jab mid-rush, but not a heavy', () => {
    const rush = (tier: number, answer: 'jab' | 'heavy', wait: number) => {
      const { m, run, close, seen } = match('versus', fresh(), tier)
      m.phase = 'unleashed'
      close(1.3)
      run(1, idle, press('heavy'))
      run(wait)
      run(1, press(answer))
      run(answer === 'jab' ? 6 : 15)
      return [seen('shrug'), m.dev.pose]
    }
    expect(rush(2, 'jab', 8)).toEqual([1, 'attack'])
    expect(rush(1, 'jab', 8)).toEqual([0, 'hurt'])
    expect(rush(2, 'heavy', 0)).toEqual([0, 'launched'])
  })
  it('lets a second wave stop the rush and a tag break straight through', () => {
    for (const act of ['super', 'assist'] as const) {
      const { m, run, close, seen } = match('versus', fresh(), 2)
      close(1.1)
      m.you.meter = fullMeter
      run(1, press(act))
      run(act === 'assist' ? 9 : m.freeze)
      run(1, idle, press('heavy'))
      run(20)
      expect(seen('shrug')).toBe(act === 'super' ? 1 : 0)
      expect(m.dev.move).toBeNull()
      expect(m.dev.health).toBeLessThan(m.dev.max)
    }
  })
  it('leaves a missed rush open to a jab during recovery', () => {
    const { m, run, close, seen } = match('versus', fresh(), 2)
    close(5)
    run(1, idle, press('heavy'))
    run(27)
    close()
    run(1, press('jab'))
    run(6)
    expect(seen('shrug')).toBe(0)
    expect(m.dev.pose).toBe('hurt')
  })
  it('opens the boss with a Hard win and pays each rung more', () => {
    const s = fresh()
    s.relics[crown] = true
    expect(tiers.map((tier) => tier.locked(s))).toEqual([false, false, true])
    const paid = [0, 1, 2].map((tier) => {
      const { match: m } = startMatch(s, 'versus', tier, 1)
      m.won = true
      return payout(s, m).cred
    })
    expect(paid).toEqual([12, 20, 30])
    expect(tiers[2].locked(s)).toBe(false)
    expect([s.hardWins, s.bossWins]).toEqual([1, 1])
  })
})

describe('practice lab', () => {
  it('never ends, never knocks anyone out and hands the bars back after a string', () => {
    const { m, run, close } = match('lab')
    const { clock } = m
    close()
    run(1, press('heavy'))
    run(12)
    m.dev.health = 3
    run(8)
    expect(m.dev.health).toBe(1)
    expect(m.stage).toBe('fight')
    run(200)
    expect(m).toMatchObject({ stage: 'fight', clock })
    expect(m.dev.health).toBe(m.dev.max)
    expect(m.you.meter).toBe(fullMeter)
  })
  it('resets during a super without carrying hitstop or a buffered attack into the next drill', () => {
    const { m, run, close } = match('lab')
    close()
    run(1, press('jab'))
    run(24)
    run(1, press('super'))
    run(1, press('heavy'))
    expect(m.freeze).toBeGreaterThan(0)
    m.reset()
    expect(m.freeze).toBe(0)
    expect(m.you).toMatchObject({ combo: 0, dealt: 0, flair: 0, want: null, meter: fullMeter })
    expect(m.dev.meter).toBe(0)
    expect(m.best).toBe(1)
    run(1, press('yell'))
    expect(m.you.move?.name).toBe('yell')
  })
  it('gives Dev three jobs: stand, guard and fight back', () => {
    const { match: m, brain, think } = startMatch(fresh(), 'lab', 0, 5)
    while (m.stage !== 'fight') m.step(idle, idle)
    expect(think()).toMatchObject({ guard: false, act: null, move: 0 })
    brain.drill = 1
    expect(think().guard).toBe(true)
    brain.drill = 2
    let busy = false
    for (let t = 0; t < 600; t++) {
      const input = think()
      busy ||= !!input.act || !!input.move
      m.step(idle, input)
    }
    expect(busy).toBe(true)
  })
  it('totals the string it is counting, and pays nothing', () => {
    const s = fresh()
    const { m, run, close } = match('lab', s)
    close()
    for (let i = 0; i < 9; i++) run(4, press('jab'))
    expect(m.best).toBe(3)
    // Jab, cross and hook at 100%, 92% and 84%.
    expect(m.damage).toBeCloseTo(4 + 4 * 0.92 + 7 * 0.84)
    expect(payout(s, m)).toMatchObject({ cred: 0, aura: 0 })
    expect(s).toMatchObject({ bestCombo: 3, bestDamage: 14, cred: 0 })
  })
})

describe('style', () => {
  it('ranks variety over repetition', () => {
    expect([0, 4, 5, 9, 14, 19, 25].map(rankOf)).toEqual([0, 0, 1, 2, 3, 4, 5])
    const { m, run, close } = match('lab')
    close()
    for (let i = 0; i < 9; i++) run(4, press('jab'))
    // Three moves, all different.
    expect([m.you.flair, m.rank]).toEqual([9, 2])
    m.you.comboHold = 0
    run(120)
    m.you.meter = fullMeter
    close(2)
    run(1, press('super'))
    run(150)
    // Nine waves of one move: more hits, no more style than that.
    expect(m.best).toBeGreaterThanOrEqual(8)
    expect(m.you.flair).toBeLessThan(14)
  })
  it('calls a round won untouched clean, and a scratched one not', () => {
    const { m, run, log } = match('finale')
    m.dev.health = 0
    run(320)
    m.you.health -= 1
    m.dev.health = 0
    run(2)
    expect(log.flatMap((e) => (e.type === 'ko' ? [e.clean] : []))).toEqual([true, false])
    expect(m.clean).toBe(1)
  })
})

describe('opponent', () => {
  function winRate(mode: Mode, level: number, player: keyof typeof skills, tier = 0) {
    let wins = 0
    for (let seed = 0; seed < 24; seed++) {
      const s = fresh()
      s.crew.fill(level)
      const { match: m, think } = startMatch(s, mode, tier, seed)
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
    expect(winRate('versus', 0, 'finale', 1)).toBeLessThan(0.2)
  })
  it('rewards training against the same opponents without making the first finale impossible', () => {
    const beginner = winRate('finale', 0, 'finale')
    const veteran = winRate('finale', 10, 'finale')
    expect(beginner).toBeGreaterThan(0)
    expect(veteran).toBeGreaterThan(beginner)
    const s = fresh()
    s.mastery = 6
    const { match: spar } = startMatch(s, 'spar', 0, 32)
    expect(spar.dev.max).toBe(startMatch(fresh(), 'spar', 0, 32).match.dev.max)
  })
  it('plays the same match from the same seed', () => {
    const play = () => {
      const { match: m, think } = startMatch(fresh(), 'finale', 0, 42)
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
    const { match: m } = startMatch(s, 'finale', 0, 1)
    m.won = true
    expect(modes.filter((mode) => mode.locked(s)).map((mode) => mode.mode)).toEqual(['versus', 'endless'])
    const first = payout(s, m)
    expect(first).toMatchObject({ first: true, cred: 100 })
    expect(first.aura).toBeGreaterThan(0)
    expect(s.relics[crown]).toBe(true)
    expect(modes.some((mode) => mode.locked(s))).toBe(false)
    expect(payout(s, m)).toMatchObject({ first: false, cred: 12 })
  })
  it('pays Endless by opponents cleared', () => {
    const s = fresh()
    const { match: m } = startMatch(s, 'endless', 0, 1)
    m.cleared = 6
    expect(payout(s, m).cred).toBe(12)
    expect(s.endless).toBe(6)
  })
  it('keeps a streak from a run nobody finished, and never lowers it', () => {
    const s = fresh()
    const { match: m } = startMatch(s, 'endless', 0, 1)
    m.cleared = 4
    record(s, m)
    expect(s).toMatchObject({ endless: 4, fights: 0, cred: 0 })
    m.cleared = 2
    record(s, m)
    expect(s.endless).toBe(4)
  })
  it('holds Endless level across laps, so a streak always means the same thing', () => {
    const later = { ...fresh(), mastery: 4 }
    const [a, b] = [fresh(), later].map((s) => startMatch(s, 'endless', 0, 1).match)
    expect([b.dev.max, b.foePower]).toEqual([a.dev.max, a.foePower])
    expect(startMatch(later, 'versus', 0, 1).match.dev.max).toBeGreaterThan(startMatch(fresh(), 'versus', 0, 1).match.dev.max)
  })
  it('hands out badges for nothing but bragging', () => {
    const s = fresh()
    const worn = () => badges.filter((badge) => badge.earned(s)).map((badge) => badge.name)
    expect(worn()).toEqual(['Front Crew'])
    const before = loadout(s)
    s.endless = 7
    s.bossWins = 1
    s.cups.fill(3)
    expect(worn()).toEqual(['Front Crew', 'Unbothered', 'Night Shift', 'Gold Standard'])
    s.badge = 6
    expect(loadout(s)).toEqual(before)
    expect(s.cred).toBe(0)
  })
})

describe('mastery card', () => {
  it('changes nothing on a first lap and one thing per lap after that', () => {
    const at = (mastery: number) => loadout({ ...fresh(), mastery })
    expect(at(0)).toMatchObject({ start: 0, rest: 480, perfect: 7, finish: 1 })
    expect(at(1)).toMatchObject({ start: 100, rest: 480, perfect: 7, finish: 1 })
    expect(at(3)).toMatchObject({ start: 100, rest: 360, perfect: 7, finish: 1 })
    expect(at(5)).toMatchObject({ rest: 360, perfect: 10, finish: 1 })
    expect(at(6)).toMatchObject({ start: 100, rest: 360, perfect: 10, finish: 1.15 })
    expect(match('spar', { ...fresh(), mastery: 1 }).m.you.meter).toBe(100)
  })
})

describe('space and recovery', () => {
  it.each([-1, 1] as const)('returns wall push to the attacker and lets a roll switch sides at edge %i', (side) => {
    const { m, run } = match()
    m.dev.x = side * edge
    m.you.x = side * (edge - 0.78)
    run(1, press('jab'))
    run(26)
    expect(Math.abs(m.dev.x - m.you.x)).toBeGreaterThan(1)
    run(1, idle, { ...block, move: side === 1 ? -1 : 1 })
    run(23)
    expect((m.you.x - m.dev.x) * side).toBeGreaterThanOrEqual(0.779)
    expect(Math.abs(m.you.x)).toBeLessThanOrEqual(edge)
  })
  it('holds guard through blockstun, then accepts the buffered counter', () => {
    const { m, close, run } = match()
    close()
    run(12, block)
    run(7, block, press('jab'))
    expect(m.you.stun).toBeGreaterThan(0)
    run(1, press('heavy'))
    run(m.freeze + 2)
    expect(m.you.pose).toBe('guard')
    run(6)
    expect(m.you.move?.name).toBe('heavy')
  })
  it('keeps wake-up protection through the opening waves of a super', () => {
    const { m, close, run } = match()
    close()
    run(1, press('heavy'))
    run(96)
    expect(m.dev.pose).toBe('rise')
    run(13)
    expect(m.dev.pose).toBe('idle')
    const hp = m.dev.health
    m.you.meter = fullMeter
    run(1, press('super'))
    run(m.freeze + 8)
    expect(m.dev.health).toBe(hp)
    run(30)
    expect(m.dev.health).toBeLessThan(hp)
  })
  it('never lets a late projectile reverse a timeout', () => {
    const { m, run, seen } = match()
    m.clock = 22
    m.dev.health = 99
    run(1, idle, press('yell'))
    run(135)
    expect(seen('shout')).toBe(1)
    expect(m.wins).toEqual([1, 0])
    expect(seen('hit')).toBe(0)
  })
})

describe('buffered inputs', () => {
  it('takes a jump at the bell and an air attack in the same tick', () => {
    const { match: m } = startMatch(fresh(), 'spar', 0, 17)
    for (let i = 0; i < opening - 4; i++) m.step(idle, idle)
    m.step({ ...press('jab'), jump: true }, idle)
    for (let i = 0; i < 4; i++) m.step(idle, idle)
    expect(m.you.move?.name).toBe('air')
    expect(m.you.y).toBeGreaterThan(0)
  })
  it('keeps a jump pressed in hitstop for the first actionable tick', () => {
    const { m, run } = match()
    m.freeze = 12
    run(1, { ...idle, jump: true })
    run(12)
    expect(m.you.pose).toBe('jump')
  })
  it.each(['yell', 'assist'] as const)('releases one %s when its cooldown ends', (act) => {
    const { m, run, seen } = match()
    m.you.yellWait = m.you.tagWait = 6
    run(1, press(act))
    run(25)
    expect(seen(act === 'yell' ? 'shout' : 'tag')).toBe(1)
  })
  it('ignores an empty super, then honors a charged one through tag recovery', () => {
    const { m, run, seen } = match()
    run(1, press('super'))
    m.you.meter = fullMeter
    run(3)
    expect(seen('super')).toBe(0)
    run(1, press('assist'))
    run(1, press('super'))
    run(1, press('jab'))
    run(20)
    expect([seen('tag'), seen('super')]).toEqual([1, 1])
    expect(m.partners[0].live).toBe(true)
  })
  it('shows the wind-up before the final rush and the slam before contact', () => {
    const { m, run, seen } = match()
    m.phase = 'unleashed'
    const start = m.dev.x
    run(1, idle, press('heavy'))
    run(13)
    expect(m.dev.x).toBe(start)
    run(7)
    expect(m.dev.x).toBeLessThan(start)
    expect(seen('hit')).toBe(0)
    run(40)
    run(1, idle, press('assist'))
    run(6)
    expect(m.partners[1]).toMatchObject({ live: true, rider: 2, hits: 0 })
    run(16)
    expect(m.you.health).toBe(100)
    run(1)
    expect(m.you.pose).toBe('launched')
  })
})
