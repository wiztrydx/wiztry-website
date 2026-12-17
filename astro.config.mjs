import { defineConfig } from 'astro/config';
import publicImages from './tools/public-images.mjs';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import { execFileSync } from 'node:child_process';

// 旧Studioサイト時代のURL → 新サイトの対応ページへ転送
// （静的ホスティングのためmeta refresh方式。Googleはこれをリダイレクトとして扱う）
const LEGACY_REDIRECTS = {
  '/service/business-development': '/service/',
  '/service/digital-markting': '/service/',
  '/service/consulting': '/service/',
  '/service/digital-markting-1': '/service/',
  '/case': '/works/',
  '/privacy-policy': '/privacy/',
};

// URLごとの実際の更新日時をGit履歴から取得する。
// ビルド日時を使うと、内容が変わっていないページまで毎回更新扱いになるため使わない。
function getSitemapSourcePaths(pageUrl) {
  const pathname = new URL(pageUrl).pathname;

  if (pathname === '/') return ['src/pages/index.astro', 'src/components/LogoWall.astro', 'src/data/site.ts', 'src/content/blog'];

  if (pathname === '/blog/') {
    // 記事の追加・更新で一覧ページも変わる。
    return ['src/pages/blog/index.astro', 'src/content/blog'];
  }

  const blogMatch = pathname.match(/^\/blog\/([^/]+)\/$/);
  if (blogMatch) {
    // 記事本文と共通記事テンプレートの新しい方を採用する。
    return [`src/content/blog/${blogMatch[1]}.md`, 'src/pages/blog/[...slug].astro'];
  }

  const paths = [`src/pages${pathname}index.astro`];
  if (['/about/', '/media/', '/works/'].includes(pathname)) paths.push('src/data/site.ts');
  if (pathname === '/works/') paths.push('src/components/LogoWall.astro');
  if (['/service/', '/kumamoto-ai-training/'].includes(pathname)) paths.push('src/components/TrainingFunding.astro');
  if (['/kumamoto-ai-training/', '/kumamoto-ai-agent/'].includes(pathname)) paths.push('src/components/ServiceHero.astro');
  if (pathname === '/kumamoto-ai-agent/') paths.push('src/components/Workload.astro');
  return paths;
}

function getGitLastModified(pageUrl) {
  const timestamp = execFileSync(
    'git',
    ['log', '-1', '--format=%cI', '--', ...getSitemapSourcePaths(pageUrl)],
    { encoding: 'utf8' },
  ).trim();

  return timestamp || undefined;
}

export default defineConfig({
  site: 'https://wiztrydx.com',
  // Astro 7 の既定値変更で要素間の空白を失わないよう、従来のHTML圧縮を維持する。
  compressHTML: true,
  // 記事の記号・見出しを保つため、従来のMarkdown処理系を継続する。
  markdown: { processor: unified() },
  redirects: LEGACY_REDIRECTS,
  // 閲覧前のページやPDFがメイン画像と帯域を奪い合うのを防ぐ。
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  integrations: [
    publicImages(),
    sitemap({
      // noindexページ・リダイレクト用スタブはサイトマップから除外する
      filter: (page) =>
        !page.includes('/contact/thanks/') &&
        !Object.keys(LEGACY_REDIRECTS).some((p) => new URL(page).pathname.replace(/\/$/, '') === p),
      serialize: (item) => ({
        ...item,
        lastmod: getGitLastModified(item.url),
      }),
    }),
  ],
  build: {
    inlineStylesheets: 'auto',
  },
});
