import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '../data/site';

const esc = (t: string) => t.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const GET: APIRoute = async () => {
  const posts = (await getCollection('blog')).sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf()), at = (id: string) => `${SITE.domain}/blog/${id}/`;
  const items = posts.slice(0, 30).map(({ id, data }) => `<item><title>${esc(data.title)}</title><link>${at(id)}</link><guid isPermaLink="true">${at(id)}</guid><pubDate>${data.pubDate.toUTCString()}</pubDate><category>${esc(data.tag)}</category><description>${esc(data.description)}</description></item>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>AI活用ブログ｜WizTry株式会社</title><link>${SITE.domain}/blog/</link><atom:link href="${SITE.domain}/rss.xml" rel="self" type="application/rss+xml"/><description>生成AIの使い方、AIエージェントによる業務の自動化、企業のAI研修について、熊本のWizTry株式会社が書いている記事です。</description><language>ja</language><lastBuildDate>${posts[0].data.pubDate.toUTCString()}</lastBuildDate>
${items.join('\n')}
</channel></rss>
`, { headers: { 'content-type': 'application/rss+xml; charset=utf-8' } });
};
