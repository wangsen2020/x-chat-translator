# Google Translate language coverage

The language picker includes all **249 options** published by [Google Translate on the web](https://translate.google.com/?hl=en), checked on **2026-12-28**. Bengali (`bn`) is available for reading posts and incoming DMs, reply targets, and outgoing DMs. The names are localized in English, simplified Chinese, Latin American Spanish, Japanese, and Korean.

The web picker is the source of truth for this integration with `translate.googleapis.com/translate_a/single?client=gtx`. Google Cloud's [language documentation](https://docs.cloud.google.com/translate/docs/languages) describes a different API and currently lists fewer NMT languages. The checked-in [snapshot](../tests/fixtures/google-translate-languages.json) records the web picker's exact codes, including regional and script options such as `pt-PT`, `mni-Mtei`, and `crh-Latn`. Equivalent service codes are presented once rather than as duplicate languages.

The original common options remain first; the remaining options are sorted by their localized names. All selectors share `XCTI18n.languageOptions`, derived from the localized `XCTI18n.languages` list. The native select retains keyboard navigation and type-to-select behavior. Existing saved target codes are unchanged.

## Recognizable language choices (1.12.1)

Selectors now share `XCTI18n.languageOptions`, which displays the language's own name first and the UI translation second: `বাংলা · 孟加拉语` in Chinese, or `বাংলা · Bengali` in English. Identical names appear once, such as `English` in English and `日本語` in Japanese. `XCTI18n.languages` retains concise localized labels for translation status text.

The checked-in [autonym snapshot](../tests/fixtures/language-autonyms.json) covers all 249 codes. There are 220 native/variant names drawn from [MediaWiki's autonym registry](https://raw.githubusercontent.com/wikimedia/mediawiki/master/includes/Languages/Data/Names.php), ICU's language display names, and explicit script/region labels. The remaining 29 codes use their English Google name as a documented fallback; unverified native names are not invented. Every choice includes a native or English name independently of the UI translation. The strings ship inside the extension; opening settings makes no language-name network requests.

The same labels appear in the popup, reading preferences, reply target selector, and both DM selectors. Codes, saved settings and translation request parameters retain the same values. Five-locale UI acceptance checks every option's leading name, Bengali native-script keyboard selection, persistence, wide/narrow layouts and 200% equivalent zoom. The local 1.12.1 fix is separate from the already-submitted 1.12.0 store package.

Local 1.12.1 acceptance passed the language catalog, i18n, options contract and five-locale extension UI checks. In the user's actual Chrome on port 9222, both popup selectors displayed `বাংলা · 孟加拉语`, survived reload and retained all 249 target values. Test language preferences were restored afterward. Screenshots and receipts are at `C:/jtmp/xtrans-native-language-acceptance/`, including `9222-popup-native-bengali.png`; the pending store submission was not withdrawn or replaced.

## Internationalization audit (local 1.12.1)

The browser locale, effective UI locale, and translation target are separate values. Each shipped message catalog owns a `uiLocale` marker, so English fallback content is marked English and laid out left to right even when the browser locale is Arabic or Bengali. The five UI catalogs are English, simplified Chinese, Latin American Spanish, Japanese, and Korean; 249 translation options do not imply 249 translated interfaces. Injected UI retains the host page's direction and labels translated bodies with their actual target language.

Default-language resolution preserves explicit scripts and regions, including `zh-Hans-TW` → `zh-CN`, `zh-Hant-TW` → `zh-TW`, `ms-Arab-MY` → `ms-Arab`, and `mni-Mtei-IN` → `mni-Mtei`. Native-language skipping compares supported targets rather than only their base codes. A reliable base-only detector can use a same-language script/region marker; explicit detector variants take precedence. This avoids silently skipping script conversions.

The audit also corrected tooltip clipping, localized navigation accessibility labels, updated engine privacy text, and removed English/Chinese wording from DM send-button recognition. DM settings dock on the corresponding side of an RTL conversation, and collapsed layout scans use a stable column measurement rather than repeatedly growing the width.

Focused acceptance passed the language catalog, i18n parity, language/quote, options contract, reply preview and long-post paragraph checks. `tests/i18n-ui-audit.test.cjs` connects to Chrome 9222 in an isolated context, serves actual UI assets with stubbed extension storage, and tests 11 locale/catalog-fallback configurations, 249 choices, keyboard focus tooltips, 200% equivalent zoom, 1280/640/390 px preferences, LTR/RTL DM sidebars, repeated collapsed-layout scans, localized mock sending, incoming target-language tags, and a 640 px RTL reply preview. No real reply or DM is sent, and no full regression suite was run.

```powershell
$env:NODE_PATH = 'C:/jtmp/xtrans-language-tools/node_modules'
node tests/i18n-ui-audit.test.cjs
```

The actual loaded extension on 9222 was then reloaded as 1.12.1 and checked for Bengali persistence, effective Chinese UI metadata, the updated privacy tooltip, and wide/narrow preferences. Its original language preferences were restored and verified. Screenshots and JSON receipts are at `C:/jtmp/xtrans-i18n-audit/`. At the end of the audit, store operations were paused at the user's request: the 1.12.0 submission had not been withdrawn, and 1.12.1 had not been uploaded or submitted.

## 1.12.1 release scope

The user subsequently authorized merging and pushing the fixes, withdrawing the pending 1.12.0 submission, and submitting the verified 1.12.1 package through the store API. The pre-release inventory found one worktree and one unfinished feature, `codex/native-language-names`; local and remote `master`/`develop` matched the 1.12.0 release, with no other feature branches or exclusions. The repository has no additional doc skill; this update follows its existing acceptance-document process.

The release retains the existing listing title/summary, descriptions, screenshots, privacy declarations and website association. Their scope is unchanged by these UI and language-matching corrections. No website deployment, new search wording, or GitHub binary Release is included. Final merged refs, ZIP identity, cancellation, upload and submission receipts are kept in `C:/jtmp/xtrans-release-1.12.1/`; the review outcome and public version must be reported separately.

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
