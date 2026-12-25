import type { Audio } from './audio/engine'
import type { Clip } from './audio/clips'
import { badges } from './data/badges'
import { kids } from './data/crew'
import { fmt } from './data/economy'
import { roster } from './data/roster'
import { styles } from './fight/ai'
import { fullMeter, type FightEvent, type Input, type Mode } from './fight/engine'
import { rankOf, ranks, type Act } from './fight/moves'
import { drills, modes, payout, record, startMatch, tiers } from './fight/setup'
import type { Ride } from './game'
import { arrival, createArena } from './render/mcdonalds'
import { portrait, type Expression } from './render/faces'
import { calm, type Stage } from './render/scene'
import { save } from './save'
import { el, label, modal, show, slipDelay } from './ui/dom'

const keys: Record<string, string> = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'jump', ArrowUp: 'jump',
  KeyS: 'guard', ArrowDown: 'guard', ShiftLeft: 'guard', ShiftRight: 'guard',
  KeyJ: 'jab', KeyK: 'heavy', KeyL: 'yell', KeyU: 'assist', Space: 'super', KeyT: 'drill', KeyR: 'reset',
}
// What the lab calls each thing that can land.
const blowNames: Record<string, string> = { jab: 'Jab', cross: 'Cross', hook: 'Hook', heavy: 'Heavy', air: 'Jump kick', shot: 'Sonic Yell', tag: 'Crew Tag', super: 'MAX AURA' }
const acts: [Act, string, string][] = [
  ['jab', 'Jab', 'J'], ['heavy', 'Heavy', 'K'], ['yell', 'Yell', 'L'], ['assist', 'Tag', 'U'], ['super', 'Super', 'Space'],
]
// Standard gamepad layout: face buttons strike, shoulders guard and tag, right trigger is the super.
const buttons: Record<number, string> = { 0: 'jump', 1: 'yell', 2: 'jab', 3: 'heavy', 4: 'guard', 5: 'assist', 6: 'guard', 7: 'super', 12: 'jump', 13: 'guard', 14: 'left', 15: 'right' }

const side = (who: 'you' | 'foe') => `
  <div class="corner ${who}">
    <canvas width="32" height="32"></canvas>
    <div>
      <div class="name"><b></b><i></i><span class="pips"></span></div>
      <div class="life"><i class="ghost"></i><i class="hp"></i></div>
      <div class="guard"><i></i></div>
      <div class="aura"><i></i><b></b></div>
    </div>
  </div>`

type Fight = ReturnType<typeof startMatch>
export type FightScreen = ReturnType<typeof createFight>
export function createFight(stage: Stage, s: Ride, audio: Audio, leave: () => void) {
  const arena = createArena(stage, s)
  const root = el('#arena')
  root.innerHTML = `
    <div id="versus">${side('you')}<strong id="clock"></strong>${side('foe')}</div>
    <div id="cut" hidden><b>MAX AURA</b><span></span></div>
    <div id="banner" hidden><b></b><small></small></div>
    <div id="warning" hidden></div>
    ${['you', 'foe'].map((who) => `<div class="combo ${who}" hidden><b></b><span>Hit combo</span><em></em><strong></strong></div>`).join('')}
    <div id="readout">
      <dl>${['Last hit', 'String', 'Damage', 'Style', 'Best'].map((name) => `<div><dt>${name}</dt><dd></dd></div>`).join('')}</dl>
      <button class="key" data-lab="drill"></button><button class="key" data-lab="reset">Reset</button>
    </div>
    <button id="pause" class="key" aria-label="Pause">II</button>
    <button id="hurry" class="key">Skip</button>
    <div id="pad" aria-hidden="true"><i data-dir="jump">▲</i><i data-dir="left">◀</i><i data-dir="right">▶</i><i data-dir="guard">▼</i></div>
    <div id="strikes-pad">${acts.map(([act, name, key]) => `<button data-act="${act}" aria-label="${name}"><b>${name}</b><small>${key}</small></button>`).join('')}</div>
    <div id="result" hidden></div>`

  const warning = el('#warning')
  const superButton = el('[data-act="super"]', root)
  const assistButton = el('[data-act="assist"]', root)
  const yellButton = el('[data-act="yell"]', root)
  const cut = el('#cut', root)
  const readout = [...root.querySelectorAll('#readout dd')]
  const corners = ['you', 'foe'].map((who) => {
    const box = el('.corner.' + who, root)
    return {
      face: el<HTMLCanvasElement>('canvas', box).getContext('2d')!,
      name: el('.name b', box), kid: el('.name i', box), pips: el('.pips', box), hp: el('.hp', box), ghost: el('.ghost', box), guard: el('.guard i', box),
      aura: el('.aura i', box), bars: el('.aura b', box), combo: el('.combo.' + who, root), look: '', trail: 1, linger: 0,
    }
  })
  let match: Fight['match'],
    brain: Fight['brain'],
    think: Fight['think'],
    // Badges and streak as they stood at the bell, so the card can say what is new.
    had: boolean[] = [],
    streak = 0,
    lastHit = '',
    hits = 0,
    cutFor = 0,
    at = 0,
    debt = 0,
    slow = 0,
    quote = 0,
    paused = false,
    done = false
  const held = new Set<string>()
  const input: Input = { move: 0, jump: false, guard: false, act: null }
  let pressed: Act | null = null,
    hop = false
  const padWas = new Set<string>()

  function down(name: string) {
    if (done || paused) return
    if (at < arrival) {
      // Any button skips the walk from the bus.
      at = arrival
      return
    }
    if (held.has(name)) return
    held.add(name)
    if (name === 'drill' || name === 'reset') return tune(name)
    if (name === 'jump') hop = true
    else if (acts.some(([act]) => act === name)) pressed = name as Act
  }
  const up = (name: string) => held.delete(name)

  function tune(name: string) {
    if (match.mode !== 'lab' || paused) return
    if (name === 'drill') brain.drill = (brain.drill + 1) % drills.length
    match.reset()
    arena.reset()
    hop = false
    pressed = null
    cutFor = 0
    show(cut, false)
    lastHit = ''
    for (const bar of corners) bar.linger = 0
    audio.play('sfx-ui-click')
  }

  function banner(text: string, seconds: number, tone = '', small = '') {
    const box = el('#banner')
    label(box.children[0], text)
    label(box.children[1], small)
    box.dataset.tone = tone
    show(box, true)
    if (!calm(s)) box.animate([{ transform: 'translate(-50%,-50%) scale(2.2)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], { duration: 140, easing: 'cubic-bezier(.2,.9,.3,1)' })
    bannerFor = seconds
  }
  let bannerFor = 0
  // The band holds through the freeze and gets out of the way as the yell lands.
  function announce(side: 0 | 1) {
    const { rider } = match.fighters[side]
    label(cut.children[1], side ? roster[rider].name + '’s full crash out' : kids[rider - 7].name + '’s mega yell')
    cut.classList.toggle('foe', !!side)
    show(cut, true)
    show('#banner', false)
    if (!calm(s)) cut.animate([{ clipPath: 'inset(0 50%)' }, { clipPath: 'inset(0 0)' }], { duration: 120, easing: 'cubic-bezier(.2,.9,.3,1)' })
    cutFor = 1.05
  }
  const pick = <V>(list: V[]) => list[quote++ % list.length]
  const lead = () => match.you.rider - 7

  function hear(e: FightEvent) {
    const mine = 'side' in e && e.side === 0
    if (e.type === 'round') {
      const { mode, cleared, dev } = match
      if (mode === 'lab') banner('PRACTICE LAB', 0.7, '', 'No clock, no knockouts')
      else if (mode === 'endless') {
        if (cleared) audio.play('sfx-doors', { gain: 0.6 })
        const fresh = cleared > streak && streak > 0
        banner('CHALLENGER ' + e.round, 1.6, fresh ? 'hot' : '', fresh ? `New best: ${cleared} cleared` : `${roster[dev.rider].name} • ${styles[dev.rider].style}`)
      } else if (e.round >= 3) banner(e.round > 3 ? 'OVERTIME' : 'FINAL ROUND', 1.7, 'hot')
      else banner('ROUND ' + e.round, 1.6, '', mode === 'versus' && e.round === 1 ? tiers[match.tier].name : '')
      if (e.round === 1 && mode !== 'lab') audio.say('announcer-round1', 5)
      else if (e.round >= 3 && mode !== 'endless') audio.say('announcer-final', 5)
      else audio.play('sfx-crowd-roar', { gain: 0.7 })
      if (e.phase === 'squad' && mode !== 'lab') audio.say('friend-mcd-1', 3, 0.4)
    } else if (e.type === 'fight') {
      banner('FIGHT!', 0.7, 'hot')
      audio.play('sfx-bus-horn', { gain: 0.45 })
    } else if (e.type === 'hit') {
      if (e.by === 'super') audio.play('sfx-fight-heavy', { gain: 0.4, rate: 1.3 })
      else audio.play(e.heavy ? 'sfx-fight-heavy' : 'sfx-fight-jab', { rate: 0.94 + (quote++ % 4) * 0.05 })
      if (mine && e.heavy && match.dev.health > 0) audio.say('dev-fight-hit', 1)
      if (mine) lastHit = `${blowNames[e.by]} ${e.damage.toFixed(1)}`
      if (e.combo > 1 && !calm(s)) {
        const { children } = corners[e.side].combo
        children[0].animate({ transform: [`scale(${e.heavy ? 1.7 : 1.35})`, 'none'] }, { duration: 130, easing: 'ease-out' })
      }
    } else if (e.type === 'block') audio.play('sfx-fight-block', { gain: 0.7 })
    else if (e.type === 'perfect' || e.type === 'parried') {
      audio.play('sfx-fight-block', { rate: 1.5 })
      if (e.type === 'parried') audio.play('sfx-airpods-break', { gain: 0.5 })
      else if (mine) audio.say('adlib-ohhh', 2)
    } else if (e.type === 'break') {
      audio.play('sfx-fight-heavy', { rate: 0.7 })
      if (!mine) audio.say('adlib-cooked', 3)
    } else if (e.type === 'shrug') audio.play('sfx-fight-block', { rate: 0.6 })
    else if (e.type === 'swing' || e.type === 'roll' || e.type === 'jump') audio.play('sfx-fight-whoosh', { gain: e.type === 'jump' ? 0.3 : 0.55, rate: e.type === 'roll' ? 1.35 : 1 })
    else if (e.type === 'taunt') audio.say('dev-fight-taunt', 2)
    else if (e.type === 'shout') {
      audio.play('sfx-shockwave', { gain: 0.6, rate: 1.25 })
      if (mine) audio.play(('crew' + lead()) as Clip, { gain: 1.1 })
      else audio.say(pick<Clip>(['dev-intro-middleschool', 'dev-intro-middleschool-2']), 2)
    } else if (e.type === 'super') {
      announce(e.side)
      audio.say('announcer-super', 4)
      audio.play('sfx-fight-super')
      if (mine) audio.play(('crew-mega-' + lead()) as Clip, { delay: 0.75, gain: 1.2 })
    } else if (e.type === 'tag') {
      audio.play('sfx-fight-whoosh', { rate: 0.8 })
      audio.play('sfx-crowd-roar', { gain: 0.35 })
    } else if (e.type === 'clash') audio.play('sfx-shockwave')
    else if (e.type === 'land') audio.play('sfx-fight-block', { gain: 0.16, rate: 0.6 })
    else if (e.type === 'ko') {
      banner(e.time ? 'TIME!' : 'K.O.!', 1.7, 'hot', e.clean && e.side ? 'Perfect round' : '')
      audio.play('sfx-fight-ko')
      if (!e.time) audio.say('announcer-ko', 6)
      if (e.side && match.phase === 'unleashed') audio.say('dev-fight-ko', 6, 0.9)
      if (match.mode === 'endless' && e.side) {
        record(s, match)
        save(s)
      }
      slow = 1.1
    } else if (e.type === 'unleash') {
      banner('HE’S CRASHED OUT', 2, 'hot')
      audio.play('sfx-crashout-boom')
      audio.play('sfx-thunder', { gain: 0.8, delay: 0.3 })
      audio.say('announcer-final', 5, 0.5)
    } else if (e.type === 'over') finish()
  }

  function finish() {
    done = true
    held.clear()
    const { cred, aura, first } = payout(s, match)
    save(s)
    audio.play(match.won ? 'sfx-victory' : 'sfx-crowd-laugh')
    if (match.won) audio.play('sfx-crowd-roar', { delay: 0.4 })
    else audio.say('friend-laugh-1', 2, 0.8)
    const endless = match.mode === 'endless'
    const stats: [string, string][] = [
      endless ? ['Streak', `${match.cleared} • best ${s.endless}`] : ['Rounds', match.wins.join(' – ')],
      ['Style', match.rank ? ranks[match.rank - 1] : '—'],
      ['Best combo', match.best + ' hits'],
      ['Top damage', String(Math.round(match.damage))],
      ['Perfect Guards', String(match.perfects)],
      ['MAX AURA SUPERS', String(match.supers)],
      ['Street Cred', '+' + cred],
      ['Aura', '+' + fmt(aura)],
    ]
    const news = badges.filter(({ earned }, i) => !had[i] && earned(s)).map(({ name }) => 'Badge: ' + name)
    if (endless && match.cleared > streak) news.unshift('New best streak')
    if (match.won && match.tier === 1 && s.hardWins === 1) news.unshift('Crashed-Out Boss is open')
    const box = el('#result')
    box.innerHTML = `
      <h2>${match.won ? 'Front Crew wins' : endless ? 'Closing time' : 'Dev wins this one'}</h2>
      ${first ? '<p class="crown"><b>Golden Fry Crown</b>Double Aura forever. The rematch and Endless Survival are open, and New Game+ is on the map.</p>' : ''}
      ${news.length ? `<p class="news">${news.map((text) => `<b>${text}</b>`).join('')}</p>` : ''}
      <dl>${stats.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>
      <div class="choices"><button class="cap" data-end="again">${match.won ? 'Run it back' : 'Rematch'}</button><button class="key" data-end="leave">Back on the bus</button></div>`
    window.setTimeout(() => {
      box.inert = true
      show(box, true)
      window.setTimeout(() => (box.inert = false), slipDelay)
    }, 1500)
  }
  root.addEventListener('click', (e) => {
    const button = (e.target as Element).closest<HTMLElement>('[data-end], [data-lab]')
    if (!button) return
    const { end, lab } = button.dataset
    if (end === 'again') begin(match.mode, match.tier, true)
    else if (end === 'leave') leave()
    else {
      tune(lab!)
      // Space is the super, so the key must not stay on the button.
      button.blur()
    }
  })

  function begin(mode: Mode, tier = 0, again = false) {
    ;({ match, brain, think } = startMatch(s, mode, tier))
    had = badges.map(({ earned }) => earned(s))
    streak = s.endless
    lastHit = ''
    at = mode === 'finale' && !again ? 0 : arrival
    debt = slow = bannerFor = cutFor = 0
    done = paused = false
    release()
    show('#result', false)
    show('#banner', false)
    show(cut, false)
    for (const bar of corners) {
      bar.trail = 1
      bar.linger = 0
    }
    label(corners[0].name, badges[s.badge].name)
    root.dataset.mode = mode
    arena.enter()
    void audio.music('fight')
    if (!at) {
      audio.play('sfx-airbrakes')
      audio.play('sfx-doors', { delay: 0.45 })
      audio.say('adlib-mcd', 3, 0.5)
      audio.say('dev-mcd-intro', 4, 2.9)
    }
    hud(0)
  }

  const wound: Record<string, Expression> = { hurt: 'hurt', launched: 'hurt', down: 'dizzy', ko: 'dizzy', broken: 'dizzy', win: 'howl' }
  function hud(dt: number) {
    const { mode, phase, cleared } = match
    root.classList.toggle('arriving', at < arrival)
    for (let i = 0; i < corners.length; i++) {
      const bar = corners[i]
      const f = match.fighters[i]
      const life = f.health / f.max
      // The pale bar shows what the last string cost.
      if (bar.trail - life < 0.001) bar.trail = life
      else if (!f.stun && f.pose !== 'launched') bar.trail += (life - bar.trail) * 0.12
      bar.hp.style.transform = `scaleX(${life})`
      bar.ghost.style.transform = `scaleX(${bar.trail})`
      bar.hp.classList.toggle('low', life < 0.3)
      bar.guard.style.transform = `scaleX(${f.guard / 100})`
      bar.aura.style.transform = `scaleX(${f.meter / fullMeter})`
      const bars = Math.floor(f.meter / 100)
      label(bar.bars, bars === 3 ? 'MAX' : String(bars))
      if (mode === 'endless') label(bar.pips, i ? (cleared > streak ? 'New best!' : `Best ${streak}`) : `Streak ${cleared}`)
      else label(bar.pips, mode === 'lab' ? '' : '●'.repeat(match.wins[i]) + '○'.repeat(2 - match.wins[i]))
      if (i) label(bar.name, mode === 'endless' ? roster[f.rider].name : phase === 'unleashed' ? 'Crashed-Out Dev' : 'Dev & the Squad')
      label(bar.kid, i ? (mode === 'endless' ? styles[f.rider].style : mode === 'versus' ? tiers[match.tier].name : '') : kids[f.rider - 7].name)
      const look = f.rider + (wound[f.pose] ?? (i && phase === 'unleashed' ? 'rage' : f.move ? 'shout' : life < 0.3 ? 'cringe' : 'battle'))
      if (look !== bar.look) {
        bar.look = look
        bar.face.clearRect(0, 0, 32, 32)
        bar.face.drawImage(portrait(f.rider, look.replace(/^\d+/, '') as Expression).canvas, 0, 0)
      }
      // The total stays up for a beat after the last hit.
      if (f.combo > 1) {
        const rank = rankOf(f.flair)
        const [count, , dealt, style] = bar.combo.children
        bar.linger = 0.8
        label(count, String(f.combo))
        label(dealt, Math.round(f.dealt) + ' damage')
        label(style, rank ? ranks[rank - 1] : '')
        bar.combo.dataset.rank = String(rank)
      } else bar.linger -= dt
      show(bar.combo, bar.linger > 0)
    }
    if (mode === 'lab') {
      const { flair, dealt } = match.you
      const rank = rankOf(flair)
      if (match.you.combo) hits = match.you.combo
      const values = lastHit ? [lastHit, hits + (hits === 1 ? ' hit' : ' hits'), dealt.toFixed(1), rank ? ranks[rank - 1] : '—'] : ['—', '—', '—', '—']
      ;[...values, `${match.best} / ${Math.round(match.damage)}`].forEach((text, i) => label(readout[i], text))
      label('[data-lab="drill"]', 'Dev: ' + drills[brain.drill])
    }
    const { dev } = match
    const winding = dev.move && dev.t < dev.move.startup ? dev.move.name : null
    const partner = match.partners[1]
    const tell = partner.live && partner.rider === 2 && partner.t < 18 ? 'GINGER SLAM!'
      : winding === 'yell' ? 'CLAPBACK!'
      : winding === 'heavy' ? (phase === 'unleashed' ? 'RUSH!' : 'BACKPACK!')
      : ''
    show(warning, !!tell)
    label(warning, tell)
    label('#clock', mode === 'lab' ? 'LAB' : String(Math.ceil(match.clock / 60)))
    superButton.classList.toggle('ready', match.you.meter >= fullMeter)
    assistButton.classList.toggle('wait', match.you.tagWait > 0)
    yellButton.classList.toggle('wait', match.you.yellWait > 0)
  }

  /* Thumbs. The pad reads direction from its centre, so one thumb can slide between guard and roll. */
  const pad = el('#pad')
  const zones = ['left', 'right', 'jump', 'guard']
  function steer(e: PointerEvent) {
    const { left, top, width, height } = pad.getBoundingClientRect()
    const x = (e.clientX - left) / width - 0.5,
      y = (e.clientY - top) / height - 0.5
    const on = { left: x < -0.14, right: x > 0.14, jump: y < -0.2, guard: y > 0.2 } as Record<string, boolean>
    for (const zone of zones) {
      if (on[zone]) down(zone)
      else up(zone)
      el(`[data-dir="${zone}"]`, pad).classList.toggle('on', on[zone])
    }
  }
  function lift() {
    for (const zone of zones) {
      up(zone)
      el(`[data-dir="${zone}"]`, pad).classList.remove('on')
    }
  }
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId)
    steer(e)
  }
  pad.onpointermove = (e) => {
    if (pad.hasPointerCapture(e.pointerId)) steer(e)
  }
  pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = lift
  for (const button of root.querySelectorAll<HTMLElement>('[data-act]')) {
    const act = button.dataset.act!
    button.onpointerdown = (e) => {
      e.preventDefault()
      button.setPointerCapture(e.pointerId)
      down(act)
    }
    button.onpointerup = button.onlostpointercapture = button.onpointercancel = () => up(act)
  }
  function gamepad() {
    const stick = navigator.getGamepads().find((g) => g?.connected)
    if (!stick) {
      for (const name of padWas) up(name)
      padWas.clear()
      return
    }
    const now = new Set<string>()
    stick.buttons.forEach((b, i) => {
      if (b.pressed && buttons[i]) now.add(buttons[i])
    })
    if (stick.axes[0] < -0.4) now.add('left')
    if (stick.axes[0] > 0.4) now.add('right')
    if (stick.axes[1] < -0.6) now.add('jump')
    if (stick.axes[1] > 0.5) now.add('guard')
    for (const name of now) if (!padWas.has(name)) down(name)
    for (const name of padWas) if (!now.has(name)) up(name)
    padWas.clear()
    for (const name of now) padWas.add(name)
  }

  function release() {
    held.clear()
    lift()
    hop = false
    pressed = null
  }
  function pause() {
    if (done || paused) return
    paused = true
    release()
    const { name } = modes.find(({ mode }) => mode === match.mode)!
    modal({
      title: name,
      value: 'Paused',
      body: 'Pad up to jump, down to guard, down and sideways to roll. Guard just before impact for a Perfect Guard. A/D move, W jump, S guard. J jab, K heavy, L yell, U tag, Space super.' + (match.mode === 'lab' ? ' T changes what Dev does, R resets.' : ''),
      confirm: 'Keep fighting',
      accept: () => (paused = false),
      dismiss: () => (paused = false),
      decline: 'Walk away',
      cancel() {
        record(s, match)
        save(s)
        leave()
      },
      color: '#ffc72c',
    })
  }
  el('#pause').onclick = pause
  el('#hurry').onclick = () => (at = arrival)

  return {
    begin,
    pause,
    get match() {
      return match
    },
    key(code: string, on: boolean) {
      const name = keys[code]
      if (!name) return false
      if (on) down(name)
      else up(name)
      return true
    },
    release,
    frame(dt: number) {
      gamepad()
      audio.ambience('arena', 0)
      if (paused) return
      if (at < arrival) at += dt
      else {
        slow = Math.max(0, slow - dt)
        // One tick a frame at 60 Hz, never zero then two.
        const due = dt * 60 * (slow > 0 && !calm(s) ? 0.32 : 1)
        debt = Math.abs(due - 1) < 0.25 ? 1 : Math.min(6, debt + due)
        for (; debt >= 1; debt--) {
          input.move = held.has('left') === held.has('right') ? 0 : held.has('left') ? -1 : 1
          input.guard = held.has('guard')
          input.jump = hop
          input.act = pressed
          match.step(input, think())
          hop = false
          pressed = null
          for (const e of match.events) {
            arena.on(e, match)
            hear(e)
          }
          match.events.length = 0
        }
        bannerFor -= dt
        if (bannerFor <= 0) show('#banner', false)
        cutFor -= dt
        if (cutFor <= 0) show(cut, false)
      }
      hud(dt)
      arena.frame(dt, match, at)
    },
  }
}
