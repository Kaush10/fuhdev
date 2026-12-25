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
export const pixelScale = { value: 1 }
// Quantize in the surface shader so pixel shading needs no second render target.
for (const material of [matte, bright]) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.pixelScale = pixelScale
    shader.fragmentShader =
      'uniform float pixelScale;\n' +
      shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
      vec2 p = floor(gl_FragCoord.xy);
      vec2 hi = mod(p, 2.), lo = mod(floor(p * .5), 2.);
      float bayer = dot(abs(vec2(hi.x,lo.x) - vec2(hi.y,lo.y)), vec2(8.,2.))
                  + dot(vec2(hi.y,lo.y), vec2(4.,1.));
      float grain = ((bayer + .5) / 16. - .5) * pixelScale;
      vec3 rgb = (gl_FragColor.rgb - .45) * 1.075 + vec3(.465,.455,.46);
      gl_FragColor.rgb = floor(rgb * 30. + .5 + grain*.68)/30.;
    `,
      )
  }
}
const parts = new Map<T.Object3D, [T.BufferGeometry[], T.BufferGeometry[]]>()
function paintCube(geo: T.BufferGeometry, c: T.Color, glow = false) {
  const colors = []
  for (let i = 0; i < 24; i++) {
    const tint = glow || i % 4 < 2 ? 1 : 0.82
    colors.push(c.r * tint, c.g * tint, c.b * tint)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
}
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
  paintCube(geo, new T.Color(color), glow)
  if (!parts.has(parent)) parts.set(parent, [[], []])
  parts.get(parent)![Number(glow)].push(geo)
}
// Fold fixed details into the nearest moving part before merging geometry.
export function weld(child: T.Group) {
  const parent = child.parent!
  child.updateMatrix()
  const layers = parts.get(child)!
  if (!parts.has(parent)) parts.set(parent, [[], []])
  layers.forEach((pieces, i) => {
    for (const piece of pieces) parts.get(parent)![i].push(piece.applyMatrix4(child.matrix))
  })
  parts.delete(child)
  child.removeFromParent()
}

export function movingBlocks() {
  const blocks: { parent: T.Group; color: T.Color; local: T.Matrix4 }[] = []
  function add(
    parent: T.Group,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    blocks.push({
      parent,
      color: new T.Color(color),
      local: new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z),
    })
  }
  function mount(scene: T.Scene) {
    const geometry = cube.clone()
    paintCube(geometry, new T.Color(0xffffff))
    const mesh = new T.InstancedMesh(geometry, matte, blocks.length)
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    blocks.forEach(({ color }, i) => mesh.setColorAt(i, color))
    scene.add(mesh)
    const matrix = new T.Matrix4()
    // The scene updates world transforms just before this callback.
    scene.onBeforeRender = () => {
      for (let i = 0; i < mesh.count; i++) {
        const { parent, local } = blocks[i]
        mesh.setMatrixAt(i, matrix.multiplyMatrices(parent.matrixWorld, local))
      }
      mesh.instanceMatrix.needsUpdate = true
    }
    return mesh
  }
  return { add, mount, blocks }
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
