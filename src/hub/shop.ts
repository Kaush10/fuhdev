import { fmt, gear, tuning } from '../data/economy'
import { buyGear, cost, gearOutput, link, quote, rates, thresholds, tier, tiers, volume, type Bulk, type Ride } from '../game'
import { el, label } from '../ui/dom'
import { press, segment, type Host, type Tab } from '.'

const sizes: Bulk[] = [1, 10, 25, 'max']
const marks = ['I', ...tuning.map(({ mark }) => mark)]

export function shop(s: Ride, host: Host, redraw: () => void): Tab {
  let size = 0
  const loudness = (i: number, n = s.owned[i]) => Math.log2(1 + n) * gear[i].db
  function facts() {
    const { passive, click } = rates(s)
    const db = volume(s)
    const next = thresholds[tier(db)]
    const waiting = s.owned.indexOf(0)
    return [
      ['Aura per second', fmt(passive)],
      ['Aura per yell', fmt(click)],
      ['Volume', db + ' dB'],
      ['Next tier', next ? `${tiers[tier(db) + 1]} at ${next}` : 'Top of the meter'],
      ['Yell link', link(s) ? Math.round(link(s) * 100) + '% of Aura/sec' : 'Unlocks in the Lab'],
      ['Up next', waiting < 0 ? 'All 16 aboard' : gear[waiting].name],
    ]
  }
  return {
    html: () => `
      <dl class="facts">${facts().map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>
      <div class="tools"><span>Buy</span>${segment('size', ['1×', '10×', '25×', 'Max'], size, 'Buy quantity')}</div>
      <div class="shelf">${gear
        .map((g, i) => {
          const n = s.owned[i]
          const step = tuning[s.tuned[i]]
          const share = i && n ? Math.round((100 * gearOutput(s, i) * n) / Math.max(1e-9, s.owned.reduce((sum, count, k) => sum + (k ? gearOutput(s, k) * count : 0), 0))) : 0
          return press(
            'buy',
            i,
            `<strong>${n}</strong>
            <span>${g.name}${n ? ` <i>Mk ${marks[s.tuned[i]]}</i>` : ''}</span>
            <small>+${fmt(gearOutput(s, i))}/${i ? 'sec' : 'yell'} each • ${g.perk}</small>
            <small class="fine">${n ? `+${loudness(i).toFixed(1)} dB${share ? ` • ${share}% of the bus` : ''}` : `+${g.db} dB with the first`}${step ? ` • Mk ${step.mark} at ${step.need}` : ' • Fully tuned'}</small>
            <b class="price aura"></b>
            ${step ? `<i class="meter"><i style="width:${Math.min(100, (n / step.need) * 100)}%"></i></i>` : ''}`,
            `class="gear${n ? ' lit' : ''}"`,
          )
        })
        .join('')}</div>`,
    live(root) {
      const values = root.querySelectorAll('.facts dd')
      facts().forEach(([, value], i) => label(values[i], value))
      root.querySelectorAll<HTMLButtonElement>('.gear').forEach((button, i) => {
        const bulk = sizes[size]
        const { price, count } = quote(s, i, bulk)
        const amount = price || cost(s, i)
        label(el('.price', button), (bulk === 'max' && count ? count + '× ' : '') + fmt(amount))
        button.disabled = !count || price > s.aura
      })
    },
    offer: () => gear.some((g, i) => !s.owned[i] && s.aura >= g.cost),
    act: {
      size(arg) {
        size = Number(arg)
        host.audio.play('sfx-ui-click')
        redraw()
      },
      buy(arg) {
        const first = !s.owned[Number(arg)]
        if (!buyGear(s, Number(arg), sizes[size])) return
        host.changed(first ? 'unlock' : 'buy')
        redraw()
      },
    },
  }
}
