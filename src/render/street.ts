import * as T from 'three'
import { altgeld, foellinger, neon, terminal, urbana } from './campus'
import { routes } from '../data/economy'
import { box, cabin, canvas, group, panel, texture } from './blocks'
import { coach, sign } from './coach'
import { paintSky, skies, skyCanvas } from './sky'
import { spacing, stations, stops, type Trip } from '../route'
import type { Shot } from './bus'

const cream = 0xffdfac,
  navy = 0x243550,
  orange = 0xff6522,
  bronze = 0x439a89

function facade(g: T.Group, z: number, w: number, h: number, color: number) {
  box(g, color, -10, h / 2 - 1, z, 4, h, w)
  box(g, navy, -10, h - 1, z, 4.4, 0.3, w + 0.16)
  for (let row = 0; row < h - 1.6; row += 2)
    for (let j = 1; j < w; j += 2) {
      const pos = z - w / 2 + j
      box(g, (j + row) % 3 ? 0x315173 : 0xffc450, -7.94, row, pos, 0.13, 1.29, 1.12, true)
      box(g, cream, -7.86, row - 0.68, pos, 0.23, 0.12, 1.27)
    }
}

function tree(g: T.Group, z: number) {
  box(g, 0x593f3c, -5.4, 0.63, z, 0.25, 3.4, 0.25)
  for (let j = 0; j < 3; j++)
    box(g, [0x217363, 0x66a94d, 0xabc441][j], -5.4, 1.9 + j * 0.82, z, 2.5 - j * 0.46, 1.24, 2.75 - j * 0.47)
}

function landmark(scene: T.Scene, name: string, i: number) {
  const district = group(scene)
  if (i >= 8 && i < 15) {
    urbana[i - 8](group(district))
    return shelter(district, name, i)
  }
  if (i === 15) i = 0
  const g = group(district, 0, 0, i === 0 || i === 7 ? 10.31 : 0)
  const color = [0xba4834, 0xba5842, 0x834440, 0xeaa25a, 0x706080, 0xb65e46, 0x668ba4, 0xbf5e36][i]
  const h = [7, 6, 5, 7, 6, 10, 8, 7][i]
  if (name !== 'MAIN QUAD') facade(g, i === 1 ? 2.3 : 0, i === 1 ? 10 : 15, h, color)
  if (name === 'ILLINI UNION') {
    for (let j = 0; j < 6; j++) box(g, 0x41567a, -10, 5.23 + j * 0.3, 0, 4.7 - j * 0.7, 0.31, 13.4 - j * 1.89)
    box(g, cream, -10, 7.32, 0, 1.62, 1.87, 1.62)
    box(g, navy, -9.14, 7.39, 0, 0.11, 1.17, 1.17)
    box(g, cream, -9.05, 7.39, 0, 0.08, 0.92, 0.92)
    box(g, navy, -8.97, 7.54, 0, 0.09, 0.37, 0.083)
    box(g, navy, -8.98, 7.37, 0.14, 0.1, 0.083, 0.37)
    box(g, navy, -10, 8.24, 0, 1.91, 0.23, 1.91)
    box(g, cream, -10, 8.88, 0, 0.13, 1.26, 0.13)
    for (let z = -5; z <= 5; z += 2) box(g, cream, -7.41, 1.43, z, 0.33, 4.8, 0.39)
    altgeld(g)
    const statue = group(g, 0, 0, 12.281)
    sign(statue, 'ALMA MATER', -4.65, 0.17, 0, 3.45, '#22515a')
    box(statue, 0xbe9975, -6, -0.15, 0, 2.5, 1.8, 4)
    box(statue, cream, -6, 0.8, 0, 2.65, 0.26, 4.36)
    for (const side of [-1, 1]) {
      box(statue, bronze, -6.1, 2.11, side * 1.42, 0.73, 2.34, 0.75)
      box(statue, bronze, -6, 3.51, side * 1.42, 0.56, 0.62, 0.56)
      box(statue, bronze, -5.22, 3.32, side * 0.95, 1.2, 0.31, 1.5, false, 0, side * 0.3)
    }
    for (let j = 0; j < 6; j++) box(statue, bronze, -5.82, 1 + j * 0.49, 0, 1.13, 0.55, 1.88 - j * 0.17)
    box(statue, bronze, -5.71, 4, 0, 0.76, 0.81, 0.76)
    for (const side of [-1, 1]) {
      box(statue, 0x174b4c, -5.31, 4.04, side * 0.18, 0.11, 0.086, 0.104)
      box(statue, 0x68ba9e, -5.28, 3.93, 0, 0.21, 0.22, 0.12)
      box(statue, 0x23575d, -5.27, 2.04, side * 0.263, 0.1, 1.74, 0.098, false, 0, -side * 0.12)
      box(statue, 0x90c5a3, -5.1, 3.37, side * 1.69, 0.46, 0.37, 0.31)
    }
    box(statue, 0x276b67, -5.71, 4.44, 0, 0.97, 0.25, 0.97)
  } else if (name === 'MAIN QUAD') {
    foellinger(g)
    tree(g, -7.51)
    tree(g, 7.51)
  } else if (name === 'TRANSIT PLAZA') {
    terminal(g)
    sign(g, 'ILLINOIS TERMINAL', -5.51, 3.44, 0, 6.18, '#123163')
    for (const z of [-4, 0, 4]) {
      box(g, navy, -6.6, 1.5, z, 0.21, 5, 0.21)
      box(g, 0x1889c5, -6, 4, z, 3.67, 0.31, 3.9)
      box(g, 0x8bfeff, -4.15, 4, z, 0.09, 0.19, 3.7, true)
    }
  } else if (name === 'ARC' || name === 'ISR') {
    for (let j = -5; j <= 5; j += 2) {
      box(g, name === 'ARC' ? 0x47a7c3 : cream, -7.73, h / 2 - 1, j, 0.32, h, 0.54)
      if (name === 'ARC') box(g, orange, -7.46, 3, j, 0.18, 7.8, 0.22, false, 0, -0.25)
    }
  } else if (i === 3) {
    for (let j = -6; j <= 6; j++) box(g, j % 2 ? cream : 0x2db889, -7.43, 1.15, j, 1.64, 0.56, 0.98)
  } else {
    for (let j = 0; j < 3; j++) {
      const z = (j - 1) * 4.96
      neon(g, z, [0xff5c99, 0x45facc, 0xff9737][j])
      sign(g, ['BOBA', 'NOODLES', 'SLICE'][j], -7.106, 2.17, z, 4.41, ['#b11861', '#08726c', '#ba3522'][j])
    }
    if (i === 0) {
      box(g, navy, -4.1, 1.7, -4.7, 0.16, 5.4, 0.16)
      sign(g, 'GREEN ST', -3.9, 4.16, -4.7, 3.72, '#08705c')
      sign(g, name === 'FIRST & GREEN' ? 'FIRST ST' : 'WRIGHT ST', -3.9, 3.52, -4.7, 3.72, '#08705c')
    }
  }
  if (i !== 4)
    sign(
      g,
      name,
      i === 2 ? -6.22 : -7.31,
      i === 2 ? 4.17 : i === 1 ? 4.55 : h - 1.32,
      i === 1 ? 2.07 : 0,
      8.3,
      i === 3 ? '#04705b' : '#132c5b',
    )
  return shelter(district, name, i)
}

function shelter(district: T.Group, name: string, i: number) {
  // The shelter lines up with the front door when the bus kneels.
  for (const z of [3.25, 6.75]) box(district, navy, -5.3, 0.94, z, 0.14, 3.88, 0.14)
  box(district, 0x1152b3, -5.16, 2.81, 5, 2.21, 0.28, 4.52)
  box(district, 0x5dfaff, -4, 2.69, 5, 0.12, 0.09, 4.43, true)
  box(district, 0x214b8a, -5.31, -0.17, 5, 0.87, 0.26, 3.26)
  box(district, navy, -3.51, 0.99, 2.19, 0.11, 3.98, 0.11)
  sign(district, 'MTD • STOP', -3.4, 2.92, 2.19, 2.75, '#0755ab')
  sign(district, name, -3.41, 2.46, 2.19, 2.75, '#112453')
  tree(district, i === 1 ? 15.43 : i === 0 || i === 7 ? -6.02 : 9.89)
  tree(district, -12.28)
  return district
}

export function street(scene: T.Scene) {
  const hemi = new T.HemisphereLight(0xfff9f2, 0xc9cce8, 1.75)
  const sun = new T.DirectionalLight(0xffffff, 1.56)
  sun.position.set(-5, 4, 3.4)
  const pool = new T.PointLight(0xffb44f, 12, 8)
  const glow = new T.PointLight(0xffb22a, 0, 8)
  glow.position.set(0, 2.48, 1.4)
  scene.add(hemi, sun, pool, glow)
  const fog = new T.FogExp2(0, 0.027)
  scene.fog = fog
  const sky = skyCanvas()
  const skyMap = texture(sky)
  scene.background = skyMap
  box(scene, 0x283552, 0, -1.48, 0, 28, 0.2, 80)
  const curb = group(scene)
  box(scene, 0x757a86, -6.55, -1.19, 0, 7.4, 0.45, 80)
  box(curb, 0x757a86, 6.55, -1.19, 0, 7.4, 0.45, 80)
  const districts = stops.map((name, i) => landmark(scene, name, i))
  const shops = ['CAMPUS BOOKS', 'SLICE • $2', 'ESPRESSO', 'NOODLES']
  const blocks = Array.from({ length: 6 }, (_, i) => {
    const g = group(scene)
    const side = i < 2 ? -1 : 1
    if (side === 1) g.rotation.y = Math.PI
    for (const offset of side < 0 ? [0] : [-5, 5]) {
      facade(g, offset, 9.75, 4.1 + ((i + offset + 5) % 3) * 1.25, offset < 0 ? 0xe58f53 : 0x985369)
      tree(g, offset + 3)
      box(g, navy, -4.3, 1.35, offset - 2, 0.1, 4.69, 0.1)
      box(g, 0xffda92, -4.3, 3.6, offset - 2, 0.47, 0.57, 0.47, true)
    }
    sign(g, shops[i % 4], -7.8, 1.91, side < 0 ? 0 : 5, 5.8, i % 2 ? '#b02e38' : '#12556b')
    return g
  })
  const reflections = group(scene)
  for (const side of [-1, 1]) {
    for (let i = -3; i <= 3; i++) {
      const z = i * 6 + side * 1.48
      const color = i % 2 ? 0xffbc54 : 0x5ddcfe
      box(reflections, navy, side * 3.52, 1.29, z, 0.078, 4.6, 0.078)
      box(reflections, color, side * 3.52, 3.49, z, 0.178, 0.708, 0.243, true)
      for (let j = 0; j < 7; j++) {
        box(
          reflections,
          color,
          side * (3.32 - j * 0.07),
          -0.946,
          z - 0.19 * j,
          0.052,
          0.023,
          1.36 - 0.156 * j,
          true,
        )
        box(
          reflections,
          color,
          side * 3.46,
          3.45 - j * 0.19,
          z - 0.09 * j,
          0.032,
          0.046,
          0.63 - j * 0.081,
          true,
        )
      }
    }
  }
  const badges = canvas(20, stops.length * 20)
  stations.forEach(({ path }, i) => {
    badges.setTransform(1, 0, 0, 1, 0, i * 20)
    badges.fillStyle = '#132c5b'
    badges.fillRect(0, 0, 20, 20)
    badges.strokeStyle = '#ffe390'
    badges.strokeRect(0.5, 0.5, 19, 19)
    badges.fillStyle = '#ffe390'
    badges.translate(2, 2)
    badges.fill(new Path2D(path), 'evenodd')
  })
  const marker = panel(scene, badges, 1.28, 1.28, -3.38, 2.11, 0, true)
  marker.material.map!.repeat.y = 1 / stops.length
  const inbound = coach(scene)
  inbound.position.x = -4.88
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
  const snow = group(scene)
  for (const side of [-1, 1]) {
    box(snow, 0xf2f8ff, side * 6.55, -0.92, 0, 7.5, 0.14, 80)
    box(snow, 0xdbe8f7, side * 3.3, -1.2, 0, 1.3, 0.36, 80)
  }
  box(snow, 0xc3d1e6, 0, -1.37, 0, 5.6, 0.04, 80)
  let line = -1,
    lightning = 0,
    storm = 6
  function apply(route: number) {
    line = route
    const r = routes[route],
      sky_ = skies[route]
    fog.color.set(r.sky)
    fog.density = r.weather === 'snow' ? 0.045 : r.weather === 'storm' ? 0.034 : 0.027
    sun.color.set(r.light)
    sun.intensity = 1.56 - r.night * 0.67
    hemi.color.set(sky_.hemi)
    pool.color.set(sky_.pool)
    paintSky(sky, sky_)
    cabin.shade.value.fromArray(sky_.shade)
    cabin.sunlit.value.fromArray(sky_.sunlit)
    skyMap.needsUpdate = true
    gold.visible = r.weather === 'gold'
    reflections.visible = r.weather === 'rain' || r.weather === 'storm'
    snow.visible = r.weather === 'snow'
  }
  return {
    // The arena grades the same materials, so the bus repaints itself when it gets them back.
    refresh: () => (line = -1),
    frame(t: number, dt: number, route: number, level: number, hit: number, shot: Shot, trip: Trip, encore: number, pulse: number) {
      const { outside: cut, rear: close, ahead } = shot
      const { night, weather } = routes[route]
      if (line !== route) apply(route)
      let thunder = false
      if (weather === 'storm') {
        storm -= dt
        if (storm <= 0) {
          storm = 7 + ((t * 7.3) % 6)
          lightning = 1
          thunder = true
        }
      }
      lightning = Math.max(0, lightning - dt * 1.7)
      const strike = lightning > 0.86 || (lightning > 0.5 && lightning < 0.7) ? lightning : 0
      curb.visible = !cut
      const d = trip.distance
      gold.position.y = Math.sin(t * 2) * 0.71
      hemi.intensity = 2.08 - night * 0.28 + (level >= 3 ? hit * Math.sin(t * 42) * 0.57 : 0) + strike * 2.6
      scene.backgroundIntensity = 1 + strike * 1.5
      const pass = trip.inbound
      const approach = spacing - (d % spacing)
      marker.visible = !close && !ahead && (trip.boarding || approach < 12)
      if (marker.visible) {
        // Look across the shelter roof in cutaway, through the left glass in the aisle.
        marker.position.y = cut ? 5.28 : 2.14
        marker.position.z = (trip.boarding ? 0 : approach) + (cut ? 5 : -0.36)
        marker.rotation.y = cut ? Math.PI / 2 : 1.12
        marker.updateMatrix()
        marker.material.map!.offset.y = 1 - (trip.stop + 1) / stops.length
      }
      inbound.visible = Math.abs(pass) < 28
      if (inbound.visible) {
        inbound.position.z = pass
        pool.position.set(-2.54, 1.813, pass + 7.6)
        pool.intensity = 14 + 73 * Math.max(0, 1 - Math.abs(pass + 7.6) / 10)
      } else {
        pool.position.set(-2.63, 2.96, 8 - (d % 16))
        pool.intensity = night > 0.5 ? 16 : 11
      }
      glow.color.setHex(encore ? 0xffb722 : weather === 'neon' ? 0xff40c6 : weather === 'stars' ? 0xb25cff : 0xffb22a)
      glow.position.z = encore ? -0.8 : 1.4
      glow.intensity =
        (level > 2 ? 6 + hit * 13 : 0) +
        (weather === 'gold' ? 10 : weather === 'neon' || weather === 'stars' ? 7 : 0) +
        (encore ? 22 + 26 * pulse : 0)
      if (encore) hemi.intensity += pulse * 0.52
      const length = spacing * stops.length
      for (let i = 0; i < districts.length; i++) {
        const g = districts[i]
        const z = ((spacing * (i + 1) - (d % length) + length * 1.5) % length) - length / 2
        g.visible = z > (close ? -25 : cut ? -36 : ahead ? -8 : -49) && z < (close ? 11 : ahead ? 44 : 30)
        if (g.visible) g.position.z = z
      }
      for (let i = 0; i < blocks.length; i++) {
        const g = blocks[i]
        const z = i < 2 ? 40 - ((d + 20 + i * 40) % 80) : 30 - ((d + i * 20) % 80)
        g.visible = (!cut || i < 2) && z > (close ? -23 : cut ? -29 : ahead ? -10 : -41) && z < (close ? 10 : 34)
        if (g.visible) g.position.z = z
      }
      if (reflections.visible) reflections.position.z = 3 - (d % 6)
      traffic.visible = (route === 2 || route === 5) && !cut && !inbound.visible
      if (traffic.visible) traffic.position.z = ((t * 6.7 - d) % 8) - 4
      return thunder
    },
  }
}
