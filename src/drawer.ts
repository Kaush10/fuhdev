import { landmarks } from './route'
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
export function modal(title: string, value: string, message: string, label: string, onAccept?: () => void) {
  const dialog = el<HTMLDialogElement>('dialog')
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
    label('#next-gear', next < 0 ? 'All 10 lit' : gear[next].name + ' · ' + fmt(gear[next].cost) + ' ⚡')
    label('#next-place', landmarks[leg % landmarks.length])
    label('#next-win', trophy?.name ?? 'All 3 won')
  }
  const row = (name: string, value: string) =>
    '<div class="row"><span>' + name + '</span><b>' + value + '</b></div>'
  let unlocks = 0,
    canTransfer = false
  const count = () => shelf.filter((_, i) => unlocked(s, i)).length
  function perkRow(line: number) {
    const chosen = s.perks[line]
    const options = branches[line]
    if (chosen) return row('✓ ' + options[(chosen - 1) * 2], options[chosen * 2 - 1])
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
  function render() {
    bulk.hidden = tab !== 0
    if (tab === 1) unlocks = count()
    if (tab === 2) canTransfer = ready(s)
    const scroll = items.scrollTop
    tabs.forEach((b, i) => b.classList.toggle('active', i === tab))
    if (tab === 0) {
      items.innerHTML =
        `<div id="milestone">
        <div>Next milestone <b id="next-db"></b></div>
        <div>Gear <b id="next-gear"></b></div>
        <div>Window <b id="next-place"></b></div>
        <div>Trophy <b id="next-win"></b></div>
      </div>` +
        gear
          .map((g, i) => {
            const amount = gearOutput(s, i)
            const goal = [5, 15, 30].find((n) => n > s.owned[i])
            const progress = goal ? `<i style="width:${(s.owned[i] / goal) * 100}%"></i>` : ''
            return `<button data-id="${i}">${progress}<span>${g.name}</span><strong>${s.owned[i]}</strong>
        <small>+${fmt(amount)} /${i ? 'sec' : 'yell'}${i ? ' · ' + g.perk : ' · +base dB'}</small><b></b></button>`
          })
          .join('')
    } else if (tab === 1) {
      items.innerHTML =
        '<p>Unlock boosts as you earn Aura. Own 5, 15 or 30 of one item to double its output.</p>' +
        shelf
          .map((u, i) => {
            if (!unlocked(s, i) && 'index' in u) return ''
            return `<button data-id="${i}"><span>${u.name}</span><strong>${s.bought[i] ? '✓' : ''}</strong>
          <small>${u.perk}</small><b>${s.bought[i] ? 'Owned' : unlocked(s, i) ? fmt(u.cost) + ' ⚡' : 'Locked'}</b></button>`
          })
          .join('')
    } else if (tab === 2) {
      items.innerHTML =
        '<p>Transfer for 4× earnings and stamp one permanent perk per new line. Keep your stats and earlier stamps.</p>' +
        row('This ride', '<span id="progress">' + fmt(s.earned) + ' Aura</span>') +
        routes
          .map(
            (r, i) =>
              `<button data-id="${i}" class="${s.route === i ? 'route' : ''}"><span style="color:${r.color}">${r.line}${i === 4 ? ' AURA EXPRESS' : i === 3 ? ' NIGHT' : ''}</span><strong>${4 ** i}×</strong>
          <small>${r.name}</small><b>${s.route === i ? 'Riding' : i < s.route ? 'Complete' : i === s.route + 1 && ready(s) ? 'Transfer →' : fmt(r.cost) + ' Aura'}</b></button>
          ${i > 0 && i <= s.route ? perkRow(i - 1) : ''}`,
          )
          .join('')
    } else {
      const percent = hypePercent(s)
      items.innerHTML =
        `<div class="saves"><button id="export">Export save</button><button id="import">Import save</button></div>
        <div class="hype"><strong>Bus Hype +${percent}%</strong> ${percent / 4} / ${achievements.length}
        <div class="meter"><div style="width:${(100 * percent) / (4 * achievements.length)}%"></div></div>
        Each achievement adds 4% Aura forever. Fill the eight stops under the route badge for 10 seconds of double echoes.</div>` +
        row('Transit Clout', clout(s) + '×') +
        row('Lifetime Aura', fmt(s.total)) +
        row('Peak volume', s.peak + ' dB') +
        row('Yells', fmt(s.yells)) +
        row('Mega echoes', fmt(s.megas)) +
        row('Best on-beat streak', fmt(s.bestGroove)) +
        row('Timed echoes', fmt(s.echoes)) +
        row('Best chain', s.bestEcho ? s.bestEcho + '×' : '—') +
        row('Sneak jackpots', fmt(s.sneaks)) +
        row('Crash outs', fmt(s.crashes)) +
        row('Golden events', fmt(s.gold)) +
        '<h3>Achievements</h3>' +
        achievements.map(({ name, earned, goal }) => row(name, earned(s) ? '✓ +4%' : goal)).join('')
    }
    items.scrollTop = scroll
    refresh()
  }
  function refresh() {
    label(
      '#shop em',
      ready(s) || s.perks.slice(0, s.route).includes(0)
        ? '!'
        : gear.some((_, i) => cost(s, i) <= s.aura)
          ? '+'
          : '',
    )
    if (pane.hidden) return
    label('#bar strong', fmt(s.aura))
    if (tab === 0) milestone()
    if (tab === 2) label('#progress', fmt(s.earned) + ' Aura')
    items.querySelectorAll<HTMLButtonElement>('button[data-id]').forEach((b) => {
      const i = Number(b.dataset.id)
      if (tab === 0) {
        const { price, count } = quote(s, i, quantity)
        const amount = price || cost(s, i)
        const display = amount < 1e6 ? amount.toLocaleString('en-US') : fmt(amount)
        const text = (quantity === 'max' && count ? count + '× · ' : '') + display + ' ⚡'
        const tag = b.querySelector('b')!
        if (tag.textContent !== text) {
          tag.textContent = text
          b.title = (count || 1) + ' for ' + amount.toLocaleString('en-US') + ' Aura'
        }
        b.disabled = !count || price > s.aura
      } else
        b.disabled =
          tab === 1
            ? !unlocked(s, i) || s.bought[i] || s.aura < shelf[i].cost
            : i !== s.route + 1 || !ready(s)
    })
  }
  function toggle() {
    pane.hidden = !pane.hidden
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
      )
    } else if (buy(s, i, tab === 1, quantity)) {
      purchase(false)
      render()
    }
  }
  tabs.forEach((b, i) =>
    b.addEventListener('click', () => {
      tab = i
      items.scrollTop = 0
      render()
    }),
  )
  let previous = 0
  return (now: number) => {
    if (
      !pane.hidden &&
      ((tab === 1 && unlocks !== count()) ||
        (tab === 2 && canTransfer !== ready(s)) ||
        (tab === 3 && now - previous > 650))
    ) {
      previous = now
      render()
    } else refresh()
  }
}
