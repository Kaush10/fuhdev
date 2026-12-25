import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, canvas, group, texture } from './blocks'
import { write } from './glyphs'
import { routes, type Weather } from '../data/economy'

export function weather(bus: T.Group) {
  // A stepped falloff keeps the shafts in the same palette as the window light.
  const ramp = canvas(32, 32)
  for (let y = 0; y < 32; y++) {
    ramp.globalAlpha = 0.1 + Math.floor(y / 5) * 0.1
    ramp.fillStyle = '#fff4a1'
    ramp.fillRect(1, y, 24, 1)
    ramp.fillRect(27, y, 2, 1)
    ramp.fillRect(31, y, 1, 1)
  }
  const lit = new T.MeshBasicMaterial({
    map: texture(ramp),
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    forceSinglePass: true,
  })
  const slices = []
  for (let i = -2; i <= 1; i++) {
    slices.push(
      new T.PlaneGeometry(1.56, 5.1)
        .rotateX(0.99)
        .rotateY(-1.33)
        .translate(-0.26, 1.447, i * 2.58 + 0.38),
    )
    slices.push(
      new T.PlaneGeometry(1.55, 2.1)
        .rotateX(-Math.PI / 2)
        .rotateY(-1.33)
        .translate(0, 0.046, i * 2.58 + 0.32),
    )
  }
  const shafts = new T.Mesh(mergeGeometries(slices), lit)
  bus.add(shafts)
  const beams = new T.Mesh(
    mergeGeometries(
      [-1, 1].flatMap((side) => [
        new T.PlaneGeometry(0.97, 5.73)
          .rotateX(1.062)
          .rotateY(-1.28)
          .translate(0, 1.51, side * 0.93),
        new T.PlaneGeometry(0.96, 5.26)
          .rotateX(-Math.PI / 2)
          .rotateY(-1.28)
          .translate(0, 0.072, side * 0.93),
      ]),
    ),
    lit.clone(),
  )
  beams.material.opacity = 0.81
  bus.add(beams)
  const rails = group(bus),
    near = group(rails)
  for (const side of [-1, 1]) {
    box(
      side > 0 ? near : rails,
      side < 0 ? 0x58ffeb : 0xfc69be,
      2.294 * side,
      2.947,
      0,
      0.107,
      0.044,
      12.95,
      true,
    )
    box(rails, side < 0 ? 0x5bcaff : 0xbb73ff, 0.81 * side, 0.049, 0, 0.047, 0.037, 12.91, true)
  }
  // Breath on cold glass: dense at the sill, wiped clear where somebody drew on it.
  const fogged = group(bus)
  const breath = canvas(320, 46)
  for (let y = 0; y < 46; y++)
    for (let x = 0; x < 320; x++) {
      const edge = Math.min(x % 64, 63 - (x % 64))
      const sill = 24 - Math.max(0, 12 - edge) * 1.3 + Math.sin(x * 0.21) * 2.2
      const depth = (y - sill) / 5 - ((x + y) % 2) * 0.5
      if (depth <= 0) continue
      breath.fillStyle = depth > 2 ? '#b9d2f05e' : '#a9c6ea3a'
      breath.fillRect(x, y, 1, 1)
    }
  breath.globalCompositeOperation = 'destination-out'
  const doodles = ['HI MOM', 'FUH U', '♥ 22', 'DAVE?', 'HELP']
  doodles.forEach((text, i) => {
    const x = i * 64 + 12 + i * 2,
      y = 32 + (i % 2) * 2
    write(breath, text, x, y, '#000')
    // Fresh lettering runs.
    for (let k = 0; k < 3; k++) breath.fillRect(x + 5 + k * 13, y + 7, 1, 2 + ((k * 5 + i) % 4))
  })
  // What falls past the glass. Every weather is one small tile, scrolled at two depths.
  const speck = (n: number) => Math.abs(Math.sin(n * 91.7) * 43758.5) % 1
  function tile(count: number, draw: (c: CanvasRenderingContext2D, x: number, y: number, i: number) => void) {
    const c = canvas(384, 72)
    for (let i = 0; i < count; i++) draw(c, Math.floor(speck(i) * 384), Math.floor(speck(i + 400) * 72), i)
    const map = texture(c)
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.repeat.set(2, 1)
    return map
  }
  const dab = (c: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const drizzle = tile(96, (c, x, y, i) => {
    const tail = i % 3 ? 3 + (i % 5) : 11 + (i % 9)
    for (let k = 1; k < tail; k++) dab(c, `rgb(150 190 240 / ${0.5 * (1 - k / tail)})`, x + (k > tail / 2 ? 1 : 0), y - k, 1, 1)
    dab(c, '#d9efff', x, y, 1, 2)
  })
  type Fall = { map: T.Texture; drift: number; fall: number; sway: number }
  const falls: Partial<Record<Weather, Fall & { maps?: T.Texture[] }>> = {
    rain: { map: drizzle, drift: 0.06, fall: 0.62, sway: 0 },
    storm: { map: drizzle, drift: 0.24, fall: 1.1, sway: 0 },
    snow: {
      map: tile(150, (c, x, y, i) => {
        const size = i % 5 ? 1 : 2
        dab(c, i % 3 ? '#ffffff' : '#c8dcf5', x, y, size, size)
        if (i % 9 === 0) for (const [a, b] of [[-1, 0], [2, 0], [0, -1], [0, 2]]) dab(c, '#ffffffa0', x + a, y + b, 1, 1)
      }),
      drift: 0.13, fall: 0.17, sway: 0.012,
    },
    gold: {
      map: tile(74, (c, x, y, i) => dab(c, ['#ffd52b', '#fff3a8', '#ff9c2a', '#ffffff'][i % 4], x, y, 1 + (i % 3), 2 + (i % 2))),
      drift: 0.09, fall: 0.2, sway: 0.03,
    },
    petals: {
      map: tile(58, (c, x, y, i) => {
        dab(c, i % 2 ? '#ffc2dc' : '#ff9cc4', x, y, 3, 2)
        dab(c, '#fff0f6', x + 1, y, 1, 1)
      }),
      drift: 0.12, fall: 0.1, sway: 0.05,
    },
    stars: {
      map: tile(80, (c, x, y, i) => {
        const w = 4 + (i % 5) * 5
        for (let k = 0; k < w; k++) dab(c, `rgb(${i % 3 ? '214 176 255' : '160 246 255'} / ${1 - k / w})`, x + k, y, 1, 1)
      }),
      drift: 0.75, fall: 0, sway: 0,
    },
  }
  const pane = new T.PlaneGeometry(13, 1.82)
  const mist = new T.MeshBasicMaterial({ map: texture(breath), transparent: true, depthWrite: false })
  for (const side of [-1, 1]) {
    const window = new T.Mesh(pane, mist)
    window.position.set(side * 2.43, 1.95, 0)
    window.rotation.y = (-side * Math.PI) / 2
    fogged.add(window)
  }
  const outdoors = group(bus)
  for (const fall of Object.values(falls)) fall.maps = [fall.map, fall.map.clone()]
  const layers = [0, 1].map((far) => {
    const glass = new T.MeshBasicMaterial({ map: falls.rain!.maps![far], transparent: true, depthWrite: false, opacity: far ? 0.62 : 1 })
    for (const side of [-1, 1]) {
      const window = new T.Mesh(pane, glass)
      window.position.set(side * (2.46 + far * 0.7), 1.95, 0)
      window.scale.set(1 + far * 0.2, 1 + far * 0.5, 1)
      window.rotation.y = (-side * Math.PI) / 2
      outdoors.add(window)
    }
    for (const end of [-1, 1]) {
      const window = new T.Mesh(pane, glass)
      window.position.set(0, 2.2, end * (6.52 + far * 0.7))
      window.scale.setScalar(1.1)
      window.rotation.y = end > 0 ? Math.PI : 0
      outdoors.add(window)
    }
    return glass
  })
  // Snow settles along every ledge it can find.
  const drifts = group(bus)
  for (const side of [-1, 1])
    for (let k = 0; k < 24; k++) {
      const z = k * 0.53 - 6.1
      box(drifts, k % 3 ? 0xf6fbff : 0xd3e4f6, side * 2.55, 1.1 + 0.04 * Math.sin(k * 2.7), z, 0.16, 0.13 + 0.05 * Math.sin(k * 1.9), 0.55)
    }
  for (let k = 0; k < 9; k++) box(drifts, 0xf6fbff, k * 0.55 - 2.2, 1.99 + 0.03 * Math.sin(k * 3), -6.4, 0.57, 0.12, 0.2)
  let current: Weather | undefined
  return (t: number, route: number, encore: number, cut: boolean, pass: number) => {
    const { weather } = routes[route]
    if (weather !== current) {
      current = weather
      const fall = falls[weather]
      outdoors.visible = !!fall
      if (fall) layers.forEach((glass, far) => (glass.map = fall.maps![far]))
    }
    beams.position.z = pass + 7.6
    beams.visible = Math.abs(beams.position.z) < 7.7
    shafts.visible = weather === 'gold' || weather === 'petals' || route === 0 || encore > 0
    lit.opacity = (encore ? 0.56 : weather === 'gold' ? 0.46 : 0.34) + Math.sin(t * 1.4) * 0.04
    rails.visible = weather === 'neon' || weather === 'stars'
    near.visible = !cut
    fogged.visible = weather === 'rain' || weather === 'snow' || weather === 'storm'
    drifts.visible = weather === 'snow'
    const fall = falls[weather]
    if (!fall) return
    layers.forEach(({ map }, far) => {
      const depth = 1 - far * 0.4
      map!.offset.set(t * fall.drift * depth + Math.sin(t * 0.9 + far * 2) * fall.sway, t * fall.fall * depth)
    })
  }
}
