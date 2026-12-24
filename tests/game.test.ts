import { describe, expect, it } from 'vitest'
import { routes } from '../src/data/economy'
import { advance, bonus, buy, clout, cost, fresh, mood, rates, tier, transfer, volume, yell } from '../src/game'
import { load } from '../src/save'

describe('Louder and louder', () => {
  it('opens at a murmur, then crosses every reaction threshold', () => {
    const s = fresh()
    expect(volume(s)).toBe(32)
    expect(rates(s)).toEqual({ click: 1, passive: 0 })
    for (let i = 0; i < 8; i++) yell(s, 0)
    expect(buy(s, 0)).toBe(true)
    expect(s.aura).toBe(0)
    expect(volume(s)).toBe(40)
    expect(cost(s, 0)).toBe(10)
    expect(buy(s, 1)).toBe(false)
    expect([54, 55, 74, 75, 94, 95, 114, 115, 150].map(tier)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 5])
    s.owned.fill(4)
    expect(volume(s)).toBeGreaterThan(150)
  })
  it('doubles individual tiers and applies passive synergies once', () => {
    const s = fresh()
    s.aura = s.earned = 4000
    expect(buy(s, 6, true)).toBe(false)
    for (let i = 0; i < 5; i++) buy(s, 1)
    expect(buy(s, 6, true)).toBe(true)
    expect(buy(s, 6, true)).toBe(false)
    buy(s, 2)
    buy(s, 2, true)
    buy(s, 0, true)
    expect(rates(s)).toEqual({ click: 9, passive: 32 })
    const before = s.aura
    advance(s, 1.5)
    expect(s.aura - before).toBe(48)
  })
  it('uses the sweet spot, lens and lungs to change crits and damage', () => {
    const s = fresh()
    expect(yell(s, 0.6).power).toBe(1)
    const normal = s.damage
    expect(yell(s, 0.8).power).toBe(4)
    expect(s.damage).toBeGreaterThan(normal * 4)
    s.owned[3] = 1
    expect(yell(s, 0, 0.01).power).toBe(2)
    s.bought[3] = true
    expect(yell(s, 0.9).power).toBe(8)
  })
  it('pays one jackpot per crash and returns to an unbothered Dev', () => {
    const s = fresh()
    const moods = new Set<number>()
    while (s.yells < 100 && s.crashes === 0) {
      moods.add(mood(s))
      yell(s, 0)
    }
    expect([...moods, mood(s)]).toEqual([0, 1, 2, 3, 4])
    expect(s.aura).toBe(s.yells + 20)
    expect(yell(s, 0).jackpot).toBe(0)
    advance(s, 2.5)
    expect(mood(s)).toBe(0)
  })
  it('pays temporary bonuses only for their active duration', () => {
    const s = fresh()
    s.owned[1] = 1
    bonus(s, 0)
    expect(rates(s)).toEqual({ passive: 14, click: 7 })
    advance(s, 18)
    expect(s.aura).toBe(216)
    bonus(s, 1)
    expect(volume(s)).toBe(60)
    expect(bonus(s, 2)).toBe(120)
    advance(s, 20)
    expect(volume(s)).toBe(35)
  })
  it('requires route earnings and retains permanent clout after every reset', () => {
    const s = fresh()
    expect(transfer(s)).toBe(false)
    for (const route of routes.slice(1)) {
      s.owned[9] = 5
      s.bought[0] = true
      s.earned = route.cost
      expect(transfer(s)).toBe(true)
      expect(rates(s)).toEqual({ passive: 0, click: 4 ** s.route })
      expect(s.aura).toBe(0)
    }
    expect(transfer(s)).toBe(false)
    expect(clout(s)).toBe(256)
  })
})

describe('Ride saves', () => {
  it('restores purchases and limits offline earnings to eight hours', () => {
    const s = fresh()
    s.owned[1] = 2
    s.voice = false
    const result = load(JSON.stringify(s), s.saved + 12 * 3600_000)
    expect(result.offline).toBe(4 * 8 * 3600)
    expect(result.state.voice).toBe(false)
    expect(result.state.owned).toEqual(s.owned)
  })
  it('discards truncated JSON and mismatched inventories', () => {
    for (const raw of ['{"route":', JSON.stringify({ ...fresh(), owned: [1], aura: 600 })]) {
      const { state } = load(raw, Date.now())
      expect(state.aura).toBe(0)
      expect(state.owned).toHaveLength(10)
    }
  })
})
