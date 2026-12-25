import { describe, expect, it } from 'vitest'
import { banter, lines } from '../src/banter'
import { advance, bonus, fresh, goldenEvents, playToy, rates, yell } from '../src/game'
import { journey, stops } from '../src/route'
import { load } from '../src/save'

describe('Full-bus Encore', () => {
  it('starts at the eighth door opening, lasts ten seconds and repeats next lap', () => {
    const s = fresh()
    const trip = journey(s)
    for (let loop = 0; loop < 2; loop++) {
      for (let i = 0; i < stops.length; i++) {
        expect(s.encore).toBe(0)
        trip.step(loop || i ? 8 : 5)
        expect(trip.step(2)).toBe('doors')
        if (i === stops.length - 1) {
          expect(s.encore).toBe(10)
          advance(s, 9.9)
          expect(s.encore).toBeCloseTo(0.1)
          advance(s, 0.1)
        }
        trip.step(2)
      }
    }
  })
  it('doubles timed echoes alongside existing perks without inflating the chain record', () => {
    const s = fresh()
    s.encore = 10
    s.perks[2] = 1
    s.bought[36] = true
    expect(yell(s, 0).gain).toBe(1)
    const click = rates(s).click
    s.damage = 99
    const hit = yell(s, 0, 1, 5)
    expect(hit.echo).toBe(10)
    expect(hit.gain).toBe(40 * click)
    expect(hit.jackpot).toBe(20 * click)
    expect(s.bestEcho).toBe(5)
    advance(s, 10)
    expect(yell(s, 0, 1, 3).gain).toBe(12 * rates(s).click)
  })
  it('migrates a v3 export, saves mid-lap and resumes without replaying Encore', () => {
    const s = fresh()
    s.owned[4] = 3
    s.mostGenerators = 44
    s.peak = 182
    s.levels = [61, 77, 0]
    const { stamps, lapTime, pull, bass, glance, encore, counters, bestGroove, allProps, purist, ...v3 } = s
    const loaded = load(JSON.stringify({ ...v3, version: 3 }), s.saved)
    expect(loaded.valid).toBe(true)
    expect(loaded.state).toEqual(s)
    const ride = loaded.state
    ride.lapTime = 93.5
    journey(ride).step(0.5)
    playToy(ride, 'speaker', goldenEvents(ride))
    const exported = JSON.stringify(ride)
    expect(load(exported, s.saved).state).toEqual(ride)
    const { state } = load(exported, s.saved + 6000)
    expect(journey(state).stop).toBe(7)
    expect(state.encore).toBe(4)
    expect(state.bass).toBe(2)
    expect(state.aura).toBe(6 * rates(ride).passive)
  })
})

describe('Aisle toys', () => {
  it('pays a cord pull once per cooldown and always honors a golden pull', () => {
    const s = fresh(),
      event = goldenEvents(s)
    expect(playToy(s, 'cord', event)).toBe(5)
    expect(playToy(s, 'cord', event)).toBeUndefined()
    advance(s, 3)
    playToy(s, 'cord', event)
    expect(s.aura).toBe(10)
    event.step(18, false)
    expect(playToy(s, 'cord', event)).toBe('gold')
    bonus(s, event.active)
    expect(s.frenzy).toBe(20)
    expect(s.yells).toBe(0)
  })
  it('gates bass behind ownership and separates boost duration from cooldown', () => {
    const s = fresh(),
      event = goldenEvents(s)
    expect(playToy(s, 'speaker', event)).toBeUndefined()
    s.owned[4] = 1
    expect(playToy(s, 'speaker', event)).toBe('bass')
    expect(rates(s).click).toBe(2)
    advance(s, 4)
    expect(rates(s).click).toBe(1)
    expect(playToy(s, 'speaker', event)).toBeUndefined()
    advance(s, 4)
    expect(playToy(s, 'speaker', event)).toBe('bass')
  })
  it('makes the driver check for silence without replacing another event', () => {
    const s = fresh()
    s.gold = 1
    const event = goldenEvents(s)
    event.step(18, false)
    expect(playToy(s, 'mirror', event)).toBeUndefined()
    expect(event.active).toBe(1)
    event.end()
    expect(playToy(s, 'mirror', event)).toBe('quiet')
    expect(event.step(2.5, false)).toBe(true)
    bonus(s, event.active)
    event.end()
    expect(s.sneaks).toBe(1)
    expect(playToy(s, 'mirror', event)).toBeUndefined()
    advance(s, 45)
    expect(playToy(s, 'mirror', event)).toBe('quiet')
  })
})

it('trades crew lines and reacts to a tier, overcharge, echo and composure break', () => {
  const speech = banter(),
    s = fresh()
  speech.tier(1)
  expect(lines[speech.back.rider][speech.back.line]).toContain('22')
  speech.step(2)
  speech.call(yell(s, 0.8))
  expect(speech.back.rider).toBe(2)
  expect(speech.front.rider).toBe(7)
  speech.step(0.65)
  speech.call(yell(s, 0, 1, 3))
  expect(speech.front.rider).toBe(8)
  expect(speech.front.line).toBe(1)
  s.damage = 99
  speech.call(yell(s, 0))
  speech.call(yell(s, 0.8))
  expect(speech.back.rider).toBe(0)
  speech.step(2.5)
  expect(speech.back.time).toBeLessThan(0)
})
