import type { Ride } from './game'

export const stops = [
  'GREEN & WRIGHT',
  'ILLINI UNION',
  'MAIN QUAD',
  'COUNTY MARKET',
  'TRANSIT PLAZA',
  'ISR',
  'ARC',
  'CAMPUS TOWN',
]
export const landmarks = [
  'Green St food strip',
  'Altgeld & Alma',
  'Foellinger Dome',
  'Market awnings',
  'Terminal clock',
  'ISR towers',
  'ARC colonnade',
  'Campustown neon',
]
export const spacing = 40
export type Cue = 'bell' | 'doors' | 'engine'

// Two seconds each to accelerate, brake and board, with six seconds at cruise.
export function journey(s: Ride) {
  let elapsed = s.lapTime
  const trip = {
    stop: 0,
    distance: 10,
    inbound: 0,
    speed: 1,
    dip: 0,
    doors: 0,
    boarding: false,
    step(dt: number): Cue | undefined {
      const last = elapsed % 12
      elapsed += dt
      s.lapTime = elapsed % (12 * stops.length)
      const time = elapsed % 12
      const leg = Math.floor(elapsed / 12)
      const toStop = Math.max(0, 10 - time)
      const travelled = time < 2 ? 1.25 * time ** 2 : time < 8 ? 5 * (time - 1) : spacing - 1.25 * toStop ** 2
      trip.stop = leg % stops.length
      trip.distance = leg * spacing + travelled
      // The other 22 meets us halfway from the Quad to County Market.
      trip.inbound = ((trip.distance % (spacing * stops.length)) - spacing * 3.5) * 2
      trip.speed = Math.min(1, time / 2, toStop / 2)
      trip.boarding = time >= 10
      trip.dip = time < 2 ? -Math.sin((time * Math.PI) / 2) * 0.45 : Math.max(0, 1 - Math.abs(time - 10)) ** 2
      trip.doors = Math.max(0, Math.min(1, (time - 10) * 3, (12 - time) * 3))
      if (time < last) return 'engine'
      if (last < 10 && trip.boarding) {
        if (trip.stop === stops.length - 1) s.encore = 10
        return 'doors'
      }
      if (last < 8 && time >= 8) return 'bell'
    },
  }
  trip.step(0)
  return trip
}
export type Trip = ReturnType<typeof journey>
