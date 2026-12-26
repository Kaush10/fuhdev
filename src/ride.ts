import type { Audio } from './audio/engine'
import { jukebox, type Clip } from './audio/clips'
import { counterplay, clapback, huddle, parry, tactics, type Action } from './counterplay'
import { achievements, settle } from './data/achievements'
import { cupNames } from './data/badges'
import { bosses, challenges, tally } from './data/challenges'
import { fmt, routes } from './data/economy'
import { bonus, events, goldenEvents, hushSeconds, playToy, strikes, warn, type Toy } from './driver'
import {
  advance, finaleOpen, fareMet, lungs, lungTime, mood, moods, rates, ready, tier, tiers, volume, yell, type Ride, type Yell,
} from './game'
import { marquee, meter } from './leds'
import { tierColors } from './render/effects'
import { portrait, devFaces } from './render/faces'
import { calm, cameras, createBus, type Corner, type Stage } from './render/scene'
import { beatWindow, echoWindow, grooveChain, onBeat } from './rhythm'
import { lap, stops } from './route'
import { keep, save } from './save'
import { collect, starsFor, trial, type Kind, type Trial } from './trials'
import { css, el, label, modal, show, toast } from './ui/dom'

type Host = {
  open: (tab?: string) => void
  finale: () => void
  // The hub or a dialog is over the bus. Dev and the driver wait.
  busy: () => boolean
}

export function createRide(stage: Stage, s: Ride, audio: Audio, host: Host) {
  let duel = counterplay(s)
  // Boss runs bring their own set of defenses. The cabin just watches whichever is live.
  const stance = {
    get active() {
      return duel.active
    },
  }
  const bus = createBus(stage, s, stance)
  const golden = goldenEvents(s)
  const echo = echoWindow(s)
  const groove = grooveChain()
  const sign = marquee(el('#sign'))
  const vu = meter(el('#vu'))
  const trigger = el('#yell'),
    canvas = el('#bus'),
    cord = el('#event'),
    tactic = el('#tactic'),
    lungsBar = el('#lungs'),
    chain = el('#echo'),
    tick = el('#echo i'),
    choices = el('#choices'),
    progress = el('#loop')
  const mug = el<HTMLCanvasElement>('#dev canvas').getContext('2d')!
  let live = false,
    cam = 0,
    start = -1,
    hudAt = 0,
    savedAt = 0,
    level = 0,
    db = volume(s),
    lastMood = -1,
    clap = 0,
    laugh = 0,
    inhaled = false
  let run: Trial | undefined,
    lead = 0,
    glanceIn = 0
  let corner: Corner = { ready: false, rival: false, seats: [] }

  function kick(selector: string, transform: string[], duration: number) {
    if (!calm(s)) el(selector).animate({ transform }, { duration, easing: 'ease-out' })
  }

  /* Dev's defenses */
  function showTactic() {
    show(tactic, duel.active >= 0)
    if (duel.active < 0) return
    const { icon, title, hint } = tactics[duel.active]
    label('#tactic b', icon)
    label('#tactic strong', title)
    label('#tactic span', hint)
    tactic.dataset.move = String(duel.active)
  }
  function raise(move: number) {
    const line = move === clapback ? clap++ % 3 : 0
    showTactic()
    bus.speech.defend(move, line)
    if (move === 1) audio.play('sfx-phone-buzz')
    else if (move === 2) audio.say('friend-ginger-1', 2)
    else if (move === clapback) audio.say(('dev-clapback-' + (line + 1)) as Clip, 3)
  }
  // Dev got the last word. It costs the streak you built, never the bank.
  function missed(move: number) {
    showTactic()
    if (move === clapback) {
      echo.reset()
      groove.reset()
      toast('He got the last word. Streak lost.')
      sign.flash('TOO EARLY OR TOO LATE', '#ff7a5c', 1.6)
    }
    if (run) bus.react('gloat', 0.8)
    run?.note({ type: 'miss' })
  }
  function counter(action: Action) {
    const outcome = duel.tryBreak(action)
    if (!outcome) return false
    if ('missed' in outcome) {
      missed(outcome.missed!)
      return true
    }
    const { move, burst, jackpot } = outcome
    showTactic()
    bus.breakMove(move)
    if (move === 0) audio.play('sfx-airpods-break')
    audio.play('sfx-crowd-roar', { gain: 0.5 })
    audio.say(move === huddle ? 'friend-laugh-2' : 'adlib-cooked', 2, 0.15)
    toast(tactics[move].title + ' broken • +' + fmt(burst) + ' Aura' + (move === clapback ? ' • +1 Cred' : ''))
    if (jackpot) prize(jackpot)
    run?.note({ type: move === clapback ? 'parry' : 'break' })
    honors()
    return true
  }
  function prize(amount: number) {
    label('#prize', (s.encore ? 'ENCORE BREAK!' : 'CRASH OUT!') + ' +' + fmt(amount) + ' Aura jackpot')
    sign.flash(s.encore ? 'ENCORE BREAK!' : 'DEV CRASHED OUT!', '#ff7a5c', 2.2)
    audio.play('sfx-crashout-boom')
    audio.say('dev-crashout-1', 3, 0.5)
    run?.note({ type: 'crash' })
  }

  let awardTimer = 0
  const known = new Set(achievements.filter((a) => a.earned(s)))
  function honors() {
    settle(s)
    const fresh = achievements.filter((a) => !known.has(a) && a.earned(s))
    if (!fresh.length) return
    for (const a of fresh) known.add(a)
    label('#award', (fresh.length > 1 ? fresh.length + ' new honors' : fresh[0].name) + ' • +' + fresh.length * 2 + ' Cred')
    show('#award', true)
    clearTimeout(awardTimer)
    awardTimer = window.setTimeout(() => show('#award', false), 2600)
  }

  /* The driver */
  function collectEvent() {
    const event = golden.active
    if (run) {
      run.note({ type: 'hush' })
      golden.end()
      sign.flash('SHE LOOKED AWAY', '#83ffd0', 1.2)
      audio.play('sfx-pa-click')
      return
    }
    const cash = bonus(s, event)
    if (event === 2) {
      golden.pose = 1.4
      sign.flash('STEALTH AURA BONUS!', '#83ffd0', 1.8)
      audio.say('driver-calm', 4)
      toast('Sneak jackpot +' + fmt(cash) + ' Aura • +3 Cred')
    } else toast(event === 0 ? '7× AURA FRENZY • ' + s.frenzy + 's' : '5× Click Storm! +' + fmt(cash) + ' Aura')
    golden.end()
    show(cord, false)
    audio.play('sfx-ui-unlock')
    bus.reward()
    honors()
    save(s)
  }
  function ignored() {
    if (run) {
      run.note({ type: 'caught' })
      bus.react('freeze', 1.1)
      audio.say('driver-warn-1', 4)
      return
    }
    const strike = warn(s)
    audio.play('sfx-pa-click')
    audio.say(strike === 1 ? 'driver-warn-1' : strike === 2 ? 'driver-warn-2' : 'driver-kick', 5, 0.2)
    bus.react('freeze', 1.3)
    bus.speech.snitch()
    if (strike < strikes) sign.flash('WARNING ' + strike + ' OF ' + strikes, '#ff9462', 2.4)
    else {
      sign.flash('SILENT RIDE', '#ff5a3c', 3)
      bus.speech.hush()
      cancel()
      honors()
    }
    save(s)
  }

  function toy(name: Toy) {
    if (s.silent) return
    const result = run ? undefined : playToy(s, name, golden)
    if (name === 'cord') audio.play('sfx-pullcord')
    if (name === 'speaker' && s.owned[4]) audio.play('sfx-megaphone', { rate: 0.6 })
    if (result === 'gold') collectEvent()
    else if (result === 'quiet') quiet()
    else if (typeof result === 'number') toast('Stop requested! +' + fmt(result) + ' Aura')
    counter(name)
    hud()
  }
  function quiet() {
    audio.play('sfx-pa-click')
    audio.say('adlib-actcasual', 3, 0.15)
  }
  function showEvent() {
    const event = golden.active
    show(cord, event >= 0)
    if (event < 0) return
    if (event !== 2) {
      const { visible, x, y } = bus.anchor
      cord.style.setProperty('--x', (visible ? (x * 100).toFixed(1) : 50) + '%')
      cord.style.setProperty('--y', (visible ? (y * 100).toFixed(1) : 36) + '%')
    }
    if (cord.dataset.bonus !== String(event)) {
      cord.dataset.bonus = String(event)
      label('#event b', events[event])
      if (event !== 2) label('#event span', event === 0 ? 'Pull for 7× Aura!' : 'Tap for Click Storm!')
    }
    if (event === 2) label('#event span', 'Hush for ' + Math.max(0, hushSeconds(s) - golden.quiet).toFixed(1) + 's')
  }

  /* Timed runs */
  function begin(kind: Kind) {
    run = trial(s, kind)
    const { rules } = run
    duel = counterplay(s, rules.tactics ?? [], rules.rest)
    duel.time = 1
    golden.end()
    golden.heat = golden.pose = 0
    glanceIn = rules.glance ?? 0
    lead = 2.6
    bus.react('cheer', 0)
    corner = { ready: true, rival: !!rules.tactics, seats: 'boss' in kind ? bosses[kind.boss].seconds : [] }
    echo.reset()
    groove.reset()
    cancel()
    camera(0)
    showTactic()
    audio.play('sfx-boss-klaxon')
    if ('boss' in kind) audio.say('dev-boss-intro', 4, 0.5)
    else if (rules.tactics?.[0] === clapback) audio.say('dev-intro-middleschool-2', 4, 0.5)
    sign.flash(rules.name.toUpperCase().replace(/[^A-Z0-9 &,'-]/g, ' '), '#ffd32b', 2.6)
    music()
    hud()
  }
  function leave() {
    run = undefined
    duel = counterplay(s)
    golden.end()
    golden.heat = 0
    showTactic()
    music()
    hud()
  }
  function forfeit() {
    show(choices, false)
    if (!run) return
    modal({
      title: run.rules.name,
      value: 'Give up?',
      body: 'The clock is stopped. Leaving costs nothing but the run.',
      confirm: 'Keep going',
      decline: 'Leave the run',
      cancel: leave,
      color: routes[s.route].color,
    })
  }
  function finish(done: Trial) {
    const { kind, rules, reason } = done
    const boss = 'boss' in kind
    const color = boss ? routes[kind.boss].color : undefined
    bus.react(done.state === 'lost' ? 'gloat' : 'cheer', 2.2)
    bus.speech.result(done.state !== 'lost')
    if (done.state === 'lost') {
      leave()
      audio.say('friend-laugh-1', 3)
      modal({
        title: boss ? 'Showdown lost' : 'Run over',
        value: reason,
        body: `${tally(`${Math.floor(done.score)} of ${rules.goal}`, rules.unit)}. ${boss ? 'Echoes, megas and the beat hit hardest.' : 'Nothing lost but pride.'}`,
        confirm: 'Run it back',
        accept: () => begin(kind),
        decline: 'Back to the ride',
        color,
      })
      return
    }
    const stars = starsFor(done)
    const paid = collect(s, done)
    leave()
    honors()
    save(s)
    audio.play('sfx-victory')
    audio.play('sfx-crowd-roar', { gain: 0.6, delay: 0.3 })
    bus.reward()
    const earned = `+${paid.cred} Street Cred${paid.aura ? ' and +' + fmt(paid.aura) + ' Aura' : ''}. `
    if (boss) {
      const open = ready(s)
      modal({
        title: bosses[kind.boss].name,
        value: '★'.repeat(stars) + '☆'.repeat(3 - stars),
        body: earned + (open ? 'The driver will print your transfer now.' : finaleOpen(s) ? 'One stop left. Bring a jacket.' : fareMet(s) || kind.boss !== s.route ? '' : `Earn ${fmt(routes[s.route].fare)} Aura on this ride and the transfer is yours.`),
        confirm: open ? 'See the map' : 'Keep riding',
        accept: open ? () => host.open('map') : undefined,
        color,
      })
    } else {
      const { relic, perk } = challenges[kind.challenge]
      modal({ title: 'Challenge cleared • ' + cupNames[stars], value: relic, body: earned + (paid.first ? 'Relic yours for good: ' + perk + '.' : 'Relic already on the shelf.'), confirm: 'Keep riding' })
    }
    hud()
  }
  function showRun() {
    show('#run', !!run)
    if (!run) return
    const { rules, score, time, strikes: marks } = run
    const box = el('#run')
    label(el('b', box), rules.name)
    label(el('strong', box), lead > 0 ? 'READY' : Math.ceil(time) + 's')
    label('#lives', '●'.repeat(rules.strikes - marks) + '○'.repeat(marks))
    el('i i', box).style.transform = `scaleX(${Math.min(1, score / rules.goal)})`
    label(el('small', box), lead > 0 ? rules.brief : tally(`${Math.floor(score)} / ${rules.goal}`, rules.unit))
  }

  /* HUD */
  const rate = (n: number) => (n < 100 ? String(+n.toFixed(2)) : fmt(n))
  function updateStop() {
    const { stop, boarding } = bus.trip
    const count = (stop % lap) + Number(boarding)
    progress.style.setProperty('--progress', (count / lap) * 100 + '%')
    progress.setAttribute('aria-valuenow', String(count))
    const { line, color } = routes[s.route]
    label('#stop', (boarding ? 'Now • ' : 'Next • ') + stops[stop])
    sign.say(line, color, live ? (boarding ? 'NOW ' : 'NEXT ') + stops[stop] : 'ALL ABOARD!')
  }
  function gate() {
    const next = run || s.silent ? '' : finaleOpen(s) ? 'final' : ready(s) ? 'transfer' : fareMet(s) && !s.beaten ? 'boss' : ''
    show('#gate', !!next)
    if (!next) return
    el('#gate').dataset.next = next
    label('#gate', next === 'final' ? "Final stop: Green St McDonald's →" : next === 'transfer' ? 'Transfer ready →' : 'Boss showdown: ' + bosses[s.route].name + ' →')
  }
  function hud() {
    const { click, passive } = rates(s)
    const r = routes[s.route]
    if (el('#route').textContent !== r.line) {
      label('#route', r.line)
      document.documentElement.style.setProperty('--route', r.color)
    }
    label('#aura', fmt(s.aura))
    label('#income', '+' + rate(click) + '/yell · ' + rate(passive) + '/sec')
    db = volume(s)
    const next = tier(db)
    if (live && next > level) {
      bus.speech.tier(next)
      sign.flash(tiers[next].toUpperCase() + '!', css(tierColors[next]), 1.9)
      audio.say(laugh++ % 2 ? 'friend-laugh-2' : 'friend-laugh-1', 1)
      audio.mix(next)
    }
    level = next
    label('#db', String(db))
    label('#tier', tiers[level])
    el('#health').style.transform = `scaleX(${s.crash ? 0 : 1 - s.damage / 100})`
    const m = mood(s)
    if (m !== lastMood) {
      if (live && m > lastMood && lastMood >= 0 && m < 5) {
        bus.speech.mood(m)
        if (!run && m > 1) audio.say(m === 2 ? 'dev-annoyed-1' : m === 3 ? 'adlib-heshaking' : 'dev-annoyed-2', 1)
      }
      lastMood = m
      label('#mood', moods[m])
      el('#dev').dataset.mood = String(m)
      mug.clearRect(0, 0, 32, 32)
      mug.drawImage(portrait(0, devFaces[m]).canvas, 0, 0)
    }
    show('#prize', s.crash > 0 && !!el('#prize').textContent)
    progress.classList.toggle('full', s.encore > 0)
    show('#strikes', !run && (s.warnings > 0 || golden.heat >= 2))
    document.querySelectorAll('#strikes i').forEach((lamp, i) => lamp.classList.toggle('on', i < s.warnings))
    trigger.classList.toggle('silent', s.silent > 0)
    label('#yell span', s.silent ? 'Shhh… ' + Math.ceil(s.silent) + 's' : 'Fuh You Dev!')
    label(
      '#buff',
      [
        s.silent && 'SILENT RIDE • PASSIVE AURA PAUSED',
        s.encore && 'ENCORE • 2× ECHO • ' + Math.ceil(s.encore) + 's',
        s.bass > 4 && '2× BASS • ' + Math.ceil(s.bass - 4) + 's',
        s.frenzy && '7× FRENZY • ' + Math.ceil(s.frenzy) + 's',
        s.surge && '+25 dB • ' + Math.ceil(s.surge) + 's',
        s.storm && '5× CLICKS • ' + Math.ceil(s.storm) + 's',
      ]
        .filter(Boolean)
        .join(' · '),
    )
    label('#view', cameras[cam])
    gate()
    showRun()
  }
  el('#gate').onclick = () => {
    const { next } = el('#gate').dataset
    if (next === 'final') host.finale()
    else if (next === 'transfer') host.open('map')
    else begin({ boss: s.route })
  }

  /* Yelling */
  const lungPower = () => Math.min(1, (performance.now() - start) / (1000 * lungTime(s)))
  function inhale() {
    if (!live || start !== -1) return
    void audio.unlock()
    if (s.silent) return kick('#yell', ['translateX(-5px)', 'translateX(4px)', 'none'], 180)
    show(choices, false)
    start = performance.now()
    inhaled = false
    trigger.classList.add('down')
  }
  function cancel() {
    start = -1
    show(lungsBar, false)
    trigger.classList.remove('down')
  }
  function release(first = false) {
    if (start < 0 && !first) return
    const power = first ? 0.3 : lungPower()
    const beat = audio.beat()
    const caught = echo.tap(performance.now() / 1000)
    const streak = groove.tap(beat, audio.bpm, beatWindow(s))
    // Which beat it landed on, so a second tap on the same one is not a new hit.
    const landed = streak ? Math.max(1, Math.round(beat) + 1) : 0
    const result = yell(s, power, Math.random(), caught, streak)
    golden.quiet = golden.pose = 0
    chain.classList.remove('ready')
    cancel()
    audio.shout(result, bus.yell(result), power)
    vu.hit(result.db)
    const guarded = duel.active >= 0
    const answered = guarded && counter({ mega: result.mega, echo: caught, groove: landed })
    if (lead <= 0) run?.note({ type: 'yell', mega: result.mega, echo: caught, groove: landed, blocked: guarded && !answered })
    react(result, first)
    if (result.jackpot) prize(result.jackpot)
    honors()
    hud()
  }
  function react({ mega, echo: times, power, gain, groove: streak }: Yell, first: boolean) {
    const punch = mega ? 2 : 1
    kick('#yell', [`scale(${1 + 0.05 * punch},${1 - 0.12 * punch})`, `scale(.98,${1 + 0.04 * punch})`, 'none'], 210)
    kick('#db', [`scale(${1.16 + 0.12 * punch})`, 'none'], 260)
    kick('#dev canvas', [`rotate(${-5 * punch}deg)`, `rotate(${4 * punch}deg)`, `rotate(${-2 * punch}deg)`, 'none'], 290)
    const plus = document.createElement('b')
    plus.textContent = first
      ? 'FUH YOU DEV!'
      : (times > 1 ? times + '× ECHO! ' : '') + (mega ? 'MEGA ECHO ' : '') + (power > 1 ? power + '× ' : '') + '+' + fmt(gain)
    plus.style.left = (mega || first || streak ? 50 : 38 + Math.random() * 24) + '%'
    if (first) plus.className = 'first'
    else plus.style.bottom = Math.random() * 26 + 'px'
    if (streak && !first) {
      const tag = document.createElement('small')
      tag.textContent = 'ON BEAT' + (streak > 1 ? ' • ' + streak : '')
      plus.prepend(tag)
    }
    el('#burst').append(plus)
    plus.onanimationend = () => plus.remove()
  }

  /* Input */
  canvas.onpointermove = (e) => {
    if (live && !e.buttons && e.pointerType !== 'touch') bus.pick(e.offsetX, e.offsetY)
  }
  canvas.onpointerleave = () => bus.pick(-1, -1)
  for (const target of [canvas, trigger]) {
    target.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0 || !live) return
      if (target === canvas) {
        const prop = bus.pick(e.offsetX, e.offsetY, true)
        if (prop === 'dev') {
          counter(prop)
          return hud()
        }
        if (prop) return toy(prop)
        const { x, y, visible } = bus.anchor
        const { clientWidth: w, clientHeight: h } = target
        if (golden.active === 1 && visible && Math.abs(e.offsetX - w * x) < Math.max(42, w * 0.086) && Math.abs(e.offsetY - h * y) < Math.max(38, h * 0.095))
          return collectEvent()
      }
      target.setPointerCapture(e.pointerId)
      inhale()
    }
    target.onpointerup = (e) => {
      if (e.isPrimary) release()
    }
    target.onpointercancel = cancel
  }
  // Switches and screen readers click without a pointer.
  trigger.onclick = (e) => {
    if (e.detail) return
    inhale()
    release()
  }
  cord.onclick = () => (golden.active === 0 ? toy('cord') : golden.active === 1 ? collectEvent() : undefined)
  function camera(i: number) {
    el('#burst').replaceChildren()
    cam = i
    show(choices, false)
    label('#view', cameras[cam])
  }
  el('#view').onclick = () => {
    show(choices, !!choices.hidden)
    el('#view').setAttribute('aria-expanded', String(!choices.hidden))
  }
  cameras.forEach((name, i) => {
    const b = document.createElement('button')
    b.textContent = i + 1 + ' • ' + name
    b.onclick = () => camera(i)
    choices.append(b)
  })
  function postcard() {
    bus.postcard((blob) => {
      if (!blob) return toast('Could not save Postcard')
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'MTD-' + stops[bus.trip.stop].replaceAll(' ', '-') + '-' + Date.now() + '.png'
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    })
  }
  el('#postcard').onclick = postcard

  function music() {
    void audio.music(run ? 'fight' : s.jukebox >= 0 ? jukebox[s.jukebox] : routes[s.route].track)
  }
  // Everything the last ride left mid-air: moves, prompts, streaks and timers.
  function reset() {
    run = undefined
    duel = counterplay(s)
    golden.end()
    golden.heat = golden.pose = 0
    echo.reset()
    groove.reset()
    cancel()
    showTactic()
    showEvent()
    label('#prize', '')
    bus.trip.restart()
    bus.dress()
    bus.resume()
    known.clear()
    for (const a of achievements) if (a.earned(s)) known.add(a)
    lastMood = -1
    level = tier(volume(s))
    music()
    updateStop()
    hud()
  }

  return {
    bus,
    sign,
    begin,
    hud,
    music,
    reset,
    inhale,
    release,
    cancel,
    camera,
    postcard,
    updateStop,
    honors,
    get running() {
      return !!run
    },
    quit: leave,
    forfeit,
    // Hands the bus over: the first yell after the cold open is on the house.
    board(answer = false) {
      live = true
      level = tier(volume(s))
      music()
      hud()
      updateStop()
      if (answer) release(true)
    },
    park() {
      live = false
      cancel()
    },
    frame(now: number, dt: number, mode: 'title' | 'intro' | 'ride', at: number, cover: number) {
      const beat = audio.beat()
      const idle = Math.min(dt, 0.25)
      if (live) {
        advance(s, dt)
        // Back after a while. Give the cloud a moment to hand over a newer ride before saving this one.
        if (dt > 5) savedAt = now
        if (now - savedAt > 5000) {
          if (!keep(s)) toast('Storage unavailable • playing without saves')
          savedAt = now
        }
        if (!host.busy()) step(idle)
        if (now - hudAt > 100) {
          hud()
          hudAt = now
        }
      }
      const power = start < 0 ? 0 : lungPower()
      if (power > 0.12) {
        if (!inhaled) audio.play('sfx-inhale', { gain: 0.6 })
        inhaled = true
        show(lungsBar, true)
        el('#lungs b').style.left = power * 100 + '%'
        el('#lungs i').style.left = lungs(s) * 100 + '%'
        label('#lungs span', power > 0.94 ? 'OUT OF BREATH' : power >= lungs(s) ? 'RELEASE!' : 'LUNG OVERCHARGE')
      }
      const rhythm = echo.phase(now / 1000)
      const ringing = live && rhythm.active && !!lungsBar.hidden
      show(chain, ringing)
      if (ringing) {
        chain.classList.toggle('ready', rhythm.ready)
        label('#echo span', (rhythm.ready ? 'TAP! ' : 'Echo ') + rhythm.next * (s.encore ? 2 : 1) + '×')
        tick.style.transform = `scaleX(${Math.min(1, rhythm.progress)})`
      }
      const lit = live && !s.silent && onBeat(beat, audio.bpm, beatWindow(s))
      if (trigger.classList.contains('beat') !== lit) {
        trigger.classList.toggle('beat', lit)
        if (lit) trigger.dataset.beat = String(((Math.round(beat) % 4) + 4) % 4)
      }
      const pulse = 0.5 + 0.5 * Math.cos(beat * Math.PI * 2)
      sign.step(dt, s.encore > 0)
      if (live) vu.step(dt, db, pulse, power)
      const stamps = s.stamps
      const { cue, thunder } = bus.frame({
        dt: Math.min(dt, 0.065),
        cam, mode, at, cover, inhale: power, golden, pulse,
        echo: rhythm.active ? rhythm.progress : -1,
        next: rhythm.next,
        tier: level,
        run: run && corner,
        hold: host.busy(),
      })
      if (thunder) audio.play('sfx-thunder', { gain: 0.7, delay: 0.25 })
      audio.ambience(routes[s.route].weather, mode === 'title' ? 0.4 : bus.trip.speed)
      if (cue) arrive(cue, stamps)
      if (live) showEvent()
    },
  }

  function step(dt: number) {
    if (run && lead > 0) {
      if (!s.silent) lead -= dt
      corner.ready = lead > 0
      return
    }
    if (run) {
      run.step(dt)
      if (run.rules.glance && golden.active !== 2 && (glanceIn -= dt) <= 0) {
        s.glance = 0
        golden.checkMirror()
        glanceIn = run.rules.glance
        quiet()
      }
    }
    if (!run || run.rules.tactics) {
      const turn = s.silent ? undefined : duel.step(dt, run ? Infinity : db)
      if (turn && 'raised' in turn) raise(turn.raised)
      else if (turn) missed(turn.missed)
      if (duel.active === clapback) {
        // Red while he talks, green on the last word.
        const phase = duel.open ? 'open' : 'wait'
        if (tactic.dataset.phase !== phase) {
          tactic.dataset.phase = phase
          label('#tactic strong', phase === 'open' ? 'NOW! YELL!' : tactics[clapback].title)
        }
        el('#tactic > i').style.transform = `scaleX(${Math.min(1, duel.age / parry.from)})`
      } else if (duel.active >= 0) {
        delete tactic.dataset.phase
        el('#tactic > i').style.transform = `scaleX(${Math.max(0, duel.time / 8)})`
        if (duel.active === huddle) label('#tactic span', 'On-beat yells ' + '●'.repeat(duel.streak) + '○'.repeat(3 - duel.streak))
      } else show(tactic, false)
    }
    // Challenge glances are the only thing the driver does during a run.
    if (!run || golden.active === 2) {
      const { active, heat } = golden
      const verdict = s.silent ? undefined : golden.step(dt, start !== -1, run ? 0 : db)
      if (verdict === 'hushed') collectEvent()
      else if (verdict === 'ignored') ignored()
      else if (active !== golden.active && golden.active === 2) {
        quiet()
        hud()
      } else if (active !== golden.active && golden.active !== -1) audio.play('sfx-ui-unlock', { gain: 0.6 })
      else if (heat < 2 && golden.heat >= 2) bus.speech.lookout(false)
      else if (heat < 3 && golden.heat >= 3) {
        bus.speech.lookout(true)
        audio.play('sfx-pa-click')
        sign.flash('DRIVER ON PA...', '#ff9462', 1.5)
      }
    }
    if (run && run.state !== 'live') finish(run)
  }
  function arrive(cue: 'bell' | 'doors' | 'engine', stamps: number) {
    updateStop()
    if (cue === 'bell') audio.play('sfx-pullcord', { gain: 0.6 })
    if (cue !== 'doors') return
    audio.play('sfx-airbrakes', { gain: 0.7 })
    audio.play('sfx-doors', { gain: 0.7, delay: 0.3 })
    if (s.encore) {
      audio.play('sfx-bus-horn', { gain: 0.6 })
      audio.play('sfx-crowd-roar', { gain: 0.7, delay: 0.2 })
      sign.flash('FULL-BUS ENCORE!', '#fff3b0', 2.4)
      bus.reward()
    } else if (s.stamps !== stamps) sign.flash('STAMPED! +1% AURA', '#83ffd0', 1.6)
    if (s.stamps !== stamps) {
      kick('#loop', ['scaleY(1.6)', 'none'], 340)
      honors()
      save(s)
    }
    hud()
  }
}
