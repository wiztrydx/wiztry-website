---
title: "図解・資料の画像をAIで作る全手順｜GPT Image 2.6とClaude Codeで誤字を外に出さない台帳・頼み方・検品（1枚約4円）"
description: "図解や資料の画像を、GPT Image 2.6のいちばん安い設定（low）とClaude Codeで作る手順です。入れる字を先に決める台帳、字を崩さず余計な物を止める頼み方、OCRと原寸の目視で誤字を見つける検品まで。11回・約39.3円の実費と、頼み方の全文も載せました。"
pubDate: 2026-12-14T13:00:00
tag: "AI最新動向"
thumb: "/thumbs/gpt-image-2-6-zukai-shiryo.webp"
---

この記事の表紙と図7枚は、GPT Image 2.6のいちばん安い設定（low）で、Claude Codeに作らせました。生成したのは11回、かかったお金は合わせて約39.3円です。図1枚あたりにすると、約3.7円でした。

弊社では11月25日から、画像は「基本的にImage 2.6のローコストで作る」ことにしています。品質を上げるのは、私がその案を見て「いい」と言ってからです。そのときClaude Codeには「私のOKが出てからクオリティを上げて作る。ちょっとコストが高いです」と伝えました。

ただ、安い設定で作ると、字が崩れたり、頼んでいない物が入ってきたりします。今回も、画像に入れた74項目の字のうち1か所にしみと余計な点が入り、ロボットの顔は図によって2通りに分かれました。

弊社は熊本を拠点に、企業向けの生成AI研修とAIエージェントの導入支援をしています。この記事では、図解や資料の画像を安い設定で作り、誤りを外に出さないところまでの手順を、社内の記録と今回の実物でまとめました。答えるのは、次の3つです。

- AIに図解を頼む前に、何を決めておけばいいのか
- 字を崩さず、余計な物を入れさせないには、どう頼めばいいのか
- できた画像の誤字や余計な物を、どうやって見つけて直すのか

料金と設定の範囲は、12月7日にOpenAIの公式ページ（料金表と画像生成の手引き）で確かめています。手順は、社内で8月から12月までに作った図解・資料の画像の記録と、この記事の画像を作ったときの記録（生成のログ、実費の表示、文字の読み取りの結果）から書いています。

11月より前の記録は、前のモデル（GPT Image 2と2.5）の時期のものです。今の2.6でも同じとは限らないので、本文でも「前のモデルの時期の記録」と書き分けます。

この記事は、GPT Image 2.6の連載の3本目です。頼み方の全文（英語）は付録に載せています。

## この記事の要点

- 絵を頼む前に、画像に入れる字を全部書き出します（台帳）。字は題と短い札までにして、説明の文は本文に書きます
- 見た目の指定（様式の前置き）は、全部の図の先頭に同じ文を置きます。字は「The text must read exactly:「…」」の形で1つずつ渡し、描かせない物は名指しで止めます
- lowで案を出し、字は機械（OCR）と原寸の目視で全部読みます。作り直すのは誤りのある図だけです
- 数字・写真・ロゴ・ページ番号は描かせず、後から重ねます
- 今回は11回・約39.3円で、1回目で字の誤りが出たのは74項目のうち1項目でした。字の誤りより、絵のずれのほうが多く出ました

Claude CodeにAIの道具を持たせる仕組みは、こちらの動画でくわしく解説しています。

<div style="position:relative;width:100%;aspect-ratio:16/9;margin:1.5em 0;">
<iframe src="https://www.youtube-nocookie.com/embed/Da2ZtGqvb4g" title="AI社員10体・Claude Codeで寝ている間にAIが働く仕組み（AI経営ナビ）" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:8px;" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

## 先に結論：字を先に決めて、安く作って、全部読む

結論から言うと、押さえるのは次の3つです。

- 台帳：絵を頼む前に、画像に入れる字を全部書き出す。題、小見出し、本文、それと描く物
- 頼み方：見た目の指定（様式の前置き）は、全部の図の先頭に同じ文を置く。字は「The text must read exactly:「…」」の形で1つずつ渡し、描かせない物は名指しで止める
- 検品：lowで案を出し、人が選ぶ。字は機械（OCR）と原寸の目視で全部読み、誤りのある図だけ作り直す。数字・写真・ロゴ・ページ番号は描かせず、後から重ねる

![図解・資料の画像を作る6つの手順。①台帳で入れる字を先に書く、②様式の前置きは全部の図の先頭に同じ文、③頼み方は字を1つずつ渡す、④lowで案を出して人が選ぶ、⑤機械と目で全部の字を読む、⑥数字・写真・ロゴは後から重ねる](/blog/gpt-image-2-6-zukai-shiryo/diagram-01-flow.webp)

図にすると、この6つの手順です。この図も、この手順で作りました。

## 前提知識：描くのはAI、選んで読むのは人

先に、だれが何をするのかを分けておくと、このあとの話が分かりやすくなります。登場するのは、Claude Code、GPT Image 2.6、そして人の3つです。

### Claude Codeは、頼む係と照合する係

Claude Codeは、画像そのものを描くAIではありません。台帳を書き、画像のAIに頼み、できた画像の字を台帳と照らし合わせる係です。

11月20日に出した動画で、私はこう話しました。「ここでClaude Codeに渡している道具は、他の会社のAIです。画像はChatGPTを作っているOpenAIのAPI」。同じ動画で「仕事に合わせて別々のAIを道具としてClaude Codeに持たせているんです」とも話しています。

画像づくりは、その道具の1つです。動画では、AIエージェントを働かせるコツを「仕事ごとに必要な道具をきちんと渡すこと」とお話ししました。同じ動画の内容は、[Claude Codeのスケジュール機能の記事](/blog/claude-code-neteruma-ai-shain/)にもまとめています。

### GPT Image 2.6は、描く係

GPT Image 2.6は、OpenAIの画像のAIです。APIでは、細かい絵に向くsunburstと、速く何度も試すのに向くflareの2つがあり、弊社の既定はsunburstのlowです。

品質（quality）は、low・medium・high・xhigh・max・autoから選べます。公式の手引きによると、書かなければautoになります。なので、安く作りたいときは、lowと書いて渡します。

モデルの違いや料金のくらべ方は、この記事では深入りしません。アプリとAPIの使い分けや設定は、連載1本目の[GPT Image 2.6 完全攻略](/blog/gpt-image-2-6-kanzen-koryaku/)にまとめています。

### 人は、選ぶ係と読む係

この記事の手順で、人に残している仕事は2つです。lowで出た案から使う物を選ぶことと、最後に全部の字を読むことです。

![画像づくりの役割分担。Claude Codeは台帳を書き、頼み、照合する。GPT Image 2.6は絵と短い字を描く。人は案を選び、最後に全部読む](/blog/gpt-image-2-6-zukai-shiryo/diagram-02-roles.webp)

### 画像で作るか、HTMLで作るか

弊社の図解の担当（Claude Codeに読ませている決まり）は、図解を2つの作り方で使い分けています。「図解作って」とだけ頼まれたら、GPT Image 2.6のlowで1枚の画像にします。

「HTML」「1ファイル」「コピペ」「印刷」「フォルダ階層」のどれかが出たら、画像ではなくHTMLで作ります。また、スライドに載せる頼み方の例やコード、コピペして使う文言は、画像にせず文字のまま残す決まりです。この記事でも、頼み方は画像にせず、文字のまま載せています。

## ステップ1：台帳で、絵を頼む前に入れる字を決める

最初にやるのは、絵を頼むことではありません。画像に入れる字を書き出すことです。弊社では、これを台帳と呼んでいます。

### 台帳に書く4つ

台帳には、1枚ごとに次の4つを書きます。

- 題：図でいちばん大きな字
- 小見出し：札ごとの短い見出し
- 本文：短く、少なく
- 描く物：絵の中身と並べ方（ここは英語で書きます）

![台帳に書くこと。①題は図でいちばん大きな字、②小見出しは札ごとの短い見出し、③本文は短く少なく、④描く物は絵の中身と並べ方](/blog/gpt-image-2-6-zukai-shiryo/diagram-03-ledger.webp)

今回の台帳は、表紙と図7枚で74項目、字数にすると701字でした。1枚あたり2〜14項目です。

### 字は短く、少なくする

弊社の決まりには、lowは文字の誤りや細かい所の崩れが出やすい、と書いてあります。今回は、画像の中の字を題と短い札までにしました。説明の文は画像に入れず、記事や資料の本文に書きます。

長い文や表を画像に描かせると、読み比べる字も増えます。11月5日に社内で、約830文字の料金表を画像にする試験をしました。2.6（Sunburst）のhighでは6枚とも間違いが無かった一方で、1枚ずつ試したmedium・maxとFlareでは、どれも1か所ずつ誤りが出ています。この試験の様子は、[ChatGPT Images 2.6の解説記事](/blog/chatgpt-images-2-6-kaisetsu/)でも紹介しました。

品質を上げても、字の検品は省けません。だから字の量そのものを減らしておきます。

### 台帳の下書きはAIに書かせる

台帳の下書きは、AIに書かせています。字の中身を直すなら、この段階です。画像になってから字を直すと、作り直しのたびに生成の費用がかかります。台帳の段階なら、文字を直すだけで済みます。

今回の台帳の1枚分（図3）を、そのまま載せます。Claude Codeは、この台帳から頼み方の文を組み立てます。

### コピペ用：台帳の1枚分（図3の実物）

```text
{"file": "03-ledger.png", "ja": "台帳に書くこと",
"title": "台帳に書くこと",
"subtitle": "絵を頼む前に、入れる字を決める",
"theme": "four cards as a tidy vertical list on the left and center; on the right a large plain clipboard illustration holding a blank sheet that shows only plain gray bars and no letters; the friendly white robot holds a plain pen beside the clipboard",
"sections": [
 {"heading": "① 題", "body": "図でいちばん大きな字"},
 {"heading": "② 小見出し", "body": "札ごとの短い見出し"},
 {"heading": "③ 本文", "body": "短く、少なく"},
 {"heading": "④ 描く物", "body": "絵の中身と並べ方"}
]}
```

## ステップ2：頼み方で、様式をそろえ、字を守り、余計な物を止める

台帳ができたら、頼み方の文を組み立てます。決まりは3つです。

![頼み方の3つの決まり。様式の前置きは全部の図の先頭に同じ英文、字の指定は1つずつ読み下す、描かない物はロゴや札を名指しで止める](/blog/gpt-image-2-6-zukai-shiryo/diagram-04-prompt.webp)

### 様式の前置きは、全部の図の先頭に同じ文

見た目をそろえるには、色や雰囲気の指定（様式の前置き）を、全部の図の先頭に同じ文で置きます。前のモデルの時期の記録ですが、8月に自社のサイトの絵を約100点作ったときは、英語の様式の前置きを1文字も変えずに全部の先頭に置き、様式が全点そろいました。

12月6日に社内のアプリの絵37枚を2.6のlowで作ったときも、共通の指示文は1文字も変えずに全部の絵に付けています。費用は合わせて約126円でした。

### 前置きに書くのは、色と雰囲気と読みやすさ

前置きには、背景の色、字の色、差し色、雰囲気を書きます。今回は、薄いブルーグレーの背景、紺の字、青と水色の差し色、注意の項目だけオレンジ、と指定しました。

この色は、11月6日の記事の図を作ったときの私の指示、「背景は暗くしない。うちのテーマカラーで見やすさ重視」を引き継いでいます。前置きには、暗い画面・ネオン・光る演出・サイバーな見た目にしない、とも英語で書いています。

10月に作った動画では、最初の版を見て、私は「全体的に派手すぎ・サイバーすぎて疲れる」と伝えました。そこで絵は、白を基調にした平らなイラストに作り直しています。日本語と英語の前置きを全枚の先頭に固定し、生成のログでは品質mediumの23回で約47.9円でした（前のモデルの時期の記録です）。

### 字は1つずつ、書いたとおりに読み下す

字の指定は、1つずつ「The text must read exactly:「…」」の形で渡します。どこに、どの大きさで、何色で置くかも添えます。そのうえで、画像の中の字は全部でいくつか（今回なら exactly 10 text items）を先に書き、それ以外の字を描かないように頼みます。

前のモデルの時期の記録ですが、8月にこの書き方でロゴやステッカーなど29点を作ったときは、作り直しは0点で、ロゴとステッカーの日本語も1回目で正しく出ました（字の入るロゴとステッカーは品質high。このときは、字を1つずつ区切って読み下す書き方も足していました）。今回の74項目でも、1回目で誤りが出たのは1か所だけでした。

鍵かっこ「」そのものは描かないように、と書いておくのも大事です。頼み方の中の「」は、字の区切りの印だからです。

紙や画面の絵の中には、字ではなく灰色の線だけを描くように書きます。10月の記録では、机の上の紙に、表のような文字に見えかねない模様が出ていました。

### 頼まないと入ってくる物を、名指しで止める

もう1つが、描かせない物の列挙です。社内の記録では、頼んでいないのに次の物が入ってきました。

- 実在の会社のロゴに似た印（PCにリンゴのような印など）
- 頼んでいない丸番号の札
- ノートPCのふたの丸い印
- 頼んでいない人物
- 建物に付いた看板や紋（建物にロゴ風の紋が出た）
- 町並みの奥のお城

![頼まないと入ってくる物。ロゴに似た印、丸番号の札、ノートPCのふたの丸い印、頼んでいない人物、建物の看板や紋、町並みの奥のお城](/blog/gpt-image-2-6-zukai-shiryo/diagram-05-dont.webp)

最後のお城だけが、今の2.6の記録です。12月2日、昔の町並みの絵を2.6のlowで描かせたら、頼んでいないお城が背景に入りました。ほかは前のモデルの時期の記録です。

前置きに「ロゴを描かない」と書くだけでは消えなかった例が、10月の記録にあります。ノートPCのふたの丸い印は、場面の文に「ふたは何も無い平らな面で、丸も点も紋も無い」という意味の英文を書いて、やっと消えています。

番号の札は、10月のある資料で、プランの札に台帳に無い「1・2・3」の丸番号が付いたものです。このときは「no number badges, no numerals」と書いて直りました。

今回の頼み方では、これを全部まとめて、最後に「STRICT」として並べました。今回の11回では、この6つは1つも出ていません。ただ、止めたから出なかったのか、たまたまなのかは、この回数では分かりません。

### コピペ用：描かせない物の列挙

```text
STRICT: Never draw any real company logos, app icons or brand marks (no OpenAI, ChatGPT, Microsoft, Google, Apple, X, LINE, Anthropic, Claude logos or lookalikes, no knot or flower-shaped marks, no starburst marks). Product names appear only as the plain text given above. Any laptop lid, tablet back or phone back is a completely plain flat surface with no circle, no dot and no emblem. Do not draw any people except the simple flat pictograms described above. Do not add number badges, page numbers or extra numerals; the circled numbers at the start of the card headings are the only numbering. Do not add buildings, castles, signboards or landscape scenery unless they are described above. Use only generic abstract icons.
```

## ステップ3：lowで案を出し、全部読み、後から重ねる

頼み方ができたら、lowで案を出します。そこから先は、選ぶ、読む、作り直す、重ねる、の順です。

### lowで案を出して、人が選ぶ

弊社の決まりでは、流れは「lowで案を出す→私が選んで『いい』と言う→その案だけ品質を上げて作り直す」です。試作・別案・作り直しは、すべてlowで作ります。

この決まりにしたのは11月25日です。その日、3本の動画のサムネイルの部品を91枚作り、費用は約714円になりました。ほとんどが品質highで、参照の画像も付けていたので、1枚8〜13円かかっていました。それを見て、私が止めました。

この記事の図は、すべてlowの版です。品質を上げた版は作っていません。

### lowの1枚は約3.7円。絵の分は約3円

今回の実費は、図1枚（1536×1024）で約3.6〜3.8円、表紙（2000×800）で約2.2円でした。1回の生成は約15〜19秒です。

内訳を見ると、図1枚の絵の分（画像の出力）は664トークンで、公式の料金（100万トークンあたり30ドル）で約3円です。残りの約0.7〜0.8円は、頼み方の文（約900〜1,000トークン）の分です。前置きや禁止の列挙を長く書くほど、この分が少し増えます。

合計は11回で約39.3円でした。どれも1ドル150円で計算しています。

### 検品は、機械で読み、目で読み、誤りだけ作り直す

![検品の3段。機械（OCR）で台帳の字と比べる、1字の崩れは原寸の目視で見つける、誤りのある図だけもう一度作る](/blog/gpt-image-2-6-zukai-shiryo/diagram-06-check.webp)

できた画像は、まず機械で読みます。Macに入っている文字の読み取り（OCR）で画像の字を読み、台帳の字と1項目ずつ比べます。台帳に無い字が読み取れたら、それも書き出します。

ただ、機械の結果は、そのままでは使えません。今回、1回目の8枚では、OCRが「誤り」と出したのが1項目、「台帳に無い字」が14行ありました。

14行のうち8行は、右下に重ねた弊社のロゴでした。1行は左下の注記、4行は絵のアイコンを字と読んだ物、残りの1行は誤りの項目そのものです。

作り直した3枚では、「誤り」が2項目出ましたが、どちらもOCRの読み違いでした。「AI」を「Al」と読んだ物と、丸数字の「④」を読み落とした物です。「AI」を「Al」と読む癖は、10月の記録にも書いてあります。

### 1字の崩れは、原寸の目視で見つける

今回、本当に誤っていたのは図3の1回目でした。「短く、少なく」の「く」と「、」の間に、青いしみと、点のような余計な線が入っていました。

OCRは「、」が無いと読んだだけで、しみまでは教えてくれません。原寸で切り抜いて見て、はじめて分かりました。

前のモデルの時期にも、1字だけの崩れがOCRを通ってしまった記録があります（10月）。機械で全部が合格でも、原寸で全部の字を見る手間は省けません。

### 目で見て分かったのは、字より絵のずれ

もう1つ、目で見て見つけたのは、ロボットの顔です。同じ前置きで作ったのに、黒い画面に目と口がある顔が4枚、白い顔に目と口がそのまま付いた顔が3枚に分かれました。前置きには「シンプルな笑顔の、かわいい丸いロボット」という意味のことしか書いていませんでした。

公式の手引きにも、繰り返し出てくるキャラクターやブランドの要素の一貫性を保つのは苦手なことがある、と書いてあります。

そこで、前置きの顔の所を、顔の描き方を具体的に書いた1文に替え、白い顔だった3枚だけを作り直しました。3枚とも、黒い画面の顔になっています。

ただ、目の色まではそろっていません（作り直した3枚は水色、ほかは白）。書いていなかった所が、図ごとに変わった、ということです。

### 作り直すのは、誤りのある図だけ

作り直しは、誤りのある図だけにします。今回の記事では、1枚につき3回まで、全部で25回まで、と上限も決めて始めました。

3回で直らなければ、字を描かせない絵にして、字は後から重ねる決まりです。今回は1回の作り直しで、3枚とも直りました。

作り直したときは、理由をログに残します。今回のログには「ロボットの顔が白い顔になり、ほかの4枚（黒い画面の顔）とそろわない。03は「短く、少なく」にしみと余計な点もあった」と残っています。

前置きに足した1文は、これです。今回の記録から言えるのは、キャラクターを出すなら、最初から顔まで前置きに書いておく、ということです。

### コピペ用：作り直しで前置きに足した1文

```text
The robot always has the same face: a white rounded head with a dark navy face screen showing two curved cyan smiling eyes and a small cyan smile, and round light-blue ear pieces.
```

### 数字・写真・ロゴ・ページ番号は、後から重ねる

![描かせずに後から重ねる物。数字と比率のグラフや表はプログラムで描く、写真は場所を空けて本物を貼る、ロゴは本物の画像を置く、ページ番号と出典は下の端を空けておく](/blog/gpt-image-2-6-zukai-shiryo/diagram-07-overlay.webp)

正確さが要る物は、画像のAIに描かせません。前のモデルの時期の記録ですが、10月にブログの図で「10万トークンの境目を物差しの10%の位置に」と頼んだら、20〜25%の位置に描かれました（2回とも）。

2.6でも、11月20日のサムネイルで「左46%は何も置かない」と頼んだのに、ロボットは左から25%の所から描かれています（品質high）。なので、数字や比率が意味を持つグラフや表は、プログラムで描きます。この記事の図8も、生成のログから数字を計算して、プログラムで描きました。

写真は、場所を空けて本物を貼ります。前のモデルの時期の記録ですが、10月の登壇資料29枚では、写真を置く場所を「何も描かず空ける」と頼み、あとから白い縁と影を付けて貼りました。ページ番号と出典も、下の端を空けさせて、あとから重ねています。29枚のうち25枚が1回目で使えました。

ロゴは、本物の画像を重ねます。この記事の図も、右下の弊社のロゴと左下の注記は、生成のあとにプログラムで重ねています。

## やってみた結果：11回・約39.3円で、表紙と図7枚

![やってみた結果。生成11回、実費約39.3円、図1枚約3.7円、1回目の字の誤りは74項目のうち1項目。「短く、少なく」のしみと、ロボットの顔が2通りに分かれた例の切り抜き](/blog/gpt-image-2-6-zukai-shiryo/diagram-08-result.webp)

この記事の表紙と図7枚を、ここまでの手順どおりに作った結果です。

- 生成は11回（1回目が8回、作り直しが3回）。エラーで止まったのは0回
- 実費は約39.3円。採用した8枚で割ると、1枚約4.9円
- 図1枚（1536×1024・low）は約3.6〜3.8円で、約15〜19秒。表紙（2000×800）は約2.2円
- 台帳の字74項目のうち、1回目で誤りが出たのは1項目（図3の「短く、少なく」）
- 目で見て見つけた絵のずれは1つ（ロボットの顔が2通り）。前置きに1文足し、3枚を作り直した
- 頼んでいない物（ロゴ、番号の札、人、建物、お城）は出なかった
- ただし図1の⑥に、台帳に無いオレンジの「！」の印が1つ入った（意味はずれないので、そのまま使った）
- 今回は、案を選ぶのも原寸で全部の字を読むのも Claude Code がやった

1回目でそのまま使えたのは、8枚のうち5枚です。作り直した3枚の理由は、顔のずれが3枚で、そのうち1枚は字の誤りもありました。

字の誤りより、絵のずれのほうが多かった、というのが今回の結果です。前のモデルの時期の10月の記録でも、作り直しの原因は字ではなく絵の意味（頼んでいない人影やPCの印など）でした。

### サムネイルも、絵だけをAIに描かせる

YouTubeのサムネイルも、同じ考え方で作っています。11月20日の動画のサムネイル（この記事の上に埋め込んだ動画です）は、絵だけをGPT Image 2.6で2枚作り（品質high・約16円）、字はすべてHTMLで組みました。Claude Codeのロゴは、公式の物をそのまま重ねています。

サムネイルの作り方の細かい所は、この記事では省きます。連載2本目の[YouTubeサムネイルを作る全手順](/blog/gpt-image-2-6-youtube-thumbnail/)にまとめています。

## 付録：この記事の図に送った頼み方の全文

図3の2回目に送った頼み方を、一字も変えずに載せます。ほかの図も、場面の文（Scene）と字の指定が違うだけで、前置きと「STRICT」は同じ文です（1回目の8枚だけは、ロボットの顔の所が「シンプルな笑顔」の短い言い方でした）。

### 図3に送った頼み方の全文（2回目）

```text
Design a bright, friendly business-illustration infographic for a Japanese AI company's article. The article explains, step by step, how to make business diagrams and document images with an AI image generator (for company presidents who are AI beginners).
Art direction: clean BRIGHT and airy background in very light blue-gray (#f4f7fb) with a subtle dot grid, soft white rounded card panels with gentle drop shadows. Warm flat-design illustration style, calm and easy on the eyes. All text in DEEP NAVY (#0a1630) for maximum readability. Accent colors: electric blue (#2f6bff) and cyan (#37c8f0) for highlights and icon chips; warm orange (#ff9b40) ONLY for warning items. Readability first: large, crisp, high-contrast Japanese text on the light background, generous margins, playful but professional Japanese web-design aesthetic. Absolutely NOT dark mode, no neon, no glow, no cyber or sci-fi look. The background must stay light, bright and friendly. When the scene below includes the friendly white robot, it is a cute rounded flat-design character, and it is the only character in the image. The robot always has the same face: a white rounded head with a dark navy face screen showing two curved cyan smiling eyes and a small cyan smile, and round light-blue ear pieces.
Scene: four cards as a tidy vertical list on the left and center; on the right a large plain clipboard illustration holding a blank sheet that shows only plain gray bars and no letters; the friendly white robot holds a plain pen beside the clipboard.
Typography: the image contains exactly 10 text items and nothing else. Render EXACTLY these characters with no typos, no missing or extra characters. NEVER draw quotation marks or the corner brackets 「」. They only mark text boundaries in this prompt.
- Main title, very large, extra-bold DEEP NAVY Japanese gothic (sans-serif) font, top-left area with a comfortable margin from the top edge (at least 6 percent of the image height). The text must read exactly:「台帳に書くこと」
- Below it, smaller sub text in electric blue. The text must read exactly:「絵を頼む前に、入れる字を決める」
- 4 white rounded cards arranged as described in the scene, each with a small colorful icon chip, a bold deep-navy heading line and below it a smaller dark-gray body line. Card texts, card by card in this order:
  Card 1 heading. The text must read exactly:「① 題」
  Card 1 body. The text must read exactly:「図でいちばん大きな字」
  Card 2 heading. The text must read exactly:「② 小見出し」
  Card 2 body. The text must read exactly:「札ごとの短い見出し」
  Card 3 heading. The text must read exactly:「③ 本文」
  Card 3 body. The text must read exactly:「短く、少なく」
  Card 4 heading. The text must read exactly:「④ 描く物」
  Card 4 body. The text must read exactly:「絵の中身と並べ方」
No other stray text, smudged letters or pseudo-text anywhere else. Any sheet of paper, screen or card drawn inside an illustration shows only plain gray bars, never letters, numbers or pseudo-text. Keep the bottom-right corner (the last 15 percent of the width and the last 12 percent of the height) completely EMPTY plain light background with no illustration and no card in it (a logo will be placed there later), and keep the bottom-left corner clear (a small note will be placed there later).
STRICT: Never draw any real company logos, app icons or brand marks (no OpenAI, ChatGPT, Microsoft, Google, Apple, X, LINE, Anthropic, Claude logos or lookalikes, no knot or flower-shaped marks, no starburst marks). Product names appear only as the plain text given above. Any laptop lid, tablet back or phone back is a completely plain flat surface with no circle, no dot and no emblem. Do not draw any people except the simple flat pictograms described above. Do not add number badges, page numbers or extra numerals; the circled numbers at the start of the card headings are the only numbering. Do not add buildings, castles, signboards or landscape scenery unless they are described above. Use only generic abstract icons.
```

### ほかの図の場面の文（Scene）

表紙・図1・図4・図5・図7は、前置きに顔の1文を足す前の版です。

表紙（5:2）

```text
Scene: On the RIGHT half: the friendly white robot assistant sits at a tidy desk and draws on a large blank white canvas board with a plain pen; beside it stand a plain clipboard with three plain check marks and a plain magnifying glass; a few small plain picture-frame cards float around; leave the LEFT half open for the title text. This is a wide 5:2 banner. The main title and the sub text sit on the LEFT half, vertically centered, with a margin of at least 8 percent from every edge. The illustration sits on the RIGHT half.
```

図1（6つの手順）

```text
Scene: six cards in a tidy 3 by 2 grid, with thin plain arrows leading from card to card in reading order; icons in the chips: a plain clipboard, a plain paint palette, a plain speech bubble, a plain stack of sketch cards, a plain magnifying glass, a plain stack of layers; the friendly white robot stands beside the grid.
```

図2（役割分担・2回目）

```text
Scene: three large cards side by side, connected by thin plain arrows from left to right; icons in the chips: a plain laptop whose lid is a completely plain flat surface, showing a plain terminal window with gray bars; a plain paintbrush over a plain blank canvas; a simple flat pictogram of a person made of a plain round head and plain shoulders in solid navy with no face details, next to a plain check mark; the friendly white robot stands beside the cards.
```

図4（頼み方の3つの決まり）

```text
Scene: three large cards side by side; icons in the chips: a plain stack of identical blank cards, a plain text cursor beside plain gray bars, a plain circle with a diagonal slash containing no letters; the friendly white robot stands beside the cards.
```

図5（頼まないと入ってくる物）

```text
Scene: six cards in a tidy 3 by 2 grid; each icon chip holds one small plain flat pictogram crossed by a thin warm-orange diagonal line: a plain blank round badge, a plain blank disc, a plain closed laptop, a plain person pictogram made of a round head and shoulders, a plain small building with a blank signboard, a plain castle silhouette; no robot in this image.
```

図6（検品の3段・2回目）

```text
Scene: three large cards in a row connected by thin plain arrows; icons in the chips: a plain magnifying glass over plain gray bars, a plain eye, a plain circular arrow; the friendly white robot holds a plain magnifying glass beside the cards.
```

図7（後から重ねる物）

```text
Scene: four cards in a tidy 2 by 2 grid; icons in the chips: a plain bar chart with no numbers, a plain empty photo frame, a plain blank badge, a plain page with a folded corner; the friendly white robot places a plain blank card onto the grid.
```

## よくある質問

### 最初から品質を上げれば、検品はいりませんか？

いります。11月5日の試験では、2.6でも、Sunburst の medium・max と Flare で、約830文字の料金表に1か所ずつ誤りが出ました。今回のlowでも、74項目のうち1か所に誤りが出ています。品質の設定にかかわらず、OCRと原寸の目視で全部の字を読みます。

### 写真も画像生成で作っていいですか？

試験や見本では作らせたことがあります。別の動画で、AIにホームページの見本を作らせたときは、頼み方の条件の1つを「写真も画像生成で作ること」にしたところ、家の外観やお風呂の写真を3枚、画像生成で作ってページに入れてきました。

一方で、10月の登壇資料29枚（前のモデルの時期）では、実物として見せる写真や画面は生成させず、場所を空けさせて本物を貼りました。この記事の手順でも、写真はこの形にしています。

### 1枚いくらかかりますか？

今回の実費は、1536×1024のlowで1枚約3.6〜3.8円でした。弊社の決まりの目安では、2048×1152のlowが約3〜4円、highが約6〜7円、4Kのhighが約15〜19円です（1ドル150円・頼み方の文の分を含む）。料金は変わることがあるので、使う日にOpenAIの公式の料金表で確かめてください。

## まとめ：明日からの3ステップ

1. 台帳を作る：画像に入れる字を、題・小見出し・本文・描く物に分けて、絵を頼む前に書き出す。字は短く、少なく
2. 頼み方を固定する：様式の前置きを全部の図の先頭に同じ文で置き、字は「The text must read exactly:「…」」で1つずつ渡す。描かせない物は名指しで止め、キャラクターを出すなら顔まで書く
3. lowで案を出して全部読む：人が選び、OCRと原寸の目視で全部の字を読む。誤りのある図だけ作り直し、数字・写真・ロゴ・ページ番号は後から重ねる

AIに任せるのは描くところまでで、選ぶことと読むことは人に残す。この記事の11回は、その分け方で約39.3円でした。

今日の一手は、これだけです。次に作る図解1枚分の台帳を、絵を頼む前に書いてみてください。

## 公式の情報

- [OpenAI APIの料金表](https://developers.openai.com/api/docs/pricing)：gpt-image-2.6-sunburst と flare の100万トークンあたりの単価（画像の出力・画像の入力・テキストの入力）
- [OpenAIの画像生成の手引き](https://developers.openai.com/api/docs/guides/image-generation)：Sunburst と Flare の違い、品質の選び方と既定の auto、大きさの決まり、苦手なこと（字の位置と鮮明さ、キャラクターの一貫性、配置）

内容は2026年12月12日時点の情報です。料金、品質の設定、提供範囲は変わるので、使う前に公式のページで確かめてください。円の金額は、どれも1ドル150円で計算しています。

## AIのご相談

弊社が生成AIの研修や導入支援でお手伝いしてきた企業様は、累計100社以上です（2026年11月時点）。熊本で行っているAI研修は[熊本の生成AI研修](/kumamoto-ai-training/)、導入のお手伝いは[熊本のAI導入支援](/kumamoto-ai-agent/)のページにまとめています。

研修や提案で使う図解・資料の画像を、どこまでAIに任せるか。そうしたご相談も、[お問い合わせ](https://wiztrydx.com/contact/)からお願いいたします。
