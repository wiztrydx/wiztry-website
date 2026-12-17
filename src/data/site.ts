// サイト全体で使う共通データ。数字・社名を更新するときはこのファイルだけ直す。

export const SITE = {
  name: 'WizTry株式会社',
  nameEn: 'WizTry Inc.',
  domain: 'https://wiztrydx.com',
  email: 'info@wiztrydx.com',
  tel: '080-6414-9171',
  address: '〒860-0047 熊本県熊本市西区春日1丁目14番1号 くまもと森都心プラザ2階 XOSS POINT. Room4',
  founded: '2023年7月',
  ceo: '末松 光太郎',
  description:
    '熊本市のWizTry株式会社は、中小企業向けの生成AI研修とAI導入支援を提供しています。ChatGPT・Gemini・Claudeを使う対面研修から、集計・転記の自動化まで。県内全域へ訪問し、オンラインでもご相談を承ります。',
};

export const STATS = [
  { value: 100, unit: '社超え', label: '累計支援企業数', note: '※2026年11月時点' },
  // 満足度は受講後アンケートの平均。/dx/ の成果指標（2026年4〜10月の419件の集計で4.6）とは別の数字。
  { value: 4.8, unit: '', label: '研修満足度（5点満点）', note: '※受講後アンケート平均', decimals: 1 },
  { value: 300, unit: '回以上', label: '年間の研修・セミナー登壇', note: '※2025年度・代表 末松の登壇回数' },
  { value: 12, unit: '業種', label: '支援実績のある分野', note: '※導入実績ページの分類' },
];

// 研修・導入支援先のロゴ。掲載範囲はロゴ台帳と個別の了承を照合して更新する。
// トップは交互に2段に分け、先頭の2社を各段の開始時に表示。実績一覧はこの順番で表示。
export const CLIENTS = [
  { file: 'higobank.svg', name: '株式会社肥後銀行', shape: 'mid' },
  { file: 'higin-business-education.svg', name: '肥銀ビジネス教育株式会社', shape: 'long' },
  { file: 'jrbp.webp', name: 'JR九州ビジネスパートナーズ株式会社', shape: 'extra' },
  { file: 'nursepower.png', name: '株式会社ナースパワー人材センター', shape: 'long' },
  { file: 'yonezawa.webp', name: '株式会社ヨネザワ', shape: 'mid' },
  { file: 'rita.png', name: 'RITAグループホールディングス株式会社', shape: 'wide' },
  { file: 'libwork.webp', name: '株式会社Lib Work', shape: 'wide' },
  { file: 'livikuma.svg', name: '株式会社熊本リビング新聞社', shape: 'mid' },
  { file: 'kumamoto-toyota.webp', name: '熊本トヨタホールディングス株式会社', shape: 'long' },
  { file: 'kosugi-fudosan.webp', name: '株式会社コスギ不動産ホールディングス', shape: 'wide' },
  { file: 'shinsan-jutaku.webp', name: '新産住拓株式会社', shape: 'mid' },
  { file: 'kumanichi-kokokusha.webp', name: '株式会社熊日広告社', shape: 'wide' },
  { file: 'shirasagi-denki.webp', name: '白鷺電気工業株式会社', shape: 'wide' },
  { file: 'iwata.webp', name: '株式会社岩田コーポレーション', shape: 'wide' },
  { file: 'nanei-kaihatsu.webp', name: '株式会社南栄開発', shape: 'wide' },
  { file: 'kaneryo.webp', name: 'カネリョウ海藻株式会社', shape: 'square' },
  { file: 'alma.webp', name: 'ALMA株式会社', shape: 'square' },
  { file: 'vietnam-trading.webp', name: 'ベトナムトレーディング株式会社', shape: 'wide' },
  { file: 'hiko-dental.webp', name: 'ヒコデンタルクリニック', shape: 'square' },
  { file: 'do-project.webp', name: '株式会社ドゥプロジェクト', shape: 'mid' },
  { file: 'carepark.webp', name: 'ケアパーク株式会社', shape: 'wide' },
  { file: 'medicare-iyashi.webp', name: 'メディケア癒しグループ', shape: 'wide' },
  { file: 'nihon-shiki.webp', name: '日本紙器株式会社', shape: 'square' },
  { file: 'lontz-group.webp', name: 'ロンツグループ', shape: 'square' },
  { file: 'hisano.webp', name: '株式会社ヒサノ', shape: 'wide' },
  { file: 'aoyagi.webp', name: '有限会社青柳', shape: 'square' },
  { file: 'meiwa-fudosan.webp', name: '株式会社明和不動産', shape: 'wide' },
] as const;

export const INDUSTRIES = [
  '不動産・住宅',
  '建設・電気設備',
  '製造',
  '運輸・物流',
  '新聞・メディア・広告',
  '金融・士業',
  '医療・歯科',
  '介護・福祉・保育',
  '小売・卸売',
  '食品',
  'IT・サービス',
  '自動車',
];

// お知らせ・メディア掲載・登壇のニュース一覧（トップと会社案内に表示）。
// date は出来事があった実際の日付。過去の実績も実日付で遡って載せる。日まで特定できないものは 'YYYY-MM'。
// url=外部リンク（別タブ）／href=サイト内リンク。どちらも無い項目はリンクなしの行になる。
// outlet があればチップに媒体名、なければ category が出る。表示側で日付の新しい順にソートされる。
// category「公的機関・自治体」は自治体・省庁・公的研究機関の公式サイト・公式SNSでの紹介やリンク採用（報道とは分けて数える）。
// 全量は /media/ に掲載。トップは直近4件、会社案内は直近10件を出す。
export type NewsItem = {
  date: string;
  category: 'メディア掲載' | '公的機関・自治体' | '登壇・セミナー' | 'お知らせ';
  title: string;
  outlet?: string;
  url?: string;
  href?: string;
};

export const NEWS: NewsItem[] = [
  {
    date: '2026-11-04',
    category: 'お知らせ',
    title: 'YouTubeチャンネル「AI経営ナビ」を開設しました。新しいAIの使いどころを、仕事の目線で解説します',
    url: 'https://www.youtube.com/@ai-keiei-navi',
  },
  {
    date: '2026-11-02',
    category: 'お知らせ',
    title: '累計の支援企業数が100社を超えました',
    href: '/works/',
  },
  {
    date: '2026-10-20',
    category: 'お知らせ',
    title: 'DX推進方針と情報セキュリティ基本方針を公表しました',
    href: '/dx/',
  },
  {
    date: '2026-09-23',
    category: 'メディア掲載',
    outlet: 'テレビ熊本',
    title: 'テレビ熊本「英太郎のかたらんね」に出演し、くまもと応援ナビをご紹介いただきました',
    href: '/blog/tku-kataranne-ouen-navi/',
  },
  {
    date: '2026-09-17',
    category: 'お知らせ',
    title: '熊本ふっこう応援割の販売開始から3日間で、くまもと応援ナビの利用が14万回を超えました（利用状況と連携のご報告）',
    href: '/blog/kumamoto-ouen-navi-hanbai-kaishi/',
  },
  {
    date: '2026-09-15',
    category: 'メディア掲載',
    outlet: 'リビング熊本',
    title: '熊本リビング新聞社「リビング熊本」「リビング熊本アプリ」と、くまもと応援ナビが連携メディアとして相互に紹介を始めました',
    href: '/blog/kumamoto-ouen-navi-hanbai-kaishi/',
  },
  {
    date: '2026-09-15',
    category: 'お知らせ',
    title: '熊本ふっこう応援割の販売開始日、くまもと応援ナビが1日で6万回ひらかれました（支援ナビの最多日を上回る利用）',
    href: '/blog/kumamoto-ouen-navi-hanbai-kaishi/',
  },
  {
    date: '2026-09-01',
    category: 'メディア掲載',
    outlet: '時事通信',
    title: '時事通信の全国配信記事「『やさしい日本語』で情報発信 熊本地震でも活用―防災の日」で、くまもと被災者支援ナビのやさしい日本語ページが紹介されました',
    url: 'https://www.jiji.com/jc/article?k=2026083100569&g=soc',
  },
  {
    date: '2026-08-28',
    category: '登壇・セミナー',
    title: '肥銀ビジネス教育主催・熊本県地質調査業協会の会員経営者向け生成AI研修（熊本城ホール）に講師として登壇しました',
  },
  {
    date: '2026-08-27',
    category: 'メディア掲載',
    outlet: 'エフエム熊本',
    title: 'エフエム熊本（FMK）「InStyle」に生出演し、くまもと被災者支援ナビについてお話ししました',
    href: '/blog/fmk-instyle-shien-navi/',
  },
  {
    date: '2026-08-27',
    category: '登壇・セミナー',
    title: '肥後銀行ニューリーダー会（玉名）で「AIエージェントを仕事に活かす方法」をテーマに講話しました',
  },
  {
    date: '2026-08-25',
    category: '公的機関・自治体',
    outlet: '防災科研',
    title: '防災科学技術研究所「防災クロスビュー」の令和8年熊本地震・生活支援状況に、くまもと被災者支援ナビへのリンクが掲載されました',
    href: '/projects/kumamoto-shien-navi/',
  },
  {
    date: '2026-08-23',
    category: 'お知らせ',
    title: '熊本を応援したい全国の方向けのWebアプリ「くまもと応援ナビ」を無償公開しました',
    href: '/blog/kumamoto-ouen-navi/',
  },
  {
    date: '2026-08-13',
    category: 'お知らせ',
    title: 'AI社員17体を1年間運用した実録記事をnoteで公開しました',
    url: 'https://note.com/note_wiztry/n/ncd98ad679178',
  },
  {
    date: '2026-08-07',
    category: '公的機関・自治体',
    outlet: '熊本県',
    title: '熊本県の公式LINEと公式X「気になる！くまもと」で、くまもと被災者支援ナビが紹介されました。県公式「令和8年熊本地震に関する情報」ページの被災者支援欄からもリンクいただいています',
    url: 'https://www.pref.kumamoto.jp/soshiki/1/274517.html',
  },
  {
    date: '2026-08-06',
    category: 'メディア掲載',
    outlet: 'テレビ熊本',
    title: 'テレビ熊本（TKU）公式サイトの「生活情報」ページに、くまもと被災者支援ナビへのリンクを常設いただきました',
    url: 'https://www.tku.co.jp/seikatsu-jouhou/',
  },
  {
    date: '2026-08-06',
    category: 'お知らせ',
    title: '「くまもと被災者支援ナビ」の利用がのべ10万回を超えました（ご利用と報道のご報告）',
    href: '/blog/kumamoto-shien-navi-100k/',
  },
  {
    date: '2026-08-05',
    category: 'メディア掲載',
    outlet: 'リビング熊本',
    title: '生活情報メディア「リビング熊本」で、くまもと被災者支援ナビをご紹介いただきました',
    href: '/blog/kumamoto-shien-navi-100k/',
  },
  {
    date: '2026-08-05',
    category: 'メディア掲載',
    outlet: 'テレビ熊本',
    title: 'テレビ熊本「英太郎のかたらんね」で、くまもと被災者支援ナビをご紹介いただきました',
    href: '/blog/kumamoto-shien-navi-100k/',
  },
  {
    date: '2026-08-04',
    category: 'メディア掲載',
    outlet: 'テレビ朝日',
    title: 'テレビ朝日の番組で、くまもと被災者支援ナビをご紹介いただきました',
    href: '/blog/kumamoto-shien-navi-100k/',
  },
  {
    date: '2026-08-03',
    category: '公的機関・自治体',
    outlet: '八代市',
    title: 'くまもと被災者支援ナビが、八代市の公式サイト・公式LINE・公式Xで案内されるようになりました',
    href: '/blog/kumamoto-shien-navi-yatsushiro/',
  },
  {
    date: '2026-07-31',
    category: '公的機関・自治体',
    outlet: '熊本県国際協会',
    title: '熊本県国際協会の地震情報ページ（やさしい日本語対応）で、くまもと被災者支援ナビが紹介されました',
    url: 'https://www.kuma-koku.jp/page381.html',
  },
  {
    date: '2026-07-29',
    category: 'お知らせ',
    title: '熊本地震で被災された方向けのWebアプリ「くまもと被災者支援ナビ」を無償公開しました',
    href: '/blog/kumamoto-shien-navi/',
  },
  {
    date: '2026-07-17',
    category: '登壇・セミナー',
    title: '肥銀ビジネス教育主催の公開セミナー「生成AIハンズオン オンラインセミナー」に講師として登壇しました',
  },
  {
    date: '2026-07-10',
    category: 'お知らせ',
    title: '企業のAI研修・AI導入支援の累計支援企業数が90社を突破しました',
    href: '/blog/milestone-90-companies/',
  },
  {
    date: '2026-07-10',
    category: 'お知らせ',
    title: 'YouTubeチャンネル「KOTARO AI & VIDEO」の登録者が1,600人を突破しました',
    href: '/blog/youtube-1600-subscribers/',
  },
  {
    date: '2026-06-03',
    category: '登壇・セミナー',
    title: '熊本県日経会青年会のAI研修に講師として登壇しました',
  },
  {
    date: '2026-03-05',
    category: '登壇・セミナー',
    title: '肥後銀行 有明ブロック ニューリーダー会で、生成AI活用について講話しました',
  },
  {
    date: '2026-01-05',
    category: 'お知らせ',
    title: 'YouTubeチャンネル「KOTARO AI & VIDEO」を開設しました',
    url: 'https://www.youtube.com/@aivideo_biz',
  },
  {
    date: '2025-12-23',
    category: 'メディア掲載',
    outlet: 'Muse',
    title: '「挫折を原点に、挑戦し続けてきた先に見えた景色とは」— 代表・末松のインタビューが掲載されました',
    url: 'https://www.my-muse.jp/people/kotaro_suematsu/',
  },
  {
    date: '2025-10-02',
    category: '登壇・セミナー',
    title: 'レイメイ藤井主催「ソリューションフェア2025」（福岡国際センター）で、生成AI活用のトークセッションに登壇しました',
  },
  {
    date: '2025-10-01',
    category: 'お知らせ',
    title: 'オフィスをくまもと森都心プラザ2階「XOSS POINT.」へ移転しました',
    href: '/blog/office-xosspoint/',
  },
  {
    date: '2025-08-05',
    category: '登壇・セミナー',
    title: 'ビジネスイベント「Bridge for Innovation 2025 summer 熊本」（熊本城ホール）にパネル登壇・ブース出展しました',
  },
  {
    date: '2025-08-01',
    category: '登壇・セミナー',
    title: '肥後銀行ニューリーダー会のセミナーに、生成AI活用の講師として登壇しました',
  },
  {
    date: '2025-07-23',
    category: '登壇・セミナー',
    title: '熊本商工会議所・熊本県弁護士会との提携セミナーで、生成AI活用の講師を務めました',
  },
  {
    date: '2025-03-05',
    category: '登壇・セミナー',
    title: '熊本電気工事協同組合の生成AI活用セミナーに講師として登壇しました',
  },
  {
    date: '2024-09',
    category: '登壇・セミナー',
    title: '熊本経済同友会「熊本フォーラム」（八代市開催）のDX委員会 分科会で、生成AIについて登壇しました',
  },
  {
    date: '2024-05-17',
    category: 'メディア掲載',
    outlet: '熊本日日新聞',
    title: '「ChatGPTで業務効率化を 熊本市でプレジ会員向けセミナー」— 熊日プレジデント倶楽部での講演が掲載されました',
    url: 'https://kumanichi.com/articles/1435479',
  },
  {
    date: '2023-12-13',
    category: '登壇・セミナー',
    outlet: 'XOSS POINT.',
    title: '「仕事に活かすChatGPT勉強会」に代表・末松が講師として登壇しました（開催レポート）',
    url: 'https://xosspoint.jp/event-archive/chatgpt_xosspoint231213/',
  },
  {
    date: '2023-07',
    category: 'お知らせ',
    title: 'WizTry株式会社を設立しました',
  },
];

// YouTubeは2チャンネル。先頭（仕事でAIを使う人向け）を主に案内する。
export const YOUTUBE_CHANNELS = [
  {
    key: 'keiei',
    name: 'AI経営ナビ',
    fullName: 'AI経営ナビ【AIナビゲーター 末松光太郎】',
    url: 'https://www.youtube.com/@ai-keiei-navi',
    audience: '仕事でAIを使う方へ',
    description:
      '新しく出たAIツールや機能を、「自分の会社で何に使えるか」の目線で解説します。ChatGPT・Gemini・Claudeの最新の動きを、実際の画面を見せながらお届けします。',
  },
  {
    key: 'video',
    name: 'AI動画ナビ',
    fullName: 'AI動画ナビ KOTARO AI & VIDEO',
    url: 'https://www.youtube.com/@aivideo_biz',
    audience: 'AIで動画をつくる方へ',
    description:
      '映像生成AIでの動画づくりを、手順ごと公開しています。企業CMや短編作品のつくり方、最新の映像生成AIの検証を紹介します。',
  },
];

// 動画づくりのチャンネル（/ai-video/ の案内で使う）
export const YOUTUBE = {
  name: YOUTUBE_CHANNELS[1].fullName,
  url: YOUTUBE_CHANNELS[1].url,
  description: YOUTUBE_CHANNELS[1].description,
};

export const NAV = [
  { href: '/kumamoto-ai-training/', label: 'AI研修' },
  { href: '/kumamoto-ai-agent/', label: 'AI導入支援' },
  { href: '/service/', label: 'サービス一覧' },
  { href: '/works/', label: '導入実績' },
  { href: '/about/', label: '会社案内' },
  { href: '/blog/', label: 'ブログ' },
];

// DX推進方針（/dx/）と情報セキュリティ基本方針（/security-policy/）の制定日。
// 取締役の決定日にそろえる。ページを公開する日より後の日付にしない。
export const POLICY_ENACTED = { iso: '2026-10-20', label: '2026年10月20日' };
