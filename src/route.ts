import type { Ride } from './game'

// The same 16-pixel silhouettes light up at the curb and print on the ticket.
export const stations = [
  {
    name: 'GREEN & WRIGHT', landmark: 'Green St food strip',
    rider: 1, line: 'MY BOBA IS STILL IN LINE.',
    path: 'M9 1H14V3H11V5H14V7H13V12H12V15H4V12H3V7H2V5H9Z M5 8V10H7V8Z M9 11V13H11V11Z M6 12V14H8V12Z',
  },
  {
    name: 'ILLINI UNION', landmark: 'Altgeld & Alma',
    rider: 2, line: 'I CAN REACH THE BELLS.',
    path: 'M7 1H9V3H11V4H12V6H13V10H14V11H15V13H1V11H2V10H3V6H4V4H5V3H7Z M6 14H10V16H6Z',
  },
  {
    name: 'MAIN QUAD', landmark: 'Foellinger Dome',
    rider: 3, line: 'THAT SQUIRREL KNOWS DEV.',
    path: 'M7 1H9V3H11V4H13V6H15V8H1V6H3V4H5V3H7Z M2 9H4V13H2Z M7 9H9V13H7Z M12 9H14V13H12Z M1 14H15V16H1Z',
  },
  {
    name: 'COUNTY MARKET', landmark: 'Market awnings',
    rider: 0, line: 'EGGS COST HOW MUCH?!',
    path: 'M1 2H15V5H16V7H13V5H11V7H8V5H6V7H3V5H1Z M1 8H3V12H8V8H15V15H13V10H10V15H1Z',
  },
  {
    name: 'TRANSIT PLAZA', landmark: 'Terminal clock',
    rider: 4, line: 'WE MISSED OUR OWN BUS.',
    path: 'M4 1H12V2H14V4H15V12H14V14H12V15H4V14H2V12H1V4H2V2H4Z M7 3V9H12V7H9V3Z',
  },
  {
    name: 'ISR', landmark: 'ISR towers',
    rider: 5, line: 'MY ROOMMATE HEARD US.',
    path: 'M1 2H7V14H9V5H15V15H1Z M3 4V6H5V4Z M3 8V10H5V8Z M11 7V9H13V7Z M11 11V13H13V11Z',
  },
  {
    name: 'ARC', landmark: 'ARC colonnade',
    rider: 6, line: 'DOES YELLING COUNT AS CARDIO?',
    path: 'M0 6H2V3H5V7H11V3H14V6H16V10H14V13H11V9H5V13H2V10H0Z',
  },
  {
    name: 'CAMPUS TOWN', landmark: 'Campustown neon',
    rider: 0, line: 'THAT WAS ONE LAP?!',
    path: 'M3 1H5V3H7V5H5V7H3V5H1V3H3Z M1 10H5V8H8V4H12V9H15V15H1Z M9 6V8H11V6Z M3 12V14H5V12Z M9 11V13H11V11Z',
  },
]
export const stops = stations.map(({ name }) => name)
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
        s.stamps |= 1 << trip.stop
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
