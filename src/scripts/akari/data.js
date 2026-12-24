// tools/akari/build_data.py が書き出した地形・灯り・線のデータを読む
import { random } from './math.js';

export async function load(url, signal) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`data ${res.status}`);
  const raw = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const size = new DataView(raw).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, size)));
  const body = new Uint8Array(raw, 4 + size);

  // 平面予測の逆算
  const grid = (key, scale, add = 0) => {
    const g = head.grids[key], { w, h } = g, n = w * h, lo = g.o, hi = g.o + n;
    const q = new Int32Array(n), v = new Float32Array(n);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const z = body[lo + i] | (body[hi + i] << 8);
      const e = z & 1 ? -((z + 1) >> 1) : z >> 1;
      const p = y && x ? q[i - 1] + q[i - w] - q[i - w - 1] : x ? q[i - 1] : y ? q[i - w] : 0;
      v[i] = (q[i] = p + e) * scale + add;
    }
    return { ...g, v };
  };
  const path = (a, unit) => {
    const out = new Float32Array(a.length);
    for (let i = 0, x = 0, y = 0; i < a.length; i += 2) { out[i] = (x += a[i]) * unit; out[i + 1] = -(y += a[i + 1]) * unit; }
    return out; // x=東, z=南（km）
  };
  const cap = (k) => head.grids[k].c * 3;
  return {
    hi: grid('hi', .005), ho: grid('ho', .006),                       // 標高（km）
    ci: grid('ci', cap('ci') / 15, -cap('ci')), co: grid('co', cap('co') / 15, -cap('co')), // 海岸からの距離（km、海が負）
    li: grid('li', 1 / 31),                                            // 夜の明るさ（平方根）
    outline: head.outline.map((a) => path(a, head.unit)),
    rail: path(head.rail, head.unit),
    shapes: Object.fromEntries(Object.entries(head.shapes).map(([k, s]) => [k, dots(body, s)])),
  };
}

function dots(body, { w, h, o }) {
  const xy = [];
  for (let i = 0; i < w * h; i++) if (body[o + (i >> 3)] & (128 >> (i & 7))) xy.push(i % w, (i / w) | 0);
  return { w, h, xy: new Uint16Array(xy) };
}

export function at(g, x, z) { // x=東, z=南（km）
  const fx = (x - g.x) / g.c - .5, fy = (g.y + z) / g.c - .5;
  const x0 = Math.max(0, Math.min(g.w - 2, Math.floor(fx))), y0 = Math.max(0, Math.min(g.h - 2, Math.floor(fy)));
  const tx = Math.max(0, Math.min(1, fx - x0)), ty = Math.max(0, Math.min(1, fy - y0)), i = y0 * g.w + x0, v = g.v;
  return (v[i] * (1 - tx) + v[i + 1] * tx) * (1 - ty) + (v[i + g.w] * (1 - tx) + v[i + g.w + 1] * tx) * ty;
}

// 夜の明るさの地図から、灯りの粒を並べる。半分ほどは道に見えるよう網目の線の上へ寄せる
export function lights(d, count) {
  const { li, co, ci } = d, rnd = random(20261223), sum = new Float32Array(li.w * li.h + 1);
  const inner = (x, z) => x > ci.x + 1 && x < ci.x + ci.w * ci.c - 1 && -z < ci.y - 1 && -z > ci.y - ci.h * ci.c + 1;
  const weight = (x, z) => { // 熊本県の近くに粒を多めに配る（明るさは後で割り戻す）
    const r = Math.hypot(x - 2, z + 4);
    return .16 + .84 / (1 + (r / 62) ** 4);
  };
  for (let i = 0; i < li.w * li.h; i++) {
    const s = li.v[i], x = li.x + ((i % li.w) + .5) * li.c, z = -(li.y - (((i / li.w) | 0) + .5) * li.c);
    sum[i + 1] = sum[i] + (s > .16 ? (s ** 1.9) * weight(x, z) : 0);
  }
  const total = sum[sum.length - 1], pos = new Float32Array(count * 2), seed = new Uint8Array(count * 4);
  const cell = (ix, iz, size) => { // 網目のもとになる点
    let a = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ (size * 1000 | 0);
    a = Math.imul(a ^ (a >>> 13), 1274126177); a ^= a >>> 16;
    return [(ix + .15 + .7 * ((a & 1023) / 1023)) * size, (iz + .15 + .7 * (((a >>> 10) & 1023) / 1023)) * size];
  };
  const toRoad = (x, z, size) => {
    const ix = Math.floor(x / size), iz = Math.floor(z / size);
    let a = null, b = null, da = 1e9, db = 1e9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const c = cell(ix + i, iz + j, size), e = (c[0] - x) ** 2 + (c[1] - z) ** 2;
      if (e < da) { b = a; db = da; a = c; da = e; } else if (e < db) { b = c; db = e; }
    }
    const nx = b[0] - a[0], nz = b[1] - a[1], l = nx * nx + nz * nz;
    const t = ((a[0] + b[0]) / 2 - x) * nx + ((a[1] + b[1]) / 2 - z) * nz;
    return [x + nx * t / l, z + nz * t / l];
  };
  for (let k = 0; k < count; k++) {
    let x = 0, z = 0, s = 0;
    for (let tries = 0; tries < 6; tries++) {
      const r = rnd() * total;
      let lo = 0, hi = sum.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (sum[m] <= r) lo = m; else hi = m; }
      s = li.v[lo];
      x = li.x + ((lo % li.w) + rnd()) * li.c; z = -(li.y - (((lo / li.w) | 0) + rnd()) * li.c);
      const road = rnd();
      if (road < .72) [x, z] = toRoad(x, z, road < .34 ? 2.6 : s > .7 ? .8 : 1.35);
      x += (rnd() - .5) * .06; z += (rnd() - .5) * .06;
      if (at(inner(x, z) ? ci : co, x, z) > .03) break;
    }
    pos[k * 2] = x; pos[k * 2 + 1] = z;
    seed[k * 4] = rnd() * 255; seed[k * 4 + 1] = rnd() * 255; seed[k * 4 + 2] = rnd() * 255;
    seed[k * 4 + 3] = 255 * Math.min(1, (.35 + .65 * s) * (.55 + .45 / weight(x, z) ** .5 * .5));
  }
  return { pos, seed };
}
