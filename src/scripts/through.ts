// 大きな数字が窓になり、送ると数字の中へ入っていって、会場の写真が画面いっぱいになる。
// 白い紙に数字の形の穴をあけ、その紙だけを広げる。動きを減らす設定やJavaScriptが無いときは、入ったあとの姿のまま見せる。

/** 輪郭（Montserrat Black・SIL OFL 1.1 から描き起こし）の大きさと、入っていく所＝真ん中の0の右の太い所 */
const SIZE = 1916, DOOR = [1137, 366], WIDE = 222, TALL = 184;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

export function through(scene: HTMLElement | null) {
  if (!scene || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const pin = scene.querySelector<HTMLElement>('[data-pin]')!, sheet = scene.querySelector<SVGSVGElement>('[data-sheet]')!, path = sheet.querySelector('path')!;
  const digits = scene.querySelector<HTMLElement>('[data-digits]')!, dusk = scene.querySelector<HTMLElement>('[data-night]')!;
  const tall = matchMedia('(max-aspect-ratio: 1/1)'); // 縦長の画面では、紙も夜の色にしてある
  let box = { w: 1, h: 1, x: 0, y: 0, s: 1, travel: 1 }, raf = 0, last = -1, near = false;

  const draw = () => {
    raf = 0;
    const p = clamp(-scene.getBoundingClientRect().top / box.travel);
    if (p === last) return;
    last = p;
    // 出だしと終わりをなめらかに。広がり方は、どの瞬間も同じ速さに見えるよう指数にする
    const e = p * p * (3 - 2 * p) * .35 + p * .65, full = box.w / (box.w > box.h ? WIDE : TALL) / box.s, k = full ** e;
    const fx = (box.w / 2 - (box.x + DOOR[0] * box.s) * full) / (1 - full), fy = (box.h / 2 - (box.y + DOOR[1] * box.s) * full) / (1 - full);
    const s = box.s * k;
    path.setAttribute('transform', `matrix(${s} 0 0 ${s} ${fx + (box.x - fx) * k} ${fy + (box.y - fy) * k})`);
    scene.style.setProperty('--p', p.toFixed(4));
    pin.classList.toggle('is-through', p >= 1);
    // 見出しの帯の色は、いま重なっている所で決まる。写真が広がったら知らせる
    const day = p < .86 && !tall.matches;
    if (dusk.hidden !== day) { dusk.hidden = day; dispatchEvent(new Event('scroll')); }
  };
  const measure = () => {
    const a = pin.getBoundingClientRect(), d = digits.getBoundingClientRect();
    if (!a.width || !d.width) return; // 次のページへ移って、画面から外れたとき
    const travel = parseFloat(getComputedStyle(scene).getPropertyValue('--travel')) || 1;
    box = { w: a.width, h: a.height, x: d.left - a.left, y: d.top - a.top, s: d.width / SIZE, travel: a.height * travel }; last = -1; draw();
  };
  const ask = () => { if (near && !raf) raf = requestAnimationFrame(draw); };
  scene.classList.add('is-ready'); measure();
  const io = new IntersectionObserver(([e]) => { near = e.isIntersecting; draw(); }, { rootMargin: '20% 0px' });
  const ro = new ResizeObserver(measure);
  io.observe(scene); ro.observe(pin); addEventListener('scroll', ask, { passive: true });
  return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); removeEventListener('scroll', ask); };
}
