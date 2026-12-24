// 記事どうしの近さを、本文に出てくる言葉から計算する。どの記事も、必ずほかの記事から案内されるようにする
import { getCollection, type CollectionEntry } from 'astro:content';

type Post = CollectionEntry<'blog'>;
type Next = { near: Post[]; older?: Post; newer?: Post };
const words = (t: string) => t.normalize('NFKC').toLowerCase().match(/[a-z][a-z0-9+.-]*[a-z0-9]|[ァ-ヴー]{2,}|[一-龠々]{2,6}/g) ?? [];
let ready: Promise<Map<string, Next>> | undefined;

async function build() {
  const posts = (await getCollection('blog')).sort((a, b) => a.data.pubDate.valueOf() - b.data.pubDate.valueOf()), N = posts.length;
  // 題は重く、説明文は少し重く、本文はそのまま数える
  const counts = posts.map(({ data, body = '' }) => {
    const m = new Map<string, number>(), add = (t: string, w: number) => words(t).forEach((x) => m.set(x, (m.get(x) ?? 0) + w));
    add(data.title, 6); add(data.description, 3); add(body.replace(/```[\s\S]*?```|\]\([^)]*\)|<[^>]+>/g, ' '), 1); return m;
  });
  const df = new Map<string, number>(); counts.forEach((m) => m.forEach((_, w) => df.set(w, (df.get(w) ?? 0) + 1)));
  // どの記事にも出る言葉と、1本にしか出ない言葉は使わない
  const vectors = counts.map((m) => {
    const v = [...m].filter(([w]) => df.get(w)! > 1 && df.get(w)! < N * .6).map(([w, n]) => [w, (1 + Math.log(n)) * Math.log(N / df.get(w)!)] as const), len = Math.hypot(...v.map(([, x]) => x)) || 1;
    return new Map(v.map(([w, x]) => [w, x / len]));
  });
  const order = posts.map((p, i) => posts.map((q, j) => {
    let s = 0; if (i !== j) vectors[i].forEach((x, w) => { s += x * (vectors[j].get(w) ?? 0); });
    return [j, i === j ? -1 : s * (p.data.tag === q.data.tag ? 1.15 : 1) * (1 + .12 * j / N)] as const; // 同じくらい近ければ、新しい記事を先に
  }).sort((a, b) => b[1] - a[1]).map(([j]) => j));
  const near = order.map((o) => o.slice(0, 3)), count = posts.map((_, j) => near.filter((n) => n.includes(j)).length);
  posts.forEach((_, j) => {
    if (count[j]) return;
    const i = order[j].find((k) => count[near[k][2]] > 1); if (i === undefined) return;
    count[near[i][2]]--; near[i][2] = j; count[j]++;
  });
  return new Map(posts.map((p, i) => [p.id, { near: near[i].map((j) => posts[j]), older: posts[i - 1], newer: posts[i + 1] }]));
}
export const nextTo = async (id: string) => (await (ready ??= build())).get(id)!;
