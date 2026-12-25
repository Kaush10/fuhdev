import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, canvas, group, texture } from './blocks'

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
  const rain = group(bus)
  const drops = canvas(192, 72)
  for (let i = 0; i < 114; i++) {
    const x = Math.floor(Math.random() * 192),
      y = Math.floor(Math.random() * 72)
    drops.fillStyle = '#90bdff80'
    for (let k = 0; k < i % 8; k++) drops.fillRect(x + (k >> 2), y - k, 1, 1)
    drops.fillStyle = i % 4 ? '#79d8ffa8' : '#baffff'
    drops.fillRect(x, y, 1, 2)
  }
  const streaks = texture(drops)
  streaks.wrapS = streaks.wrapT = T.RepeatWrapping
  streaks.repeat.set(2, 1)
  const glass = new T.MeshBasicMaterial({ map: streaks, transparent: true, depthWrite: false })
  const pane = new T.PlaneGeometry(13, 1.82)
  for (const side of [-1, 1]) {
    const window = new T.Mesh(pane, glass)
    window.position.set(side * 2.43, 1.95, 0)
    window.rotation.y = (-side * Math.PI) / 2
    rain.add(window)
  }
  return (t: number, route: number, encore: number, cut: boolean, pass: number) => {
    beams.position.z = pass + 7.6
    beams.visible = Math.abs(beams.position.z) < 7.7
    shafts.visible = route === 0 || route === 4 || encore > 0
    lit.opacity = (encore ? 0.56 : route === 4 ? 0.46 : 0.34) + Math.sin(t * 1.4) * 0.04
    rails.visible = route === 1
    near.visible = !cut
    rain.visible = route === 3
    if (rain.visible) streaks.offset.set(t * 0.128, t * 0.688)
  }
}
