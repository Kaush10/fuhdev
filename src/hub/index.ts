import type { Audio } from '../audio/engine'
import type { Mode } from '../fight/engine'
import { fmt } from '../data/economy'
import type { Ride } from '../game'
import { portrait, type Expression } from '../render/faces'
import { calm } from '../render/scene'
import type { Kind } from '../trials'
import { el, label, show } from '../ui/dom'
import { crew } from './crew'
import { icon } from './icons'
import { lab } from './lab'
import { map } from './map'
import { runs } from './runs'
import { setup } from './setup'
import { shop } from './shop'
import { sound } from './sound'

export type Host = {
  audio: Audio
  // Something was bought or changed: refresh the bus, save, and make the matching noise.
  changed: (noise?: 'buy' | 'upgrade' | 'unlock' | 'click') => void
  begin: (kind: Kind) => void
  fight: (mode: Mode, tier?: number) => void
  // Straight to any line. Playtest only.
  ride: (route: number) => void
  transfer: () => void
  mastery: () => void
  // Swaps in another ride, optionally from another slot.
  adopt: (next: Ride, slot?: number) => void
  intro: () => void
  home: () => void
  resize: () => void
}
export type Act = (arg: string, node: HTMLElement) => void
export type Tab = {
  html: () => string
  // Cheap updates between renders.
  live?: (root: HTMLElement) => void
  ready?: (root: HTMLElement) => void
  // True while something here can be bought or claimed. Lights the tab.
  offer?: () => boolean
  act: Record<string, Act>
  // Opens on a section when asked by name.
  focus?: (section: string) => void
}
export type Hub = ReturnType<typeof createHub>

// A button wired to the panel's click handler.
export const press = (name: string, arg: string | number, body: string, attrs = '') =>
  `<button data-do="${name}" data-arg="${arg}" ${attrs}>${body}</button>`
export const segment = (name: string, options: string[], on: number, title: string) =>
  `<div class="seg" role="group" aria-label="${title}">${options.map((text, i) => press(name, i, text, `aria-pressed="${i === on}"`)).join('')}</div>`
export const face = (rider: number, expression: Expression) => `<canvas class="mug" width="32" height="32" data-face="${rider}:${expression}"></canvas>`
export const price = (kind: 'aura' | 'cred' | 'clout', amount: number) => `<b class="price ${kind}">${fmt(amount)}</b>`

const names = [
  ['shop', 'Shop', 'Shop & Gear'],
  ['crew', 'Crew', 'Crew & Dossiers'],
  ['lab', 'Lab', 'Acoustics Lab'],
  ['map', 'Map', 'C-U Transit Map'],
  ['runs', 'Runs', 'Challenges & Boss Gauntlet'],
  ['sound', 'Sound', 'Jukebox, Soundboard & Trophies'],
  ['setup', 'Setup', 'Settings, Mixer & Saves'],
] as const

export function createHub(s: Ride, host: Host) {
  const root = el('#hub')
  root.innerHTML = `
    <div id="bar">
      <h2></h2>
      <div id="purse"><span class="aura" title="Aura"></span><span class="cred" title="Street Cred"></span><span class="clout" title="Transit Clout"></span></div>
      <button id="close" aria-label="Close menu">✕</button>
    </div>
    <nav role="tablist">${names.map(([id, short]) => `<button role="tab" data-tab="${id}">${icon(id)}<span>${short}</span></button>`).join('')}</nav>
    <div id="panel" role="tabpanel" tabindex="-1"></div>`
  const panel = el('#panel', root)
  const tabs: Record<string, Tab> = {}
  let current = 'shop',
    painted = 0,
    cover = 0
  const redraw = () => render()
  Object.assign(tabs, {
    shop: shop(s, host, redraw),
    crew: crew(s, host, redraw),
    lab: lab(s, host, redraw),
    map: map(s, host, redraw),
    runs: runs(s, host, redraw),
    sound: sound(s, host, redraw),
    setup: setup(s, host, redraw),
  })

  function render() {
    const scroll = panel.scrollTop
    // Rebuilding would drop keyboard focus, so find the same button again afterwards.
    const { do: name, arg } = (document.activeElement as HTMLElement).dataset
    panel.innerHTML = tabs[current].html()
    panel.dataset.tab = current
    panel.scrollTop = scroll
    for (const canvas of panel.querySelectorAll<HTMLCanvasElement>('[data-face]')) {
      const [rider, expression] = canvas.dataset.face!.split(':')
      canvas.getContext('2d')!.drawImage(portrait(Number(rider), expression as Expression).canvas, 0, 0)
    }
    tabs[current].ready?.(panel)
    if (name) panel.querySelector<HTMLElement>(`[data-do="${name}"][data-arg="${arg}"]`)?.focus({ preventScroll: true })
    live()
  }
  const wallet = { aura: s.aura, cred: s.cred, clout: s.clout }
  function live() {
    for (const kind of ['aura', 'cred', 'clout'] as const) {
      const node = el('.' + kind, root)
      label(node, fmt(s[kind]))
      // Money leaving, or anything but Aura arriving, kicks the counter.
      if (s[kind] < wallet[kind] || (s[kind] > wallet[kind] && kind !== 'aura')) kick(node, 1.16)
      wallet[kind] = s[kind]
    }
    for (const button of root.querySelectorAll<HTMLElement>('nav button')) button.classList.toggle('hot', !!tabs[button.dataset.tab!].offer?.())
    tabs[current].live?.(panel)
  }
  const kick = (node: Element, scale: number) =>
    void (!calm(s) && node.animate({ transform: [`scale(${scale})`, 'none'] }, { duration: 170, easing: 'cubic-bezier(.2,.9,.3,1.25)' }))
  function measure() {
    const share = root.offsetWidth / root.parentElement!.clientWidth
    cover = share < 1 ? share : 0
  }
  window.addEventListener('resize', measure)
  function open(tab = current, section = '') {
    current = tab
    if (section) tabs[tab].focus?.(section)
    show(root, true)
    document.body.classList.add('browsing')
    measure()
    label(el('#bar h2', root), names.find(([id]) => id === tab)![2])
    for (const button of root.querySelectorAll<HTMLElement>('nav button')) button.setAttribute('aria-selected', String(button.dataset.tab === tab))
    panel.scrollTop = 0
    render()
  }
  function close() {
    show(root, false)
    cover = 0
    document.body.classList.remove('browsing')
  }
  root.onclick = (e) => {
    const button = (e.target as Element).closest<HTMLElement>('button')
    if (!button) return
    if (button.id === 'close') return close()
    if (button.dataset.tab) {
      host.audio.play('sfx-ui-click')
      return open(button.dataset.tab)
    }
    const { do: name, arg } = button.dataset
    if (!name) return
    tabs[current].act[name](arg!, button)
    // The page was rebuilt under the finger, so the new key finishes the old one's bounce.
    const again = panel.querySelector(`[data-do="${name}"][data-arg="${arg}"]`)
    if (again && again !== button) kick(again, 0.965)
  }
  return {
    open,
    close,
    get shown() {
      return !root.hidden
    },
    // Share of the stage the open hub hides. Phones hide all of it, so nothing needs to move.
    get cover() {
      return cover
    },
    // Arrow keys walk the tabs.
    turn(by: number) {
      const at = names.findIndex(([id]) => id === current)
      open(names[(at + by + names.length) % names.length][0])
    },
    refresh: () => !root.hidden && render(),
    frame(now: number) {
      if (root.hidden || now - painted < 200) return
      painted = now
      live()
    },
  }
}
