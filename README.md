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
