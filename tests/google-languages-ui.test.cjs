// Targeted acceptance in a disposable Chromium profile. Never touches a user's browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.join(__dirname, '..');
const output = process.env.XCT_LANGUAGE_OUTPUT || path.join(os.tmpdir(), 'xtrans-language-ui');
fs.mkdirSync(output, {recursive:true});
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const codes = JSON.parse(read('tests/fixtures/google-translate-languages.json')).languages.map(([code]) => code).sort();
const autonyms = JSON.parse(read('tests/fixtures/language-autonyms.json')).names;
const evidence = [];
async function catalog(select, auto = false) {
  assert.deepEqual((await select.locator('option').evaluateAll(nodes => nodes.map(n => n.value))).filter(code => !auto || code !== 'auto').sort(), codes);
  const options = await select.locator('option').evaluateAll(nodes => nodes.map(n => ({code:n.value,label:n.textContent})));
  for (const {code,label} of options) {
    if (auto && code === 'auto') continue;
    assert.ok(label.startsWith(autonyms[code]), `${code} must be recognizable in its own language or English`);
  }
}
async function fits(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'horizontal overflow');
}

(async () => {
  for (const locale of ['zh-CN','en','es-419','ja','ko']) {
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'xtrans-language-profile-'));
    const context = await chromium.launchPersistentContext(profile, {
      executablePath:process.env.XCT_CHROMIUM_PATH || undefined,
      headless:true, chromiumSandbox:true, locale,
      args:[`--disable-extensions-except=${root}`,`--load-extension=${root}`,`--lang=${locale}`],
      viewport:{width:320,height:560},
    });
    context.setDefaultTimeout(12000);
    try {
      const worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker');
      const id = worker.url().split('/')[2];
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(`chrome-extension://${id}/popup.html`);
      const reading = page.locator('#reading-language'), reply = page.locator('#reply-language');
      await reading.waitFor({state:'visible'});
      await page.waitForFunction(() => !document.querySelector('#reading-language').disabled);
      await catalog(reading); await catalog(reply, true);
      await reading.selectOption('bn'); await reply.selectOption('mni-Mtei');
      await page.waitForFunction(async () => (await chrome.storage.local.get('replyTargetLanguage')).replyTargetLanguage === 'mni-Mtei');
      await page.reload();
      await page.waitForFunction(() => document.querySelector('#reading-language').value === 'bn');
      assert.equal(await reply.inputValue(), 'mni-Mtei');
      await reading.focus(); await reading.press('Home'); await reading.press('ArrowDown');
      await reading.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.tagName), 'A');
      await reading.selectOption('bn');
      await fits(page);
      const screen = path.join(output, `popup-${locale}.png`);
      await page.screenshot({path:screen});
      const uiLanguage = await page.evaluate(() => chrome.i18n.getUILanguage());
      // Chromium reports es-MX for the es-419 application locale on Windows.
      assert.equal(uiLanguage.toLowerCase(), locale === 'es-419' ? 'es-mx' : locale.toLowerCase());
      const localeKey = {'zh-CN':'zh_CN','es-419':'es_419'}[locale] || locale;
      assert.equal(await reading.locator('option[value="bn"]').textContent(), 'বাংলা · ' + JSON.parse(read(`_locales/${localeKey}/messages.json`)).lang_bn.message);
      await reading.selectOption('en');
      await reading.focus();
      const nativeKey = await context.newCDPSession(page);
      await nativeKey.send('Input.dispatchKeyEvent', {type:'keyDown', key:'ব', text:'ব', unmodifiedText:'ব'});
      await nativeKey.send('Input.dispatchKeyEvent', {type:'keyUp', key:'ব'});
      await nativeKey.detach();
      assert.equal(await reading.inputValue(), 'bn', 'Bengali users can type the native name');
      await reading.press('Tab');
      if (locale === 'zh-CN') {
        const response = await page.evaluate(() => chrome.runtime.sendMessage({type:'XCT_TRANSLATE',text:'Hello, thank you for your help.',language:'bn'}));
        assert.equal(response.ok, true, JSON.stringify(response));
        assert.match(response.text, /[\u0980-\u09ff]/);
        evidence.push({realGoogleBengali:response.text});
        await page.setViewportSize({width:640,height:1040});
        await page.addStyleTag({content:'body { zoom: 2; }'});
        await fits(page);
        await page.screenshot({path:path.join(output,'popup-zh-CN-200-percent.png')});
        await page.goto(`chrome-extension://${id}/options.html`);
        await page.setViewportSize({width:1280,height:900});
        await page.locator('[data-tab="preferences"]').click();
        await catalog(page.locator('#language'));
        await page.locator('#language').selectOption('yue');
        await page.waitForFunction(async () => (await chrome.storage.local.get('incomingLanguage')).incomingLanguage === 'yue');
        await page.reload();
        await page.locator('[data-tab="preferences"]').click();
        assert.equal(await page.locator('#language').inputValue(), 'yue');
        await page.locator('#language').selectOption('bn');
        await fits(page);
        await page.screenshot({path:path.join(output,'options-1280.png')});
        await page.setViewportSize({width:640,height:900});
        await fits(page);
        await page.screenshot({path:path.join(output,'options-640.png')});

        // Reply preview: actual scripts, fixture composer, no publishing endpoint.
        const fixture = await context.newPage();
        await fixture.setViewportSize({width:1280,height:900});
        fixture.on('pageerror', error => console.error('Reply fixture:', error.message));
        await fixture.route('https://xct-language.test/**', route => route.fulfill({contentType:'text/html',body:'<!doctype html><html><head><meta charset="utf-8"><style>body{background:#000;color:#e7e9ea;font:14px system-ui;margin:20px}main{max-width:650px}.DraftEditor-root{min-height:50px;margin-top:20px}[contenteditable]{min-height:40px}</style></head><body><main data-composer="fixture"><article lang="bn">এই অনুবাদ সরঞ্জামটি ব্যবহার করার জন্য ধন্যবাদ।</article><div class="DraftEditor-root"><div contenteditable="true" role="textbox" data-testid="tweetTextarea_0" aria-label="Reply"></div></div><button data-testid="tweetButtonInline">Reply</button></main></body></html>'}));
        await fixture.goto('https://xct-language.test/reply');
        await fixture.evaluate(() => {
          window.prefs = {skipNativeLanguage:false}; window.listeners = []; window.calls = []; window.nativeText = '';
          window.setPrefs = async values => {const changes = Object.fromEntries(Object.entries(values).map(([key,newValue]) => [key,{newValue}]));Object.assign(prefs,values);listeners.forEach(fn => fn(changes,'local'));};
          window.chrome = {runtime:{id:'fixture'},i18n:{getUILanguage:()=>'en',getMessage:()=>'',detectLanguage:async()=>({isReliable:true,languages:[{language:'bn',percentage:100}]})},storage:{local:{get:async()=>({...prefs}),set:setPrefs},onChanged:{addListener:fn=>listeners.push(fn),removeListener(){}}}};
          window.xctTranslationService = {available:()=>true,translate:async(source,language)=>{calls.push({source,language});return language+': '+source;}};
          const input = document.querySelector('[contenteditable]');
          input.__reactFiber$fixture = {memoizedProps:{editorState:{getCurrentContent:()=>({getPlainText:()=>nativeText})}},return:{memoizedProps:{inReplyToStatusId:'123',inReplyToStatus:{id_str:'123',lang:'bn',full_text:'এই অনুবাদ সরঞ্জামটি ব্যবহার করার জন্য ধন্যবাদ।'}}}};
        });
        for (const script of ['dom-adapter.js','i18n.js','relay-client.js','reply-bridge.js','replies.js']) await fixture.addScriptTag({path:path.join(root,script)});
        await fixture.evaluate(() => {nativeText='Thank you for your feedback.';const input=document.querySelector('[contenteditable]');input.textContent=nativeText;input.dispatchEvent(new InputEvent('input',{bubbles:true}));});
        const target = fixture.locator('.xct-reply-preview .target-select');
        await target.waitFor().catch(async error => {
          console.error(await fixture.evaluate(() => ({html:document.body.innerHTML,calls,service:!!window.xctTranslationService,adapter:!!window.XCTDom,reply:!!window.xctReplyTranslations,prefs})));
          throw error;
        });
        await catalog(target, true);
        await fixture.waitForFunction(() => calls.some(call => call.language === 'bn'));
        for (const language of ['yue','mni-Mtei','bn']) {
          await target.selectOption(language);
          await fixture.waitForFunction(language => calls.some(call => call.language === language), language);
          assert.equal(await fixture.evaluate(() => prefs.replyTargetLanguage), language);
        }
        await fixture.screenshot({path:path.join(output,'reply-bengali.png')});
        await fixture.setViewportSize({width:640,height:900});
        await fits(fixture);
        await fixture.screenshot({path:path.join(output,'reply-bengali-640.png')});

        // DM panel: both selectors and the outgoing translation request retain Bengali.
        const chat = await context.newPage();
        await chat.setViewportSize({width:1280,height:900});
        await chat.route('https://xct-language.test/**', route => route.fulfill({contentType:'text/html',body:'<!doctype html><html><body><main data-testid="primaryColumn" style="width:950px"><div data-testid="xchatEmbedRoute" style="width:650px"></div></main></body></html>'}));
        await chat.goto('https://xct-language.test/chat');
        await chat.evaluate(() => {
          const shadow = document.querySelector('[data-testid="xchatEmbedRoute"]').attachShadow({mode:'open'});
          shadow.innerHTML = '<div data-testid="dm-composer-container" style="position:relative;margin-top:200px;height:80px"><textarea data-testid="dm-composer-textarea"></textarea><button data-testid="dm-composer-send-button" aria-label="Send">Send</button></div>';
          window.prefs = {settingsOpen:true,incomingLanguage:'bn'};window.listeners = [];window.calls = [];
          const save = async values => {Object.assign(prefs,values);listeners.forEach(fn=>fn(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local'));};
          window.chrome = {runtime:{id:'fixture',sendMessage:async m=>{calls.push(m);return {ok:true,text:'বাংলা অনুবাদ'};}},i18n:{getUILanguage:()=>'en',getMessage:()=>''},storage:{local:{get:async()=>({...prefs}),set:save},onChanged:{addListener:fn=>listeners.push(fn),removeListener(){}}}};
        });
        for (const script of ['dom-adapter.js','page-bridge.js','i18n.js','content.js']) await chat.addScriptTag({path:path.join(root,script)});
        const outgoing = chat.locator('.xct-target'), incoming = chat.locator('.xct-incoming-target');
        await outgoing.waitFor();await catalog(outgoing);await catalog(incoming);
        assert.equal(await incoming.inputValue(), 'bn');
        await outgoing.selectOption('bn');
        await chat.locator('textarea').fill('Hello, thank you.');
        await chat.waitForFunction(() => calls.some(m=>m.type==='XCT_TRANSLATE' && m.language==='bn'));
        assert.equal(await chat.evaluate(() => prefs['target:/chat']), 'bn');
        await incoming.selectOption('mni-Mtei');
        assert.equal(await chat.evaluate(() => prefs.incomingLanguage), 'mni-Mtei');
        await incoming.selectOption('bn');
        await chat.screenshot({path:path.join(output,'dm-bengali.png')});
        await fixture.close(); await chat.close();
      }
      assert.deepEqual(errors, []);
      evidence.push({locale:uiLanguage,version:await worker.evaluate(()=>chrome.runtime.getManifest().version),languages:codes.length,screenshot:screen});
      await page.close();
    } finally { await context.close(); }
  }
  fs.writeFileSync(path.join(output,'receipt.json'),JSON.stringify(evidence,null,2));
  console.log('PASS: five real extension locales, 249 options, persistence, keyboard, popup at 200%, wide/narrow preferences, Bengali Google request, reply and DM selectors');
})().catch(error => {console.error(error);process.exitCode=1;});
