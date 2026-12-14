---
title: "YouTubeサムネイルの作り方｜Claude Code×GPT Image 2.6で作る全手順とプロンプト全文"
description: "公開76時間で16,386回見られた回のサムネイルを、Claude Code と GPT Image 2.6 で作った全手順を解説。伸びた回とほかの9本の違い、背景・キャラ・字を部品で描かせる頼み方、字を数字で重ねる方法、スマホの小さい表示での確かめ方まで、実際のプロンプトつきで紹介します。"
pubDate: 2026-12-14T12:00:00
tag: "AI最新動向"
thumb: "/thumbs/gpt-image-2-6-youtube-thumbnail.webp"
---

私の YouTube チャンネル「AI経営ナビ」で11月22日に出した回が、公開から76時間で16,386回見られました。1時間あたりにすると214回です。同じチャンネルのほかの9本は、1時間あたり0〜2回でした。

この回のサムネイルは、私の指示で Claude Code が GPT Image 2.6 を使って作りました。画像生成にかかったお金は、直す前の3案の部品も合わせて約48円です。

先に正直にお伝えしておきます。伸びた回は1本だけなので、ここから言えるのは型までです。題名と題材の力も大きく、サムネイルだけの効果は分けられません。

それでも、伸びた1本とほかの9本を並べてみると、違いははっきり見えました。この記事では、実際に使ったプロンプトと一緒に、その作り方を順に書きます。

材料は、11月17日〜25日に私のチャンネルのサムネイルを作ったときの社内の記録です。プロンプト、かかったお金、私が出した直しの言葉が残っています。再生の数字は11月18日と25日に数えたもので、YouTube と OpenAI の決まりは12月7日に公式ページで確かめました。

弊社は、熊本で企業向けの生成AI研修とAIエージェントの導入支援をしています。その合間に私が続けている YouTube のサムネイルづくりを、この記事にまとめました。

## この記事の要点

- 伸びた回は、一番大きい字が製品名ではなく「見ている人に起きること」でした。色・字の数・キャラの表情も、ほかの9本と違いました
- 画像AIには1枚まるごと任せず、背景・キャラ・字を別々の部品として描かせます。置き場所とロゴは、プログラムで数字を決めて重ねます
- キャラは手本の絵を渡して、表情とポーズだけを描き直させます。顔と目の大きさは、数字で頼みます
- 仕上げる前に、幅640・360・168に縮めて、スマホの小さい表示で読めるかを確かめます
- 試作は low で安く作り、本人が「いい」と言った案だけ high で仕上げます

この記事で取り上げた、伸びた回の動画です（中身はサムネイルではなく、AIへの頼み方の話です）。

<div style="position:relative;width:100%;aspect-ratio:16/9;margin:1.5em 0;">
<iframe src="https://www.youtube-nocookie.com/embed/Lf6nQKgzUK0" title="その頼み方、もう古いです。Anthropic公式が発表したAIへのNG指示5つ" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:8px;" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

この記事で答えるのは、次の3つです。

- 伸びた回のサムネイルは、ほかの回と何が違ったのか
- キャラと背景を、画像AIにどう頼めば崩れないのか
- 字をどう重ねて、スマホの小さい表示でどう確かめるのか

## 先に結論：画像AIに1枚まるごと任せず、部品で描かせる

- 一番大きい字は、製品名ではなく「見ている人に起きること」にする
- 画像AIには背景・キャラ・字の部品を別々に描かせ、置き場所とロゴはプログラムで重ねる
- 試作は low で安く作り、私が「いい」と言った案だけ high で仕上げる

![サムネイルを作る6つの手順。伸びた回と見比べる、一番大きい字を決める、絵の部品を作る、プログラムで重ねる、小さい表示で確かめる、本人が選ぶ](/blog/gpt-image-2-6-youtube-thumbnail/diagram-01-flow.webp)

流れは6つです。伸びた回と見比べる、一番大きい字を決める、絵の部品を作る、プログラムで重ねる、小さい表示で確かめる、本人が選ぶ。このうち画像AIが受け持つのは「絵の部品を作る」ところだけです。

背景もキャラも、それに字も、行ごとに別々の部品として描かせます。組み立てと確かめは Claude Code、選ぶのは私の仕事です。

逆を返せば、画像AIに1枚まるごと任せないことがコツです。字の位置もキャラの大きさも、あとから数字で動かせるようにしておくと、直しが入っても作り直さずに済みます。

## 前提知識：Claude Code は「絵師を呼べる看板屋」

### Claude Code と GPT Image 2.6 の役割

Claude Code は、Anthropic の AI です。パソコンの中でファイルを作ったり、プログラムを動かしたりしながら、仕事を進めてくれます。

私の会社では、この Claude Code に、OpenAI の画像を作る API（外から呼び出す窓口）を道具として持たせています。なので「この回のサムネイルを作って」と頼むと、Claude Code がプロンプトを書いて GPT Image 2.6 を呼び、できた部品をプログラムで組み立てるところまで進めます。

たとえるなら、Claude Code は看板屋さんで、GPT Image 2.6 は腕のいい絵師です。絵師には背景・キャラ・字を1枚ずつ別の紙に描いてもらい、どこに貼るかは看板屋が定規で測って決めます。絵師は絵がうまい反面、「この字を左から24ミリの所に」といった注文は苦手です。

これは OpenAI の公式ページにも書いてあります。12月7日に確かめたところ、字の置き場所やくっきりさはまだ不正確なことがある、同じキャラやブランドの見た目が回ごとにずれることがある、細かい配置は難しい、という趣旨の注意がありました。

この記事の手順は、ちょうどこの3つの弱いところを、プログラムと人の目で補う形になっています。

### モデルの設定と料金

GPT Image 2.6 には sunburst と flare の2つがあり、私は sunburst を使っています。品質は low・medium・high・xhigh・max・auto から選べます。大きさは各辺16の倍数・縦横比1:3〜3:1・各辺3,840画素まで（総画素数にも上限と下限があります）の範囲で指定できます（12月7日の公式ページ）。

料金は画像の出力が100万トークンあたり30ドルです。12月7日に low・2048×1152 で作った1枚は約3.6円、伸びた回の字の部品（high）は1枚約6.6〜8.2円でした。

モデルの選び方と料金の比べは、連作の1本目「[GPT Image 2.6 完全攻略](/blog/gpt-image-2-6-kanzen-koryaku/)」でくわしく書いています。

### 図解や資料の画像は、別の記事で

この記事の図のうち、表紙（一覧に出るサムネイル画像）と、6つの手順の図・「試作は low、OKのあと high」の図の3枚は、12月7日に GPT Image 2.6 の low で1回ずつ作りました（3枚で約11円）。

残りの図は、実物のサムネイルと部品をプログラムで並べたもので、新しく画像は作っていません。図解や資料の画像の作り方も、別の記事にまとめます。

## ステップ1：伸びた回と見比べて、一番大きい字を決める

### 合計ではなく「1時間あたり」で並べる

公開した日が違う回は、合計の再生回数では比べられません。そこで11月25日の夜、公開中の長い動画10本を、公開からの1時間あたりの再生で並べて、今のサムネイルと見比べました。

伸びたのは11月22日の回だけで、1時間あたり214回でした。ほかの9本は、2回が3本、1回が4本、0回が2本です。

![伸びた1本とほかの9本の違い。一番大きい字、色、字の数、感情の4つを表で比べた図](/blog/gpt-image-2-6-youtube-thumbnail/diagram-02-grown-vs-others.webp)

### 違いは4つありました

1つ目は、一番大きい字です。伸びた回は「その頼み方／もう古い」で、見ている人が毎日やっていることを否定していました。伸びなかった回は、製品名や機能名と「徹底解説」「徹底検証」「実演解説」が主役で、自分に何が起きるかが字にありませんでした。

2つ目は色です。伸びた回だけが赤い警告の光の背景で、ほかの9本は紺・青・白が中心でした。並べると、9本は同じ動画に見えます。

3つ目は字の数です。伸びた回は5字と4字、それに小さい札が1つだけでした。字の多い回は、スマホの小さい表示では読めませんでした。

4つ目は感情です。伸びた回は、困った顔のキャラが汗をかいて「やっちゃった」を見せていました。ほかの回は、無表情のロボットやロゴや画面です。

繰り返しになりますが、伸びた回は1本だけなので、ここから言えるのは型までです。題名と題材（公式の使い方）の力も大きく、サムネイルだけの効果は分けられません。

実際、同じ「公式・NG5選」の言葉の形をまねた次の回は、公開2日で59回でした。言葉の形だけ写しても伸びなかった、というのが社内の記録に残る教訓です。まねるのは見える言葉ではなく、伸びた理由のほうです。

### ほかの材料も、同じ向きを指していた

同じ分野で参考にしているチャンネルの12本も見ました（名前は伏せます）。12本すべてが、本人の驚いた顔に赤やマゼンタの色、上から「状況→製品名→感情の一言」の3段でした。

同じ題材の海外の動画16本を、1時間あたりの再生の多い順に並べたときも、上位は見ている人のことを短い字で言うか、見ている人の行動を止める型でした。上位7本のうち4本が「Don't／Stop／Never tell」の形です。手順の説明やロゴを並べた回は、伸びていませんでした。

もう1つの私のチャンネル（AI動画ナビ）で11月18日にクリック率を見たときも、上位2枚は「できた物の絵＋数字か手軽さの言葉」（6.6%・6.1%）で、下位は「道具の名前の掛け算」（3.4%・3.6%）でした。ただ、表示が1,400〜3,500回の回は1.2ポイントほど揺れるので、言えるのは大きい差だけです。

### 言葉は、私の直しで決まった

伸びた回のサムネイルは、11月20日の夜に3案から選びました。AIのおすすめは「「重要！」は逆効果」の案でしたが、私は題名と同じ言葉の「その頼み方／もう古い」を選びました。

そのうえで、直しを2つ出しています。黄色の札の「公式が「やめていい」5つ」には「ちょっと意味がわかんない」と言って、「指示の仕方の新常識」に替えてもらいました。もう1つは「右側がちょっと寂しい」で、Claude を擬人化した困った顔のキャラを、画面の高さの約8割の大きさで入れてもらいました。

![本人の直し2つ。直す前の案Aと決定版を並べ、黄色の札の言葉の差し替えと、右側に大きく入れたキャラを示した図](/blog/gpt-image-2-6-youtube-thumbnail/diagram-03-owner-fixes.webp)

ここから学んだのは、小さい札は「何の話か」が一言で分かる言葉にする、ということです。この回では、題名の言い回しを縮めた言葉にしたら、意味が通らなくなりました。

### 「伸びるやつ」の頼み方

11月25日に撮った3本では、私は Claude Code にこう頼みました。「最高のサムネイルも作っておいてください。伸びるやつ」「ちょっと大げさにするぐらいがちょうどいい」「今までのね、考えてみて」。最後の一言で、Claude Code は上の見比べを先にやってから作り始めました。

途中で、人の顔を外す直しも出しています。「人を入れなくてもいいです。人が入れない方が伸びるので、人は入れないで、ChatGPTやGeminiや、ですね、Claudeの擬人化したキャラクターを入れるようにしてください」。これは私の見立てで、数字で確かめたわけではありません。

### 嘘は書かない

「ちょっと大げさに」と言っても、嘘は書きません。公式が言っていないこと、作り話の数字、ほかより上だと名乗る言葉は書かず、言い切れないことは「？」の問いにします。

11月25日は、作ったあとで別のAIに読むだけの点検役を頼み、言い過ぎを探してもらいました。札の言葉が強すぎると言われた所は、問いの形や、範囲を絞った言葉に直しています。

### コピペ用：サムネイルの決まり

11月25日に当てはめた決まりを、Claude Code にそのまま渡せる形に整えたものです。

```text
次の回のサムネイルを作る前に、このチャンネルの公開中の動画を、公開からの1時間あたりの再生で並べてください。伸びた回とほかの回の、一番大きい字・色・字の数・キャラや顔の表情を表にして、違いを書き出してください。
そのうえで、次の決まりで3案作ってください。
・一番大きい字は、製品名ではなく「見ている人に何が起きるか」（否定・驚き・不安）。製品名は上の小さい札で
・赤・オレンジ・黄・マゼンタの強い色。紺だけの背景にしない
・字は3段まで。一番大きい段は2〜6字
・右にキャラを大きく、字と同じ気持ちの顔にして、白いふちで背景から浮かせる
・公式が言っていないこと・作り話の数字は書かない。言い切れないことは「？」の問いにする
・公式ロゴには何も重ねない。右下（再生時間の札）には字を置かない
```

## ステップ2：絵は部品に分けて、画像AIに描かせる

### 背景は「字なし」で頼む

1つ目の部品は、舞台の背景です。伸びた回では、左を暗い紺に、右から赤い警告の光が差す舞台を頼みました。プロンプトの最後には「字・数字・ロゴ・画面・書類・物・人は描かない。照らされた空の舞台だけ」という意味の文を入れています。

字を背景と一緒に描かせないのは、置き場所を画像AIに決められてしまうからです。直しが入るたびに背景ごと作り直すことになり、誤字が出ればまた1枚やり直しです。背景は medium で1枚、約6円でした（プロンプト全文は付録に載せます）。

### 字は「背景が透明の部品」として、行ごとに描かせる

伸びた回と11月25日の3本では、字も画像AIに描かせています。ただし背景を透明にして、行と行の間をはっきり空けて描かせ、プログラムで1行ずつ切り分けてから置きました。

やってみて分かった弱点があります。字の部品9枚のうち6枚で、いちばん下の段が画像の下の端で切れていました。いちばん大きい段だけを「1段だけ・上下に15%の余白」の部品で作ると、切れなくなりました。

![部品に分けて作り、プログラムで重ねる。背景（字なし）・字の部品・札の部品・キャラを別々に作り、決定版に組み立てた図](/blog/gpt-image-2-6-youtube-thumbnail/diagram-04-parts.webp)

伸びた回の部品は、背景1枚、字の部品2枚（「その頼み方／もう古い」と、直したあとの黄色の札）、キャラ1体です。そこに本編の画面から切り抜いた指示書の札と、Claude の公式ロゴを足して、プログラムで重ねています。

### キャラは「手本の絵」を渡して、表情とポーズだけ描き直す

キャラは、私が11月6日に動画用に決めた、Claude を擬人化した粘土風のキャラです。Anthropic の公式のキャラクターではありません。

新しい表情を頼むときは、毎回このキャラの絵を手本として一緒に渡し、「同じキャラのまま、表情とポーズだけ変えて」と頼みます。ゼロから描かせると、回ごとに形や色が少しずつ変わってしまうからです。

11月25日の作り直しで、顔について分かったことが2つあります。1つ目は、顔は最初から大きく頼むことです。1回目は顔が小さく、スマホの小さい表示で表情が読めませんでしたが、「目と口を手本の約2.5倍に、表情を大げさに」と足すと読めるようになりました。

2つ目は、目の大きさを数字で書くことです。「目は体の幅の約5分の1」と書かなかった5体は、また顔が小さく、作り直しに約41円かかりました。

![キャラは手本を渡して表情とポーズだけ描き直す。目の大きさを数字で書いた版と書かなかった版、3匹を1匹ずつ描いて置き直した例を並べた図](/blog/gpt-image-2-6-youtube-thumbnail/diagram-05-character.webp)

キャラ以外の絵の部品では、頼んでいない人物が描かれたこともありました。頭を抱える漫画の男性が紛れ込んだので、それからは「人物・顔を描かない」をプロンプトに足しています。

### 何匹も出すときは、1匹ずつ描く

AIに入れた会社の情報の行き先を話した回では、ChatGPT・Gemini・Claude の3匹を入れました。最初は3匹を1枚に描かせましたが、詰まった形になって右上が空き、私は「この3つだけ、もう少し右上が寂しいので、3匹をもう少しいい感じに配置する」と頼んでいます。

そこで1匹ずつ別の絵に描かせ、プログラムで置き直しました。後ろの2匹を高く、前の1匹を大きくでき、左右の反転も入れ替えも自由になります。

役の付け方にも決まりができました。驚くのは、話の主語になっている会社のキャラだけにします。3匹が同じ顔で驚くと「3社とも」と読まれ、ほかの子を笑顔にすると「その会社は安心」と読まれるので、ほかは「えっ？」の顔にしました。

なお、ChatGPT と Gemini のキャラは同じ粘土風で新しく作ったもので、OpenAI・Google の公式のキャラクターではありません。

### 本物の動画のコマを、マスクで広げる

画像AIに描かせない、という選び方もあります。動画生成AIの Seedance 2.5 の4Kを試した回（提供の回）では、私は「このカットの映像美をそのまま使って」と頼みました。2回目までは画像AIが虎を描き直していたので、本物の4Kのコマに戻したわけです。

使ったのは、水を飲む虎の2.0秒のコマです。これを82%に縮めて右へ寄せ、下へずらすと、左と下に元のコマに無い所ができます。そこだけを GPT Image 2.6 に描き足してもらいました。

やり方は、元の絵と同じ大きさの「マスク」を一緒に渡すことです。マスクの透明な所だけが描き足され、ほかはそのまま残ります。公式ページでは、元の絵とマスクは同じ形式・同じ大きさで50MB未満、マスクには透明の情報（アルファチャンネル）が要る、とされています。

描き足したあとは、本物のコマを上から重ね戻しました。なので、虎の目・鼻・ひげ・前足は本物の画素のままです。

途中で私が「いけてない。もうちょっと虎は下の方まで使って。虎の位置はもっと下」と言ったので、上側（虎の両耳と背中）も同じやり方で広げ、240画素下げて切り出しています。

![本物の動画のコマをマスクで広げる。元の4Kのコマ、縮めて右へ寄せた下絵とマスク、GPT Image 2.6 が埋めた絵、本物を重ね戻した背景の4段階](/blog/gpt-image-2-6-youtube-thumbnail/diagram-06-outpaint.webp)

つなぎ目は、原寸で見ても分かりませんでした。費用は high・3840×2160 で7回、記録では1回およそ17円の見込みで、合わせて120円ほどです（2.6の単価を確かめる前に見積もった数字です）。

元の絵への忠実さを上げる input_fidelity という設定は、2.6 では受け付けられず、エラー（400）が返ってきました。

### コピペ用：キャラの表情とポーズだけ描き直す

伸びた回のキャラを作ったときのプロンプトです。手本の絵を一緒に渡して /v1/images/edits で呼び、size=1024x1536・background=transparent・output_format=png を付けました。1段落目のキャラの見た目の説明を、自分のキャラに書き換えて使ってください。

```text
Keep the character from the reference image exactly the same character: the same orange starburst-shaped mascot made of soft matte clay, the same number and shape of rounded rays, the same simple face (two small black dot eyes), thin dark navy arms and legs, cream-white cartoon gloves, dark navy shoes, the same soft studio lighting and 3D clay look.
Change only the pose and the expression:
- The character looks troubled and a little embarrassed, as if told "that way of asking is outdated".
- The body and face turn slightly to the LEFT side of the image (three-quarter view), looking toward the left.
- One gloved hand scratches the side of its head (the upper rays) awkwardly. The other hand is held up in front of the chest, palm open, in a nervous "uh-oh" gesture.
- The face: the same two dot eyes, eyebrows raised and slanted in a worried way (two short dark brow lines), a small wavy uneasy mouth, and ONE big light-blue cartoon sweat drop next to its head.
- Knees slightly bent, leaning back a little.
- No clipboard, no paper, no props at all.
Full body in frame with a generous empty margin on all sides. Fully transparent background. No ground, no floor, no cast shadow, no glow, no sparkles, no text, no letters, no symbols.
```

11月25日からは、ここに顔を大きくする1文（付録に載せます）を足しています。curl でプロンプトを送るときは --form-string を使ってください。-F だと「;」から後ろが捨てられることがありました。

## ステップ3：字はプログラムで重ね、小さい表示で確かめてから選ぶ

### 置き場所は、数字で決める

部品がそろったら、Claude Code がプログラムで重ねます。下から背景、キャラや札、字の順に重ね、公式ロゴを使う回はロゴをいちばん上に置きます。

字の置き場所は、画像AIには頼みません。字の部品を1行ずつ切り分け、「幅を何画素、中心をどこ」と数字で置きます。

4行の字を組んだ回では、さらに細かくやりました。行ごとに実際に描かれた字の外枠を画素で測り、1280×720 の画面で、左右の端を24〜668画素にそろえ、上下は20〜608画素、行の間は4行とも26画素にしています。こうすると短い行ほど自然に大きくなり、字の大きさは上から87・82・166・111画素になりました。

このときの私の注文は「文字はできるだけ大きく」「もっと縦の幅使って」「行間開けてバランスよく」でした。感覚的な言葉ですが、Claude Code がそれを画素の数字に置き換えて組み直しました。

### 字体・ふち・色

字の作り方は、2通り試しています。1つは、画像AIに字の部品として描かせる方法です。白い字に紺の太いふち、金のグラデーションに赤茶のふち、黄色の札に黒い字、とプロンプトで細かく指定しました（この節の最後に全文を載せます）。

もう1つは、プログラムでフォントを打つ方法です。4Kの回では画像AIに字を描かせず、日本語はヒラギノ角ゴ W9 に紺の太いふち、金は縦のグラデーションと光を付けました。製品名の行は、私の「Seedance 2.5 4K のフォントはオフィシャルのものと同じものを」に合わせて、公式ページと同じ Stack Sans Headline（Google Fonts で無料・OFL）にしています。

どちらの場合も、仕上げの前に字は全部拡大して、1字ずつ確かめます。

キャラには白いふちを付けて、シールのように背景から浮かせました。赤い光の上だと、だいだい色のキャラが背景に沈んでしまうからです。

### 公式ロゴと右下には、何も重ねない

Claude の公式ロゴを入れた回は、プレスキットの絵を色・形・比率そのままで置き、画像AIには描かせていません。ロゴの周り26画素に字の影や光が入っていないことと、ロゴの画素が元のロゴと同じことを、プログラムで数えて確かめています。

右下の、再生時間の札が出る所（右から20%・下から18%）には字を置きません。せっかくの字が、札に隠れてしまうからです。

### 直しは「置き直すだけ」で済むことが多い

部品に分けておくと、直しが安く済みます。11月25日の夜、案Gを見た私は「これもいいんだけど、もっと絵と文字を大きくして全体に使って、左上からClaude、Gemini、ChatGPTのキャラクターを下に配置して、余ったスペースで横いっぱい使って、もっと文字を大きくしたのを一枚作って」と頼みました。

Claude Code は、字の部品を上に横いっぱい（白い字は幅の93%、赤い字は97%）に広げ、3匹を下に左から並べて、脚を画面の下で切りました。字を最後に重ねるので、キャラの頭が字の後ろに入っても字は欠けません。新しい画像生成はしていないので、この直しは0円です。

![案Gから案Hへの直し。字の部品を上に横いっぱいに広げ、3匹のキャラを下に並べ直した前後の比較](/blog/gpt-image-2-6-youtube-thumbnail/diagram-07-plan-g-to-h.webp)

なお、この回はこのあとも、字の色や大きさの調整を続けました。

### スマホの小さい表示で確かめる

仕上げる前に、サムネイルを3つの幅に縮めて並べます。幅640、スマホの一覧の幅360、関連動画の幅168です。右下には、再生時間の札（時間は仮）も付けます。

見るのは4つです。一番大きい字が幅168で読めるか、キャラの表情が分かるか、字とキャラが触れていないか、再生時間の札に何もかかっていないか。伸びた回は、幅168でも「もう古い」とキャラの困った顔が分かりました。

![スマホの小さい表示で確かめる。2枚のサムネイルを幅640・360・168に縮めて並べ、右下に再生時間の札を置いて見比べた図](/blog/gpt-image-2-6-youtube-thumbnail/diagram-08-small-size.webp)

11月25日は、この見比べを別のAIにも見せて、点検してもらいました。誤字や字の崩れ、言い過ぎ、ロゴへの重なりを、作った側とは別の目で探してもらうと、自分では見落とす所が出てきます。

### 最後は、本人が選ぶ

AIは案を並べて、おすすめと理由まで出してくれます。ただ、決めるのは私です。

伸びた回では、AIのおすすめと私の選択が分かれました。4Kの回の最後の4行版では、AIのおすすめと私の選択が同じでした。

### YouTube に上げる大きさ

12月7日に YouTube のヘルプで確かめた決まりは、次のとおりです。

- 動画のサムネイルは 3,840×2,160 画素がおすすめ
- 幅は640画素以上、形式は JPG や PNG など、縦横比は16:9
- ファイルの大きさは、パソコンからなら50MBまで。スマホからは動画のサムネイルが50MB・ポッドキャストが10MBまで
- 独自のサムネイルを上げるには、アカウントの確認が済んでいる必要がある

11月の私の記録では、上げる版は 1280×720・2MB以内で作り、4Kの回だけパソコンから上げる 3840×2160 の版も作っていました。決まりは変わることがあるので、作る日に公式のヘルプを見てから大きさを決めてください。

### 試作は low、OKのあとで high

11月25日の3本では、部品とキャラを合わせて97回、約755円かかりました。この時点では、ほとんどを high で作っていたからです。

そこで私は、その日の夜にこう決めました。「基本的にImage 2.6のローコストで作る」「私のOKが出てからクオリティを上げて作る。ちょっとコストが高いです」。4Kについても「私が『いい』と言った時だけ4K画像で作るようにしてください」と伝えています。

![試作は low、OKのあと high。low で試作し、並べて選んでもらい、OKの案だけ high で仕上げる3段階の図](/blog/gpt-image-2-6-youtube-thumbnail/diagram-09-low-then-high.webp)

11月25日からは、試作・別案・作り直しは low で作り、私が「いい」と言った案の仕上げのときだけ high にする決まりにしました。low は字の誤りが出やすいので、試作では言葉と構図だけを見ます。

### コピペ用：字の部品（背景が透明・行ごと）

伸びた回の字の部品のプロンプトです。2048×1152 で、background=transparent と output_format=png を付けて呼びます。「」の中の字を、自分の言葉に替えて使ってください。

```text
Lettering elements for a Japanese YouTube thumbnail, on a fully TRANSPARENT background (alpha channel). Draw ONLY the lettering rows described below; everything else must be completely transparent: no background color, no stage, no documents, no pictures, no particles, no light rays, no logos.
TEXT RULES: Draw ONLY the text listed below, each item exactly once, spelled exactly as given (every Japanese character, every punctuation mark and every digit exact). No other words, letters, numbers, symbols or watermarks.
Style: extremely high impact, bold, glossy, professional Japanese YouTube thumbnail lettering in a thick heavy rounded gothic typeface, readable at very small size. Every row is horizontally CENTERED in the image, on ONE line, and the rows are separated by clearly EMPTY transparent gaps (at least 5% of the image height) so they can be cut apart.
Rows from top to bottom:
- Row 1 (top area, cap height about 13% of the image height): 「その頼み方」 in pure WHITE with a faint silver gradient, a very thick dark navy outline and a strong drop shadow.
- Row 2 (middle area, cap height about 24% of the image height, the biggest text): 「もう古い」 in metallic GOLD gradient (bright yellow at the top to deep orange at the bottom), a very thick dark red-brown outline, a thin white inner stroke and a strong red outer glow.
- Row 3 (bottom area, text height about 7% of the image height): a bright YELLOW rounded rectangle label with a thin dark outline, containing heavy BLACK text 「公式が「やめていい」5つ」.
Text list (and nothing else): 「その頼み方」「もう古い」「公式が「やめていい」5つ」.
```

この3段目の札が、私が「ちょっと意味がわかんない」と言った札です。直したあとの札だけを作るプロンプトは、付録に載せます。

## よくある質問

### 字も画像AIに描かせて大丈夫ですか？

描かせても使えますが、背景と一緒には描かせないでください。背景を透明にした字だけの部品で、行の間を空けて描かせ、プログラムで切り分けて置くのが私のやり方です。

OpenAI の公式ページにも、字の置き場所やくっきりさはまだ不正確なことがある、とあります。仕上げの前には全部の字を拡大して確かめ、心配ならフォントで打つ方法に切り替えます。

### 顔は入れたほうが伸びますか？

正直なところ、分かりません。私は「人が入れない方が伸びる」と考えて AI経営ナビではキャラに替えましたが、これは私の見立てです。参考にしたチャンネルの12本は、逆に全部が本人の驚いた顔でした。

AI動画ナビの11月18日の数字では、顔写真のある5本（6.1・5.1・4.5・3.6・2.9%）とない5本（6.6・5.5・5.5・4.4・4.2%）で、クリック率に差は見えませんでした。本数も表示回数も少ないので、ご自分のチャンネルで試して決めるのが確かです。

### 公式ロゴや、各社のキャラを使っていいですか？

ロゴは画像AIに描かせず、各社が配っている公式の絵を色・形・比率そのままで置き、上に何も重ねないようにしています。使い方の決まりは会社ごとに違うので、使う前に各社のブランドのページを確かめてください。

キャラは私が作ったもので、各社の公式のキャラクターではありません。ChatGPT と Gemini のキャラは形がロゴに近い、という点検の指摘も出ていて、どこまでならよいかは自社で判断が要るところです。

## まとめ：明日からの3ステップ

1. 自分のチャンネルの動画を1時間あたりの再生で並べ、伸びた回とほかの回の「一番大きい字」を書き出す
2. 次の回は、画像AIに字のない背景とキャラだけを low で頼み、字は行ごとの部品かフォントで、数字で置く
3. 幅168に縮めて見比べ、自分で1案を選んでから、その案だけ high で仕上げる

今日の一手は、直近10本のサムネイルを1枚に並べて、一番大きい字が「製品のこと」か「見ている人のこと」か、印を付けてみることです。

## 付録：プロンプト全文

### 背景（字なし）

伸びた回の背景です。2048×1152・quality=medium で作りました。

```text
Background plate for a Japanese business YouTube thumbnail, 16:9. A dark deep-navy to near-black studio stage with a subtle glossy reflective floor in the lower fifth and a few soft floating light particles. Warm GOLD spotlight beams come from the upper left. From the right side, an intense RED-CORAL warning glow and red light beams, like an alarm light, fill the right 45% of the image. The left 55% stays darker navy so that big text placed there will pop.
Absolutely no text, no letters, no numbers, no logos, no screens, no documents, no objects, no people. Only the empty lit stage.
```

### 黄色の札だけ（直したあと）

「ちょっと意味がわかんない」のあとに作り直した札です。字の部品のプロンプトの最初の3段落（Rows の手前まで）のあとに、これを続けます。

```text
Only ONE row, in the vertical center of the image: a bright YELLOW rounded rectangle label with a thin dark outline (the same style as a Japanese TV caption label), containing heavy BLACK text 「指示の仕方の新常識」. The label is about 12% of the image height tall and about 80% of the image width wide.
Text list (and nothing else): 「指示の仕方の新常識」.
```

### 顔を大きくする1文

11月25日から、キャラのプロンプトの最後に足している文です。新しい表情を頼むときは、目の大きさも「each eye about one fifth of the body width」と数字で書き足します。

```text
IMPORTANT: make the facial expression very exaggerated and readable from far away, like a YouTube thumbnail: the eyes and the mouth are drawn about 2.5 times bigger than in the reference (still the same simple style: black bead eyes or white round eyes with black pupils, simple dark mouth), the face area stays in the center of the body and is not covered by hands.
```

### 本物のコマを広げる（マスクつき）

4Kの回で、左と下を描き足したプロンプトです。/v1/images/edits に元の絵とマスクを付け、size=3840x2160・quality=high で呼びました。

```text
Photo outpainting. This is a real 4K nature video frame of a tiger crouching at the edge of a calm pool, which has been shrunk and moved to the right. Only the transparent areas of the mask need new content: the whole left part of the image and a strip along the bottom. The soft blurry fill there now is only a rough hint.
Continue the scene naturally and photorealistically, like the same camera and the same shot:
- Background (upper part, left side): the same soft out-of-focus green jungle foliage and dark tree trunks, the same shallow depth of field, the same soft overcast light and colors.
- The thin dark wet rock ledge continues straight to the left at exactly the same height as in the photo.
- Below the ledge: the same calm green water surface continues to the left, with soft reflections of the green background, gentle ripples and a few small bright sparkles.
- Bottom strip: the water continues down; the reflection of the tiger in the water continues naturally below the existing reflection.
Keep the tiger and everything that is already visible in the photo exactly as it is (same position, size, colors and detail). The left side must stay calm and simple, mostly soft green background and water, because text will be placed there later. Do not add any other animal, person, text, letters, logo, watermark, frame or object anywhere.
```

## 公式の情報

- [YouTube ヘルプ：YouTube でカスタム サムネイルを追加する](https://support.google.com/youtube/answer/72431?hl=ja)
- [OpenAI：Image generation（画像生成のガイド）](https://developers.openai.com/api/docs/guides/image-generation)

内容は2026年12月7日時点のものです（サムネイルの決まりと画像生成のガイドは、12月12日にも変わりがないことを確かめました）。モデル・料金・サムネイルの決まりは変わるので、使う前に各公式ページで確かめてください。

## AIのご相談

WizTryは、熊本でのAI導入支援と企業向けの生成AI研修を中心に、累計100社超えの企業をお手伝いしてきました。サムネイルのような発信の画像づくりを、社内でどこまでAIに任せるかを考えたい方は、[熊本の生成AI研修](/kumamoto-ai-training/)や[熊本のAI導入支援](/kumamoto-ai-agent/)のページをご覧ください。AIに関するご相談は [お問い合わせ](https://wiztrydx.com/contact/) からお願いいたします。
