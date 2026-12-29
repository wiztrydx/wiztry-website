// 描画の進行役。ワーカーの中でも、対応しない環境では画面側でも、同じものを動かす
import { load } from './data.js';
import { Engine, supported } from './engine.js';
import { clamp, smooth } from './math.js';
import { beatOf, calls, dusk, far, fly, map, OFFICE, roadOf, roads, stage, view } from './scenes.js';

const MARK = 'A\u200aX'; // 冒頭の場面で灯りが描く文字。AとXの足元がくっつかないよう、細い空白をはさむ

export class Runner {
  constructor(canvas, post, frame) { Object.assign(this, { canvas, post, frame, s: { slot: 'stage', p: 0, q: 0, mouse: [0, 0], on: false }, p: null, m: [0, 0], scale: 1, slow: 0, n: 0 }); }

  async start({ url, tier }) {
    try {
      const gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
      if (!supported(gl)) throw new Error('webgl2');
      const data = await load(url);
      this.engine = new Engine(gl, data, tier === 's' ? { count: 26000, mesh: [300, 240], msaa: 2, shadow: 256, levels: 5 } : { count: 90000, mesh: [520, 420], msaa: 4, shadow: 384, levels: 6 });
      this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!this.dead) this.fail('lost'); });
      this.clock = 10; this.wave = performance.now() + 900; if (this.s.town) this.pick(this.s.town); this.frame(this.tick);
      this.post({ type: 'ready' });
    } catch (e) { this.fail(String(e && e.message)); }
  }

  fail(reason) { this.dead = true; this.post({ type: 'fail', reason }); }
  set(state) {
    if (state.w && (state.w !== this.w || state.h !== this.h)) { this.w = state.w; this.h = state.h; this.dirty = true; }
    if (state.slot && state.slot !== this.s.slot) { this.p = null; this.q = null; this.dirty = true; }
    if (state.ask !== undefined && state.ask !== this.s.ask) this.fresh = 0;
    if (state.ground && this.engine) { const g = this.engine.ground(...state.ground); this.post({ type: 'ground', x: g[0], z: g[1] }); return; }
    if (state.wave) this.wave = performance.now();
    if (state.call !== undefined) this.ring(state.call);
    if (state.fly !== undefined && state.fly !== this.flew) {
      // 別のページへ来た。前のページで選んだものは忘れ、いまの場所から飛び立つ
      if (this.was) { this.from = reframe(this.was, this.wasA / (this.w / this.h)); this.flyAt = 0; this.wave = performance.now() + 2300; this.sel = this.calls = this.fanAt = this.f0 = this.rise = this.view = undefined; this.full = 0; }
      this.flew = state.fly;
    }
    if (state.town !== undefined && this.engine) this.pick(state.town);
    Object.assign(this.s, state); this.moved = performance.now();
  }

  // 市町村を選ぶ。{ i:並び順, rings:形 }。nullで選択なし
  pick(town) { this.sel = town && { i: town.i, t: performance.now() }; if (town) this.engine.mask(town.rings); }

  // 相談の項目を選ぶたびに、県内のどこかから事務所へ灯りが飛ぶ。{ n:何本目, all:すべて選んだ }
  ring({ n, all }) { const now = performance.now(); this.calls ??= []; if (n !== undefined) this.calls[n] = now; this.full = all ? this.full || now + 1500 : 0; this.rang = now; }
  // 飛んできた灯りを描き足す。届くたびに波紋が広がり、街が少しずつ明るくなる。baseは出発地の並びの先頭
  arrive(st, now, base) {
    const mesh = this.paths ??= calls(this.engine); let glow = 0; st.extra = [];
    this.calls.forEach((at, i) => { const a = (now - at) / 1000, hit = a - 1.15; st.extra.push([mesh, { only: roadOf(base + i), w: 3.4, col: [1.7, .92, .34], op: this.full ? 1 : 1 - .45 * smooth(1.6, 3, a), lift: .3, draw: smooth(0, 1.15, a) * 1.01, run: a < 1.15 ? smooth(0, 1.15, a) : (a - 1.15) / 2.1 % 1.6, len: .09, glow: 6 }]); if (hit > 0) { glow += .16 * smooth(0, .4, hit) + .5 * Math.exp(-hit * 2.2); if (hit < 3.6) st.wave = hit / 3.6; } });
    st.lamp += glow + (this.full ? .3 * smooth(0, 900, now - this.full) : 0);
  }

  tick = (now) => {
    if (this.dead) return;
    this.frame(this.tick);
    const s = this.s; if (!s.on || !this.w) { this.last = 0; return; }
    const idle = now - (this.moved || 0) > 1400 && s.slot !== 'map' && !this.from && !(this.calls && now - this.rang < 5000);
    if (idle && this.last && now - this.last < 30) return; // 動きが無いときは毎秒30コマに抑えて電池を守る
    const dt = this.last ? Math.min(.1, (now - this.last) / 1000) : .016;
    if (this.last && !idle) this.adapt(now - this.last);
    this.last = now;
    if (!s.hold) this.clock += dt;
    const k = 1 - Math.exp(-dt * 7.5), e = this.engine, t = this.clock;
    this.p = this.p === null ? s.p : this.p + (s.p - this.p) * k; this.q = this.q == null ? s.q : this.q + (s.q - this.q) * k;
    const mk = 1 - Math.exp(-dt * 3); this.m = [this.m[0] + (s.mouse[0] - this.m[0]) * mk, this.m[1] + (s.mouse[1] - this.m[1]) * mk];
    if (this.dirty) { const f = this.scale; this.canvas.width = Math.max(2, Math.round(this.w * f)); this.canvas.height = Math.max(2, Math.round(this.h * f)); e.resize(this.canvas.width, this.canvas.height); this.dirty = false; }
    // 最初の灯りの弧は、画面に初めて描くときから数えて出す（裏のタブや遅い機械で、見えないうちに終わらせない）
    if (!this.n && !this.from) this.wave = now + 250;
    const tall = this.h > this.w * 1.05; let st;
    if (s.slot === 'map') {
      this.fan ??= s.towns && roads(e, s.towns); this.fanAt ??= now;
      const v = this.view ??= { at: [0, 16], k: 0 }, to = this.sel ? s.towns[this.sel.i] : [0, 16], go = 1 - Math.exp(-dt * 3.4), age = this.sel ? (now - this.sel.t) / 1000 : 0;
      v.at = [v.at[0] + (to[0] - v.at[0]) * go, v.at[1] + (to[1] - v.at[1]) * go]; v.k += ((this.sel ? 1 : 0) - v.k) * go; v.on = this.sel ? smooth(.12, .8, age) : 0;
      st = map(v, t, tall, this.m, smooth(0, 1, (now - this.fanAt) / 1900));
      if (this.fan) { st.extra = [[this.fan, st.fan]]; if (this.sel) st.extra.push([this.fan, { only: roadOf(this.sel.i), w: 3.6, col: [1.6, .78, .26], op: 1, lift: .35, draw: smooth(0, .75, age) * 1.01, run: age < .8 ? -1 : (age - .8) / 1.7 % 1.5, len: .10, glow: 3 }]); }
    } else if (s.slot === 'dusk') {
      st = dusk(this.q, t, tall, this.m);
      if (this.calls) this.arrive(st, now, 0);
    } else if (s.slot === 'view') {
      st = view(s.view, t, this.w / this.h, s.thin, this.m); if (this.calls) this.arrive(st, now, 3);
      if (st.word) { e.spell(st.word); this.wrote ??= now; st.morph = smooth(.3, 4.2, (now - this.wrote) / 1000); st.bloom += .05 * st.morph; }
    }
    else {
      st = stage(this.p, t, tall, this.m);
      if (s.g > 0) { st.white = clamp(s.g / .34); st.cam.fov *= 1 - .16 * st.white * st.white; } // 朝の光が満ちる。光へ向かって、少し進む
      // 灯りは「AX」の形に集まる。形は変えず、下の3つの実績を順番に照らす
      if (this.p > .3 || e.word === MARK) { if (e.word !== MARK) { e.spell(MARK); this.wrote = undefined; } st.word = MARK; }
      if (st.morph > .35) { this.f0 ??= now; } else if (st.morph < .02) this.f0 = null;
      const c = this.f0 && !s.hold ? (now - this.f0) / 1000 : 0, step = 4.2, i = Math.floor(c / step) % 3, f = smooth(0, 1, (c % step - (step - 1.2)) / 1.2);
      st.shape = [1, 0, 0];
      const show = f > .5 ? (i + 1) % 3 : i; if (show !== this.show) { this.show = show; this.post({ type: 'figure', i: show }); }
      if (this.p < .06 && now - this.wave > 10500 && !s.hold) this.wave = now; // 熊本駅から広がる波紋を、ときどき繰り返す
      const wt = (now - this.wave) / 3600; if (wt > 0 && wt < 1) st.wave = wt;
      // 最初の波紋といっしょに、事務所から県内45市町村へ灯りの弧が伸びる。その後は波紋のたびに光が走る
      if (s.towns && this.p < .2) { this.fan ??= roads(e, s.towns); this.rise ??= this.wave; const a = (now - this.rise) / 1000; if (a > 0) {
          const lap = wt > 0 && wt < 1, beat = Math.max(1 - .7 * smooth(3.2, 6, a), lap ? Math.sin(wt * Math.PI) ** .7 : 0); // 伸びきったら薄くして、文字を読みやすくする
          st.extra = [[this.fan, { w: 1.9, col: [1.25, .74, .30], op: .52 * beat * (1 - smooth(.05, .17, this.p)), lift: .3, draw: smooth(0, 2.3, a) * 1.02, run: a < 2.3 ? smooth(0, 2.3, a) : lap ? wt * 1.3 : -1, len: .06, glow: 6 }]];
        } }
      // カーソルのまわりの灯りを、提灯をかざしたように明るくする
      const near = s.touch && this.p < .1 ? 1 : 0; this.lit = (this.lit || 0) + (near - (this.lit || 0)) * mk;
      if (this.lit > .01) { st.cur = e.last ? e.ground(this.m[0], -this.m[1]) : [0, 0]; st.curOn = this.lit; }
    }
    // ページを移ったときは、前の場所からここまで飛んでくる
    if (this.from) { this.flyAt ||= now; const k = (now - this.flyAt) / (1900 + Math.min(1300, far(this.from.cam, st.cam) * 13)); if (k >= 1) this.from = null; else { const o = 1 - (1 - k) ** 2.4; st = fly(this.from, st, o * o * (3 - 2 * o)); } }
    if (e.word && !st.word && !st.morph) { e.spell(null); this.wrote = undefined; }
    this.was = st; this.wasA = this.w / this.h; e.render(st);
    if (s.slot === 'map') this.post({ type: 'pin', at: [e.place(...OFFICE), this.sel ? e.place(...s.towns[this.sel.i]) : null] });
    if (s.labels && s.slot === 'stage' && this.p > .1 && this.p < .5) this.post({ type: 'labels', at: s.labels.map(([x, z]) => e.place(x, z)) });
    this.n++; if (this.fresh !== undefined && ++this.fresh === 3) this.post({ type: 'shown', ask: s.ask });
  };

  // 遅い機種では、描く細かさを少しずつ下げる。下げ切っても重いときは静止画に戻す
  adapt(ms) {
    if (this.n < 12 || ms > 250) return;
    this.slow = this.slow * .92 + ms * .08; this.hold = (this.hold || 0) + 1; if (this.hold < 26) return;
    if (this.slow > 27 && this.scale > .45) { this.scale = clamp(this.scale * .78, .45, 1); this.dirty = true; this.hold = 0; this.slow = 16; }
    else if (this.slow > 70 && this.scale <= .45) this.fail('slow');
  }
  stop() { this.dead = true; this.engine?.destroy(); }
}
// 画面の縦横の比が変わっても、飛び立つ瞬間の見え方が前のページとそろうように、画角とずらし量を合わせる（r = 前の比 ÷ 次の比）
function reframe(s, r) { const c = s.cam; return { ...s, cam: { ...c, fov: Math.atan(Math.tan(c.fov * Math.PI / 360) * Math.max(1, r)) * 360 / Math.PI, ox: (c.ox || 0) * Math.min(1, r), oy: (c.oy || 0) * Math.min(1, 1 / r) } }; }
export { beatOf };
