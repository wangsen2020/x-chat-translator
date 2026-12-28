(() => {
  const {t,readingLanguage} = XCTI18n;
  const service = globalThis.xctTranslationService;
  if (!service) return;
  globalThis.xctPostTranslations?.stop();
  const records = new Map();
  const pending = new Set();
  const cache = new Map();
  const selector = 'article[data-testid="tweet"] [data-testid="tweetText"], article div[dir="auto"][lang]';
  const articleSelector = '[data-testid="primaryColumn"] [data-testid="twitterArticleReadView"] [data-testid="twitterArticleRichTextView"] [data-block="true"]';
  const articleNodes = new Set();
  let articlePath = '', articlesDirty = true;
  let engine = {kind:'google'}, mode = 'both', enabled = true, language = readingLanguage;
  let articleEngine = null;
  let skipNativeLanguage = true;
  let ready = false, stopped = false, scanning, collecting, running = false, itemId = 0;
  function inChat() { return /^\/(?:i\/chat|messages)(?:\/|$)/.test(location.pathname); }
  function articleDetail() { return /^\/(?:[^/]+\/(?:status|article)|i\/articles)\/\d+\/?$/.test(location.pathname); }
  function visible(node, margin = 0) {
    const box = node.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && box.bottom > -margin && box.top < innerHeight + margin && box.right > 0 && box.left < innerWidth;
  }
  function mayRequest(r) {
    if (r.isParagraph) {
      if (visible(r.node, 120)) return true;
      r.deferred = true;
      return false;
    }
    if (!r.article || visible(r.node) || !r.host.hidden && visible(r.host)) return true;
    r.deferred = true;
    return false;
  }
  function sourceText(node) {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('img[alt]').forEach(img => img.replaceWith(img.alt));
    return copy.textContent.trim();
  }
  function extractParagraphs(node) {
    const full = sourceText(node);
    if (!full || full.length < 200) return null;
    const blankRe = /\r?\n[ \t]*\r?\n+/;
    const singleRe = /\r?\n+/;
    const blankParts = full.split(blankRe).map(s => s.trim()).filter(Boolean);
    let mode = null;
    if ((blankParts.length >= 2 && full.length >= 280) || (blankParts.length >= 3 && full.length >= 200)) {
      mode = 'blank';
    } else if (full.length >= 400) {
      const singleParts = full.split(singleRe).map(s => s.trim()).filter(Boolean);
      if (singleParts.length >= 3) mode = 'single';
    }
    if (!mode) return null;
    const splitRe = mode === 'blank' ? /\r?\n[ \t]*\r?\n+/g : /\r?\n+/g;
    const clone = node.cloneNode(true);
    const groups = [{ nodes: [], brRun: 0 }];
    const pushPara = () => { groups.push({ nodes: [], brRun: 0 }); };
    const currentGroup = () => groups[groups.length - 1];
    function pushText(text) {
      if (!text) return;
      splitRe.lastIndex = 0;
      let last = 0, m;
      while ((m = splitRe.exec(text)) !== null) {
        if (m.index > last) {
          currentGroup().nodes.push(document.createTextNode(text.slice(last, m.index)));
          currentGroup().brRun = 0;
        }
        pushPara();
        last = m.index + m[0].length;
      }
      if (last < text.length) {
        currentGroup().nodes.push(document.createTextNode(text.slice(last)));
        currentGroup().brRun = 0;
      }
    }
    function sanitizeElement(el) {
      const tag = el.tagName;
      if (tag === 'IMG') {
        const img = document.createElement('img');
        const src = el.getAttribute('src');
        if (src) img.setAttribute('src', src);
        img.setAttribute('alt', el.getAttribute('alt') || '');
        if (el.getAttribute('draggable')) img.setAttribute('draggable', el.getAttribute('draggable'));
        return img;
      }
      if (tag === 'A') {
        const a = document.createElement('a');
        const href = el.getAttribute('href') || '';
        if (href) {
          a.setAttribute('href', href);
          if (/^https?:\/\//i.test(href)) {
            a.setAttribute('target', '_blank');
            a.setAttribute('rel', 'noopener noreferrer');
          }
        }
        for (const child of el.childNodes) {
          const cloned = cloneInline(child);
          if (cloned) a.append(cloned);
        }
        return a;
      }
      const span = document.createElement('span');
      for (const child of el.childNodes) {
        const cloned = cloneInline(child);
        if (cloned) span.append(cloned);
      }
      return span;
    }
    function cloneInline(child) {
      if (child.nodeType === Node.TEXT_NODE) return document.createTextNode(child.nodeValue || '');
      if (child.nodeType !== Node.ELEMENT_NODE) return null;
      if (child.tagName === 'BR') return document.createElement('br');
      return sanitizeElement(child);
    }
    function walk(n) {
      if (n.nodeType === Node.TEXT_NODE) {
        pushText(n.nodeValue || '');
        return;
      }
      if (n.nodeType !== Node.ELEMENT_NODE) return;
      if (n.tagName === 'BR') {
        const g = currentGroup();
        if (mode === 'single') {
          pushPara();
        } else {
          g.brRun++;
          if (g.brRun >= 2) {
            while (g.nodes.length && g.nodes[g.nodes.length - 1].tagName === 'BR') g.nodes.pop();
            pushPara();
          } else {
            g.nodes.push(document.createElement('br'));
          }
        }
        return;
      }
      if (n.tagName === 'IMG' || n.tagName === 'A') {
        currentGroup().nodes.push(sanitizeElement(n));
        currentGroup().brRun = 0;
        return;
      }
      for (const child of n.childNodes) walk(child);
    }
    for (const child of clone.childNodes) walk(child);
    const result = [];
    for (const g of groups) {
      const nodes = g.nodes;
      while (nodes.length) {
        const first = nodes[0];
        if (first.nodeType === Node.TEXT_NODE) {
          const trimmed = first.nodeValue.replace(/^\s+/, '');
          if (!trimmed) { nodes.shift(); continue; }
          first.nodeValue = trimmed;
          break;
        }
        if (first.tagName === 'BR') { nodes.shift(); continue; }
        break;
      }
      while (nodes.length) {
        const last = nodes[nodes.length - 1];
        if (last.nodeType === Node.TEXT_NODE) {
          const trimmed = last.nodeValue.replace(/\s+$/, '');
          if (!trimmed) { nodes.pop(); continue; }
          last.nodeValue = trimmed;
          break;
        }
        if (last.tagName === 'BR') { nodes.pop(); continue; }
        break;
      }
      if (!nodes.length) continue;
      const box = document.createElement('div');
      for (const item of nodes) box.append(item.cloneNode(true));
      const pSource = sourceText(box);
      if (pSource) result.push({ nodes, source: pSource });
    }
    if (mode === 'blank') {
      return (result.length >= 2 && full.length >= 280) || (result.length >= 3 && full.length >= 200) ? result : null;
    }
    return result.length >= 3 ? result : null;
  }
  function current(r) {
    if (r.isParagraph) return current(r.parent) && r.node.isConnected;
    return !stopped && enabled && !inChat() && records.get(r.node) === r && r.node.isConnected &&
      (!r.article || articleDetail() && articleNodes.has(r.node)) &&
      r.marked === r.node.lang && r.host.previousElementSibling === r.node && r.language === language && sourceText(r.node) === r.source;
  }
  function remove(r) {
    if (r.longPost) {
      for (const p of r.paragraphs) {
        clearTimeout(p.slow);
        paragraphObserver.unobserve(p.node);
        for (const part of p.parts || []) pending.delete(part);
      }
      r.node.removeAttribute('data-xct-original-hidden');
      r.host.remove(); records.delete(r.node);
      return;
    }
    clearTimeout(r.slow);
    r.node.removeAttribute('data-xct-original-hidden');
    if (r.article) r.node.removeAttribute('data-xct-article-block');
    r.host.remove(); records.delete(r.node);
    for (const part of r.parts || []) pending.delete(part);
  }
  function clear() { for (const r of records.values()) remove(r); }
  function render(r) {
    if (r.longPost) {
      for (const p of r.paragraphs) render(p);
      return;
    }
    if (r.isParagraph) {
      const replace = mode === 'replace' && r.text && !r.host.hidden;
      r.sourceEl.hidden = Boolean(replace && !r.original);
      r.body.hidden = Boolean(replace && r.original);
      r.toggle.hidden = !replace;
      r.toggle.textContent = t(r.original ? 'showTranslation' : 'showOriginal');
      r.header.hidden = r.index > 0 && r.host.dataset.busy !== 'true' && r.retry.hidden && r.toggle.hidden;
      return;
    }
    const replace = mode === 'replace' && r.text && !r.host.hidden;
    r.node.toggleAttribute('data-xct-original-hidden', Boolean(replace && !r.original));
    r.body.hidden = Boolean(replace && r.original);
    r.toggle.hidden = !replace;
    r.toggle.textContent = t(r.original ? 'showTranslation' : 'showOriginal');
  }
  function settle(r) {
    clearTimeout(r.slow);
    r.host.dataset.busy = 'false';
    r.body.setAttribute('aria-busy','false');
  }
  function success(r,text) {
    if (!current(r)) return;
    settle(r); r.text = text; r.body.textContent = text;
    r.body.lang = XCTI18n.languageTag(r.language);
    r.label.textContent = t('translationLabel',service.languages.find(([code])=>code === language)?.[1] || language);
    r.host.hidden = text.replace(/\s/g,'') === r.source.replace(/\s/g,'');
    r.retry.hidden = true; render(r);
  }
  function fail(r, error) {
    if (!current(r)) return;
    settle(r);
    if (r.isParagraph) r.header.hidden = false;
    r.label.textContent = t(error?.startsWith('relay') || error?.startsWith('gemini') || error?.startsWith('ollama') ? error : 'postFailed');
    r.retry.hidden = false;
    r.retry.textContent = t(r.parts?.some(part=>part.receipt) ? 'checkResult' : 'retry');
  }
  function loading(r) {
    clearTimeout(r.slow);
    r.host.hidden = false;
    if (r.isParagraph) r.header.hidden = false;
    r.host.dataset.busy = 'true';
    r.body.setAttribute('aria-busy','true');
    r.retry.hidden = true; r.label.textContent = t('translating');
    r.slow = setTimeout(() => { if (current(r)) r.label.textContent = t('slowTranslation'); },7000);
  }
  async function google(r) {
    loading(r);
    try {
      const result = [];
      for (const [chunk] of r.source.matchAll(/[\s\S]{1,2000}/gu)) {
        if (!current(r)) return;
        result.push(await service.translate(chunk,r.language,r.scene));
      }
      success(r,result.join(''));
    } catch { if (!service.available()) stop(); else fail(r); }
  }
  function scheduleBatch(ms = 350) {
    if (!collecting && !running && pending.size) collecting = setTimeout(drain,ms);
  }
  async function enqueue(r) {
    if (!mayRequest(r)) return;
    r.deferred = false;
    if (skipNativeLanguage && await XCTI18n.matchesLanguage(r.source, r.language, r.node.lang)) {
      if (current(r)) { settle(r); r.host.hidden = true; }
      return;
    }
    if (!current(r)) return;
    // Language detection is async: scrolling away while it runs must not
    // cause an unseen article block to be submitted afterwards.
    if (!mayRequest(r)) return;
    if (r.engine.kind === 'google') { google(r); return; }
    if (r.parts) for (const part of r.parts) delete part.error;
    loading(r);
    if (!r.parts) r.parts = XCTRelay.split(r.source).map(text=>({r,text,id:'p' + (++itemId),value:text.trim() ? undefined : text}));
    for (const part of r.parts) {
      if (part.value === undefined) pending.add(part);
    }
    if (pending.size >= 6 && !running) { clearTimeout(collecting); collecting = null; scheduleBatch(0); }
    else scheduleBatch();
  }
  function updateRecord(r) {
    if (!current(r)) return;
    if (r.parts.every(p=>p.value !== undefined)) success(r,r.parts.map(p=>p.value).join(''));
    else if (r.parts.some(p=>p.error)) fail(r,r.parts.find(p=>p.error === 'relayUnknown')?.error || r.parts.find(p=>p.error).error);
  }
  async function drain() {
    collecting = null; running = true;
    const groups = new Map(), items = [];
    let receipt, batchEngine, scene;
    try {
      for (const part of pending) {
        if (!current(part.r)) { pending.delete(part); continue; }
        if (!mayRequest(part.r)) { pending.delete(part); continue; }
        batchEngine ||= part.r.engine; scene ||= part.r.scene;
        if (part.r.scene !== scene || part.r.engine.kind !== batchEngine.kind || part.r.engine.revision !== batchEngine.revision) continue;
        // Retry of an uncertain job queries that job only.
        if (receipt && part.receipt !== receipt || items.length && !receipt && part.receipt) continue;
        if (part.receipt) receipt = part.receipt;
        const key = JSON.stringify([scene,batchEngine.kind,batchEngine.revision,language,part.text]);
        if (cache.has(key)) {
          part.value = cache.get(key); delete part.error; pending.delete(part); updateRecord(part.r); continue;
        }
        const id = part.receipt ? part.wireId : part.id;
        const item = {id,text:part.text};
        if (!groups.has(key) && !XCTRelay.fits([...items,item],language)) break;
        if (!groups.has(key)) { groups.set(key,{id,parts:[]}); items.push(item); }
        groups.get(key).parts.push(part); pending.delete(part);
      }
      if (!items.length) return;
      const jobId = receipt?.jobId || crypto.randomUUID();
      const active = () => [...groups.values()].some(group=>group.parts.some(part=>current(part.r)));
      let translations, error;
      try {
        const payload = {items,language,revision:batchEngine.revision,scene};
        if ((batchEngine.kind === 'gemini' || batchEngine.kind === 'ollama')) {
          const fresh = await XCTRelay.message(batchEngine.kind === 'ollama' ? 'XCT_OLLAMA_BATCH' : 'XCT_GEMINI_BATCH', payload);
          translations = new Map(fresh.map(item=>[item.id,item.translation]));
        } else {
          const hits = receipt ? [] : await XCTRelay.message('XCT_BATCH_LOOKUP',payload);
          translations = new Map(hits.map(item=>[item.id,item.translation]));
          for (const group of groups.values()) {
            if (!translations.has(group.id)) continue;
            for (const part of group.parts) {
              part.value = translations.get(group.id);part.error = undefined;updateRecord(part.r);
            }
          }
          const missing = items.filter(item=>!translations.has(item.id));
          if (missing.length && active()) {
            const fresh = await XCTRelay.run(jobId,{...payload,items:missing},active,receipt);
            for (const item of fresh) translations.set(item.id,item.translation);
            receipt = undefined;
          }
        }
      }
      catch (e) { error = e.message; receipt = e.receipt; }
      for (const [key,group] of groups) {
        const value = translations?.get(group.id);
        if (value && active()) {
          cache.set(key,value);
          if (cache.size > 500) cache.delete(cache.keys().next().value);
        }
        for (const part of group.parts) {
          part.value = value; part.error = value ? undefined : error || 'relayInvalid';
          part.receipt = value ? undefined : receipt;
          part.wireId = group.id; updateRecord(part.r);
        }
      }
    } finally { running = false; scheduleBatch(0); }
  }
  function mount(node,source,article = false) {
    const host = document.createElement('div');
    host.className = 'xct-post-translation';
    host.lang = XCTI18n.uiLanguage;
    if (article) node.setAttribute('data-xct-article-block','');
    host.hidden = true;
    const root = host.attachShadow({mode:'open'});
    root.innerHTML = `<style>
      :host{display:block;margin:8px 0 4px;color:inherit}:host([hidden]),[hidden]{display:none!important}
      section{border-top:1px solid color-mix(in srgb,currentColor 22%,transparent);padding-top:6px}
      header{display:flex;align-items:center;gap:8px;min-height:20px;font:12px/1.5 system-ui;color:inherit}
      header span{opacity:.8}
      .ai-guide{position:relative;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:3px;border:0;border-radius:5px}
      .ai-guide:hover,.ai-guide:focus-visible{background:color-mix(in srgb,currentColor 12%,transparent)}
      .ai-guide:focus-visible{outline:2px solid currentColor;outline-offset:2px}
      .ai-guide svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
      .ai-guide .guide-tip{display:none;position:absolute;z-index:2;bottom:calc(100% + 4px);left:0;width:max-content;max-width:220px;background:Canvas;color:CanvasText;border:1px solid currentColor;border-radius:5px;padding:5px 8px;opacity:1}
      .ai-guide:is(:hover,:focus-visible) .guide-tip{display:block}:host([data-busy=true]) header::before{content:"";width:8px;height:8px;box-sizing:border-box;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:turn 1.2s linear infinite}
      @keyframes turn{to{transform:rotate(1turn)}}@media(prefers-reduced-motion:reduce){:host([data-busy=true]) header::before{animation:none}}
      button{background:transparent;color:inherit;border:1px solid currentColor;border-radius:12px;padding:2px 8px;font:inherit;cursor:pointer}
      p{margin:3px 0 0;white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}
      @media(prefers-reduced-motion:no-preference){:host([data-busy=false]) p:not(:empty){animation:appear .18s ease-out}@keyframes appear{from{opacity:.5}to{opacity:1}}}
    </style><section><header><span role="status"></span><button hidden></button><button hidden></button></header><p dir="auto"></p></section>`;
    root.querySelector('section').setAttribute('aria-label',t(article ? 'articleTranslation' : 'postTranslation'));
    const [retry,toggle] = root.querySelectorAll('button');
    const guide = document.createElement('button');
    guide.type = 'button';guide.className = 'ai-guide';
    guide.setAttribute('aria-label',t('aiGuide'));
    guide.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="3"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3M8 15l2-6 2 6m-3-2h2m4-4v6"/></svg><span class="guide-tip"></span>';
    guide.querySelector('span').textContent = t('aiGuide');
    guide.onclick = () => { chrome.runtime.sendMessage({type:'XCT_OPEN_GUIDE'}).catch(()=>{}); };
    root.querySelector('header').append(guide);
    const r = {node,source,host,language,article,scene:article ? 'article' : 'post',engine:article ? articleEngine || engine : engine,marked:node.lang,retry,toggle,label:root.querySelector('span'),body:root.querySelector('p')};
    host.addEventListener('click',e=>{
      e.stopPropagation();e.preventDefault();
      if (e.composedPath().some(el => el instanceof Element && root.contains(el) && el.matches('button,a,input,select,textarea,[role="button"],[role="link"]'))) return;
      const shadowSel = typeof root.getSelection === 'function' ? root.getSelection() : null;
      if (shadowSel && !shadowSel.isCollapsed && shadowSel.toString()) return;
      const winSel = getSelection();
      if (winSel && !winSel.isCollapsed && winSel.toString()) return;
      if (!r.node.isConnected) return;
      r.node.dispatchEvent(new MouseEvent('click', {
        bubbles: true, cancelable: true, composed: true,
        view: e.view, detail: e.detail,
        screenX: e.screenX, screenY: e.screenY,
        clientX: e.clientX, clientY: e.clientY,
        ctrlKey: e.ctrlKey, altKey: e.altKey, shiftKey: e.shiftKey, metaKey: e.metaKey,
        button: e.button, buttons: e.buttons,
      }));
    });
    retry.onclick = () => enqueue(r);
    toggle.onclick = () => {r.original = !r.original;render(r);};
    node.after(host); records.set(node,r); enqueue(r);
  }
  function readArticleBlock(node) {
    if (!enabled || !articleDetail() || !articleNodes.has(node) || !visible(node)) return;
    const record = records.get(node);
    if (record) { if (record.deferred) enqueue(record); return; }
    const source = sourceText(node);
    if (source && /\p{L}/u.test(source)) mount(node,source,true);
  }
  const articleObserver = new IntersectionObserver(entries => {
    if (stopped || !ready) return;
    for (const entry of entries) if (entry.isIntersecting) readArticleBlock(entry.target);
  }, {rootMargin:'0px',threshold:0});
  function discoverArticles() {
    if (articlePath !== location.pathname) { articlePath = location.pathname; articlesDirty = true; }
    if (!articlesDirty) return;
    articlesDirty = false;
    const candidates = new Set();
    if (enabled && articleDetail()) {
      XCTDom.findArticleBlocks(document).forEach(block => {
        // Media/embed sections can contain captions or nested posts. Only
        // direct textual Draft blocks own article translation, never parents.
        if (!block.matches('div,li,h1,h2,h3,h4,h5,h6,blockquote') ||
            block.parentElement.closest('[data-block="true"]')) return;
        const node = block.querySelector(':scope > .public-DraftStyleDefault-block');
        if (node) candidates.add(node);
      });
    }
    for (const node of articleNodes) {
      if (candidates.has(node)) continue;
      articleObserver.unobserve(node); articleNodes.delete(node);
      const record = records.get(node); if (record) remove(record);
    }
    for (const node of candidates) {
      if (articleNodes.has(node)) continue;
      articleNodes.add(node); articleObserver.observe(node);
    }
  }
  const paragraphMap = new WeakMap();
  function readLongPostParagraph(p) {
    if (!p || !current(p) || !p.translatable) return;
    if (!visible(p.node, 120)) { p.deferred = true; return; }
    if (p.started && !p.deferred) return;
    p.started = true;
    enqueue(p);
  }
  const paragraphObserver = new IntersectionObserver(entries => {
    if (stopped || !ready) return;
    for (const entry of entries) {
      if (entry.isIntersecting) readLongPostParagraph(paragraphMap.get(entry.target));
    }
  }, {rootMargin:'120px 0px', threshold:0});
  function mountLongPost(node, source, paragraphs) {
    const host = document.createElement('div');
    host.className = 'xct-post-translation xct-long-post';
    host.lang = XCTI18n.uiLanguage;
    host.hidden = true;
    const root = host.attachShadow({mode:'open'});
    root.innerHTML = `<style>
      :host{display:block;color:inherit}:host([hidden]),[hidden]{display:none!important}
      .xct-para + .xct-para{margin-top:14px}
      .xct-para-source{white-space:pre-wrap;overflow-wrap:anywhere}
      .xct-para-source a{color:#1d9bf0;text-decoration:none}
      .xct-para-source a:hover{text-decoration:underline}
      .xct-para-source img{height:1.2em;width:1.2em;vertical-align:-0.2em;display:inline}
      .xct-para-trans{margin-top:6px;padding:2px 0 2px 10px;border-left:2px solid color-mix(in srgb,currentColor 24%,transparent)}
      header{display:flex;align-items:center;gap:8px;min-height:20px;font:12px/1.5 system-ui;color:inherit}
      header span{opacity:.8}
      .ai-guide{position:relative;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:3px;border:0;border-radius:5px}
      .ai-guide:hover,.ai-guide:focus-visible{background:color-mix(in srgb,currentColor 12%,transparent)}
      .ai-guide:focus-visible{outline:2px solid currentColor;outline-offset:2px}
      .ai-guide svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
      .ai-guide .guide-tip{display:none;position:absolute;z-index:2;bottom:calc(100% + 4px);left:0;width:max-content;max-width:220px;background:Canvas;color:CanvasText;border:1px solid currentColor;border-radius:5px;padding:5px 8px;opacity:1}
      .ai-guide:is(:hover,:focus-visible) .guide-tip{display:block}
      [data-busy=true] header::before{content:"";width:8px;height:8px;box-sizing:border-box;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:turn 1.2s linear infinite}
      @keyframes turn{to{transform:rotate(1turn)}}@media(prefers-reduced-motion:reduce){[data-busy=true] header::before{animation:none}}
      button{background:transparent;color:inherit;border:1px solid currentColor;border-radius:12px;padding:2px 8px;font:inherit;cursor:pointer}
      p{margin:3px 0 0;white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}
      @media(prefers-reduced-motion:no-preference){[data-busy=false] p:not(:empty){animation:appear .18s ease-out}@keyframes appear{from{opacity:.5}to{opacity:1}}}
    </style>`;
    const parent = {node, source, host, language, longPost:true, marked:node.lang, paragraphs:[]};
    const paraEngine = articleEngine || engine;
    paragraphs.forEach((item, index) => {
      const paraEl = document.createElement('div');
      paraEl.className = 'xct-para';
      const sourceEl = document.createElement('div');
      sourceEl.className = 'xct-para-source';
      sourceEl.lang = node.lang || 'und';
      sourceEl.setAttribute('dir', 'auto');
      for (const n of item.nodes) sourceEl.append(n);
      const sectionEl = document.createElement('section');
      sectionEl.className = 'xct-para-trans';
      sectionEl.setAttribute('aria-label', t('articleTranslation'));
      const header = document.createElement('header');
      const label = document.createElement('span');
      label.setAttribute('role', 'status');
      const retry = document.createElement('button');
      retry.hidden = true;
      const toggle = document.createElement('button');
      toggle.hidden = true;
      header.append(label, retry, toggle);
      if (index === 0) {
        const guide = document.createElement('button');
        guide.type = 'button'; guide.className = 'ai-guide';
        guide.setAttribute('aria-label', t('aiGuide'));
        guide.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="3"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3M8 15l2-6 2 6m-3-2h2m4-4v6"/></svg><span class="guide-tip"></span>';
        guide.querySelector('span').textContent = t('aiGuide');
        guide.onclick = () => { chrome.runtime.sendMessage({type:'XCT_OPEN_GUIDE'}).catch(()=>{}); };
        header.append(guide);
      } else {
        header.hidden = true;
      }
      const body = document.createElement('p');
      body.setAttribute('dir', 'auto');
      sectionEl.append(header, body);
      paraEl.append(sourceEl, sectionEl);
      root.append(paraEl);
      const translatable = /\p{L}/u.test(item.source);
      if (!translatable) sectionEl.hidden = true;
      const p = {isParagraph:true, parent, index, node:paraEl, sourceEl, header, source:item.source, host:sectionEl, language, article:true, scene:'article', engine:paraEngine, marked:node.lang, retry, toggle, label, body, translatable};
      retry.onclick = () => enqueue(p);
      toggle.onclick = () => { p.original = !p.original; render(p); };
      parent.paragraphs.push(p);
      paragraphMap.set(paraEl, p);
    });
    host.addEventListener('click', e => {
      const path = e.composedPath();
      if (path.some(el => el instanceof Element && root.contains(el) && el.matches('a'))) {
        e.stopPropagation();
        return;
      }
      e.stopPropagation(); e.preventDefault();
      if (path.some(el => el instanceof Element && root.contains(el) && el.matches('button,input,select,textarea,[role="button"],[role="link"]'))) return;
      const shadowSel = typeof root.getSelection === 'function' ? root.getSelection() : null;
      if (shadowSel && !shadowSel.isCollapsed && shadowSel.toString()) return;
      const winSel = getSelection();
      if (winSel && !winSel.isCollapsed && winSel.toString()) return;
      if (!parent.node.isConnected) return;
      parent.node.dispatchEvent(new MouseEvent('click', {
        bubbles: true, cancelable: true, composed: true,
        view: e.view, detail: e.detail,
        screenX: e.screenX, screenY: e.screenY,
        clientX: e.clientX, clientY: e.clientY,
        ctrlKey: e.ctrlKey, altKey: e.altKey, shiftKey: e.shiftKey, metaKey: e.metaKey,
        button: e.button, buttons: e.buttons,
      }));
    });
    node.after(host); records.set(node, parent);
    activateLongPost(parent);
  }
  async function activateLongPost(parent) {
    if (skipNativeLanguage && await XCTI18n.matchesLanguage(parent.source, parent.language, parent.node.lang)) {
      if (current(parent)) {
        parent.host.hidden = true;
        parent.node.removeAttribute('data-xct-original-hidden');
      }
      return;
    }
    if (!current(parent)) return;
    try {
      const cs = getComputedStyle(parent.node);
      if (cs.font) parent.host.style.font = cs.font;
    } catch {}
    parent.node.setAttribute('data-xct-original-hidden', '');
    parent.host.hidden = false;
    for (const p of parent.paragraphs) {
      if (!p.translatable) continue;
      paragraphObserver.observe(p.node);
      if (visible(p.node, 120)) readLongPostParagraph(p);
    }
  }
  function scan() {
    if (stopped || !ready) return;
    if (!service.available()) {stop();return;}
    discoverArticles();
    for (const r of records.values()) {
      if (!current(r)) {remove(r);if (r.article) readArticleBlock(r.node);}
      else if (r.longPost) { for (const p of r.paragraphs) if (p.deferred) readLongPostParagraph(p); }
      else if (r.article && r.deferred) readArticleBlock(r.node);
    }
    if (!enabled || inChat()) return;
    const postNodes = XCTDom.findPostTexts(document);
    XCTDom.checkPostsHealth(postNodes.length);
    postNodes.forEach(node=>{
      if (records.has(node)) return;
      const box = node.getBoundingClientRect();
      if (!box.width || !box.height || box.bottom < 0 || box.top > innerHeight) return;
      const source = sourceText(node);
      if (source && /\p{L}/u.test(source)) {
        const paragraphs = extractParagraphs(node);
        if (paragraphs) mountLongPost(node,source,paragraphs);
        else mount(node,source);
      }
    });
  }
  function schedule() {
    if (!stopped && !scanning) scanning = setTimeout(()=>{scanning=null;scan();},180);
  }
  function onSettings(changes,area) {
    if (area !== 'local') return;
    if (changes.postDisplayMode) {mode=changes.postDisplayMode.newValue;for (const r of records.values()) render(r);}
    if (changes.skipNativeLanguage) skipNativeLanguage = changes.skipNativeLanguage.newValue !== false;
    if (changes.postsEnabled) enabled = changes.postsEnabled.newValue !== false;
    if (changes.incomingLanguage) language = changes.incomingLanguage.newValue || readingLanguage;
    if (changes.postEngine) {engine=changes.postEngine.newValue || {kind:'google'};cache.clear();}
    if (changes.articleEngine) {articleEngine=changes.articleEngine.newValue || null;cache.clear();}
    if (changes.skipNativeLanguage || changes.postsEnabled || changes.incomingLanguage || changes.postEngine || changes.articleEngine) {
      clear(); articlesDirty = true;
      for (const node of articleNodes) articleObserver.unobserve(node);
      articleNodes.clear(); schedule();
    }
  }
  const observer = new MutationObserver(() => {articlesDirty = true;schedule();});
  function stop() {
    stopped=true;clearTimeout(scanning);clearTimeout(collecting);observer.disconnect();articleObserver.disconnect();paragraphObserver.disconnect();articleNodes.clear();
    removeEventListener('scroll',schedule,true);removeEventListener('resize',schedule);
    try {chrome.storage.onChanged.removeListener(onSettings);} catch {}
    clear();
  }
  globalThis.xctPostTranslations = {stop};
  chrome.storage.onChanged.addListener(onSettings);
  chrome.storage.local.get(['postsEnabled','incomingLanguage','postEngine','articleEngine','postDisplayMode','skipNativeLanguage']).then(data=>{
    if (stopped) return;
    skipNativeLanguage=data.skipNativeLanguage !== false;
    articleEngine=data.articleEngine || null;
    enabled=data.postsEnabled !== false; language=data.incomingLanguage || readingLanguage;
    engine=data.postEngine || {kind:'google'};mode=data.postDisplayMode || 'both';ready=true;
    observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['lang']});
    addEventListener('scroll',schedule,true);addEventListener('resize',schedule); scan();
  }).catch(stop);
})();
