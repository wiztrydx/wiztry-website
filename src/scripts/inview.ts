// 画面に入った部品へ is-in を付ける。JavaScriptが無い・動きを減らす設定のときは、初めから完成した姿のまま表示する。
// 印刷のときは、まだ画面に入っていない部品も完成した姿にする。
addEventListener('beforeprint', () => document.querySelectorAll('.is-wait').forEach((el) => el.classList.remove('is-wait')));
export function inview(root: ParentNode | null) {
  if (!root || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const io = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in'); io.unobserve(e.target);
  }), { rootMargin: '0px 0px -14% 0px' });
  document.addEventListener('astro:before-swap', () => io.disconnect(), { once: true });
  root.querySelectorAll('[data-in]').forEach((el) => {
    if (el.getBoundingClientRect().top >= innerHeight) el.classList.add('is-wait'); // 開いた時に見えている所は、隠さない
    io.observe(el);
  });
}
