// Focused language-catalog and Google request contract checks; no external traffic.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const snapshot = JSON.parse(read('tests/fixtures/google-translate-languages.json'));
const expectedCodes = snapshot.languages.map(([code]) => code).sort();

function i18n(locale, localized = true) {
  const catalog = JSON.parse(read(`_locales/${locale}/messages.json`));
  const context = {chrome:{runtime:{id:'fixture'}, i18n:{
    getUILanguage:() => locale.replace('_', '-'),
    getMessage:key => localized ? catalog[key]?.message || '' : '',
    detectLanguage:async () => ({isReliable:true,languages:[{language:'he',percentage:100}]}),
  }}};
  vm.runInNewContext(read('i18n.js'), context);
  return {api:context.XCTI18n, catalog};
}

(async () => {
  assert.equal(expectedCodes.length, 249);
  assert.equal(new Set(expectedCodes).size, expectedCodes.length);
  for (const locale of ['en','zh_CN','es_419','ja','ko']) {
    const {api,catalog} = i18n(locale);
    assert.deepEqual(Array.from(api.languages, ([code]) => code).sort(), expectedCodes);
    for (const [code,label] of api.languages) {
      assert.equal(label, catalog['lang_' + code.replaceAll('-', '_')].message);
      assert.ok(label.trim());
    }
    assert.ok(api.languages.find(([code]) => code === 'bn')[1]);
    assert.equal(api.translationLanguage('bn-BD'), 'bn');
    assert.equal(api.translationLanguage('bn-IN'), 'bn');
    for (const code of expectedCodes) assert.equal(api.translationLanguage(code), code);
    for (const [source,code] of Object.entries({he:'iw',jv:'jw',fil:'tl',nb:'no','zh-Hant':'zh-TW','zh-HK':'zh-TW','zh-Hans':'zh-CN','fr-ca':'fr-CA','pt-pt':'pt-PT'})) {
      assert.equal(api.translationLanguage(source), code);
    }
    assert.equal(api.translationLanguage('und'), '');
    assert.equal(api.translationLanguage('invalid'), '');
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
  console.log('PASS: all 249 Google languages, five localized catalogs, aliases, Bengali defaults, fallback labels and request targets');
})().catch(error => {console.error(error);process.exitCode = 1;});
