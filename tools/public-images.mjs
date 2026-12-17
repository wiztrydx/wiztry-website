import { parse } from 'parse5';
import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Astroのページに含まれるローカル画像の寸法を、Markdownの画像も含めて出力時に確定する。
// HTML全体の再シリアライズはしない。日付・空白・コード例・構造化データはそのまま残す。
export default function publicImages() {
  return {
    name: 'wiztry-public-images',
    hooks: {
      'astro:build:done': async ({ dir, pages, logger }) => {
        const root = fileURLToPath(dir);
        const images = new Map();
        function dimensions(src) {
          if (!src?.startsWith('/') || src.startsWith('//')) return;
          const path = resolve(root, '.' + decodeURIComponent(new URL(src, 'https://wiztrydx.com').pathname));
          if (!path.startsWith(resolve(root) + sep) || !/\.(?:webp|png|jpe?g|avif|gif|svg)$/i.test(path)) return;
          if (!images.has(path)) {
            images.set(path, sharp(path).metadata().then(({ width, height }) => ({ width, height })));
          }
          return images.get(path);
        }
        let added = 0;
        // public/s/ の受講者用資料には触れない。
        for (const { pathname } of pages) {
          const route = pathname.replace(/^\/|\/$/g, '');
          if (route.startsWith('s/')) continue;
          const file = resolve(root, /^(404|500)$/.test(route) ? route + '.html' : route, /^(404|500)$/.test(route) ? '' : 'index.html');
          const html = await readFile(file, 'utf8');
          const edits = [];
          const meta = new Map();
          const tags = [];
          let articleImages = 0;
          function walk(node, inArticle = false) {
            if (node.tagName === 'article' && route.startsWith('blog/')) inArticle = true;
            if (node.tagName === 'meta') meta.set(node.attrs.find(a => a.name === 'property')?.value, node);
            if (node.tagName === 'img') {
              // 本文の最初の画像はすぐ発見できる状態にし、長い記事の後続画像は閲覧時に取得。
              tags.push({ tag: node, lazy: inArticle && ++articleImages > 1 });
            }
            for (const child of node.childNodes ?? []) walk(child, inArticle);
          }
          walk(parse(html, { sourceCodeLocationInfo: true }));
          await Promise.all(tags.map(async ({ tag, lazy }) => {
            const attrs = Object.fromEntries(tag.attrs.map(a => [a.name, a.value]));
            const offset = tag.sourceCodeLocation.startOffset + 4;
            if (lazy && !attrs.loading && attrs.fetchpriority !== 'high') edits.push([offset, offset, ' loading="lazy"']);
            if (attrs.width && attrs.height) return;
            const size = await dimensions(attrs.src);
            if (!size) return;
            const w = attrs.width ? '' : ' width="' + Math.round(size.width * (Number(attrs.height) || size.height) / size.height) + '"';
            const h = attrs.height ? '' : ' height="' + Math.round(size.height * (Number(attrs.width) || size.width) / size.width) + '"';
            edits.push([offset, offset, w + h]);
            added++;
          }));
          const og = meta.get('og:image')?.attrs.find(a => a.name === 'content')?.value;
          if (og?.startsWith('https://wiztrydx.com/')) {
            const size = await dimensions(new URL(og).pathname);
            for (const key of ['width', 'height']) {
              const node = meta.get('og:image:' + key);
              if (!node || !size) continue;
              const attr = node.sourceCodeLocation.attrs.content;
              edits.push([attr.startOffset, attr.endOffset, 'content="' + size[key] + '"']);
            }
          }
          if (edits.length) {
            const result = edits.sort(([a], [b]) => b - a).reduce((text, [a,b,str]) => text.slice(0,a)+str+text.slice(b), html);
            if (result !== html) await writeFile(file, result);
          }
        }
        logger.info(added + ' image sizes reserved');
      },
    },
  };
}
