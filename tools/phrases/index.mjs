// 見出しや短い文が、言葉の途中で改行されないようにする。
// iPhoneのSafariには文節で改行する機能（word-break: auto-phrase）がないため、書き出すときに区切り（<wbr>）を入れる。
// 区切りの判定表 ja.json は Google BudouX のもの（Apache License 2.0。同じフォルダの LICENSE）。
import { parse } from 'parse5';
import model from './ja.json' with { type: 'json' };

const base = -Object.values(model).flatMap((g) => Object.values(g)).reduce((a, b) => a + b, 0) / 2;
const LOOK = [['UW1', -3, -2], ['UW2', -2, -1], ['UW3', -1, 0], ['UW4', 0, 1], ['UW5', 1, 2], ['UW6', 2, 3], ['BW1', -2, 0], ['BW2', -1, 1], ['BW3', 0, 2], ['TW1', -3, 0], ['TW2', -2, 1], ['TW3', -1, 2], ['TW4', 0, 3]];
const KANA = /[\u3040-\u30ff\u4e00-\u9fff]/, OPEN = /[「『（【［〈《(\[※]/, TIGHT = /[、。，．！？!?」』）】］〉》)\]・ー…｜／〜]/;

// 判定表が切ってしまう言葉。ここに書いた並びの中では改行しない
const KEEP = /ひと言|ひと目|について|に関する|に合わせ|に応じ|として|という|とおり|ところ|くまもと(?:森都心プラザ)?|しくみ|この仕事|WizTry|お問い合わせ|\d+[時分秒日月年回社名人件本枚営階]+/g;

// 判定表がつなげてしまう言葉。長すぎて枠に入らないので、間で改行してよい
const CUT = /(?<=繰り返し)(?=発生)/g;

/** 文節の切れ目の位置（文字の番号）を返す */
export function breaks(text) {
  const out = [], whole = new Set(), cut = new Set([...text.matchAll(CUT)].map((m) => m.index));
  for (const m of text.matchAll(KEEP)) for (let i = 1; i < m[0].length; i++) whole.add(m.index + i);
  for (let i = 1; i < text.length; i++) {
    const a = text[i - 1], b = text[i];
    if (whole.has(i) || TIGHT.test(b) || OPEN.test(a) || /\s/.test(a + b)) continue;
    if (OPEN.test(b) || a === '｜' || cut.has(i)) { out.push(i); continue; }
    if (/[A-Za-z0-9.,:%]/.test(a) && /[A-Za-z0-9.,:%]/.test(b)) continue;
    let score = base;
    for (const [k, from, to] of LOOK) if (i + from >= 0) score += model[k]?.[text.slice(i + from, i + to)] || 0;
    if (score > 0) out.push(i);
  }
  return out;
}

const HEAD = new Set(['h1', 'h2', 'h3', 'h4', 'summary', 'legend', 'figcaption', 'dt', 'th', 'caption']);
const TEXT = new Set(['p', 'li', 'dd', 'td', 'blockquote', 'small']);
const SKIP = new Set(['script', 'style', 'template', 'pre', 'code', 'svg', 'textarea', 'select', 'noscript']);
const INLINE = new Set(['a', 'span', 'em', 'strong', 'b', 'i', 'small', 'mark', 'sup', 'sub', 'time', 'cite', 'q', 'u']);
const LONG = 110, PROSE = 64; // これより長い文章は、行の右端がそろう通常の改行のほうが読みやすい（記事や規程の本文 .prose は64字まで）
const NAME = /XOSS POINT\.(?: Room4)?/g; // 空白をはさむ名前。途中で改行しない

// 長い文章でも行をまたがせない所: 日付、数字と単位、「AI○○」。それぞれ <w-b> で包む
const JOIN = /(?:\d{4}年)?\d{1,2}月\d{1,2}日|(?:\d{4}|令和\d+)年(?:\d{1,2}月)?|[約第全翌]?\d[\d,.]*(?:〜\d[\d,.]*)?(?:万|億|年|か月|月|日間|日|時間|時|分間|分|秒|歳|社|名|人|件|回目|回|軒|本|枚|期目|期|市町村|か所|業種|営業日|言語|ページ|つ|倍|割|点|円|段|体|台|字)+(?:以上|超|以内|目)?|(?:生成)?AI(?:エージェント|導入支援|研修|活用|動画|社員)?[のがをにでとはも]?|WizTry株式会社|くまもと森都心プラザ(?:\d階)?/g;
const TAIL = [5, 10]; // 最後の行が「した。」だけにならないよう、終わりの文節をまとめる長さ

/** 行をまたがせない範囲 [始まり, 終わり] を返す */
export function joins(text) {
  const out = [], end = text.trimEnd().length;
  if (end > 20) { const cut = breaks(text.slice(0, end)).filter((i) => end - i >= TAIL[0]).at(-1); if (cut && end - cut <= TAIL[1]) out.push([cut, end]); }
  for (const m of text.matchAll(NAME)) out.push([m.index, m.index + m[0].length]);
  for (const m of text.matchAll(JOIN)) { const a = m.index, b = a + m[0].length; if (m[0].length > 2 && m[0].length <= 12 && !out.some(([x, y]) => a < y && b > x)) out.push([a, b]); }
  return out;
}

// Safariは word-break: keep-all のとき、「2.6」を「2.」と「6」に分け、開きかっこを行の終わりに、「）。」の「。」を行の始めに置くことがある。
// そこを <w-b> で包んで防ぐ
const DOTTED = /[A-Za-z0-9]+(?:[.,:'’][A-Za-z0-9]+)+%?/g, CLOSED = /[^\s][」』）】］〉》)\]！？!?。、]{2,}/g, AFTER = /[A-Za-z0-9]{1,8}[.,:%&/][」』）】］〉》)\]！？!?。、]+/g;

/** 短い文の中で、行をまたがせない範囲 [始まり, 終わり] を返す */
export function grips(text) {
  const out = [], cuts = [...breaks(text), text.length], add = (a, b) => { if (!out.some(([x, y]) => a < y && b > x)) out.push([a, b]); };
  for (const m of text.matchAll(NAME)) add(m.index, m.index + m[0].length);
  for (const m of text.matchAll(new RegExp(OPEN, 'g'))) {
    if (m[0] === '※') continue;
    const a = m.index, end = cuts.find((i) => i > a + 1) ?? text.length, space = text.slice(a, end).search(/\s/), b = space > 0 ? a + space : end;
    if (a + 1 < text.length) add(a, b - a <= 12 ? b : a + 2);
  }
  for (const m of text.matchAll(DOTTED)) if (m[0].length <= 14) add(m.index, m.index + m[0].length);
  for (const m of text.matchAll(AFTER)) add(m.index, m.index + m[0].length);
  for (const m of text.matchAll(CLOSED)) add(m.index, m.index + m[0].length);
  return out;
}

/** HTMLの文字列に、区切りと目印（data-ph）だけを足して返す。ほかの部分には触れない */
export function phrase(html) {
  const edits = [];
  const units = (n) => [...html.slice(n.sourceCodeLocation.startOffset, n.sourceCodeLocation.endOffset).matchAll(/&(?:#\d+|#x[\da-f]+|\w+);|[\s\S]/gi)].map((m) => [m[0].length > 1 ? '＆' : m[0], n.sourceCodeLocation.startOffset + m.index]);
  const run = (chars) => { for (const i of breaks(chars.map((c) => c[0]).join(''))) edits.push([chars[i][1], '<wbr>']); };
  const hold = (chars, pick = joins) => {
    for (const [a, b] of pick(chars.map((c) => c[0]).join(''))) {
      const from = chars[a][1], last = chars[b - 1][1], to = last + (html[last] === '&' ? html.slice(last).indexOf(';') + 1 : 1);
      if (!html.slice(from, to).includes('<')) edits.push([from, '<w-b>'], [to, '</w-b>']);
    }
  };
  const icon = (n) => n.childNodes?.some((c) => c.tagName === 'svg'); // 絵つきのリンクは、中身が横並びの部品になっているので割らない
  const marked = (n) => n.childNodes?.some((c) => c.attrs?.some((a) => a.name === 'data-ph' || a.name === 'data-wb') || marked(c));
  const collect = (node, runs, long) => {
    for (const c of node.childNodes ?? []) {
      if (c.nodeName === '#text') { if (c.sourceCodeLocation) runs.at(-1).push(...units(c)); }
      else if (c.tagName === 'br') runs.push([]);
      else if (c.tagName === 'wbr' || SKIP.has(c.tagName) || c.tagName === 'img') { if (c.tagName !== 'svg') runs.push([]); }
      else if (INLINE.has(c.tagName)) { if (long && icon(c)) runs.push([]); else collect(c, runs, long); }
      else if (c.tagName) return false;
    }
    return true;
  };
  const grip = (node) => { // 絵つきの部品は横並びなので、直に書かれた文字は割らず、中の <span> だけを見る
    if (icon(node)) { for (const c of node.childNodes) if (INLINE.has(c.tagName)) grip(c); return; }
    const runs = [[]]; collect(node, runs); runs.forEach((r) => hold(r, grips));
  };
  const flat = (node) => (node.childNodes ?? []).every((c) => !c.tagName || c.tagName === 'br' || c.tagName === 'wbr' || c.tagName === 'img' || c.tagName === 'svg' || (INLINE.has(c.tagName) && flat(c)));
  const walk = (node, limit = LONG) => {
    if (SKIP.has(node.tagName)) return;
    if (node.attrs?.some((a) => a.name === 'class' && /\bprose\b/.test(a.value))) limit = PROSE;
    const asked = node.attrs?.find((a) => a.name === 'data-ph' || a.name === 'data-wb')?.name; // 見出しでも段落でもない所は、目印を書いておくと効く
    if ((HEAD.has(node.tagName) || TEXT.has(node.tagName) || asked) && node.sourceCodeLocation && flat(node) && !marked(node)) {
      let runs = [[]]; collect(node, runs);
      const text = runs.flat().map((c) => c[0]).join('');
      if (!KANA.test(text)) return;
      if (asked === 'data-wb' || (!asked && TEXT.has(node.tagName) && text.trim().length > limit)) { runs = [[]]; collect(node, runs, true); if (!icon(node)) runs.forEach((r) => hold(r)); return; }
      if (!asked) edits.push([node.sourceCodeLocation.startOffset + 1 + node.tagName.length, ' data-ph']);
      runs.forEach(run); grip(node); return;
    }
    for (const c of node.childNodes ?? []) walk(c, limit);
  };
  walk(parse(html, { sourceCodeLocationInfo: true }));
  const rank = { '</w-b>': 0, '<wbr>': 1, '<w-b>': 2 }; // 同じ場所では、閉じる→区切り→開くの順
  edits.sort((a, b) => a[0] - b[0] || (rank[a[1]] ?? 1) - (rank[b[1]] ?? 1));
  let out = '', at = 0; for (const [i, s] of edits) { out += html.slice(at, i) + s; at = i; }
  return out + html.slice(at);
}
