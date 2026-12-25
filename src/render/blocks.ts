import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}

const cube = new T.BoxGeometry()
// Long panels get cross-sections so a shockwave can roll through them.
const plank = new T.BoxGeometry(1, 1, 1, 1, 1, 24)
const matte = new T.MeshLambertMaterial({ vertexColors: true })
const bright = new T.MeshBasicMaterial({ vertexColors: true })
const printed = new T.MeshLambertMaterial({ alphaTest: 0.5 })
const backlit = new T.MeshBasicMaterial({ alphaTest: 0.5 })
export const cabin = {
  pixelScale: { value: 1 },
  // Position along the aisle, bulge and brightness of the passing yell.
  wave: { value: new T.Vector3(9, 0, 0) },
  waveTint: { value: new T.Color(0x6ffbff) },
  shade: { value: new T.Color() },
  sunlit: { value: new T.Color() },
}

// One pass does the whole pixel grade: light falls into bands, shadows and highlights shift hue,
// and a 4×4 Bayer matrix breaks up the edges. The same shader bends the bus around a yell.
function grade(material: T.Material) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, cabin)
    shader.vertexShader = ('uniform vec3 wave;\nvarying float vGlow;\n' + shader.vertexShader).replace(
      '#include <project_vertex>',
      `
      vec4 spot = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        spot = instanceMatrix * spot;
      #endif
      spot = modelMatrix * spot;
      float gap = spot.z - wave.x;
      float swell = exp(-2.6 * gap * gap) * step(abs(spot.x), 3.2) * step(abs(spot.z), 6.8);
      // Light runs along the shell so faces in the aisle stay readable.
      vGlow = swell * wave.z * max(step(spot.y, .25), max(smoothstep(1.35, 1.6, abs(spot.x)), smoothstep(2.4, 2.7, spot.y)));
      spot.xy += (spot.xy - vec2(0., 1.7)) * swell * wave.y;
      vec4 mvPosition = viewMatrix * spot;
      gl_Position = projectionMatrix * mvPosition;
    `,
    )
    shader.fragmentShader = (
      `
      uniform float pixelScale;
      uniform vec3 waveTint, shade, sunlit;
      varying float vGlow;
      float bayer() {
        vec2 p = floor(gl_FragCoord.xy);
        vec2 hi = mod(p, 2.), lo = mod(floor(p * .5), 2.);
        return (dot(abs(vec2(hi.x, lo.x) - vec2(hi.y, lo.y)), vec2(8., 2.))
          + dot(vec2(hi.y, lo.y), vec2(4., 1.)) + .5) / 16.;
      }
    ` + shader.fragmentShader
    )
      .replace(
        '#include <opaque_fragment>',
        `
      float grid = bayer();
      #ifdef LAMBERT
        vec3 lamp = outgoingLight / max(diffuseColor.rgb, vec3(.002));
        float level = max(dot(lamp, vec3(.3, .5, .2)), .01);
        float band = (floor(level * 7. + .5 + (grid - .5) * .55 * pixelScale)) / 7.;
        outgoingLight *= band / level * mix(shade, sunlit, smoothstep(.34, 1.05, band));
      #endif
      outgoingLight = mix(outgoingLight, waveTint, step(grid, vGlow) * .5);
      #include <opaque_fragment>
    `,
      )
      .replace(
        '#include <dithering_fragment>',
        `
      vec3 rgb = (gl_FragColor.rgb - .45) * 1.1 + vec3(.46, .45, .455);
      gl_FragColor.rgb = floor(rgb * 26. + .5 + (grid - .5) * .5 * pixelScale) / 26.;
    `,
      )
  }
  return material
}
const materials = [matte, bright, printed, backlit]
materials.forEach(grade)

type Layers = [T.BufferGeometry[], T.BufferGeometry[], T.BufferGeometry[], T.BufferGeometry[]]
const parts = new Map<T.Object3D, Layers>()
function layer(parent: T.Object3D, index: number) {
  if (!parts.has(parent)) parts.set(parent, [[], [], [], []])
  return parts.get(parent)![index]
}
function paintCube(geo: T.BufferGeometry, c: T.Color, glow = false) {
  const { position, normal } = geo.attributes
  const colors = []
  for (let i = 0; i < position.count; i++) {
    const up = normal.getY(i)
    const shade = glow ? 1 : up > 0.5 ? 1.07 : up < -0.5 ? 0.7 : position.getY(i) > 0 ? 1 : 0.78
    colors.push(c.r * shade, c.g * shade, c.b * shade)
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
  const geo = (d > 8 && d < 14 ? plank : cube).clone()
  paintCube(geo, new T.Color(color), glow)
  layer(parent, Number(glow)).push(geo.scale(w, h, d).rotateX(pitch).rotateZ(roll).translate(x, y, z))
}
// Place one printed sheet, facing +z before it turns.
export function decal(
  parent: T.Object3D,
  [u, v, uw, vh]: readonly number[],
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  yaw = 0,
  pitch = 0,
  glow = false,
) {
  const geo = new T.PlaneGeometry(w, h)
  const uv = geo.attributes.uv
  for (let i = 0; i < 4; i++) uv.setXY(i, u + uv.getX(i) * uw, v + uv.getY(i) * vh)
  layer(parent, glow ? 3 : 2).push(geo.rotateX(pitch).rotateY(yaw).translate(x, y, z))
}
// Fold fixed details into the nearest moving part before merging geometry.
export function weld(child: T.Group) {
  const parent = child.parent!
  child.updateMatrix()
  parts
    .get(child)!
    .forEach((pieces, i) => layer(parent, i).push(...pieces.map((piece) => piece.applyMatrix4(child.matrix))))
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

export function bake(sheet: CanvasRenderingContext2D) {
  printed.map = backlit.map = texture(sheet)
  for (const [parent, layers] of parts) {
    layers.forEach((pieces, i) => {
      if (pieces.length) parent.add(new T.Mesh(mergeGeometries(pieces), materials[i]))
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
  grade(mesh.material)
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}
export const tint = (color: number, strength: number) => new T.Color(color).multiplyScalar(strength).getHex()
