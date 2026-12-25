import { channels, clips, jukebox, names, type Clip } from '../audio/clips'
import { achievements, hypeCount } from '../data/achievements'
import { cupNames } from '../data/badges'
import { bosses, challenges } from '../data/challenges'
import { fmt, routes } from '../data/economy'
import { ranks } from '../fight/moves'
import { crown, hypePercent, stampCount, type Ride } from '../game'
import { stations } from '../route'
import { stars } from './map'
import { icon } from './icons'
import { press, segment, type Host, type Tab } from '.'

const picks = ['Follow the route', 'Sunset Loop', 'Neon Dusk', 'Rainy Window', 'Green St Showdown']
const sources = [
  ['Yells', '#ff8648'],
  ['Passive', '#3f8fd8'],
  ['Counterplay', '#2fae62'],
  ['Fights', '#d9467a'],
]
export function sound(s: Ride, host: Host, redraw: () => void): Tab {
  let view = 0
  const board = () => {
    const open = names.filter((n) => clips[n].gate(s)).length
    return `<p class="note">${open} of ${names.length} sounds unlocked. Tap one. It plays on its own channel.</p>${channels
      .map((channel, c) => `<h4>${channel}</h4><div class="pads">${names
        .filter((n) => clips[n].channel === c)
        .map((n) => {
          const { label, gate, hint } = clips[n]
          return gate(s) ? press('play', n, label) : `<button disabled>${icon('lock')}${hint}</button>`
        })
        .join('')}</div>`)
      .join('')}`
  }
  const music = () => `
    <p class="note">On-beat yells follow whatever is playing. Bosses and fights always bring their own track.</p>
    <div class="options">${picks
      .map((name, i) => {
        const track = jukebox[i - 1]
        const shut = track === 'fight' && !clips['music-mcd-fight'].gate(s)
        return press('track', i - 1, `<b>${name}</b><small>${i ? (track === 'fight' ? '130 BPM' : '120 BPM') : 'Each line picks its own'}</small><em>${shut ? 'Beat a route boss' : s.jukebox === i - 1 ? 'Playing' : ''}</em>`, `aria-pressed="${s.jukebox === i - 1}" ${shut ? 'disabled' : ''}`)
      })
      .join('')}</div>`
  const shelf = () => {
    const count = stampCount(s)
    return `
      <h4>Challenge cups ${s.cups.filter((n) => n === 3).length}/${challenges.length} gold</h4>
      <div class="trophies">${challenges.map((c, i) => `<span class="${s.cups[i] ? 'won' : ''}"><b class="cup c${s.cups[i]}">${icon('cup')}</b>${s.cups[i] ? c.relic : c.name}<small>${cupNames[s.cups[i]]}</small></span>`).join('')}<span class="${s.relics[crown] ? 'won gold' : ''}"><b>${s.relics[crown] ? '♛' : '?'}</b>${s.relics[crown] ? 'Golden Fry Crown' : 'The final stop'}<small>${s.relics[crown] ? 'Champion' : 'Not yet'}</small></span></div>
      <h4>Boss trophies</h4>
      <div class="trophies">${bosses.map((b, i) => `<span class="${s.stars[i] ? 'won' : ''}" style="--route:${routes[i].color}"><b>${routes[i].line.split(' ')[0]}</b>${b.name}<small class="stars">${stars(s.stars[i])}</small></span>`).join('')}</div>
      <h4>Stop stamps ${count}/${stations.length} • +${count}% Aura</h4>
      <ol class="stamps">${stations.map((stop, i) => `<li class="${s.stamps & (1 << i) ? 'printed' : ''}"><svg viewBox="0 0 16 16" aria-hidden="true"><path fill-rule="evenodd" d="${stop.path}"/></svg>${stop.name}</li>`).join('')}</ol>
      <h4>Honors ${hypeCount(s)}/${achievements.length} • +${hypePercent(s)}% Aura</h4>
      <ul class="honors">${achievements.map(({ name, goal, earned }) => `<li class="${earned(s) ? 'won' : ''}">${name}<small>${goal}</small></li>`).join('')}</ul>`
  }
  const stats = () => {
    const total = s.income.reduce((a, b) => a + b, 0) || 1
    const rows: [string, string][] = [
      ['Lifetime Aura', fmt(s.total)], ['Peak volume', s.peak + ' dB'], ['Yells', fmt(s.yells)], ['Megas', fmt(s.megas)],
      ['Timed echoes', fmt(s.echoes)], ['Best chain', s.bestEcho ? s.bestEcho + '×' : '—'], ['Best on-beat streak', fmt(s.bestGroove)], ['Crash outs', fmt(s.crashes)],
      ['Clapbacks parried', fmt(s.parries)], ['Acted casual', fmt(s.sneaks)], ['Silent Rides', fmt(s.kicks)], ['Golden events', fmt(s.gold)],
      ['Fights won', `${s.wins} of ${s.fights}`], ['Best combo', s.bestCombo + ' hits'], ['Top string', s.bestDamage + ' damage'], ['Top style', s.bestRank ? ranks[s.bestRank - 1] : '—'],
      ['Perfect Guards', fmt(s.guards)], ['Perfect rounds', fmt(s.clean)], ['Endless streak', fmt(s.endless)], ['Boss tier won', fmt(s.bossWins)],
    ]
    return `
      <h4>Where the Aura came from</h4>
      <div class="split-bar" role="img" aria-label="${sources.map(([name], i) => `${name} ${Math.round((100 * s.income[i]) / total)}%`).join(', ')}">${sources.map(([, color], i) => `<i style="flex:${s.income[i] / total};background:${color}"></i>`).join('')}</div>
      <ul class="legend">${sources.map(([name, color], i) => `<li><i style="background:${color}"></i>${name}<b>${fmt(s.income[i])}</b><small>${((100 * s.income[i]) / total).toFixed(1)}%</small></li>`).join('')}</ul>
      <h4>Rider record</h4>
      <dl class="record">${rows.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>`
  }
  return {
    html: () => `<div class="tools">${segment('view', ['Soundboard', 'Jukebox', 'Trophies', 'Stats'], view, 'Section')}</div>${[board, music, shelf, stats][view]()}`,
    focus: () => (view = 0),
    act: {
      view(arg) {
        view = Number(arg)
        host.audio.play('sfx-ui-click')
        // Most of the fight clips have not been decoded yet the first time someone browses here.
        if (!view) void host.audio.load('fight')
        redraw()
      },
      play: (arg) => void host.audio.preview(arg as Clip),
      track(arg) {
        s.jukebox = Number(arg)
        host.changed('click')
        redraw()
      },
    },
  }
}
