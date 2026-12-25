import * as T from 'three'
import { box, canvas, group, panel, weld } from './blocks'
import { stops, type Trip } from '../route'
import { toys } from './toys'
import { cabinGear } from './gear'
import { rearview } from './passengers'
import type { Ride } from '../game'

const navy = 0x142749,
  steel = 0xa2c5d9,
  gold = 0xffb314,
  shell = 0xe1e6e9

function seat(parent: T.Group, x: number, y: number, z: number, angle: number) {
  const g = group(parent, x, y, z)
  g.rotation.y = angle
  box(g, navy, 0, 0.275, 0, 0.82, 0.52, 0.61)
  box(g, 0x1256a3, 0, 0.511, 0.01, 1.04, 0.23, 0.96)
  box(g, 0x227dd5, 0, 0.6, 0.01, 0.93, 0.115, 0.93)
  box(g, 0x1a488d, 0, 1, -0.44, 1.04, 1.14, 0.169, false, 0, -0.074)
  box(g, 0x1476d0, 0, 1.065, -0.347, 0.93, 0.85, 0.134)
  box(g, 0x1a65c3, 0, 1.049, -0.531, 0.91, 0.87, 0.05)
  for (const side of [-1, 1]) {
    box(g, 0x2fa1ed, side * 0.48, 1.098, -0.427, 0.075, 0.91, 0.193)
    box(g, gold, side * 0.38, 1.618, -0.455, 0.09, 0.173, 0.112)
  }
  box(g, gold, 0, 1.714, -0.455, 0.84, 0.086, 0.112)
  for (let row = 0; row < 4; row++)
    for (let k = -2; k <= 2; k++) {
      const color = [0x1b4591, 0x2ca3e7, 0x2659aa, 0x53cacc][(row + 2 * k + 4) % 4]
      for (const z of [-0.273, -0.565])
        box(
          g,
          color,
          k * 0.164 + (row % 2) * 0.05,
          0.769 + row * 0.176,
          z,
          0.074,
          0.123,
          0.022,
          false,
          k % 2 ? 0.54 : -0.54,
        )
    }
  weld(g)
}

function placard(parent: T.Group, text: string, bg: string, x: number, z: number) {
  const c = canvas(128, 24)
  c.fillStyle = bg
  c.fillRect(0, 0, 128, 24)
  c.fillStyle = '#fff6de'
  c.font = 'bold 16px monospace'
  c.textAlign = 'center'
  c.fillText(text, 64, 18)
  panel(parent, c, 2.1, 0.39, x, 3.275, z, true).rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2
}

export function interior(bus: T.Group, dev: T.Group) {
  const seats = group(bus),
    roof = group(bus),
    far = group(bus),
    near = group(bus)
  const rails = group(roof),
    light = group(roof),
    pa = group(bus),
    speaker = group(far)
  const straps: T.Group[] = []
  box(bus, 0x2e415b, 0, -0.095, 0, 5.2, 0.18, 13)
  for (let i = -15; i <= 15; i++) box(bus, i % 2 ? 0x4d617a : 0x1e3246, i * 0.062, 0.009, 0, 0.028, 0.019, 13)
  for (let j = -3; j <= 3; j++) {
    box(bus, navy, 0, 0.021, j * 1.83, 1.68, 0.018, 0.041)
    for (const side of [-1, 1]) box(bus, steel, side * 0.615, 0.032, j * 1.83, 0.037, 0.012, 0.037)
  }
  for (const side of [-1, 1]) {
    box(bus, gold, side * 0.694, 0.023, 0, 0.044, 0.02, 12)
    const wall = side === 1 ? near : far
    box(wall, 0x22669c, side * 2.52, 0.46, 0, 0.2, 0.92, 13)
    box(wall, navy, side * 2.5, 0.979, 0, 0.18, 0.15, 13)
    box(wall, 0xff6918, side * 2.42, 0.84, 0, 0.09, 0.082, 13)
    box(wall, 0x55ad7b, side * 2.42, 0.72, 0, 0.09, 0.063, 13)
    box(wall, navy, side * 2.48, 2.92, 0, 0.17, 0.14, 13)
    box(wall, shell, side * 2.397, 3.36, 0, 0.364, 0.78, 13)
    box(wall, 0x1963ac, side * 2.214, 3.004, 0, 0.062, 0.091, 13)
    for (let i = -2; i <= 2; i++) {
      const z = i * 2.58
      placard(
        wall,
        ['RIDE MTD', 'GO ILLINI!', '22  /  MTD', 'NO YELLING', 'GREEN ST'][i + 2],
        ['#0754af', '#df4216', '#0c875c', '#bd281e', '#0450ac'][i + 2],
        side * 2.2,
        z,
      )
      box(wall, navy, side * 2.5, 1.94, z - 1.25, 0.16, 1.97, 0.168)
      box(wall, steel, side * 2.4, 1.94, z - 1.25, 0.036, 1.96, 0.06)
      box(wall, navy, side * 2.5, 2.57, z, 0.072, 0.062, 2.58)
      box(wall, gold, side * 2.317, 2.05, z - 1.25, 0.184, 0.159, 0.112)
    }
    box(wall, 0xffde16, side * 2.234, 2.05, 0, 0.042, 0.045, 13, true)
    for (const z of [-2.46, 0.49, 4.22]) {
      const pole = side * (z < -2 ? 2.19 : 1.98)
      box(wall, steel, pole, 1.91, z, 0.083, 3.82, 0.087)
      box(wall, 0xf1ffff, pole - side * 0.04, 1.91, z + 0.037, 0.025, 3.78, 0.012, true)
      box(wall, navy, pole, 1.28, z, 0.139, 0.32, 0.14)
      box(wall, 0xf85822, pole, 1.28, z + 0.078, 0.085, 0.123, 0.054)
    }
    for (const x of [0.46, 1.71]) {
      box(roof, 0x6d899e, side * x, 3.816, 0, 0.042, 0.07, 13)
    }
    box(rails, steel, side * 1.21, 3.416, 0, 0.079, 0.077, 12.9)
    for (let i = 0; i < 7; i++) {
      const z = i * 1.443 - 3.82
      box(rails, steel, side * 1.21, 3.607, z, 0.047, 0.384, 0.06)
      if (i < 2 || i === 5 || (side > 0 && i === 4)) continue
      const strap = group(rails, side * 1.21, 3.416, z)
      straps.push(strap)
      box(strap, navy, 0, -0.042, 0, 0.113, 0.203, 0.105)
      box(strap, gold, 0, -0.157, 0, 0.105, 0.126, 0.093)
      for (const a of [-1, 1]) box(strap, gold, 0.074 * a, -0.27, 0, 0.062, 0.247, 0.078, false, 0.41 * a)
      box(strap, 0xffc11b, 0, -0.394, 0, 0.301, 0.067, 0.082)
    }
    for (const z of [-4.62, -1.55, 1.55, 4.62]) {
      box(roof, 0x5b788d, side * 0.88, 3.767, z, 0.497, 0.11, 2.89)
      for (const d of [-0.09, 0.09])
        box(
          light,
          0xfffbdb,
          side * 0.88 + d,
          3.691,
          z + (z > 0 && z < 2 ? 0.19 : 0),
          0.125,
          0.069,
          z > 0 && z < 2 ? 2.28 : 2.66,
          true,
        )
      box(roof, navy, side * 1.94, 3.736, z, 0.4, 0.12, 0.4)
      box(pa, 0x121833, side * 1.94, 3.62, z, 0.448, 0.22, 0.56)
      box(pa, 0xff1736, side * 1.81, 3.615, z + 0.289, 0.104, 0.077, 0.024, true)
      for (let j = -2; j <= 2; j++)
        box(pa, 0xffbe3e, side * 1.94, 3.5, z + j * 0.062, 0.295, 0.033, 0.027, true)
    }
    for (let j = -4; j <= 4; j++) {
      const a = j * 0.307
      box(
        wall,
        0x194b85,
        side * 1.86,
        -0.12 + Math.cos(a) * 0.69,
        -1.19 + Math.sin(a) * 1.43,
        1.129,
        0.283,
        0.543,
        false,
        0,
        a * 0.47,
      )
    }
    seat(wall, side * 1.88, 0, -0.49, 0)
    seat(wall, side * 1.88, 0, -1.93, 0)
    seat(seats, side * 1.22, 0, 1.41, Math.PI + side * 0.589)
    seat(seats, side * 1.42, 0, 3, Math.PI + side * 0.883)
  }
  box(roof, 0xb3c9d6, 0, 3.944, 0, 5.17, 0.235, 13)
  box(bus, 0x305175, 0, 0.405, -5.44, 5.12, 0.8, 2.09)
  box(bus, navy, 0, 1.11, -6.36, 5.1, 2.28, 0.22)
  box(bus, navy, 0, 3.71, -6.36, 5.1, 0.43, 0.22)
  for (const side of [-1, 1]) {
    box(bus, navy, side * 2.36, 2.77, -6.36, 0.45, 1.62, 0.22)
    box(bus, steel, side * 1.19, 2.86, -6.36, 0.055, 1.42, 0.22)
    for (const x of [0.6, 1.84]) seat(bus, side * x, side < 0 && x === 0.6 ? 0.98 : 0.92, -5, -side * 0.083)
  }
  for (const x of [-1.28, 0, 1.28]) seat(bus, x, 0, -3.63, -x * 0.09)
  const doors = [-1, 1].map((side) => {
    const door = group(far, -2.34, 1.43, 5.22)
    for (const z of [-0.44, 0.44]) box(door, navy, 0, 0, z, 0.14, 2.85, 0.09)
    box(door, navy, 0, -0.91, 0, 0.16, 1, 0.94)
    box(door, gold, 0.09, -0.31, 0, 0.07, 0.058, 0.93)
    return { door, side }
  })
  speaker.position.set(-1.96, 2.653, 0.56)
  speaker.rotation.y = 0.56
  box(speaker, navy, 0, 0.266, 0, 0.31, 0.24, 0.172)
  box(speaker, steel, 0, 0.283, 0.1, 0.184, 0.143, 0.042)
  box(speaker, 0xf04621, 0, 0, 0, 0.402, 0.448, 0.201)
  box(speaker, 0x1a2034, 0, 0, 0.045, 0.457, 0.373, 0.177)
  for (let i = -3; i <= 3; i++) box(speaker, 0x475470, 0, i * 0.043, 0.14, 0.39, 0.015, 0.011)
  box(speaker, 0xff4825, 0, 0, 0.157, 0.165, 0.117, 0.031, true)
  const brand = canvas(24, 13)
  brand.fillStyle = '#ffffff'
  brand.font = 'bold 12px monospace'
  brand.fillText('JBL', 1, 11)
  panel(speaker, brand, 0.155, 0.083, 0, 0, 0.18, true)
  const { mirror, glance } = rearview(roof)
  const gear = cabinGear(bus, seats)
  const cord = group(bus)
  const string = group(bus)
  box(string, 0xffdc17, 0, -0.5, 0, 0.044, 1, 0.049, true)
  box(string, navy, 0, -0.074, 0, 0.137, 0.148, 0.121)
  const props = toys(cord, speaker, mirror, dev)
  box(cord, 0xffbf13, 0, 0.127, 0, 0.086, 0.292, 0.096, true)
  for (const side of [-1, 1]) box(cord, 0xffd827, side * 0.22, 0.064, 0, 0.067, 0.352, 0.082, true)
  box(cord, 0xffec49, 0, 0.234, 0, 0.495, 0.085, 0.105, true)
  box(cord, 0xffd21f, 0, -0.096, 0, 0.518, 0.094, 0.124, true)
  box(cord, 0xfff5bf, 0, -0.095, 0, 0.42, 0.027, 0.134, true)
  const sparks = group(cord)
  for (let j = 0; j < 7; j++) {
    const x = 0.41 * Math.cos(j * 0.897),
      y = 0.391 * Math.sin(j * 0.897)
    box(sparks, 0xffffdc, x, y, 0, 0.116, 0.033, 0.034, true)
    box(sparks, 0xffffdc, x, y, 0, 0.031, 0.112, 0.034, true)
  }
  const crowd = group(bus)
  crowd.rotation.y = 0.775
  const waves = [-1, 0, 1].map((pos, i) => {
    const skin = [0xfabd84, 0x984d29, 0xd98850][i]
    const fan = group(crowd, pos * 0.526, 0, 0)
    box(fan, [0xff7b21, 0x2f5ed6, 0x009564][i], 0, -0.923, 0, 0.499, 1.58, 0.428)
    box(fan, skin, 0, 0, 0, 0.39, 0.441, 0.422, true)
    box(fan, navy, 0, 0.187, 0, 0.435, 0.123, 0.457)
    for (const side of [-1, 1]) box(fan, navy, side * 0.077, 0.013, 0.224, 0.049, 0.065, 0.022)
    box(fan, 0xffffff, 0, -0.114, 0.224, 0.182, 0.047, 0.013, true)
    const wave = group(fan, 0.236, -0.24, 0.15)
    box(wave, skin, 0, 0.317, 0, 0.09, 0.65, 0.1, true)
    box(wave, 0xffcf3d, 0, 0.662, 0, 0.184, 0.213, 0.141, true)
    return wave
  })
  const eventTargets = [cord, crowd, mirror]
  const chassis = group(bus)
  box(chassis, 0x144699, 0, -0.41, 0, 5.1, 0.73, 13)
  box(chassis, 0x249aff, 2.56, -0.26, 0, 0.04, 0.33, 13)
  box(chassis, 0xff7826, 2.56, -0.52, 0, 0.04, 0.11, 13, true)
  box(chassis, shell, 0, 4.02, 0, 5.1, 0.26, 13)
  box(chassis, 0x1160a8, 2.56, 3.91, 0, 0.05, 0.17, 13)
  const wheels = [-1, 1].map((side) => {
    const wheel = group(chassis, 0, -0.66, side * 4.38)
    box(chassis, 0x164898, 2.47, 1.99, side * 6.43, 0.18, 3.99, 0.17)
    box(chassis, side < 0 ? 0xff4225 : 0xffeeaa, 2.59, -0.24, side * 6.2, 0.07, 0.22, 0.39, true)
    for (let j = 0; j < 8; j++) {
      box(wheel, 0x0c1226, 2.48, 0, 0, 0.49, 0.44, 1.28, false, 0, (j * Math.PI) / 8)
      box(wheel, 0x657497, 2.75, 0, 0, 0.12, 0.28, 0.74, false, 0, (j * Math.PI) / 8)
    }
    box(wheel, 0x263458, 2.84, 0, 0, 0.09, 0.28, 0.28)
    box(wheel, steel, 2.85, 0.243, 0, 0.061, 0.094, 0.09)
    return wheel
  })
  const cab = group(chassis, 0, 0, 5.45)
  // Driver in profile, looking through the windshield.
  box(cab, navy, 0, 0.6, -1, 0.93, 1.2, 0.85)
  box(cab, 0x2055a2, 0, 1.68, -1, 0.79, 1.01, 0.62)
  box(cab, 0xb86a42, 0, 2.51, -0.94, 0.73, 0.73, 0.71)
  box(cab, 0x23162a, 0.37, 2.53, -0.72, 0.035, 0.089, 0.071)
  box(cab, 0x23162a, 0, 2.35, -0.571, 0.51, 0.069, 0.051)
  box(cab, navy, 0, 2.866, -0.96, 0.81, 0.23, 0.79)
  box(cab, 0x2055a2, 0, 2.77, -0.52, 0.81, 0.071, 0.34)
  box(cab, 0x2055a2, 0.405, 1.92, -0.72, 0.25, 0.31, 0.68)
  box(cab, 0xb86a42, 0.405, 1.92, -0.257, 0.22, 0.224, 0.34)
  box(cab, navy, 0, 0.658, 0.194, 2.1, 1.29, 0.638)
  box(cab, 0x2e5176, 0, 1.364, 0.146, 2.1, 0.16, 0.757)
  box(cab, 0x1b3555, 0.739, 1.794, -0.317, 0.344, 0.781, 0.492)
  box(cab, 0x4fe4d5, 0.934, 2.06, -0.317, 0.047, 0.313, 0.381, true)
  box(cab, 0xffb323, 0.938, 1.733, -0.317, 0.052, 0.066, 0.288, true)
  for (const z of [-0.93, 0.945]) {
    box(cab, steel, 1.73, 1.97, z, 0.083, 3.86, 0.078)
    box(cab, gold, 1.73, 1.7, z, 0.115, 1.52, 0.1)
  }
  const fleet = canvas(192, 24)
  fleet.fillStyle = '#1552a6'
  fleet.fillRect(0, 0, 192, 24)
  fleet.fillStyle = '#fffbea'
  fleet.font = 'bold 18px monospace'
  fleet.fillText('MTD  •  2247', 34, 19)
  panel(chassis, fleet, 3.056, 0.387, 2.598, -0.322, -0.031, true).rotation.y = Math.PI / 2
  const marquee = group(roof, 0, 3.442, 1.558)
  box(marquee, 0x13223b, 0, 0, 0, 2.92, 0.438, 0.172)
  const sign = canvas(160, stops.length * 20)
  sign.fillStyle = '#160d1a'
  sign.fillRect(0, 0, sign.canvas.width, sign.canvas.height)
  sign.font = 'bold 17px monospace'
  sign.textAlign = 'center'
  sign.shadowBlur = 4
  stops.forEach((label, i) => {
    sign.fillStyle = '#ffc142'
    sign.shadowColor = '#ff7000'
    sign.fillText(label, 80, i * 20 + 16, 142)
  })
  sign.shadowBlur = 0
  sign.fillStyle = '#180b1c38'
  for (let x = 0; x < 160; x += 3) sign.fillRect(x, 0, 1, sign.canvas.height)
  const led = panel(marquee, sign, 2.77, 0.359, 0, 0, 0.091, true)
  const map = led.material.map!
  map.repeat.set(1, 1 / stops.length)
  function frame(
    t: number,
    s: Ride,
    level: number,
    hit: number,
    cut: boolean,
    close: boolean,
    event: number,
    remaining: number,
    portrait: boolean,
    trip: Trip,
    overcharge: number,
    pulse: number,
  ) {
    chassis.visible = cut
    roof.visible = near.visible = !cut
    rails.visible = marquee.visible = !close
    marquee.position.z = portrait ? 0.909 : 1.558
    if (!cut && !close) glance(t, s, level, event === 2, portrait, pulse)
    mirror.visible = seats.visible = !close
    gear(s, pulse, hit)
    if (cut) for (const wheel of wheels) wheel.rotation.x = trip.distance / 0.67
    for (const { door, side } of doors) door.position.z = 5.22 + side * (0.47 + trip.doors * 0.75)
    cord.visible = string.visible = !close
    if (cord.visible) {
      const tug = Math.max(0, s.pull - 2.43) / 0.57
      const drop = Math.sin(tug * Math.PI) * tug * 0.482
      cord.position.set(portrait ? 1.71 : 1.77, (portrait ? 3.06 : 2.86) - drop, portrait ? 0.82 : 2.19)
      string.position.set(cord.position.x, 3.83, cord.position.z)
      string.scale.y = 3.63 - cord.position.y
      sparks.visible = event === 0
      sparks.rotation.z = t * 0.873
      cord.rotation.z = (0.043 + tug * 0.28) * Math.sin(t * 7)
      cord.scale.setScalar(event === 0 ? 1.26 + Math.sin(t * 8) * 0.085 : portrait ? 1.21 : 1)
    }
    crowd.visible = event === 1
    crowd.position.set(-2.78, 2.391 + 0.046 * Math.sin(t * 8), 2.134 - (12 - remaining) * 0.319)
    if (crowd.visible)
      for (let i = 0; i < waves.length; i++) waves[i].rotation.z = -0.46 + Math.sin(t * 10 + i) * 0.53
    light.visible =
      overcharge > 0.25
        ? Math.sin(t * 38) > -0.34
        : level < 2 || hit < 0.16 || Math.sin(t * 37) > -0.94 + level * 0.117
    pa.visible = !!s.owned[8]
    pa.position.y = -0.035 * (1 + Math.sin(t * 42)) * (pulse + hit)
    speaker.visible = !close && !!s.owned[4]
    speaker.scale.setScalar(
      (portrait ? 1.28 : 1) + (s.bass > 4 ? 0.43 : 0.157) * Math.abs(Math.sin(t * 6.4)) + 0.17 * hit,
    )
    const rattle = level >= 3 ? hit * Math.sin(t * 68) * 0.026 : 0
    near.position.x = rattle
    far.position.x = -rattle
    const bump = Math.max(0, Math.sin(t * 1.34)) ** 14
    if (!close && !cut)
      for (let i = 0; i < straps.length; i++) {
        const strap = straps[i]
        const swing =
          0.107 * Math.sin(t * 3 + i / 4) +
          (0.175 + level * 0.125) * hit * Math.sin(t * 17 - i * 0.433) +
          bump * 0.169 +
          trip.dip * 0.35 +
          overcharge * Math.sin(t * 26 - i * 0.48) * 1.28
        strap.rotation.x = swing
        strap.rotation.z = swing * 0.816
      }
    if (!cut && !close) map.offset.y = 1 - (trip.stop + 1) / stops.length
  }
  return { frame, eventTargets, props }
}
