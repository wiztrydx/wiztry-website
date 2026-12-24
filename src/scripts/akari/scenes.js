// 場面ごとのカメラ・空・灯りの決めごと。位置はkm（x=東, 高さ, z=南）
import { clamp, lerp, mix3, smooth } from './math.js';

export const OFFICE = [-.79, 1.10]; // 熊本駅前の事務所（国土地理院の住所検索 130.691574, 32.790062）
const BLUE = [.22, .58, 1.25], GOLD = [1, .70, .34];

// w=横長の画面, t=縦長の画面
const CAMS = {
  a: { w: { eye: [-50, 5.6, 27], to: [32, .3, -9], fov: 26, ox: .24, oy: .10 }, t: { eye: [-50, 5.8, 27], to: [22, .3, -5], fov: 44, ox: -.05, oy: -.20 } },
  b: { w: { eye: [-50, 62, 98], to: [-2, 0, 16], fov: 37, ox: .32, oy: .02 }, t: { eye: [-30, 104, 104], to: [-4, 0, 20], fov: 52, ox: 0, oy: .27 } },
  c: { w: { eye: [-58, 14, 50], to: [14, 0, -2], fov: 32, ox: 0, oy: -.20 }, t: { eye: [-58, 14, 50], to: [10, 0, 0], fov: 50, ox: 0, oy: -.10 } },
  d: { w: { eye: [8, 3, 5], to: [38, .6, -10], fov: 32, ox: .10, oy: .05 }, t: { eye: [2, 4.6, 9.5], to: [36, .4, -9.5], fov: 50, ox: 0, oy: -.06 } },
  e: { w: { eye: [35, 4.4, -7.5], to: [-12, .1, 5], fov: 31, ox: -.24, oy: .10 }, t: { eye: [33, 4.6, -7], to: [-10, .1, 4], fov: 46, ox: 0, oy: -.12 } },
  m: { w: { eye: [-25.5, 84, 114.7], to: [-3.5, 0, 19], fov: 37, ox: .40, oy: -.01 }, t: { eye: [-20, 88, 110], to: [-3.5, 0, 20], fov: 38, ox: 0, oy: -.02 } },
};
const cam = (k, tall) => CAMS[k][tall ? 't' : 'w'];
const blend = (a, b, t) => ({
  eye: [lerp(a.eye[0], b.eye[0], t), Math.exp(lerp(Math.log(a.eye[1]), Math.log(b.eye[1]), t)), lerp(a.eye[2], b.eye[2], t)],
  to: mix3(a.to, b.to, t), fov: lerp(a.fov, b.fov, t), ox: lerp(a.ox, b.ox, t), oy: lerp(a.oy, b.oy, t),
});

// スクロール量pに対する場面の割り当て。切り替わりの前後に、止まって読める区間を置く
export const BEATS = { b: [.17, .33], bEnd: .43, c: [.47, .62], cEnd: .73, d: [.75, .93] };
export const beatOf = (p) => (p < .13 ? 'a' : p < .45 ? 'b' : p < .75 ? 'c' : 'd');

export function stage(p, t, tall, mouse) {
  const kb = smooth(.05, .29, p), kc = smooth(.43, .58, p), kd = smooth(.74, .97, p);
  const w = { eye: [0, 0, 0] };
  let c = blend(cam('a', tall), cam('b', tall), kb); c = blend(c, cam('c', tall), kc); c = blend(c, cam('d', tall), kd);
  const drift = 1 - .6 * kb, m = mouse || [0, 0];
  w.eye = [c.eye[0] + (Math.sin(t * .05) * 1.3 + m[0] * 2.2) * drift, c.eye[1] * (1 + .02 * Math.sin(t * .07) - m[1] * .05), c.eye[2] + (Math.cos(t * .043) * 1.1 + m[0] * 1.1) * drift];
  const over = kb * (1 - kc), morph = smooth(.45, .60, p) * (1 - smooth(.75, .86, p));
  const day = .015 * kc + (tall ? .50 : .57) * smooth(.76, 1, p);
  return {
    t, day, sunAz: tall ? 65 : 66, haze: lerp(1, .25, over), size: lerp(lerp(1, 2.8, over), 1.25, kc * (1 - kd)), sea: 1,
    cam: { ...c, eye: w.eye }, bloom: .16 + .05 * morph, exp: 1 - .13 * smooth(.84, 1, p), vig: tall ? .3 : .45,
    border: { w: 2.5, col: BLUE, draw: smooth(.12, .31, p) * 1.01, op: .92 * smooth(.10, .16, p) * (1 - smooth(.44, .54, p)) },
    rail: { w: 2.1, col: GOLD, draw: smooth(.18, .33, p) * 1.01, op: smooth(.17, .22, p) * (1 - smooth(.44, .54, p)), run: (t * .16) % 1.25 - .1, len: .035, glow: 7 },
    morph, gate: .74, figure: tall ? { x: 0, y: .46, w: .78, d: 46 } : { x: 0, y: .34, w: .40, d: 46 },
    lamp: 1, ray: .9, star: (1 - .5 * over) * (tall ? .62 : 1),
  };
}

// 最後のご案内：阿蘇の上から西の海へ、夕暮れの熊本を見わたす
export function dusk(q, t, tall, mouse) {
  const c = cam('e', tall), m = mouse || [0, 0];
  return { t, day: lerp(.34, .17, smooth(.1, .9, q)), sunAz: 262, sunEl: lerp(-1.6, -5.5, smooth(.1, .9, q)), sea: .0, haze: .9, size: 1.15, lamp: lerp(.7, 1.15, smooth(.05, .7, q)),
    cam: { ...c, eye: [c.eye[0] + Math.sin(t * .05) * .8 + m[0] * 1.2, c.eye[1] * (1 - m[1] * .05), c.eye[2] + Math.cos(t * .04) * .8] }, vig: .4, star: .8, bloom: .17 };
}

// 事務所から各市町村の役所・役場へ伸びる弧（1本あたりROAD個の点）
export const ROAD = 40;
export const roads = (e, towns) => e.strip(towns.map(([x, z]) => { const p = new Float32Array(ROAD * 2); for (let i = 0; i < ROAD; i++) { const q = i / (ROAD - 1); p[i * 2] = lerp(OFFICE[0], x, q); p[i * 2 + 1] = lerp(OFFICE[1], z, q); } return p; }), (q, len) => Math.sin(q * Math.PI) * len * .17);
// 相談の灯り：県内のあちこちから、事務所へ向かって飛ぶ。はじめの3本はページ末のご案内、続く4本はお問い合わせの画面で使う
const FROM = [[27, -7], [13, 9], [5, -13], [27, -7], [-7, -12], [15, 12], [-13, 20]];
export const calls = (e) => e.strip(FROM.map(([x, z]) => { const p = new Float32Array(ROAD * 2); for (let i = 0; i < ROAD; i++) { const q = i / (ROAD - 1); p[i * 2] = lerp(x, OFFICE[0], q); p[i * 2 + 1] = lerp(z, OFFICE[1], q); } return p; }), (q, len) => Math.sin(q * Math.PI) * len * .15);
export const roadOf = (i) => [i * (ROAD - 1) * 6, (ROAD - 1) * 6];

// 訪問エリアの地図。夜の県全体を見下ろし、選んだ市町村へ少し寄る。viewは {at:見る先, k:寄り具合, on:選んだ市町村の明るさ}
export function map(view, t, tall, mouse, fan = 1) {
  const c = cam('m', tall), m = mouse || [0, 0], k = view.k, g = view.at;
  const to = [c.to[0] + (g[0] - c.to[0]) * .22 * k, 0, c.to[2] + (g[1] - c.to[2]) * .22 * k], a = -.10 * m[0] + .045 * Math.sin(t * .11), r = 1 - .13 * k;
  const dx = c.eye[0] - c.to[0], dz = c.eye[2] - c.to[2];
  return { t, day: 0, haze: .16, sea: .7, moon: 2.1, size: 2.3, lamp: .82, star: 0, ray: 0, exp: 1.28, vig: .5, bloom: .19,
    cam: { ...c, to, eye: [to[0] + (dx * Math.cos(a) - dz * Math.sin(a)) * r, c.eye[1] * r * (1 - m[1] * .05), to[2] + (dx * Math.sin(a) + dz * Math.cos(a)) * r] },
    border: { w: 2.4, col: BLUE, op: .95 }, focus: { on: view.on }, fan: { w: 2.2, col: [1.25, .74, .30], op: .62 - .42 * k, lift: .3, draw: fan * 1.02, run: fan < 1 ? fan : (t * .21) % 1.5, len: .05, glow: 5 } };
}

// 下層ページの見晴らし場所。どのページも同じ熊本の中にあり、ページを移るとカメラがここへ飛ぶ。w=横長の帯, n=スマホの帯
const RAIL = { w: 2.1, col: GOLD, op: .85, len: .05, glow: 7 }, EDGE = { w: 2.4, col: BLUE, op: .9 };
const VIEWS = {
  about: { w: { eye: [-15, 3, 13], to: [6, .2, -4], fov: 24, ox: .24, oy: 0 }, n: { eye: [-15, 3.4, 13], to: [6, .2, -4], fov: 31, ox: 0, oy: -.24 }, size: 1.3 },
  service: { w: { eye: [35, 4.4, -7.5], to: [-12, .1, 5], fov: 24, ox: .24, oy: .06 }, n: { eye: [35, 4.6, -7.5], to: [-12, .1, 5], fov: 31, ox: .1, oy: -.2 }, day: .26, sunAz: 262, sunEl: -3, sea: 0, haze: .9, size: 1.15 },
  works: { w: { eye: [-22, 9, 62], to: [2, 0, -2], fov: 24, ox: .24, oy: .03 }, n: { eye: [-22, 10, 62], to: [0, 0, 2], fov: 29, ox: 0, oy: -.22 }, size: 1.5, rail: RAIL },
  media: { w: { eye: [8, 3, 5], to: [38, .6, -10], fov: 24, ox: .22, oy: .06 }, n: { eye: [6, 3.6, 6], to: [38, .6, -10], fov: 32, ox: .08, oy: -.16 }, day: .5, sunAz: 66, exp: .92, ray: .7 },
  blog: { w: { eye: [-66, 12, 64], to: [0, 0, 4], fov: 23, ox: .24, oy: .04 }, n: { eye: [-60, 12, 60], to: [0, 0, 6], fov: 29, ox: .1, oy: -.22 }, size: 1.5 },
  projects: { w: { eye: [-34, 60, 96], to: [2, 0, 18], fov: 33, ox: .32, oy: .04 }, n: { eye: [-30, 66, 96], to: [0, 0, 16], fov: 40, ox: 0, oy: -.2 }, haze: .25, size: 2.4, border: EDGE, rail: RAIL },
  city: { w: { eye: [-12, 16, 22], to: [1, 0, -1], fov: 26, ox: .24, oy: 0 }, n: { eye: [-12, 17, 22], to: [1, 0, 0], fov: 34, ox: 0, oy: -.2 }, haze: .4, size: 1.6 },
  north: { w: { eye: [-40, 9, -26], to: [8, 0, 4], fov: 24, ox: .22, oy: .05 }, n: { eye: [-40, 10, -26], to: [6, 0, 4], fov: 31, ox: 0, oy: -.2 }, size: 1.4 },
  // ブログの記事：八代の上空から北を見る。左の海の上に題を置く
  post: { w: { eye: [-9, 6, 34], to: [1, 0, -4], fov: 24, ox: .33, oy: .1 }, n: { eye: [-10, 8, 34], to: [1, 0, -2], fov: 33, ox: .06, oy: -.3 }, day: .24, sunAz: 70, sunEl: -5, size: 1.3, rail: RAIL },
  // お問い合わせ：画面いっぱいの夜景。右に記入欄を置くので、街と事務所は左下に見せる
  contact: { w: { eye: [-11, 2.2, 11.5], to: [4, .3, -4.5], fov: 40, ox: -.56, oy: -.4 }, n: { eye: [-12, 2.4, 12.5], to: [3, .3, -3], fov: 44, ox: -.1, oy: -.56 }, size: 1.25, full: true },
  // ページが見つからないとき：灯りが舞い上がり、404の形にそろう
  lost: { w: { eye: [-58, 14, 50], to: [14, 0, -2], fov: 32, ox: 0, oy: -.34 }, n: { eye: [-58, 14, 50], to: [10, 0, 0], fov: 50, ox: 0, oy: -.42 }, size: 1.25, gate: .74, word: '404', fig: { w: { x: 0, y: .44, w: .36, d: 46 }, n: { x: 0, y: .52, w: .74, d: 46 } }, full: true },
  thanks: { w: { eye: [-13, 2, 12.5], to: [5, .35, -5], fov: 40, ox: -.05, oy: -.42 }, n: { eye: [-13, 2.2, 12.5], to: [5, .35, -5], fov: 48, ox: -.08, oy: -.42 }, size: 1.25, full: true },
};
// ratio=横÷縦, thin=スマホやタブレットの並び
export function view(name, t, ratio, thin, mouse) {
  const { w, n, full, fig, ...look } = VIEWS[name] || VIEWS.about, slim = full ? thin : ratio < 1.5, c = slim ? n : w, m = mouse || [0, 0], a = .028 * Math.sin(t * .09) - .05 * m[0];
  const dx = c.eye[0] - c.to[0], dz = c.eye[2] - c.to[2], run = (t * .16) % 1.25 - .1;
  return { t, day: 0, haze: .8, sea: 1, size: 1.3, lamp: 1, star: 1, vig: .38, bloom: .17, ...look, ...(fig && { figure: fig[slim ? 'n' : 'w'], shape: [1, 0, 0] }), ...(look.rail && { rail: { ...look.rail, run } }),
    cam: { ...c, eye: [c.to[0] + dx * Math.cos(a) - dz * Math.sin(a), c.eye[1] * (1 + .03 * Math.sin(t * .07) - m[1] * .05), c.to[2] + dx * Math.sin(a) + dz * Math.cos(a)] } };
}

// ページからページへ：前の場所から次の場所へ、向きを変えながらひと続きに飛ぶ
const BASE = { haze: 1, size: 1, sea: 1, lamp: 1, star: 1, ray: .9, moon: 1, exp: 1, vig: .45, bloom: .16, sunAz: 74, day: 0, morph: 0, wave: 0, gate: .74 };
const aim = ({ eye, to }) => { const x = to[0] - eye[0], z = to[2] - eye[2]; return [Math.atan2(x, z), (to[1] - eye[1]) / Math.hypot(x, z)]; };
const fade = (a, b, k) => (a && b ? { ...b, op: lerp(a.op, b.op, k), w: lerp(a.w, b.w, k) } : a ? { ...a, op: a.op * (1 - smooth(0, .45, k)) } : b && { ...b, op: b.op * smooth(.5, 1, k), draw: smooth(.45, 1, k) * 1.01 });
export const far = (a, b) => Math.hypot(a.eye[0] - b.eye[0], a.eye[2] - b.eye[2]);
export function fly(a, b, k) {
  const o = { ...b }, A = aim(a.cam), B = aim(b.cam), hop = Math.sin(k * Math.PI), far_ = far(a.cam, b.cam);
  for (const [n, v] of Object.entries(BASE)) o[n] = lerp(a[n] ?? v, b[n] ?? v, k);
  o.sunEl = lerp(a.sunEl ?? lerp(-7, 9.5, a.day), b.sunEl ?? lerp(-7, 9.5, b.day), k);
  let turn = (B[0] - A[0]) % (Math.PI * 2); if (turn > Math.PI) turn -= Math.PI * 2; if (turn < -Math.PI) turn += Math.PI * 2;
  const c = blend(a.cam, b.cam, k), yaw = A[0] + turn * k, tilt = lerp(A[1], B[1], k) - .10 * hop * Math.min(1, far_ / 60);
  const eye = [c.eye[0], c.eye[1] * (1 + hop * Math.min(.9, far_ / 90)), c.eye[2]];
  o.cam = { ...c, eye, to: [eye[0] + Math.sin(yaw) * 40, eye[1] + tilt * 40, eye[2] + Math.cos(yaw) * 40] };
  o.border = fade(a.border, b.border, k); o.rail = fade(a.rail, b.rail, k); if (a.morph) { o.shape = a.shape; o.figure = a.figure; }
  o.extra = [...(a.extra || []).map(([m, v]) => [m, fade(v, null, k)]), ...(b.extra || []).map(([m, v]) => [m, fade(null, v, k)])];
  return o;
}
export { clamp };
