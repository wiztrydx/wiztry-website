// 熊本の本物の地形と夜の灯りを描くエンジン（外部ライブラリなし・WebGL2）
import * as S from './shaders.js';
import { at, lights } from './data.js';
import { clamp, invert, lerp, lookAt, mix3, mul, norm, perspective, project, random } from './math.js';

export const EX = 2.7, CURVE = 4200; // 高さの強調と地球の丸み（shaders.js と同じ値）
const UNIT = { uHi: 0, uHo: 1, uNi: 2, uNo: 3, uLi: 4, uNz: 5, uSh: 6, uA: 7, uB: 8, uC2: 9, uMk: 10 };
const lin = (hex, k = 1) => [16, 8, 0].map((s) => (((hex >> s) & 255) / 255) ** 2.2 * k);

// 空と光の色。day 0=夜, .5=夜明け前, .8=日の出, 1=朝
const KEYS = [
  { d: 0, zen: lin(0x02060f), mid: lin(0x06142c), hor: lin(0x1c4a72, .62), glo: lin(0x8fb0b8, .20), sun: [0, 0, 0], amb: lin(0x23508c, .40), key: [0, 0, 0], star: 1, exp: 1.1 },
  { d: .3, zen: lin(0x061533), mid: lin(0x163a70), hor: lin(0x4f7296, .5), glo: lin(0xff8a45, .85), sun: lin(0xff9a55, .06), amb: lin(0x3a62a0, .44), key: [0, 0, 0], star: .55, exp: 1.02 },
  { d: .58, zen: lin(0x164a96, .62), mid: lin(0x4f86c4, .62), hor: lin(0xa9bccf, .5), glo: lin(0xff9448, 1.0), sun: lin(0xffb878, 1.5), amb: lin(0x6a92cc, .42), key: lin(0xff9c54, 5.4), star: .05, exp: .92 },
  { d: .82, zen: lin(0x2f74c8, .7), mid: lin(0x84b8ea, .72), hor: lin(0xdbe6ee, .68), glo: lin(0xffc080, .7), sun: lin(0xffd8a4, 2), amb: lin(0x8fb4e2, .55), key: lin(0xffcc8e, 6.6), star: 0, exp: .86 },
  { d: 1, zen: lin(0x5a9ade, .8), mid: lin(0xb8d8f2, .85), hor: lin(0xf6f5f0, .95), glo: lin(0xffdfb8, .4), sun: lin(0xffe9c8, 2), amb: lin(0xb4cfee, .74), key: lin(0xffe4c0, 6.8), star: 0, exp: .86 },
];

export function palette(day) {
  let i = 0; while (i < KEYS.length - 2 && day > KEYS[i + 1].d) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = clamp((day - a.d) / (b.d - a.d)), o = {};
  for (const k in a) o[k] = Array.isArray(a[k]) ? mix3(a[k], b[k], t) : lerp(a[k], b[k], t);
  return o;
}

export function supported(gl) {
  return !!gl && !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
}

export class Engine {
  constructor(gl, data, { count = 80000, mesh = [520, 420], msaa = 4, shadow = 384, levels = 5 } = {}) {
    Object.assign(this, { gl, data, count, msaa: Math.min(msaa, gl.getParameter(gl.MAX_SAMPLES)), shadow, levels, sunKey: '', w: 0, h: 0 });
    this.programs(); this.textures(); this.meshes(mesh);
    this.vao0 = gl.createVertexArray();
  }

  programs() {
    const { gl } = this;
    const pairs = { sky: [S.FULL, S.SKY_FS], shade: [S.FULL, S.SHADOW_FS], land: [S.LAND_VS, S.LAND_FS], dot: [S.DOT_VS, S.DOT_FS], line: [S.LINE_VS, S.LINE_FS], down: [S.FULL, S.DOWN_FS], up: [S.FULL, S.UP_FS], out: [S.FULL, S.OUT_FS] };
    gl.getExtension('KHR_parallel_shader_compile');
    const made = Object.entries(pairs).map(([k, src]) => {
      const p = gl.createProgram(), sh = src.map((s, i) => { const o = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; });
      gl.linkProgram(p); return [k, p, sh];
    });
    this.p = {};
    for (const [k, p, sh] of made) {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${k}: ${sh.map((s) => gl.getShaderInfoLog(s)).join('\n')} ${gl.getProgramInfoLog(p)}`);
      const u = {}; gl.useProgram(p);
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
        const a = gl.getActiveUniform(p, i), l = gl.getUniformLocation(p, a.name); u[a.name] = [l, a.type];
        if (a.name in UNIT) gl.uniform1i(l, UNIT[a.name]);
      }
      sh.forEach((s) => gl.deleteShader(s)); this.p[k] = { p, u };
    }
  }

  use(name, vals = {}) {
    const { gl } = this, { p, u } = this.p[name]; gl.useProgram(p);
    for (const k in vals) {
      if (!u[k]) continue; const [l, t] = u[k], v = vals[k];
      if (t === gl.FLOAT) gl.uniform1f(l, v); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, v); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, v);
      else if (t === gl.FLOAT_VEC4) gl.uniform4fv(l, v); else if (t === gl.FLOAT_MAT4) gl.uniformMatrix4fv(l, false, v); else if (t === gl.INT_VEC2) gl.uniform2iv(l, v);
    }
  }

  tex(unit, internal, w, h, format, type, px, { mip = false, wrap = false, aniso = false } = {}) {
    const { gl } = this, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, px);
    const P = (k, v) => gl.texParameteri(gl.TEXTURE_2D, k, v), W = wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    P(gl.TEXTURE_WRAP_S, W); P(gl.TEXTURE_WRAP_T, W); P(gl.TEXTURE_MAG_FILTER, gl.LINEAR); P(gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    if (aniso) { const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); }
    return t;
  }

  textures() {
    const { gl, data } = this, box = (g) => [g.x, -g.y, 1 / (g.w * g.c), 1 / (g.h * g.c)];
    this.box = { uBi: box(data.hi), uBo: box(data.ho), uBl: box(data.li), uBs: [-128, -112, 1 / 236, 1 / 224] };
    for (const [h, c, a, b] of [[data.hi, data.ci, 0, 2], [data.ho, data.co, 1, 3]]) {
      const n = h.w * h.h, rg = new Float32Array(n * 2), sl = new Float32Array(n * 4);
      const b1 = blur(h.v, h.w, h.h, Math.max(1, Math.round(.7 / h.c))), b2 = blur(b1, h.w, h.h, Math.max(1, Math.round(3.4 / h.c)));
      for (let y = 0, i = 0; y < h.h; y++) for (let x = 0; x < h.w; x++, i++) {
        const l = x ? i - 1 : i, r = x < h.w - 1 ? i + 1 : i, u = y ? i - h.w : i, d = y < h.h - 1 ? i + h.w : i;
        rg[i * 2] = h.v[i]; rg[i * 2 + 1] = at(c, h.x + (x + .5) * h.c, -h.y + (y + .5) * h.c);
        sl[i * 4] = (1.7 * (h.v[r] - h.v[l]) - .7 * (b1[r] - b1[l])) / (2 * h.c); sl[i * 4 + 1] = (1.7 * (h.v[d] - h.v[u]) - .7 * (b1[d] - b1[u])) / (2 * h.c);
        sl[i * 4 + 2] = clamp((h.v[i] - b1[i]) / .10, -1, 1); sl[i * 4 + 3] = clamp((h.v[i] - b2[i]) / .34, -1, 1);
      }
      this.tex(a, gl.RG16F, h.w, h.h, gl.RG, gl.FLOAT, rg, { mip: true });
      this.tex(b, gl.RGBA16F, h.w, h.h, gl.RGBA, gl.FLOAT, sl, { mip: true, aniso: true });
    }
    const li = data.li, n = li.w * li.h, sq = li.v.map((v) => v * v), px = new Uint8Array(n * 4);
    const g1 = blur(blur(sq, li.w, li.h, Math.round(.7 / li.c)), li.w, li.h, Math.round(.7 / li.c)), g2 = blur(blur(g1, li.w, li.h, Math.round(3 / li.c)), li.w, li.h, Math.round(3 / li.c)), g3 = blur(blur(g2, li.w, li.h, Math.round(10 / li.c)), li.w, li.h, Math.round(10 / li.c));
    for (let i = 0; i < n; i++) { px[i * 4] = li.v[i] * 255; px[i * 4 + 1] = Math.sqrt(g1[i]) * 255; px[i * 4 + 2] = Math.min(1, Math.sqrt(g2[i]) * 1.4) * 255; px[i * 4 + 3] = Math.min(1, Math.sqrt(g3[i]) * 1.9) * 255; }
    this.tex(4, gl.RGBA8, li.w, li.h, gl.RGBA, gl.UNSIGNED_BYTE, px, { mip: true });
    this.tex(5, gl.RGBA8, 512, 512, gl.RGBA, gl.UNSIGNED_BYTE, detail(512), { mip: true, wrap: true, aniso: true });
    this.sh = this.target(6, gl.RGBA8, this.shadow, this.shadow);
    this.mk = this.tex(10, gl.RGBA8, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }

  // 選ばれた市町村の形を塗った絵を作り、地面に重ねる
  mask(rings) {
    const n = 768, c = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(n, n) : Object.assign(document.createElement('canvas'), { width: n, height: n }), x = c.getContext('2d'), g = this.data.hi, k = n / (g.w * g.c), v = n / (g.h * g.c);
    x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.fillStyle = x.strokeStyle = '#f00'; x.lineJoin = 'round';
    const trace = () => { x.beginPath(); for (const r of rings) { for (let i = 0; i < r.length; i += 2) x[i ? 'lineTo' : 'moveTo']((r[i] - g.x) * k, (r[i + 1] + g.y) * v); x.closePath(); } };
    trace(); x.fill(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = '#0f0'; x.lineWidth = 3.4; trace(); x.stroke();
    const { gl } = this; this.bind(10, this.mk); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c);
  }

  // 「100」の代わりに、好きな文字を灯りで描く。nullで元に戻す。横幅いっぱいに広げ、字が少なくて高くなりすぎるときは、高さを「100」にそろえる
  spell(text) {
    if ((text || '') === (this.word || '')) return; this.word = text;
    const { gl } = this; let s = this.data.shapes['100'];
    if (text) {
      const w = 220, h = 110, c = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d'), font = (k) => `800 ${k}px "Helvetica Neue", Arial, sans-serif`, xy = [];
      x.font = font(100); const f = x.measureText(text); x.font = font(100 * Math.min(w * .98 / f.width, h * .92 / (f.actualBoundingBoxAscent + f.actualBoundingBoxDescent))); const m = x.measureText(text);
      x.textAlign = 'center'; x.fillText(text, w / 2, (h + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      const px = x.getImageData(0, 0, w, h).data; for (let i = 0; i < w * h; i++) if (px[i * 4 + 3] > 127) xy.push(i % w, (i / w) | 0);
      s = { w, h, xy };
    }
    for (let i = 0; i < this.count; i++) this.put(this.aims, i * 4, s);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.aim); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.aims);
  }

  target(unit, internal, w, h) {
    const { gl } = this, f = gl.createFramebuffer();
    const t = this.tex(unit, internal, w, h, gl.RGBA, internal === gl.RGBA8 ? gl.UNSIGNED_BYTE : gl.HALF_FLOAT, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { f, t, w, h };
  }

  meshes([nx, nz]) {
    const { gl, data } = this;
    const idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
    for (let y = 0, k = 0; y < nz - 1; y++) for (let x = 0; x < nx - 1; x++) { const a = y * nx + x; idx.set([a, a + nx, a + 1, a + 1, a + nx, a + nx + 1], k); k += 6; }
    const vao = (fill) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); fill(); gl.bindVertexArray(null); return v; };
    const attr = (loc, arr, size, type, norm = false) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, type, norm, 0, 0); return b; };
    this.land = { n: idx.length, size: [nx, nz], vao: vao(() => { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); }) };

    const { pos, seed } = lights(data, this.count), rnd = random(7), n = this.count, a = new Int16Array(n * 4), b = new Int16Array(n * 2);
    const put = (arr, o, s) => { const k = ((rnd() * s.xy.length) / 2 | 0) * 2, u = s.w / 2; arr[o] = ((s.xy[k] + rnd() - u) / 110) * 32767; arr[o + 1] = (-(s.xy[k + 1] + rnd() - s.h / 2) / 110) * 32767; };
    for (let i = 0; i < n; i++) { put(a, i * 4, data.shapes['100']); put(a, i * 4 + 2, data.shapes['4.8']); put(b, i * 2, data.shapes['300']); }
    this.dots = vao(() => { attr(0, pos, 2, gl.FLOAT); attr(1, seed, 4, gl.UNSIGNED_BYTE, true); this.aim = attr(2, a, 4, gl.SHORT, true); attr(3, b, 2, gl.SHORT, true); });
    this.aims = a; this.put = put;

    // archを渡すと、地形に沿わず両端の高さを結ぶなめらかな弧になる
    const strip = (paths, arch) => {
      const p = [], m = [], ix = [], top = (x, z) => at(data.hi, x, z) * EX; let base = 0;
      for (const q of paths) {
        const k = q.length / 2; let len = 0; const s = [0];
        for (let i = 1; i < k; i++) s.push(len += Math.hypot(q[i * 2] - q[i * 2 - 2], q[i * 2 + 1] - q[i * 2 - 1]));
        const h0 = arch && top(q[0], q[1]), h1 = arch && top(q[k * 2 - 2], q[k * 2 - 1]), up = (v) => (arch ? lerp(h0, h1, v) + arch(v, len) : 0);
        for (let i = 0; i < k; i++) { const j = Math.min(i, k - 2), dx = q[j * 2 + 2] - q[j * 2], dz = q[j * 2 + 3] - q[j * 2 + 1], l = Math.hypot(dx, dz) || 1;
          for (const e of [-1, 1]) { p.push(q[i * 2], q[i * 2 + 1], q[i * 2] + dx / l * .4, q[i * 2 + 1] + dz / l * .4); m.push(e, s[i] / len, up(s[i] / len), up(s[i] / len + .4 / len)); }
          if (i < k - 1) { const o = base + i * 2; ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } }
        base += k * 2;
      }
      return { n: ix.length, flat: arch ? 1 : 0, vao: vao(() => { attr(0, new Float32Array(p), 4, gl.FLOAT); attr(1, new Float32Array(m), 4, gl.FLOAT); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(ix), gl.STATIC_DRAW); }) };
    };
    this.border = strip(data.outline); this.rail = strip([data.rail]); this.strip = strip;
  }

  resize(w, h) {
    if (w === this.w && h === this.h) return;
    const { gl } = this; this.w = w; this.h = h;
    if (this.ms) { gl.deleteFramebuffer(this.ms.f); gl.deleteRenderbuffer(this.ms.c); gl.deleteRenderbuffer(this.ms.d); for (const t of [this.hdr, ...this.mips]) { gl.deleteFramebuffer(t.f); gl.deleteTexture(t.t); } }
    const rb = (fmt) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.msaa, fmt, w, h); return r; };
    const f = gl.createFramebuffer(), c = rb(gl.RGBA16F), d = rb(gl.DEPTH_COMPONENT24);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    this.ms = { f, c, d }; this.hdr = this.target(7, gl.RGBA16F, w, h); this.mips = [];
    for (let i = 1; i <= this.levels; i++) this.mips.push(this.target(8, gl.RGBA16F, Math.max(2, w >> i), Math.max(2, h >> i)));
  }

  full(target) { const { gl } = this; gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null); gl.viewport(0, 0, target ? target.w : this.w, target ? target.h : this.h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  bind(unit, t) { const { gl } = this; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }

  camera(cam) {
    const eye = [cam.eye[0], cam.eye[1] * EX, cam.eye[2]], tgt = [cam.to[0], cam.to[1] * EX, cam.to[2]];
    const P = perspective(cam.fov * Math.PI / 180, this.w / this.h, .8, 900, cam.ox || 0, cam.oy || 0), V = lookAt(eye, tgt), VP = mul(P, V);
    return { eye, P, V, VP, IVP: invert(VP), px: this.h * P[5] / 2 };
  }

  render(s) {
    const { gl } = this, pal = palette(s.day), c = this.camera(s.cam); this.last = c;
    const el = s.sunEl ?? lerp(-7, 9.5, s.day), az = (s.sunAz ?? 74) * Math.PI / 180, ce = Math.cos(el * Math.PI / 180);
    const sun = [Math.sin(az) * ce, Math.sin(el * Math.PI / 180), -Math.cos(az) * ce];
    const dip = 2 * Math.sqrt(Math.max(c.eye[1], 0) / CURVE), ev = el * Math.PI / 180 - dip * 1.02; // 画面で見える太陽は、丸みで下がった地平線に合わせる
    const sunV = [Math.sin(az) * Math.cos(ev), Math.sin(ev), -Math.cos(az) * Math.cos(ev)];
    const u = { ...this.box, uDip: dip, uSunV: sunV, uVP: c.VP, uIVP: c.IVP, uEye: c.eye, uRes: [this.w, this.h], uT: s.t, uDay: s.day, uPx: c.px,
      uZen: pal.zen, uMid: pal.mid, uHor: pal.hor, uGlo: pal.glo, uSunC: pal.sun, uAmb: pal.amb, uKey: pal.key, uSun: sun, uStar: pal.star * (s.star ?? 1),
      uMoon: norm([-.55, .62, -.35]), uLuna: s.moon ?? 1, uLamp: s.lamp ?? 1, uWave: s.wave || 0, uHaze: s.haze ?? 1, uSea: s.sea ?? 1, uGrid: s.grid || 0, uCur: s.cur || [0, 0], uCurOn: s.curOn || 0, uFocus: s.focus ? s.focus.on : 0 };
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.vao0);
    const key = el > -6 ? el.toFixed(1) : 'n';
    if (key !== this.sunKey) { this.sunKey = key; this.use('shade', u); this.full(this.sh); this.bind(6, this.sh.t); }

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms.f); gl.viewport(0, 0, this.w, this.h); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    this.use('sky', u); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
    this.use('land', { ...u, uN: this.land.size, uC: s.center || [4, 0] }); gl.bindVertexArray(this.land.vao); gl.drawElements(gl.TRIANGLES, this.land.n, gl.UNSIGNED_INT, 0);

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    const line = (m, v) => { if (v && v.op > .003) { this.use('line', { ...u, uFlat: m.flat, uW: v.w, uLift: v.lift ?? .35, uCol: v.col, uOp: v.op, uDash: [v.draw ?? 1.01, v.run ?? -1, v.len ?? .05, v.glow ?? 0] }); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, v.only ? v.only[1] : m.n, gl.UNSIGNED_INT, v.only ? v.only[0] * 4 : 0); } };
    const k = this.h / 900; const W = (v) => v && { ...v, w: v.w * Math.max(1, k) };
    line(this.border, W(s.border)); line(this.rail, W(s.rail)); if (s.extra) for (const [m, v] of s.extra) line(m, W(v));

    if ((s.lamp ?? 1) > .003 || s.morph > 0) {
      const f = s.figure || { x: 0, y: .3, w: .7, d: 46 }, half = f.d * f.w / c.P[0], X = f.d * (f.x + c.P[8]) / c.P[0], Y = f.d * (f.y + c.P[9]) / c.P[5];
      const plane = mul(invert(c.V), [half, 0, 0, 0, 0, half, 0, 0, 0, 0, half, 0, X, Y, -f.d, 1]);
      gl.bindVertexArray(this.dots);
      if (s.day < .9 && (s.lamp ?? 1) > .003) { this.use('dot', { ...u, uMirror: s.mirror ?? 1, uSize: s.size ?? 1 }); gl.drawArrays(gl.POINTS, 0, this.count * .5 | 0); }
      this.use('dot', { ...u, uMirror: 0, uPlane: plane, uShape: s.shape || [1, 0, 0], uMorph: s.morph || 0, uGate: s.gate ?? .6, uSize: s.size ?? 1 });
      if (s.morph > .55) gl.disable(gl.DEPTH_TEST);
      gl.drawArrays(gl.POINTS, 0, this.count);
    }
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.bindVertexArray(this.vao0);

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.hdr.f);
    gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    let src = this.hdr;
    this.mips.forEach((m, i) => { this.bind(7, src.t); this.use('down', { uTx: [1 / src.w, 1 / src.h], uKnee: i ? 0 : (s.knee ?? .55) }); this.full(m); src = m; });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = this.mips.length - 1; i > 0; i--) { const a = this.mips[i], b = this.mips[i - 1]; this.bind(7, a.t); this.use('up', { uTx: [1 / a.w, 1 / a.h], uK: .85 }); this.full(b); }
    gl.disable(gl.BLEND);
    this.bind(7, this.hdr.t); this.bind(8, this.mips[0].t); this.bind(9, this.mips[2].t);
    const sp = project(c.VP, [c.eye[0] + sunV[0] * 300, c.eye[1] + sunV[1] * 300, c.eye[2] + sunV[2] * 300]);
    this.use('out', { uExp: pal.exp * (s.exp ?? 1), uBloom: s.bloom ?? .16, uWhite: s.white || 0, uVig: s.vig ?? .45, uSeed: (s.t * 60) % 97, uSunP: [sp[0] * .5 + .5, sp[1] * .5 + .5], uRay: sp[2] > 0 && el > -3 ? (s.ray ?? .9) * clamp((el + 3) / 4) * clamp((16 - el) / 6) : 0, uAsp: this.w > this.h ? [this.w / this.h / 1.6, 1] : [1, this.h / this.w / 1.6] });
    this.full(null);
  }

  // 地名などをHTMLで重ねるための画面上の位置（0〜1）
  place(x, z, up = .3) { const e = this.last.eye, y = at(this.data.hi, x, z) * EX + up - ((x - e[0]) ** 2 + (z - e[2]) ** 2) / CURVE, p = project(this.last.VP, [x, y, z]); return [p[0] * .5 + .5, .5 - p[1] * .5, p[2]]; }
  // 画面上の点（-1〜1）が指している地面の位置
  ground(nx, ny) {
    const { eye: e, IVP } = this.last, h = [nx, ny, 1, 1].reduce((a, v, i) => { for (let k = 0; k < 4; k++) a[k] += IVP[i * 4 + k] * v; return a; }, [0, 0, 0, 0]);
    const d = [h[0] / h[3] - e[0], h[1] / h[3] - e[1], h[2] / h[3] - e[2]], t = d[1] < 0 ? -e[1] / d[1] : 1e4; return [e[0] + d[0] * t, e[2] + d[2] * t];
  }
  destroy() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}

function blur(src, w, h, r) {
  if (r < 1) return src;
  const t = new Float32Array(w * h), o = new Float32Array(w * h), k = 1 / (2 * r + 1), c = (v, m) => (v < 0 ? 0 : v > m ? m : v);
  for (let y = 0; y < h; y++) { let s = 0; const b = y * w; for (let x = -r; x <= r; x++) s += src[b + c(x, w - 1)]; for (let x = 0; x < w; x++) { t[b + x] = s * k; s += src[b + c(x + r + 1, w - 1)] - src[b + c(x - r, w - 1)]; } }
  for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[c(y, h - 1) * w + x]; for (let y = 0; y < h; y++) { o[y * w + x] = s * k; s += t[c(y + r + 1, h - 1) * w + x] - t[c(y - r, h - 1) * w + x]; } }
  return o;
}

// つなぎ目のない起伏の模様。R=なめらかなノイズ、GB=細かい尾根の傾き、A=細かい尾根の高さ
function detail(n) {
  const layer = (cells, seed) => {
    const rnd = random(seed), g = Array.from({ length: cells * cells }, () => { const a = rnd() * 6.2832; return [Math.cos(a), Math.sin(a)]; }), o = new Float32Array(n * n), f = (t) => t * t * t * (t * (t * 6 - 15) + 10);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = x / n * cells, v = y / n * cells, i = u | 0, j = v | 0, a = u - i, b = v - j;
      const d = (p, q) => { const e = g[((j + q) % cells) * cells + ((i + p) % cells)]; return e[0] * (a - p) + e[1] * (b - q); };
      o[y * n + x] = lerp(lerp(d(0, 0), d(1, 0), f(a)), lerp(d(0, 1), d(1, 1), f(a)), f(b));
    }
    return o;
  };
  const base = layer(8, 43), h = new Float32Array(n * n), px = new Uint8Array(n * n * 4);
  for (const [cells, amp] of [[7, 1], [15, .52], [31, .27], [63, .13]]) { const l = layer(cells, cells * 3 + 1); for (let i = 0; i < h.length; i++) h[i] += (.5 - Math.min(Math.abs(l[i]) * 2.1, 1)) * amp; }
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
    const dx = h[y * n + ((x + 1) % n)] - h[y * n + ((x + n - 1) % n)], dy = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x];
    px[i * 4] = clamp(base[i] * .78 + .5) * 255; px[i * 4 + 1] = clamp(dx * 3.2 + .5) * 255; px[i * 4 + 2] = clamp(dy * 3.2 + .5) * 255; px[i * 4 + 3] = clamp(h[i] * .42 + .46) * 255;
  }
  return px;
}
