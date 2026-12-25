import { expect, it } from 'vitest'
import { banter, lines } from '../src/banter'
import { routes } from '../src/data/economy'
import { fresh, moods, tiers, yell } from '../src/game'
import { complaints } from '../src/render/bus'
import { measure } from '../src/render/glyphs'
import { stops } from '../src/route'

it('prints every line in the pixel font and fits callouts on a 320 px phone', () => {
  const signs = [...stops, ...routes.map((r) => r.line), ...complaints, ...tiers.map((t) => t.toUpperCase())]
  for (const text of signs) expect(measure(text), text).toBeGreaterThan(0)
  for (const text of lines.flat()) expect(measure(text) + 12, text).toBeLessThan(204)
})

it('gives Dev a new denial at each stage and lets a crash out interrupt it', () => {
  const speech = banter()
  const said = moods.slice(1, 5).map((_, i) => {
    speech.mood(i + 1)
    const line = lines[speech.back.rider][speech.back.line]
    speech.tier(3)
    expect(lines[speech.back.rider][speech.back.line]).toBe(line)
    speech.step(3)
    return line
  })
  expect(said).toEqual(['I SEE YOU. STOP.', 'JUST CHECKING EMAIL...', 'LA LA LA LA LA', 'I AM A SEAT.'])
  speech.mood(4)
  const s = fresh()
  s.damage = 99
  speech.call(yell(s, 0))
  expect(lines[speech.back.rider][speech.back.line]).toBe('NOT AGAIN.')
})
