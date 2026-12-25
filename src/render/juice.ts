import * as T from 'three'
import { canvas, texture } from './blocks'

const dummy = new T.Object3D()
const paint = new T.Color()
export function place(mesh: T.InstancedMesh, i: number, x: number, y: number, z: number, w: number, h = w, roll = 0, yaw = 0, d = w) {
  dummy.position.set(x, y, z)
  dummy.rotation.set(0, yaw, roll)
  dummy.scale.set(w, h, d)
  dummy.updateMatrix()
  mesh.setMatrixAt(i, dummy.matrix)
}
export function batch(scene: T.Scene, geometry: T.BufferGeometry, count: number, order: number, material: T.Material = new T.MeshBasicMaterial()) {
  const mesh = new T.InstancedMesh(geometry, material, count)
  for (let i = 0; i < count; i++) mesh.setColorAt(i, paint.setHex(0xffffff))
  mesh.frustumCulled = false
  mesh.renderOrder = order
  mesh.count = 0
  scene.add(mesh)
  return mesh
}
export function sent(mesh: T.InstancedMesh) {
  if (!mesh.count) return
  mesh.instanceMatrix.needsUpdate = true
  mesh.instanceColor!.needsUpdate = true
}

const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
export const grain = (x: number, y: number) => (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16
// Soft edges, one bit deep.
export function dithered(w: number, h: number, alpha: (x: number, y: number) => number) {
  const c = canvas(w, h)
  c.fillStyle = '#ffffff'
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (alpha(x, y) > grain(x, y)) c.fillRect(x, y, 1, 1)
  return c
}

// Eight uneven points around a solid core.
function starburst() {
  const c = canvas(48, 48)
  for (const [color, size] of [['#ffffff66', 23], ['#ffffff', 17]] as const) {
    c.fillStyle = color
    for (let y = 0; y < 48; y++)
      for (let x = 0; x < 48; x++) {
        const dx = x - 23.5, dy = y - 23.5
        const a = Math.atan2(dy, dx), spike = Math.abs(((a / Math.PI) * 4 + 8) % 1 - 0.5) * 2
        const long = Math.round((a / Math.PI) * 4 + 8) % 2 ? 1 : 0.7
        if (Math.hypot(dx, dy) < size * (0.24 + 0.76 * long * spike ** 3)) c.fillRect(x, y, 1, 1)
      }
  }
  return c
}

const sparkCount = 120,
  puffCount = 72,
  trailCount = 60

// Everything a hit throws off. One fixed pool per kind, so a long string never allocates.
export function juice(scene: T.Scene) {
  const cube = new T.BoxGeometry()
  const sparks = batch(scene, cube, sparkCount, 5)
  const puffs = batch(scene, cube, puffCount, 4, new T.MeshLambertMaterial({ emissive: 0x3a4068 }))
  const trail = batch(scene, cube, trailCount, 5)
  // x, y, vx, vy, life, size / x, y, z, vx, vy, life, span, size / x, y, life, size, z
  const spark = new Float32Array(sparkCount * 6)
  const puff = new Float32Array(puffCount * 8)
  const smear = new Float32Array(trailCount * 5)
  const star = texture(starburst())
  const stars = Array.from({ length: 3 }, () => {
    const sprite = new T.Sprite(new T.SpriteMaterial({ map: star, transparent: true, depthTest: false, depthWrite: false }))
    sprite.renderOrder = 6
    sprite.visible = false
    scene.add(sprite)
    return { sprite, life: 0, span: 1, size: 1 }
  })
  let nextSpark = 0,
    nextPuff = 0,
    nextSmear = 0,
    nextStar = 0
  return {
    textures: [star],
    clear() {
      nextSpark = nextPuff = nextSmear = nextStar = 0
      sparks.count = puffs.count = trail.count = 0
      spark.fill(0)
      puff.fill(0)
      smear.fill(0)
      for (const s of stars) s.life = 0
    },
    // `dir` fans the sparks along the blow. Zero throws them everywhere.
    burst(x: number, y: number, count: number, color: number, power: number, dir = 0) {
      for (let k = 0; k < count; k++) {
        const i = nextSpark++ % sparkCount
        const spread = ((k * 0.618) % 1) * 2 - 1
        const a = dir ? (dir > 0 ? 0 : Math.PI) + dir * 0.35 + spread * 0.95 : k * 2.4 + x
        const speed = power * (0.45 + ((k * 37) % 10) / 13)
        const at = i * 6
        spark[at] = x
        spark[at + 1] = y
        spark[at + 2] = Math.cos(a) * speed
        spark[at + 3] = Math.sin(a) * speed + 1.4
        spark[at + 4] = 0.3 + (k % 5) * 0.06
        spark[at + 5] = 0.035 + (k % 3) * 0.02
        sparks.setColorAt(i, paint.setHex(k % 3 ? color : 0xffffff))
      }
    },
    dust(x: number, y: number, count: number, power: number, color = 0x9aa6d6, dir = 0) {
      for (let k = 0; k < count; k++) {
        const i = nextPuff++ % puffCount
        const side = dir || (k % 2 ? 1 : -1)
        const span = 0.3 + (k % 4) * 0.08
        const at = i * 8
        puff[at] = x + side * 0.12
        puff[at + 1] = y + 0.06
        puff[at + 2] = 0.02 + ((k * 7) % 5) * 0.14
        puff[at + 3] = side * power * (0.35 + ((k * 31) % 9) / 11)
        puff[at + 4] = 0.5 + (k % 3) * 0.42
        puff[at + 5] = puff[at + 6] = span
        puff[at + 7] = 0.07 + (k % 4) * 0.035
        puffs.setColorAt(i, paint.setHex(k % 3 ? color : 0xd6dcf6))
      }
    },
    star(x: number, y: number, size: number, color: number, span = 0.15) {
      const s = stars[nextStar++ % stars.length]
      s.life = s.span = span
      s.size = size
      s.sprite.position.set(x, y, 1)
      s.sprite.material.rotation = nextStar * 1.9
      s.sprite.material.color.setHex(color)
    },
    // Fills the gap between two frames of a fast fist.
    smear(from: T.Vector3, to: T.Vector3, size: number, color: number) {
      const steps = Math.min(8, Math.ceil(from.distanceTo(to) / 0.12))
      for (let k = 1; k <= steps; k++) {
        const i = nextSmear++ % trailCount
        const at = i * 5, progress = k / steps
        smear[at] = T.MathUtils.lerp(from.x, to.x, progress)
        smear[at + 1] = T.MathUtils.lerp(from.y, to.y, progress)
        smear[at + 2] = 0.13 + progress * 0.05
        smear[at + 3] = size
        smear[at + 4] = T.MathUtils.lerp(from.z, to.z, progress)
        trail.setColorAt(i, paint.setHex(k % 2 ? color : 0xffffff))
      }
    },
    frame(dt: number) {
      sparks.count = puffs.count = trail.count = 0
      for (let i = 0; i < sparkCount; i++) {
        const k = i * 6
        if (spark[k + 4] <= 0) continue
        spark[k + 4] -= dt
        spark[k] += spark[k + 2] * dt
        spark[k + 1] = Math.max(0.03, spark[k + 1] + spark[k + 3] * dt)
        spark[k + 3] -= 12 * dt
        sparks.count = i + 1
        const speed = Math.hypot(spark[k + 2], spark[k + 3])
        const thick = Math.max(0, spark[k + 5] * Math.min(1, spark[k + 4] * 7))
        place(sparks, i, spark[k], spark[k + 1], 0.75 + (i % 5) * 0.08, thick * (1.4 + speed * 0.42), thick, Math.atan2(spark[k + 3], spark[k + 2]), 0, thick)
      }
      for (let i = 0; i < puffCount; i++) {
        const k = i * 8
        if (puff[k + 5] <= 0) continue
        puff[k + 5] -= dt
        const age = 1 - Math.max(0, puff[k + 5]) / puff[k + 6]
        puff[k] += puff[k + 3] * dt * (1 - age)
        puff[k + 1] += puff[k + 4] * dt
        puffs.count = i + 1
        place(puffs, i, puff[k], puff[k + 1], puff[k + 2], puff[k + 5] > 0 ? puff[k + 7] * Math.sin((age * 0.86 + 0.14) * Math.PI) * 1.5 : 0, undefined, i + age * 2, i * 1.3)
      }
      for (let i = 0; i < trailCount; i++) {
        const k = i * 5
        if (smear[k + 2] <= 0) continue
        smear[k + 2] -= dt
        trail.count = i + 1
        place(trail, i, smear[k], smear[k + 1], smear[k + 4], Math.max(0, smear[k + 3] * smear[k + 2] * 6))
      }
      sent(sparks)
      sent(puffs)
      sent(trail)
      for (const s of stars) {
        s.sprite.visible = s.life > 0
        if (!s.sprite.visible) continue
        s.life -= dt
        const age = 1 - Math.max(0, s.life) / s.span
        s.sprite.scale.setScalar(s.size * (age < 0.3 ? 0.6 + age * 2 : 1.2 * (1 - (age - 0.3) / 0.75)))
      }
    },
  }
}
