// 仕事を選ぶと、その仕事の「いままで」と「AIなら」に切り替える。画面に入った時と選んだ時に、前の写真から後の写真へ一度だけ変わる。
// JavaScriptが無い・動きを減らす設定のときは、初めから2枚とも出ている。
export function pickWork(root: HTMLElement) {
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[role=tab]')], panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')!)!);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let now = 0, gone = false;
  // 写真が届いてから光の線を通す（遅い回線でも、2秒たったら先へ進む）
  const pics = (p: HTMLElement) => Promise.all([...p.querySelectorAll('img')].map((im) => { im.loading = 'eager'; return im.decode().catch(() => {}); }));
  const light = (i: number) => Promise.race([pics(panels[i]), new Promise((ok) => setTimeout(ok, 2000))]).then(() => { if (!gone && now === i) panels[i].classList.add('is-in'); });
  const io = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    // 1つ目を見せ終えてから、ほかの仕事の写真を読み込んでおく
    light(now).then(() => setTimeout(() => { if (!gone) panels.forEach(pics); }, 1500));
  }), { threshold: .45 });
  // 後の写真は隠れていて自動では読み込まれないため、近づいた時点で取りに行く
  const near = new IntersectionObserver((list) => { if (list.some((e) => e.isIntersecting)) { near.disconnect(); pics(panels[now]); } }, { rootMargin: '700px 0px' });
  const show = (i: number) => {
    if (i === now) return;
    now = i;
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    panels.forEach((p, k) => { p.classList.toggle('is-on', k === i); p.classList.remove('is-wait', 'is-in'); });
    if (calm) return;
    io.disconnect(); panels[i].classList.add('is-wait'); void panels[i].offsetWidth; light(i);
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(i));
    t.addEventListener('keydown', (e) => {
      const to = ({ ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 } as Record<string, number>)[e.key]; if (to === undefined) return;
      e.preventDefault(); const k = (to + tabs.length) % tabs.length; show(k); tabs[k].focus();
    });
  });
  // スマホでは、写真を左右に払っても次の仕事へ移れる
  let x = 0, y = 0;
  const box = root.querySelector<HTMLElement>('.panels')!;
  box.addEventListener('touchstart', (e) => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
  box.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 2) show((now + (dx < 0 ? 1 : -1) + tabs.length) % tabs.length);
  }, { passive: true });
  const after = panels[0].querySelector('.now')!;
  if (!calm && after.getBoundingClientRect().top > innerHeight * .8) { panels[0].classList.add('is-wait'); near.observe(after); io.observe(after); }
  return () => { gone = true; io.disconnect(); near.disconnect(); };
}
