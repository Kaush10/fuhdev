import * as T from 'three'
import { bake, group } from './blocks'
import { interior } from './bus'
import { characters } from './characters'
import { effects } from './effects'
import { street } from './street'
import { tier, volume, type Ride } from '../game'

export const cameras = ['Aisle POV', 'Dev Cam', 'Side Cutaway', 'Hype Orbit']

const fragmentShader = `
uniform sampler2D frame;
uniform vec2 size;
uniform vec3 impact;
varying vec2 st;
const mat4 bayer = mat4(0.,8.,2.,10., 12.,4.,14.,6., 3.,11.,1.,9., 15.,7.,13.,5.);
void main() {
  vec2 uv = (st - .5) / (1. + impact.z) + .5 + impact.xy;
  ivec2 cell = ivec2(mod(floor(uv * size),4.));
  float threshold = bayer[cell.x][cell.y] / 16. - .47;
  vec3 c = linearToOutputTexel(texture2D(frame,uv)).rgb;
  c = (c - .45) * 1.08 + vec3(.47,.457,.461);
  c = floor(c * 27. + .5 + threshold * .74) / 27.;
  float edge = smoothstep(.14,.51,dot(st-.5, st-.5));
  gl_FragColor = vec4(c * (1. - .28 * edge),1.);
}`

export function createScene(canvas: HTMLCanvasElement, s: Ride) {
  const context = canvas.getContext('webgl2', { alpha: false, antialias: false })
  if (!context) return
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: false, antialias: false })
  const scene = new T.Scene()
  const bus = group(scene)
  const road = street(scene)
  const inside = interior(bus)
  const animate = characters(bus)
  const fx = effects(bus)
  bake()
  const camera = new T.PerspectiveCamera(54, 1, 0.04, 80)
  const target = new T.WebGLRenderTarget(480, 270, { minFilter: T.NearestFilter, magFilter: T.NearestFilter })
  const post = new T.Scene()
  const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const size = new T.Vector2(),
    impact = new T.Vector3()
  post.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: { frame: { value: target.texture }, size: { value: size }, impact: { value: impact } },
        vertexShader: 'varying vec2 st; void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader,
      }),
    ),
  )
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    camera.aspect = w / h
    const scale = s.resolution / Math.max(w, h)
    size.set(Math.round(w * scale), Math.round(h * scale))
    target.setSize(size.x, size.y)
    renderer.setSize(size.x, size.y, false)
  }
  new ResizeObserver(resize).observe(canvas)
  resize()
  let t = 0
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  return {
    resize,
    yell: fx.yell,
    frame(dt: number, cam: number, title: boolean, inhale: number) {
      const slow = s.crash > 1.18 ? 0.3 : 1
      t += dt * slow
      const level = tier(volume(s))
      const hit = fx.frame(t, dt * slow, s, level)
      const close = title || cam === 1,
        cut = !title && cam === 2
      const force = reduced ? 0 : (hit * level) / 5
      const rumble = Math.sin(t * 36) * force
      const bounce =
        Math.sin(t * 2.58) * 0.027 + Math.sin(t * 9) * 0.007 + 0.067 * Math.pow(Math.max(0, Math.sin(t * 1.34)), 14)
      bus.position.y = bounce + (level >= 4 ? rumble * 0.086 : 0)
      bus.rotation.z = Math.sin(t * 1.53) * 0.01 + rumble * 0.009
      road(t, s.route, level, hit, cut)
      inside(t, s, level, hit, cut, close)
      animate(t, s, level, hit, inhale)
      const aspect = camera.aspect
      const portrait = aspect < 1
      if (close) {
        camera.position.set(0.12 * Math.sin(t * 0.65), 3.26, 0.65)
        camera.lookAt(0, title ? 2.07 : 2.426, -4.3)
        const span = title ? (portrait ? 5.45 : 9.75) : 6.29
        camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.max(title ? 0.43 : 0.519, span / (aspect * 10.1))))
      } else if (cut) {
        camera.position.set(14.3, 2.87, 0)
        camera.lookAt(0, 1.47, 0)
        camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.max(0.274, 0.58 / aspect)))
      } else if (cam === 3) {
        camera.position.set(
          1.53 * Math.sin(t * 0.52),
          2.44 + 0.43 * Math.cos(t * 0.72),
          -0.69 + 1.4 * Math.cos(t * 0.52),
        )
        camera.lookAt(0, 2.07, -4.22)
        camera.fov = portrait ? 85 : 64
      } else {
        camera.position.set(0.049 * Math.sin(t * 1.58), 2.66, portrait ? 6.15 : 5.79)
        camera.lookAt(0, 1.89, -3.55)
        camera.fov = portrait ? 89 : Math.max(52, 78 / aspect)
      }
      camera.updateProjectionMatrix()
      if (title) {
        camera.projectionMatrix.elements[8] = portrait ? 0 : -0.434
        camera.projectionMatrix.elements[9] = portrait ? 0.145 : 0.035
      }
      const shake = level >= 4 ? force * 0.022 : force * 0.006
      impact.set(Math.sin(t * 84) * shake, Math.cos(t * 71) * shake, force * 0.108 + (s.crash ? 0.054 : 0))
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      renderer.render(post, screen)
    },
  }
}
