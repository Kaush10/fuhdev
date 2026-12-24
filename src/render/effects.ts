import * as T from 'three'
import { box, canvas, group, texture } from './blocks'
import type { Ride } from '../game'

export function effects(bus: T.Group) {
  const rings = Array.from({ length: 6 }, (_, n) => {
    const g = group(bus)
    for (let i = 0; i < 44; i++) {
      const a = (i * Math.PI) / 22
      box(g, n % 2 ? 0xffed4e : 0x6ffbff, Math.cos(a), Math.sin(a), 0, 0.09, 0.163, 0.09, true, a)
      if (i % 3 === 0) box(g, 0xfffbde, Math.cos(a) * 1.16, Math.sin(a) * 1.16, 0, 0.074, 0.094, 0.054, true)
    }
    return g
  })
  const bolts = group(bus)
  for (const x of [-1.2, 1.2])
    for (let j = 0; j < 7; j++) {
      const start = 0.9 + Math.random() * 2.6
      const a = Math.random() * 3
      for (let k = 0; k < 8; k++) {
        const off = k % 2 ? 0.147 : 0
        box(
          bolts,
          k % 3 ? 0xffdf22 : 0xfffdbe,
          x + Math.cos(a) * 0.64 + off,
          k * 0.257 + 0.92,
          start,
          0.066,
          0.34,
          0.062,
          true,
          k % 2 ? -0.53 : 0.53,
        )
      }
    }
  const pixels = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 220)
  pixels.frustumCulled = false
  bus.add(pixels)
  const dummy = new T.Object3D()
  const seeds = Array.from({ length: pixels.count }, (_, i) => {
    pixels.setColorAt(i, new T.Color([0xffb01d, 0xffef67, 0x42ecff, 0xffffff][i % 4]))
    return new T.Vector3(Math.random() - 0.5, Math.random(), Math.random())
  })
  function caption(words: string, color: string) {
    const c = canvas(224, 48)
    c.font = 'bold 25px monospace'
    c.textAlign = 'center'
    c.lineWidth = 7
    c.strokeStyle = '#10162f'
    c.strokeText(words, 112, 34)
    c.fillStyle = color
    c.fillText(words, 112, 34)
    const tag = new T.Sprite(new T.SpriteMaterial({ map: texture(c), depthWrite: false }))
    bus.add(tag)
    return tag
  }
  const words = caption('FUH YOU DEV!', '#fff9cf')
  words.material.depthTest = false
  words.renderOrder = 1
  const hype = caption('OHHH!', '#ffe836')
  const chant = caption('AYYY!', '#72fff6')
  let age = 10,
    mega = false
  return {
    yell(charged: boolean) {
      age = 0
      mega = charged
    },
    frame(t: number, dt: number, s: Ride, level: number) {
      age += dt
      const flashmob = !!s.owned[9],
        crash = s.crash > 0
      const burst = crash || (mega && age < 1.1)
      const hit = Math.max(0, 1 - age * 1.42)
      bolts.visible = (flashmob || level >= 4) && Math.sin(t * 26) > -0.25
      bolts.scale.x = 1.01 + Math.sin(t * 31) * 0.108
      rings.forEach((g, i) => {
        const echo = i === 5 && !!s.owned[7]
        const travel = echo ? t % 1 : flashmob ? (t * 1.46 + i * 0.23) % 1 : age * 1.38 - i * 0.15
        g.visible =
          echo || ((level >= 2 || burst || flashmob) && travel >= 0 && travel <= 1 && i < (burst || flashmob ? 5 : 3))
        g.position.set(0, 1.88, echo ? -5.7 + travel * 2 : 2.48 - 6.55 * travel)
        g.rotation.z = t * 4
        g.scale.setScalar((0.52 + travel * 0.84) * (burst ? 1.31 : 1))
      })
      pixels.visible = burst || level > 2
      if (pixels.visible) {
        seeds.forEach(({ x, y, z }, i) => {
          const f = (y + t * 0.63) % 1
          const size = (burst ? 0.1 : 0.064) * (1 - f)
          dummy.scale.set(size, size * 1.52, size)
          if (crash) dummy.position.set(x * f * 7, 1.92 + f * Math.sin(z * 125) * 2.41, -3.8 + z * f * 5)
          else dummy.position.set(x * 3, 0.6 + 2.88 * f, z * 7.11 - 4.05)
          dummy.rotation.z = t * 6 + i
          dummy.updateMatrix()
          pixels.setMatrixAt(i, dummy.matrix)
        })
        pixels.instanceMatrix.needsUpdate = true
      }
      words.visible = age < 0.81 && !crash
      words.position.set(0, (level >= 2 ? 1.21 : 2.07) + age * 0.88, 2.1 - age * (level ? 7 : 2.86))
      words.scale.set(2.23, 0.48, 1).multiplyScalar(mega ? 1.45 : level ? 1 : 0.62)
      hype.visible = !!s.owned[1] && Math.sin(t * 11 + 8) > 0.34
      hype.position.set(-1.04, 2.78, 3)
      hype.scale.set(1.38, 0.33, 1)
      chant.visible = !!s.owned[6] && Math.sin(t * 9) > 0
      chant.position.set(1.49, 2.04, -0.39)
      chant.scale.set(1.81, 0.41, 1)
      return hit
    },
  }
}
