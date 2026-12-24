// 駅から会社までの夜の映像を、画面に入ったら一度だけ流す。札（駅・会社）は、映像の中の同じ場所を指しつづける。
// 動きを減らす設定・通信量の節約・遅い回線・JavaScript無しでは、着いたあとの1枚と札をそのまま見せる。
import { canPlay } from './live';
const words = { stop: '映像を止める', go: '映像を再生する', again: 'もう一度見る' };
/** 札を出す時刻（秒）。駅・会社 */
const SHOW = [1.5, 6.3];

export function flight(root: HTMLElement | null, ready: Promise<unknown>) {
  if (!root || !canPlay()) return () => {};
  const frame = root.querySelector<HTMLElement>('.frame')!, video = root.querySelector('video')!, button = root.querySelector<HTMLButtonElement>('.play')!;
  const small = matchMedia('(max-width: 760px)').matches, spots: number[][] = JSON.parse((small ? frame.dataset.tall : frame.dataset.wide)!);
  const pins = [...root.querySelectorAll<HTMLElement>('.pin.follow')];
  // すでに見えている位置で開いたとき（目次から来た・戻ってきた）も、はじめの1枚から始める
  const open = new Image(1600, 900); open.alt = ''; open.className = 'open'; open.src = `/film/access-0${small ? '-m' : ''}.webp`;
  frame.querySelector('.end')!.after(open); root.classList.add('is-film');
  let seen = false, held = false, done = false, gone = false, raf = 0;
  const say = (to: keyof typeof words) => { button.dataset.to = to; button.setAttribute('aria-label', words[to]); };
  const place = (t: number) => {
    const f = Math.min(spots.length - 1.0001, Math.max(0, t * 6)), i = Math.floor(f), k = f - i, at = spots[i].map((v, n) => v + (spots[i + 1][n] - v) * k);
    pins.forEach((p, n) => { p.style.setProperty('--x', `${at[n * 2].toFixed(2)}%`); p.style.setProperty('--y', `${at[n * 2 + 1].toFixed(2)}%`); p.classList.toggle('on', t >= SHOW[n]); });
  };
  const tick = () => { raf = 0; if (gone || done || held || !seen) return; place(video.currentTime); raf = requestAnimationFrame(tick); };
  const go = () => {
    if (!seen || held || done || gone || !video.src) return;
    video.play().then(() => { say('stop'); button.hidden = false; if (!raf) raf = requestAnimationFrame(tick); }).catch((e: Error) => { if (e.name === 'NotAllowedError') arrive(); });
  };
  const halt = () => { cancelAnimationFrame(raf); raf = 0; video.pause(); };
  const arrive = () => { done = true; cancelAnimationFrame(raf); raf = 0; pins.forEach((p) => { p.style.removeProperty('--x'); p.style.removeProperty('--y'); }); root.classList.add('is-there'); if (video.src) { say('again'); button.hidden = false; } };
  video.onplaying = () => root.classList.add('is-live');
  video.onended = arrive; video.onerror = () => { arrive(); button.hidden = true; };
  button.onclick = () => {
    if (done) { done = held = false; root.classList.remove('is-there'); place(0); video.currentTime = 0; go(); }
    else if (held) { held = false; go(); } else { held = true; halt(); say('go'); }
  };
  const near = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    near.disconnect(); ready.then(() => { if (gone) return; video.src = small ? '/film/access-m.mp4' : '/film/access.mp4'; video.preload = 'auto'; go(); });
  }, { rootMargin: '60% 0px' });
  const view = new IntersectionObserver((es) => { seen = es[es.length - 1].intersectionRatio >= .5; if (seen) go(); else halt(); }, { threshold: [0, .5, .7] });
  near.observe(frame); view.observe(frame); place(0);
  return () => { gone = true; halt(); near.disconnect(); view.disconnect(); };
}
