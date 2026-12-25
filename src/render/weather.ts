import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, canvas, group, texture } from './blocks'
import { write } from './glyphs'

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
  const rain = group(bus)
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
  const drops = canvas(384, 72)
  for (let i = 0; i < 96; i++) {
    const x = Math.floor(Math.random() * 384),
      y = Math.floor(Math.random() * 72)
    const tail = i % 3 ? 3 + (i % 5) : 11 + (i % 9)
    for (let k = 1; k < tail; k++) {
      drops.fillStyle = `rgb(150 190 240 / ${0.5 * (1 - k / tail)})`
      drops.fillRect(x + (k > tail / 2 ? 1 : 0), y - k, 1, 1)
    }
    drops.fillStyle = '#d9efff'
    drops.fillRect(x, y, 1, 2)
  }
  const streaks = texture(drops)
  streaks.wrapS = streaks.wrapT = T.RepeatWrapping
  streaks.repeat.set(2, 1)
  const pane = new T.PlaneGeometry(13, 1.82)
  for (const map of [texture(breath), streaks]) {
    const glass = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
    for (const side of [-1, 1]) {
      const window = new T.Mesh(pane, glass)
      window.position.set(side * (map === streaks ? 2.45 : 2.43), 1.95, 0)
      window.rotation.y = (-side * Math.PI) / 2
      rain.add(window)
    }
  }
  return (t: number, route: number, encore: number, cut: boolean, pass: number) => {
    beams.position.z = pass + 7.6
    beams.visible = Math.abs(beams.position.z) < 7.7
    shafts.visible = route === 0 || route === 4 || encore > 0
    lit.opacity = (encore ? 0.56 : route === 4 ? 0.46 : 0.34) + Math.sin(t * 1.4) * 0.04
    rails.visible = route === 1
    near.visible = !cut
    rain.visible = route === 3
    if (rain.visible) streaks.offset.set(t * 0.06, t * 0.62)
  }
}
