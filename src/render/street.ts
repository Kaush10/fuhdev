import * as T from 'three'
import { routes } from '../data/economy'
import { box, canvas, group, panel, texture } from './blocks'

export function street(scene: T.Scene) {
  const hemi = new T.HemisphereLight(0xfff9f2, 0xc9cce8, 1.75)
  const sun = new T.DirectionalLight(0xffffff, 1.56)
  sun.position.set(-4, 5, 3)
  const pool = new T.PointLight(0xffb44f, 12, 8)
  const glow = new T.PointLight(0xffb22a, 0, 8)
  scene.add(hemi, sun, pool, glow)
  const background = new T.Color()
  scene.background = background
  scene.fog = new T.FogExp2(background, 0.028)
  box(scene, 0x283552, 0, -1.48, 0, 28, 0.2, 70)
  const lanes = [-1, 1].map((side) => {
    const street = group(scene)
    const blocks = Array.from({ length: 7 }, (_, i) => {
      const block = group(street)
      const brick = [0xb24b37, 0xd88954, 0x855260, 0xf5aa72][i % 4]
      const ht = 3.65 + (i % 3) * 2
      box(block, 0x6f7085, side * 6, -1.19, 0, 6.9, 0.45, 8)
      box(block, brick, side * 10, ht * 0.5 - 1, 0, 3.2, ht, 7.76)
      box(block, 0x4b394a, side * 10, ht - 1, 0, 3.37, 0.32, 7.93)
      for (let y = 0; y < ht - 1.5; y += 2)
        for (let z = -3; z <= 3; z += 2) {
          box(block, (z + i + y) % 3 ? 0x344768 : 0xffc450, side * 8.36, y, z, 0.13, 1.32, 1.17, true)
          box(block, 0x524458, side * 8.26, y + 0.07, z, 0.086, 0.063, 1.23)
          box(block, 0xfdb781, side * 8.27, y - 0.69, z, 0.23, 0.123, 1.38)
        }
      box(block, i % 2 ? 0xca4237 : 0x208f95, side * 7.99, 1.04, 0, 1, 0.56, 7.82)
      if (i === 3) {
        for (let j = 0; j < 6; j++)
          box(block, 0x405477, side * 9.95, 2.72 + j * 0.23, 0, 3.87 - j * 0.495, 0.26, 8.02 - j * 0.29)
        box(block, 0xffe5ae, side * 9.77, 4.44, 0, 1.34, 1.4, 1.39)
        box(block, 0x2d455f, side * 9.77, 5.26, 0, 1.62, 0.27, 1.62)
        box(block, 0xe9c988, side * 9.77, 5.96, 0, 0.129, 1.39, 0.129)
        for (let z = -3; z <= 3; z++) box(block, 0xffdba2, side * 7.53, 0.825, z, 0.216, 3.612, 0.225)
      }
      const name = canvas(144, 24)
      name.fillStyle = i === 3 ? '#212d4f' : i % 2 ? '#ae422b' : '#105667'
      name.fillRect(0, 0, 144, 24)
      name.fillStyle = '#ffeec4'
      name.font = 'bold 16px monospace'
      name.textAlign = 'center'
      name.fillText(
        ['GREEN ST', 'SLICE • $2', 'ESPRESSO', 'ILLINI UNION', 'CAMPUS BOOKS', 'NOODLES', 'WRIGHT ST'][i],
        72,
        18,
      )
      panel(block, name, 5.45, 0.885, side * 7.376, 1.73, 0, true).rotation.y = (-side * Math.PI) / 2
      box(block, 0x554040, side * 5, 0.63, -2, 0.23, 3.4, 0.25)
      for (let j = 0; j < 3; j++)
        box(
          block,
          [0x247665, 0x58a75b, 0x93bc42][j],
          side * 5,
          1.9 + j * 0.77,
          -2 + j * 0.189,
          1.94 - j * 0.3,
          1.19,
          2.25 - j * 0.3,
        )
      if (i % 3 === 1) {
        for (const z of [0.5, 3.4]) box(block, 0x203461, side * 5, 0.53, z, 0.11, 3, 0.11)
        box(block, 0x1259b2, side * 5.05, 2.05, 2, 1.89, 0.211, 3.6)
        box(block, 0x2c4487, side * 5.08, -0.34, 2, 0.66, 0.2, 2.67)
      }
      box(block, 0x263a52, side * 4.1, 1.4, 0, 0.105, 4.93, 0.105)
      box(block, 0xffda92, side * 4.1, 3.3, 0, 0.4, 0.62, 0.45, true)
      box(block, 0x263a52, side * 4.1, 3.65, 0, 0.55, 0.11, 0.61)
      return block
    })
    return blocks
  })
  const rain = group(scene)
  const drops = canvas(256, 96)
  for (let i = 0; i < 100; i++) {
    drops.fillStyle = i % 3 ? '#94caff99' : '#80f9ffff'
    const x = (Math.random() * 256) | 0,
      y = (Math.random() * 96) | 0
    for (let k = 0; k < 3 + (i % 6); k++) drops.fillRect(x + (k >> 1), y + k, 1, 2)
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
  const traffic = group(scene)
  for (const side of [-1, 1])
    for (let j = -2; j <= 2; j++) {
      box(traffic, j % 2 ? 0xec392e : 0x349ada, side * 4, -0.34, j * 8, 1.7, 0.88, 4)
      box(traffic, 0x234673, side * 4, 0.342, j * 8, 1.46, 0.71, 2.27)
    }
  const gold = group(scene)
  for (let j = 0; j < 55; j++) {
    const x = Math.sin(j * 4.56) * 6.4
    box(gold, 0xffec78, x, Math.cos(j * 4.41) * 2.3 + 2, -7.2 - (j % 7), 0.123, 0.175, 0.112, true, j * 0.786)
  }
  return (t: number, route: number, level: number, hit: number, cut: boolean) => {
    const r = routes[route]
    gold.visible = route === 4
    gold.position.y = Math.sin(t * 2) * 0.71
    background.set(r.sky)
    scene.fog!.color.set(r.sky)
    sun.color.set(r.light)
    sun.intensity = 1.56 - r.night * 0.67
    hemi.color.set(route === 3 ? 0xa9c2ff : 0xfffaff)
    hemi.intensity = 2.08 - r.night * 0.28 + (level >= 3 ? hit * Math.sin(t * 42) * 0.57 : 0)
    pool.position.set(-2.63, 2.96, 8 - ((t * 5) % 16))
    pool.intensity = route === 3 ? 16 : 11
    glow.position.set(0, 2.48, 1.4)
    glow.intensity = (level > 2 ? 6 + hit * 13 : 0) + (route === 4 ? 5 : 0)
    lanes.forEach((blocks, lane) =>
      blocks.forEach((block, i) => {
        block.visible = !cut || lane === 0
        block.position.z = 22 - ((t * 5 + i * 8 + lane * 4) % 56)
      }),
    )
    rain.visible = route === 3
    if (rain.visible) streaks.offset.set(t * 0.123, t * 0.794)
    traffic.visible = route === 2 && !cut
    traffic.position.z = ((t * 1.7) % 8) - 4
  }
}
