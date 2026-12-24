import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}

const cube = new T.BoxGeometry()
const matte = new T.MeshLambertMaterial({ vertexColors: true })
const bright = new T.MeshBasicMaterial({ vertexColors: true })
const parts = new Map<T.Object3D, [T.BufferGeometry[], T.BufferGeometry[]]>()
export function box(
  parent: T.Object3D,
  color: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  glow = false,
  roll = 0,
  pitch = 0,
) {
  const geo = cube.clone().scale(w, h, d).rotateX(pitch).rotateZ(roll).translate(x, y, z)
  const c = new T.Color(color)
  const colors = []
  for (let i = 0; i < 24; i++) {
    const tint = glow ? 1 : i % 4 < 2 ? 1 : 0.82
    colors.push(c.r * tint, c.g * tint, c.b * tint)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  if (!parts.has(parent)) parts.set(parent, [[], []])
  parts.get(parent)![Number(glow)].push(geo)
}
export function bake() {
  for (const [parent, layers] of parts) {
    layers.forEach((pieces, i) => {
      if (pieces.length) parent.add(new T.Mesh(mergeGeometries(pieces), i ? bright : matte))
    })
  }
  parts.clear()
}

export function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')!
}
export function texture(ctx: CanvasRenderingContext2D) {
  const map = new T.CanvasTexture(ctx.canvas)
  map.colorSpace = T.SRGBColorSpace
  map.minFilter = map.magFilter = T.NearestFilter
  map.generateMipmaps = false
  return map
}
export function panel(
  parent: T.Object3D,
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  glow = false,
) {
  const map = texture(ctx)
  const Mat = glow ? T.MeshBasicMaterial : T.MeshLambertMaterial
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new Mat({ map, alphaTest: 0.5 }))
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}
export const tint = (color: number, strength: number) => new T.Color(color).multiplyScalar(strength).getHex()
