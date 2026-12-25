import './style.css'
import { counterplay, grooveChain, onBeat, tactics, type Action } from './counterplay'
import { achievements } from './data/achievements'
import { restore, save } from './save'
import {
  advance,
  bonus,
  echoWindow,
  events,
  goldenEvents,
  hushSeconds,
  lungs,
  mood,
  moods,
  playToy,
  type Toy,
  rates,
  tier,
  tiers,
  volume,
  yell,
} from './game'
import { fmt, routes } from './data/economy'
import { stops } from './route'
import { cameras, createScene } from './render/scene'
import { tierColors } from './render/effects'
import { portrait as devPortrait } from './render/faces'
import { audioEngine } from './audio/engine'
import { drawer, el, label, modal } from './drawer'
import { marquee, meter } from './leds'
import { logo } from './logo'

const { state: s, seconds, offline } = restore()
const duel = counterplay(s)
const scene = createScene(el('#bus'), el('#comic'), s, duel)
el('h1').innerHTML = logo
if (scene) play(scene)
else {
  el('#title p').textContent = 'This bus needs WebGL 2. Enable hardware acceleration and reload.'
  el('#hop').hidden = true
}

function play(view: NonNullable<typeof scene>) {
  const audio = audioEngine(s)
  let title = true,
    cam = 0,
    start = -1,
    previous = performance.now(),
    update = 0
  const golden = goldenEvents(s)
  let echo = echoWindow(s)
  const groove = grooveChain()
  const trigger = el('#yell')
  const tactic = el('#tactic')
  let db = volume(s)
  const sign = marquee(el('#sign'))
  const blind = marquee(el('#doors canvas'))
  const vu = meter(el('#vu'))
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ink = (tier: number) => '#' + tierColors[tier].toString(16)
  function kick(selector: string, transform: string[], duration: number) {
    if (!still) el(selector).animate({ transform }, { duration, easing: 'ease-out' })
  }
  function showTactic() {
    tactic.hidden = duel.active < 0
    if (tactic.hidden) return
    const move = tactics[duel.active]
    label('#tactic b', move.icon)
    label('#tactic strong', move.title)
    label('#tactic span', move.hint)
    view.defend(duel.active)
  }
  function prize(amount: number) {
    el('#prize').textContent =
      (s.encore ? 'ENCORE BREAK!' : 'CRASH OUT!') + ' +' + fmt(amount) + ' Aura jackpot'
    sign.flash(s.encore ? 'ENCORE BREAK!' : 'DEV CRASHED OUT!', '#ff7a5c', 2.2)
    audio.ding()
  }
  function counter(action: Action) {
    const win = duel.tryBreak(action)
    if (!win) return
    showTactic()
    view.breakMove(win.move)
    audio.bass()
    toast('+' + fmt(win.burst) + ' Aura • ' + tactics[win.move].reward + '× yell')
    if (win.jackpot) prize(win.jackpot)
    checkAchievements()
    save(s)
  }
  let timeout = 0,
    lastMood = -1,
    lastSave = 0
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-audio]')
  const portrait = el<HTMLCanvasElement>('#dev canvas').getContext('2d')!
  const cord = el<HTMLButtonElement>('#event'),
    charge = el('#lungs'),
    choices = el('#choices')
  const pane = el('aside')
  const chain = el('#echo')
  const tick = el('#echo i')
  let level = 0
  let ticking = false
  const unlocked = new Set(achievements.filter((a) => a.earned(s)))
  const award = el('#award')
  let awardTimeout = 0
  function checkAchievements() {
    const names: string[] = []
    for (const a of achievements) {
      if (unlocked.has(a) || !a.earned(s)) continue
      unlocked.add(a)
      names.push(a.name)
    }
    if (names.length) {
      award.textContent = names.join(' + ') + ' • +' + names.length * 4 + '% Bus Hype'
      award.hidden = false
      clearTimeout(awardTimeout)
      awardTimeout = window.setTimeout(() => (award.hidden = true), 2200)
    }
  }
  const refresh = drawer(s, (reset) => {
    checkAchievements()
    if (reset) {
      audio.brakes()
      audio.fare()
      cam = 0
      golden.end()
      golden.heat = golden.pose = 0
      duel.step(0, volume(s))
      showTactic()
      echo = echoWindow(s)
      toast('All aboard • ' + routes[s.route].line)
      board()
    } else audio.ding()
    hud()
    updateStop()
    audio.mix(level)
    save(s)
  })
  function toast(text: string) {
    const message = el('#toast')
    message.textContent = text
    message.hidden = false
    clearTimeout(timeout)
    timeout = window.setTimeout(() => (message.hidden = true), 1830)
  }
  // The doors shut on the old line and open on the new one.
  const doors = el('#doors')
  function board() {
    if (still) return
    const { line, color } = routes[s.route]
    doors.hidden = false
    blind.say(line, color, 'ALL ABOARD!')
    ;[-101, 101].forEach((away, i) => {
      const shut = 'translateX(' + away + '%)'
      const slide = doors.children[i].animate(
        [
          { transform: shut, easing: 'cubic-bezier(.5,0,.9,.5)' },
          { transform: 'none', offset: 0.1 },
          { transform: 'none', offset: 0.72, easing: 'cubic-bezier(.7,0,.25,1)' },
          { transform: shut },
        ],
        1700,
      )
      slide.onfinish = () => (doors.hidden = true)
    })
  }
  const rateLabel = (n: number) => (n < 100 ? String(+n.toFixed(2)) : fmt(n))
  const progress = el('#loop')
  function updateStop() {
    const count = view.trip.stop + Number(view.trip.boarding)
    progress.style.setProperty('--progress', (count / stops.length) * 100 + '%')
    progress.setAttribute('aria-valuenow', String(count))
    const place = (view.trip.boarding ? 'Now • ' : 'Next • ') + stops[view.trip.stop]
    label('#stop', place)
    const { line, color } = routes[s.route]
    sign.say(line, color, title ? 'ALL ABOARD!' : place.replace(' •', '').toUpperCase())
    el('#stop').classList.toggle('boarding-now', view.trip.boarding)
  }
  function hud() {
    const { click, passive } = rates(s)
    ticking = !!(
      passive ||
      s.crash ||
      s.frenzy ||
      s.storm ||
      s.surge ||
      s.bass ||
      s.pull ||
      s.glance ||
      s.encore
    )
    const r = routes[s.route]
    if (el('#route').textContent !== r.line) {
      label('#route', r.line)
      document.documentElement.style.setProperty('--route', r.color)
    }
    label('#aura', fmt(s.aura))
    label('#income', '+' + rateLabel(click) + '/yell · ' + rateLabel(passive) + '/sec')
    db = volume(s)
    const next = tier(db)
    if (!title && next > level) {
      view.tier(next)
      sign.flash(tiers[next].toUpperCase() + '!', ink(next), 1.9)
    }
    level = next
    label('#db', String(db))
    label('#tier', tiers[level])
    el('#health').style.width = (s.crash ? 0 : 100 - s.damage) + '%'
    const m = mood(s)
    if (m !== lastMood) {
      if (!title && m > lastMood && lastMood >= 0 && m < 5) view.mood(m)
      lastMood = m
      el('#mood').textContent = moods[m]
      el('#dev').dataset.mood = String(m)
      portrait.drawImage(devPortrait(m).canvas, 0, 0)
    }
    const prize = el('#prize')
    const hidden = !s.crash || !prize.textContent
    if (prize.hidden !== hidden) prize.hidden = hidden
    progress.classList.toggle('full', s.encore > 0)
    label(
      '#buff',
      [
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
    label('#quality b', s.resolution + 'p')
    label('#quality span', s.resolution === 320 ? 'PS1' : s.resolution === 480 ? 'Crisp' : 'Clean')
    refresh()
  }
  function flags() {
    buttons.forEach((b) => {
      const key = b.dataset.audio as 'voice' | 'beat' | 'sfx' | 'mute'
      b.setAttribute('aria-pressed', String(s[key]))
      if (key === 'mute') b.textContent = s.mute ? 'Unmute' : 'Mute all'
    })
    el('#mix').classList.toggle('off', s.mute)
  }
  flags()
  const levels = el('#levels')
  el('#mix').onclick = () => {
    levels.hidden = !levels.hidden
    el('#mix').setAttribute('aria-expanded', String(!levels.hidden))
  }
  levels.querySelectorAll('input').forEach((slider, i) => {
    slider.value = String(s.levels[i])
    slider.oninput = () => {
      s.levels[i] = slider.valueAsNumber
      audio.mix(level)
    }
    slider.onchange = () => save(s)
  })
  buttons.forEach(
    (b) =>
      (b.onclick = () => {
        const key = b.dataset.audio as 'voice' | 'beat' | 'sfx' | 'mute'
        s[key] = !s[key]
        flags()
        if (!title) void audio.unlock(level)
        audio.mix(level)
        save(s)
        hud()
      }),
  )
  // Anywhere on the title card is a door.
  function hop() {
    if (!levels.hidden) el('#mix').click()
    title = false
    document.body.classList.remove('boarding')
    void audio.unlock(level)
    audio.brakes()
    previous = performance.now()
    if (seconds >= 60 && offline >= 1)
      modal(
        'While you were away',
        '+' + fmt(offline) + ' Aura',
        'Your crew kept it going for ' +
          Math.floor(seconds / 60) +
          ' min. The driver has requested a transfer.',
        'Collect',
        undefined,
        s.route,
      )
    hud()
    updateStop()
    save(s)
  }
  el('#stage').onclick = (e) => {
    if (title && !(e.target as Element).closest('#sound')) hop()
  }
  function postcard() {
    view.postcard((blob) => {
      if (!blob) return toast('Could not save Postcard')
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'MTD-' + stops[view.trip.stop].replaceAll(' ', '-') + '-' + Date.now() + '.png'
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    })
  }
  el('#postcard').onclick = postcard
  el('#quality').onclick = () => {
    s.resolution = s.resolution === 480 ? 720 : s.resolution === 720 ? 320 : 480
    view.resize()
    hud()
    save(s)
  }
  function camera(i: number) {
    el('#burst').replaceChildren()
    cam = i
    choices.hidden = true
    hud()
  }
  el('#view').onclick = () => (choices.hidden = !choices.hidden)
  cameras.forEach((name, i) => {
    const b = document.createElement('button')
    b.textContent = i + 1 + ' • ' + name
    b.onclick = () => camera(i)
    choices.append(b)
  })
  function collect() {
    const event = golden.active
    const cash = bonus(s, event)
    if (event === 2) {
      golden.pose = 1.4
      sign.flash('STEALTH AURA BONUS!', '#83ffd0', 1.8)
    }
    checkAchievements()
    toast(
      event === 0
        ? '7× AURA FRENZY • ' + s.frenzy + 's'
        : (event === 2 ? 'Sneak Aura Jackpot!' : '5× Click Storm!') + ' +' + fmt(cash) + ' Aura',
    )
    golden.end()
    cord.hidden = true
    audio.ding()
    view.reward()
    hud()
    save(s)
  }
  function toy(name: Toy) {
    const result = playToy(s, name, golden)
    if (result === undefined) return
    if (name === 'cord') audio.stop('bell', level)
    if (result === 'gold') collect()
    else if (result === 'bass') audio.bass()
    else if (result === 'quiet') audio.ding()
    else toast('Stop requested! +' + fmt(result) + ' Aura')
    counter(name)
    hud()
  }
  cord.onclick = () => (golden.active === 0 ? toy('cord') : collect())
  function showEvent() {
    const event = golden.active
    if (cord.hidden !== (event < 0)) cord.hidden = event < 0
    if (event < 0) return
    if (event !== 2) {
      const anchor = view.anchor
      cord.style.setProperty('--x', (anchor.visible ? (anchor.x * 100).toFixed(1) : 50) + '%')
      cord.style.setProperty('--y', (anchor.visible ? (anchor.y * 100).toFixed(1) : 36) + '%')
    }
    if (cord.dataset.bonus !== String(event)) {
      cord.dataset.bonus = String(event)
      label('#event b', events[event])
      if (event !== 2) label('#event span', event === 0 ? 'Pull for 7× Aura!' : 'Tap for Click Storm!')
    }
    if (event === 2) label('#event span', 'Tap or hush ' + (hushSeconds - golden.quiet).toFixed(1) + 's')
  }
  function inhale() {
    if (title || start !== -1) return
    choices.hidden = true
    if (!levels.hidden) el('#mix').click()
    start = performance.now()
    trigger.classList.add('down')
    void audio.unlock(level)
  }
  const lungPower = () => Math.min(1, (performance.now() - start) / 1170)
  function cancel() {
    start = -1
    charge.hidden = true
    trigger.classList.remove('down')
  }
  function release() {
    if (start < 0) return
    const chainHit = echo.tap(performance.now() / 1000)
    const result = yell(s, lungPower(), Math.random(), chainHit, groove(audio.beat()))
    checkAchievements()
    golden.quiet = golden.pose = 0
    chain.classList.remove('ready')
    cancel()
    const lead = view.yell(result)
    audio.shout(result.db, result.mega, result.echo, lead, result.groove)
    vu.hit(result.db)
    const punch = result.mega ? 2 : 1
    kick('#yell', [`scale(${1 + 0.05 * punch},${1 - 0.12 * punch})`, `scale(.98,${1 + 0.04 * punch})`, 'none'], 210)
    kick('#db', [`scale(${1.16 + 0.12 * punch})`, 'none'], 260)
    kick('#dev canvas', [`rotate(${-5 * punch}deg)`, `rotate(${4 * punch}deg)`, `rotate(${-2 * punch}deg)`, 'none'], 290)
    const plus = document.createElement('b')
    plus.textContent =
      (result.echo > 1 ? result.echo + '× ECHO! ' : '') +
      (result.mega ? 'MEGA ECHO ' : '') +
      (result.power > 1 ? result.power + '× ' : '') +
      '+' +
      fmt(result.gain)
    plus.style.left = (result.mega ? 50 : 38 + Math.random() * 24) + '%'
    plus.style.top = Math.random() * 26 + 'px'
    if (result.groove) {
      const tag = document.createElement('small')
      tag.textContent = 'ON-BEAT +50%' + (result.groove > 1 ? ' • ' + result.groove : '')
      plus.prepend(tag)
      plus.style.left = '50%'
    }
    el('#burst').append(plus)
    plus.onanimationend = () => plus.remove()
    if (result.jackpot) prize(result.jackpot)
    if (duel.active >= 0) counter({ mega: result.mega, echo: chainHit, groove: result.groove })
    hud()
  }
  const canvas = el('#bus')
  canvas.onpointermove = (e) => {
    if (!title && !e.buttons && e.pointerType !== 'touch') view.pick(e.offsetX, e.offsetY)
  }
  canvas.onpointerleave = () => view.pick(-1, -1)
  for (const target of [canvas, trigger]) {
    target.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0 || title) return
      if (target === canvas) {
        const prop = view.pick(e.offsetX, e.offsetY, true)
        if (prop === 'dev') {
          counter(prop)
          return hud()
        }
        if (prop) return toy(prop)
      }
      if (target === canvas && golden.active === 1 && view.anchor.visible) {
        const { x, y } = view.anchor
        if (
          Math.abs(e.offsetX - target.clientWidth * x) < Math.max(42, target.clientWidth * 0.086) &&
          Math.abs(e.offsetY - target.clientHeight * y) < Math.max(38, target.clientHeight * 0.095)
        ) {
          collect()
          return
        }
      }
      target.setPointerCapture(e.pointerId)
      inhale()
    }
    target.onpointerup = (e) => {
      if (e.isPrimary) release()
    }
    target.onpointercancel = cancel
  }
  trigger.onclick = (e) => {
    if (!e.detail) {
      inhale()
      release()
    }
  }
  window.addEventListener('keydown', (e) => {
    if (el<HTMLDialogElement>('dialog').open || e.target instanceof HTMLInputElement) return
    if (title) {
      const go = e.code === 'Space' || e.code === 'Enter'
      if (!go || e.repeat || e.target instanceof HTMLButtonElement) return
      e.preventDefault()
      return hop()
    }
    if (e.code === 'Space') {
      e.preventDefault()
      if (!e.repeat) inhale()
    }
    if (e.code === 'KeyP' && !e.repeat && !e.metaKey && !e.ctrlKey) postcard()
    if (/^[1-4]$/.test(e.key)) camera(+e.key - 1)
    if (e.key === 'Escape') {
      choices.hidden = true
      if (!pane.hidden) el('#close').click()
    }
  })
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') release()
  })
  window.addEventListener('blur', cancel)
  window.addEventListener('pagehide', () => {
    if (!title) save(s)
  })
  document.addEventListener('visibilitychange', () => {
    if (!title && document.hidden) save(s)
  })
  let teased = performance.now()
  function frame(now: number) {
    const dt = Math.max(0, Math.min(28800, (now - previous) / 1000))
    previous = now
    if (title && now - teased > 2600) {
      teased = now
      view.tease()
      kick('h1', ['scale(1.07,.95) rotate(-1.4deg)', 'scale(.985,1.02) rotate(.6deg)', 'none'], 330)
    }
    if (!title) {
      if (ticking) advance(s, dt)
      if (now - lastSave > 5000) {
        if (!save(s)) toast('Storage unavailable • playing without saves')
        lastSave = now
      }
      const defense = duel.active
      duel.step(dt, db)
      if (duel.active !== defense) showTactic()
      const active = golden.active
      const heat = golden.heat
      if (golden.step(dt, start !== -1, db)) collect()
      else if (active !== golden.active && golden.active !== -1) {
        audio.ding()
        if (golden.active === 2) hud()
      } else if (heat < 3 && golden.heat >= 3) {
        sign.flash('DRIVER ON PA...', '#ff9462', 1.5)
      }
      if (now - update > 100 && (ticking || !pane.hidden)) {
        hud()
        update = now
      }
    }
    const power = start < 0 ? 0 : lungPower()
    if (power > 0.12) {
      if (charge.hidden) charge.hidden = false
      el('#lungs b').style.left = power * 100 + '%'
      el('#lungs i').style.left = lungs(s) * 100 + '%'
      label(
        '#lungs span',
        power >= lungs(s) && power <= 0.94 ? 'RELEASE!' : power > 0.94 ? 'OUT OF BREATH' : 'LUNG OVERCHARGE',
      )
      charge.style.setProperty('--tension', String(power ** 2))
    }
    const rhythm = echo.phase(now / 1000)
    if (rhythm.active && charge.hidden) {
      if (chain.hidden) chain.hidden = false
      chain.classList.toggle('ready', rhythm.ready)
      label('#echo span', (rhythm.ready ? 'TAP! ' : 'Echo ') + rhythm.next * (s.encore ? 2 : 1) + '×')
      tick.style.transform = 'scaleX(' + Math.min(1, rhythm.progress) + ')'
    } else if (!chain.hidden) chain.hidden = true
    const beat = audio.beat()
    const lit = !title && onBeat(beat)
    if (trigger.classList.contains('beat') !== lit) {
      trigger.classList.toggle('beat', lit)
      if (lit) trigger.dataset.beat = String(Math.round(beat) % 4)
    }
    const pulse = 0.5 + 0.5 * Math.cos(beat * Math.PI * 2)
    sign.step(dt, s.encore > 0)
    if (!doors.hidden) blind.step(dt, false)
    if (!title) vu.step(dt, db, pulse, power)
    const stamps = s.stamps
    const cue = view.frame(
      Math.min(dt, 0.065),
      cam,
      title,
      power,
      golden,
      rhythm.active ? rhythm.progress : -1,
      rhythm.next,
      level,
      pulse,
    )
    if (cue) {
      updateStop()
      audio.stop(cue, level)
      if (cue === 'doors') {
        if (s.encore) {
          audio.bass()
          audio.encore()
          sign.flash('FULL-BUS ENCORE!', '#fff3b0', 2.4)
          view.reward()
        } else if (s.stamps !== stamps) {
          sign.flash('STAMPED! +1% AURA', '#83ffd0', 1.6)
        }
        if (s.stamps !== stamps) {
          kick('#loop', ['scaleY(1.6)', 'none'], 340)
          save(s)
        }
        hud()
      }
    }
    if (golden.active >= 0 || !cord.hidden) showEvent()
    requestAnimationFrame(frame)
  }
  hud()
  updateStop()
  requestAnimationFrame(frame)
}
