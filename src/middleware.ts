import { defineMiddleware } from 'astro:middleware';
import { phrase } from '../tools/phrases/index.mjs';

// 書き出すすべてのページの見出しと短い文に、文節の区切りを入れる
export const onRequest = defineMiddleware(async (_, next) => {
  const res = await next();
  if (!res.headers.get('content-type')?.includes('text/html')) return res;
  return new Response(phrase(await res.text()), { status: res.status, headers: res.headers });
});
