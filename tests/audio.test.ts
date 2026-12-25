import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { captions, channels, clips, jukebox, names, tracks } from '../src/audio/clips'
import { lines } from '../src/banter'
import { fresh } from '../src/game'
import { measure } from '../src/render/glyphs'

const files = readdirSync('public/audio/v2').filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4))
const source = (function read(dir: string): string {
  return readdirSync(dir, { withFileTypes: true })
    .map((entry) => {
      const path = dir + '/' + entry.name
      if (entry.isDirectory()) return read(path)
      return path.endsWith('.ts') && !path.endsWith('clips.ts') ? readFileSync(path, 'utf8') : ''
    })
    .join('\n')
})('src')

describe('the sound library', () => {
  test('all 70 v2 clips are in the manifest, next to the four original calls', () => {
    expect(files).toHaveLength(70)
    expect([...files, 'crew0', 'crew1', 'crew2', 'crew3'].sort()).toEqual([...names].sort())
  })
  test('every clip is played somewhere in the game, not only on the soundboard', () => {
    // Names the code assembles from a number are listed as the pattern that builds them.
    const built = ["'dev-clapback-' + ", "'crew-mega-' + ", "'crew' + ", '`sfx-ui-${noise}`']
    for (const pattern of built) expect(source).toContain(pattern)
    const covered = (name: string) =>
      source.includes(`'${name}'`) || Object.values(tracks).some(({ clip }) => clip === name) || /^(dev-clapback-|crew-mega-|sfx-ui-|crew)\d?/.test(name)
    expect(names.filter((name) => !covered(name))).toEqual([])
  })
  test('each clip has one of five channels, a bucket and a label', () => {
    expect(channels).toEqual(['Crew Voices', 'Dev & Driver', 'SFX', 'Music', 'Ambience'])
    for (const name of names) {
      const { channel, bucket, label } = clips[name]
      expect(channels[channel]).toBeDefined()
      expect(['boot', 'ride', 'fight']).toContain(bucket)
      expect(label.length).toBeGreaterThan(2)
    }
    expect(names.filter((name) => clips[name].bucket === 'boot').length).toBeLessThan(25)
  })
  test('a new rider hears the intro line, and locked clips say how to earn them', () => {
    const s = fresh()
    expect(clips['dev-intro-middleschool'].gate(s)).toBe(true)
    const locked = names.filter((name) => !clips[name].gate(s))
    expect(locked.length).toBeGreaterThan(20)
    for (const name of locked) expect(clips[name].hint).not.toBe('')
    Object.assign(s, { peak: 400, counters: 63, parries: 99, crashes: 9, megas: 9, sneaks: 9, kicks: 9, fights: 9, wins: 9, supers: 9, route: 9, stars: s.stars.map(() => 3) })
    expect(names.filter((name) => !clips[name].gate(s))).toEqual([])
  })
  test('every spoken line has a caption', () => {
    const spoken = names.filter((name) => /^(dev|driver|friend|adlib)-/.test(name))
    expect(spoken).toHaveLength(27)
    for (const name of spoken) expect(captions[name], name).toHaveLength(2)
  })
  test('music loops hold whole bars', () => {
    expect(jukebox).toHaveLength(4)
    for (const { bpm, from, to } of Object.values(tracks)) expect(((to - from) * bpm) / 60 / 4).toBeCloseTo(7, 3)
  })
})

test('every speech bubble fits a 320 pixel phone', () => {
  const room = Math.round(320 / 1.55) - 4
  for (const line of lines.flat()) expect(measure(line) + 12, line).toBeLessThanOrEqual(room)
})
