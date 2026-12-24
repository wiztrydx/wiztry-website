// 記事を読みやすくする：いま読んでいる見出しの印、文例のコピー、図の拡大
const all = <T extends Element>(q: string, r: ParentNode = document) => [...r.querySelectorAll<T>(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let off: AbortController | undefined;

// 目次に、いま読んでいる所と、読み終えた割合を映す
function follow(body: HTMLElement, signal: AbortSignal) {
  const layout = body.closest<HTMLElement>('[data-layout]')!, toc = document.getElementById('toc'), pill = layout.querySelector('[data-pill]');
  const links = toc ? all<HTMLAnchorElement>('a', toc) : [], heads = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
  let raf = 0, now = -2;
  const draw = () => {
    raf = 0; const r = body.getBoundingClientRect(); let i = -1;
    layout.style.setProperty('--read', Math.min(1, Math.max(0, (innerHeight * .75 - r.top) / r.height)).toFixed(4));
    heads.forEach((h, n) => { if (h && h.getBoundingClientRect().top < innerHeight * .34) i = n; });
    pill?.classList.toggle('is-on', r.top < 0 && r.bottom > innerHeight * .8);
    if (i === now) return; now = i;
    links.forEach((a, n) => (n === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    const a = links[i], list = a?.closest('ol'); if (list && list.scrollHeight > list.clientHeight) list.scrollTo({ top: a.offsetTop - list.clientHeight / 2, behavior: calm.matches ? 'instant' : 'smooth' });
  };
  const queue = () => { raf ||= requestAnimationFrame(draw); };
  addEventListener('scroll', queue, { passive: true, signal }); addEventListener('resize', queue, { signal }); draw();
  toc?.addEventListener('click', (e) => { if ((e.target as Element).closest('a') && toc.matches(':popover-open')) toc.hidePopover(); }, { signal });
}

function copies(body: HTMLElement) {
  for (const b of all<HTMLButtonElement>('[data-copy]', body)) {
    const box = b.closest('.sample')!.lastElementChild as HTMLElement; let t = 0; b.hidden = false;
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(box.innerText.trim()); b.textContent = 'コピーしました'; }
      catch { getSelection()?.selectAllChildren(box); b.textContent = '選びました'; } // コピーできない環境では、選んだ状態にする
      b.classList.add('is-done'); clearTimeout(t); t = window.setTimeout(() => { b.textContent = 'コピー'; b.classList.remove('is-done'); }, 2200);
    });
  }
  // 横にはみ出す表だけ、キーボードでも動かせるようにする
  for (const n of all<HTMLElement>('.table', body)) if (n.scrollWidth > n.clientWidth + 2) { n.tabIndex = 0; n.setAttribute('role', 'region'); n.setAttribute('aria-label', '表（横に動かせます）'); n.classList.add('is-wide'); }
}

// 図を押すと、その場所からふくらんで大きく開く。前後の図へも移れる
function figures(body: HTMLElement, box: HTMLDialogElement, signal: AbortSignal) {
  const pics = all<HTMLImageElement>('img', body).filter((i) => !i.closest('a')); if (!pics.length) return;
  const big = box.querySelector('img')!, count = box.querySelector('[data-count-at]')!, text = box.querySelector('[data-alt]')!, stage = box.querySelector<HTMLElement>('[data-stage]')!; let at = 0;
  const show = (i: number) => {
    at = (i + pics.length) % pics.length; const p = pics[at]; p.loading = 'eager';
    big.width = Number(p.getAttribute('width')) || p.naturalWidth; big.height = Number(p.getAttribute('height')) || p.naturalHeight;
    big.style.background = `url("${p.currentSrc || p.src}") 0 0 / 100% 100%`; big.src = p.src; big.alt = p.alt; text.textContent = p.alt;
    box.classList.toggle('is-wide', big.width > big.height * 1.15); count.textContent = `${at + 1} / ${pics.length}`; stage.scrollTo({ left: 0, top: 0, behavior: 'instant' });
  };
  const fly = (back = false) => {
    const a = pics[at].getBoundingClientRect(), b = big.getBoundingClientRect(); if (calm.matches || !b.width || a.bottom < 0 || a.top > innerHeight) return;
    const f = [{ transformOrigin: '0 0', transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width})` }, { transformOrigin: '0 0', transform: 'none' }];
    return big.animate(back ? f.reverse() : f, { duration: back ? 280 : 440, easing: 'cubic-bezier(.2, .75, .2, 1)' });
  };
  const close = async () => { box.classList.add('is-going'); await fly(true)?.finished.catch(() => {}); box.classList.remove('is-going'); box.close(); };
  pics.forEach((p, i) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'figure' }); b.setAttribute('aria-haspopup', 'dialog'); p.before(b); b.append(p, Object.assign(document.createElement('span'), { textContent: '拡大' }));
    b.addEventListener('click', () => { show(i); box.showModal(); fly(); });
  });
  box.addEventListener('click', (e) => { const to = (e.target as Element).closest<HTMLElement>('[data-go]')?.dataset.go; if (to) show(at + Number(to)); else if (!(e.target as Element).closest('[data-alt]')) close(); }, { signal });
  box.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); show(at + d); } }, { signal });
  box.addEventListener('close', () => pics[at].closest('button')?.focus({ preventScroll: false }), { signal });
}

document.addEventListener('astro:page-load', () => {
  off?.abort(); const body = document.querySelector<HTMLElement>('[data-article]'); if (!body) return;
  off = new AbortController(); follow(body, off.signal); copies(body);
  const box = document.querySelector<HTMLDialogElement>('[data-zoom]'); if (box) figures(body, box, off.signal);
});
document.addEventListener('astro:before-swap', () => off?.abort());
