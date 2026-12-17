// npm run build の後に実行する、ネットワーク接続を必要としない公開サイトの検査。
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { parse } from 'parse5';

const origin = 'https://wiztrydx.com';
const root = resolve('dist');
const errors = new Set();
const check = (ok, where, why) => { if (!ok) errors.add(where + ' ' + why); };
const read = f => readFileSync(join(root, f), 'utf8');
const sitemap = new Set(Array.from(read('sitemap-0.xml').matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1]));
const pages = new Map(), links = [], titles = new Set(), descriptions = new Set();
let articles = 0, objects = 0, redirects = 0;
const clientLogos = new Map([['/', new Map()], ['/works/', new Map()]]);
let logoTracks = 0;

function visit(node, collect) {
  if (node.tagName) collect(node.tagName, Object.fromEntries(node.attrs.map(a => [a.name, a.value])), node);
  for (const child of node.childNodes ?? []) visit(child, collect);
}
function body(node) {
  return node.value ?? (node.childNodes ?? []).map(body).join('');
}
function checkJson(obj, where) {
  if (!obj || typeof obj !== 'object') return;
  for (const [key, value] of Object.entries(obj)) {
    if (['url', 'item', 'image', 'mainEntityOfPage', 'logo'].includes(key) &&
        typeof value === 'string' && value.startsWith(origin + '/')) links.push([where, value]);
    checkJson(value, where);
  }
}

for (const rel of readdirSync(root, { recursive: true })) {
  if (rel.startsWith('s' + sep) || !rel.endsWith('.html')) continue;
  const path = '/' + rel.split(sep).join('/').replace(/index\.html$/, '');
  const ids = new Set(), meta = new Map(), canonical = [], h1 = [], heading = [], forms = [];
  let title, refresh, contact = false, guide = false;
  visit(parse(read(rel)), (tag, attrs, el) => {
    if (attrs.id) {
      check(!ids.has(attrs.id), path, '重複ID ' + attrs.id);
      ids.add(attrs.id);
    }
    if (tag === 'title' && el.parentNode?.tagName === 'head') title = body(el).trim();
    if (tag === 'h1') h1.push(body(el).trim());
    if (/^h[1-6]$/.test(tag)) heading.push(Number(tag[1]));
    if (tag === 'link' && attrs.rel === 'canonical') canonical.push(attrs.href);
    if (tag === 'meta') {
      if (attrs['http-equiv']?.toLowerCase() === 'refresh') refresh = true;
      meta.set(attrs.name ?? attrs.property, attrs.content);
    }
    if (path === '/' && attrs.class?.split(' ').includes('marquee-track')) logoTracks++;
    if (tag === 'form') forms.push(attrs);
    if (tag === 'a') {
      if (attrs.href?.startsWith('/contact/')) contact = true;
      if (attrs.href === '/downloads/wiztry-ai-guide.pdf' && attrs.download !== undefined) guide = true;
      if (attrs.href) links.push([path, attrs.href]);
    }
    if (tag === 'img') {
      check('alt' in attrs, path, '画像のalt未設定 ' + attrs.src);
      const logos = clientLogos.get(path);
      if (logos && attrs.src?.startsWith('/clients/')) {
        const list = el.parentNode?.parentNode;
        const copy = list?.attrs?.some(a => a.name === 'aria-hidden' && a.value === 'true');
        if (copy) {
          check(attrs.alt === '', path, 'ループ用の複製に代替テキストがあります');
        } else {
          check(attrs.alt?.trim() && !logos.has(attrs.src), path, '企業名の欠落またはロゴの重複 ' + attrs.src);
          logos.set(attrs.src, attrs.alt);
        }
      }
      if (attrs.src?.startsWith('/')) {
        check(+attrs.width > 0 && +attrs.height > 0, path, '画像の寸法なし ' + attrs.src);
        links.push([path, attrs.src]);
      }
    }
    if (tag === 'script' && attrs.type === 'application/ld+json') {
      try { checkJson(JSON.parse(body(el)), path); objects++; }
      catch { check(false, path, '構造化データのJSONを解析できません'); }
    }
  });
  if (refresh) {
    check(!sitemap.has(origin + path), path, 'リダイレクトをサイトマップに掲載');
    redirects++;
    continue;
  }
  const noindex = /noindex/.test(meta.get('robots') ?? '');
  check(noindex === (path === '/contact/thanks/' || path === '/404.html'), path, '想定外のインデックス設定');
  check(sitemap.has(origin + path) !== noindex, path, 'サイトマップとrobotsの不一致');
  check(h1.length === 1 && h1[0], path, 'H1の欠落または重複');
  check(!heading.some((n, i) => n > (heading[i - 1] ?? 0) + 1), path, '見出しレベルの飛び');
  check(canonical.length === 1 && canonical[0] === origin + path, path, 'canonical不整合');
  check(title && !titles.has(title), path, 'タイトルの欠落または重複');
  check(meta.get('description') && !descriptions.has(meta.get('description')), path, '説明文の欠落または重複');
  titles.add(title);
  descriptions.add(meta.get('description'));
  check(contact && guide, path, '問い合わせ・比較資料のリンクなし');
  if (path === '/contact/') check(forms.length === 1 && forms[0].method?.toLowerCase() === 'post' &&
    forms[0].action === 'https://formsubmit.co/info@wiztrydx.com', path, '送信先またはフォーム数を確認');
  if (path.startsWith('/blog/') && path !== '/blog/') articles++;
  pages.set(path, ids);
}

// トップで流すロゴと実績一覧の社名・画像を一致させる。
check(logoTracks === 2 && clientLogos.get('/').size > 0, '/', '実績ロゴの2段表示を確認');
check(clientLogos.get('/').size === clientLogos.get('/works/').size, '/', '実績一覧とロゴ件数が不一致');
for (const [src, name] of clientLogos.get('/')) {
  check(clientLogos.get('/works/').get(src) === name, '/works/', '実績ロゴがトップと不一致 ' + src);
}

for (const [page, link] of links) {
  const url = new URL(link, origin + page);
  if (url.origin !== origin) continue;
  const path = decodeURIComponent(url.pathname);
  const file = resolve(root, '.' + path);
  check(pages.has(path) || (file.startsWith(root + sep) && existsSync(file)), page, '参照先が存在しません ' + link);
  if (url.hash && pages.has(path)) check(pages.get(path).has(decodeURIComponent(url.hash.slice(1))), page, 'ページ内リンク切れ ' + link);
}
for (const url of sitemap) {
  const ref = new URL(url);
  check(ref.origin === origin && pages.has(ref.pathname), url, 'サイトマップの参照先なし');
}
for (const path of ['/', '/kumamoto-ai-training/', '/kumamoto-ai-agent/', '/contact/', '/works/', '/service/']) {
  check(sitemap.has(origin + path), path, '必須ページなし');
}
console.log({ pages: pages.size, sitemap: sitemap.size, articles, redirects, objects, links: links.length, errors: errors.size });
if (errors.size) {
  console.error([...errors].join('\n'));
  process.exitCode = 1;
}
