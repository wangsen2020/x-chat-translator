// Focused internationalization acceptance on the user's CDP Chrome, in an isolated
// context with fake extension storage and local fixtures. No social/store writes.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.join(__dirname, '..');
const output = process.env.XCT_I18N_OUTPUT || 'C:/jtmp/xtrans-i18n-audit';
fs.mkdirSync(output, {recursive:true});
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const autonyms = JSON.parse(read('tests/fixtures/language-autonyms.json')).names;
const manifest = JSON.parse(read('manifest.json'));
const evidence = [];
const cases = [
  ['zh-CN','zh_CN','zh-CN'], ['en-US','en','en'], ['es-MX','es_419','es'],
  ['ja-JP','ja','ja'], ['ko-KR','ko','ko'], ['bn-BD','en','bn'],
  ['ar-EG','en','ar'], ['he-IL','en','iw'], ['zh-Hant-TW','en','zh-TW'],
  ['ms-Arab-MY','en','ms-Arab'], ['mni-Mtei-IN','en','mni-Mtei'],
];
async function install(page, browserLocale, catalogKey, prefs = {}) {
  const messages = JSON.parse(read(`_locales/${catalogKey}/messages.json`));
  await page.addInitScript(({browserLocale,messages,manifest,prefs}) => {
    window.prefs = prefs; window.calls = []; window.listeners = [];
    const save = async values => {
      const changes = Object.fromEntries(Object.entries(values).map(([key,newValue]) => [key,{oldValue:prefs[key],newValue}]));
      Object.assign(prefs, values); listeners.forEach(fn => fn(changes,'local'));
    };
    window.chrome = {
      i18n:{getUILanguage:()=>browserLocale,getMessage:(key,subs=[])=>{
        if(key==='@@bidi_dir') return /^(ar|he|fa)/.test(browserLocale)?'rtl':'ltr';
        if(key==='@@ui_locale') return browserLocale;
        const entry=messages[key];if(!entry)return '';
        let message=entry.message; const values=Array.isArray(subs)?subs:[subs];
        for(const [name,placeholder] of Object.entries(entry.placeholders||{})) message=message.replace(new RegExp('\\$'+name+'\\$','gi'),values[Number(placeholder.content.slice(1))-1]??'');
        return message.replace(/\$(\d)/g,(_,index)=>values[Number(index)-1]??'');
      },detectLanguage:async()=>({isReliable:true,languages:[{language:'en',percentage:100}]})},
      runtime:{id:'i18n-fixture',getManifest:()=>manifest,getURL:file=>location.origin+'/'+file,
        sendMessage:async message=>{calls.push(message);if(message.type==='XCT_RELAY_READ')return {ok:true,value:{scenes:{post:{kind:'google'}}}};return {ok:true,text:'ترجمة تجريبية باللغة العربية'};},
        openOptionsPage:async()=>{},onMessage:{addListener(){},removeListener(){}}},
      storage:{local:{get:async()=>({...prefs}),set:save},onChanged:{addListener:fn=>listeners.push(fn),removeListener:fn=>{const i=listeners.indexOf(fn);if(i>=0)listeners.splice(i,1);}}},
      permissions:{getAll:async()=>({origins:[],permissions:[]}),contains:async()=>false,request:async()=>false,onAdded:{addListener(){}},onRemoved:{addListener(){}}},
      tabs:{create:async()=>{}},
    };
  }, {browserLocale,messages,manifest,prefs});
  return messages;
}
async function fits(page) {
  const layout=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
  assert.ok(layout.scroll<=layout.width, 'page horizontal overflow '+JSON.stringify(layout));
}
async function catalog(select) {
  const options = await select.locator('option').evaluateAll(nodes=>nodes.map(n=>({code:n.value,label:n.textContent})));
  assert.equal(options.filter(n=>n.code!=='auto').length,249);
  for(const {code,label} of options)if(code!=='auto')assert.ok(label.startsWith(autonyms[code]),code+': '+label);
}
async function tooltipBounds(page) {
  const tips=page.locator('.info-tip');
  for(let i=0;i<await tips.count();i++) {
    await tips.nth(i).focus();
    const tip=tips.nth(i).locator('.tip-pop');
    await tip.waitFor({state:'visible'});
    const box=await tip.boundingBox(); const viewport=page.viewportSize();
    assert.ok(box.x>=0 && box.x+box.width<=viewport.width+1,`tooltip ${i} clipped horizontally: ${JSON.stringify(box)}`);
    assert.ok(box.y>=0,`tooltip ${i} clipped above popup`);
  }
  await page.locator('body').click({position:{x:2,y:2}});
}
(async()=>{
  const browser=await chromium.connectOverCDP(process.env.CDP_URL||'http://127.0.0.1:9222');
  const context=await browser.newContext({viewport:{width:320,height:700}});
  context.setDefaultTimeout(10000);
  const allowed=new Set(['popup.html','popup.js','options.html','options.css','options.js','i18n.js','relay-client.js','icons/icon-48.png']);
  await context.route('https://xct-i18n-audit.test/**', async route=>{
    const file=new URL(route.request().url()).pathname.slice(1);
    if(!allowed.has(file))return route.abort();
    await route.fulfill({body:fs.readFileSync(path.join(root,file)),contentType:file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.png')?'image/png':'text/html'});
  });
  try {
    for(const [browserLocale,key,reading] of (process.env.XCT_I18N_FIXTURES_ONLY ? [] : cases)) {
      const page=await context.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
      const messages=await install(page,browserLocale,key);
      await page.goto('https://xct-i18n-audit.test/popup.html');
      await page.waitForFunction(()=>!document.querySelector('#reading-language').disabled);
      assert.equal(await page.locator('html').getAttribute('lang'),messages.uiLocale.message);
      assert.equal(await page.locator('html').getAttribute('dir'),'ltr');
      assert.equal(await page.locator('#reading-language').inputValue(),reading);
      await catalog(page.locator('#reading-language'));await catalog(page.locator('#reply-language'));
      await page.locator('#reading-language').selectOption('bn');
      assert.equal(await page.evaluate(()=>prefs.incomingLanguage),'bn');
      await fits(page); await tooltipBounds(page);
      await page.screenshot({path:path.join(output,`popup-${browserLocale}.png`)});
      if(browserLocale==='en-US') {
        await page.locator('.info-tip').last().focus();
        await page.screenshot({path:path.join(output,'popup-en-privacy-tooltip.png')});
      }
      if(['en','zh_CN','es_419'].includes(key)) {
        await page.setViewportSize({width:640,height:1400});await page.addStyleTag({content:'body{zoom:2}'});
        await fits(page);await tooltipBounds(page);
        await page.screenshot({path:path.join(output,`popup-${browserLocale}-200-percent.png`)});
      }
      await page.setViewportSize({width:1280,height:900});
      await page.goto('https://xct-i18n-audit.test/options.html');
      await page.waitForFunction(()=>!document.querySelector('main').inert);
      assert.equal(await page.locator('html').getAttribute('lang'),messages.uiLocale.message);
      assert.equal(await page.locator('.sidebar').getAttribute('aria-label'),messages.optsTitle.message);
      assert.equal(await page.locator('[role=tablist]').getAttribute('aria-label'),messages.navProviders.message);
      await page.locator('[data-tab=preferences]').click();await catalog(page.locator('#language'));
      await page.locator('#language').selectOption('bn');assert.equal(await page.evaluate(()=>prefs.incomingLanguage),'bn');
      for(const width of [1280,640,390]) {
        await page.setViewportSize({width,height:900});await fits(page);
        if(['en','zh_CN','es_419'].includes(key))await page.screenshot({path:path.join(output,`options-${browserLocale}-${width}.png`)});
      }
      assert.deepEqual(errors,[]);evidence.push({browserLocale,uiLanguage:messages.uiLocale.message,readingLanguage:reading,languages:249,errors});
      await page.close();
    }
    for(const dir of ['ltr','rtl']) {
      const page=await context.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
      await install(page,'ar-EG','en',{settingsOpen:true,incomingLanguage:'ar',skipNativeLanguage:false});
      await page.route('https://xct-i18n-fixture.test/**',route=>route.fulfill({contentType:'text/html',body:`<!doctype html><html lang="ar" dir="${dir}"><head><meta charset="utf-8"><style>body{margin:0;background:#000;color:white;font:14px system-ui}main{height:800px}</style></head><body><main data-testid="primaryColumn" style="width:950px"><div data-testid="xchatEmbedRoute" style="width:650px"></div></main></body></html>`}));
      await page.setViewportSize({width:1280,height:900});await page.goto('https://xct-i18n-fixture.test/chat');
      await page.evaluate(()=>{
        const shadow=document.querySelector('[data-testid=xchatEmbedRoute]').attachShadow({mode:'open'});
        shadow.innerHTML='<form data-testid="dm-composer-container" style="position:relative;margin-top:200px;height:80px"><textarea data-testid="dm-composer-textarea"></textarea><button type="submit" aria-label="إرسال">إرسال</button><button type="button" id="attachment" aria-label="إرفاق">إرفاق</button></form>';
        window.input=shadow.querySelector('textarea');window.sent=[];window.nativeSubmits=0;
        shadow.querySelector('form').addEventListener('submit',event=>{event.preventDefault();nativeSubmits++;});
        window.state={currentText:'',attachments:{asJsReadonlyArrayView:()=>[]}};
        input.addEventListener('input',()=>state.currentText=input.value);
        window.sendMock=async(_stub,text)=>sent.push(text);
        function Sender(){this.stub={};}Sender.prototype.send=function(e,t,n,r,i){return sendMock(this.stub,e,t,n,r,i)};
        input.__reactFiber$fixture={memoizedProps:{component:{composer:{state:{state},sender:new Sender()}}}};
      });
      for(const script of ['dom-adapter.js','page-bridge.js','i18n.js','content.js'])await page.addScriptTag({path:path.join(root,script)});
      await page.locator('.xct-target').waitFor();await page.locator('.xct-target').selectOption('ar');
      await page.locator('textarea').fill('Hello, thank you for your help.');await page.locator('.xct-card[data-state=ready]').waitFor();
      const preview=page.locator('.xct-preview');assert.equal(await preview.getAttribute('lang'),'ar');
      const panel=page.locator('[data-xct-settings-host]');
      const panelBounds=async()=>{
        const box=await panel.boundingBox();const route=await page.locator('[data-testid=xchatEmbedRoute]').boundingBox();
        assert.ok(box.x>=-1&&box.x+box.width<=1281,`${dir} panel offscreen: ${JSON.stringify(box)}`);
        assert.ok(route.width>=300,`${dir} route collapsed`);await fits(page);
      };
      await panelBounds();await page.screenshot({path:path.join(output,`dm-${dir}.png`)});
      for(let i=0;i<2;i++){
        await page.locator('.xct-collapse').click();
        if(i===0) {
          const before=await page.locator('[data-testid=primaryColumn]').evaluate(node=>node.getBoundingClientRect().width);
          // Cover at least two of the production 500 ms layout scans while closed.
          await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,1100)));
          assert.equal(await page.locator('[data-testid=primaryColumn]').evaluate(node=>node.getBoundingClientRect().width),before,`${dir} collapsed column must remain stable`);
        }
        try {await panelBounds();} catch(error) {
          await page.screenshot({path:path.join(output,`dm-${dir}-layout-failure.png`)});
          console.error(await page.evaluate(()=>{
            const host=document.querySelector('[data-xct-settings-host]'),route=document.querySelector('[data-testid=xchatEmbedRoute]'),button=host.shadowRoot.querySelector('.xct-collapse');
            return {dir:document.dir,open:host.dataset.open,panel:host.getBoundingClientRect().toJSON(),route:route.getBoundingClientRect().toJSON(),tip:{left:getComputedStyle(button,'::after').left,right:getComputedStyle(button,'::after').right,width:getComputedStyle(button,'::after').width,direction:getComputedStyle(button,'::after').direction}};
          }));throw error;
        }
      }
      assert.equal(await page.locator('html').getAttribute('dir'),dir);assert.equal(await page.locator('html').getAttribute('lang'),'ar');
      assert.equal(await panel.getAttribute('lang'),'en');
      await page.evaluate(()=>{
        const row=document.createElement('div');row.className='justify-start';row.dataset.testid='message-111';
        row.innerHTML='<div data-testid="message-text-111"><span dir="auto"><span>Incoming hello</span></span></div>';
        document.querySelector('[data-testid=xchatEmbedRoute]').shadowRoot.appendChild(row);
      });
      await page.locator('.xct-incoming-note[data-ready=true]').waitFor();
      assert.equal(await page.locator('.xct-incoming-note').getAttribute('lang'),'ar');
      await page.locator('#attachment').click();assert.equal(await page.evaluate(()=>sent.length),0);
      await page.locator('button[type=submit]').click();await page.waitForFunction(()=>sent.length===1&&input.value==='');
      assert.equal(await page.evaluate(()=>nativeSubmits),0);assert.deepEqual(await page.evaluate(()=>sent),['ترجمة تجريبية باللغة العربية']);
      assert.deepEqual(errors,[]);evidence.push({fixture:'dm',dir,localizedSubmit:true,translatedLanguage:'ar',errors});await page.close();
    }
    // The reply preview inherits the host page's layout but labels its own UI
    // and translated body independently. The fixture has no submission endpoint.
    const reply=await context.newPage();const replyErrors=[];reply.on('pageerror',error=>replyErrors.push(error.message));
    await install(reply,'ar-EG','en',{skipNativeLanguage:false,replyTargetLanguage:'ar'});
    await reply.route('https://xct-i18n-fixture.test/**',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>body{background:#000;color:#e7e9ea;font:14px system-ui;margin:20px}main{max-width:650px}.DraftEditor-root{min-height:50px;margin-top:20px}[contenteditable]{min-height:40px}</style></head><body><main data-composer="fixture"><article lang="ar">شكرا لك على مشاركة هذا المنشور</article><div class="DraftEditor-root"><div contenteditable="true" role="textbox" data-testid="tweetTextarea_0" aria-label="رد"></div></div><button data-testid="tweetButtonInline">رد</button></main></body></html>'}));
    await reply.setViewportSize({width:640,height:900});await reply.goto('https://xct-i18n-fixture.test/reply');
    await reply.evaluate(()=>{
      window.nativeText='';window.xctTranslationService={available:()=>true,translate:async()=>'شكرا لك على ملاحظاتك'};
      document.querySelector('[contenteditable]').__reactFiber$fixture={memoizedProps:{editorState:{getCurrentContent:()=>({getPlainText:()=>nativeText})}},return:{memoizedProps:{inReplyToStatusId:'123',inReplyToStatus:{id_str:'123',lang:'ar',full_text:'شكرا لك على مشاركة هذا المنشور'}}}};
    });
    for(const script of ['dom-adapter.js','i18n.js','relay-client.js','reply-bridge.js','replies.js'])await reply.addScriptTag({path:path.join(root,script)});
    await reply.evaluate(()=>{nativeText='Thank you for your feedback.';const input=document.querySelector('[contenteditable]');input.textContent=nativeText;input.dispatchEvent(new InputEvent('input',{bubbles:true}));});
    await reply.waitForFunction(()=>document.querySelector('.xct-reply-preview')?.shadowRoot.querySelector('p')?.textContent==='شكرا لك على ملاحظاتك');
    assert.equal(await reply.locator('.xct-reply-preview').getAttribute('lang'),'en');
    assert.equal(await reply.locator('.xct-reply-preview p').getAttribute('lang'),'ar');
    await catalog(reply.locator('.target-select'));
    await fits(reply);await reply.locator('.info-tip').focus();
    const tip=await reply.locator('.info-tip > span').boundingBox();assert.ok(tip.x>=0&&tip.x+tip.width<=640,'RTL reply tooltip clipped');
    await reply.screenshot({path:path.join(output,'reply-rtl-640-tooltip.png')});
    for(const selector of ['.copy-btn','.fill-btn'])assert.ok(await reply.locator(selector).getAttribute('aria-label'));
    assert.equal(await reply.locator('html').getAttribute('dir'),'rtl');assert.equal(await reply.locator('html').getAttribute('lang'),'ar');
    assert.equal(await reply.locator('[contenteditable]').textContent(),'Thank you for your feedback.');
    assert.deepEqual(replyErrors,[]);evidence.push({fixture:'reply',dir:'rtl',translatedLanguage:'ar',draftPreserved:true,errors:replyErrors});await reply.close();
    fs.writeFileSync(path.join(output,'receipt.json'),JSON.stringify(evidence,null,2));
    console.log(`PASS: ${evidence.filter(item=>item.browserLocale).length} locale/fallback cases; 249 native-first options; narrow/zoom/tooltips/ARIA; LTR/RTL DM and RTL reply, localized submit, attachment guard, host lang/dir preserved`);
  } finally {await context.close();await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
