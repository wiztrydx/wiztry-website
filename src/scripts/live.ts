// 音のない見本の映像を、画面に入っているあいだだけ流す。写真の上に重ね、映像が届いてから切り替える。
// 動きを減らす設定・通信量の節約・遅い回線では何もせず、写真のまま見せる。
type Net = { saveData?: boolean; effectiveType?: string };
interface Options {
  /** 流れているあいだ、毎コマ呼ぶ */
  onTime?: (now: number, video: HTMLVideoElement) => void;
  /** 読み込み始めてよくなるまで待つ約束（ページを開いた直後の表示を遅らせないため） */
  ready?: Promise<unknown>;
}
const words = { stop: '映像を止める', go: '映像を再生する' };

/** light＝読み込みが軽いもの（0.1MBほど）。3G並みの回線でも動かす */
export function canPlay(light = false) {
  const net = (navigator as Navigator & { connection?: Net }).connection;
  return !(matchMedia('(prefers-reduced-motion: reduce)').matches || net?.saveData || (light ? /2g/ : /2g|3g/).test(net?.effectiveType ?? '') || /[?&]still/.test(location.search));
}

/** 文字と写真が出そろってから、の約束 */
export const settled = () => new Promise<void>((ok) => {
  const wait = () => setTimeout(ok, 900);
  if (document.readyState === 'complete') wait(); else addEventListener('load', wait, { once: true });
});

/** root の中の [data-live]（data-src・狭い画面用の data-src-m）を動かす。返り値を呼ぶと止まる */
export function playLive(root: ParentNode | null, { onTime, ready = Promise.resolve() }: Options = {}) {
  if (!root || !canPlay()) return () => {};
  const small = matchMedia('(max-width: 760px)').matches;
  const stops = [...root.querySelectorAll<HTMLElement>('[data-live]')].map((box) => {
    const video = box.querySelector('video')!, button = (box.querySelector('.hold') ?? root.querySelector('.hold')) as HTMLButtonElement | null;
    let seen = false, held = false, gone = false, raf = 0;
    const say = (to: keyof typeof words) => { if (button) { button.dataset.to = to; button.setAttribute('aria-label', words[to]); } };
    const tick = () => { raf = 0; if (!seen || held || gone) return; onTime!(video.currentTime, video); raf = requestAnimationFrame(tick); };
    const go = () => {
      if (!seen || held || gone || !video.src) return;
      video.play().then(() => { if (onTime && !raf) raf = requestAnimationFrame(tick); }).catch((e: Error) => { if (e.name === 'NotAllowedError') { held = true; say('go'); } });
    };
    const halt = () => { cancelAnimationFrame(raf); raf = 0; video.pause(); };
    const near = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      near.disconnect();
      ready.then(() => {
        if (gone) return;
        video.src = (small && box.dataset.srcM) || box.dataset.src!; video.preload = 'auto';
        video.onplaying = () => { box.classList.add('is-live'); if (button) button.hidden = false; };
        video.onerror = () => { if (button) button.hidden = true; box.classList.remove('is-live'); };
        go();
      });
    }, { rootMargin: '60% 0px' });
    const view = new IntersectionObserver((es) => { seen = es[es.length - 1].intersectionRatio >= .3; if (seen) go(); else halt(); }, { threshold: [0, .3, .5] });
    near.observe(box); view.observe(box);
    if (button) button.onclick = () => { held = !held; if (held) { halt(); say('go'); } else { say('stop'); go(); } };
    return () => { gone = true; halt(); near.disconnect(); view.disconnect(); };
  });
  return () => stops.forEach((stop) => stop());
}

/** [data-peek]（5秒の見本のファイル名）に触れている間だけ流す。タッチの端末では、画面の中央に来た作品を一度だけ流す */
export function peek(root: ParentNode | null) {
  if (!root || !canPlay()) return () => {};
  const cards = [...root.querySelectorAll<HTMLElement>('[data-peek]')], touch = !matchMedia('(hover: hover)').matches;
  let now: HTMLElement | null = null, timer = 0;
  const off = () => {
    clearTimeout(timer); const card = now; now = null; if (!card) return;
    card.classList.remove('is-peek'); card.querySelectorAll('video.peek').forEach((v) => { (v as HTMLVideoElement).pause(); setTimeout(() => v.remove(), 420); });
  };
  const on = (card: HTMLElement, wait: number) => {
    if (now === card) return; off(); now = card;
    timer = window.setTimeout(() => {
      const v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.loop = !touch; v.tabIndex = -1; v.className = 'peek'; v.setAttribute('aria-hidden', 'true'); v.disablePictureInPicture = true;
      v.onplaying = () => { if (now === card) card.classList.add('is-peek'); }; v.onended = off;
      v.src = card.dataset.peek!; (card.querySelector('[data-peek-in]') ?? card).append(v);
      v.play().catch(() => v.remove());
    }, wait);
  };
  let io: IntersectionObserver | undefined;
  if (touch) {
    io = new IntersectionObserver((es) => es.forEach((e) => { const c = e.target as HTMLElement; if (e.isIntersecting) on(c, 450); else if (now === c) off(); }), { rootMargin: '-46% 0px -46% 0px' });
    cards.forEach((c) => io!.observe(c));
  } else cards.forEach((c) => { c.addEventListener('pointerenter', () => on(c, 110)); c.addEventListener('pointerleave', off); });
  return () => { off(); io?.disconnect(); };
}
