import './style.css'
import { restore, save } from './save'
import { advance, bonus, cheers, events, lungs, mood, moods, rates, tier, tiers, volume, yell } from './game'
import { fmt, routes } from './data/economy'
import { roster } from './data/roster'
import { cameras, createScene } from './render/scene'
import { face } from './render/characters'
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
  let event = -1,
    next = 24,
    timeout = 0,
    lastMood = -1,
    lastSave = 0
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-audio]')
  const portrait = el<HTMLCanvasElement>('#dev canvas').getContext('2d')!
  const cord = el('#event'),
    charge = el('#lungs'),
    choices = el('#choices')
  const level = () => tier(volume(s))
  const refresh = drawer(s, (reset) => {
    if (reset) {
      audio.brakes()
      cam = 0
      toast('All aboard • ' + routes[s.route].line)
    } else audio.ding()
    audio.mix(level())
    save(s)
    hud()
  })
  function toast(text: string) {
    const message = el('#toast')
    message.textContent = text
    message.hidden = false
    clearTimeout(timeout)
    timeout = window.setTimeout(() => (message.hidden = true), 1830)
  }
  function hud() {
    const { click, passive } = rates(s)
    const r = routes[s.route]
    label('#route', r.line)
    el('#route').style.setProperty('--route', r.color)
    label('#aura', fmt(s.aura))
    label('#income', '+' + fmt(click) + '/yell · ' + fmt(passive) + ' Aura/sec')
    label('#db', String(volume(s)))
    label('#tier', tiers[level()])
    el('#loud').style.clipPath = 'inset(0 ' + Math.max(0, 100 - volume(s) / 1.6) + '% 0 0)'
    el('#health').style.width = (s.crash ? 0 : 100 - s.damage) + '%'
    const m = mood(s)
    if (m !== lastMood) {
      lastMood = m
      el('#mood').textContent = moods[m]
      portrait.drawImage(face(roster[0], m === 4 ? 2 : m > 1 ? 1 : 0, m === 1 ? -1 : 0, false).canvas, 0, 0)
    }
    el('#prize').hidden = !s.crash || !el('#prize').childElementCount
    label(
      '#buff',
      s.frenzy ? '7× FRENZY • ' + Math.ceil(s.frenzy) + 's' : s.surge ? '+25 dB • ' + Math.ceil(s.surge) + 's' : '',
    )
    label('#view', cameras[cam])
    label('#quality', s.resolution + 'p ' + (s.resolution === 320 ? 'PS1' : s.resolution === 480 ? 'Crisp' : 'Clean'))
    refresh(performance.now())
  }
  function flags() {
    buttons.forEach((b) => {
      const key = b.dataset.audio as 'voice' | 'beat' | 'sfx' | 'mute'
      b.disabled = key === 'voice' && !audio.speech
      b.setAttribute('aria-pressed', String(!b.disabled && s[key]))
      if (b.disabled) b.title = 'Speech unavailable in this browser'
      if (key === 'mute') b.textContent = s.mute ? 'Unmute' : 'Mute all'
    })
  }
  flags()
  buttons.forEach(
    (b) =>
      (b.onclick = () => {
        const key = b.dataset.audio as 'voice' | 'beat' | 'sfx' | 'mute'
        s[key] = !s[key]
        flags()
        if (!title) void audio.unlock(level())
        audio.mix(level())
        save(s)
        hud()
      }),
  )
  el('#hop').onclick = () => {
    title = false
    document.body.classList.remove('boarding')
    void audio.unlock(level())
    audio.brakes()
    previous = performance.now()
    if (seconds >= 60 && offline >= 1)
      modal(
        'While you were away',
        '+' + fmt(offline) + ' Aura',
        'Your crew kept it going for ' + Math.floor(seconds / 60) + ' min. The driver has requested a transfer.',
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
  cord.onclick = () => {
    const cash = bonus(s, event)
    toast(cheers[event] + (cash ? ' +' + fmt(cash) + ' Aura' : ''))
    audio.ding()
    audio.mix(level())
    event = -1
    next = 36 + Math.random() * 16
    cord.hidden = true
    hud()
  }
  function inhale() {
    if (title || start !== -1) return
    choices.hidden = true
    start = performance.now()
    el('#yell').classList.add('down')
    void audio.unlock(level())
  }
  const lungPower = () => Math.min(1, (performance.now() - start) / 1170)
  function cancel() {
    start = -1
    charge.hidden = true
    el('#yell').classList.remove('down')
  }
  function release() {
    if (start < 0) return
    const result = yell(s, lungPower())
    cancel()
    view.yell(result.mega)
    audio.shout(result.db, result.mega)
    const plus = document.createElement('b')
    plus.textContent =
      (result.mega ? 'MEGA ECHO ' : '') + (result.power > 1 ? result.power + '× ' : '') + '+' + fmt(result.gain)
    plus.style.left = (result.mega ? 50 : 38 + Math.random() * 24) + '%'
    plus.style.top = 53 + Math.random() * 15 + '%'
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
    if (title || el<HTMLDialogElement>('dialog').open) return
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
    const dt = Math.min(28800, (now - previous) / 1000)
    previous = now
    if (!title) {
      advance(s, dt)
      if (now - lastSave > 5000) {
        if (!save(s)) toast('Storage unavailable • playing without saves')
        lastSave = now
      }
      next -= dt
      if (next <= 0) {
        if (event === -1) {
          event = s.gold % events.length
          next = 13
          cord.dataset.bonus = String(event)
          cord.innerHTML = '<b>✦ ' + events[event] + ' ✦</b>' + cheers[event]
          cord.hidden = false
          audio.ding()
        } else {
          cord.hidden = true
          event = -1
          next = 33
        }
      }
      if (now - update > 100) {
        hud()
        update = now
      }
    }
    const power = start < 0 ? 0 : lungPower()
    if (power > 0.12) {
      charge.hidden = false
      el('#lungs b').style.left = power * 100 + '%'
      el('#lungs i').style.left = lungs(s) * 100 + '%'
      el('#lungs span').textContent =
        power >= lungs(s) && power <= 0.94 ? 'RELEASE!' : power > 0.94 ? 'OUT OF BREATH' : 'INHALE'
    }
    view.frame(Math.min(dt, 0.065), cam, title, power)
    requestAnimationFrame(frame)
  }
  hud()
  requestAnimationFrame(frame)
}
