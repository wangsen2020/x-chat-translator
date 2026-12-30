# XTrans

**English** | [简体中文](README.zh-CN.md) | [日本語](README.ja.md) | [Español](README.es.md)

**Version:** `1.14.2` · **Chrome Web Store:** [Twitter Translator for X – Tweets & DMs](https://chromewebstore.google.com/detail/dlijcpgpcmbnenmhpgijjhlhedhkmbmk) · **Website:** [goodexts.com/x-chat-translator](https://goodexts.com/x-chat-translator)

A Chrome MV3 extension for **X (Twitter)** that keeps your original text intact while translating **timeline posts**, **reply drafts**, **incoming DMs**, and **outgoing DMs** — with independent engine routing across all five scenes.

---

## Screenshots

### Two-Column Engine Configuration & Scene Assignment
Configure **Google Translate**, **Gemini API (BYOK)**, and **AgentRelay** independently, test with live sample previews, and assign a separate engine to each of the five scenes (Posts, Articles, Replies, Chat Incoming, Chat Outgoing).

| Translation Engines | Scene Assignments |
| :---: | :---: |
| ![Translation Engines](docs/screenshots/options-engines.png) | ![Scene Assignments](docs/screenshots/options-scenes.png) |

### Compact Popup & Live X.com Previews
Quick toggles and language selectors with `?` hover tooltips in the toolbar popup, plus bilingual post cards, real-time reply translation preview, and X Chat DM preview.

| Toolbar Popup | Bilingual Posts | Reply Preview | X Chat DM Preview |
| :---: | :---: | :---: | :---: |
| ![Popup](docs/screenshots/popup.png) | ![Posts](store/screenshot-posts-en.jpg) | ![Reply](store/1.5.1/reply-en.jpg) | ![X Chat](store/screenshot-chat-en.jpg) |

---

## Core Features

- **Image translation on hover**: A compact icon shares the photo action row with XDown. PP-OCRv4 runs locally; extracted text uses the selected translation engine. Compare, zoom, copy or save the result. The English Tesseract fallback downloads its language model on first use. [Acceptance and limits](docs/acceptance-1.14.2-photo-hover.md).
- **249 Google Translate language options**: Includes Bengali, Hindi, Urdu, traditional Chinese, Cantonese, and the complete Google Translate web language picker verified on 2026-12-28. One shared list covers the toolbar popup, reading preferences, reply drafts, and both DM directions. Choices show the native name first, followed by the UI translation (for example, বাংলা · Bengali). [Language coverage and validation](docs/google-translate-languages.md).

  The interface is localized in English, simplified Chinese, Latin American Spanish, Japanese, and Korean, with English fallback for other browser languages. Translation targets remain independent of the interface language.

- **Long posts, paragraph by paragraph**: Preserve inline links and emoji while lazily translating visible paragraphs; switch each paragraph between bilingual and translated views.
- **Reply preview actions**: Copy or fill the translation into the composer, show a length warning when the account is confirmed non-Premium, and handle long-reply NoteTweet requests.

- **Lazy article blocks**: Article details use the same translation and bounded cache pipeline as posts, under a separate **Article** category. Only visible text blocks are collected; scrolling back or reopening can reuse cached blocks. Posts and articles have independent engine assignments; existing users initially inherit their post engine. Media, feed cards, and editors are excluded.

- **Skip your language (default on)**: Reading posts and replies already in your reading language makes no translation request. Outgoing reply and quote-post drafts skip translation only when their language matches the selected target. Turn this off in Preferences when needed.
- **Quote-post comments**: Translation previews and optional send interception also work in the quote-post dialog, keeping your original draft and quote attachment intact.

- **5-Scene Independent Engine Routing**: Choose different engines for **Posts**, **Articles**, **Replies**, **Chat Incoming**, and **Chat Outgoing** (plus a quick engine switcher directly inside the X.com reply preview).
- **4 Translation Engines**:
  - **Google Translate**: Free cloud translation, zero setup, enabled by default.
  - **Ollama**: Use a separately installed localhost model with thinking disabled.
  - **Gemini API (BYOK)**: Bring your own Google AI Studio key, test connectivity in one click, choose models (default `gemini-flash-lite-latest`), and reuse persistent IndexedDB batch caching.
  - **AgentRelay**: Connect local AI clients (`Codex`, `Antigravity`, `Grok`, etc.) via Chrome Native Messaging (`com.goodexts.agentrelay`) with one-click detection and token exchange.
- **Smart Reply Translation & Draft Protection**:
  - Keeps your original text in the X.com reply editor and previews the translation below.
  - **Follow post** mode prioritizes Chrome's built-in offline `LanguageDetector` API (with `chrome.i18n.detectLanguage` fallback) and resolves Google Translate language codes, including Vietnamese, Bengali and Cantonese.
  - **900 ms debounce**, single-flight AI serialization (`aiBusy`), latest-draft coalescing, and memory + IndexedDB caching minimize token consumption during fast typing and Chinese/Japanese IME input.
- **Appearance & Localization**: Light, Dark, and Default themes; 5 UI languages (`en`, `zh_CN`, `es_419`, `ja`, `ko`).

## Privacy & Local Packaging

- See [PRIVACY.md](PRIVACY.md) and [CHANGELOG.md](CHANGELOG.md).
- Run tests & build ZIP:
  ```powershell
  node tests/replies.test.cjs
  powershell -ExecutionPolicy Bypass -File tools/package.ps1
  ```

## Local Ollama translation

Choose **Ollama** in translation settings, enter `http://127.0.0.1:11434` and an installed model name (this machine uses `qwen3:8b-local`). Test, save, then assign Ollama to the desired scenes. Requests use the native `/api/chat` endpoint with `think: false`, `stream: false`, and no API key. Only localhost HTTP addresses are accepted. Translation caches distinguish the model and article blocks; no source text goes to a cloud translator when Ollama is selected. A cold model may need up to 120 seconds. No-thinking support depends on the selected model; reasoning output is rejected visibly. Before connecting from Chrome, set `OLLAMA_ORIGINS="chrome-extension://*"` and restart Ollama to avoid HTTP 403 CORS rejections.
