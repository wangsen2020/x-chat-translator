# Google Translate language coverage

The language picker includes all **249 options** published by [Google Translate on the web](https://translate.google.com/?hl=en), checked on **2026-12-28**. Bengali (`bn`) is available for reading posts and incoming DMs, reply targets, and outgoing DMs. The names are localized in English, simplified Chinese, Latin American Spanish, Japanese, and Korean.

The web picker is the source of truth for this integration with `translate.googleapis.com/translate_a/single?client=gtx`. Google Cloud's [language documentation](https://docs.cloud.google.com/translate/docs/languages) describes a different API and currently lists fewer NMT languages. The checked-in [snapshot](../tests/fixtures/google-translate-languages.json) records the web picker's exact codes, including regional and script options such as `pt-PT`, `mni-Mtei`, and `crh-Latn`. Equivalent service codes are presented once rather than as duplicate languages.

The original common options remain first; the remaining options are sorted by their localized names. All selectors share `XCTI18n.languages`. The native select retains keyboard navigation and type-to-select behavior. Existing saved target codes are unchanged.

Browser defaults now resolve supported languages instead of falling back to English for every language outside the old short list. This includes `bn-BD` and `bn-IN` → `bn`, traditional Chinese locales → `zh-TW`, and exact region/script targets. Hebrew (`he` → `iw`), Javanese (`jv` → `jw`), Filipino (`fil` → `tl`), and Norwegian Bokmål (`nb` → `no`) use Google Translate's picker codes. The same resolution is used by reply language detection.

Google, Gemini, Ollama, and AgentRelay request validation accepts two- or three-letter codes with a region or script suffix. This prevents the shared picker from failing client-side when another engine is selected. Language quality and availability for non-Google engines still depend on the selected model.

## Focused validation

```powershell
node tests/google-languages.test.cjs
node tests/i18n.test.cjs
node tests/background.test.cjs
```

The new unit test checks all 249 targets and all five catalogs, browser defaults, code aliases, English fallback labels, exact outgoing Google URL parameters, and rejection of malformed targets. Requests in that test are mocked.

The UI test uses Playwright and a fresh temporary profile for each UI locale. It does not connect to a user's browser or publish replies/DMs. A local Chromium path can be supplied through `XCT_CHROMIUM_PATH`; screenshots and the receipt go to `XCT_LANGUAGE_OUTPUT`.

```powershell
$env:XCT_CHROMIUM_PATH = 'C:/path/to/chrome.exe'
$env:XCT_LANGUAGE_OUTPUT = 'C:/jtmp/xtrans-language-acceptance'
node tests/google-languages-ui.test.cjs
```

The UI test covers real extension pages in five locales, selection persistence after reload, keyboard navigation, the 320 px popup and 200% equivalent zoom, 1280 px/640 px preferences, a real Bengali request through the extension worker, and isolated reply/DM fixtures. Live Google requests can fail independently of the catalog or UI; this test requires network access. The language-specific reply and DM fixtures do not send messages.

Local acceptance passed the three focused unit scripts above and the UI script on Chromium 1228. Google also returned real translations for `bn`, `hi`, `ur`, `yue`, `ceb`, `mni-Mtei`, `pt-PT`, and `zh-TW`. All 249 target parameters were covered with mocked requests; live requests were sampled, not sent for every language. The initial screenshots and receipt are at `C:/jtmp/xtrans-language-acceptance/`. During release integration, the older `tests/language-quote.test.cjs` received its missing shared DOM adapter fixture and passed. No full regression suite was run.

## Release integration

The feature started on `codex/google-languages` from the confirmed production `master` commit `2e74ae9`. The user subsequently authorized testing on port 9222 and publishing. Version `1.12.0` integrates the existing options permission fix, paragraph translation, and reply preview improvements, with both features closed through Git Flow. See [release acceptance](acceptance-1.12.0.md).

In the user's actual Chrome 159 on port 9222, the loaded extension reported version `1.12.0` and 249 options. Bengali reading and reply selections survived reopening, real X timeline posts rendered Bengali translations, and a real X reply composer showed a Bengali preview while retaining its English draft. No post or message was sent. Actual extension requests for Bengali, Cantonese, and Meiteilon succeeded. The original language/engine settings were restored and checked without clearing storage. Local evidence is under `C:/jtmp/xtrans-release-1.12.0/`.
