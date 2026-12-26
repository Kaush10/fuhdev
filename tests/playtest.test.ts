import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { achievements } from '../src/data/achievements'
import { badges } from '../src/data/badges'
import { routes } from '../src/data/economy'
import { laps } from '../src/data/mastery'
import { modes, startMatch, tiers } from '../src/fight/setup'
import { finaleOpen, fresh, yell } from '../src/game'
import type { Host } from '../src/hub'
import { map } from '../src/hub/map'
import { runs } from '../src/hub/runs'
import { setPlaytest, unlocked } from '../src/playtest'
import { load, parse, restore, save, saveKey, switchSlot, useSlot } from '../src/save'

// The hub asks about reduced motion as it loads.
vi.hoisted(() => vi.stubGlobal('matchMedia', () => ({ matches: false })))
const fixture = (name: string) => readFileSync(new URL('fixtures/' + name, import.meta.url), 'utf8')
const visit = (search: string) => vi.stubGlobal('location', { search })
let data: Map<string, string>
beforeEach(() => {
  data = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  })
  visit('')
})
afterEach(() => vi.unstubAllGlobals())

describe('the playtest ride', () => {
  it('has every fight, line, relic, punch, honor and badge', () => {
    const s = unlocked(fresh())
    expect(finaleOpen(s)).toBe(true)
    expect(modes.filter((m) => m.locked(s)).map((m) => m.name)).toEqual([])
    expect(tiers.filter((t) => t.locked(s)).map((t) => t.name)).toEqual([])
    expect(s.route).toBe(9)
    expect(s.stars).toEqual(Array(10).fill(3))
    expect(s.relics).toEqual(Array(7).fill(true))
    expect(s.mastery).toBe(laps.length)
    expect(achievements.filter((a) => !a.earned(s)).map((a) => a.name)).toEqual([])
    expect(badges.filter((b) => !b.earned(s)).map((b) => b.name)).toEqual([])
  })
  it('is a legal save', () => {
    const s = unlocked(fresh())
    expect(parse(JSON.stringify(s))).toEqual(s)
  })
  it('starts the boss with every Mastery perk in hand', () => {
    const { match } = startMatch(unlocked(fresh()), 'versus', 2, 1)
    expect(match.tier).toBe(2)
    expect(match.you.meter).toBe(100)
  })
  it('keeps Final Stop and the boss one press away on any line', () => {
    visit('?playtest=1')
    const { state } = restore()
    state.route = 3
    const tab = runs(state, {} as Host, () => {})
    tab.focus!('arena')
    const html = tab.html()
    for (const mode of ['finale', 'versus', 'endless']) expect(html).toMatch(new RegExp(`data-do="fight" data-arg="${mode}" class="buy" >Step outside`))
    expect(html).toContain('data-do="tier" data-arg="2" aria-pressed="true"')
  })
  it('puts a ride button on every other line of the map, and only in a playtest', () => {
    const lines = () => {
      const tab = map(restore().state, { audio: { play() {} } } as unknown as Host, () => {})
      return routes.map((_, i) => {
        tab.act.line(String(i), undefined as never)
        return tab.html().includes(`data-do="ride" data-arg="${i}"`)
      })
    }
    expect(lines()).toEqual(Array(10).fill(false))
    visit('?playtest=1')
    expect(lines()).toEqual([...Array(9).fill(true), false])
  })
})

describe('the real saves', () => {
  it('stay byte for byte the same before, during and after', () => {
    const mine = { ...fresh(), intro: true, yells: 41, aura: 77, route: 2, saved: Date.now() }
    // Spacing and an unreadable third slot would not survive a rewrite.
    data.set(saveKey, fixture('v7.json'))
    data.set(saveKey + '.2', JSON.stringify(mine, null, 2))
    data.set(saveKey + '.3', '{"half a save')
    data.set('fuhdev.slot', '1')
    const before = [...data]

    visit('?playtest=1')
    const { state, offline } = restore()
    expect(state.route).toBe(9)
    expect(offline).toBe(0)
    yell(state, 0.8)
    expect(save(state)).toBe(true)
    expect(save(state, 0)).toBe(true)
    expect(useSlot(2)).toBe(true)
    expect(switchSlot(state, fresh(), 2)).toBe(true)
    expect([...data]).toEqual(before)

    visit('')
    expect(restore().state).toMatchObject({ yells: 41, aura: 77, route: 2, relics: Array(7).fill(false) })
    expect([...data]).toEqual(before)
  })
  it('stay empty for someone who has never played', () => {
    visit('?playtest=1')
    save(restore().state)
    expect(data.size).toBe(0)
    visit('')
    expect(restore()).toMatchObject({ valid: false, state: { route: 0, intro: false } })
  })
  it('save again as soon as the playtest is over', () => {
    visit('?playtest=1')
    save(restore().state)
    visit('')
    const { state } = restore()
    state.yells = 3
    save(state)
    expect(parse(data.get(saveKey)!)!.yells).toBe(3)
  })
})

describe('?playtest=1', () => {
  it.each(['', '?', '?playtest', '?playtest=0', '?playtest=', '?other=1'])('leaves %j on the real ride', (search) => {
    visit(search)
    expect(restore()).toMatchObject({ valid: false, state: { route: 0 } })
  })
  it('works beside other parameters', () => {
    visit('?from=chat&playtest=1')
    expect(restore().state.route).toBe(9)
  })
  it('borrows only the settings from the real ride', () => {
    const mine = { ...fresh(), mute: true, calm: true, shake: 15, resolution: 720, levels: [1, 2, 3, 4, 5], yells: 7 }
    data.set(saveKey, JSON.stringify(mine))
    visit('?playtest=1')
    expect(restore().state).toMatchObject({ mute: true, calm: true, shake: 15, resolution: 720, levels: [1, 2, 3, 4, 5], yells: 10_000 })
  })
  it.each(['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v2.0', 'v2.1'])('leaves a %s save for its own migration', (version) => {
    const raw = fixture(version + '.json')
    data.set(saveKey, raw)
    visit('?playtest=1')
    const { state } = restore()
    const old = load(raw, 0).state
    expect(state).toMatchObject({ version: 8, route: 9, mute: old.mute, levels: old.levels })
    save(state)
    expect(data.get(saveKey)).toBe(raw)
    visit('')
    expect(restore()).toMatchObject({ valid: true, state: { version: 8, yells: old.yells, route: old.route, owned: old.owned } })
  })
  it('is switched on and off in the address without losing the rest of it', () => {
    const replace = vi.fn()
    vi.stubGlobal('location', { href: 'https://example.com/fuhdev/?from=chat', replace })
    setPlaytest(true)
    vi.stubGlobal('location', { href: 'https://example.com/fuhdev/?from=chat&playtest=1', replace })
    setPlaytest(false)
    expect(replace.mock.calls.map(([to]) => String(to))).toEqual(['https://example.com/fuhdev/?from=chat&playtest=1', 'https://example.com/fuhdev/?from=chat'])
  })
})
