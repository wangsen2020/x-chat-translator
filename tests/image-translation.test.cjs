// Incremental test for image-worker.js: URL allowlist, ALL-CAPS normalization, 4-engine routing, and cache reuse.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const root = path.join(__dirname, '..');

(async () => {
  const storageData = { imageEngine: { kind: 'google' } };
  const calls = { fetch: [], ocr: 0, compose: 0, gemini: 0, ollama: 0, relay: 0 };
  const listeners = [];

  const context = {
    URL,
    URLSearchParams,
    AbortSignal,
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    setTimeout,
    clearTimeout,
    fetch: async (url) => {
      const s = String(url);
      calls.fetch.push(s);
      if (s.includes('pbs.twimg.com')) {
        return {
          ok: true,
          headers: { get: () => 'image/jpeg' },
          arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer,
        };
      }
      if (s.includes('translate.googleapis.com')) {
        const q = new URL(s).searchParams.get('q');
        return {
          ok: true,
          json: async () => [q.split('\n').map((line) => ['G:' + line])],
        };
      }
      throw new Error('Unexpected fetch: ' + s);
    },
    chrome: {
      runtime: {
        id: 'ext-id',
        getURL: (p) => 'chrome-extension://ext-id/' + p,
        onMessage: { addListener: (fn) => listeners.push(fn) },
        sendMessage: async (m) => {
          if (m.type === 'XCT_OCR_IMAGE') {
            calls.ocr++;
            return {
              ok: true,
              ocrEngine: 'paddleocr-v4',
              imageWidth: 800,
              imageHeight: 600,
              cleanedDataUrl: 'data:image/png;base64,clean',
              regions: [
                { text: 'HELLO WORLD', bbox: { x0: 0, y0: 0, x1: 100, y1: 20 } },
                { text: 'AI SAFETY REPORT', bbox: { x0: 0, y0: 30, x1: 100, y1: 50 } },
              ],
            };
          }
          if (m.type === 'XCT_COMPOSE_IMAGE') {
            calls.compose++;
            return { ok: true, composedDataUrl: 'data:image/png;base64,composed' };
          }
          return { ok: false };
        },
      },
      offscreen: { createDocument: async () => {} },
      storage: { local: { get: async () => ({ ...storageData }) } },
    },
    XCTGemini: {
      translateBatch: async ({ items }) => {
        calls.gemini++;
        return items.map((i) => ({ id: i.id, translation: 'GEM:' + i.text }));
      },
    },
    XCTOllama: {
      translate: async ({ items }) => {
        calls.ollama++;
        return items.map((i) => ({ id: i.id, translation: 'OL:' + i.text }));
      },
    },
    XCTRelayWorker: {
      translateBatch: async ({ items }) => {
        calls.relay++;
        return items.map((i) => ({ id: i.id, translation: 'RL:' + i.text }));
      },
    },
  };

  vm.runInNewContext(fs.readFileSync(path.join(root, 'relay-client.js'), 'utf8'), context);
  vm.runInNewContext(fs.readFileSync(path.join(root, 'image-worker.js'), 'utf8'), context);
  const w = context.XCTImageWorker;

  // 1. URL allowlist
  assert.equal(w.isAllowedImageUrl('https://pbs.twimg.com/media/abc.jpg?name=large'), true);
  assert.equal(w.isAllowedImageUrl('https://evil.example.com/a.jpg'), false);
  assert.equal(w.isAllowedImageUrl('http://pbs.twimg.com/media/abc.jpg'), false);

  // 2. ALL-CAPS normalization preserves short acronyms & alphanumeric codes
  assert.equal(w.normalizeAllCapsForTranslation('HELLO AI WORLD 2026'), 'Hello AI world 2026');
  assert.equal(w.normalizeAllCapsForTranslation('Mixed Case Text'), 'Mixed Case Text');

  // 3. Google default + cache hit
  const url = 'https://pbs.twimg.com/media/test1.jpg?name=large';
  const r1 = await w.translateImage(url, 'zh-CN');
  assert.equal(r1.translationEngine, 'google');
  assert.equal(r1.ocrEngine, 'paddleocr-v4');
  assert.equal(r1.fromCache, false);
  assert.equal(r1.regions[0].translatedText, 'G:Hello world');
  assert.equal(r1.regions[1].translatedText, 'G:AI safety report');

  const r1Cached = await w.translateImage(url, 'zh-CN');
  assert.equal(r1Cached.fromCache, true);
  assert.equal(calls.ocr, 1);

  // 4. Gemini / Ollama / Relay routing
  storageData.imageEngine = { kind: 'gemini', revision: 'rev1' };
  const rGem = await w.translateImage(url, 'zh-CN');
  assert.equal(rGem.translationEngine, 'gemini');
  assert.equal(rGem.regions[0].translatedText, 'GEM:Hello world');
  assert.equal(calls.gemini, 1);

  storageData.imageEngine = { kind: 'ollama', revision: 'rev2' };
  const rOl = await w.translateImage(url, 'zh-CN');
  assert.equal(rOl.translationEngine, 'ollama');
  assert.equal(rOl.regions[0].translatedText, 'OL:Hello world');
  assert.equal(calls.ollama, 1);

  storageData.imageEngine = { kind: 'relay', revision: 'rev3' };
  const rRl = await w.translateImage(url, 'zh-CN');
  assert.equal(rRl.translationEngine, 'relay');
  assert.equal(rRl.regions[0].translatedText, 'RL:Hello world');
  assert.equal(calls.relay, 1);

  // 5. Reject unauthorized senders
  const rejected = await new Promise((resolve) => {
    listeners[0]({ type: 'XCT_IMAGE_TRANSLATE', imageUrl: url, language: 'zh-CN' }, { id: 'other', url: 'https://evil.com/', frameId: 0, tab: { id: 1 } }, resolve);
  });
  assert.equal(rejected.ok, false);
  assert.equal(rejected.error, 'relayForbidden');

  // 6. Logo-adjacent text preservation anywhere on image
  const layout = await import('file://' + path.join(root, 'offscreen', 'text-layout.js').replace(/\\/g, '/'));
  // Exercise the actual fallback filter without loading models in this unit test.
  const offscreen = fs.readFileSync(path.join(root, 'offscreen', 'offscreen.js'), 'utf8');
  const filterSource = offscreen.slice(offscreen.indexOf('function extractCleanLineRegions('), offscreen.indexOf('function sampleRowColor('));
  const cleanLines = vm.runInNewContext('(' + filterSource + ')', {
    filterNoiseWords: layout.filterNoiseWords, splitLineByGaps: layout.splitLineByGaps,
    isLikelyCodeLine: layout.isLikelyCodeLine,
    PURE_NUMBER_OR_AMOUNT_RE: /^[\s$€£¥%+\-–—.,:/()0-9kKmMbB]+$/,
  });
  const banner = (text, confidence) => [{paragraphs:[{lines:[{text,confidence,bbox:{x0:40,y0:77,x1:567,y1:131},words:[]}]}]}];
  assert.equal(cleanLines(banner('HELLO WORLD',96),800,220)[0]?.text,'HELLO WORLD');
  assert.equal(cleanLines(banner('HELLO WORLD',54),800,220).length,0,'low-confidence banners remain excluded');
  assert.equal(cleanLines(banner('HACKEN',96),800,220).length,0,'single large brand-like text keeps conservative limits');
  const nonCornerBox = { x0: 680, y0: 250, x1: 820, y1: 280 };
  assert.equal(layout.isLikelyLogoOrBrandText('HACKEN', nonCornerBox, 1000, 600, { hasAdjacentGraphic: true }), true);
  assert.equal(layout.isLikelyLogoOrBrandText('Audited by', nonCornerBox, 1000, 600, { hasAdjacentGraphic: true }), true);
  assert.equal(layout.isLikelyLogoOrBrandText('Security Audit', { x0: 60, y0: 250, x1: 200, y1: 280 }, 1000, 600, { hasAdjacentGraphic: false }), false);
  assert.equal(layout.isLikelyLogoOrBrandText('December 2026', nonCornerBox, 1000, 600, { hasAdjacentGraphic: true }), false);
  assert.equal(layout.isLikelyLogoOrBrandText('Hybrid Signatures on Quip', nonCornerBox, 1000, 600, { hasAdjacentGraphic: true }), false);

  console.log('PASS: image-worker URL allowlist, ALL-CAPS normalization, Google default, Gemini/Ollama/Relay routing, cache reuse, sender guard, non-corner logo-adjacent text guard.');
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
