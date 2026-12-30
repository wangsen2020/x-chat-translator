# XTrans

[English](README.md) | [简体中文](README.zh-CN.md) | **日本語** | [Español](README.es.md)

**バージョン:** `1.14.2` · **Chrome ウェブストア:** [Twitter Translator for X – Tweets & DMs](https://chromewebstore.google.com/detail/dlijcpgpcmbnenmhpgijjhlhedhkmbmk) · **公式サイト:** [goodexts.com/x-chat-translator](https://goodexts.com/x-chat-translator)

**X (Twitter)** 向けの Chrome MV3 翻訳拡張機能です。原文を保持したまま、**タイムライン投稿のバイリンガル翻訳**、**返信下書きの送信前プレビュー**、**X Chat の受信・送信 DM 翻訳**に対応し、5 つのシーンごとに翻訳エンジンを個別に設定できます。

---

## スクリーンショット

### 2 カラム設定画面（翻訳エンジン＆シーン割り当て）
**Google Translate**、**Gemini API (BYOK)**、**AgentRelay** を個別に設定・テストでき、投稿・記事・返信・DM 受信・DM 送信の 5 シーンに異なるエンジンを自由に割り当てられます。

| 翻訳エンジン設定 | シーン別エンジン割り当て |
| :---: | :---: |
| ![翻訳エンジン設定](docs/screenshots/options-engines.png) | ![シーン割り当て](docs/screenshots/options-scenes.png) |

### コンパクトなポップアップ＆実機プレビュー
基本設定・詳細設定タブと `?` ツールチップを備えたポップアップ、投稿バイリンガル表示、返信プレビュー（エンジン即時切替対応）、X Chat プレビューを提供します。

| ポップアップ | 投稿翻訳 | 返信プレビュー | X Chat プレビュー |
| :---: | :---: | :---: | :---: |
| ![ポップアップ](docs/screenshots/popup.png) | ![投稿翻訳](store/screenshot-posts-ja.jpg) | ![返信プレビュー](store/1.5.1/reply-ja.jpg) | ![X Chat](store/screenshot-chat-ja.jpg) |

---

## 主な機能

- **画像のホバー翻訳**：XDown と写真の操作行を共有し、PP-OCRv4 でローカル OCR を実行。抽出した文字を選択したエンジンで翻訳し、比較・拡大・コピー・保存できます。Tesseract の予備 OCR は現在英語向けで、初回に言語モデルをダウンロードします。
- **Google Translate の 249 言語オプション**：ベンガル語を含み、すべての選択欄で言語の自称を先に表示します。信頼できる自称がない場合は英語名を使用します。UI は英語・簡体字中国語・中南米スペイン語・日本語・韓国語に対応し、その他のブラウザ言語では英語にフォールバックします。翻訳先は UI 言語とは独立して選べます。
- **5 シーン独立エンジン設定**：投稿・記事・返信・DM 受信・DM 送信ごとに最適な翻訳エンジンを選択可能。返信プレビュー上部から即座にエンジンを切り替えて再翻訳もできます。
- **4 種類の翻訳エンジン**：
  - **Google Translate**：設定不要・無料でデフォルト有効。
  - **Ollama**：別途インストールしたローカルモデルを思考モード無効で利用。
  - **Gemini API (BYOK)**：API キーをブラウザにローカル保存し、接続テスト・モデル選択・IndexedDB 永続キャッシュに対応。
  - **AgentRelay**：Chrome Native Messaging（`com.goodexts.agentrelay`）経由でローカル AI サービスをワンクリック検出し、トークン連携を実行。
- **高速入力・IME 最適化とオフライン言語判定**：
  - `900 ms` デバウンス、単一実行ロック（応答待ち中は最新の下書きのみを送信）、メモリ＋IndexedDB キャッシュでトークン消費を抑制。
  - Chrome 内蔵オフライン `LanguageDetector` を優先利用し（`chrome.i18n.detectLanguage` フォールバック）、あらゆる言語コードの「投稿に合わせる」翻訳に対応。

## プライバシーとパッケージング

- 詳細は [PRIVACY.md](PRIVACY.md) および [CHANGELOG.md](CHANGELOG.md) をご覧ください。
