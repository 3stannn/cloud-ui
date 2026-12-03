// Dithered cloud bank for the hero backdrop: a WebGL fragment shader draws cumulus puffs lit from
// the upper left, then an 8x8 Bayer matrix snaps every 4px cell to one of three theme colors (sky, cloud, shade).
// Monochrome: colors are --cui-canvas mixed toward --cui-fg, so it follows the active theme. The clouds drift slowly
// (faster while `boost` is on).
// With reduced motion everything holds still. Without WebGL the hero keeps its flat sky color.
import { useEffect, useRef } from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'

/** Size of one dither dot, in CSS pixels. */
const CELL = 4
/** Frames per second while drifting; dithered pixels don't need more. */
const FPS = 24

const VERT = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`

const FRAG = `
precision highp float;
uniform vec2 u_res;     // canvas size in device pixels
uniform float u_cell;   // dither cell in device pixels
uniform float u_scale;  // cloud bank size; 1 = sized to the canvas height
uniform float u_drift;  // seconds scaled by drift speed, for moving the clouds
uniform vec3 u_sky;
uniform vec3 u_cloud;
uniform vec3 u_shade;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
// Billow noise: rounded bumps with sharp creases, which is what cumulus edges look like.
float billow(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * abs(noise(p) * 2.0 - 1.0);
    p = p * 2.03 + vec2(17.1, 9.2);
    a *= 0.5;
  }
  return v;
}
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float smax(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0);
  return b + (a - b) * h + k * h * (1.0 - h);
}
// Ordered-dither thresholds in [0, 1).
float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }

const float TILE = 0.8;          // width of one repeating group of puffs, in canvas heights
const vec2 LIGHT = vec2(-0.6, 0.8); // from the upper left

// The cloud bank is a row of circular puffs merged with a smooth max, with a second row stacked
// on top for towers. x: density (> 0 inside), y: how much the nearest puff faces away from the
// light, z: crevice between two puffs. p is in canvas heights, y = 0 at the bottom edge.
vec3 clouds(vec2 p) {
  float x = p.x + u_drift * 0.012;
  // Wobble the sample point so every puff edge gets small cauliflower bumps.
  vec2 b = vec2(x + (billow(vec2(x, p.y) * 7.0) - 0.35) * 0.07,
                p.y + (billow(vec2(x, p.y) * 7.0 + vec2(3.0, 7.0)) - 0.35) * 0.07);
  float d = 0.17 - b.y;   // flat base, solid up to here
  float best = d;
  float second = -9.0;
  float face = 0.0;
  float k0 = floor(b.x / TILE);
  for (int o = -1; o <= 1; o++) {
    float k = k0 + float(o);
    for (int j = 0; j < 6; j++) {
      float n = k * 7.0 + float(j);
      float r = 0.07 + 0.15 * pow(h1(n + 0.3), 1.3);
      vec2 c = vec2((k + h1(n)) * TILE, 0.06 + r * 0.5);
      if (j >= 3) {
        c.y = 0.16 + r * 0.35 + 0.08 * h1(n + 0.9);
        r *= 0.75;
      }
      vec2 dv = vec2(b.x - c.x, (b.y - c.y) * 1.1);
      float dist = length(dv) + 1e-5;
      float dd = r - dist;
      if (dd > best) {
        second = best;
        best = dd;
        face = 0.5 - 0.5 * dot(dv, LIGHT) / dist;
      } else {
        second = max(second, dd);
      }
      d = smax(d, dd, 0.04);
    }
  }
  return vec3(d, face, 1.0 - smoothstep(0.0, 0.035, best - second));
}

void main() {
  vec2 cell = floor(gl_FragCoord.xy / u_cell);
  vec2 p = (cell + 0.5) * u_cell / (u_res.y * u_scale);

  vec3 cl = clouds(p);
  float cover = smoothstep(-0.006, 0.006, cl.x);
  float shade = smoothstep(0.45, 0.95, cl.y) * 0.9;   // sides facing away from the light
  shade = max(shade, cl.z * 0.7);                      // crevices between puffs
  shade = max(shade, 1.0 - smoothstep(0.0, 0.025, cl.x)); // dotted rim
  shade *= smoothstep(0.0, 0.12, p.y);                 // the bottom melts into the page

  float t = bayer8(cell);
  vec3 col = u_sky;
  if (cover > t) {
    col = shade > fract(t + 0.5) ? u_shade : u_cloud;
  }
  gl_FragColor = vec4(col, 1.0);
}
`

type RGB = [number, number, number]

/** Resolves any CSS color string to 0-1 RGB by painting it on a 1x1 canvas. */
function toRGB(color: string): RGB {
  const c = document.createElement('canvas')
  c.width = c.height = 1
  const ctx = c.getContext('2d', { willReadFrequently: true })
  if (!ctx) return [1, 1, 1]
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  return [r / 255, g / 255, b / 255]
}

/** How far each color is mixed from --cui-canvas (0) toward --cui-fg (1). */
export interface CloudTones {
  sky: number
  cloud: number
  shade: number
}

/** White clouds with gray shading on a faintly gray sky; the bank melts into the page. */
export const PAGE_TONES: CloudTones = { sky: 0.06, cloud: 0, shade: 0.24 }
/** For a dark ground: the sky stays the ground, the clouds are lit a little lighter. */
export const NIGHT_TONES: CloudTones = { sky: 0, cloud: 0.2, shade: 0.08 }

function readColors(el: HTMLElement, tones: CloudTones) {
  const s = getComputedStyle(el)
  const canvas = toRGB(s.getPropertyValue('--cui-canvas').trim() || '#ffffff')
  const ink = toRGB(s.getPropertyValue('--cui-fg').trim() || '#0b0b0f')
  const mix = (amount: number): RGB => canvas.map((c, i) => c + (ink[i] - c) * amount) as RGB
  return { sky: mix(tones.sky), cloud: mix(tones.cloud), shade: mix(tones.shade) }
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type)
  if (!sh) return null
  gl.shaderSource(sh, src)
  gl.compileShader(sh)
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.warn(gl.getShaderInfoLog(sh))
    gl.deleteShader(sh)
    return null
  }
  return sh
}

export interface DitherCloudsProps {
  className?: string
  /** Size of the cloud bank relative to the canvas height. Below 1 the clouds sit lower and smaller. */
  scale?: number
  tones?: CloudTones
  /** Drift speed relative to the hero's. */
  speed?: number
  /** Eases the drift up to triple speed while true, e.g. while the card it sits in is hovered. */
  boost?: boolean
}

export default function DitherClouds({ className, scale = 1, tones = PAGE_TONES, speed = 1, boost = false }: DitherCloudsProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  const { sky, cloud, shade } = tones
  // Read every frame, so changing them doesn't rebuild the GL program.
  const drive = useRef({ speed, boost })
  drive.current = { speed, boost }

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false })
    if (!gl) return

    const vs = compile(gl, gl.VERTEX_SHADER, VERT)
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG)
    if (!vs || !fs) return
    const prog = gl.createProgram()!
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
    gl.useProgram(prog)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'a_pos')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

    const u = {
      res: gl.getUniformLocation(prog, 'u_res'),
      cell: gl.getUniformLocation(prog, 'u_cell'),
      scale: gl.getUniformLocation(prog, 'u_scale'),
      drift: gl.getUniformLocation(prog, 'u_drift'),
      sky: gl.getUniformLocation(prog, 'u_sky'),
      cloud: gl.getUniformLocation(prog, 'u_cloud'),
      shade: gl.getUniformLocation(prog, 'u_shade'),
    }

    const setColors = () => {
      const c = readColors(canvas, { sky, cloud, shade })
      gl.uniform3fv(u.sky, c.sky)
      gl.uniform3fv(u.cloud, c.cloud)
      gl.uniform3fv(u.shade, c.shade)
    }

    let drift = 0
    let gear = 1 // eased boost multiplier
    const draw = () => {
      gl.uniform1f(u.drift, drift)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr))
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      gl.viewport(0, 0, w, h)
      gl.uniform2f(u.res, w, h)
      gl.uniform1f(u.cell, Math.max(1, Math.round(CELL * dpr)))
      draw()
    }

    gl.uniform1f(u.scale, scale)
    setColors()
    resize()
    canvas.dataset.ready = ''

    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    // Theme switches change data-cui-theme on <html>, or on the ThemeScope around the canvas;
    // getComputedStyle already sees the new tokens.
    const mo = new MutationObserver(() => {
      setColors()
      draw()
    })
    const watch = { attributes: true, attributeFilter: ['data-cui-theme', 'data-cui-mode', 'data-ground'] }
    mo.observe(document.documentElement, watch)
    const scope = canvas.parentElement?.closest('[data-cui-theme]')
    if (scope && scope !== document.documentElement) mo.observe(scope, watch)

    // Drift only while the canvas is on screen.
    let visible = true
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(canvas)

    let raf = 0
    let last = performance.now()
    let acc = 0
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min(now - last, 100)
      last = now
      if (!visible || document.hidden) return
      acc += dt
      gear += ((drive.current.boost ? 3 : 1) - gear) * Math.min(1, dt / 400)
      drift += (dt / 1000) * drive.current.speed * gear
      if (acc < 1000 / FPS) return
      acc = 0
      draw()
    }
    if (!reduced) raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      mo.disconnect()
      io.disconnect()
      // Free the GL objects but keep the context: a re-run of this effect (StrictMode, a motion
      // preference change) gets the same context back from getContext and must find it alive.
      gl.deleteBuffer(buf)
      gl.deleteProgram(prog)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      delete canvas.dataset.ready
    }
  }, [reduced, scale, sky, cloud, shade])

  return <canvas ref={ref} aria-hidden="true" className={className} />
}
