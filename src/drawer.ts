import { stations, stops } from './route'
import { achievements, hypePercent, trophies } from './data/achievements'
import { load, save } from './save'
import { branches, fmt, gear, routes, shelf } from './data/economy'
import {
  buy,
  clout,
  cost,
  gearOutput,
  quote,
  ready,
  thresholds,
  tier,
  volume,
  type Bulk,
  stamp,
  stampCount,
  transfer,
  unlocked,
  type Ride,
} from './game'

export const el = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!
export function label(selector: string, value: string) {
  const node = el(selector)
  if (node.textContent !== value) node.textContent = value
}
export function modal(
  title: string,
  value: string,
  message: string,
  label: string,
  onAccept?: () => void,
  line?: number,
) {
  const dialog = el<HTMLDialogElement>('dialog')
  if (line === undefined) dialog.style.removeProperty('--route')
  else dialog.style.setProperty('--route', routes[line].color)
  el('dialog textarea').hidden = true
  el('#dialog-title').textContent = title
  el('dialog strong').textContent = value
  el('dialog p').textContent = message
  el('#confirm').textContent = label
  el('#confirm').onclick = () => {
    dialog.close()
    onAccept?.()
  }
  el('#cancel').hidden = !onAccept
  el('#cancel').onclick = () => dialog.close()
  dialog.showModal()
}

export function drawer(s: Ride, purchase: (reset: boolean) => void) {
  const pane = el('aside'),
    items = el('#items')
  const tabs = Array.from(document.querySelectorAll('nav button'))
  let tab = 0
  const bulk = el('#bulk')
  let quantity: Bulk = 1
  const sizes: Bulk[] = [1, 10, 'max']
  const controls = bulk.querySelectorAll('button')
  controls.forEach((button, i) => {
    button.onclick = () => {
      quantity = sizes[i]
      controls.forEach((b) => b.setAttribute('aria-pressed', String(b === button)))
      refresh()
    }
  })
  function milestone() {
    const db = thresholds[tier(volume(s))]
    const next = s.owned.indexOf(0)
    const trophy = trophies.find((_, i) => !(s.counters & (1 << i)))
    const leg = Math.floor(s.lapTime / 12) + Number(s.lapTime % 12 >= 10)
    label('#next-db', db ? db + ' dB' : 'Top tier')
    label('#next-gear', next < 0 ? 'All 10 lit' : gear[next].name)
    label('#next-place', stations[leg % stops.length].landmark)
    label('#next-win', trophy?.name ?? 'All 3 won')
  }
  const row = (name: string, value: string) =>
    '<div class="row"><span>' + name + '</span><i></i><b>' + value + '</b></div>'
  let lastHype = 0,
    lastStamps = 0,
    lastStats = 0,
    unlocks = 0,
    canTransfer = false
  const count = () => shelf.filter((_, i) => unlocked(s, i)).length
  function perkRow(line: number) {
    const chosen = s.perks[line]
    const options = branches[line]
    if (chosen)
      return `<div class="stamp">${options[(chosen - 1) * 2]}<small>${options[chosen * 2 - 1]}</small></div>`
    return (
      '<div class="stamps">' +
      [1, 2]
        .map(
          (n) =>
            `<button data-line="${line}" data-choice="${n}">${options[n * 2 - 2]}<small>${options[n * 2 - 1]}</small></button>`,
        )
        .join('') +
      '</div>'
    )
  }
  const stats: [string, () => string][] = [
    ['Transit Clout', () => clout(s) + '×'],
    ['Lifetime Aura', () => fmt(s.total)],
    ['Peak volume', () => s.peak + ' dB'],
    ['Yells', () => fmt(s.yells)],
    ['Mega echoes', () => fmt(s.megas)],
    ['Best on-beat streak', () => fmt(s.bestGroove)],
    ['Timed echoes', () => fmt(s.echoes)],
    ['Best chain', () => s.bestEcho ? s.bestEcho + '×' : '—'],
    ['Sneak jackpots', () => fmt(s.sneaks)],
    ['Crash outs', () => fmt(s.crashes)],
    ['Golden events', () => fmt(s.gold)],
  ]
  function render() {
    lastStamps = s.stamps
    bulk.hidden = tab !== 0
    if (tab === 1) unlocks = count()
    if (tab === 2) canTransfer = ready(s)
    const scroll = items.scrollTop
    tabs.forEach((b, i) => b.classList.toggle('active', i === tab))
    if (tab === 0) {
      items.innerHTML =
        `<dl id="milestone">
        <div><dt>Louder at</dt><dd id="next-db"></dd></div>
        <div><dt>New gear</dt><dd id="next-gear"></dd></div>
        <div><dt>Out the window</dt><dd id="next-place"></dd></div>
        <div><dt>Trophy</dt><dd id="next-win"></dd></div>
      </dl>` +
        gear
          .map((g, i) => {
            const amount = gearOutput(s, i)
            const owned = s.owned[i]
            const goal = [5, 15, 30].find((n) => n > owned) ?? 30
            return `<button data-id="${i}" class="gear${owned ? ' lit' : ''}"><strong>${owned}</strong><span>${g.name}</span>
        <small>+${fmt(amount)}/${i ? 'sec' : 'yell'} · ${i ? g.perk : 'Louder every time'}</small><b></b>
        ${owned ? `<i class="meter" title="Next upgrade at ${goal}"><i style="width:${Math.min(100, (owned / goal) * 100)}%"></i></i>` : ''}</button>`
          })
          .join('')
    } else if (tab === 1) {
      items.innerHTML =
        '<p>Unlock boosts as you earn Aura. Own 5, 15 or 30 of one item to double its output.</p>' +
        shelf
          .map((u, i) => {
            if (!unlocked(s, i) && 'index' in u) return ''
            const open = unlocked(s, i)
            return `<button data-id="${i}" class="coupon${s.bought[i] ? ' punched' : ''}"><span>${u.name}</span>
          <small>${u.perk}</small><b${open && !s.bought[i] ? ' class="price"' : ''}>${s.bought[i] ? 'Owned' : open ? fmt(u.cost) : 'Locked'}</b></button>`
          })
          .join('')
    } else if (tab === 2) {
      items.innerHTML =
        '<p>Transfer for 4× earnings and stamp one permanent perk per new line. Keep your stats and earlier stamps.</p>' +
        row('This ride', '<span id="progress">' + fmt(s.earned) + ' Aura</span>') +
        routes
          .map((r, i) => {
            const [number, ...name] = r.line.split(' ')
            return `<button data-id="${i}" class="line${s.route === i ? ' riding' : i < s.route ? ' done' : ''}" style="--route:${r.color}">
          <strong>${number}</strong><span>${name.join(' ')}${i === 4 ? ' AURA EXPRESS' : i === 3 ? ' NIGHT' : ''}</span>
          <small>${r.name} · ${4 ** i}× Aura</small><b>${s.route === i ? 'Riding' : i < s.route ? 'Complete' : i === s.route + 1 && ready(s) ? 'Transfer →' : fmt(r.cost) + ' Aura'}</b></button>
          ${i > 0 && i <= s.route ? perkRow(i - 1) : ''}`
          })
          .join('')
    } else {
      lastHype = hypePercent(s)
      const count = stampCount(s)
      items.innerHTML =
        `<section id="ticket"><strong>Route Stamps · ${count}/${stops.length}</strong>
        <b>+${count}% Aura</b><ol>${stops.map((stop, i) => {
          const stamped = s.stamps & (1 << i)
          return `<li class="${stamped ? 'printed' : ''}" aria-label="${stop} · ${stamped ? 'Collected' : 'Next visit'}">
            <svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${stations[i].path}"/></svg>
            ${stop}</li>`
        }).join('')}</ol>Each new stop adds 1% Aura forever.</section>` +
        `<div class="hype"><strong>Bus Hype +${lastHype}%</strong>
        <ul>${achievements.map(({ name, earned, goal }) => `<li${earned(s) ? ' class="punched"' : ''}>${name}<small>${goal}</small></li>`).join('')}</ul>
        Every punch adds 4% Aura forever. Ride all eight stops for 10 seconds of double echoes.</div>` +
        stats.map(([name, value]) => row(name, value())).join('') +
        '<div class="saves"><button id="export">Export save</button><button id="import">Import save</button></div>'
    }
    items.scrollTop = scroll
    refresh()
  }
  function refresh() {
    const unclaimed = s.perks.indexOf(0)
    label(
      '#shop em',
      ready(s) || (unclaimed >= 0 && unclaimed < s.route)
        ? '!'
        : gear.some((_, i) => cost(s, i) <= s.aura)
          ? '+'
          : '',
    )
    if (pane.hidden) return
    label('#bar strong', fmt(s.aura))
    if (tab === 3) {
      const now = performance.now()
      if (now - lastStats < 650) return
      lastStats = now
      items.querySelectorAll('.row b').forEach((field, i) => {
        const text = stats[i][1]()
        if (field.textContent !== text) field.textContent = text
      })
      return
    }
    if (tab === 0) milestone()
    if (tab === 2) label('#progress', fmt(s.earned) + ' Aura')
    items.querySelectorAll<HTMLButtonElement>('button[data-id]').forEach((b) => {
      const i = Number(b.dataset.id)
      if (tab === 0) {
        const { price, count } = quote(s, i, quantity)
        const amount = price || cost(s, i)
        const display = amount < 1e6 ? amount.toLocaleString('en-US') : fmt(amount)
        const text = (quantity === 'max' && count ? count + '× · ' : '') + display
        const tag = b.querySelector('b')!
        if (tag.textContent !== text) {
          tag.textContent = text
          b.title = (count || 1) + ' for ' + amount.toLocaleString('en-US') + ' Aura'
        }
        b.toggleAttribute('disabled', !count || price > s.aura)
      } else
        b.toggleAttribute(
          'disabled',
          tab === 1
            ? !unlocked(s, i) || s.bought[i] || s.aura < shelf[i].cost
            : i !== s.route + 1 || !ready(s),
        )
    })
  }
  function toggle() {
    pane.hidden = !pane.hidden
    el('#shop').setAttribute('aria-expanded', String(!pane.hidden))
    if (!pane.hidden) render()
  }
  el('#shop').onclick = el('#close').onclick = toggle
  items.onclick = (e) => {
    const item = (e.target as Element).closest('button')
    if (!item) return
    if (item.id === 'export' || item.id === 'import') {
      const field = el<HTMLTextAreaElement>('dialog textarea')
      const exporting = item.id === 'export'
      if (exporting) {
        modal('Export save', routes[s.route].line, 'Copy this string to continue on another device.', 'Done')
        field.value = JSON.stringify({ ...s, saved: Date.now() })
      } else {
        modal(
          'Import save',
          'Paste your save',
          'Review the ride before replacing this one.',
          'Review',
          () => {
            const { valid, state } = load(field.value, Date.now())
            if (!valid) {
              modal('Invalid save', 'Ride unchanged', 'Check that you pasted the entire save string.', 'OK')
              return
            }
            modal(
              'Replace this ride?',
              routes[state.route].line,
              fmt(state.aura) + ' Aura including offline earnings. Your current ride will be overwritten.',
              'Import',
              () => {
                if (!save(state)) {
                  modal(
                    'Storage unavailable',
                    'Ride unchanged',
                    'Enable browser storage to import a save.',
                    'OK',
                  )
                  return
                }
                // The pagehide handler also saves the active ride.
                Object.assign(s, state)
                location.reload()
              },
            )
          },
        )
      }
      field.hidden = false
      field.readOnly = exporting
      field.focus()
      if (exporting) field.select()
      return
    }
    if (item.dataset.choice) {
      const line = Number(item.dataset.line),
        choice = Number(item.dataset.choice)
      modal(
        'Stamp your pass',
        branches[line][choice * 2 - 2],
        branches[line][choice * 2 - 1] + '. Your choice for ' + routes[line + 1].line + ' is permanent.',
        'Stamp pass',
        () => {
          stamp(s, line, choice)
          purchase(false)
          render()
        },
        line + 1,
      )
      return
    }
    const i = Number(item.dataset.id)
    if (tab === 2) {
      modal(
        'Transfer bus',
        routes[i].line,
        'Reset this ride’s Aura, gear and upgrades. Keep your stats and earn ' +
          4 ** i +
          '× Aura permanently.',
        'Transfer',
        () => {
          transfer(s)
          purchase(true)
          render()
          items.querySelector('.stamps')?.scrollIntoView({ block: 'nearest' })
        },
        i,
      )
    } else if (buy(s, i, tab === 1, quantity)) {
      purchase(false)
      render()
      items
        .querySelector(`[data-id="${i}"]`)
        ?.animate({ transform: ['translateY(3px) scale(.985)', 'translateY(-2px) scale(1.012)', 'none'] }, 190)
    }
  }
  tabs.forEach((b, i) =>
    b.addEventListener('click', () => {
      tab = i
      items.scrollTop = 0
      render()
    }),
  )
  return () => {
    if (
      !pane.hidden &&
      (((tab === 0 || tab === 3) && lastStamps !== s.stamps) ||
        (tab === 1 && unlocks !== count()) ||
        (tab === 2 && canTransfer !== ready(s)) ||
        (tab === 3 && lastHype !== hypePercent(s)))
    ) {
      render()
    } else refresh()
  }
}
