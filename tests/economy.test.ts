import { describe, expect, it } from 'vitest'
import { achievements, settle } from '../src/data/achievements'
import { boosts, fmt, gear, pass, routes, tuning } from '../src/data/economy'
import { tree } from '../src/data/tree'
import {
  advance, buyBoost, buyGear, cloutFor, cost, crown, finaleOpen, fresh, hypePercent, lineBonus, link, newGamePlus, passCost, punch,
  quote, rates, ready, resting, tier, tiers, transfer, tune, tuneCost, volume, yell,
} from '../src/game'
import { playthrough } from './pace'

describe('sixteen rungs', () => {
  it('climbs from 10 Aura to a septillion with 1.18 to 1.20 growth', () => {
    expect(gear).toHaveLength(16)
    expect([gear[0].cost, gear[15].cost]).toEqual([10, 1e24])
    for (const { growth } of gear) {
      expect(growth).toBeGreaterThanOrEqual(1.18)
      expect(growth).toBeLessThanOrEqual(1.2)
    }
    expect(gear.length * tuning.length + boosts.length + tree.length).toBeGreaterThanOrEqual(70)
  })
  it('bills a bulk order exactly what the single copies would cost', () => {
    const s = fresh()
    let singles = 0
    for (let i = 0; i < 25; i++) singles += cost(s, 1, i)
    expect(quote(s, 1, 25)).toEqual({ price: singles, count: 25 })
    s.aura = singles + 5
    expect(quote(s, 1, 'max').count).toBe(25)
    expect(buyGear(s, 1, 'max')).toBe(true)
    expect(s.owned[1]).toBe(25)
    expect(s.aura).toBe(5)
    expect(buyGear(s, 1, 10)).toBe(false)
  })
  it('doubles one item per tuning step and only once enough are owned', () => {
    const s = fresh()
    s.owned[1] = 4
    s.aura = 1e6
    expect(tune(s, 1)).toBe(false)
    s.owned[1] = 5
    const before = rates(s).passive
    const price = tuneCost(s, 1)
    expect(tune(s, 1)).toBe(true)
    expect(s.aura).toBe(1e6 - price)
    expect(rates(s).passive).toBeCloseTo(before * 2)
    expect(tune(s, 1)).toBe(false)
  })
  it('steps the linked share 5, 12, 22 percent and never past it', () => {
    const s = fresh()
    const steps = [link(s)]
    for (const i of [2, 4, 7]) {
      s.boosts[i] = true
      steps.push(link(s))
    }
    expect(steps).toEqual([0, 0.05, 0.12, 0.22])
  })
  it('caps what stacked multipliers can pull out of the passive bus with one tap', () => {
    const s = fresh()
    s.owned[15] = 100
    s.boosts.fill(true)
    s.tree.fill(true)
    s.storm = 10
    s.bass = 8
    const { passive } = resting(s)
    expect(yell(s, 0.9, 0, 7, 8).gain).toBeLessThan(passive * 0.22 * 10 * 1.01)
  })
})

describe('loudness', () => {
  it('has twelve tiers from a murmur to past 300 dB', () => {
    expect(tiers).toHaveLength(12)
    expect(tier(32)).toBe(0)
    expect(tier(299)).toBe(10)
    expect(tier(300)).toBe(11)
  })
  it('cannot reach the top on gear alone', () => {
    const s = fresh()
    s.yells = 1e6
    s.owned.fill(60)
    expect(tier(volume(s))).toBeLessThan(8)
    s.route = 9
    s.crew.fill(10)
    s.tree.fill(true)
    s.relics.fill(true)
    s.boosts[1] = true
    s.owned.fill(130)
    expect(tier(volume(s))).toBe(11)
  })
})

describe('three currencies', () => {
  it('needs the fare and the boss before a transfer, then banks cube-root Clout', () => {
    const s = fresh()
    s.earned = s.aura = 8e9
    expect(ready(s)).toBe(false)
    expect(transfer(s)).toBe(false)
    s.beaten = true
    s.cred = 41
    s.owned[3] = 9
    expect(transfer(s)).toBe(true)
    expect(s).toMatchObject({ route: 1, aura: 0, earned: 0, beaten: false, cred: 41 })
    expect(s.clout).toBe(Math.floor(Math.cbrt(8e9 / 2e4)))
    expect(s.owned.every((n) => n === 0)).toBe(true)
  })
  it('makes eight times the Aura worth twice the Clout', () => {
    expect(cloutFor(8 * 2e13) / cloutFor(2e13)).toBeCloseTo(2, 1)
  })
  it('quadruples each pass level and stops at the printed limit', () => {
    const s = fresh()
    s.clout = 1e9
    expect(passCost(s, 7)).toBe(40)
    for (let i = 0; i < pass[7].max; i++) expect(punch(s, 7)).toBe(true)
    expect(passCost(s, 7)).toBe(40 * 4 ** pass[7].max)
    expect(punch(s, 7)).toBe(false)
    s.earned = routes[0].fare
    s.beaten = true
    transfer(s)
    expect(s.owned.slice(0, 5)).toEqual([15, 15, 15, 15, 0])
  })
  it('pays Street Cred once per honor and keeps the hype forever', () => {
    const s = fresh()
    expect(achievements.length).toBeGreaterThanOrEqual(50)
    yell(s, 0)
    expect(settle(s)).toBe(1)
    expect(settle(s)).toBe(0)
    expect(s.cred).toBe(2)
    expect(hypePercent(s)).toBe(2)
  })
  it('opens New Game+ only with the crown, and doubles the next campaign', () => {
    const s = fresh()
    s.route = 9
    s.earned = routes[9].fare
    s.beaten = true
    expect(finaleOpen(s)).toBe(true)
    expect(newGamePlus(s)).toBe(false)
    s.relics[crown] = true
    expect(newGamePlus(s)).toBe(true)
    expect(s).toMatchObject({ route: 0, mastery: 1 })
    expect(rates(s).click).toBe(4)
  })
  it('quotes the same line multiplier the crew earns with the crown across six laps', () => {
    const s = fresh()
    s.relics[crown] = true
    for (let lap = 0; lap <= 6; lap++) {
      s.route = 9
      expect(lineBonus(s, 9)).toBe(1024 * 2 ** lap)
      expect(rates(s).click).toBe(lineBonus(s, 9) * (lap >= 2 ? 4 : 1) * (lap >= 4 ? 9 : 1))
      s.beaten = true
      s.earned = routes[9].fare
      expect(newGamePlus(s)).toBe(true)
    }
  })
  it('carries upgrades and gear over only once the Mastery card says so', () => {
    const after = (mastery: number) => {
      const s = { ...fresh(), mastery, earned: routes[0].fare, beaten: true }
      s.boosts.fill(true)
      expect(transfer(s)).toBe(true)
      return [s.boosts.filter(Boolean).length, s.owned[0], s.owned[4]]
    }
    expect([0, 1, 2, 3, 4].map(after)).toEqual([[0, 0, 0], [0, 0, 0], [2, 0, 0], [2, 0, 0], [2, 4, 0]])
  })
})

describe('timers', () => {
  it('pays frenzy only for the seconds it was live', () => {
    const s = fresh()
    s.owned[1] = 10
    s.frenzy = 2
    advance(s, 5)
    expect(s.earned).toBeCloseTo(12 * 5 + 12 * 6 * 2)
    expect(s.frenzy).toBe(0)
  })
  it('pauses passive Aura on a Silent Ride without touching the bank', () => {
    const s = fresh()
    s.owned[1] = 10
    s.aura = 500
    s.silent = 12
    advance(s, 12)
    expect(s.aura).toBe(500)
    advance(s, 1)
    expect(s.aura).toBeCloseTo(512)
  })
  it('buys a boost only once the ride has earned half its price', () => {
    const s = fresh()
    s.aura = 300
    expect(buyBoost(s, 0)).toBe(false)
    s.earned = 125
    expect(buyBoost(s, 0)).toBe(true)
    expect(rates(s).click).toBe(2)
  })
  it('reads out numbers past an octillion', () => {
    expect([999, 1500, 2.5e15, 6e25, 4e33].map(fmt)).toEqual(['999', '1.5K', '2.5Qa', '60Sp', '4.00e33'])
  })
})

describe('pacing', () => {
  it('gives a strong, perfect player a campaign of several hours', () => {
    const { hours, lines, s } = playthrough(8)
    expect(hours).toBeGreaterThan(3)
    expect(hours).toBeLessThan(6)
    expect(lines).toHaveLength(10)
    for (const { minutes } of lines) {
      expect(minutes).toBeGreaterThan(5)
      expect(minutes).toBeLessThan(60)
    }
    // The whole ladder only opens on the last line, and nobody hits 300 dB in Act I.
    expect(lines[0].types).toBeLessThan(8)
    expect(lines[3].db).toBeLessThan(235)
    expect(lines[9].types).toBe(16)
    expect(volume(s)).toBeGreaterThanOrEqual(300)
  })
  it('takes a relaxed player longer, not forever', () => {
    const { hours } = playthrough(12, 1)
    expect(hours).toBeGreaterThan(5)
    expect(hours).toBeLessThan(10)
  })
})
