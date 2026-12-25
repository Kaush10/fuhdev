import type { Ride } from './game'

// The same 16-pixel silhouettes light up at the curb and print on the ticket.
// Loop one runs campus. Loop two crosses into Urbana and comes back past the stadium.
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
  {
    name: 'GRAINGER', landmark: 'Grainger Library',
    rider: 5, line: 'I LIVE ON THE FOURTH FLOOR.',
    path: 'M7 0H9V2H11V4H5V2H7Z M3 5H13V7H3Z M1 8H15V15H9V11H7V15H1Z M3 10V13H5V10Z M11 10V13H13V10Z',
  },
  {
    name: 'SIEBEL CENTER', landmark: 'Siebel glass',
    rider: 1, line: 'IT COMPILES ON MY LAPTOP.',
    path: 'M1 2H15V11H9V13H12V15H4V13H7V11H1Z M3 4V9H13V4Z M5 5H7V6H6V7H7V8H5Z M9 7H12V8H9Z',
  },
  {
    name: 'KRANNERT', landmark: 'Krannert stage',
    rider: 4, line: 'WE ARE THE MATINEE.',
    path: 'M1 1H15V3H1Z M1 4H5V8H4V11H2V13H1Z M15 4H11V8H12V11H14V13H15Z M4 14H12V16H4Z M7 6H9V10H7Z',
  },
  {
    name: 'LINCOLN SQUARE', landmark: 'Lincoln Square',
    rider: 6, line: 'FARMERS MARKET BRO.',
    path: 'M5 0H11V5H13V7H3V5H5Z M4 8H12V12H11V14H9V15H7V14H5V12H4Z M6 9V10H7V9Z M9 9V10H10V9Z',
  },
  {
    name: 'JAPAN HOUSE', landmark: 'Japan House gate',
    rider: 3, line: 'I FELT PEACE FOR ONE SECOND.',
    path: 'M0 2H16V4H14V5H13V7H15V9H13V16H11V9H5V16H3V9H1V7H3V5H2V4H0Z M5 5V7H11V5Z',
  },
  {
    name: 'STATE FARM CENTER', landmark: 'State Farm Center',
    rider: 2, line: 'SHAPED LIKE MY HEAD.',
    path: 'M5 3H11V4H13V5H15V7H16V8H0V7H1V5H3V4H5Z M0 9H16V10H15V12H13V13H11V14H5V13H3V12H1V10H0Z',
  },
  {
    name: 'MEMORIAL STADIUM', landmark: 'Memorial Stadium',
    rider: 1, line: 'EVEN THE BAND HEARD THAT.',
    path: 'M0 3H2V1H4V3H12V1H14V3H16V15H0Z M2 5V8H4V5Z M6 5V8H10V5Z M12 5V8H14V5Z M6 11V15H10V11Z',
  },
  {
    name: 'FIRST & GREEN', landmark: 'Back on Green',
    rider: 0, line: 'BOTH LOOPS. EVERY STOP.',
    path: 'M7 0H9V3H15V8H9V10H13V13H9V16H7V13H3V10H7V8H1V3H7Z M3 5V6H13V5Z',
  },
]
export const stops = stations.map(({ name }) => name)
export const lap = 8
export const spacing = 40
type Cue = 'bell' | 'doors' | 'engine'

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
      // The other 22 meets us halfway between the third and fourth stops of each loop.
      trip.inbound = ((trip.distance % (spacing * lap)) - spacing * 3.5) * 2
      trip.speed = Math.min(1, time / 2, toStop / 2)
      trip.boarding = time >= 10
      trip.dip = time < 2 ? -Math.sin((time * Math.PI) / 2) * 0.45 : Math.max(0, 1 - Math.abs(time - 10)) ** 2
      trip.doors = Math.max(0, Math.min(1, (time - 10) * 3, (12 - time) * 3))
      if (time < last) return 'engine'
      if (last < 10 && trip.boarding) {
        s.stamps |= 1 << trip.stop
        if (trip.stop % lap === lap - 1) s.encore = 10
        return 'doors'
      }
      if (last < 8 && time >= 8) return 'bell'
    },
  }
  trip.step(0)
  return Object.assign(trip, {
    // Picks up wherever a newly loaded ride left off.
    restart() {
      elapsed = s.lapTime
      trip.step(0)
    },
  })
}
export type Trip = ReturnType<typeof journey>
