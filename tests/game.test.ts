import { describe, expect, it } from 'vitest'
import { achievements, hypePercent } from '../src/data/achievements'
import { journey, spacing, stops } from '../src/route'
import { routes } from '../src/data/economy'
import {
  advance,
  bonus,
  buy,
  clout,
  cost,
  echoWindow,
  fresh,
  goldenEvents,
  mood,
  stamp,
  rates,
  tier,
  transfer,
  volume,
  yell,
} from '../src/game'
import { load } from '../src/save'

describe('Louder and louder', () => {
  it('opens at a murmur, then crosses every reaction threshold', () => {
    const s = fresh()
    expect(volume(s)).toBe(32)
    expect(rates(s)).toEqual({ click: 1, passive: 0 })
    for (let i = 0; i < 8; i++) yell(s, 0)
    expect(buy(s, 0)).toBe(true)
    expect(s.aura).toBeCloseTo(7 * 0.04)
    expect(volume(s)).toBe(40)
    expect(cost(s, 0)).toBe(10)
    expect(buy(s, 1)).toBe(false)
    expect([59, 60, 74, 75, 94, 95, 119, 120, 150, 180].map(tier)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 5, 6])
    s.owned.fill(5)
    expect(volume(s)).toBeGreaterThan(180)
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
    expect([...moods, mood(s)]).toEqual([0, 1, 2, 3, 4, 5])
    expect(s.aura).toBeCloseTo(1 + (s.yells - 1 + 20) * 1.04)
    expect(yell(s, 0).jackpot).toBe(0)
    advance(s, 2.5)
    expect(mood(s)).toBe(0)
  })
  it('pays temporary bonuses only for their active duration', () => {
    const s = fresh()
    s.owned[1] = 1
    bonus(s, 0)
    expect(rates(s)).toEqual({ passive: 14.56, click: 7.28 })
    advance(s, 23)
    expect(s.aura).toBeCloseTo((20 * 14 + 3 * 2) * 1.04)
    expect(bonus(s, 1)).toBeCloseTo(120 * 1.04)
    expect(rates(s)).toEqual({ passive: 2.08, click: 5.2 })
    advance(s, 12)
    expect(rates(s).click).toBe(1.04)
  })
  it('lets rapid taps earn normally between returns, chains to 5× and restarts after a miss', () => {
    const s = fresh(),
      echo = echoWindow(s)
    const call = (time: number) => yell(s, 0, 1, echo.tap(time)).echo
    expect([0, 0.2, 0.41, 0.69, 0.78, 1.4, 2.15, 2.82, 4].map(call)).toEqual([1, 1, 1, 2, 1, 3, 5, 5, 1])
    expect(s.echoes).toBe(4)
    expect(s.bestEcho).toBe(5)
    expect(s.aura).toBeCloseTo(1 + 8 * 1.04 + 5 * 1.08 + 6 * 1.12)
  })
  it('adds a longer return and doubles timed taps with echo upgrades', () => {
    const s = fresh(),
      echo = echoWindow(s)
    s.earned = s.aura = 40000
    echo.tap(0)
    expect(echo.phase(0.97).ready).toBe(false)
    buy(s, 35, true)
    buy(s, 36, true)
    expect(echo.phase(0.97).ready).toBe(true)
    expect(yell(s, 0, 1, echo.tap(0.97)).gain).toBe(4)
  })
  it('cycles past ignored stops and only awards a side-eye jackpot after 2.5 quiet seconds', () => {
    const s = fresh(),
      bus = goldenEvents(s)
    s.aura = 10000
    for (const next of [0, 1]) {
      bus.step(bus.time, false)
      expect(bus.active).toBe(next)
      bus.step(12, false)
      expect(bus.active).toBe(-1)
    }
    bus.step(bus.time, false)
    expect(bus.active).toBe(2)
    expect(bus.step(1.4, false)).toBe(false)
    bus.step(0.3, true)
    expect(bus.step(2, false)).toBe(false)
    expect(bus.step(0.5, false)).toBe(true)
    expect(bonus(s, bus.active)).toBe(1500)
    bus.end()
    expect(s.aura).toBe(11500)
    expect(s.gold).toBe(1)
    expect(s.sneaks).toBe(1)
  })
  it('retains branch choices on transfer and combines them with the new gear', () => {
    const s = fresh()
    expect(stamp(s, 0, 1)).toBe(false)
    for (const route of routes.slice(1)) {
      s.earned = route.cost
      transfer(s)
      stamp(s, s.route - 1, s.route === 1 ? 1 : 2)
    }
    expect(stamp(s, 0, 2)).toBe(false)
    s.owned[1] = 1
    expect(rates(s)).toEqual({ click: 512 * 1.08, passive: 3072 * 1.08 })
    bonus(s, 0)
    expect(s.frenzy).toBe(40)
  })
  it('requires route earnings and retains permanent clout after every reset', () => {
    const s = fresh()
    expect(transfer(s)).toBe(false)
    for (const route of routes.slice(1)) {
      s.owned[9] = 5
      s.bought[0] = true
      s.earned = route.cost
      expect(transfer(s)).toBe(true)
      expect(rates(s)).toEqual({ passive: 0, click: 4 ** s.route * (s.route === 4 ? 1.08 : 1.04) })
      expect(s.aura).toBe(0)
    }
    expect(transfer(s)).toBe(false)
    expect(clout(s)).toBe(256)
  })
})

describe('Ride saves', () => {
  it('migrates a v1 ride with its last shelf item, route, sound choices and active boost intact', () => {
    const bought = Array(35).fill(false)
    bought[34] = true
    const ride = {
      aura: 123,
      earned: 47000,
      total: 700000,
      route: 1,
      yells: 800,
      megas: 17,
      crashes: 9,
      gold: 4,
      peak: 142,
      owned: [1, 2, 0, 0, 0, 0, 0, 0, 0, 30],
      bought,
      damage: 47,
      frenzy: 0,
      surge: 8,
      crash: 0,
      saved: 1000,
      voice: false,
      sfx: true,
      beat: false,
      mute: true,
      resolution: 720,
    }
    const { state } = load(JSON.stringify(ride), 3000)
    const offline = 2 * 4 * (4 + 30 * 2 * 2e9) * 1.28
    expect(state).toMatchObject({
      ...ride,
      version: 6,
      mostGenerators: 32,
      surge: 6,
      aura: ride.aura + offline,
      earned: ride.earned + offline,
      total: ride.total + offline,
      bought: [...bought, false, false, false, false],
    })
    expect(state.perks).toEqual([0, 0, 0, 0])
    expect(load(JSON.stringify(state), 1000).state).toEqual(state)
  })
  it('migrates v2 echo upgrades, clout, perks and mixer before crediting offline frenzy once', () => {
    const s = fresh()
    s.owned[1] = 10
    s.bought[35] = true
    s.bought[38] = true
    const { stamps, lapTime, pull, bass, glance, encore, counters, bestGroove, allProps, purist, ...legacy } = s
    const v2 = {
      ...legacy,
      version: 2,
      mostGenerators: undefined,
      saved: 1000,
      frenzy: 2,
      route: 2,
      levels: [41, 62, 81],
      perks: [2, 2, 0, 0],
      bestEcho: 5,
      echoes: 3,
      sneaks: 1,
      yells: 4,
    }
    const { state, offline, valid } = load(JSON.stringify(v2), 4000)
    expect(valid).toBe(true)
    expect(state).toMatchObject({
      version: 6,
      mostGenerators: 10,
      perks: v2.perks,
      route: 2,
      levels: v2.levels,
      bought: v2.bought,
      frenzy: 0,
      bestEcho: 5,
      sneaks: 1,
    })
    expect(hypePercent(state)).toBe(24)
    expect(offline).toBeCloseTo(20 * 16 * 8 * 1.24 * (7 * 2 + 1))
    expect(load(JSON.stringify({ ...state, saved: 4000 }), 4000).offline).toBe(0)
  })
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
      const { state, valid } = load(raw, Date.now())
      expect(valid).toBe(false)
      expect(state.aura).toBe(0)
      expect(state.owned).toHaveLength(10)
    }
  })
})

describe('Bus Hype', () => {
  it('awards 4% per milestone to taps, passive and linked income exactly once', () => {
    const s = fresh()
    s.owned[1] = 5
    s.bought[37] = true
    expect(yell(s, 0).gain).toBe(6)
    expect(rates(s).click).toBeCloseTo(6 * 1.04)
    expect(yell(s, 0.82).gain).toBeCloseTo(6 * 1.04 * 4)
    expect(hypePercent(s)).toBe(8)
    expect(rates(s).passive).toBeCloseTo(10.8)
    expect(yell(s, 0.82).gain).toBeCloseTo(6 * 1.08 * 4)
    expect(hypePercent(s)).toBe(8)
  })
  it('retains generator records when transferring with an empty new inventory', () => {
    const s = fresh()
    s.aura = s.earned = 1e7
    for (let i = 0; i < 10; i++) buy(s, 0)
    expect(hypePercent(s)).toBe(0)
    for (let i = 0; i < 50; i++) expect(buy(s, 1)).toBe(true)
    expect(hypePercent(s)).toBe(8)
    transfer(s)
    expect(s.owned[1]).toBe(0)
    expect(hypePercent(s)).toBe(12)
    expect(load(JSON.stringify(s), s.saved).state.mostGenerators).toBe(50)
  })
  it('counts every permanent milestone once at full completion', () => {
    const s = {
      ...fresh(),
      counters: 7,
      bestGroove: 8,
      allProps: true,
      purist: true,
      peak: 180,
      gold: 10,
      sneaks: 1,
      bestEcho: 5,
      echoes: 50,
      mostGenerators: 50,
      crashes: 10,
      megas: 25,
      yells: 100,
      route: 4,
    }
    expect(achievements).toHaveLength(24)
    expect(hypePercent(s)).toBe(96)
    expect(rates(s).click).toBeCloseTo(256 * 1.96)
  })
  it('fires only inside the lung sweet spot and honors the capacity upgrade', () => {
    const s = fresh()
    expect([0.719, 0.72, 0.94, 0.941].map((t) => yell(s, t).mega)).toEqual([false, true, true, false])
    s.bought[3] = true
    expect(yell(s, 0.54).mega).toBe(true)
    expect(yell(s, 1).mega).toBe(false)
    expect(s.megas).toBe(3)
  })
})

describe('Campus loop', () => {
  it('brakes, holds the correct stop for boarding, then pulls away without a distance jump', () => {
    const trip = journey(fresh())
    for (let i = 0; i < stops.length; i++) {
      expect(trip.step(i ? 8 : 5)).toBe('bell')
      expect(trip.speed).toBe(1)
      expect(trip.step(1)).toBeUndefined()
      expect(trip.speed).toBe(0.5)
      expect(trip.step(1)).toBe('doors')
      expect(trip.stop).toBe(i)
      expect(trip.speed).toBe(0)
      expect(trip.dip).toBe(1)
      expect(trip.step(1)).toBeUndefined()
      expect(trip.doors).toBe(1)
      expect(trip.distance).toBe((i + 1) * spacing)
      expect(trip.step(1)).toBe('engine')
      expect(trip.distance).toBe((i + 1) * spacing)
      expect(trip.doors).toBe(0)
      expect(trip.stop).toBe((i + 1) % stops.length)
    }
    trip.step(1)
    expect(trip.speed).toBe(0.5)
  })
})
