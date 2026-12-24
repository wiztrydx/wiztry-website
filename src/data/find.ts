// 記事さがしの共通部分。ひらがなで打っても、別の呼び方で打っても、同じ記事が見つかるようにする
export type Found = { i: string; d: string; h: [string, string][]; w: string };
export const norm = (t: string) => t.normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 96)).replace(/\s+/g, ' ').trim();

// 読みがな・別の呼び方 → 記事の中で使っている言葉
const SAME: Record<string, string> = {
  くろーど: 'claude', ちゃっとじーぴーてぃー: 'chatgpt', チャットgpt: 'chatgpt', ちゃっぴー: 'chatgpt', じぇみに: 'gemini', じぇみない: 'gemini', おーぷんえーあい: 'openai', えーあい: 'ai', のーとぶっく: 'notebooklm',
  せいきゅうしょ: '請求書', ぎじろく: '議事録', にっぽう: '日報', しりょう: '資料', ずかい: '図解', どうが: '動画', がぞう: '画像', おんせい: '音声', しゃしん: '写真', けいやくしょ: '契約書', みつもり: '見積',
  けんしゅう: '研修', ほじょきん: '補助金', じょせいきん: '助成金', じどうか: '自動化', しゃいん: '社員', けいえいしゃ: '経営者', しゃちょう: '社長', ふどうさん: '不動産', くまもと: '熊本', しえん: '支援',
  りょうきん: '料金', ねだん: '料金', 値段: '料金', ひよう: '費用', つかいかた: '使い方', はじめかた: '始め方', ひかく: '比較', ちがい: '違い', えらびかた: '選び方', あんぜん: 'セキュリティ', 安全: 'セキュリティ', ろうえい: '漏えい', えくせる: 'excel', ぱわぽ: 'スライド', パワーポイント: 'スライド', 秘書: 'ai社員',
};
const same = Object.entries(SAME).map(([k, v]) => [norm(k), norm(v)] as const);
/** 打った言葉ごとに、探す言葉の候補を並べる */
export const terms = (q: string) => norm(q).split(' ').filter(Boolean).map((t) => [t, ...same.filter(([k]) => t.length > 1 && (k.startsWith(t) || t.startsWith(k))).map(([, v]) => v)]);
