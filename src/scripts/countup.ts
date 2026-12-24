// 画面に入った数字を、0から書いてある値まで数え上げる。HTMLには初めから本当の値を書いておく（検索・読み上げ・JavaScript無しのため）。
export function countUp(root: ParentNode | null) {
  if (!root || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const io = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target as HTMLElement, text = el.textContent!.trim(), end = Number(text), digits = text.split('.')[1]?.length ?? 0;
    io.unobserve(el);
    if (!Number.isFinite(end)) return;
    el.style.minWidth = `${el.getBoundingClientRect().width}px`;
    el.setAttribute('aria-label', text);
    const start = performance.now(), dur = 1500;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / dur), v = end * (1 - Math.pow(1 - p, 4));
      el.textContent = p === 1 ? text : v.toFixed(digits);
      if (p < 1) requestAnimationFrame(step); else { el.removeAttribute('aria-label'); el.style.minWidth = ''; }
    };
    requestAnimationFrame(step);
  }), { threshold: .6 });
  document.addEventListener('astro:before-swap', () => io.disconnect(), { once: true });
  root.querySelectorAll('[data-count]').forEach((el) => io.observe(el));
}
