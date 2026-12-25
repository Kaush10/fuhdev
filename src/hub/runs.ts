import { bosses, bossCred, challenges, tally } from '../data/challenges'
import { fmt, routes } from '../data/economy'
import { modes } from '../fight/setup'
import { fareMet, finaleOpen, type Ride } from '../game'
import { stars } from './map'
import { icon } from './icons'
import { press, segment, type Host, type Tab } from '.'

const sections = ['gauntlet', 'bosses', 'arena']
export function runs(s: Ride, host: Host, redraw: () => void): Tab {
  let view = 0
  const gauntlet = () => `
    <p class="note">Six runs with their own rules. Win one and its relic works on every line, forever.</p>
    <div class="tickets">${challenges
      .map(
        (c, i) => `<article class="ticket${s.relics[i] ? ' won' : ''}">
        <h3>${c.name}</h3><p>${c.brief}</p>
        <ul><li>${c.seconds}s</li><li>${tally(c.goal, c.unit)}</li><li>${c.strikes} strikes</li></ul>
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
  const arena = () => `
    <p class="note">Midnight, Green Street, wet pavement. Crew levels, roles and loadout props all come with you.</p>
    <div class="tickets">${modes
      .map(({ mode, name, brief, locked, need }) => {
        const shut = mode === 'finale' ? !finaleOpen(s) : locked(s)
        const best = mode === 'endless' && s.endless ? `Best: ${s.endless} cleared` : mode === 'hard' && s.hardWins ? `${s.hardWins} wins` : mode === 'finale' && s.relics[6] ? 'Crown won' : ''
        return `<article class="ticket arena${shut ? ' shut' : ''}"><h3>${name}</h3><p>${brief}</p>
          <ul>${best ? `<li>${best}</li>` : ''}<li>${mode === 'endless' ? 'One life' : 'Best of 3'}</li></ul>
          ${shut ? `<p class="fine">${need}.${mode === 'finale' ? ` ${fmt(Math.min(s.route + 1, 10))} of 10 lines.` : ''}</p>` : ''}
          ${press('fight', mode, shut ? 'Locked' : 'Step outside', `class="buy" ${shut ? 'disabled' : ''}`)}</article>`
      })
      .join('')}</div>
    <dl class="moves"><div><dt>Move</dt><dd>A D, or the pad</dd></div><div><dt>Jump, kick</dt><dd>W, then J</dd></div><div><dt>Guard</dt><dd>S. Late is Perfect</dd></div><div><dt>Roll</dt><dd>S + A or D</dd></div><div><dt>Jab, Heavy</dt><dd>J J J, K</dd></div><div><dt>Sonic Yell</dt><dd>L</dd></div><div><dt>Crew Tag</dt><dd>U</dd></div><div><dt>MAX AURA</dt><dd>Space, 3 bars</dd></div></dl>`
  return {
    html: () => `<div class="tools">${segment('view', ['Gauntlet', 'Boss showdowns', 'McDonald’s arena'], view, 'Kind of run')}</div>${[gauntlet, showdowns, arena][view]()}`,
    focus: (section) => (view = sections.indexOf(section)),
    act: {
      view(arg) {
        view = Number(arg)
        host.audio.play('sfx-ui-click')
        redraw()
      },
      challenge: (arg) => host.begin({ challenge: Number(arg) }),
      boss: (arg) => host.begin({ boss: Number(arg) }),
      fight: (arg) => host.fight(arg as (typeof modes)[number]['mode']),
    },
  }
}
