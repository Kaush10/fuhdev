import { bosses } from '../data/challenges'
import { acts, finale, fmt, pass, routes, type Weather } from '../data/economy'
import { hasLap, laps } from '../data/mastery'
import { cloutFor, fareMet, finaleOpen, lastLine, lineBonus, passCost, punch, ready, crown, type Ride } from '../game'
import { playtesting } from '../playtest'
import { el, label, modal } from '../ui/dom'
import { height, nearest, paintMap, width } from './atlas'
import { press, price, segment, type Host, type Tab } from '.'

const air: Record<Weather, string> = {
  clear: 'Clear skies', neon: 'Neon haze', rain: 'Rain on the roof', snow: 'Quad blizzard', gold: 'Golden confetti', storm: 'Thunderstorm', petals: 'Loose petals', stars: 'Zero gravity',
}
export const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n)

export function map(s: Ride, host: Host, redraw: () => void): Tab {
  let view = 0,
    chosen = -1,
    tick = 0
  const at = () => (chosen < 0 ? (finaleOpen(s) ? routes.length : s.route) : chosen)
  function status(i: number) {
    if (i < s.route) return 'Complete'
    if (i > s.route) return s.mastery ? 'Next lap' : 'Locked'
    return s.beaten ? (i === lastLine || fareMet(s) ? 'Boss beaten' : 'Boss beaten early') : fareMet(s) ? 'Boss waiting' : 'Riding'
  }
  function detail() {
    const i = at()
    if (i === routes.length) {
      const lap = finaleOpen(s),
        open = lap || playtesting()
      return `<section class="card line-card" style="--route:${finale.color}">
        <header><strong>M</strong><h3>${finale.name}</h3><p>Act III • Midnight, wet pavement, fryer light</p></header>
        <dl class="facts"><div><dt>Boss</dt><dd>${s.relics[crown] ? 'Dev & the Squad, beaten' : 'Dev & the Squad'}</dd></div><div><dt>Prize</dt><dd>Golden Fry Crown</dd></div></dl>
        <p>${open ? 'The 999 is out of road. He is waiting under the arches.' : `Finish the 999 AURA EXPRESS: ${fmt(routes[lastLine].fare)} Aura and its boss.`}</p>
        <div class="choices">${press('finale', 0, 'Get off the bus', `class="buy" ${open ? '' : 'disabled'}`)}${s.relics[crown] ? press('mastery', 0, `New Game+ • Mastery ${s.mastery + 1}`, `class="buy" ${lap ? '' : 'disabled'}`) : ''}</div>
      </section>`
    }
    const r = routes[i]
    const riding = i === s.route
    const part = riding ? Math.min(1, s.earned / r.fare) : i < s.route ? 1 : 0
    const next = i === lastLine ? finale.name : routes[i + 1].line
    return `<section class="card line-card" style="--route:${r.color}">
      <header><strong>${r.line.split(' ')[0]}</strong><h3>${r.line.slice(r.line.indexOf(' ') + 1)}</h3><p>${acts[r.act].split(' • ')[0]} • ${r.name} • ${air[r.weather]}</p></header>
      <dl class="facts"><div><dt>Mastery</dt><dd class="stars">${stars(s.stars[i])}</dd></div><div><dt>Boss</dt><dd>${bosses[i].name}</dd></div><div><dt>Pays</dt><dd>${fmt(lineBonus(s, i))}× Aura</dd></div><div><dt>Status</dt><dd>${status(i)}</dd></div></dl>
      <div class="fare"><span>Fare to ${next}</span><b class="earned">${fmt(riding ? s.earned : i < s.route ? r.fare : 0)} / ${fmt(r.fare)}</b><i class="meter"><i style="width:${part * 100}%"></i></i></div>
      ${riding ? `<div class="choices">${press('boss', i, s.beaten ? 'Boss rematch' : 'Boss showdown', 'class="buy"')}${i < lastLine ? press('transfer', i, `Transfer ${price('clout', cloutFor(s.earned))}`, `class="buy" ${ready(s) ? '' : 'disabled'}`) : ''}</div>
      <p class="note">${i === lastLine ? 'Pay the fare and beat the boss to reach the final stop.' : `Transferring clears Aura, gear and upgrades. You keep Cred, crew, lab, relics and stamps, and the driver prints ${fmt(cloutFor(s.earned))} Clout.`}</p>` : i < s.route || s.mastery ? press('boss', i, 'Boss rematch', `class="buy" ${s.stars[i] ? '' : 'disabled'}`) : ''}
      ${playtesting() && !riding ? `<div class="choices">${press('ride', i, 'Ride this line', 'class="buy"')}</div>` : ''}
    </section>`
  }
  const list = () => `
    <div class="lines">${acts
      .map(
        (act, a) => `<h4>${act}</h4>${routes
          .map((r, i) => (r.act === a ? press('line', i, `<strong>${r.line.split(' ')[0]}</strong><span>${r.line.slice(r.line.indexOf(' ') + 1)}</span><small>${r.name}</small><em class="stars">${stars(s.stars[i])}</em>`, `class="route${i > s.route && !s.mastery ? ' locked' : ''}${i === s.route ? ' riding' : ''}" style="--route:${r.color}" aria-pressed="${i === at()}"`) : ''))
          .join('')}`,
      )
      .join('')}${press('line', routes.length, `<strong>M</strong><span>${finale.name}</span><small>Final stop</small><em>${s.relics[crown] ? '♛' : ''}</em>`, `class="route finale${finaleOpen(s) || s.relics[crown] ? '' : ' locked'}" style="--route:${finale.color}" aria-pressed="${at() === routes.length}"`)}</div>`
  const card = () => `
    <h4>Mastery card ${Math.min(s.mastery, laps.length)}/${laps.length}</h4>
    <p class="note">One punch each time you finish the map and start New Game+. Every punch lasts for good.</p>
    <ol class="punchcard">${laps.map(({ name, perk }, i) => `<li class="${hasLap(s, i) ? 'won' : i === s.mastery ? 'next' : ''}"><b>${i + 1}</b><div>${name}<small>${perk}</small></div></li>`).join('')}</ol>`
  // Once there is a punch on it, the card goes on top.
  const passes = () => `
    ${s.mastery ? card() : ''}
    <h4>MTD Pass</h4>
    <p class="note">Transit Clout prints when you transfer, and it never expires. Levels here follow you onto every line.</p>
    <div class="options two">${pass
      .map((p, i) => press('punch', i, `<b>${p.name}</b><small>${p.perk}</small><span class="pipsbar">${Array.from({ length: p.max }, (_, k) => `<i class="${k < s.pass[i] ? 'on' : ''}"></i>`).join('')}</span><em>${s.pass[i] >= p.max ? 'Full' : price('clout', passCost(s, i))}</em>`, s.pass[i] >= p.max || s.clout < passCost(s, i) ? 'disabled' : ''))
      .join('')}</div>
    ${s.mastery ? '' : card()}`
  return {
    html: () => `<div class="tools">${segment('view', ['System map', 'Passes'], view, 'Map or passes')}</div>
      ${view ? passes() : `<div class="split"><div><canvas id="atlas" width="${width}" height="${height}" aria-label="Map of Champaign–Urbana. Tap a line."></canvas>${detail()}</div>${list()}</div>`}`,
    ready(root) {
      const atlas = root.querySelector<HTMLCanvasElement>('#atlas')
      if (!atlas) return
      atlas.onclick = (e) => {
        const found = nearest((e.offsetX / atlas.clientWidth) * width, (e.offsetY / atlas.clientHeight) * height)
        if (found < 0) return
        chosen = found
        host.audio.play('sfx-ui-click')
        redraw()
      }
      paintMap(atlas.getContext('2d')!, s, at(), tick)
    },
    live(root) {
      const atlas = root.querySelector<HTMLCanvasElement>('#atlas')
      if (!atlas) return
      paintMap(atlas.getContext('2d')!, s, at(), ++tick)
      if (at() !== s.route) return
      const { fare } = routes[s.route]
      label(el('.earned', root), `${fmt(s.earned)} / ${fmt(fare)}`)
      el('.fare .meter i', root).style.width = Math.min(100, (s.earned / fare) * 100) + '%'
      const go = root.querySelector<HTMLButtonElement>('[data-do="transfer"]')
      if (go && go.disabled === ready(s)) redraw()
    },
    offer: () => ready(s) || (finaleOpen(s) && !s.relics[crown]) || pass.some((p, i) => s.pass[i] < p.max && s.clout >= passCost(s, i)),
    focus: () => {
      view = 0
      chosen = -1
    },
    act: {
      view(arg) {
        view = Number(arg)
        host.audio.play('sfx-ui-click')
        redraw()
      },
      line(arg) {
        chosen = Number(arg)
        host.audio.play('sfx-ui-click')
        redraw()
      },
      boss: (arg) => host.begin({ boss: Number(arg) }),
      ride(arg) {
        chosen = -1
        host.ride(Number(arg))
      },
      finale: () => host.fight('finale'),
      transfer() {
        const next = routes[s.route + 1]
        modal({
          title: 'Transfer bus',
          value: next.line,
          body: `The driver prints ${fmt(cloutFor(s.earned))} Transit Clout and every yell pays double. Aura, gear and upgrades stay on this bus.`,
          confirm: 'Transfer',
          accept: () => {
            chosen = -1
            host.transfer()
          },
          color: next.color,
        })
      },
      mastery() {
        const punched = laps[s.mastery]
        modal({
          title: 'New Game+',
          value: 'Mastery ' + (s.mastery + 1),
          body: `Back to the 22 with everything you have learned. Double Aura, tougher bosses, a meaner Dev.${punched ? ` Your card gets a punch: ${punched.name}. ${punched.perk}.` : ''}`,
          confirm: 'Start over, louder',
          accept: () => {
            chosen = -1
            host.mastery()
          },
          color: finale.color,
        })
      },
      punch(arg) {
        if (!punch(s, Number(arg))) return
        host.changed('unlock')
        redraw()
      },
    },
  }
}
