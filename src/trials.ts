import { bossCred, bossRules, challenges, parDb, type Rules } from './data/challenges'
import { earn, resting, volume, type Ride } from './game'

export type Beat =
  | { type: 'yell'; mega: boolean; echo: number; groove: number; blocked: boolean }
  | { type: 'break' | 'parry' | 'miss' | 'hush' | 'caught' | 'crash' }
export type Kind = { boss: number } | { challenge: number }

// Shared by all sixteen runs: the ride reports what happened, the rulebook keeps score.
export function trial(s: Ride, kind: Kind) {
  const boss = 'boss' in kind
  const rules: Rules = boss ? bossRules(kind.boss, s.mastery) : challenges[kind.challenge]
  // Louder crews hit harder, within reason either way.
  const push = boss ? Math.max(0.5, Math.min(1.8, volume(s) / parDb[kind.boss])) : 1
  let breath = 1,
    lastBeat = 0
  const run = {
    kind,
    rules,
    time: rules.seconds,
    score: 0,
    strikes: 0,
    state: 'live' as 'live' | 'won' | 'lost',
    reason: '',
    step(dt: number) {
      if (run.state !== 'live') return
      run.time = Math.max(0, run.time - dt)
      breath = Math.min(1, breath + dt / 0.45)
      run.score = Math.max(0, run.score - (rules.drain ?? 0) * dt)
      if (!run.time) end('lost', 'Out of time')
    },
    note(beat: Beat) {
      if (run.state !== 'live') return
      if (beat.type === 'yell') {
        const { mega, echo, groove, blocked } = beat
        const fresh = groove > 0 && groove !== lastBeat
        if (groove) lastBeat = groove
        if (boss) {
          // Mashing runs out of breath. Rhythm, echoes and megas are where the damage is.
          const hit = breath * push * (mega ? 5 : 1) * Math.sqrt(echo) * (fresh ? 1.6 : 1)
          run.score += blocked ? hit * 0.15 : hit
          breath = 0
        } else {
          const { points } = rules
          run.score += (points.yell ?? 0) * breath + (fresh ? (points.beat ?? 0) : 0) + (mega ? (points.mega ?? 0) : 0)
          breath = 0
          if (rules.offBeatStrikes && !groove) strike('Off the beat')
        }
      } else if (beat.type === 'miss') strike('Dev got away with it')
      else if (beat.type === 'caught') strike('Caught by the driver')
      else run.score += boss ? (beat.type === 'crash' ? 0 : 9 * push) : (rules.points[beat.type] ?? 0)
      if (run.state === 'live' && run.score >= rules.goal) end('won', '')
    },
  }
  function strike(reason: string) {
    if (++run.strikes >= rules.strikes) end('lost', reason)
  }
  function end(state: 'won' | 'lost', reason: string) {
    run.state = state
    run.reason = reason
  }
  return run
}
export type Trial = ReturnType<typeof trial>

// Three stars on a boss, or bronze, silver and gold on a challenge.
export const starsFor = (run: Trial) => 1 + Number(run.time >= run.rules.seconds / 3) + Number(!run.strikes)

// Pays a win out once. Rematches keep the better star count and a smaller purse.
export function collect(s: Ride, run: Trial) {
  const stars = starsFor(run)
  if ('challenge' in run.kind) {
    const i = run.kind.challenge
    const first = !s.relics[i]
    const cred = first ? challenges[i].cred : 4
    s.relics[i] = true
    s.cups[i] = Math.max(s.cups[i], stars)
    s.cred += cred
    return { cred, stars, aura: 0, first }
  }
  const i = run.kind.boss
  const first = i === s.route && !s.beaten
  const cred = (first ? bossCred(i) : 2) + 4 * Math.max(0, stars - s.stars[i])
  const { passive, click } = resting(s)
  const aura = first ? 120 * passive + 60 * click : 0
  s.stars[i] = Math.max(s.stars[i], stars)
  if (i === s.route) s.beaten = true
  s.cred += cred
  earn(s, aura, 'counter')
  return { cred, stars, aura, first }
}
