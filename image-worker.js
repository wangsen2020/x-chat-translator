// Local OCR image translation worker integrated with XTrans's unified 4-engine scene config.
(() => {
  const IMAGE_CACHE_MAX = 30;
  const FETCH_TIMEOUT_MS = 15000;
  const LANG_RE = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;
  const imageCache = new Map();

  const COMMON_ALLCAPS_WORDS = new Set([
    'IN', 'ON', 'AT', 'TO', 'OF', 'BY', 'OR', 'AS', 'IS', 'IT', 'BE', 'AN', 'NO', 'SO',
    'IF', 'WE', 'US', 'MY', 'DO', 'GO', 'UP', 'HE', 'ME',
    'THE', 'AND', 'FOR', 'NOT', 'BUT', 'ARE', 'WAS', 'ALL', 'ANY', 'CAN', 'DID', 'GET',
    'GOT', 'HAD', 'HAS', 'HER', 'HIS', 'HOW', 'ITS', 'LET', 'MAY', 'NEW', 'NOR', 'NOW',
    'OFF', 'OLD', 'ONE', 'OUR', 'OUT', 'OWN', 'PER', 'PUT', 'RUN', 'SAW', 'SAY', 'SEE',
    'SET', 'SHE', 'TOO', 'TOP', 'TWO', 'USE', 'WAY', 'WHO', 'WHY', 'YOU', 'YET'
  ]);

  function normalizeAllCapsForTranslation(text) {
    const s = String(text || '');
    if (!/[A-Z]/.test(s) || /[a-z]/.test(s)) return s;
    let atSentenceStart = true;
    return s.replace(/[A-Za-z0-9]+(?:'[A-Za-z0-9]+)*/g, (token, offset) => {
      if (offset > 0) {
        const prev = s[offset - 1];
        if (prev === '.' || prev === '!' || prev === '?' || prev === '\n') atSentenceStart = true;
      }
      if (/\d/.test(token)) { atSentenceStart = false; return token; }
      const [base, suffix] = token.split("'");
      if (base.length < 4 && !COMMON_ALLCAPS_WORDS.has(base)) {
        atSentenceStart = false;
        return token;
      }
      const lower = base.toLowerCase();
      const cased = atSentenceStart ? lower[0].toUpperCase() + lower.slice(1) : lower;
      atSentenceStart = false;
      return suffix ? `${cased}'${suffix.toLowerCase()}` : cased;
    });
  }

  function isAllowedImageUrl(raw) {
    try {
      const url = new URL(raw);
      return url.protocol === 'https:' && (url.hostname === 'pbs.twimg.com' || url.hostname.endsWith('.twimg.com'));
    } catch {
      return false;
    }
  }

  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  async function fetchImageAsDataUrl(imageUrl) {
    const res = await fetch(imageUrl, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), credentials: 'omit' });
    if (!res.ok) throw Error(`imageFetchFailed`);
    const contentType = res.headers.get('content-type') || 'image/jpeg';
    const buf = await res.arrayBuffer();
    return `data:${contentType};base64,${arrayBufferToBase64(buf)}`;
  }

  async function ensureOffscreenDocument() {
    const offscreenUrl = chrome.runtime.getURL('offscreen/offscreen.html');
    if (typeof chrome.runtime.getContexts === 'function') {
      const existing = await chrome.runtime.getContexts({
        contextTypes: ['OFFSCREEN_DOCUMENT'],
        documentUrls: [offscreenUrl],
      });
      if (existing.length > 0) return;
    }
    await chrome.offscreen.createDocument({
      url: 'offscreen/offscreen.html',
      reasons: ['WORKERS'],
      justification: 'Run local PP-OCRv4 / Tesseract OCR worker for X image translation',
    });
    await new Promise(r => setTimeout(r, 150));
  }

  async function translateWithGoogle(text, language) {
    const url = new URL('https://translate.googleapis.com/translate_a/single');
    url.searchParams.set('client', 'gtx');
    url.searchParams.set('sl', 'auto');
    url.searchParams.set('tl', language);
    url.searchParams.set('dt', 't');
    url.searchParams.set('q', text);
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw Error('serviceError');
    const data = await res.json();
    const out = Array.isArray(data?.[0]) ? data[0].map(part => (part?.[0] || '')).join('').trim() : '';
    if (!out) throw Error('emptyTranslation');
    return out;
  }

  function chunkItems(items, language) {
    const chunks = [];
    let current = [];
    for (const item of items) {
      const candidate = [...current, item];
      if (current.length && (candidate.length > 6 || (globalThis.XCTRelay && !XCTRelay.fits(candidate, language)))) {
        chunks.push(current);
        current = [item];
      } else {
        current = candidate;
      }
    }
    if (current.length) chunks.push(current);
    return chunks;
  }

  async function translateTexts(inputs, language, engine) {
    const kind = engine?.kind || 'google';
    if (kind === 'google') {
      const joined = inputs.join('\n');
      const batch = await translateWithGoogle(joined, language);
      const split = batch.split('\n');
      if (split.length === inputs.length) return split.map((s, i) => s.trim() || inputs[i]);
      const out = [];
      for (const text of inputs) out.push(await translateWithGoogle(text, language));
      return out;
    }

    const items = inputs.map((text, i) => ({ id: `img_${i}`, text: String(text || '').slice(0, 900) }));
    const chunks = chunkItems(items, language);
    const results = new Map();
    for (const chunk of chunks) {
      let fresh;
      if (kind === 'gemini') {
        fresh = await XCTGemini.translateBatch({ items: chunk, language, revision: engine.revision, scene: 'image' }, false);
      } else if (kind === 'ollama') {
        fresh = await XCTOllama.translate({ type: 'XCT_OLLAMA_BATCH', items: chunk, language, revision: engine.revision, scene: 'image' }, false);
      } else if (kind === 'relay') {
        fresh = await XCTRelayWorker.translateBatch({ items: chunk, language, revision: engine.revision, scene: 'image' });
      } else {
        throw Error('invalidTranslation');
      }
      for (const entry of fresh || []) {
        if (entry?.id && typeof entry.translation === 'string') results.set(entry.id, entry.translation.trim());
      }
    }
    return items.map((item, i) => results.get(item.id) || inputs[i]);
  }

  async function translateImage(imageUrl, language) {
    if (!isAllowedImageUrl(imageUrl)) throw Error('invalidTranslation');
    const lang = LANG_RE.test(language || '') ? language : 'zh-CN';
    const stored = await chrome.storage.local.get('imageEngine');
    const engine = stored.imageEngine || { kind: 'google' };
    const cacheKey = `${imageUrl}|${lang}|${engine.kind || 'google'}|${engine.revision || ''}`;
    if (imageCache.has(cacheKey)) {
      const hit = imageCache.get(cacheKey);
      imageCache.delete(cacheKey);
      imageCache.set(cacheKey, hit);
      return { ...hit, fromCache: true };
    }

    const dataUrl = await fetchImageAsDataUrl(imageUrl);
    await ensureOffscreenDocument();
    const ocrRes = await chrome.runtime.sendMessage({
      type: 'XCT_OCR_IMAGE',
      payload: { dataUrl },
    });
    if (!ocrRes || !ocrRes.ok || !Array.isArray(ocrRes.regions) || ocrRes.regions.length === 0) {
      throw Error('imgNoText');
    }

    const normalized = ocrRes.regions.map(r => normalizeAllCapsForTranslation(r.text));
    const translatedList = await translateTexts(normalized, lang, engine);
    const regions = ocrRes.regions.map((r, i) => ({
      ...r,
      translatedText: String(translatedList[i] || r.text).trim(),
    }));

    const composeRes = await chrome.runtime.sendMessage({
      type: 'XCT_COMPOSE_IMAGE',
      payload: { cleanedDataUrl: ocrRes.cleanedDataUrl, regions },
    });
    if (!composeRes || !composeRes.ok || !composeRes.composedDataUrl) {
      throw Error('imgFailed');
    }

    const finalResult = {
      usedEngine: 'local-ocr-overlay',
      translationEngine: engine.kind || 'google',
      ocrEngine: ocrRes.ocrEngine || 'tesseract',
      imageWidth: ocrRes.imageWidth,
      imageHeight: ocrRes.imageHeight,
      composedDataUrl: composeRes.composedDataUrl,
      cleanedDataUrl: ocrRes.cleanedDataUrl || '',
      regions,
      fromCache: false,
    };
    if (imageCache.size >= IMAGE_CACHE_MAX) {
      const oldest = imageCache.keys().next().value;
      if (oldest !== undefined) imageCache.delete(oldest);
    }
    imageCache.set(cacheKey, finalResult);
    return finalResult;
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type !== 'XCT_IMAGE_TRANSLATE') return false;
    const okSender = sender?.id === chrome.runtime.id && sender.tab && sender.url?.startsWith('https://x.com/') && sender.frameId === 0;
    if (!okSender) {
      sendResponse({ ok: false, error: 'relayForbidden' });
      return false;
    }
    translateImage(message.imageUrl, message.language)
      .then(result => sendResponse({ ok: true, result }))
      .catch(err => sendResponse({ ok: false, error: err?.message || 'imgFailed' }));
    return true;
  });

  globalThis.XCTImageWorker = {
    normalizeAllCapsForTranslation,
    isAllowedImageUrl,
    translateTexts,
    translateImage,
    clearCache: () => imageCache.clear(),
  };
})();
