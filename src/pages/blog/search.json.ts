import type { APIRoute } from 'astro';
import { getCollection, render } from 'astro:content';
import { norm, type Found } from '../../data/find';

// 記事さがしに使う、説明文・見出し・本文によく出てくる言葉の一覧
export const GET: APIRoute = async () => {
  const posts = await getCollection('blog');
  const list: Found[] = await Promise.all(posts.map(async (p) => {
    const { headings } = await render(p), h = headings.filter((x) => x.depth < 4).map((x) => [x.slug, x.text] as [string, string]);
    const seen = norm([p.data.title, p.data.description, ...h.map(([, t]) => t)].join(' ')), n = new Map<string, number>();
    for (const w of norm((p.body ?? '').replace(/```[\s\S]*?```|\]\([^)]*\)|<[^>]+>/g, ' ')).match(/[a-z][a-z0-9.-]*[a-z0-9]|[ァ-ヴー]{3,}|[一-龠々]{2,6}/g) ?? []) if (!seen.includes(w)) n.set(w, (n.get(w) ?? 0) + 1);
    return { i: p.id, d: p.data.description, h, w: [...n].filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1]).slice(0, 120).map(([w]) => w).join(' ') };
  }));
  return new Response(JSON.stringify(list), { headers: { 'content-type': 'application/json; charset=utf-8' } });
};
