// Focused shared-row UI acceptance. Synthetic media only, no real DMs or downloads.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..'),output=process.env.XCT_PHOTO_OUTPUT||'C:/jtmp/xtrans-photo-hover';
fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.connectOverCDP(process.env.CDP_URL||'http://127.0.0.1:9222');
 const context=await browser.newContext({viewport:{width:900,height:700}});const evidence=[];
 try {
 for(const locale of ['en','zh_CN','ja','ko','es_419','ar'])for(const order of ['download-first','translate-first']) {
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html><head><meta charset="utf-8"><style>body{background:#0f1419;color:white;font:14px system-ui;margin:20px}.photo{width:min(440px,calc(100vw - 40px));margin-bottom:36px}.photo img{display:block;width:100%;height:240px;object-fit:cover}.xvd-photo-action{display:flex;order:-1}.xvd-photo-action button{width:32px;height:32px;border:0;border-radius:50%;background:#222;color:white;padding:6px}</style></head><body><h1>Synthetic media acceptance</h1><article><div class="photo" id="detail"><a href="/fixture/status/123/photo/1"><img alt="Fixture detail"></a></div></article><div role="dialog"><div class="photo" id="viewer" data-testid="tweetPhoto"><button style="padding:0;border:0;width:100%"><img alt="Fixture viewer"></button></div></div><div id="chat"></div></body></html>'}));
  await page.goto('https://xct-photo-fixture.test/');
  const messages=JSON.parse(fs.readFileSync(path.join(root,'_locales',locale==='ar'?'en':locale,'messages.json'),'utf8'));
  await page.evaluate(({messages,locale})=>{
   document.documentElement.dir=locale==='ar'?'rtl':'ltr';document.documentElement.lang=locale;
   window.listeners=[];window.calls=[];
   window.chrome={runtime:{id:'fixture',sendMessage:async m=>{calls.push(m);return {ok:false,error:'imgFailed'};}},i18n:{getUILanguage:()=>locale.replace('_','-'),getMessage:(key,values=[])=>{const entry=messages[key],subs=Array.isArray(values)?values:[values];return entry?.message.replace(/\$(\w+)\$/g,(_,name)=>subs[Number(entry.placeholders?.[name.toLowerCase()]?.content.slice(1))-1]||'')||'';}},storage:{local:{get:async()=>({})},onChanged:{addListener:fn=>listeners.push(fn),removeListener:fn=>listeners.splice(listeners.indexOf(fn),1)}}};
   const shadow=document.querySelector('#chat').attachShadow({mode:'open'});shadow.innerHTML='<style>.photo{width:300px}img{display:block;width:300px;height:180px}</style><div class="photo" id="dm"><a><img alt="Fixture private image"></a></div>';
   const canvas=document.createElement('canvas');canvas.width=600;canvas.height=300;const ctx=canvas.getContext('2d');ctx.fillStyle='#2c5364';ctx.fillRect(0,0,600,300);ctx.fillStyle='white';ctx.font='28px system-ui';ctx.fillText('Synthetic sample — no private data',25,140);
   const image=canvas.toDataURL();window.fixtureImage=image;
   for(const img of [...document.images,shadow.querySelector('img')]){img.src=image;Object.defineProperty(img,'currentSrc',{configurable:true,get:()=> 'https://pbs.twimg.com/media/fixture.jpg'});}
   window.addDownload=id=>{
    const parent=document.getElementById(id)||shadow.getElementById(id);let row=parent.querySelector(':scope > [data-goodexts-photo-actions]');
    if(!row){row=document.createElement('div');row.dataset.goodextsPhotoActions='';row.style.cssText='position:absolute;top:6px;right:6px;z-index:3;display:flex;flex-direction:row-reverse;direction:ltr;align-items:center;gap:6px';parent.style.position='relative';parent.appendChild(row);}
    const slot=document.createElement('div');slot.className='xvd-slot xvd-photo-action';slot.dataset.goodextsDownload='';slot.style.cssText='display:flex;order:-1';slot.innerHTML='<button type="button" aria-label="Save fixture image" style="width:32px;height:32px;border:0;padding:6px;border-radius:50%;background:#222;color:white"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>';row.appendChild(slot);
   };
  },{messages,locale});
  for(const script of ['i18n.js','images.js'])await page.addScriptTag({path:path.join(root,script)});
  await page.locator('.xct-image-ui').waitFor({state:'attached'});
  assert.equal(await page.locator('.xct-photo-action').count(),0);
  for(const id of ['detail','viewer','dm']) {
   const photo=page.locator('#'+id),img=photo.locator('img');
   if(order==='download-first')await page.evaluate(id=>addDownload(id),id);
   await img.hover();await page.locator('.xct-photo-action .fab').waitFor({state:'visible'});
   if(order==='translate-first')await page.evaluate(id=>addDownload(id),id);
   const translate=page.locator('.xct-photo-action .fab'),download=photo.locator('[data-goodexts-download] button');
   const a=await translate.boundingBox(),b=await download.boundingBox();
   assert.equal(a.width,32);assert.equal(a.height,32);assert.ok(Math.abs(b.x-a.x-a.width-6)<1,`${id} ${order} spacing`);assert.equal(a.y,b.y);
   assert.equal(await photo.locator('[data-goodexts-photo-actions]').count(),1);
   assert.equal((await translate.textContent()).trim(),messages.imgTranslateBtn.message);
   assert.equal(await translate.getAttribute('aria-label'),messages.imgTranslateBtn.message);
   await translate.focus();await page.locator('.xct-photo-action .tip').waitFor({state:'visible'});
   if(locale==='zh_CN'&&id==='viewer')await page.screenshot({path:path.join(output,order+'-focus.png')});
   if(id==='viewer') {
    await page.setViewportSize({width:390,height:700});
    const tip=await page.locator('.xct-photo-action .tip').boundingBox();assert.ok(tip.x>=0&&tip.x+tip.width<=390,'narrow tooltip bounds');
    if(locale==='zh_CN'||locale==='ar')await page.screenshot({path:path.join(output,locale+'-'+order+'-390.png')});
    await page.setViewportSize({width:900,height:700});
   }
   await page.mouse.move(2,2);assert.equal(await translate.isVisible(),true,'keyboard focus retained');
   await translate.evaluate(button=>button.blur());
   await page.waitForFunction(()=>!document.querySelector('[data-goodexts-translate]'));
   assert.equal(await download.isVisible(),true);
  }
  // No persistent caption, no requests until deliberate translation click.
  assert.deepEqual(await page.evaluate(()=>calls),[]);
  await page.locator('#detail a').focus();await page.locator('.xct-photo-action .fab').waitFor({state:'visible'});
  await page.locator('#detail img').hover();await page.locator('.xct-photo-action .fab').click();
  await page.locator('.toast').waitFor({state:'visible'});assert.equal(await page.evaluate(()=>calls.length),1);
  // Zoom/pan can give the image a negative top while its shared toolbar stays
  // on screen. The error must never intercept the permanent download action.
  for(const width of [900,390]) {
   await page.setViewportSize({width,height:700});
   await page.locator('.toast-close').click();
   await page.evaluate(()=>{window.scrollTo(0,0);document.querySelector('#detail').style.overflow='hidden';document.querySelector('#detail img').style.transform='translate(-350px,-650px) scale(4)';document.querySelector('#detail a').focus({preventScroll:true});});
   await page.locator('.xct-photo-action .fab').press('Enter');
   await page.locator('.toast').waitFor({state:'visible'});
   const toast=await page.locator('.toast').boundingBox(),row=await page.locator('#detail [data-goodexts-photo-actions]').boundingBox();
   assert.ok(toast.x>=0&&toast.y>=0&&toast.x+toast.width<=width&&toast.y+toast.height<=700,'zoomed toast stays on screen');
   assert.ok(toast.y>=row.y+row.height+7||toast.y+toast.height<=row.y-7||toast.x+toast.width<=row.x-7||toast.x>=row.x+row.width+7,'zoomed toast avoids toolbar');
   await page.locator('#detail [data-goodexts-download] button').evaluate(button=>{
    window.downloadEvents=[];for(const type of ['mousedown','mouseup','click'])button.addEventListener(type,()=>downloadEvents.push(type),{once:true});
   });
   await page.locator('#detail [data-goodexts-download] button').click({timeout:2000});
   assert.deepEqual(await page.evaluate(()=>downloadEvents),['mousedown','mouseup','click']);
   if(locale==='zh_CN')await page.screenshot({path:path.join(output,`${order}-zoom-error-${width}.png`)});
  }
  await page.evaluate(()=>document.querySelector('#detail img').style.transform='');
  // Successful comparison remains usable at narrow widths in every catalog.
  await page.locator('.toast-close').click();
  await page.evaluate(()=>{chrome.runtime.sendMessage=async()=>({ok:true,result:{ocrEngine:'paddleocr-v4',translationEngine:'google',composedDataUrl:fixtureImage,imageWidth:600,imageHeight:300}});document.querySelector('#detail a').focus({preventScroll:true});});
  await page.locator('.xct-photo-action .fab').press('Enter');await page.locator('.modal').waitFor({state:'visible'});
  const modalLayout=await page.locator('.modal').evaluate(el=>{
   const title=el.querySelector('.m-title'),actions=el.querySelector('.m-actions'),box=el.getBoundingClientRect();return {title:title.getBoundingClientRect().width,titleText:title.textContent,overflow:actions.scrollWidth>actions.clientWidth,visible:box.left>=0&&box.right<=innerWidth};
  });assert.ok(modalLayout.title>150&&modalLayout.titleText.includes('Google'));assert.equal(modalLayout.overflow,false);assert.equal(modalLayout.visible,true);
  if(locale==='zh_CN')await page.locator('.modal').screenshot({path:path.join(output,`${order}-comparison-390.png`)});
  await page.locator('.m-close').click();
  await page.evaluate(()=>{chrome.runtime.id=undefined;});await page.mouse.move(2,2);await page.locator('#detail img').hover();
  assert.equal(await page.locator('.xct-image-ui').count(),0);assert.equal(await page.locator('[data-goodexts-download]').count(),3);
  assert.deepEqual(errors,[]);evidence.push({locale,order,surfaces:['detail','viewer','dm-shadow'],size:32,spacing:6,hostDirectionPreserved:await page.locator('html').getAttribute('dir')});await page.close();
 }
 fs.writeFileSync(path.join(output,'receipt.json'),JSON.stringify(evidence,null,2));console.log('PASS: photo hover UI, 6 locales, both loading orders, detail/viewer/DM shadow, 32px/6px, focus tooltip, error, orphan cleanup, download retention');
 } finally {await context.close();await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
