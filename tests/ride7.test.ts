import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { banter, lines } from '../src/banter'
import { advance, bonus, buy, fresh, goldenEvents, rates, stampCount, transfer, yell } from '../src/game'
import { journey, stops } from '../src/route'
import { load } from '../src/save'

describe('Driver Heat', () => {
  it('climbs through the mirror reactions and pays for one uninterrupted hush', () => {
    const s = fresh()
    const driver = goldenEvents(s)
    driver.step(2, false, 32)
    expect(driver.heat).toBe(0)
    driver.step(2, false, 40)
    expect(driver.heat).toBe(1)
    driver.step(2, false, 60)
    expect(driver.heat).toBe(2)
    driver.step(2, false, 75)
    expect(Math.floor(driver.heat)).toBe(3)
    driver.step(2, false, 75)
    expect(driver.active).toBe(2)
    expect(driver.step(2.4, false)).toBe(false)
    driver.step(0.1, true)
    expect(driver.step(2.4, false)).toBe(false)
    expect(driver.step(0.1, false)).toBe(true)
    expect(bonus(s, driver.active)).toBe(30)
    driver.end()
    expect(s).toMatchObject({ aura: 30, total: 30, sneaks: 1, glance: 45 })
    driver.step(7, false, 95)
    expect(driver.active).toBe(-1)
  })
  it('keeps every yell and the next scheduled event if the driver is ignored', () => {
    const s = fresh()
    const driver = goldenEvents(s)
    driver.step(7, false, 95)
    expect(driver.active).toBe(2)
    const { gain } = yell(s, 0)
    driver.step(6, true, 95)
    expect(driver.active).toBe(-1)
    expect(s).toMatchObject({ aura: gain, earned: gain, yells: 1, sneaks: 0, gold: 0 })
    driver.step(driver.time, false, 95)
    expect(driver.active).toBe(0)
  })
  it('leaves a live golden cord alone even at full volume', () => {
    const driver = goldenEvents(fresh())
    driver.step(18, false, 32)
    driver.step(8, false, 180)
    expect(driver.active).toBe(0)
  })
})

describe('Route Stamps', () => {
  it('prints each stop once, speaks eight distinct lines and keeps the ticket on transfer', () => {
    const s = fresh()
    const trip = journey(s)
    const speech = banter()
    const quips = new Set<string>()
    trip.step(5)
    expect(s.stamps).toBe(0)
    for (let leg = 0; leg < stops.length * 2; leg++) {
      expect(trip.step(2)).toBe('doors')
      speech.arrive(trip.stop)
      quips.add(lines[speech.back.rider][speech.back.line])
      expect(stampCount(s)).toBe(Math.min(8, leg + 1))
      expect(rates(s).click).toBeCloseTo(1 + Math.min(8, leg + 1) / 100)
      speech.step(10)
      trip.step(2)
      trip.step(8)
    }
    expect(quips.size).toBe(8)
    s.earned = 200000
    expect(transfer(s)).toBe(true)
    expect(s.stamps).toBe(255)
    expect(rates(s).click).toBeCloseTo(4 * 1.04 * 1.08)
  })
  it('applies the same stamp bonus online and offline without crediting missed stops', () => {
    const s = fresh()
    s.aura = 24
    buy(s, 1)
    journey(s).step(7)
    expect(s.stamps).toBe(1)
    const restored = load(JSON.stringify(s), s.saved + 120000)
    advance(s, 120)
    expect(restored.state).toEqual(s)
    expect(restored.offline).toBeCloseTo(240 * 1.01)
    expect(restored.state.stamps).toBe(1)
  })
  it('rejects imported stamps for stops outside the route', () => {
    const s = fresh()
    expect(load(JSON.stringify({ ...s, stamps: 256 }), s.saved).valid).toBe(false)
  })
})

it('restores the complete Stats export captured on v6 after 15 yells and buying Cupped Hands', () => {
  const raw = readFileSync(new URL('./fixtures/v6.json', import.meta.url), 'utf8')
  const original = JSON.parse(raw)
  const { valid, state } = load(raw, original.saved)
  expect(valid).toBe(true)
  expect(state).toEqual({ ...original, version: 6, stamps: 0 })
  expect(load(JSON.stringify(state), state.saved).state).toEqual(state)
})
