/**
 * Oil drops: a tiny WebGL renderer (no library) for the home "What we do" stage.
 *
 * Each drop is a metaball (field (r² / d²)²); where drops come close their fields add up, so they bridge, merge and
 * split like liquid without any extra geometry. The surface is shaded as a glossy dome: near-black crude body, a
 * thin-film sheen (the colours of oil on water) restricted to the four Al-Ahed logo colours, a sharp specular
 * highlight and a faint halo on the "water" around it. One full-screen triangle, one fragment shader.
 *
 * Coordinates are CSS pixels inside the canvas box (y down). Without WebGL a 2D canvas draws plain glossy circles.
 */

export type Drop = { x: number; y: number; r: number };

export const MAX_DROPS = 8;

/** Exact logo colours (MARK_TONES.brand), outer band → inner band. */
const LOGO = ["#3768B4", "#274094", "#0A6C31", "#669F40"];

const VERT = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_res;
uniform float u_dpr;
uniform float u_time;
uniform vec3 u_b[${MAX_DROPS}];
uniform vec3 u_c0;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
// Cyclic blend through the four logo colours.
vec3 pal(float x) {
  x = fract(x) * 4.0;
  vec3 c = mix(u_c0, u_c1, smoothstep(0.0, 1.0, x));
  c = mix(c, u_c2, smoothstep(1.0, 2.0, x));
  c = mix(c, u_c3, smoothstep(2.0, 3.0, x));
  return mix(c, u_c0, smoothstep(3.0, 4.0, x));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) / u_dpr;
  float t = u_time;
  // A slight liquid warp so even a single drop never looks like a perfect circle.
  vec2 q = p + vec2(sin(p.y * 0.031 + t * 0.8), cos(p.x * 0.027 - t * 0.6)) * 1.8;

  // Field: the sum of (r²/d²)². It falls off faster than plain r²/d², so drops bridge only when they come close and
  // part cleanly once apart (a neck stretches, then snaps). A lone drop still has its surface exactly at d = r.
  float f = 0.0;
  float rw = 0.0;
  vec2 g = vec2(0.0);
  for (int i = 0; i < ${MAX_DROPS}; i++) {
    vec3 b = u_b[i];
    if (b.z > 0.5) {
      vec2 d = q - b.xy;
      float dd = dot(d, d) + 1.0;
      // Capped so the centre of a big drop cannot overflow on GPUs without high precision; inside the cap the field
      // is flat, so its gradient is zero there too (otherwise a tiny cone, and a glint, appears at every centre).
      float raw = b.z * b.z / dd;
      float s = min(raw, 64.0);
      float k = s * s;
      f += k;
      rw += k * b.z;
      g -= 4.0 * k * d / dd * step(raw, 64.0);
    }
  }
  float gl = max(length(g), 1e-4);
  // Signed distance to the surface in CSS px (positive inside): crisp, resolution-independent edges.
  float sd = (f - 1.0) / gl;
  float a = clamp(sd * u_dpr + 0.5, 0.0, 1.0);
  float halo = smoothstep(0.3, 1.0, sqrt(f)) * (1.0 - a);
  if (a <= 0.0 && halo <= 0.002) {
    gl_FragColor = vec4(0.0);
    return;
  }

  // Dome: height h = √(1 - u) with u = f^-½, which for a lone drop is (d/r)², so the surface z = r·h is exactly a
  // hemisphere. The normal comes from the gradient of that height, scaled by the field-weighted radius: smooth
  // through the necks, and flat (no stray glints) at the saddle points between drops where the gradient vanishes.
  float u = inversesqrt(max(f, 1e-6));
  float hz = sqrt(max(1.0 - u, 1e-4));
  float S = rw / max(f, 1e-6);
  vec2 slope = S * 0.25 * u * u * u * g / hz;
  vec3 n = normalize(vec3(-slope, 1.0));
  vec3 L = normalize(vec3(-0.5, -0.65, 0.58));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float nh = max(dot(n, H), 0.0);
  // One crisp glint per drop plus a soft glow around it.
  float spec = pow(nh, 220.0) * 1.6 + pow(nh, 24.0) * 0.08;
  float diff = max(dot(n, L), 0.0);
  // Steep fresnel: the colour lives on the rim, the body stays crude-oil black.
  float fres = pow(1.0 - n.z, 2.2);

  // Thin film: thickness drifts slowly across the surface; on the body it shows as fine interference filaments in
  // a few patches (oil on water), on the rim as a broad band.
  float film = noise(p * 0.009 + vec2(t * 0.05, -t * 0.03)) * 0.9 + noise(p * 0.023 - t * 0.06) * 0.45;
  float patchy = smoothstep(0.42, 0.72, noise(p * 0.012 + vec2(-t * 0.04, t * 0.05)));
  float bands = pow(0.5 + 0.5 * sin(film * 19.0 + t * 0.35), 5.0);
  vec3 sheen = pal(film + fres * 0.6 + t * 0.015);

  vec3 body = vec3(0.006, 0.010, 0.026) + vec3(0.012, 0.020, 0.045) * diff;
  vec3 col = body + sheen * fres * 1.25 + pal(film * 1.3 + 0.25) * bands * patchy * 0.15 * (1.0 - fres) + vec3(spec);
  // Light bouncing up into the lower rim.
  col += u_c0 * pow(max(dot(n, normalize(vec3(0.45, 0.8, 0.4))), 0.0), 9.0) * 0.22;

  float ha = halo * 0.18;
  gl_FragColor = vec4(col * a + pal(film * 0.7 + t * 0.03) * ha, a + ha);
}
`;

function rgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** Starts compiling a shader. No status query here: that would block until the GPU driver has finished. */
function startShader(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return s;
}

type Locs = {
  res: WebGLUniformLocation | null;
  dpr: WebGLUniformLocation | null;
  time: WebGLUniformLocation | null;
  b: WebGLUniformLocation | null;
};

type Pending = { prog: WebGLProgram; vs: WebGLShader; fs: WebGLShader; status: number | null };

export class OilDrops {
  private canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private locs: Locs | null = null;
  private pending: Pending | null = null;
  private data = new Float32Array(MAX_DROPS * 3);
  private w = 1;
  private h = 1;
  private dpr = 1;
  private lost = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    canvas.addEventListener("webglcontextlost", this.onLost);
    canvas.addEventListener("webglcontextrestored", this.onRestored);
    if (!this.initGL()) this.ctx = canvas.getContext("2d");
  }

  /** True when the shaded (WebGL) version is running. */
  get shaded() {
    return this.gl !== null;
  }

  private onLost = (e: Event) => {
    e.preventDefault();
    this.lost = true;
  };

  private onRestored = () => {
    this.lost = false;
    this.initGL();
    this.resize(this.w, this.h, this.dpr);
  };

  private initGL() {
    const gl = this.canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    }) as WebGLRenderingContext | null;
    if (!gl) return false;
    // Asked first: in Chrome this is a round trip to the GPU process, which after a compile would wait for it.
    const ext = gl.getExtension("KHR_parallel_shader_compile") as { COMPLETION_STATUS_KHR: number } | null;
    const vs = startShader(gl, gl.VERTEX_SHADER, VERT);
    const fs = startShader(gl, gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) return false;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    // With KHR_parallel_shader_compile the driver compiles in the background and we can ask whether it is done
    // without waiting; render() finishes the setup once it is. Without it, the first render() waits (once, as the
    // stage approaches the screen, never during page load).
    this.gl = gl;
    this.locs = null;
    this.pending = { prog, vs, fs, status: ext ? ext.COMPLETION_STATUS_KHR : null };
    return true;
  }

  /** Finishes the program once compiled. false = still compiling (or failed: then nothing is drawn). */
  private finish(gl: WebGLRenderingContext) {
    const p = this.pending;
    if (!p) return this.locs !== null;
    if (p.status !== null && !gl.getProgramParameter(p.prog, p.status)) return false;
    this.pending = null;
    const { prog, vs, fs } = p;
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn("[oil-drops] shader:", gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs), gl.getProgramInfoLog(prog));
      return false;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    // One triangle covering the viewport.
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    LOGO.forEach((hex, i) => gl.uniform3fv(gl.getUniformLocation(prog, `u_c${i}`), rgb(hex)));
    this.locs = {
      res: gl.getUniformLocation(prog, "u_res"),
      dpr: gl.getUniformLocation(prog, "u_dpr"),
      time: gl.getUniformLocation(prog, "u_time"),
      b: gl.getUniformLocation(prog, "u_b[0]") ?? gl.getUniformLocation(prog, "u_b"),
    };
    gl.clearColor(0, 0, 0, 0);
    return true;
  }

  resize(w: number, h: number, dpr: number) {
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    this.dpr = dpr;
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    if (this.gl) this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  /** Draws one frame. Returns false while the shader is still compiling (nothing drawn yet: ask again next frame). */
  render(drops: Drop[], time: number): boolean {
    if (this.lost) return false;
    const gl = this.gl;
    if (gl) {
      if (!this.finish(gl) || !this.locs) {
        // Still compiling → ask for another frame. Failed (rare: nothing pending, no program) → stop asking.
        return this.pending === null;
      }
      this.data.fill(0);
      drops.slice(0, MAX_DROPS).forEach((d, i) => {
        this.data[i * 3] = d.x;
        this.data[i * 3 + 1] = d.y;
        this.data[i * 3 + 2] = d.r;
      });
      gl.uniform2f(this.locs.res, this.canvas.width, this.canvas.height);
      gl.uniform1f(this.locs.dpr, this.dpr);
      gl.uniform1f(this.locs.time, time);
      gl.uniform3fv(this.locs.b, this.data);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    }
    const ctx = this.ctx;
    if (!ctx) return true;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    for (const d of drops) {
      if (d.r < 1) continue;
      const body = ctx.createRadialGradient(d.x - d.r * 0.35, d.y - d.r * 0.4, d.r * 0.05, d.x, d.y, d.r);
      body.addColorStop(0, "rgba(255,255,255,0.55)");
      body.addColorStop(0.12, "#0b1430");
      body.addColorStop(0.82, "#040815");
      body.addColorStop(1, LOGO[0]);
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    return true;
  }

  dispose() {
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onRestored);
    // Free the GPU context only when the canvas has really left the page (a development double mount reuses it).
    if (!this.canvas.isConnected) this.gl?.getExtension("WEBGL_lose_context")?.loseContext();
    this.gl = null;
  }
}
