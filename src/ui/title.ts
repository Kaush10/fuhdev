import { clips, names } from '../audio/clips'
import { routes } from '../data/economy'
import { crown, finaleOpen, sumStars, type Ride } from '../game'
import { load, readSlot, slots, activeSlot } from '../save'
import { el, label } from './dom'

export const emptySlot = () => Array.from({ length: slots }, (_, i) => i).find((i) => i !== activeSlot() && !load(readSlot(i), Date.now()).valid)

// The menu is the stop's departures board: where you can go, and how that line is running.
export function departures(s: Ride, choose: (id: string) => void) {
  const board = el('#departures')
  const rows: [string, string, () => string][] = [
    ['new', 'New Ride (Intro)', () => (s.intro ? 'Slot ' + ((emptySlot() ?? activeSlot()) + 1) : 'First time')],
    ['map', 'C-U Transit Map', () => `${s.route + 1}/${routes.length} lines`],
    ['gauntlet', 'Challenge Gauntlet', () => `${s.relics.slice(0, crown).filter(Boolean).length}/${crown} relics`],
    ['arena', 'McDonald’s Fighting Arena', () => (s.relics[crown] ? 'Champion' : finaleOpen(s) ? 'Finale open' : 'Sparring only')],
    ['sound', 'Soundboard & Jukebox', () => `${names.filter((n) => clips[n].gate(s)).length}/${names.length} clips`],
    ['setup', 'Settings', () => 'Slot ' + (activeSlot() + 1)],
  ]
  board.innerHTML = rows.map(([id, name]) => `<button data-go="${id}"><span>${name}</span><em></em></button>`).join('')
  board.onclick = (e) => {
    const { go } = (e.target as Element).closest<HTMLElement>('button')?.dataset ?? {}
    if (go) choose(go)
  }
  return () => {
    label('#hop', s.intro ? 'Continue Ride' : 'Hop on the Bus')
    label('#progress', s.intro ? `${routes[s.route].line} • ${s.peak} dB • ${sumStars(s)}★` : '22 ILLINI • Now boarding')
    board.querySelectorAll('em').forEach((node, i) => label(node, rows[i][2]()))
  }
}
