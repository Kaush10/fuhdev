import { badges, cupNames } from '../data/badges'
import { bosses, bossCred, challenges, tally } from '../data/challenges'
import { fmt, routes } from '../data/economy'
import type { Mode } from '../fight/engine'
import { modes, tiers } from '../fight/setup'
import { crown, fareMet, finaleOpen, type Ride } from '../game'
import { playtesting } from '../playtest'
import { stars } from './map'
import { icon } from './icons'
import { press, segment, type Host, type Tab } from '.'

const sections = ['gauntlet', 'bosses', 'arena']
export function runs(s: Ride, host: Host, redraw: () => void): Tab {
  let view = 0,
    // A playtest opens on the hardest rung, one press from the fight.
    tier = playtesting() ? 2 : 0,
    lab = 0
  const gauntlet = () => `
    <p class="note">Six runs with their own rules. Win one and its relic works on every line, forever. A clean run earns silver, and so does a third of the clock left over. Do both for gold.</p>
    <div class="tickets">${challenges
      .map(
        (c, i) => `<article class="ticket${s.relics[i] ? ' won' : ''}">
        <h3>${c.name}</h3><p>${c.brief}</p>
        <ul><li>${c.seconds}s</li><li>${tally(c.goal, c.unit)}</li><li>${c.strikes} strikes</li>${s.cups[i] ? `<li class="cup c${s.cups[i]}">${icon('cup')}${cupNames[s.cups[i]]}</li>` : ''}</ul>
        <div class="relic">${s.relics[i] ? '♛' : icon('lock')}<div><b>${c.relic}</b><small>${c.perk}</small></div></div>
        ${press('challenge', i, s.relics[i] ? 'Run it again • +4 Cred' : `Start • +${c.cred} Cred`, 'class="buy"')}
      </article>`,
      )
      .join('')}</div>`
  const showdowns = () => `
    <p class="note">The driver only prints a transfer once the back row has been out-yelled. Strikes: let a defense stand and Dev gets one. Three and he wins.</p>
    <div class="tickets">${bosses
      .map((b, i) => {
        const r = routes[i]
        const now = i === s.route,
          met = s.stars[i] > 0
        return `<article class="ticket boss${met ? ' won' : ''}${now || met ? '' : ' shut'}" style="--route:${r.color}">
          <h3><i>${r.line.split(' ')[0]}</i>${b.name}</h3><p>${b.taunt}</p>
          <ul><li class="stars">${stars(s.stars[i])}</li><li>75s</li><li>+${now && !s.beaten ? bossCred(i) : 2} Cred</li></ul>
          ${now || met ? press('boss', i, now && !s.beaten ? (fareMet(s) ? 'Showdown' : 'Showdown early') : 'Rematch', 'class="buy"') : `<p class="fine">Ride the ${r.line} to meet them.</p>`}
        </article>`
      })
      .join('')}</div>`
  function bout(mode: Mode) {
    const { name, brief, format, locked, need } = modes.find((m) => m.mode === mode)!
    const rung = tiers[tier]
    const steep = mode === 'versus' && !locked(s) && rung.locked(s)
    const shut = (mode === 'finale' ? !finaleOpen(s) && !playtesting() : locked(s)) || steep
    const picker =
      mode === 'versus' ? segment('tier', ['Normal', 'Hard', 'Boss'], tier, 'Difficulty')
      : mode === 'spar' || mode === 'lab' ? segment('lab', ['Sparring', 'Practice Lab'], lab, 'Warm-up')
      : ''
    const facts = [
      format,
      mode === 'versus' ? `+${rung.cred} Cred` : '',
      mode === 'versus' && tier && [0, s.hardWins, s.bossWins][tier] ? `${[0, s.hardWins, s.bossWins][tier]} won` : '',
      mode === 'finale' && s.relics[crown] ? 'Crown won' : '',
    ]
    const why = steep ? rung.need : need
    return `<article class="ticket arena ${mode}${shut ? ' shut' : ''}"><h3>${name}</h3>${picker}
      ${mode === 'endless' ? `<div class="streak"><b>${s.endless}</b><span>Best streak</span></div>` : ''}
      <p>${mode === 'versus' ? `<b>${rung.name}.</b> ${rung.brief}` : brief}</p>
      <ul>${facts.filter(Boolean).map((text) => `<li>${text}</li>`).join('')}</ul>
      ${shut ? `<p class="fine">${why}.${mode === 'finale' ? ` ${fmt(Math.min(s.route + 1, 10))} of 10 lines.` : ''}</p>` : ''}
      ${press('fight', mode, shut ? 'Locked' : mode === 'lab' ? 'Open the lab' : 'Step outside', `class="buy" ${shut ? 'disabled' : ''}`)}</article>`
  }
  const arena = () => `
    <p class="note">Midnight, Green Street, wet pavement. Crew levels, roles and loadout props all come with you.</p>
    <div class="tickets two-up">${(['finale', 'versus', 'endless', lab ? 'lab' : 'spar'] as Mode[]).map(bout).join('')}</div>
    <h4>Badges ${badges.filter(({ earned }) => earned(s)).length}/${badges.length}</h4>
    <p class="note">For show, not for sale. The one you wear goes over your health bar.</p>
    <div class="options badges">${badges
      .map(({ name, goal, earned }, i) => press('badge', i, `<b>${name}</b><small>${goal}</small>${i === s.badge ? '<em>Worn</em>' : ''}`, `aria-pressed="${i === s.badge}" ${earned(s) ? '' : 'class="locked" disabled'}`))
      .join('')}</div>
    <h4>Moves</h4>
    <dl class="moves"><div><dt>Move</dt><dd>A D, or the pad</dd></div><div><dt>Jump, kick</dt><dd>W, then J</dd></div><div><dt>Guard</dt><dd>S. Late is Perfect</dd></div><div><dt>Roll</dt><dd>S + A or D</dd></div><div><dt>Jab, Heavy</dt><dd>J J J, K</dd></div><div><dt>Sonic Yell</dt><dd>L</dd></div><div><dt>Crew Tag</dt><dd>U</dd></div><div><dt>MAX AURA</dt><dd>Space, 3 bars</dd></div></dl>`
  return {
    html: () => `<div class="tools">${segment('view', ['Gauntlet', 'Boss showdowns', 'McDonald’s arena'], view, 'Kind of run')}</div>${[gauntlet, showdowns, arena][view]()}`,
    offer: () => fareMet(s) && !s.beaten,
    focus: (section) => (view = sections.indexOf(section)),
    act: {
      view(arg) {
        view = Number(arg)
        host.audio.play('sfx-ui-click')
        redraw()
      },
      tier(arg) {
        tier = Number(arg)
        host.audio.play('sfx-ui-click')
        redraw()
      },
      lab(arg) {
        lab = Number(arg)
        host.audio.play('sfx-ui-click')
        redraw()
      },
      badge(arg) {
        s.badge = Number(arg)
        host.changed('click')
        redraw()
      },
      challenge: (arg) => host.begin({ challenge: Number(arg) }),
      boss: (arg) => host.begin({ boss: Number(arg) }),
      fight: (arg) => host.fight(arg as Mode, arg === 'versus' ? tier : 0),
    },
  }
}
