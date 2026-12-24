// 画面側の進行役。スクロール位置を場面に直し、文字の出し入れと、3Dの置き場所の切り替えを受け持つ。
// 3Dの画面(World)はサイト全体でひとつだけ。ページを移っても作り直さず、次のページの置き場所へ移してカメラを飛ばす
import { rise } from './rise';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const SHOW = { a: [-2, -1, .045, .115], b: [.18, .235, .375, .43], c: [.50, .56, .70, .75], d: [.815, .885, 2, 3] };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const towns = () => [...document.querySelectorAll('[data-town]')].map((n) => n.dataset.town.split(',').map(Number));
let app, world, stop = ''; // stop = この訪問では静止画にする理由

class World {
  constructor() {
    this.small = Math.min(innerWidth, innerHeight) < 700 || (navigator.deviceMemory || 8) < 4 || (navigator.hardwareConcurrency || 8) < 4;
    this.cap = this.small ? 1.25e6 : 2.7e6; this.ask = 0; this.trip = 0; this.held = false;
    this.canvas = Object.assign(document.createElement('canvas'), { className: 'akari-canvas' }); this.canvas.setAttribute('aria-hidden', 'true');
  }
  async open(state) {
    const t = this.small ? 's' : 'l', init = { type: 'start', url: `/akari/kumamoto-${t}.bin`, tier: t, state }, { canvas } = this;
    const hear = (m) => { if (m.type === 'fail') { stop = m.reason; this.close(); if (world === this) world = null; app?.still(stop); } else app?.hear(m); };
    if (canvas.transferControlToOffscreen && typeof Worker === 'function' && !(navigator.vendor.startsWith('Apple') && !('getContextAttributes' in (window.OffscreenCanvasRenderingContext2D?.prototype || {})))) {
      const w = this.worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }), off = canvas.transferControlToOffscreen();
      w.onmessage = (e) => hear(e.data); w.onerror = () => hear({ type: 'fail', reason: 'worker' }); w.postMessage({ ...init, canvas: off }, [off]); this.out = (s) => w.postMessage({ type: 'state', state: s });
    } else {
      const { Runner } = await import('./runner.js'), r = this.runner = new Runner(canvas, hear, (f) => requestAnimationFrame(f));
      this.out = (s) => r.set(s); r.set({ ...state, ...this.wait }); r.start(init);
    }
  }
  send(s) { if (this.out) this.out(s); else this.wait = { ...this.wait, ...s }; }
  close() { this.canvas.remove(); this.worker?.postMessage({ type: 'stop' }); this.runner?.stop(); this.out = () => {}; }
}

class App {
  constructor(moved) {
    this.moved = moved; this.off = new AbortController(); this.state = { p: 0, q: 0, mouse: [0, 0] };
    const root = this.root = document.querySelector('[data-akari]'), all = (q) => (root ? [...root.querySelectorAll(q)] : []);
    this.pin = root?.querySelector('.pin'); this.fin = root?.querySelector('[data-finale]'); this.run = root?.querySelector('[data-rise]'); this.beats = all('[data-beat]'); this.names = all('.names li'); this.numbers = all('[data-numbers] li');
    this.slots = [...document.querySelectorAll('[data-akari-slot]')]; this.hold = document.querySelector('[data-akari-hold]');
    this.on = (t, e, f, o) => t.addEventListener(e, f, { passive: true, signal: this.off.signal, ...o });
    if (calm.matches || !this.slots.length) return;
    if (root) {
      this.on(window, 'scroll', () => this.queue()); this.on(window, 'resize', () => { this.measure(); this.queue(); });
      this.on(root, 'focusin', (e) => { const b = e.target.closest?.('[data-beat]'); if (b && !b.classList.contains('is-on')) this.go(b.dataset.beat); else if (this.fin?.contains(e.target) && this.g < .9) this.go('fin'); });
      this.measure(); this.update();
    } else { this.on(window, 'scroll', () => this.place()); this.on(window, 'resize', () => this.place()); }
    if (world) this.start(); else if (document.readyState === 'complete') this.soon(); else this.on(window, 'load', () => this.soon(), { once: true });
  }

  go(k) { const [, b, c] = SHOW[k] || []; window.scrollTo({ top: k === 'fin' ? this.top + this.len + this.rise * .95 : this.top + this.len * (k === 'a' ? 0 : k === 'd' ? .97 : (b + c) / 2), behavior: 'instant' }); }
  measure() { this.top = this.root.getBoundingClientRect().top + scrollY; this.rise = this.run?.offsetHeight || 0; this.len = Math.max(1, this.root.offsetHeight - this.pin.offsetHeight - this.rise); }
  queue() { if (!this.raf) this.raf = requestAnimationFrame((now) => { this.raf = 0; if (!this.dead) this.update(now); }); }

  update(now = 0) {
    const p = clamp((scrollY - this.top) / this.len), st = this.root.style;
    if (p !== this.p) {
      this.p = p;
      for (const el of this.beats) {
        const [a, b, c, d] = SHOW[el.dataset.beat], i = ramp(a, b, p), o = 1 - ramp(c, d, p);
        el.style.setProperty('--o', (i * o).toFixed(3)); el.style.setProperty('--y', ((1 - i) * 34 - (1 - o) * 34).toFixed(1) + 'px'); el.classList.toggle('is-on', i * o > .5);
      }
      st.setProperty('--names', (ramp(.24, .31, p) * (1 - ramp(.40, .45, p))).toFixed(3)); st.setProperty('--num', ramp(.52, .59, p).toFixed(3));
      st.setProperty('--cue', (1 - ramp(.01, .05, p)).toFixed(3));
      st.setProperty('--left', (1 - .45 * ramp(.10, .22, p) - .55 * ramp(.42, .52, p)).toFixed(3)); st.setProperty('--low', (.6 + .4 * ramp(.10, .22, p) - .25 * ramp(.86, 1, p)).toFixed(3));
    }
    this.flow(now);
    const sky = p > .9 && this.g < .46 ? 'dawn' : 'night'; if (this.root.dataset.sky !== sky) { this.root.dataset.sky = sky; document.dispatchEvent(new Event('akari:sky')); }
    if (this.scene) this.place();
  }

  // 朝のあと：光が画面に満ち、その中からロゴの場面が現れる。送りの段差は、ここで一度だけならす
  flow(now) {
    const goal = this.rise ? clamp((scrollY - this.top - this.len) / this.rise) : 0, dt = clamp((now - this.last) / 1000 || .016, 0, .05), was = this.g; this.last = now;
    const g = this.g = was === undefined || Math.abs(goal - was) < .0006 ? goal : was + (goal - was) * (1 - Math.exp(-dt * 7)); rise.p = this.p; rise.g = g; if (g !== was) rise.wake?.();
    if (g !== goal) this.queue(); else this.last = 0;
    // 描く板が使えないときは、絵をゆっくり重ねる
    const quick = this.fin?.classList.contains('is-live'), fin = quick ? ramp(.335, .355, g) : ramp(.40, .60, g); this.covered = fin > .999;
    if (g === was && fin === this.shown) return; this.shown = fin; const st = this.root.style;
    st.setProperty('--gone', ramp(.06, .19, g).toFixed(3)); st.setProperty('--flood', (this.scene ? ramp(.24, .33, g) : ramp(.09, .35, g)).toFixed(3)); st.setProperty('--fin', fin.toFixed(3));
    this.fin?.classList.toggle('is-open', g > .5); this.beats.at(-1)?.classList.toggle('is-on', g < .12 && this.p > .85);
  }

  // 3Dを始める。最初の表示と文字の読みやすさを優先し、ページが落ち着いてから読み込む
  soon() { const f = () => this.start(); 'requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 1600 }) : setTimeout(f, 500); }
  start() {
    if (this.dead || this.scene) return;
    if (navigator.connection?.saveData || new URLSearchParams(location.search).has('still')) stop ||= 'setting';
    if (stop) return this.still(stop);
    const first = !world; if (first) world = new World();
    this.scene = true; this.pick(); this.mount(this.slot, this.moved && world.shown);
    if (first) world.open(this.shape()); else this.place();
    this.listen();
  }

  listen() {
    const { on, slots, hold } = this;
    this.watch = new IntersectionObserver(() => { this.pick(); this.place(); }, { rootMargin: '12% 0px' }); slots.forEach((s) => this.watch.observe(s));
    this.sizes = new ResizeObserver(() => { this.sent = ''; this.place(); }); slots.forEach((s) => this.sizes.observe(s));
    on(document, 'visibilitychange', () => this.place());
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) on(window, 'pointermove', (e) => { this.state.mouse = [(e.clientX / innerWidth - .5) * 2, (e.clientY / innerHeight - .5) * 2]; this.state.touch = e.clientY < innerHeight ? 1 : 0; this.place(); });
    if (hold) {
      const show = () => { hold.setAttribute('aria-pressed', String(world.held)); hold.querySelector('span').textContent = world.held ? '動かす' : '動きを止める'; world.send({ hold: world.held }); };
      hold.hidden = false; show(); on(hold, 'click', () => { world.held = !world.held; show(); });
    }
    if (this.moved && !this.settled) this.late = true; else this.tell();
  }
  tell() { this.late = false; document.dispatchEvent(new CustomEvent('akari:ready', { detail: this })); }
  // ページを移ったあと、各部品の準備ができてから呼ばれる
  settle() { this.settled = true; if (this.root && !calm.matches) { this.measure(); this.update(); } if (this.late) setTimeout(() => this.tell()); }

  // 一番大きく見えている置き場所へ、ひとつの画面を移す
  pick() {
    let best = this.slots[0], top = -1;
    for (const s of this.slots) { const r = s.getBoundingClientRect(), v = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0); if (v > top) { top = v; best = s; } }
    this.near = top > -innerHeight * .12;
    if (best !== this.slot && (top > 0 || !this.slot)) { const again = this.slot; this.slot = best; if (again) this.mount(best); }
  }
  mount(slot, trip) {
    const c = world.canvas, shade = slot.querySelector('.shade'), kind = slot.dataset.akariSlot; if (!trip) c.classList.remove('is-on');
    shade ? shade.before(c) : slot.append(c); if (trip) { world.trip++; slot.classList.add('is-live'); this.root?.classList.add('is-live'); }
    this.sent = ''; world.ask++; this.once = { fly: world.trip, view: slot.dataset.view, labels: kind === 'stage' ? this.names.map((n) => n.dataset.at.split(',').map(Number)) : null, ...((kind === 'stage' || kind === 'map') && { towns: towns() }) };
  }
  shape() {
    const s = this.slot, w = s.clientWidth, h = s.clientHeight, r = s.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(world.cap / Math.max(1, w * h))), once = this.once; this.once = null;
    return { ...this.state, p: this.p ?? 0, g: this.g || 0, q: clamp((innerHeight - r.top) / (innerHeight + h)), slot: s.dataset.akariSlot, thin: innerWidth <= 890, on: this.near && !document.hidden && !this.covered, w: Math.round(w * d), h: Math.round(h * d), ask: world.ask, ...once };
  }
  place() { if (!this.scene || !world) return; this.pick(); const st = this.shape(), key = JSON.stringify(st); if (key !== this.sent) { this.sent = key; world.send(st); } }
  send(s) { world?.send(s); }

  hear(m) {
    if (!this.scene) return;
    if (m.type === 'shown') { if (m.ask !== world.ask) return; world.shown = true; world.canvas.classList.add('is-on'); this.root?.classList.add('is-live'); this.slot.classList.add('is-live'); }
    else if (m.type === 'figure') this.numbers.forEach((n, i) => n.classList.toggle('on', i === m.i));
    else if (m.type === 'labels') { const w = this.pin?.clientWidth, h = this.pin?.clientHeight; m.at.forEach(([x, y, z], i) => { const n = this.names[i]; if (n) { n.style.transform = `translate3d(${(x * w).toFixed(1)}px,${(y * h).toFixed(1)}px,0)`; n.style.visibility = z > 0 ? '' : 'hidden'; } }); }
    else if (m.type === 'ground') this.onground?.(m);
    else if (m.type === 'pin') this.onpin?.(m.at);
  }
  still(reason) {
    this.quit(); clearInterval(this.turn); if (this.hold) this.hold.hidden = true;
    if (this.root) {
      this.root.classList.remove('is-live'); this.root.classList.add('is-still'); this.root.dataset.still = reason;
      let i = 0; this.turn = setInterval(() => { i = (i + 1) % 3; this.numbers.forEach((n, k) => n.classList.toggle('on', k === i)); }, 4200);
    }
    document.dispatchEvent(new CustomEvent('akari:still'));
  }
  quit() { this.scene = false; this.watch?.disconnect(); this.sizes?.disconnect(); }
  // いま見えている夜景と、その上の文字に印を付ける（ページの切り替わりで、ひと続きに動かすため）
  mark() {
    if (!this.scene || !world?.shown || this.g > .2) return; const r = this.slot.getBoundingClientRect(); if (r.bottom < 90 || r.top > innerHeight - 40) return;
    this.slot.classList.add('is-sky'); (this.slot.closest('[data-night]')?.querySelector('[data-words]') || this.slot.closest('section')?.querySelector('[data-words]'))?.classList.add('is-words');
  }
  destroy() { this.dead = true; rise.p = rise.g = 0; clearInterval(this.turn); this.off.abort(); this.quit(); world?.send({ on: false }); }
}

// 最初のページは読み込みのあとに、移った先のページは描き替わる直前に組み立てる
document.addEventListener('astro:page-load', () => { if (app) app.settle(); else app = new App(false); });
const html = document.documentElement; let turn;
document.addEventListener('astro:after-preparation', () => { html.classList.add('is-leaving'); app?.mark(); });
document.addEventListener('astro:before-swap', (e) => { turn = e.viewTransition; app?.destroy(); app = null; });
document.addEventListener('astro:after-swap', () => {
  html.classList.remove('is-leaving'); html.classList.add('is-arriving'); app = new App(true); app.mark(); const mine = turn;
  const done = () => { if (mine !== turn) return; html.classList.remove('is-arriving'); document.querySelectorAll('.is-sky, .is-words').forEach((n) => n.classList.remove('is-sky', 'is-words')); };
  mine ? mine.finished.then(done, done) : done();
});
