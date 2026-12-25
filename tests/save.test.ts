import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fresh, rates } from '../src/game'
import { activeSlot, load, parse, readSlot, restore, save, saveKey, switchSlot, useSlot } from '../src/save'

const fixture = (name: string) => readFileSync(new URL('fixtures/' + name, import.meta.url), 'utf8')
const json = (name: string) => JSON.parse(fixture(name))

describe('older rides', () => {
  it('moves a real v7 ride onto the 2.0 pass, shelf and slots', () => {
    const old = json('v7.json')
    const { state, valid } = load(fixture('v7.json'), old.saved)
    expect(valid).toBe(true)
    expect(state).toMatchObject({
      version: 8,
      route: 3,
      aura: old.aura,
      total: old.total,
      yells: old.yells,
      stamps: 3,
      counters: 3,
      mastery: 0,
      intro: false,
      stars: [1, 1, 1, 0, 0, 0, 0, 0, 0, 0],
    })
    expect(state.owned).toEqual([...old.owned, 0, 0, 0, 0, 0, 0])
    expect(state.tuned.slice(0, 7)).toEqual([1, 1, 1, 1, 1, 1, 0])
    expect(state.boosts).toEqual([true, true, true, true, true, true, true, true, true])
    // [2, 1, 2, 0]: More Seats, Deep Breath, Golden Ticket.
    expect(state.pass).toEqual([0, 1, 1, 0, 0, 1, 0, 0])
    expect(state.clout).toBeGreaterThan(0)
    expect(rates(state).passive).toBeGreaterThan(0)
  })
  it('rejects an unknown schema even when it has a legacy shape', () => {
    expect(parse(JSON.stringify({ ...json('v7.json'), version: 99 }))).toBeUndefined()
  })
  it('reads the v6 fixture', () => {
    const { state, valid } = load(fixture('v6.json'), 0)
    expect(valid).toBe(true)
    expect(state).toMatchObject({ yells: 15, mute: true, peak: 42 })
    expect(state.owned[0]).toBe(1)
  })
  it('walks every schema from v1 up through the same door', () => {
    const v6 = json('v6.json')
    const drop = (from: object, ...keys: string[]) => Object.fromEntries(Object.entries(from).filter(([k]) => !keys.includes(k)))
    const v4 = { ...drop(v6, 'counters', 'bestGroove', 'allProps', 'purist'), version: 4 }
    const v3 = { ...drop(v4, 'lapTime', 'encore', 'pull', 'bass', 'glance'), version: 3 }
    const v2 = { ...drop(v3, 'mostGenerators'), version: 2 }
    const v1 = { ...drop(v2, 'version', 'echoes', 'bestEcho', 'sneaks', 'perks', 'levels', 'storm'), bought: v6.bought.slice(0, 35) }
    for (const old of [v1, { ...v1, version: 1 }, v2, v3, v4, v6, json('v7.json')]) {
      const { state, valid } = load(JSON.stringify(old), 0)
      expect(valid).toBe(true)
      expect(state).toMatchObject({ yells: old.yells, total: old.total, version: 8 })
      expect(parse(JSON.stringify(state))).toEqual(state)
    }
  })
  it.each(['v2.0.json', 'v2.1.json'])('carries every field of a real %s ride across untouched', (name) => {
    const old = json(name)
    const { state, valid } = load(fixture(name), old.saved)
    expect(valid).toBe(true)
    expect(state).toEqual({
      ...old, version: 8, cups: [1, 1, 1, 0, 0, 0], bestDamage: 0, bestRank: 0, clean: 0, bossWins: 0, badge: 0,
    })
    expect(parse(JSON.stringify(state))).toEqual(state)
  })
  it('round-trips a 2.2 ride and pays at most eight hours offline', () => {
    const s = fresh()
    s.owned[1] = 5
    const { state, seconds, offline } = load(JSON.stringify(s), s.saved + 20 * 3600e3)
    expect(seconds).toBe(8 * 3600)
    expect(offline).toBeCloseTo(6 * 8 * 3600)
    expect(parse(JSON.stringify(state))).toEqual(state)
  })
  it.each([
    null,
    '',
    '{"route":',
    '[]',
    '7',
    JSON.stringify({ ...fresh(), aura: -1 }),
    JSON.stringify({ ...fresh(), owned: [1] }),
    JSON.stringify({ ...fresh(), roles: [0, 0, 1, 2] }),
    JSON.stringify({ ...fresh(), loadout: [5, -1, -1, -1] }),
    JSON.stringify({ ...fresh(), resolution: 99 }),
    JSON.stringify({ ...fresh(), version: 99 }),
    JSON.stringify({ ...fresh(), badge: 99 }),
    JSON.stringify({ ...fresh(), cups: [4, 0, 0, 0, 0, 0] }),
    '{"version":7}',
    JSON.stringify({ ...json('v2.1.json'), relics: 3 }),
    JSON.stringify({ ...fresh(), extra: 1 }),
  ])('starts fresh instead of crashing on %.40s', (raw) => {
    const { state, valid } = load(raw, Date.now())
    expect(valid).toBe(false)
    expect(state.route).toBe(0)
  })
})

describe('save slots', () => {
  afterEach(() => vi.unstubAllGlobals())
  function storage() {
    const data = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
    })
    return data
  }
  it('keeps slot one on the original key and the other two apart', () => {
    const data = storage()
    const s = fresh()
    s.yells = 5
    save(s)
    expect(data.has(saveKey)).toBe(true)
    useSlot(2)
    expect(activeSlot()).toBe(2)
    expect(restore().valid).toBe(false)
    s.yells = 9
    save(s)
    expect(parse(readSlot(0))!.yells).toBe(5)
    expect(restore().state.yells).toBe(9)
  })
  it('leaves the current ride selected when the slot pointer cannot be written', () => {
    const data = storage()
    const a = fresh(), b = fresh()
    a.yells = 5
    b.yells = 20
    localStorage.setItem = (key, value) => {
      if (key === 'fuhdev.slot') throw new Error('quota')
      data.set(key, value)
    }
    expect(switchSlot(a, b, 1)).toBe(false)
    expect(restore().state.yells).toBe(5)
    expect(parse(readSlot(1))!.yells).toBe(20)
  })
  it('keeps playing when the browser refuses storage', () => {
    const refuse = () => {
      throw new Error('denied')
    }
    vi.stubGlobal('localStorage', { getItem: refuse, setItem: refuse })
    expect(restore().valid).toBe(false)
    expect(save(fresh())).toBe(false)
    expect(useSlot(1)).toBe(false)
  })
})
