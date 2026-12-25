import { describe, expect, it } from 'vitest'
import { clapback, counterplay, glare, huddle, parry, tactics, type Action } from '../src/counterplay'
import { bosses, challenges } from '../src/data/challenges'
import { bonus, goldenEvents, hushSeconds, playToy, warn } from '../src/driver'
import { fresh, resting, type Ride } from '../src/game'
import { echoWindow, grooveChain, onBeat } from '../src/rhythm'
import { journey, stops } from '../src/route'
import { collect, trial, type Beat, type Trial } from '../src/trials'

const plain = { mega: false, echo: 1, groove: 0 }
function facing(move: number, s = fresh()) {
  const duel = counterplay(s, [move])
  expect(duel.step(5, 80)).toEqual({ raised: move })
  return duel
}

describe('counterplay', () => {
  it('waits for a loud enough bus and runs all six moves in order', () => {
    const duel = counterplay(fresh())
    expect(duel.step(9, 50)).toBeUndefined()
    const seen = Array.from({ length: 6 }, () => {
      const turn = duel.step(16, 80)!
      duel.step(8, 80)
      return 'raised' in turn && turn.raised
    })
    expect(seen).toEqual([0, 1, 2, 3, 4, 5])
  })
  it('breaks each move only on its own counter', () => {
    const good: Action[] = [{ ...plain, mega: true }, 'dev', 'speaker', plain, 'cord', plain]
    const bad: Action[] = [plain, plain, 'dev', 'cord', { ...plain, mega: true }, 'cord']
    for (const move of [0, 1, 2, glare]) {
      const s = fresh()
      const duel = facing(move, s)
      expect(duel.tryBreak(bad[move]), tactics[move].title).toBeUndefined()
      const click = resting(s).click
      expect(duel.tryBreak(good[move])).toMatchObject({ move, burst: tactics[move].reward * click })
      expect(s.counters).toBe(1 << move)
    }
  })
  it('needs three separate beats in a row to get through the friends', () => {
    const duel = facing(huddle)
    const beat = (groove: number) => duel.tryBreak({ ...plain, groove })
    expect([beat(1), beat(1), beat(2), beat(0), beat(1), beat(2)].every((r) => !r)).toBe(true)
    expect(beat(4)).toBeUndefined()
    expect(beat(5)).toBeUndefined()
    expect(beat(6)).toMatchObject({ move: huddle })
  })
  it('ends the clapback on an early yell, ignores a stray one and pays the parry', () => {
    const early = facing(clapback)
    early.step(0.2, 80)
    expect(early.tryBreak(plain)).toBeUndefined()
    early.step(0.5, 80)
    expect(early.tryBreak(plain)).toEqual({ missed: clapback })
    const s = fresh()
    const duel = facing(clapback, s)
    duel.step(parry.from + 0.1, 80)
    expect(duel.open).toBe(true)
    expect(duel.tryBreak(plain)).toMatchObject({ move: clapback })
    expect(s).toMatchObject({ parries: 1, cred: 1 })
  })
  it('reports a clapback nobody answered', () => {
    const duel = facing(clapback)
    expect(duel.step(3, 80)).toEqual({ missed: clapback })
  })
})

describe('driver', () => {
  it('kicks the noise off on the third warning and leaves the bank alone', () => {
    const s = fresh()
    s.aura = 900
    expect([warn(s), warn(s), warn(s)]).toEqual([1, 2, 3])
    expect(s).toMatchObject({ silent: 12, warnings: 0, kicks: 1, aura: 900 })
    s.tree[22] = true
    warn(s)
    warn(s)
    warn(s)
    expect(s.silent).toBe(7)
  })
  it('calls a quiet bus hushed and a loud one ignored', () => {
    const s = fresh()
    const bus = goldenEvents(s)
    bus.checkMirror()
    expect(bus.step(hushSeconds(s), false)).toBe('hushed')
    bus.end()
    s.glance = 0
    bus.checkMirror()
    for (let i = 0; i < 5; i++) expect(bus.step(1, true)).toBeUndefined()
    expect(bus.step(1.1, true)).toBe('ignored')
  })
  it('pays a tenth of the bank and Street Cred for acting casual, and clears the warnings', () => {
    const s = fresh()
    s.owned[6] = 1
    s.aura = 1e6
    s.warnings = 2
    expect(bonus(s, 2)).toBe(1e5)
    s.aura = 1e12
    expect(bonus(s, 2)).toBe(120 * resting(s).passive + 60 * resting(s).click)
    expect(s).toMatchObject({ cred: 6, warnings: 0, sneaks: 2 })
  })
  it('gives the cord, the JBL and the mirror one job each', () => {
    const s = fresh()
    const bus = goldenEvents(s)
    expect(playToy(s, 'speaker', bus)).toBeUndefined()
    s.owned[4] = 1
    expect(playToy(s, 'speaker', bus)).toBe('bass')
    expect(playToy(s, 'cord', bus)).toBe(5 * resting(s).click * 2)
    expect(playToy(s, 'cord', bus)).toBeUndefined()
    expect(playToy(s, 'mirror', bus)).toBe('quiet')
  })
})

describe('trials', () => {
  const repeat = (run: Trial, beat: Beat, times: number, gap = 0.5) => {
    for (let i = 0; i < times && run.state === 'live'; i++) {
      run.step(gap)
      run.note(beat)
    }
    return run
  }
  const shout = { type: 'yell', mega: false, echo: 1, groove: 0, blocked: false } as const
  const winning: [number, (run: Trial) => void][] = [
    [0, (run) => repeat(run, shout, 60)],
    [1, (run) => { for (let i = 1; i < 60; i++) { run.step(0.5); run.note({ ...shout, groove: i }) } }],
    [2, (run) => repeat(run, { type: 'break' }, 7)],
    [3, (run) => repeat(run, { type: 'parry' }, 6)],
    [4, (run) => repeat(run, { ...shout, mega: true }, 30, 1.2)],
    [5, (run) => { for (let i = 1; i < 90; i++) { run.step(0.7); run.note({ ...shout, mega: i % 2 > 0, groove: i }) } }],
  ]
  it('can win all six challenges, each for its own relic', () => {
    for (const [i, play] of winning) {
      const s = fresh()
      const run = trial(s, { challenge: i })
      play(run)
      expect(run.state, challenges[i].name).toBe('won')
      expect(collect(s, run)).toMatchObject({ first: true, cred: challenges[i].cred })
      expect(s.relics.indexOf(true)).toBe(i)
      expect(collect(s, run)).toMatchObject({ first: false, cred: 4 })
    }
  })
  it('keeps the best cup from each challenge', () => {
    const s = fresh()
    const run = trial(s, { challenge: 1 })
    const finish = (time: number, strikes: number) => collect(s, Object.assign(run, { time, strikes })).stars
    expect(finish(4, 2)).toBe(1)
    expect(finish(4, 0)).toBe(2)
    expect(finish(15, 0)).toBe(3)
    expect(finish(15, 1)).toBe(2)
    expect(s.cups).toEqual([0, 3, 0, 0, 0, 0])
    // Eighteen for the first win and four for each rerun, whatever the cup.
    expect(s.cred).toBe(30)
  })
  it('loses every challenge to the clock or three strikes', () => {
    challenges.forEach((rules, i) => {
      const slow = trial(fresh(), { challenge: i })
      slow.step(rules.seconds)
      expect(slow).toMatchObject({ state: 'lost', reason: 'Out of time' })
      const sloppy = trial(fresh(), { challenge: i })
      for (let k = 0; k < rules.strikes; k++) sloppy.note({ type: 'caught' })
      expect(sloppy).toMatchObject({ state: 'lost', reason: 'Caught by the driver' })
    })
  })
  it('never awards the same beat twice across an off-beat input', () => {
    const run = trial(fresh(), { challenge: 1 })
    for (const groove of [7, 0, 7, 8]) run.note({ ...shout, groove })
    expect(run).toMatchObject({ score: 2, strikes: 1 })
  })
  it('strikes an off-beat yell in Rhythm Lockdown', () => {
    const run = trial(fresh(), { challenge: 1 })
    repeat(run, shout, 5)
    expect(run).toMatchObject({ state: 'lost', strikes: 5, reason: 'Off the beat' })
  })
  function fight(s: Ride, gap: number, groove: boolean) {
    const run = trial(s, { boss: s.route })
    for (let i = 1; run.state === 'live'; i++) {
      run.step(gap)
      run.note({ ...shout, mega: i % 4 === 0, groove: groove ? i : 0 })
    }
    return run
  }
  it('beats the first boss with rhythm, not mashing, and opens the transfer gate', () => {
    const s = fresh()
    s.owned.fill(30, 0, 5)
    expect(bosses).toHaveLength(10)
    const run = fight(s, 0.5, true)
    expect(run.state).toBe('won')
    expect(collect(s, run)).toMatchObject({ first: true })
    expect(s.beaten).toBe(true)
    expect(s.stars[0]).toBeGreaterThan(0)
    // The same number of yells with no breath behind them does far less.
    const masher = trial(s, { boss: 0 })
    for (let i = 0; i < 100; i++) {
      masher.step(0.05)
      masher.note(shout)
    }
    expect(masher.score).toBeLessThan(masher.rules.goal / 3)
  })
  it('keeps all ten showdowns within the clock on repeated mastery laps', () => {
    const s = fresh()
    s.owned.fill(55)
    s.crew.fill(10)
    s.mastery = 6
    bosses.forEach(({ name }, i) => {
      s.route = i
      const run = trial(s, { boss: i })
      // A charged echo every two beats at 130 BPM.
      for (let beat = 1; run.state === 'live'; beat += 2) {
        run.step(120 / 130)
        run.note({ ...shout, mega: true, groove: beat, echo: Math.min(5, beat) })
      }
      expect(run.state, name).toBe('won')
    })
  })
  it('never gates a later line on a boss from another route', () => {
    const s = fresh()
    s.route = 3
    const run = trial(s, { boss: 1 })
    repeat(run, { ...shout, mega: true }, 90)
    collect(s, run)
    expect(s.beaten).toBe(false)
  })
})

describe('rhythm', () => {
  it('climbs 2, 3, 5 and only reaches 7 with the lab node', () => {
    const climb = (s: Ride) => {
      const echo = echoWindow(s)
      return Array.from({ length: 6 }, (_, i) => echo.tap(10 + i * 0.66))
    }
    expect(climb(fresh())).toEqual([1, 2, 3, 5, 5, 5])
    const s = fresh()
    s.tree[15] = true
    expect(climb(s)).toEqual([1, 2, 3, 5, 7, 7])
  })
  it('judges the beat in real time at either tempo', () => {
    expect(onBeat(4.17, 120)).toBe(true)
    expect(onBeat(4.19, 120)).toBe(false)
    expect(onBeat(4.19, 130)).toBe(true)
    const groove = grooveChain()
    expect([1, 2, 2.1, 3, 5].map((beat) => groove.tap(beat))).toEqual([1, 2, 2, 3, 1])
  })
})

describe('two loops', () => {
  it('stamps sixteen stops and starts an Encore after each eight', () => {
    const s = fresh()
    const trip = journey(s)
    const encores: number[] = []
    for (let i = 0; i < stops.length * 12; i++) {
      s.encore = 0
      const cue = trip.step(1)
      if (cue === 'doors' && s.encore) encores.push(trip.stop)
    }
    expect(stops).toHaveLength(16)
    expect(s.stamps).toBe(65535)
    expect(encores).toEqual([7, 15])
  })
})
