// マウスの位置に合わせて、[data-lean] の写真をわずかに傾ける。--lx・--ly（-0.5〜0.5）を渡すだけで、傾け方はCSSで決める。
// タッチ操作の端末と、動きを減らす設定では何もしない。
export function lean(root: HTMLElement | null) {
  if (!root || !matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
  root.querySelectorAll<HTMLElement>('[data-lean]').forEach((el) => {
    const area = el.dataset.lean === 'self' ? el : root;
    let raf = 0, x = 0, y = 0, tx = 0, ty = 0;
    const step = () => {
      x += (tx - x) * .11; y += (ty - y) * .11;
      el.style.setProperty('--lx', x.toFixed(4)); el.style.setProperty('--ly', y.toFixed(4));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > .0008 ? requestAnimationFrame(step) : 0;
    };
    const to = (nx: number, ny: number) => { tx = nx; ty = ny; if (!raf) raf = requestAnimationFrame(step); };
    area.addEventListener('pointermove', (e) => { const r = area.getBoundingClientRect(); to((e.clientX - r.left) / r.width - .5, (e.clientY - r.top) / r.height - .5); });
    area.addEventListener('pointerleave', () => to(0, 0));
  });
}
