import { channels } from '../audio/clips'
import { fmt, routes } from '../data/economy'
import { fresh, type Ride } from '../game'
import { playtesting, setPlaytest } from '../playtest'
import { calm } from '../render/scene'
import { activeSlot, load, readSlot, slots } from '../save'
import { modal } from '../ui/dom'
import { press, segment, type Host, type Tab } from '.'

const sizes = [320, 480, 720]
export function setup(s: Ride, host: Host, redraw: () => void): Tab {
  const toggle = (name: string, on: boolean, title: string, body: string) =>
    press(name, 0, `<b>${title}</b><small>${body}</small><em>${on ? 'On' : 'Off'}</em>`, `role="switch" aria-checked="${on}"`)
  function slot(i: number) {
    const mine = i === activeSlot()
    const { state, valid } = mine ? { state: s, valid: true } : load(readSlot(i), Date.now())
    const title = valid ? `${routes[state.route].line}${state.mastery ? ' • Mastery ' + state.mastery : ''}` : 'Empty seat'
    return `<article class="slot${mine ? ' mine' : ''}"><strong>${i + 1}</strong><div><b>${title}</b><small>${valid ? `${fmt(state.total)} lifetime Aura • ${state.peak} dB` : 'Start another ride here'}</small></div>${mine ? '<em>Riding</em>' : press('slot', i, valid ? 'Switch' : 'Start', 'class="buy"')}</article>`
  }
  function importRide() {
    const field = modal({
      title: 'Import save',
      value: 'Paste your save',
      body: 'Works with every version since v1. You get to look before anything is replaced.',
      confirm: 'Review',
      text: '',
      accept: () => {
        const { valid, state } = load(field.value, Date.now())
        if (!valid) return void modal({ title: 'Invalid save', value: 'Ride unchanged', body: 'Check that you pasted the entire save string.', confirm: 'OK' })
        modal({
          title: 'Replace this ride?',
          value: routes[state.route].line,
          body: `${fmt(state.aura)} Aura, ${state.peak} dB. The ride in slot ${activeSlot() + 1} will be overwritten.`,
          confirm: 'Import',
          color: routes[state.route].color,
          accept: () => host.adopt(state),
        })
      },
    })
  }
  return {
    html: () => `
      <h4>Mixer</h4>
      <div class="mixer">${channels
        .map((name, i) => `${press('channel', i, name, `role="switch" aria-checked="${s.on[i]}"`)}<input type="range" min="0" max="100" value="${s.levels[i]}" data-level="${i}" aria-label="${name} volume"/><output>${s.levels[i]}</output>`)
        .join('')}</div>
      <div class="options two">${toggle('mute', s.mute, 'Mute everything', 'All five channels')}${toggle('calm', calm(s), 'Reduced motion', 'No shake, no camera swings')}</div>
      <h4>Picture</h4>
      <div class="tools">${segment('size', ['320p PS1', '480p Crisp', '720p Clean'], sizes.indexOf(s.resolution), 'Resolution')}</div>
      <div class="options two">${toggle('dither', s.dither, 'Dither', '4×4 Bayer, like the good old days')}
        <label class="slide"><b>Screen shake</b><input type="range" min="0" max="100" value="${s.shake}" data-shake aria-label="Screen shake"/><output>${s.shake}%</output></label></div>
      <h4>Playtest</h4>
      <div class="options">${toggle('playtest', playtesting(), 'Playtest Mode (Unlock All)', playtesting() ? 'Turn off to go back to your own ride.' : 'Every line, fight and upgrade, on a spare ride.')}</div>
      <h4>Save slots</h4>
      ${playtesting() ? `<p class="note">Your three slots are parked. Nothing in this mode is saved.</p>` : `<div class="slots">${Array.from({ length: slots }, (_, i) => slot(i)).join('')}</div>
      <div class="choices">${press('export', 0, 'Export save', 'class="buy"')}${press('import', 0, 'Import save', 'class="buy"')}</div>`}
      <h4>Ride</h4>
      <div class="choices">${press('intro', 0, 'Replay Intro', 'class="buy"')}${press('home', 0, 'Main menu', 'class="buy"')}</div>
      <dl class="moves"><div><dt>Yell</dt><dd>Space or tap</dd></div><div><dt>Mega</dt><dd>Hold, release in green</dd></div><div><dt>Hub</dt><dd>M or Tab</dd></div><div><dt>Cameras</dt><dd>1 to 5</dd></div><div><dt>Postcard</dt><dd>P</dd></div><div><dt>Back</dt><dd>Esc</dd></div></dl>`,
    ready(root) {
      for (const slider of root.querySelectorAll<HTMLInputElement>('input[type="range"]')) {
        slider.oninput = () => {
          const value = slider.valueAsNumber
          if (slider.dataset.level) s.levels[Number(slider.dataset.level)] = value
          else s.shake = value
          ;(slider.nextElementSibling as HTMLOutputElement).value = value + (slider.dataset.level ? '' : '%')
          host.audio.mix()
        }
        slider.onchange = () => host.changed()
      }
    },
    act: {
      channel(arg) {
        s.on[Number(arg)] = !s.on[Number(arg)]
        host.changed('click')
        redraw()
      },
      mute() {
        s.mute = !s.mute
        host.changed('click')
        redraw()
      },
      calm() {
        s.calm = !s.calm
        host.changed('click')
        redraw()
      },
      dither() {
        s.dither = !s.dither
        host.resize()
        host.changed('click')
        redraw()
      },
      size(arg) {
        s.resolution = sizes[Number(arg)]
        host.resize()
        host.changed('click')
        redraw()
      },
      playtest: () => setPlaytest(!playtesting()),
      slot(arg) {
        const i = Number(arg)
        const { state, valid } = load(readSlot(i), Date.now())
        host.adopt(valid ? state : fresh(), i)
      },
      export: () => void modal({ title: 'Export save', value: routes[s.route].line, body: 'Copy this string to continue on another device.', confirm: 'Done', text: JSON.stringify({ ...s, saved: Date.now() }) }),
      import: importRide,
      intro: () => host.intro(),
      home: () => host.home(),
    },
  }
}
