import { describe, expect, it } from 'vitest'
import { banter, lines } from '../src/banter'
import { counterplay, grooveChain, onBeat, type Action } from '../src/counterplay'
import { achievements, hypePercent } from '../src/data/achievements'
import { gear } from '../src/data/economy'
import { buy, fresh, quote, rates, saveKey, transfer, yell } from '../src/game'
import { journey } from '../src/route'
import { load } from '../src/save'

describe('Dev’s counter-tactics', () => {
  it('waits for 60 dB, gives eight seconds to respond and rotates harmlessly after misses', () => {
    const s = fresh()
    const before = structuredClone(s)
    const duel = counterplay(s)
    duel.step(40, 59)
    expect(duel.active).toBe(-1)
    for (const move of [0, 1, 2, 0]) {
      duel.step(duel.time, 60)
      expect(duel.active).toBe(move)
      duel.step(7.9, 60)
      expect(duel.active).toBe(move)
      duel.step(0.1, 60)
      expect(duel.active).toBe(-1)
    }
    expect(s).toEqual(before)
  })

  const tap = { mega: false, echo: 1, groove: 0 }
  const counters: [string, number, Action[], Action[], number, number, string][] = [
    [
      'ANC',
      0,
      [
        { ...tap, mega: true },
        { ...tap, echo: 2 },
      ],
      [tap, 'dev', 'cord'],
      12,
      25,
      'ANC SHATTERED!',
    ],
    [
      'Fake call',
      1,
      ['dev', { ...tap, groove: 2 }],
      [tap, 'mirror', { ...tap, echo: 5 }],
      15,
      40,
      "SCREEN'S OFF!!",
    ],
    [
      'Duck',
      3,
      ['speaker', 'cord', { ...tap, echo: 3 }],
      ['dev', { ...tap, echo: 2 }],
      18,
      30,
      'WE STILL SEE YOU!',
    ],
  ]
  it.each(counters)(
    '%s only pays once for a valid move and protects the punchline',
    (_, prior, wins, misses, factor, damage, line) => {
      for (const action of wins) {
        const s = fresh()
        s.counters = prior
        s.owned[0] = 4
        const duel = counterplay(s)
        const speech = banter()
        duel.step(4, 75)
        const move = duel.active
        speech.defend(move)
        for (const miss of misses) expect(duel.tryBreak(miss)).toBeUndefined()
        expect(s.aura).toBe(0)
        const burst = factor * rates(s).click
        expect(duel.tryBreak(action)).toEqual({ move, burst, jackpot: 0 })
        expect(duel.tryBreak(action)).toBeUndefined()
        expect(s).toMatchObject({
          damage,
          aura: burst,
          total: burst,
          earned: burst,
          counters: prior | (1 << move),
        })
        speech.breakMove(move)
        speech.call(yell(s, 0.83))
        expect(lines[speech.back.rider][speech.back.line]).toBe(line)
        expect(achievements[18 + move].earned(s)).toBe(true)
      }
    },
  )

  it('cashes out a composure break on a Dev tap without charging a yell', () => {
    const s = fresh()
    s.counters = 1
    s.damage = 64
    s.owned[1] = 1
    const { passive, click } = rates(s)
    const duel = counterplay(s)
    duel.step(4, 60)
    const jackpot = 20 * click + 16 * passive
    expect(duel.tryBreak('dev')?.jackpot).toBe(jackpot)
    expect(s).toMatchObject({ damage: 0, crashes: 1, yells: 0, aura: 15 * click + jackpot })
  })

  it('retires a defense when a transfer drops the cabin below the unlock tier', () => {
    const duel = counterplay(fresh())
    duel.step(4, 90)
    duel.step(0, 32)
    expect(duel.tryBreak({ ...tap, mega: true })).toBeUndefined()
    expect(duel.active).toBe(-1)
  })
})

describe('Groove', () => {
  it('allows 90 ms on both sides of a beat, including the loop seam', () => {
    expect([0, 0.18, 0.181, 0.5, 0.819, 0.821, 39.99, 40.06].map(onBeat)).toEqual([
      true,
      true,
      false,
      false,
      false,
      true,
      true,
      true,
    ])
  })
  it('pays fast taps and counts each consecutive beat just once', () => {
    const s = fresh(),
      groove = grooveChain()
    const hits = [0, 0.04, 0.49, 1, 2, 3, 4, 5, 6, 7, 9].map(groove)
    expect(hits).toEqual([1, 1, 0, 2, 3, 4, 5, 6, 7, 8, 1])
    for (const hit of hits) {
      const click = rates(s).click
      expect(yell(s, 0, 1, 1, hit).gain).toBe(click * (hit ? 1.5 : 1))
    }
    expect(s.yells).toBe(hits.length)
    expect(s.bestGroove).toBe(8)
    expect(hypePercent(s)).toBe(8)
  })
  it('multiplies overcharge and Encore echoes while leaving the jackpot alone', () => {
    const s = fresh()
    s.damage = 99
    s.encore = 8
    expect(yell(s, 0.8, 1, 3, 1)).toMatchObject({ gain: 4 * 6 * 1.5, jackpot: 20 })
  })
})

describe('Bulk gear', () => {
  it('charges exactly ten successive rounded prices for every gear type, including existing copies', () => {
    for (let i = 0; i < gear.length; i++) {
      const s = fresh()
      s.owned[i] = 13
      const prices = Array.from({ length: 10 }, (_, j) => Math.ceil(gear[i].cost * 1.16 ** (13 + j)))
      const price = prices.reduce((a, b) => a + b)
      expect(quote(s, i, 10)).toEqual({ price, count: 10 })
      s.aura = price - 0.25
      expect(buy(s, i, false, 10)).toBe(false)
      expect(s.owned[i]).toBe(13)
      expect(quote(s, i, 'max')).toEqual({ count: 9, price: price - prices[9] })
      s.aura = price
      expect(quote(s, i, 'max')).toEqual({ count: 10, price })
      expect(buy(s, i, false, 10)).toBe(true)
      expect(s.owned[i]).toBe(23)
      expect(s.aura).toBe(0)
    }
  })
  it('spends Max atomically, retains fractional Aura and leaves upgrades single-use', () => {
    const s = fresh()
    s.earned = s.aura = 1000.75
    expect(buy(s, 0, false, 'max')).toBe(true)
    expect(s.owned[0]).toBe(20)
    expect(s.aura).toBe(68.75)
    expect(buy(s, 0, false, 'max')).toBe(false)
    expect(buy(s, 0, true, 'max')).toBe(true)
    expect(s.aura).toBe(3.75)
    expect(s.earned).toBe(1000.75)
    expect(s.total).toBe(0)
  })
})

describe('v5 saves', () => {
  it('upgrades the v4 inventory, route, active toys and achievements in place', () => {
    const { stamps, counters, purist, allProps, bestGroove, ...legacy } = fresh()
    legacy.owned.fill(1)
    legacy.bought[38] = true
    legacy.perks[0] = 2
    const v4 = {
      ...legacy,
      version: 4,
      route: 1,
      lapTime: 42,
      bass: 5,
      pull: 2,
      peak: 182,
      bestEcho: 5,
      resolution: 720,
    }
    const { state, valid } = load(JSON.stringify(v4), v4.saved)
    expect(saveKey).toBe('fuhdev.ride.v1')
    expect(valid).toBe(true)
    expect(state).toMatchObject({
      ...v4,
      version: 6,
      mostGenerators: 9,
      counters: 0,
      allProps: true,
      bestGroove: 0,
      purist: false,
    })
    expect(hypePercent(state)).toBe(28)
  })
  it.each([320, 480, 720])('restores %ip along with trophies after a transfer', (resolution) => {
    const s = fresh()
    s.resolution = resolution
    s.owned.fill(1)
    s.owned[0] = 0
    s.earned = s.aura = 300000
    buy(s, 0)
    s.counters = 7
    yell(s, 0, 1, 1, 9)
    transfer(s)
    const loaded = load(JSON.stringify(s), s.saved)
    expect(loaded.valid).toBe(true)
    expect(loaded.state).toEqual(s)
    expect(achievements.slice(18).map((a) => a.earned(loaded.state))).toEqual([
      true,
      true,
      true,
      true,
      true,
      resolution === 320,
    ])
  })
  it('rejects an unknown preset or a corrupt trophy mask on import', () => {
    const s = fresh()
    for (const patch of [{ resolution: 360 }, { counters: 8 }, { counters: 1.5 }])
      expect(load(JSON.stringify({ ...s, ...patch }), s.saved).valid).toBe(false)
  })
})

it('passes the other 22 once per lap on the County Market approach', () => {
  const trip = journey(fresh())
  for (let lap = 0; lap < 2; lap++) {
    let passes = 0
    for (let i = 0; i < 96; i++) {
      const before = trip.inbound
      trip.step(1)
      if (before < 0 && trip.inbound >= 0) {
        expect(trip.stop).toBe(3)
        passes++
      }
    }
    expect(passes).toBe(1)
  }
})
