// トップの冒頭の締めくくり。朝の光が満ちたあと、その中から講演の会場が現れ、光の粒が立ちのぼり、集まってロゴになり、青い光が走り抜ける。
// 進み具合は akari/rise.ts から読む（スクロールの位置は、client.js が一度だけ測る）。
// 写真は明るさだけの板（左＝暗い会場、右＝光を受ける所）で持ち、色と光はここで付ける。動きは5秒ほどで終わり、止まったら描くのもやめる。
// WebGLが使えないとき・動きを減らす設定・通信量の節約では、CSSの完成形（青い写真とロゴ）をそのまま見せる。
import { canPlay } from './live';
import { rise } from './akari/rise';

/** 会場の人の頭の位置（写真の横・縦に対する割合）。最後のひとつは、壇上の講師 */
const HEADS = [[68, 612], [115, 655], [186, 645], [296, 615], [345, 645], [392, 650], [350, 672], [425, 700], [486, 645], [522, 720], [618, 655], [720, 632], [779, 620], [838, 662], [880, 645], [937, 620], [1018, 638], [1122, 590], [1155, 630], [1195, 610], [1262, 628], [1327, 592], [1325, 640], [1365, 615], [1418, 630], [1495, 622], [1540, 630], [1200, 712], [805, 812], [1187, 880], [1530, 718], [1540, 806], [1011, 440]].map(([x, y]) => [x / 1600, y / 1200]);
/** 細長い画面（スマホ）では、写真の横24〜92%だけを使う。境目は Finale.astro と同じ */
const NARROW = '(max-aspect-ratio: 3/5)', CUT = [.24, .92];
const LOGO_H = .2333, PAD = .2;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const noise = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const HEAD = '#version 300 es\nprecision highp float;\nuniform vec2 R; uniform vec4 F, K; uniform float D, T;\n';
const NEAR = `vec2 near(vec2 p) { vec2 q = (p - K.xy) / K.z; return texture(G, vec2((q.x + ${PAD}) / ${1 + PAD * 2}, (q.y + ${PAD}) / ${(LOGO_H + PAD * 2).toFixed(4)})).rg; }
float grain() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); }`;
// ロゴの形から伸びる光の筋。小さな板に先に描き、あとで引き伸ばす  L=光源の横・縦, 強さ
const RAYS = HEAD + `
uniform sampler2D G; uniform vec3 L; out vec4 o;
${NEAR}
void main() {
  vec2 p = vec2(gl_FragCoord.x, R.y * D - gl_FragCoord.y) / D, st = (L.xy - p) * .94 / float(TAPS), q = p + st * grain(); float sum = 0., k = 1.;
  for (int i = 0; i < TAPS; i++) { sum += near(q).r * k; k *= DECAY; q += st; }
  float far = length((p - L.xy) / vec2(R.x * .75, R.y * .8)); o = vec4(sqrt(clamp(sum / float(TAPS) * L.z * exp(-far * far * .9) * .4, 0., 1.)) + (grain() - .5) / 200.);
}`;
const SCENE = HEAD + `
uniform sampler2D A, G, B; uniform vec4 W; uniform vec4 Q; uniform float Z; out vec4 o;
// W=会場の明るさ, ロゴの光が会場に当たる強さ, 輪の半径, 輪の強さ  Q=ロゴのまわりの光, 横に走る光, その長さ, 写真の寄り  Z=満ちている光（1で一面、0で会場だけ）
vec3 ink(float x) {
  vec3 c = mix(vec3(.008, .031, .102), vec3(.024, .118, .345), smoothstep(0., .2, x)); c = mix(c, vec3(.094, .376, .94), smoothstep(.16, .52, x));
  c = mix(c, vec3(.43, .81, 1.), smoothstep(.46, .82, x)); return mix(c, vec3(.96, .99, 1.), smoothstep(.78, 1.08, x));
}
${NEAR}
void main() {
  vec2 p = vec2(gl_FragCoord.x, R.y * D - gl_FragCoord.y) / D, c = K.xy + K.zw * .5, d = p - c; float r = length(d);
  // 広がる輪。通った所の写真がゆらぎ、人が照らされる
  float w = (r - W.z) / (K.z * .085), band = exp(-w * w) * W.w; vec2 pp = p - d / max(r, 1.) * w * band * K.z * .03;
  vec2 uv = (pp - F.xy) / F.zw, eye = vec2(.5, .42); uv = eye + (uv - eye) * Q.w;
  float edge = smoothstep(0., .3, uv.y) * smoothstep(1., .82, uv.y); vec2 at = clamp(uv, vec2(.003), vec2(.997)); at.x *= .5;
  float dark = texture(A, at).r, lit = texture(A, at + vec2(.5, 0.)).r; dark *= dark * 1.1; lit *= lit * 1.1;
  vec2 e = (pp - c) / vec2(max(R.x * .56, K.z * .62), R.y * .62); float fall = exp(-dot(e, e) * .8);
  // 手前の人は暗く落として、上にのる文字を読みやすくする。色は必ず紺→青→水色の中に収める
  float low = 1. - .74 * smoothstep(.62, 1., p.y / R.y), x = (dark * W.x + lit * (W.y * fall + band * .8)) * low;
  vec3 col = mix(vec3(.008, .031, .102), ink(x), edge);
  // 満ちた光は、画面の外側から引いて、壇上のあたりに残る。引いていく光が、会場の人を照らす
  if (Z > 0.) {
    float far = length(p - F.xy - F.zw * vec2(.52, .4)) / length(R) * 1.7, veil = smoothstep(0., 1., Z * 1.8 - far * .8);
    float inner = smoothstep(0., .08, uv.y) * smoothstep(1., .92, uv.y), sum = (x + lit * veil * .9) * mix(edge, inner, veil) + veil * veil * mix(1.8, .74, smoothstep(.1, 1., far)) * mix(.6, 1., Z);
    col = mix(col, ink(1.12 * (1. - exp(-sum * 1.6))), smoothstep(0., .3, veil)); // 白へは、なだらかに近づける
  }
  float ray = texture(B, vec2(p.x / R.x, 1. - p.y / R.y)).r; ray *= ray * 2.5; vec2 g = near(p);
  vec3 add = mix(vec3(.05, .28, 1.), vec3(.5, .86, 1.), clamp(ray * .8, 0., 1.)) * ray * 1.35;
  add += (vec3(.03, .22, .95) * g.g * 1.5 + vec3(.2, .62, 1.) * g.r * .55) * Q.x;
  float y = abs(d.y) / K.w, h = d.x / (K.z * Q.z);
  add += (vec3(.75, .94, 1.) * exp(-y * 34.) + vec3(.08, .4, 1.) * exp(-y * 6.) * .5) * exp(-h * h) * Q.y;
  add += vec3(.12, .5, 1.) * exp(-w * w * 5.) * W.w * .42;
  col = 1. - (1. - min(col, 1.)) * exp(-add); o = vec4(col + (grain() - .5) / 160., 1.);
}`;
const FULL = '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}';

// 光の粒。速さの向きに伸ばして、筋に見せる
const SPARK = HEAD + `
uniform vec3 P; layout(location=0) in vec2 corner; layout(location=1) in vec4 way; layout(location=2) in vec4 rnd; out vec2 v; out vec3 tint;
vec2 path(float g) {
  vec2 s = F.xy + way.xy * F.zw, t = K.xy + way.zw * K.z; float a = 6.283 * rnd.z + 2.2 * (1. - g), n = 1. - g;
  vec2 b = s + vec2((rnd.x - .5) * .34, -.14 - rnd.y * .3) * K.z, c = t + vec2(cos(a), sin(a) * .62) * K.z * (.12 + .26 * rnd.w);
  return n * n * n * s + 3. * n * n * g * b + 3. * n * g * g * c + g * g * g * t + vec2(sin(T * 1.4 + rnd.x * 40.), cos(T * 1.8 + rnd.y * 40.)) * K.z * .006 * n;
}
vec2 burst(float t) { vec2 q = K.xy + way.zw * K.z, d = normalize((q - K.xy - K.zw * .5) * vec2(.35, 1.) + (rnd.xy - .5) * K.w * 1.4 + .001); return q + d * K.z * (.05 + .5 * rnd.z * rnd.z) * (1. - exp(-t * 2.6)) + vec2(0., K.z * .035 * t * t); }
void main() {
  float late = rnd.w * .5, g = clamp((P.x - late) / .5, 0., 1.), e = g * g * (3. - 2. * g), glow, size = (.55 + rnd.y * rnd.y * .95) * P.z; vec2 a, b;
  if (P.y < 0.) { a = path(e); b = path(max(0., e - .035 * smoothstep(0., .3, g) * smoothstep(1., .8, g))); glow = smoothstep(0., .1, g) * mix(.55, .95, e) * (.75 + .25 * sin(T * 5. + rnd.x * 60.)); }
  else { a = burst(P.y); b = burst(max(0., P.y - .045)); glow = step(.42, rnd.x) * exp(-P.y * (.8 + rnd.w)) * smoothstep(4.6, 3., P.y) * 1.2; }
  vec2 m = a - b; float len = length(m); vec2 x = len > .01 ? m / len : vec2(1., 0.), n = vec2(-x.y, x.x); float hw = size * 2.2, hl = hw + len * .5;
  vec2 pos = (a + b) * .5 + x * corner.x * hl + n * corner.y * hw; v = vec2(corner.x * hl / hw, corner.y); tint = vec3(hl / hw - 1., glow / (1. + len * .035), g);
  gl_Position = glow < .004 ? vec4(2., 2., 0., 1.) : vec4(pos.x / R.x * 2. - 1., 1. - pos.y / R.y * 2., 0., 1.);
}`;
const DOT = `#version 300 es
precision highp float; in vec2 v; in vec3 tint; out vec4 o;
void main() { vec2 q = vec2(max(abs(v.x) - tint.x, 0.), v.y); float r = dot(q, q), f = exp(-r * 7.) + exp(-r * 40.) * .9; f *= smoothstep(1., .6, r) * tint.y; o = vec4(mix(vec3(.16, .5, 1.), vec3(.6, .9, 1.), tint.z) * f, 0.); }`;

// 人と人をつなぐ線と、頭の上の灯り
const LINK = HEAD + `
uniform vec2 P; layout(location=0) in vec2 corner; layout(location=1) in vec4 way; layout(location=2) in vec2 rnd; out vec2 v; out vec2 tint; out float far;
void main() {
  vec2 a = F.xy + way.xy * F.zw, b = F.xy + way.zw * F.zw, m = b - a; float len = length(m); bool lamp = len < 1.; vec2 x = lamp ? vec2(1., 0.) : m / len, n = vec2(-x.y, x.x);
  float on = smoothstep(rnd.x * .6, rnd.x * .6 + .4, P.x), hw = lamp ? F.z * .011 : 2.6, hl = lamp ? hw : len * .5;
  vec2 pos = (a + b) * .5 + x * corner.x * hl + n * corner.y * hw; v = corner; tint = vec2(on * P.y, lamp ? 1. : 0.); far = rnd.y;
  gl_Position = vec4(pos.x / R.x * 2. - 1., 1. - pos.y / R.y * 2., 0., 1.);
}`;
const WIRE = `#version 300 es
precision highp float; uniform float T; in vec2 v; in vec2 tint; in float far; out vec4 o;
void main() {
  if (tint.y > .5) { float r = dot(v, v); o = vec4((vec3(.7, .93, 1.) * exp(-r * 60.) + vec3(.1, .45, 1.) * exp(-r * 7.) * .5) * smoothstep(1., .5, r) * tint.x, 0.); return; }
  float s = v.x * .5 + .5, run = exp(-pow((fract(T * .45 + far) * 1.4 - .2 - s) * 9., 2.)); o = vec4(vec3(.14, .5, 1.) * (exp(-v.y * v.y * 7.) * step(s, tint.x) * tint.x * (.55 + 1.7 * run)), 0.);
}`;

function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader'); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
  const at: Record<string, WebGLUniformLocation> = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i)!.name; at[n] = gl.getUniformLocation(p, n)!; }
  return { p, at };
}

/** ロゴの形から、粒の行き先と、光のもとになるぼかした絵を作る */
function shape(d: string, count: number, rnd: () => number) {
  const w = 560, k = w / (1 + PAD * 2), h = Math.round((LOGO_H + PAD * 2) * k), c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d', { willReadFrequently: true })!;
  x.setTransform(k / 1000, 0, 0, k / 1000, PAD * k, PAD * k); x.fill(new Path2D(d), 'evenodd');
  const px = x.getImageData(0, 0, w, h).data, ink = new Float32Array(w * h); for (let i = 0; i < ink.length; i++) ink[i] = px[i * 4 + 3] / 255;
  const goals: number[] = []; for (let n = 0; goals.length < count * 2 && n < count * 60; n++) { const X = rnd() * w, Y = rnd() * h; if (ink[(Y | 0) * w + (X | 0)] > .6) goals.push(X / k - PAD, Y / k - PAD); }
  const soft = (r: number) => { // 四角いぼかしを3回重ねる
    let a = ink; for (let n = 0; n < 3; n++) for (const [len, rows, step, jump] of [[w, h, 1, w], [h, w, w, 1]]) {
      const b = new Float32Array(a.length); for (let j = 0; j < rows; j++) { let s = 0; const o = j * jump; for (let i = -r; i < len; i++) { if (i + r < len) s += a[o + (i + r) * step]; if (i - r - 1 >= 0) s -= a[o + (i - r - 1) * step]; if (i >= 0) b[o + i * step] = s / (r * 2 + 1); } } a = b;
    } return a;
  };
  const near = soft(1), wide = soft(13), data = new Uint8Array(w * h * 2); for (let i = 0; i < ink.length; i++) { data[i * 2] = clamp(near[i]) * 255; data[i * 2 + 1] = clamp(wide[i] * 1.35) * 255; }
  return { goals, data, w, h };
}

/** stage＝冒頭の夜景に重なる舞台 */
export async function finale(stage: HTMLElement, page: AbortSignal) {
  const logo = stage.querySelector<SVGSVGElement>('[data-logo]')!, hall = stage.querySelector<HTMLImageElement>('[data-hall]')!, shine = stage.querySelector<SVGLinearGradientElement>('[data-shine]');
  const still = () => stage.classList.add('is-still'), small = Math.min(innerWidth, innerHeight) < 700, narrow = matchMedia(NARROW), tall = narrow.matches;
  if (!canPlay(true)) return still();
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'default' }); if (!gl) return still();
  const lose = () => gl.getExtension('WEBGL_lose_context')?.loseContext(), map = new Image(); map.src = tall ? '/finale/hall-m.map.webp' : '/finale/hall.map.webp';
  try { await map.decode(); } catch { lose(); return still(); }
  if (page.aborted) return lose();
  if (narrow.matches !== tall) { lose(); return finale(stage, page); }
  const own = new AbortController(), off = own.signal; page.addEventListener('abort', () => own.abort(), { once: true, signal: off });

  const rnd = noise(7), count = small ? 3000 : 6500, form = shape(logo.querySelector('path')!.getAttribute('d')!, count, rnd);
  const spot = (h: number[]) => (tall ? [(h[0] - CUT[0]) / (CUT[1] - CUT[0]), h[1]] : h), heads = HEADS.map(spot), seen = heads.filter(([x]) => x > .02 && x < .98);
  const sky = program(gl, FULL, SCENE), beam = program(gl, FULL, RAYS.replaceAll('TAPS', small ? '32' : '48').replace('DECAY', small ? '.955' : '.97')), spark = program(gl, SPARK, DOT), link = program(gl, LINK, WIRE);
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const group = (rows: number[], sizes: number[]) => {
    const v = gl.createVertexArray(), b = gl.createBuffer(), wide = sizes.reduce((a, n) => a + n); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(rows), gl.STATIC_DRAW); let o = 0; sizes.forEach((n, i) => { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, wide * 4, o * 4); gl.vertexAttribDivisor(i + 1, 1); o += n; });
    gl.bindVertexArray(null); return { v, n: rows.length / wide };
  };
  const dots: number[] = []; for (let i = 0; i < form.goals.length; i += 2) { const h = seen[rnd() < .12 ? seen.length - 1 : (rnd() * seen.length) | 0], a = rnd() * 6.283, r = Math.sqrt(rnd()) * .014; dots.push(h[0] + Math.cos(a) * r, h[1] + Math.sin(a) * r, form.goals[i], form.goals[i + 1], rnd(), rnd(), rnd(), rnd()); }
  const wires: number[] = [], done = new Set<string>(), away = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 1.5), host = heads.length - 1;
  heads.forEach((a, i) => { wires.push(a[0], a[1], a[0], a[1], clamp(away(a, heads[host]) * 1.6), rnd());
    heads.map((b, j) => [away(a, b), j]).filter(([, j]) => j !== i).sort((p, q) => p[0] - q[0]).slice(0, i === host ? 6 : 2).forEach(([, j]) => { const key = [Math.min(i, j), Math.max(i, j)].join(); if (done.has(key)) return; done.add(key); const [s, t] = away(a, heads[host]) < away(heads[j], heads[host]) ? [a, heads[j]] : [heads[j], a]; wires.push(s[0], s[1], t[0], t[1], clamp(away(s, heads[host]) * 1.6), rnd()); }); });
  const sparks = group(dots, [4, 4]), links = group(wires, [4, 2]);
  const texture = (unit: number, load: () => void, mip: boolean) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); load(); if (mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE); };
  texture(0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, map), true);
  texture(1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, form.w, form.h, 0, gl.RG, gl.UNSIGNED_BYTE, form.data), false);

  const plate = gl.createFramebuffer(), film = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, film); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  let W = 1, H = 1, bw = 1, bh = 1, D = 1, F = [0, 0, 1, 1], K0 = [0, 0, 1, 1], K = K0, raf = 0, last = 0, clock = 0, s = -1, auto = 0, t = -1, on = 0, inside = false, was = -1, aim = 0, mouse = 0, quiet = 0, until = 0;
  const measure = () => {
    logo.style.transform = ''; const p = stage.getBoundingClientRect(), h = hall.getBoundingClientRect(), l = logo.getBoundingClientRect(); if (!p.width) return;
    W = p.width; H = p.height; F = [h.left - p.left, h.top - p.top, h.width, h.height]; K0 = [l.left - p.left, l.top - p.top, l.width, l.height];
    D = Math.min(devicePixelRatio || 1, 2, Math.sqrt((small ? 1.15e6 : 2.6e6) / (W * H))); canvas.width = Math.round(W * D); canvas.height = Math.round(H * D); D = canvas.width / W;
    bw = Math.ceil(W / 3); bh = Math.ceil(H / 3); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, film); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, bw, bh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, plate); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, film, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); wake();
  };
  /** 一面の光が引き始めて0、引き終わって1、光がすべて集まって2 */
  const where = () => clamp((rise.g - .34) / .28, -1, 2);

  const draw = () => {
    const gather = Math.max(ramp(1.02, 1.72, s) * .98, auto), b = Math.max(t, 0), hot = t < 0 ? 0 : 1, flash = hot * Math.exp(-b * 4.2) * ramp(-.02, .05, b), sweep = ramp(.02, 1.75, b), rest = ramp(1.2, 2.8, b) * hot;
    const light = 1 - clamp(s / .95), shown = on * ramp(.4, .75, s);
    const big = 1 + hot * .07 * Math.exp(-b * 4); K = [K0[0] - K0[2] * (big - 1) / 2, K0[1] - K0[3] * (big - 1) / 2, K0[2] * big, K0[3] * big]; logo.style.transform = `scale(${big.toFixed(4)})`;
    const ox = K[0] + K[2] * (hot ? (-.12 + 1.24 * sweep) * (1 - rest) + (.5 + mouse * .5) * rest : .5), oy = K[1] + K[3] * (.5 - .5 * (1 - rest) * hot * Math.sin(sweep * Math.PI) * .6);
    const pre = (1 - hot) * ramp(.55, 1, gather), rays = (hot * (5.2 * ramp(0, .16, b) * (1 - ramp(1, 3.2, b) * .56)) + pre * .5) * (hot ? shown : 1), ring = b * K[2] * 1.05 / (1 + b * .22);
    const set = (o: typeof sky) => { gl.useProgram(o.p); gl.uniform2f(o.at.R, W, H); gl.uniform4fv(o.at.F, F); gl.uniform4fv(o.at.K, K); gl.uniform1f(o.at.D, o === beam ? bw / W : D); gl.uniform1f(o.at.T, clock); };
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, plate); gl.viewport(0, 0, bw, bh); set(beam); gl.uniform1i(beam.at.G, 1); gl.uniform3f(beam.at.L, ox, oy, rays); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height); set(sky); gl.uniform1i(sky.at.B, 2); gl.uniform1i(sky.at.A, 0); gl.uniform1i(sky.at.G, 1);
    gl.uniform1f(sky.at.Z, light); gl.uniform4f(sky.at.W, .6 + .4 * ramp(.3, 1.2, s), hot * on * (1.25 * ramp(0, .3, b) + .5 * flash) + pre * .5, ring, hot * on * ramp(0, .08, b) * (1 - ramp(.7, 1.9, b)));
    gl.uniform4f(sky.at.Q, pre * .5 + hot * shown * (.62 + 1.5 * flash), hot * shown * (1.5 * flash + .5 * Math.exp(-b * 1.6)), .25 + 1.1 * ramp(0, .8, b), .94 + .06 * (1 - ramp(.2, 2, s)) ** 2 - hot * .03 * Math.exp(-b * 2.6) * ramp(0, .1, b));
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
    const wire = ramp(.45, 1.1, s), dim = hot ? 1 - ramp(0, .5, b) : 1 - .75 * ramp(.35, .95, gather);
    if (wire * dim > .003) { set(link); gl.uniform2f(link.at.P, wire, dim); gl.bindVertexArray(links.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, links.n); }
    if (hot ? b < 4.6 : gather > .001) { set(spark); gl.uniform3f(spark.at.P, gather, t, small ? .8 : 1); gl.bindVertexArray(sparks.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, sparks.n); }
    gl.bindVertexArray(null);
    logo.style.opacity = (hot * shown * ramp(0, .14, b)).toFixed(3); const m = -.35 + 1.7 * ramp(.05, 1.7, b); shine?.setAttribute('gradientTransform', `translate(${(m * 1000).toFixed(1)} 0)`);
    stage.classList.toggle('is-lit', t > .75);
  };
  const tick = (now: number) => {
    raf = 0; if (off.aborted) return; const dt = clamp((now - last) / 1000, 0, .05); last = now; clock += dt;
    s = where(); const step = Math.abs(rise.g - was); was = rise.g; mouse += (aim - mouse) * (1 - Math.exp(-dt * 5));
    // 会場が見えたら、送る手を止めても最後まで集まる
    auto = t >= 0 ? 1 : clamp(auto + (s >= .6 ? dt / 2.6 : -dt * 1.6)); const ready = Math.max(ramp(1.02, 1.72, s) * .98, auto);
    if (t < 0 && ready >= .97 && s >= .6) t = 0; else if (t >= 0) t += dt;
    if (s < .4) { on = Math.max(0, on - dt * 4); if (!on) { t = -1; auto = 0; } } else on = 1;
    draw(); if (!stage.classList.contains('is-live')) stage.classList.add('is-live');
    const moving = step > .0002 || (t >= 0 ? t < 5 || (s < .4 && on > 0) : auto > 0 || now < until) || Math.abs(aim - mouse) > .004; quiet = moving ? 0 : quiet + 1;
    if (near() && !document.hidden && quiet < 3) raf = requestAnimationFrame(tick);
  };
  const near = () => inside && (rise.g > .3 || on > 0);
  const wake = () => { quiet = 0; if (!raf && (near() || was < 0) && !off.aborted) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const on_ = (e: EventTarget, n: string, f: (e: any) => void) => e.addEventListener(n, f, { passive: true, signal: off });
  const io = new IntersectionObserver(([e]) => { inside = e.isIntersecting; wake(); }, { rootMargin: '10% 0px' }), ro = new ResizeObserver(measure);
  hall.after(canvas); rise.wake = wake; measure(); io.observe(stage); ro.observe(stage); ro.observe(logo);
  on_(window, 'scroll', () => { until = performance.now() + 4500; wake(); }); on_(document, 'visibilitychange', wake); if (matchMedia('(hover: hover) and (pointer: fine)').matches) on_(stage, 'pointermove', (e: PointerEvent) => { aim = clamp((e.clientX / innerWidth - .5) * 1.7, -1, 1); if (t > 2.4) wake(); });
  on_(canvas, 'webglcontextlost', () => { rise.wake = undefined; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); canvas.remove(); logo.style.opacity = ''; stage.classList.remove('is-live'); still(); });
  off.addEventListener('abort', () => { if (rise.wake === wake) rise.wake = undefined; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); lose(); }, { once: true });
  // スマホの向きが変わると使う写真も変わるので、作り直す
  on_(narrow, 'change', () => { own.abort(); canvas.remove(); logo.style.opacity = logo.style.transform = ''; stage.classList.remove('is-live', 'is-lit'); finale(stage, page); });
}
