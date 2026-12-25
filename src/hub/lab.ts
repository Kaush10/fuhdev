import { boosts, gear, tuning } from '../data/economy'
import { branches, tree } from '../data/tree'
import { buyBoost, canBoost, canLight, canTune, light, tune, tuneCost, type Ride } from '../game'
import { press, price, segment, type Host, type Tab } from '.'

const short = ['Vocal', 'Rhythm', 'Stealth']
export function lab(s: Ride, host: Host, redraw: () => void): Tab {
  let view = 0,
    node = 0,
    branch = 0
  const lit = (b: number) => tree.filter((_, i) => Math.floor(i / 8) === b && s.tree[i]).length
  function wires(b: number) {
    return `<svg class="wires" viewBox="0 0 30 60" preserveAspectRatio="none" aria-hidden="true">${tree
      .slice(b * 8, b * 8 + 8)
      .flatMap((n, i) => n.from.map((f) => ({ a: tree[f], n, on: s.tree[f] && s.tree[b * 8 + i], next: s.tree[f] })))
      .map(({ a, n, on, next }) => `<path class="${on ? 'on' : next ? 'next' : ''}" d="M${a.x * 10 + 5} ${a.y * 10 + 5}V${n.y * 10}H${n.x * 10 + 5}V${n.y * 10 + 5}" vector-effect="non-scaling-stroke"/>`)
      .join('')}</svg>`
  }
  function skills() {
    const { name, perk, cost, from } = tree[node]
    const open = canLight(s, node)
    const missing = from.filter((n) => !s.tree[n]).map((n) => tree[n].name)
    return `
      <div class="only-narrow">${segment('branch', short, branch, 'Branch')}</div>
      <div class="tree" data-branch="${branch}">${branches
        .map(
          (title, b) => `<section><h3>${title}<i>${lit(b)}/8</i></h3><div class="grid">${wires(b)}${tree
            .slice(b * 8, b * 8 + 8)
            .map((n, k) => {
              const i = b * 8 + k
              const state = s.tree[i] ? 'lit' : canLight(s, i) ? (s.cred >= n.cost ? 'open' : 'near') : 'dark'
              return press('node', i, `<b>${n.cost}</b><span>${n.name}</span>`, `class="node ${state}" style="grid-area:${n.y + 1}/${n.x + 1}" aria-pressed="${i === node}"`)
            })
            .join('')}</div></section>`,
        )
        .join('')}</div>
      <div class="detail"><div><h4>${name}</h4><p>${perk}${missing.length ? ` • Needs ${missing.join(' and ')}` : ''}</p></div>
        ${press('light', node, s.tree[node] ? 'Wired in' : `Wire it in ${price('cred', cost)}`, `class="buy" ${!open || s.cred < cost ? 'disabled' : ''}`)}</div>`
  }
  function upgrades() {
    const done = s.boosts.filter(Boolean).length + s.tuned.reduce((a, b) => a + b, 0)
    return `
      <p class="note">${done} of ${boosts.length + gear.length * tuning.length} installed. Boosts change the whole bus. Tuning doubles one item, four times over.</p>
      <h4>Boosts</h4>
      <div class="coupons">${boosts
        .map((b, i) => press('boost', i, `<span>${b.name}</span><small>${b.perk}</small>${s.boosts[i] ? '<b>Punched</b>' : canBoost(s, i) ? price('aura', b.cost) : '<b>Keep riding</b>'}`, `class="coupon${s.boosts[i] ? ' punched' : ''}" ${s.boosts[i] || !canBoost(s, i) || s.aura < b.cost ? 'disabled' : ''}`))
        .join('')}</div>
      <h4>Tuning bench</h4>
      <div class="coupons">${gear
        .map((g, i) => {
          const step = tuning[s.tuned[i]]
          const pips = tuning.map((_, k) => (k < s.tuned[i] ? '●' : '○')).join('')
          return press('tune', i, `<span>${g.name} <i>${pips}</i></span><small>${step ? `Mk ${step.mark}: double its output • own ${step.need}` : 'Nothing left to tighten'}</small>${!step ? '<b>Mk V</b>' : canTune(s, i) ? price('aura', tuneCost(s, i)) : `<b>${s.owned[i]}/${step.need}</b>`}`, `class="coupon${step ? '' : ' punched'}" ${!canTune(s, i) || s.aura < tuneCost(s, i) ? 'disabled' : ''}`)
        })
        .join('')}</div>`
  }
  let affordable = ''
  const offers = () => boosts.map((b, i) => Number(canBoost(s, i) && s.aura >= b.cost)).join('') + gear.map((_, i) => Number(canTune(s, i) && s.aura >= tuneCost(s, i))).join('')
  return {
    html() {
      affordable = offers()
      return `<div class="tools">${segment('view', ['Skill tree', 'Upgrades'], view, 'Lab bench')}</div>${view ? upgrades() : skills()}`
    },
    live: () => void (view && affordable !== offers() && redraw()),
    offer: () => offers().includes('1') || tree.some(({ cost }, i) => canLight(s, i) && s.cred >= cost),
    act: {
      view(arg) {
        view = Number(arg)
        host.audio.play('sfx-ui-click')
        redraw()
      },
      branch(arg) {
        branch = Number(arg)
        node = branch * 8
        redraw()
      },
      node(arg) {
        node = Number(arg)
        host.audio.play('sfx-ui-click')
        redraw()
      },
      light() {
        if (!light(s, node)) return
        host.changed('unlock')
        redraw()
      },
      boost(arg) {
        if (!buyBoost(s, Number(arg))) return
        host.changed('upgrade')
        redraw()
      },
      tune(arg) {
        if (!tune(s, Number(arg))) return
        host.changed('upgrade')
        redraw()
      },
    },
  }
}
