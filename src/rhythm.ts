import { tuner } from './data/crew'
import { wearing, type Ride } from './game'

const bounceTime = 0.64
export const echoGrace = (s: Ride) =>
  0.24 + (s.boosts[5] ? 0.12 : 0) + (s.owned[7] ? 0.08 : 0) + (s.tree[9] ? 0.06 : 0) + (s.tree[13] ? 0.06 : 0)

export function echoWindow(s: Ride) {
  const chain = [1, 2, 3, 5, 7]
  let index = 0
  let started = -2
  const top = () => (s.tree[15] ? 4 : 3)
  const window = { progress: 0, active: false, ready: false, next: 2 }
  function phase(now: number) {
    const elapsed = now - started
    window.progress = elapsed / bounceTime
    window.active = elapsed <= bounceTime + echoGrace(s)
    window.ready = window.active && window.progress >= 1
    window.next = chain[Math.min(index + 1, top())]
    return window
  }
  return {
    phase,
    reset() {
      index = 0
      started = -2
    },
    tap(now: number) {
      phase(now)
      if (window.active && !window.ready) return 1
      index = window.ready ? Math.min(top(), index + 1) : 0
      started = now
      return chain[index]
    },
  }
}

// A yell within 90 ms of the beat lands. Clock values are in beats, including the fractional phase.
export const beatWindow = (s: Ride) => 0.09 + (s.tree[10] ? 0.015 : 0) + (wearing(s, tuner) ? 0.02 : 0)
export const onBeat = (beat: number, bpm = 120, window = 0.09) =>
  Math.abs(beat - Math.round(beat)) <= (window * bpm) / 60 + 1e-9
export function grooveChain() {
  let last = -2,
    streak = 0
  return {
    reset() {
      last = -2
      streak = 0
    },
    tap(beat: number, bpm = 120, window = 0.09) {
      if (!onBeat(beat, bpm, window)) return 0
      const index = Math.round(beat)
      if (index !== last) streak = index === last + 1 ? streak + 1 : 1
      last = index
      return streak
    },
  }
}
