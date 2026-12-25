import { kids, levelCost, maxLevel, props, roles } from '../data/crew'
import { dossiers } from '../data/dossiers'
import { roster } from '../data/roster'
import { assign, equip, rolePercent, train, unlockProp, type Ride } from '../game'
import { captions } from '../audio/clips'
import { face, press, price, segment, type Host, type Tab } from '.'
import { icon } from './icons'

export function crew(s: Ride, host: Host, redraw: () => void): Tab {
  let view = 0,
    kid = 0,
    friend = 0,
    reaction = 0
  function front() {
    const role = s.roles[kid]
    const level = s.crew[kid]
    const { name, bio, suits } = kids[kid]
    return `
      <div class="faces four">${kids
        .map((k, i) => press('kid', i, `${face(7 + i, i === kid ? 'shout' : 'smirk')}<b>${k.name}</b><small>Lv ${s.crew[i]} • ${roles[s.roles[i]].name}</small>`, `aria-pressed="${i === kid}"`))
        .join('')}</div>
      <section class="card">
        <header><h3>${name}</h3><p>${bio}</p></header>
        <div class="train">
          <div class="pipsbar" aria-label="Level ${level} of ${maxLevel}">${Array.from({ length: maxLevel }, (_, i) => `<i class="${i < level ? 'on' : ''}"></i>`).join('')}</div>
          ${press('train', kid, level < maxLevel ? `Train to Lv ${level + 1} ${price('cred', levelCost(level))}` : 'Top of the class', `class="buy" ${level >= maxLevel || s.cred < levelCost(level) ? 'disabled' : ''}`)}
        </div>
        <p class="note">Each level: +1 dB on the bus, +1 health and +0.75% damage in a fight, and a stronger role.</p>
        <h4>Role</h4>
        <div class="options two">${roles
          .map((r, i) => {
            const holder = kids[s.roles.indexOf(i)].name
            return press('role', i, `<b>${r.name}</b><small>+${r.step}% ${r.perk} per level${i === suits ? ' • suits ' + name : ''}</small><em>${i === role ? `Now +${+rolePercent(s, i).toFixed(1)}%` : 'Swap with ' + holder}</em>`, `aria-pressed="${i === role}"`)
          })
          .join('')}</div>
        <h4>Loadout</h4>
        <div class="options two">${props
          .map((p, i) => {
            const holder = s.loadout.indexOf(i)
            const state = !s.props[i] ? price('cred', p.cost) : holder === kid ? 'Carrying it' : holder >= 0 ? 'Take from ' + kids[holder].name : 'Hand it over'
            return press('prop', i, `<b>${p.name}</b><small>Bus: ${p.bus}</small><small>Fight: ${p.fight}</small><em>${state}</em>`, `aria-pressed="${holder === kid}" class="${s.props[i] ? '' : 'locked'}" ${!s.props[i] && s.cred < p.cost ? 'disabled' : ''}`)
          })
          .join('')}</div>
      </section>`
  }
  function back() {
    const { role, bio, stats, weakness, reactions } = dossiers[friend]
    const shown = reactions[Math.min(reaction, reactions.length - 1)]
    const open = shown.seen(s)
    const line = open && shown.clip ? captions[shown.clip] : undefined
    return `
      <div class="faces seven">${dossiers.map((_, i) => press('friend', i, `${face(i, i === friend ? shown.face : dossiers[i].reactions[0].face)}<b>${roster[i].name}</b>`, `aria-pressed="${i === friend}"`)).join('')}</div>
      <section class="card dossier">
        <div class="photo">${open ? face(friend, shown.face) : `<span class="mug unknown">${icon('lock')}</span>`}<small>${open ? shown.name : shown.how}</small></div>
        <header><h3>${roster[friend].name} <i>${role}</i></h3><p>${bio}</p></header>
        <dl class="stats">${stats.map(([name, value]) => `<div><dt>${name}</dt><dd><i style="width:${value * 10}%"></i></dd></div>`).join('')}</dl>
        <p class="weak"><b>Weakness</b> ${weakness}</p>
        ${line ? `<blockquote>“${line[1]}”</blockquote>` : ''}
        <h4>Reactions ${reactions.filter((r) => r.seen(s)).length}/${reactions.length}</h4>
        <div class="options three">${reactions
          .map((r, i) => press('react', i, `<b>${r.seen(s) ? r.name : 'Not seen yet'}</b><small>${r.seen(s) ? (r.clip ? '♪ Plays his line' : 'On file') : r.how}</small>`, `aria-pressed="${i === reaction}" class="${r.seen(s) ? '' : 'locked'}"`))
          .join('')}</div>
      </section>`
  }
  const pick = (set: () => void) => {
    set()
    host.audio.play('sfx-ui-click')
    redraw()
  }
  return {
    html: () => `<div class="tools">${segment('view', ['Front seats', 'Dev & friends'], view, 'Which row')}</div>${view ? back() : front()}`,
    offer: () => s.crew.some((level) => level < maxLevel && s.cred >= levelCost(level)),
    act: {
      view: (arg) => pick(() => (view = Number(arg))),
      kid: (arg) => pick(() => (kid = Number(arg))),
      friend: (arg) => pick(() => ((friend = Number(arg)), (reaction = 0))),
      react(arg) {
        const { clip, seen } = dossiers[friend].reactions[Number(arg)]
        pick(() => (reaction = Number(arg)))
        if (clip && seen(s)) void host.audio.say(clip, 9)
      },
      train() {
        if (!train(s, kid)) return
        host.changed('upgrade')
        redraw()
      },
      role(arg) {
        assign(s, kid, Number(arg))
        host.changed('click')
        redraw()
      },
      prop(arg) {
        const prop = Number(arg)
        const bought = !s.props[prop] && unlockProp(s, prop)
        if (!equip(s, kid, prop)) return
        host.changed(bought ? 'unlock' : 'click')
        redraw()
      },
    },
  }
}
