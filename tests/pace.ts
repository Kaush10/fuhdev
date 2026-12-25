import { expect } from 'vitest'
import { counterplay } from '../src/counterplay'
import { settle } from '../src/data/achievements'
import { challenges } from '../src/data/challenges'
import { kids, props } from '../src/data/crew'
import { boosts, gear, pass, routes } from '../src/data/economy'
import { tree } from '../src/data/tree'
import { bonus, goldenEvents } from '../src/driver'
import {
  advance, buyBoost, buyGear, canBoost, canLight, canTune, cost, equip, fareMet, finaleOpen, fresh, gearOutput,
  lastLine, light, punch, rates, train, transfer, tune, tuneCost, unlockProp, volume, yell, type Ride,
} from '../src/game'
import { echoWindow } from '../src/rhythm'
import { journey } from '../src/route'

// A strong, greedy player at the real rules: about two and a half yells a second, half of them on the
// beat, every event caught, every purchase bought on payback, bosses and challenges won when loud enough.
export function playthrough(hours: number, tapsPerSecond = 2.5, log?: (line: string) => void) {
  const s = fresh()
  const duel = counterplay(s), bus = goldenEvents(s), echo = echoWindow(s), trip = journey(s)
  const lines: { route: number; minutes: number; db: number; types: number }[] = []
  const step = 0.4
  let done = 0, seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  let ride = 0
  for (let t = 0; t < hours * 3600; t += step) {
    advance(s, step)
    trip.step(step)
    duel.step(step, volume(s))
    const verdict = bus.step(step, false)
    if (verdict === 'hushed' || bus.active === 0 || bus.active === 1) { bonus(s, bus.active); bus.end() }
    const quiet = bus.active === 2
    const taps = quiet ? 0 : Math.floor(step * tapsPerSecond + random())
    for (let i = 0; i < taps; i++) yell(s, random() < 0.1 ? 0.8 : 0, random(), echo.tap(t + (i * step) / taps), random() < 0.5 ? 2 : 0)
    if (duel.active >= 0 && duel.age > 1.5 && tapsPerSecond) {
      const move = duel.active
      for (let beat = 1; beat <= 3 && duel.active === move; beat++) duel.tryBreak([1, 4].includes(move) ? (move === 1 ? 'dev' : 'cord') : { mega: true, echo: 3, groove: beat })
    }
    if (Math.floor(t / 2) !== Math.floor((t - step) / 2)) shop(s)
    if (Math.floor(t / 60) !== Math.floor((t - step) / 60)) invest(s, t)
    settle(s)
    if (fareMet(s) && !s.beaten) { s.beaten = true; s.stars[s.route] = 2; s.cred += 14 + 4 * s.route }
    if (finaleOpen(s) && !done) { done = t / 3600; lines.push({ route: s.route, minutes: (t - ride) / 60, db: volume(s), types: s.owned.filter(Boolean).length }); break }
    if (s.route < lastLine && s.beaten) {
      const row = { route: s.route, minutes: (t - ride) / 60, db: volume(s), types: s.owned.filter(Boolean).length }
      lines.push(row)
      log?.(`${routes[s.route].line.padEnd(19)} ${row.minutes.toFixed(1)}m  ${row.db} dB  ${row.types} types  max ${Math.max(...s.owned)}  clout ${s.clout} cred ${s.cred}`)
      ride = t
      expect(transfer(s)).toBe(true)
      for (let k = 0; k < 60; k++) if (![1, 0, 3, 4, 2, 6, 7, 5].some((i) => s.pass[i] < pass[i].max && punch(s, i))) break
    }
  }
  return { s, lines, hours: done }
}
function shop(s: Ride) {
  boosts.forEach((_, i) => canBoost(s, i) && buyBoost(s, i))
  for (let guard = 0; guard < 40; guard++) {
    const { passive, click } = rates(s)
    const income = passive + 5 * click
    let best = Infinity, act = () => false
    gear.forEach((_, i) => {
      if (canTune(s, i)) {
        const payback = tuneCost(s, i) / (gearOutput(s, i) * s.owned[i] * (i ? 1 : 2.5) + 1e-9)
        if (payback < best) { best = payback; act = () => tune(s, i) }
      }
      const price = cost(s, i), wait = Math.max(0, price - s.aura) / (income + 1)
      const payback = price / (gearOutput(s, i) * (i ? 1 : 2.5)) + wait
      if (wait < 90 && payback < best) { best = payback; act = () => buyGear(s, i) }
    })
    if (!act()) break
  }
}
function invest(s: Ride, t: number) {
  tree.forEach((_, i) => canLight(s, i) && light(s, i))
  props.forEach((_, i) => unlockProp(s, i))
  kids.forEach((_, i) => { train(s, i); if (s.loadout[i] < 0) for (let p = 5; p >= 0; p--) if (!s.loadout.includes(p) && s.props[p]) { equip(s, i, p); break } })
  challenges.forEach(({ cred }, i) => { if (!s.relics[i] && t > 1500 * (i + 1)) { s.relics[i] = true; s.cred += cred } })
}
