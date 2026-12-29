# WizTry株式会社 公式サイト

Astro 7製の静的コーポレートサイト。ホスティングはGitHub Pages（mainへのpushで `.github/workflows/deploy.yml` が自動デプロイ）、ドメインは wiztrydx.com。

## 更新の運用

**このサイトの更新はAI社員（Claude）経由で行う。** 「ブログ記事を書いて」「実績ロゴを追加して」等を依頼すれば、編集→ビルド→デプロイまで実行される。

- 数字・社名・掲載ロゴなどの共通データ: `src/data/site.ts`
- ブログ記事: `src/content/blog/*.md`（frontmatter: title / description / pubDate / updatedDate（実質的な改訂時のみ） / tag / thumb）
- ページ本体: `src/pages/`
- デザインシステム: `src/styles/global.css`（ネイビー×クリーン。色はCSS変数）
- 全ページ共通の枠: `src/layouts/Base.astro`
- ページ仕様・コピーの正本: `SPEC.md`

## コマンド

```sh
npm run dev      # 開発サーバー (localhost:4321)
npm run build    # 本番ビルド → dist/
npm run check    # 型とビルド済みページ、構造化データ、サイト内導線を確認
npm run preview  # ビルド結果の確認
```

## デザインと動きの作り（2026年12月の作り直し）

全体の考え方は「熊本の灯り」。実在の地形と夜の灯りのデータで描いた3Dを背景に、仕事の写真と本物の画面で会社の中身を見せ、どの段からも相談へ進めるようにしている。直すときに気をつける点を下にまとめる。

**3Dの夜景**（`src/scripts/akari/`、`src/components/home/AkariStage.astro`、`SkyField.astro`、`SkySpot.astro`）

- 描く板（canvas）はサイト全体で1枚だけ。ページを移っても作り直さず、`.akari-canvas` を次の置き場へ移して使い回す。2枚目を作らない（例外は、下の「夜景の続きのロゴの場面」だけ）。
- 必ず静止画（`public/akari/*.webp`）の上に重ねる。動きを減らす設定、通信量の節約、3Dが使えない環境では静止画のままになる。カメラの位置（`scenes.js`）を変えたら、`?still` を付けて開き、静止画も撮り直す。
- 地形と灯りのデータは `tools/akari/build_data.py` で作る。出典は画面に表示しているので消さない（NASA Black Marble、AWS Terrain Tiles、国土数値情報、国土地理院、Project PLATEAU）。

**開いた瞬間の光**（`src/components/home/Hikari.astro`）

- 開くと同時に、熊本駅の位置から光が3回ふくらみ、地面を波紋が走って、約4秒で消える。写真・3D・スクリプトを待たないように、CSSだけで描いている。`transform` と `opacity` だけを動かし、読み込みを待つ作りに戻さない。
- 裏のタブで読み込まれたときは、表に出た瞬間に始める（`.is-wait`）。動きを減らす設定では、ふくらませず静かに灯すだけにする。
- 光の中心 `--hx`・`--hy` は、夜景のカメラ（`akari/scenes.js` の `a`）から割り出した値。カメラを変えたら合わせる。文字のある側は `--veil`、下端は `--foot` で弱めている。
- 3Dの灯りの弧は、夜景を初めて描いたときから数えて出す（`akari/runner.js`）。
- ロゴの場面は、3G並みの回線でも動かす（`live.ts` の `canPlay(true)`）。

**夜景の続きのロゴの場面**（`src/components/home/Finale.astro`、`src/scripts/finale.ts`）

- 冒頭の「あなたの仕事にAIという武器を」のあと、朝の光が画面に満ち、その中から講演の会場が現れ、光の粒が集まってロゴになる場面。`AkariStage.astro` の、画面に留まる枠（`.pin`）の中に重ねている。
- 進み具合は `akari/rise.ts` の `rise` だけで受け渡す（`client.js` が書き、`finale.ts` が読む）。スクロールの位置を測る処理を増やさない。長さは `.akari` の `--len`（夜景）と `--rise`（光とロゴ）で決める。
- 夜景とは別の描く板を使う。近づいたときに作り、ページを離れるときに必ず片付ける。ロゴの場面が画面を覆っているあいだ、夜景は描かない。動きはロゴが出てから約5秒で終わり、そのあとは描かない。長く動かすように変えるときは、止めるボタンを付ける。
- 動きを減らす設定とJSなしでは、朝の場面の下に、完成した姿の1画面として続く。
- ロゴの高さは `--mark`、講師の頭の高さは `--head`。ロゴは、上の帯と下の文のちょうど中間に置く。光と粒の行き先は、この位置から自動で決まる。
- 写真は `public/finale/`。`hall.webp`・`hall-m.webp`（細長い画面用）は動かないときの完成形、`*.map.webp` は明るさだけの板（左半分＝暗い会場、右半分＝光を受ける所）で、色は `finale.ts` で付ける。講師は色と明るさの調整だけで、姿は変えていない。写真を替えたら、4枚をそろえて作り直し、`finale.ts` の `HEADS`（人の頭の位置）も直す。
- ロゴは `Finale.astro` の線（`mark`）で描く。写真を切り替える境目（縦横比 3/5）は、`Finale.astro` の2か所と `finale.ts` の `NARROW` をそろえる。

**「AI導入支援・業務自動化」のカード**（`src/components/home/AiAtWork.astro`）

- 絵（`public/gen/ai-at-work*.webp`）の3つの画面に、請求書・議事録・スライドを SVG の本物の文字で重ねている。絵を替えたら、画面の位置（`viewBox` 1024×592 の座標）も合わせる。動きは約5秒で1回だけ。金額は合計が合うようにする。

**動きの決まり**

- スクロールはブラウザのまま。速さを変える処理や、送りを横取りする処理は入れない。
- 出てくる動きは `data-in`（`src/scripts/inview.ts`）、写真の幕開きは `data-veil`（`global.css`）、数字は `data-count`（`countup.ts`）、傾きは `lean.ts` を使う。HTMLに書く数字は、いつも最終の値にする。
- `@keyframes` の名前はページ全体で共通になる（Astroは名前を分けてくれない）。部品の名前を頭に付けて、ほかと重ならないようにする。
- 送りに合わせて動く演出（`animation-timeline`）は `prefers-reduced-motion: no-preference` の中に書き、`(scripting: none)` と `print` では最初から見える形にする。
- `astro.config.mjs` の `cssTarget` を外すと、送りに合わせた動きがどのブラウザでも止まる。外さない。
- 画面いっぱいの映像や3Dには、止めるボタン（`Hold.astro`）を必ず付ける。

**仕事の変わり方（いままで／AIなら）**

- 元のデータは `src/data/works.ts`。写真は1つの仕事につき2枚で、同じ机・同じ角度にそろえる。ページ側の部品は `WorkDemo.astro`・`WorkPair.astro`・`WorkSteps.astro`。
- 写真は生成した「イメージ」なので、画面でもそう分かるようにする。効果の時間は、根拠が無ければ書かない。

**日本語の改行**

- ビルドのときに `src/middleware.ts` と `tools/phrases/` が、見出しと110文字までの文（記事や規程の本文は64文字まで）に、文節の切れ目を入れる。開発サーバーでは見えないので、`npm run build` のあと `npm run preview` で確かめる。
- 長めの文にも文節の改行を使うときは `data-ph`、逆に普通の改行へ戻すときは `data-wb` を付ける。対象から外す文は `<div>` に入れる。
- 文節の辞書は Google BudouX（Apache License 2.0、`tools/phrases/LICENSE`）。

**画像と動画**

- 小さく見せる画像には `data-small="420"` のように幅を付ける。ビルドのときに小さい版（`/small/`）ができて `srcset` に入る。
- 動画は音なし・短く・見えている間だけ再生する。軽い静止画を必ず添える。
- 写真の来場者の顔はぼかしてから入れる。同じ写真の使い回しは2回まで。

**相談への道**

- トップの「3つ選ぶと相談文ができます」と、AI導入支援ページの計算欄で選んだ内容は、`src/scripts/draft.ts` がその画面の中だけに覚えておき、お問い合わせの欄へ入れる。送信ボタンを押すまで、どこにも送らない。

**直したあとの確認**

1. `npm run build` と `npm run check`
2. パソコンの幅とスマホの幅で、上から下まで見る
3. 動きを減らす設定、スクリプトを切った状態、印刷の見え方
4. トップ → 下層 → 戻る、とページを移って、夜景と動きが続くか

## 画像生成のルール（2026-07-10 代表指示）

生成モデルの優先順位は **①GPT-Image-2 → ②Nano Banana 2（gemini-3.1-flash-image）→ ③Nano Banana Pro（gemini-3-pro-image）**。上位が失敗したときのみ下位へフォールバックする。実装は `tools/imagegen.py`（全生成スクリプトはこれを経由すること）。

- APIキー: `~/.config/wiztry/image-gen.env`（OPENAI_API_KEY / GEMINI_API_KEY）
- サムネ生成: `tools/gen_thumbs.py` ＋ `tools/thumbs_config.json`（mainの `|` は改行位置指定）
- 文字入り生成は**必ず目視で誤字チェック**し、NGならそのslugだけ再生成する

## 素材

- `public/logos/` — WizTryロゴ（黒/白抜き）、ファビコン用マーク
- `public/clients/` — クライアント企業ロゴ（掲載許可はDrive「WizTry ホームページ/ロゴデータ/ロゴ一覧シート」で管理）
- `public/photos/` — 研修・セミナー・オフィス写真（Drive「写真素材」「SNS用写真・動画素材」から選別・WebP化済み）
- 元データ: `assets-raw/`（git管理外）

## お問い合わせフォーム

FormSubmit.co を使用し info@wiztrydx.com へ送信される。**初回送信時にFormSubmitからアクティベーションメールが届くので、リンクを1回クリックして有効化が必要**（2026-07-10に有効化済み）。

**送信経路は2段構え（2026-08-04改修）**:

1. **通常時（JS有効）**: `https://formsubmit.co/ajax/info@wiztrydx.com` へfetchでAJAX送信。英語のreCAPTCHA中間画面を経由せず、日本語のまま `/contact/thanks/` に遷移する。FormSubmitに受理されなかった場合は日本語のエラーメッセージと電話・メールの代替導線を表示
2. **フォールバック（JS無効時、およびfetchがネットワーク層で失敗した時）**: 従来どおり `https://formsubmit.co/info@wiztrydx.com` へ通常POSTし、FormSubmitの認証画面（英語）→ `_next` のサンクスページへ

通常POSTの認証は有効なままにする。既存の `_honey` に自動入力された場合は、送信前に本人がその欄だけをクリアできる。検証時は通信をローカルで模擬し、`success: false`・エラー応答・二重送信・認証画面への切り替えも確認する。

- 相談内容、氏名、メール、同意が必須。会社名や電話は任意。`type=training` / `type=agent` などで選択肢を初期化し、例文は押した時だけ空の欄へ入れる。
- `cta_click` は導線ごとのクリック、`guide_download` は登録不要のPDFへのクリック。`generate_lead` は営業提案を除くAJAX受理時だけ計上。通常POST経由、完了画面だけの閲覧、受信箱への配信や商談化は別途確認する。解析イベントに記入内容を追加しない。
- `/downloads/wiztry-ai-guide.pdf` のQRコードとリンク先は `/contact/?topic=guide`。差し替え時には見本2点、記入欄、ページ内リンク、QRコードを合わせて確認する。

## 注意事項

- 「No.1」等の最上級表現は景表法対応のため使用しない（数字ベースの表現を使う）
- 実績数字の出典は代表確認（累計100社超え＝2026-11-02、満足度4.8＝2026-07-10）。更新時は `src/data/site.ts` の `STATS` と本文の出典時点を確認。公表済みのDX推進方針は集計対象・期間が異なるため別に管理

- 研修用教材と職種別コースの説明は共通の研修内容に沿わせる。制度の説明は `src/components/TrainingFunding.astro` と解説記事で年度・要件・手続きの順を公式情報と照合する。支給を保証する表現や申請代行の訴求は使わない。
- 画像寸法はビルド時に `tools/public-images.mjs` がローカルファイルから補完する。記事の画像は最初の1点を除き原則遅延読み込み。受講者用の `public/s/` は加工対象外。
