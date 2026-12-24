// 相談文づくりの選択肢。トップページで選んだ項目の番号だけを、同じタブの中でお問い合わせフォームへ渡す。
// 自由入力やURLの文字は受け取らず、文章はここにある決まった言葉だけで組み立てる。
import areas from '../data/towns.json';

export const WORKS = [
  { id: 'nippo', label: '日報・集計', topic: 'agent', text: '日報の入力や集計の時間を減らしたいです。' },
  { id: 'seikyu', label: '請求書・転記', topic: 'agent', text: '請求書などの転記の時間を減らしたいです。' },
  { id: 'henshin', label: '問い合わせ対応', topic: 'agent', text: '問い合わせに返信する時間を減らしたいです。' },
  { id: 'gijiroku', label: '議事録・資料づくり', topic: 'agent', text: '議事録や資料をつくる時間を減らしたいです。' },
  { id: 'kasen', label: '申請書づくり', topic: 'agent', text: '河川の占用許可などの申請書をつくる時間を減らしたいです。', only: 'demo' }, // トップの見比べからだけ選ぶ
  { id: 'shain', label: '社員のAI活用', topic: 'training', text: '社員が仕事でAIを使えるようにしたいです。' },
  { id: 'mada', label: 'まだ決まっていない', topic: 'general', text: 'AIを使い始めたいです。どの仕事に使うかは、まだ決まっていません。' },
] as const;
export const SIZES = ['1〜10名', '11〜50名', '51〜100名', '101名以上'];
export const TIMES = [
  { label: 'できるだけ早く', text: 'できるだけ早く始めたいです。' },
  { label: '3か月以内に', text: '3か月以内に始めたいです。' },
  { label: 'まずは情報収集', text: 'まずは情報を集めている段階です。' },
];
// AI動画のご相談では、仕事と人数のかわりに、つくりたい動画と使う場所を選ぶ
export const FILMS = [
  { label: '会社紹介・採用', text: '会社紹介や採用に使う動画をつくりたいです。' },
  { label: '商品・サービス', text: '商品やサービスを紹介する動画をつくりたいです。' },
  { label: 'SNSの短い動画', text: 'SNS向けの短い動画をつくりたいです。' },
  { label: 'CM・イベント告知', text: 'CMやイベントの告知に使う動画をつくりたいです。' },
  { label: '解説・マニュアル', text: '解説やマニュアルの動画をつくりたいです。' },
  { label: 'まだ決まっていない', text: '動画をつくりたいです。どんな動画にするかは、まだ決まっていません。' },
];
export const PLACES = [
  { label: 'Webサイト', text: 'Webサイトに載せる予定です。' },
  { label: 'SNS', text: 'SNSに出す予定です。' },
  { label: '店頭・展示会', text: '店頭や展示会で流す予定です。' },
  { label: '説明会・社内', text: '説明会や社内で使う予定です。' },
];
// 作業時間の計算機の上限（分・回・人）
export const LOAD_MAX = [1440, 100000, 100000];
export const TOWNS = areas.flatMap((a) => a.towns.map((t) => t.name));

export type Draft = { work?: string; size?: number; time?: number; town?: number; load?: number[]; film?: number; place?: number };
const KEY = 'wt_draft';

export function readDraft(): Draft {
  try {
    const d = JSON.parse(sessionStorage.getItem(KEY) || '{}'), int = (v: unknown, n: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < n ? (v as number) : undefined);
    const load = Array.isArray(d.load) && d.load.length === 3 && d.load.every((n: unknown, i: number) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= LOAD_MAX[i]) ? d.load : undefined;
    return { work: WORKS.find((w) => w.id === d.work)?.id, size: int(d.size, SIZES.length), time: int(d.time, TIMES.length), town: int(d.town, TOWNS.length), load, film: int(d.film, FILMS.length), place: int(d.place, PLACES.length) };
  } catch { return {}; }
}
export function saveDraft(d: Draft) { try { sessionStorage.setItem(KEY, JSON.stringify(d)); } catch { /* 記録できない環境では、フォームに直接書いていただく */ } }
export function clearDraft() { try { sessionStorage.removeItem(KEY); } catch { /* 同上 */ } }

const isFilm = (d: Draft) => !d.work && !d.load && (d.film !== undefined || d.place !== undefined);
export const topicOf = (d: Draft) => WORKS.find((w) => w.id === d.work)?.topic ?? (d.load ? 'agent' : isFilm(d) ? 'video' : 'general');
/** 分を「15時間」「1時間30分」の形にする */
export const duration = (minutes: number) => { const h = Math.floor(minutes / 60), m = minutes % 60; return (h ? `${h.toLocaleString('ja-JP')}時間` : '') + (m || !h ? `${m}分` : ''); };
export function compose(d: Draft) {
  const work = WORKS.find((w) => w.id === d.work), out: string[] = [];
  if (isFilm(d)) {
    if (d.film !== undefined) out.push(FILMS[d.film].text);
    if (d.place !== undefined) out.push(PLACES[d.place].text);
    if (d.town !== undefined) out.push(`熊本県${TOWNS[d.town]}の会社です。`);
    if (d.time !== undefined) out.push(TIMES[d.time].text);
    if (d.film !== undefined) out.push('構成の方向性と納期の目安、費用を教えてください。');
    return out.join('\n');
  }
  if (work) out.push(work.text);
  if (d.load) { const [min, times, people] = d.load; out.push(`1回${min}分の作業を、${people > 1 ? `${people}人が1人あたり` : '1人で'}月に${times}回しています（合計で月${duration(min * times * people)}）。`); }
  const who = [d.town !== undefined ? `熊本県${TOWNS[d.town]}` : '', d.size !== undefined ? `社員数は${SIZES[d.size]}` : ''].filter(Boolean);
  if (who.length) out.push(d.town !== undefined ? (d.size !== undefined ? `${who[0]}の会社で、${who[1]}です。` : `${who[0]}の会社です。`) : `${who[0]}です。`);
  if (d.time !== undefined) out.push(TIMES[d.time].text);
  if (d.load && !work) out.push('この作業をAIで自動化できるか、費用とあわせて教えてください。');
  if (work) out.push(work.topic === 'training' ? '研修の内容と費用を教えてください。' : work.topic === 'agent' ? 'AIでどこまでできるか、費用とあわせて教えてください。' : '何から始めればよいか、相談させてください。');
  return out.join('\n');
}
