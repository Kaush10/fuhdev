import './styles/base.css'
import './styles/title.css'
import './styles/hud.css'
import './styles/hub.css'
import './styles/arena.css'
import type { FightScreen } from './arena'
import { audioEngine } from './audio/engine'
import { connect } from './cloud'
import { boosts, finale, fmt, gear, routes } from './data/economy'
import type { Mode } from './fight/engine'
import { advance, canBoost, canTune, finaleOpen, fresh, newGamePlus, ready, settings, transfer, tuneCost, type Ride } from './game'
import { createHub } from './hub'
import { marquee } from './leds'
import { logo } from './logo'
import { playtesting, setPlaytest } from './playtest'
import { calm, cameras, createStage, type Stage } from './render/scene'
import { createRide } from './ride'
import { activeSlot, restore, save, switchSlot } from './save'
import type { Kind } from './trials'
import { caption, el, label, modal, show } from './ui/dom'
import { departures, emptySlot } from './ui/title'

type Screen = 'title' | 'intro' | 'ride' | 'fight'
// Seconds into the cold open when the front seats get their turn.
const answerAt = 4.35

const opened = restore()
const s = opened.state
let { seconds, offline: away } = opened
const stage = createStage(el('#bus'), el('#comic'), s)
el('h1').innerHTML = logo
if (stage) play(stage)
else {
  label('#progress', 'This bus needs WebGL 2. Turn on hardware acceleration and reload.')
  show('#hop', false)
}

function play(stage: Stage) {
  const audio = audioEngine(s, caption)
  const dialog = el<HTMLDialogElement>('dialog')
  const doors = el('#doors')
  const blind = marquee(el('#doors canvas'))
  let screen: Screen = 'title',
    shut = false,
    fight: FightScreen | undefined,
    introAt = 0,
    introStep = 0,
    rolling = false,
    previous = performance.now(),
    teased = previous,
    counted = 0

  const ride = createRide(stage, s, audio, {
    open: (tab) => hub.open(tab),
    finale: () => enterArena('finale'),
    busy: () => hub.shown || dialog.open || shut,
  })
  const hub = createHub(s, {
    audio,
    changed(noise) {
      if (noise) audio.play(`sfx-ui-${noise}`)
      ride.bus.dress()
      ride.music()
      ride.honors()
      ride.hud()
      audio.mix()
      preferences()
      save(s)
    },
    begin(kind: Kind) {
      hub.close()
      if (screen !== 'ride') board()
      ride.begin(kind)
    },
    fight: (mode, tier) => enterArena(mode, tier),
    ride: rideLine,
    transfer: () => changeBus(() => transfer(s)),
    mastery: () => changeBus(() => newGamePlus(s)),
    adopt(next, slot) {
      if (adopt(next, slot)) go('title')
    },
    intro: coldOpen,
    home() {
      save(s)
      go('title')
    },
    resize: stage.resize,
  })
  const refreshTitle = departures(s, (id) => {
    audio.play('sfx-ui-click')
    const [mode, arg] = id.split(':')
    if (mode === 'line') rideLine(Number(arg))
    else if (arg) enterArena(mode as Mode, Number(arg))
    else if (id === 'exit') setPlaytest(false)
    else if (id === 'new') newRide()
    else if (id === 'gauntlet' || id === 'arena') hub.open('runs', id)
    else hub.open(id)
  })

  function go(next: Screen) {
    screen = next
    document.body.dataset.screen = next
    hub.close()
    if (next !== 'ride') ride.park()
    if (next === 'title') {
      if (ride.running) ride.quit()
      ride.updateStop()
      refreshTitle()
    }
  }
  function preferences() {
    document.body.classList.toggle('calm', calm(s))
    el('#mix').setAttribute('aria-pressed', String(s.mute))
  }
  function adopt(next: Ride, slot?: number) {
    if (!(slot === undefined ? save(next) : switchSlot(s, next, slot))) {
      modal({ title: 'Storage unavailable', value: 'Ride unchanged', body: 'Free some browser storage and try again.', confirm: 'OK' })
      return false
    }
    away = 0
    seat(next)
    return true
  }
  function seat(next: Ride) {
    Object.assign(s, next)
    ride.reset()
    stage.resize()
    audio.mix()
    preferences()
  }
  // Another device rode on. Its rides are in the slots by now.
  function pickUp() {
    const next = restore()
    seconds = next.seconds
    away = next.offline
    seat(next.state)
    go('title')
  }

  /* Getting on */
  function board(answer = false) {
    go('ride')
    ride.board(answer)
    save(s)
  }
  function hop() {
    if (!s.intro) return coldOpen()
    audio.play('sfx-airbrakes')
    board()
    if (seconds < 60 || away < 1) return
    modal({
      title: 'While you were away',
      value: '+' + fmt(away) + ' Aura',
      body: 'Your crew kept it going for ' + Math.floor(seconds / 60) + ' min. The driver has requested a transfer.',
      confirm: 'Collect',
      color: routes[s.route].color,
    })
    away = 0
  }
  function newRide() {
    if (!s.intro) return coldOpen()
    const slot = emptySlot()
    const start = () => {
      if (adopt({ ...fresh(), ...settings(s) }, slot)) coldOpen()
    }
    if (slot !== undefined) return start()
    modal({
      title: 'New ride',
      value: 'Slot ' + (activeSlot() + 1),
      body: 'All three seats are taken. Starting over replaces ' + routes[s.route].line + ' with ' + fmt(s.total) + ' lifetime Aura.',
      confirm: 'Start over',
      accept: start,
      color: routes[s.route].color,
    })
  }

  /* The cold open */
  const beats: [number, () => void][] = [
    [0.35, () => {
      void audio.say('dev-intro-middleschool', 9)
      show('#pow', true)
    }],
    [1.5, () => audio.play('sfx-crowd-laugh')],
    [2.5, () => show('#pow', false)],
    [2.65, () => audio.play('sfx-fight-whoosh')],
    [answerAt, () => show('#answer', true)],
  ]
  function coldOpen() {
    if (ride.running) ride.quit()
    introAt = introStep = 0
    // His line has to land with his mouth, so the scene holds a beat if the clips are still decoding.
    rolling = false
    const roll = () => (rolling = true)
    void audio.warm('dev-intro-middleschool', 'sfx-crowd-laugh').then(roll)
    setTimeout(roll, 1500)
    show('#answer', false)
    show('#pow', false)
    go('intro')
  }
  function leaveIntro(answered: boolean) {
    if (screen !== 'intro' || (answered && introAt < answerAt)) return
    show('#pow', false)
    s.intro = true
    board(answered)
  }

  /* The doors shut on one place and open on another. */
  const pause = (ms: number) => new Promise((done) => setTimeout(done, ms))
  async function curtain(badge: string, color: string, text: string, behind: () => Promise<void>) {
    if (shut) return
    shut = true
    hub.close()
    doors.style.setProperty('--route', color)
    blind.say(badge, color, text)
    show(doors, true)
    const slide = (opening: boolean) =>
      Promise.all(
        [-101, 101].map((away, i) => {
          const path = [{ transform: `translateX(${away}%)` }, { transform: 'none' }]
          return doors.children[i].animate(opening ? path.reverse() : path, {
            duration: calm(s) ? 1 : opening ? 460 : 190,
            easing: opening ? 'cubic-bezier(.7,0,.25,1)' : 'cubic-bezier(.5,0,.9,.5)',
            fill: 'both',
          }).finished
        }),
      )
    await slide(false)
    await behind()
    doors.classList.add('opening')
    await slide(true)
    doors.classList.remove('opening')
    show(doors, false)
    shut = false
  }
  function changeBus(move: () => void) {
    audio.play('sfx-airbrakes')
    audio.play('sfx-farebox', { delay: 0.35 })
    move()
    const { line, color } = routes[s.route]
    void curtain(line, color, 'ALL ABOARD!', async () => {
      ride.reset()
      ride.camera(0)
      if (screen !== 'ride') board()
      save(s)
      await pause(1000)
      audio.play('sfx-doors')
    })
  }
  function rideLine(route: number) {
    changeBus(() => (s.route = route))
  }
  function enterArena(mode: Mode, tier = 0) {
    const from = screen
    if (ride.running) ride.quit()
    ride.park()
    const { line, color } = finale
    if (mode === 'finale') void audio.say('driver-mcd', 9, 0.2)
    void curtain('', color, mode === 'finale' ? 'FINAL STOP!' : 'STEP OUTSIDE', async () => {
      const [arena] = await Promise.all([import('./arena').catch(() => undefined), audio.load('fight'), pause(mode === 'finale' ? 3500 : 700)])
      if (!arena) {
        if (from === 'ride') board()
        modal({ title: line, value: 'Road closed', body: 'The arena did not download. Check your connection and try again.', confirm: 'OK' })
        return
      }
      fight ??= arena.createFight(stage, s, audio, () => leaveArena())
      home = from === 'ride' ? 'ride' : 'title'
      go('fight')
      fight.begin(mode, tier)
    })
  }
  let home: Screen = 'title'
  function leaveArena() {
    const { line, color } = routes[s.route]
    void curtain(line, color, 'ALL ABOARD!', async () => {
      ride.bus.resume()
      ride.honors()
      if (home === 'ride') board()
      else {
        go('title')
        ride.music()
      }
      await pause(500)
      audio.play('sfx-doors')
    })
  }

  /* Controls */
  el('#hop').onclick = hop
  el('#skip').onclick = () => leaveIntro(false)
  el('#answer').onclick = () => leaveIntro(true)
  el('#shop').onclick = () => {
    audio.play('sfx-ui-click')
    hub.open(finaleOpen(s) || ready(s) ? 'map' : undefined)
  }
  el('#run').onclick = ride.forfeit
  el('#mix').onclick = () => {
    s.mute = !s.mute
    preferences()
    audio.mix()
    save(s)
  }
  // Any press can be the one that lets the browser start audio.
  for (const type of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(type, () => void audio.unlock(), true)
  window.addEventListener('keydown', (e) => {
    const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement
    if (dialog.open || shut || typing || e.metaKey || e.ctrlKey || e.altKey) return
    const onButton = e.target instanceof HTMLButtonElement
    const go = e.code === 'Space' || e.code === 'Enter'
    if (hub.shown) {
      if (e.code === 'Escape' || e.code === 'KeyM') hub.close()
      else if (e.code === 'ArrowRight') hub.turn(1)
      else if (e.code === 'ArrowLeft') hub.turn(-1)
      else return
      return e.preventDefault()
    }
    // Otherwise the same Esc that opens a slip would close it again.
    if (e.code === 'Escape') e.preventDefault()
    if (screen === 'fight') {
      if (e.code === 'Escape' || e.code === 'KeyP') fight!.pause()
      else if (!(go && onButton) && fight!.key(e.code, true)) e.preventDefault()
      return
    }
    if (e.repeat && e.code !== 'ArrowDown' && e.code !== 'ArrowUp') return
    if (screen === 'title') {
      const step = e.code === 'ArrowDown' ? 1 : e.code === 'ArrowUp' ? -1 : 0
      if (step) {
        const stops = [...document.querySelectorAll<HTMLElement>('#menu button')]
        stops[(stops.indexOf(document.activeElement as HTMLElement) + step + stops.length) % stops.length].focus()
      } else if (go && !onButton) hop()
      else return
      return e.preventDefault()
    }
    if (screen === 'intro') {
      if (e.code === 'Escape') leaveIntro(false)
      else if (go && !(onButton && e.target === el('#skip'))) {
        e.preventDefault()
        leaveIntro(true)
      }
      return
    }
    if (e.code === 'Space') {
      e.preventDefault()
      ride.inhale()
    } else if (e.code === 'KeyM' || (e.code === 'Tab' && !e.shiftKey)) {
      e.preventDefault()
      hub.open()
    } else if (e.code === 'KeyP') ride.postcard()
    else if (e.code === 'Escape') ride.forfeit()
    else if (cameras[Number(e.key) - 1]) ride.camera(Number(e.key) - 1)
  })
  window.addEventListener('keyup', (e) => {
    if (screen === 'fight') fight!.key(e.code, false)
    else if (e.code === 'Space') ride.release()
  })
  window.addEventListener('blur', () => {
    ride.cancel()
    fight?.release()
  })
  window.addEventListener('pagehide', () => {
    if (screen !== 'title') save(s)
  })
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return
    if (screen !== 'title') save(s)
    if (screen === 'fight' && !shut) fight!.pause()
  })

  // What the Menu key counts: things you could buy this second.
  function offers() {
    const items = gear.filter((g, i) => !s.owned[i] && s.aura >= g.cost).length
    const parts = boosts.filter((b, i) => canBoost(s, i) && s.aura >= b.cost).length
    return items + parts + gear.filter((_, i) => canTune(s, i) && s.aura >= tuneCost(s, i)).length
  }
  function frame(now: number) {
    const dt = Math.max(0, Math.min(28800, (now - previous) / 1000))
    previous = now
    if (screen === 'fight') {
      // The crew left on the bus keeps the Aura coming.
      if (home === 'ride') advance(s, dt)
      fight!.frame(shut ? 0 : Math.min(dt, 0.1))
    } else {
      if (screen === 'intro') {
        if (rolling) introAt += Math.min(dt, 0.1)
        while (introStep < beats.length && introAt >= beats[introStep][0]) beats[introStep++][1]()
      } else if (screen === 'title' && now - teased > 2600) {
        teased = now
        ride.bus.ripple()
        if (!calm(s)) el('h1').animate({ transform: ['scale(1.07,.95) rotate(-1.4deg)', 'scale(.985,1.02) rotate(.6deg)', 'none'] }, { duration: 330, easing: 'ease-out' })
      }
      ride.frame(now, dt, screen, introAt, hub.cover)
      if (now - counted > 400) {
        counted = now
        label('#shop em', String(offers() || ''))
      }
    }
    hub.frame(now)
    if (shut) blind.step(dt, false)
    requestAnimationFrame(frame)
  }
  show('#playtest', playtesting())
  // A playtest never meets the account, so it can neither read nor write a real ride.
  if (!playtesting()) connect(pickUp).mountAccountBadge(el('#account'), { accent: '#ffd23c', align: 'right' })
  preferences()
  ride.reset()
  refreshTitle()
  requestAnimationFrame(frame)
}
