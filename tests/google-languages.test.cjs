// Focused language-catalog and Google request contract checks; no external traffic.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const snapshot = JSON.parse(read('tests/fixtures/google-translate-languages.json'));
const expectedCodes = snapshot.languages.map(([code]) => code).sort();
const autonyms = JSON.parse(read('tests/fixtures/language-autonyms.json'));

function i18n(locale, localized = true, browserLocale = locale.replace('_', '-')) {
  const catalog = JSON.parse(read(`_locales/${locale}/messages.json`));
  const context = {chrome:{runtime:{id:'fixture'}, i18n:{
    getUILanguage:() => browserLocale,
    getMessage:key => key === '@@bidi_dir' ? (/^(ar|he|fa|ur)/.test(browserLocale) ? 'rtl' : 'ltr') : localized ? catalog[key]?.message || '' : '',
    detectLanguage:async () => ({isReliable:true,languages:[{language:'he',percentage:100}]}),
  }}};
  vm.runInNewContext(read('i18n.js'), context);
  return {api:context.XCTI18n, catalog, context};
}

(async () => {
  assert.equal(expectedCodes.length, 249);
  assert.equal(new Set(expectedCodes).size, expectedCodes.length);
  for (const locale of ['en','zh_CN','es_419','ja','ko']) {
    const {api,catalog} = i18n(locale);
    assert.deepEqual(Array.from(api.languages, ([code]) => code).sort(), expectedCodes);
    assert.deepEqual(Array.from(api.languageOptions, ([code]) => code).sort(), expectedCodes);
    for (const [code,label] of api.languageOptions) {
      const native = autonyms.names[code];
      const translated = catalog['lang_' + code.replaceAll('-', '_')].message;
      assert.ok(label.startsWith(native), `${locale}:${code} must start with its native/English name`);
      const same = native.normalize('NFKC').toLocaleLowerCase() === translated.normalize('NFKC').toLocaleLowerCase();
      assert.equal(label, same ? native : `${native} · ${translated}`);
    }
    assert.match(api.languageOptions.find(([code]) => code === 'bn')[1], /^বাংলা · /);
    assert.equal(api.languages.find(([code]) => code === 'bn')[1], catalog.lang_bn.message, 'status labels stay concise');
    for (const [code,label] of api.languages) {
      assert.equal(label, catalog['lang_' + code.replaceAll('-', '_')].message);
      assert.ok(label.trim());
    }
    assert.ok(api.languages.find(([code]) => code === 'bn')[1]);
    assert.equal(api.translationLanguage('bn-BD'), 'bn');
    assert.equal(api.translationLanguage('bn-IN'), 'bn');
    assert.equal(api.uiLanguage, catalog.uiLocale.message);
    assert.equal(api.uiDirection, 'ltr');
    for (const code of expectedCodes) assert.equal(api.translationLanguage(code), code);
    for (const [source,code] of Object.entries({he:'iw',jv:'jw',fil:'tl',nb:'no','zh-Hant':'zh-TW','zh-HK':'zh-TW','zh-Hans':'zh-CN','fr-ca':'fr-CA','pt-pt':'pt-PT'})) {
      assert.equal(api.translationLanguage(source), code);
    }
    assert.equal(api.translationLanguage('und'), '');
    assert.equal(api.translationLanguage('invalid'), '');
  }
  assert.equal(i18n('zh_CN').api.languageOptions.find(([code]) => code === 'bn')[1], 'বাংলা · 孟加拉语');
  assert.equal(i18n('en').api.languageOptions.find(([code]) => code === 'en')[1], 'English');
  assert.equal(i18n('ja').api.languageOptions.find(([code]) => code === 'ja')[1], '日本語');
  assert.match(i18n('zh_CN').api.languageOptions.find(([code]) => code === 'ar')[1], /^العربية · /);
  assert.match(i18n('zh_CN').api.languageOptions.find(([code]) => code === 'mni-Mtei')[1], /^ꯃꯤꯇꯩ ꯂꯣꯟ · /);
  for (const [browser,reading] of Object.entries({'bn-BD':'bn','ar-EG':'ar','zh-Hant-TW':'zh-TW','fa-AF':'fa-AF','ms-Arab-MY':'ms-Arab','mni-Mtei-IN':'mni-Mtei','pa-Arab-PK':'pa-Arab','pt-Latn-PT':'pt-PT','zh-Hans-TW':'zh-CN'})) {
    const {api} = i18n('en', true, browser);
    assert.equal(api.language, browser);
    assert.equal(api.uiLanguage, 'en');
    assert.equal(api.uiDirection, 'ltr', 'English fallback must not inherit browser RTL');
    assert.equal(api.readingLanguage, reading, browser);
  }
  assert.equal(i18n('en').api.languageTag('iw'), 'he');
  assert.equal(i18n('en').api.languageTag('jw'), 'jv');
  assert.equal(i18n('en').api.formatNumber(1234), '1,234');
  assert.ok(i18n('en').api.t('privacyHint').includes('Ollama'));
  const matching = i18n('en');
  for (const [detected,target,marked,expected] of [
    ['zh','zh-TW','',false], ['zh','zh-TW','zh-Hant',true],
    ['zh','zh-CN','zh-TW',false], ['zh-TW','zh-CN','zh-CN',false],
    ['pt','pt-PT','',false], ['pt','pt-PT','pt-PT',true], ['pt-PT','pt','',false],
    ['fr','fr-CA','',false], ['fr-CA','fr','',false],
    ['ms','ms-Arab','',false], ['ms','ms-Arab','ms-Arab',true],
    ['mni','mni-Mtei','',false], ['mni','mni-Mtei','mni-Mtei',true],
    ['pa','pa-Arab','',false], ['he','iw','',true], ['jv','jw','',true],
    ['bn','bn','bn-BD',true],
  ]) {
    matching.context.chrome.i18n.detectLanguage = async () => ({isReliable:true,languages:[{language:detected,percentage:100}]});
    assert.equal(await matching.api.matchesLanguage('fixture text',target,marked), expected, `${detected} -> ${target} (${marked})`);
  }
  for (const [locale,expected] of Object.entries({'bn-BD':'bn','bn-IN':'bn','hi-IN':'hi','yue-HK':'yue','mni-Mtei':'mni-Mtei','zh-TW':'zh-TW','zh-Hant':'zh-TW','zh-HK':'zh-TW','pt-PT':'pt-PT','fr-CA':'fr-CA','he-IL':'iw','jv-ID':'jw','fil-PH':'tl','nb-NO':'no','xx-YY':'en'})) {
    const context = {chrome:{i18n:{getUILanguage:() => locale}}};
    vm.runInNewContext(read('i18n.js'), context);
    assert.equal(context.XCTI18n.readingLanguage, expected, locale);
  }
  const fallback = i18n('en', false).api;
  for (const [code,label] of fallback.languages) assert.ok(label.trim(), `fallback:${code}`);
  assert.equal(await fallback.matchesLanguage('sample Hebrew text', 'iw'), true);

  let listener, requests = [];
  const context = {URL, AbortSignal, chrome:{runtime:{onMessage:{addListener:fn => listener = fn}}},
    fetch:async url => {requests.push(new URL(url));return {ok:true,json:async () => [[['translated']]]};}};
  vm.runInNewContext(read('background.js'), context);
  const translate = language => new Promise(resolve => listener({type:'XCT_TRANSLATE',text:'Hello, thank you for your help.',language},{},resolve));
  for (const code of expectedCodes) {
    assert.equal((await translate(code)).ok, true, code);
    assert.equal(requests.at(-1).searchParams.get('tl'), code);
    assert.equal(requests.at(-1).searchParams.get('sl'), 'auto');
  }
  const before = requests.length;
  for (const code of ['../../invalid','auto','english','mni-mtei','bn&tl=en','zh--CN','<script>']) {
    assert.equal((await translate(code)).errorCode, 'invalidTranslation', code);
  }
  assert.equal(requests.length, before);
  console.log('PASS: 249 languages, native-first choices in 5 locales, duplicate suppression, variants, aliases, defaults and request targets');
})().catch(error => {console.error(error);process.exitCode = 1;});
