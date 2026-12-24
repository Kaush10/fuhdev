import './style.css'
import { achievements } from './data/achievements'
import { restore, save } from './save'
import {
  advance,
  bonus,
  echoWindow,
  events,
  goldenEvents,
  lungs,
  mood,
  moods,
  rates,
  tier,
  tiers,
  volume,
  yell,
} from './game'
import { fmt, routes } from './data/economy'
import { stops } from './render/route'
import { cameras, createScene } from './render/scene'
import { portrait as devPortrait } from './render/characters'
import { audioEngine } from './audio/engine'
import { drawer, el, label, modal } from './drawer'
import { logo } from './logo'

const { state: s, seconds, offline } = restore()
const scene = createScene(el('#bus'), s)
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
  const golden = goldenEvents(s.gold)
  let echo = echoWindow(s)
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
      cam = 0
      golden.end()
      echo = echoWindow(s)
      toast('All aboard • ' + routes[s.route].line)
    } else audio.ding()
    hud()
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
  const rateLabel = (n: number) => (n < 100 ? String(+n.toFixed(2)) : fmt(n))
  function updateStop() {
    label('#stop', (view.trip.boarding ? 'Now • ' : 'Next • ') + stops[view.trip.stop])
    el('#stop').classList.toggle('boarding-now', view.trip.boarding)
  }
  function hud() {
    const { click, passive } = rates(s)
    ticking = !!(passive || s.crash || s.frenzy || s.storm || s.surge)
    const r = routes[s.route]
    label('#route', r.line)
    el('#route').style.setProperty('--route', r.color)
    label('#aura', fmt(s.aura))
    label('#income', '+' + rateLabel(click) + '/yell · ' + rateLabel(passive) + ' Aura/sec')
    const db = volume(s)
    level = tier(db)
    label('#db', String(db))
    label('#tier', tiers[level])
    el('#loud').style.clipPath = 'inset(0 ' + Math.max(0, 100 - db / 1.8) + '% 0 0)'
    el('#health').style.width = (s.crash ? 0 : 100 - s.damage) + '%'
    const m = mood(s)
    if (m !== lastMood) {
      lastMood = m
      el('#mood').textContent = moods[m]
      portrait.drawImage(devPortrait(m).canvas, 0, 0)
    }
    const prize = el('#prize')
    const hidden = !s.crash || !prize.childElementCount
    if (prize.hidden !== hidden) prize.hidden = hidden
    label(
      '#buff',
      [
        s.frenzy && '7× FRENZY • ' + Math.ceil(s.frenzy) + 's',
        s.surge && '+25 dB • ' + Math.ceil(s.surge) + 's',
        s.storm && '5× CLICKS • ' + Math.ceil(s.storm) + 's',
      ]
        .filter(Boolean)
        .join(' · '),
    )
    label('#view', cameras[cam])
    label(
      '#quality',
      s.resolution + 'p ' + (s.resolution === 320 ? 'PS1' : s.resolution === 480 ? 'Crisp' : 'Clean'),
    )
    refresh(performance.now())
  }
  function flags() {
    buttons.forEach((b) => {
      const key = b.dataset.audio as 'voice' | 'beat' | 'sfx' | 'mute'
      b.setAttribute('aria-pressed', String(s[key]))
      if (key === 'mute') b.textContent = s.mute ? 'Unmute' : 'Mute all'
    })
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
  el('#hop').onclick = () => {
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
      )
    save(s)
  }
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
  }
  cord.onclick = collect
  function showEvent() {
    const event = golden.active
    cord.hidden = event < 0
    if (event < 0) return
    const anchor = view.anchor
    cord.style.setProperty('--x', (anchor.visible ? anchor.x * 100 : 50) + '%')
    cord.style.setProperty('--y', (anchor.visible ? anchor.y * 100 : 36) + '%')
    if (cord.dataset.bonus !== String(event)) {
      cord.dataset.bonus = String(event)
      cord.disabled = event === 2
      label('#event b', events[event])
    }
    label(
      '#event span',
      event === 0
        ? 'Pull for 7× Aura!'
        : event === 1
          ? 'Tap for Click Storm!'
          : 'Quiet for ' + (1.5 - golden.quiet).toFixed(1) + 's',
    )
  }
  function inhale() {
    if (title || start !== -1) return
    choices.hidden = true
    if (!levels.hidden) el('#mix').click()
    start = performance.now()
    el('#yell').classList.add('down')
    void audio.unlock(level)
  }
  const lungPower = () => Math.min(1, (performance.now() - start) / 1170)
  function cancel() {
    start = -1
    charge.hidden = true
    el('#yell').classList.remove('down')
  }
  function release() {
    if (start < 0) return
    const result = yell(s, lungPower(), Math.random(), echo.tap(performance.now() / 1000))
    checkAchievements()
    golden.quiet = 0
    chain.classList.remove('ready')
    cancel()
    view.yell(result.mega)
    audio.shout(result.db, result.mega, result.echo)
    const plus = document.createElement('b')
    plus.textContent =
      (result.echo > 1 ? result.echo + '× ECHO! ' : '') +
      (result.mega ? 'MEGA ECHO ' : '') +
      (result.power > 1 ? result.power + '× ' : '') +
      '+' +
      fmt(result.gain)
    plus.style.left = (result.mega ? 50 : 38 + Math.random() * 24) + '%'
    plus.style.top = 45 + Math.random() * 8 + '%'
    el('#burst').append(plus)
    plus.onanimationend = () => plus.remove()
    if (result.jackpot) {
      const comeback = [
        '“I can HEAR you, bro.”',
        '“I was reading the terms.”',
        '“Y’all missed your stop.”',
        '“My phone was OFF.”',
        '“Is walking still free?”',
        '“Who gave you the PA?”',
      ][(s.crashes - 1) % 6]
      el('#prize').innerHTML =
        'CRASH OUT!<small>' + comeback + '</small><small>+' + fmt(result.jackpot) + ' Aura jackpot</small>'
      audio.ding()
    }
    hud()
  }
  for (const target of [el('#bus'), el('#yell')]) {
    target.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0 || title) return
      if (target === el('#bus') && golden.active >= 0 && golden.active < 2 && view.anchor.visible) {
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
  el('#yell').onclick = (e) => {
    if (!e.detail) {
      inhale()
      release()
    }
  }
  window.addEventListener('keydown', (e) => {
    if (title || el<HTMLDialogElement>('dialog').open || e.target instanceof HTMLInputElement) return
    if (e.code === 'Space') {
      e.preventDefault()
      if (!e.repeat) inhale()
    }
    if (/^[1-4]$/.test(e.key)) camera(+e.key - 1)
    if (e.key === 'Escape') {
      choices.hidden = true
      el('aside').hidden = true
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
  function frame(now: number) {
    const dt = Math.max(0, Math.min(28800, (now - previous) / 1000))
    previous = now
    if (!title) {
      if (ticking) advance(s, dt)
      if (now - lastSave > 5000) {
        if (!save(s)) toast('Storage unavailable • playing without saves')
        lastSave = now
      }
      const active = golden.active
      if (golden.step(dt, start !== -1)) collect()
      else if (active !== golden.active && golden.active !== -1) audio.ding()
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
      label('#echo span', rhythm.ready ? 'TAP! ' + rhythm.next + '×' : 'Echo ' + rhythm.next + '×')
      tick.style.transform = 'scaleX(' + Math.min(1, rhythm.progress) + ')'
    } else if (!chain.hidden) chain.hidden = true
    const cue = view.frame(
      Math.min(dt, 0.065),
      cam,
      title,
      power,
      golden.active,
      golden.time,
      rhythm.active ? rhythm.progress : -1,
      rhythm.next,
      level,
    )
    if (cue) {
      updateStop()
      audio.stop(cue)
    }
    if (golden.active >= 0 || !cord.hidden) showEvent()
    requestAnimationFrame(frame)
  }
  hud()
  updateStop()
  requestAnimationFrame(frame)
}
