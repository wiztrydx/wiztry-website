// 記事一覧の検索と絞り込み。並びが変わるときは、いまある場所から新しい場所へ動かして見せる
import { norm, terms, type Found } from '../data/find';

const FIRST = 13; // はじめに見せる記事の数
type Item = { el: HTMLLIElement; id: string; tag: string; title: string; more?: Found; text?: { d: string; h: string[]; w: string } };
let data: Promise<Found[]> | undefined, done: AbortController | undefined;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

function start() {
  const root = document.querySelector<HTMLElement>('[data-library]'); if (!root || 'on' in root.dataset) return; root.dataset.on = '';
  done?.abort(); done = new AbortController(); const { signal } = done;
  const $ = <T extends HTMLElement>(q: string) => root.querySelector<T>(q)!;
  const box = $<HTMLInputElement>('#find'), form = $<HTMLFormElement>('form'), wipe = $('[data-wipe]'), list = $<HTMLUListElement>('.posts'), guide = $('.posts .guide'), all = $<HTMLButtonElement>('[data-all]'), none = $('[data-none]'), count = $('[data-count]');
  const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-tag-of]')], hints = [...root.querySelectorAll<HTMLButtonElement>('[data-word]')];
  const items: Item[] = [...list.querySelectorAll<HTMLLIElement>('li[data-id]')].map((el) => ({ el, id: el.dataset.id!, tag: el.dataset.tag!, title: norm(el.querySelector('h3')!.textContent!) }));
  let tag = '', open = false;
  // 検索らんが上に貼りついている間は、後ろを通る文字を白でぼかす
  const edge = () => parseFloat(getComputedStyle(form).top) || 90;
  const io = new IntersectionObserver(([e]) => form.classList.toggle('is-stuck', e.intersectionRatio < 1 && e.boundingClientRect.top < innerHeight / 2), { rootMargin: `-${edge() + 1}px 0px 0px 0px`, threshold: 1 }); io.observe(form); signal.addEventListener('abort', () => io.disconnect());

  const load = () => (data ??= fetch('/blog/search.json').then<Found[]>((r) => (r.ok ? r.json() : [])).catch(() => { data = undefined; return []; })).then((rows) => {
    const by = new Map(rows.map((r) => [r.i, r] as const));
    items.forEach((it) => { const m = by.get(it.id); if (m && !it.text) { it.more = m; it.text = { d: norm(m.d), h: m.h.map(([, t]) => norm(t)), w: m.w }; } });
  });

  // 題・見出し・説明・本文の順に重く見て、打った言葉がすべて出てくる記事だけを残す
  const score = (it: Item, q: string[][]) => {
    let sum = 0;
    for (const same of q) {
      let best = 0;
      for (const t of same) best = Math.max(best, it.title.includes(t) ? 12 : 0, norm(it.tag).includes(t) ? 7 : 0, it.text?.h.some((h) => h.includes(t)) ? 5 : 0, it.text?.d.includes(t) ? 4 : 0, it.text?.w.includes(t) ? 1 : 0);
      if (!best) return 0; sum += best;
    }
    return sum;
  };

  // 見つかった言葉に、文章を書き換えずに色をつける
  const paint = (q: string[][]) => {
    if (!('highlights' in CSS)) return; CSS.highlights.delete('find'); if (!q.length) return;
    const ranges: Range[] = [];
    list.querySelectorAll('li:not([hidden]) :is(h3, .hits a)').forEach((el) => {
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let full = ''; const nodes: [Text, number][] = [];
      while (walk.nextNode()) { const n = walk.currentNode as Text; nodes.push([n, full.length]); full += n.data; }
      // 文字数が変わる言葉（全角の英数字など）がある題では、色をつけない
      const low = norm(full); if (low.length !== full.length) return;
      const at = (i: number): [Text, number] => { const [n, from] = nodes.findLast(([, s]) => s <= i)!; return [n, i - from]; };
      new Set(q.flat()).forEach((t) => { for (let i = low.indexOf(t); i >= 0; i = low.indexOf(t, i + t.length)) { const r = document.createRange(); r.setStart(...at(i)); const [n, o] = at(i + t.length - 1); r.setEnd(n, o + 1); ranges.push(r); } });
    });
    CSS.highlights.set('find', new Highlight(...ranges));
  };

  const draw = (glide = true) => {
    const q = terms(box.value), busy = !!q.length || !!tag;
    let hit = items.filter((it) => !tag || it.tag === tag);
    if (q.length) hit = hit.map((it) => [it, score(it, q)] as const).filter(([, s]) => s).sort((a, b) => b[1] - a[1]).map(([it]) => it);
    const show = open || hit.length < FIRST + 5 ? hit : hit.slice(0, FIRST), on = new Set(show), was = new Map<HTMLElement, DOMRect>();
    if (glide && !calm.matches) items.forEach(({ el }) => { if (!el.hidden) { el.getAnimations().forEach((a) => a.cancel()); const r = el.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) was.set(el, r); } });
    list.classList.toggle('is-found', busy); guide.hidden = busy;
    items.forEach((it) => { it.el.hidden = !on.has(it); it.el.querySelector('.hits')?.remove(); });
    const rest = items.filter((it) => !on.has(it)); list.append(...[...show, ...rest].map((it) => it.el)); if (!busy) show[0].el.after(guide);
    // 見出しに言葉があれば、その場所へ直接進めるようにする
    if (q.length) show.forEach((it) => {
      const heads = it.more?.h.filter((_, i) => q.some((same) => same.some((t) => it.text!.h[i].includes(t)))).slice(0, 2); if (!heads?.length) return;
      const p = Object.assign(document.createElement('p'), { className: 'hits' });
      p.append(...heads.map(([slug, text]) => Object.assign(document.createElement('a'), { href: `/blog/${it.id}/#${encodeURIComponent(slug)}`, textContent: text }))); it.el.append(p);
    });
    count.textContent = `${hit.length}件`; none.hidden = !!hit.length; all.hidden = show.length === hit.length; all.querySelector('span')!.textContent = String(hit.length - FIRST);
    wipe.hidden = !box.value; if (!hit.length) none.querySelector('b')!.textContent = box.value.trim().slice(0, 30) || tag;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.tagOf === tag))); hints.forEach((h) => h.setAttribute('aria-pressed', String(norm(h.dataset.word!) === norm(box.value))));
    paint(q);
    if (glide && !calm.matches) show.forEach(({ el }, i) => {
      const now = el.getBoundingClientRect(), old = was.get(el); if (now.top > innerHeight || now.bottom < 0) return;
      if (old) { const x = old.left - now.left, y = old.top - now.top; if (x || y) el.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2, .75, .2, 1)' }); }
      else el.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: Math.min(i, 8) * 24, easing: 'cubic-bezier(.2, .7, .2, 1)', fill: 'backwards' });
    });
    history.replaceState({ ...history.state, library: busy || open ? { q: box.value.slice(0, 60), tag, open } : undefined }, '');
  };
  // 結果が見える位置まで動かす。打つときは一覧の頭へ、札を押したときは札が見えたままの位置へ
  const rise = (typing = false) => {
    const h = form.offsetHeight, y = Math.round(typing ? root.querySelector('h2')!.getBoundingClientRect().top + scrollY - edge() - h - 20 : root.getBoundingClientRect().top + scrollY - h / 2 - edge() - 2);
    if (scrollY < y - 40 || scrollY > y + 260) scrollTo({ top: y, behavior: calm.matches ? 'instant' : 'smooth' });
  };
  const pick = () => { open = false; draw(); };

  box.addEventListener('focus', () => load(), { signal, once: true });
  box.addEventListener('input', async (e) => {
    await load();
    // 変換している途中は、見つかる言葉になったときだけ並べ替える
    if ((e as InputEvent).isComposing && box.value && !items.some((it) => (!tag || it.tag === tag) && score(it, terms(box.value)))) return;
    rise(true); pick();
  }, { signal });
  box.addEventListener('compositionend', () => pick(), { signal });
  form.addEventListener('submit', (e) => { e.preventDefault(); box.blur(); rise(true); }, { signal });
  wipe.addEventListener('click', () => { box.value = ''; pick(); box.focus(); }, { signal });
  chips.forEach((c) => c.addEventListener('click', () => { tag = c.dataset.tagOf!; rise(); pick(); }, { signal }));
  hints.forEach((h) => h.addEventListener('click', async () => { await load(); box.value = norm(h.dataset.word!) === norm(box.value) ? '' : h.dataset.word!; rise(); pick(); }, { signal }));
  all.addEventListener('click', () => { open = true; const next = items.filter((it) => !it.el.hidden).length; draw(); (list.querySelectorAll<HTMLElement>('li[data-id]:not([hidden]) > a')[next])?.focus({ preventScroll: true }); }, { signal });
  none.querySelector('button')!.addEventListener('click', () => { box.value = ''; tag = ''; pick(); }, { signal });

  // 記事から戻ってきたら、さがしていた途中の状態に戻す
  const past = history.state?.library as { q: string; tag: string; open: boolean } | undefined;
  if (past) { const y = history.state.scrollY; box.value = past.q; tag = past.tag; open = past.open; const back = () => { draw(false); if (y) scrollTo({ top: y, behavior: 'instant' }); }; back(); if (past.q) load().then(back); }
  else draw(false);
}
document.addEventListener('astro:after-swap', start);
document.addEventListener('astro:page-load', start);
