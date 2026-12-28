// Long-post paragraph-by-paragraph translation acceptance test (raw CDP, zero dependencies).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const CDP_BASE = process.env.CDP_URL || 'http://127.0.0.1:9222';
const root = path.join(__dirname, '..');

async function createClient(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  let seq = 0;
  const pending = new Map();
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evalValue = async (expression) => {
    const res = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'Eval failed');
    }
    return res.result?.value;
  };
  const waitFor = async (predicateExpr, timeoutMs = 6000) => {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const ok = await evalValue(`Boolean(${predicateExpr})`);
      if (ok) return;
      await new Promise((r) => setTimeout(r, 80));
    }
    throw new Error(`Timed out waiting for: ${predicateExpr}`);
  };
  return { ws, send, evalValue, waitFor, close: () => ws.close() };
}

(async () => {
  const targetResp = await fetch(`${CDP_BASE}/json/new?about:blank`, { method: 'PUT' });
  const target = await targetResp.json();
  const cdp = await createClient(target.webSocketDebuggerUrl);
  try {
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1000,
      height: 600,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const fixtureHtml = `<!doctype html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { margin: 0; padding: 20px; background: #000; color: #e7e9ea; font: 16px/1.5 system-ui; }
            article { max-width: 620px; margin: 0 auto 30px; padding: 12px; border: 1px solid #333; }
            [data-testid="tweetText"] { white-space: pre-wrap; font: 17px/24px system-ui; }
          </style>
        </head>
        <body>
          <article data-testid="tweet" id="short-post">
            <div data-testid="tweetText" lang="en">Hello short world.</div>
          </article>
          <article data-testid="tweet" id="long-post">
            <div data-testid="tweetText" lang="en"><span>First paragraph explains the urgent moment for AI systems today and why clear guidelines matter for everyone building software right now.\n\nSecond paragraph links to <a href="https://example.com/report">the report</a> and includes an emoji <img alt="🚀" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'/%3E"> plus enough context to clearly stay above the paragraph threshold.\n\nThird paragraph keeps adding details about international coordination, common safety evaluations, and transparent reporting across major labs.\n\nFourth paragraph focuses on practical oversight mechanisms that avoid slowing down beneficial research while preventing severe misuse.\n\nFifth paragraph talks about open collaboration with researchers, policymakers, and civil society groups worldwide.\n\nSixth paragraph concludes with a clear summary of next steps and commitments for the coming year.</span></div>
          </article>
        </body>
      </html>`;

    await cdp.evalValue(`document.open(); document.write(${JSON.stringify(fixtureHtml)}); document.close();`);

    await cdp.evalValue(`(() => {
      window.calls = [];
      window.settingsListeners = [];
      window.prefs = { incomingLanguage: 'zh-CN', skipNativeLanguage: false, postDisplayMode: 'both' };
      window.chrome = {
        runtime: { sendMessage: async () => ({}) },
        i18n: {
          getUILanguage: () => 'en',
          getMessage: () => '',
          detectLanguage: async (text) => ({
            isReliable: true,
            languages: [{ language: /[\\u4e00-\\u9fff]/.test(text) ? 'zh-CN' : 'en', percentage: 99 }],
          }),
        },
        storage: {
          local: { get: async () => ({ ...window.prefs }) },
          onChanged: {
            addListener: (fn) => window.settingsListeners.push(fn),
            removeListener: (fn) => {
              const i = window.settingsListeners.indexOf(fn);
              if (i >= 0) window.settingsListeners.splice(i, 1);
            },
          },
        },
      };
      window.changeSettings = (changes) => {
        for (const [k, v] of Object.entries(changes)) {
          window.prefs[k] = v.newValue;
        }
        for (const fn of window.settingsListeners) fn(changes, 'local');
      };
      window.xctTranslationService = {
        available: () => true,
        languages: [['zh-CN', '简体中文'], ['en', 'English']],
        translate: async (source, language, scene) => {
          window.calls.push({ source, language, scene });
          return '译：' + source;
        },
      };
    })()`);

    const css = fs.readFileSync(path.join(root, 'posts.css'), 'utf8');
    await cdp.evalValue(`(() => {
      const style = document.createElement('style');
      style.textContent = ${JSON.stringify(css)};
      document.head.appendChild(style);
    })()`);

    for (const file of ['dom-adapter.js', 'i18n.js', 'relay-client.js', 'posts.js']) {
      const code = fs.readFileSync(path.join(root, file), 'utf8');
      await cdp.evalValue(code);
    }

    // 1. Short post stays single-block with scene === 'post' and original visible.
    await cdp.waitFor(`document.querySelector('#short-post .xct-post-translation')?.shadowRoot?.querySelector('p')?.textContent.includes('Hello short world.')`);
    const shortCheck = await cdp.evalValue(`(() => {
      const tt = document.querySelector('#short-post [data-testid="tweetText"]');
      const host = document.querySelector('#short-post .xct-post-translation');
      return {
        isLong: host.classList.contains('xct-long-post'),
        originalHidden: tt.hasAttribute('data-xct-original-hidden'),
        callScene: window.calls.find(c => c.source.includes('Hello short world'))?.scene,
      };
    })()`);
    assert.equal(shortCheck.isLong, false);
    assert.equal(shortCheck.originalHidden, false);
    assert.equal(shortCheck.callScene, 'post');

    // 2. Long post renders interleaved paragraphs, hides original node, preserves links & emoji.
    await cdp.waitFor(`document.querySelector('#long-post .xct-long-post')?.shadowRoot?.querySelectorAll('.xct-para').length === 6`);
    await cdp.waitFor(`document.querySelector('#long-post .xct-long-post').shadowRoot.querySelector('.xct-para p').textContent.startsWith('译：')`);

    const longCheck = await cdp.evalValue(`(() => {
      const tt = document.querySelector('#long-post [data-testid="tweetText"]');
      const host = document.querySelector('#long-post .xct-long-post');
      const sr = host.shadowRoot;
      const paras = [...sr.querySelectorAll('.xct-para')];
      const link = sr.querySelector('.xct-para-source a');
      const img = sr.querySelector('.xct-para-source img');
      return {
        originalHidden: tt.hasAttribute('data-xct-original-hidden'),
        originalTextUnchanged: tt.textContent.includes('First paragraph') && tt.textContent.includes('Sixth paragraph'),
        hostHidden: host.hidden,
        paraCount: paras.length,
        hasLink: link?.getAttribute('href') === 'https://example.com/report' && link?.getAttribute('target') === '_blank',
        hasImg: img?.getAttribute('alt') === '🚀',
        articleCalls: window.calls.filter(c => c.scene === 'article').length,
        secondHeaderHidden: sr.querySelectorAll('.xct-para header')[1]?.hidden,
      };
    })()`);
    assert.equal(longCheck.originalHidden, true);
    assert.equal(longCheck.originalTextUnchanged, true);
    assert.equal(longCheck.hostHidden, false);
    assert.equal(longCheck.paraCount, 6);
    assert.equal(longCheck.hasLink, true);
    assert.equal(longCheck.hasImg, true);
    assert.ok(longCheck.articleCalls >= 1);
    assert.equal(longCheck.secondHeaderHidden, true);

    // 3. Verify lazy translation when far paragraphs are offscreen.
    await cdp.evalValue(`(() => {
      const host = document.querySelector('#long-post .xct-long-post');
      const sr = host.shadowRoot;
      // Inject spacer before last paragraph to confirm offscreen deferral on a fresh mount.
      window.calls.length = 0;
      window.xctPostTranslations.stop();
      const tt = document.querySelector('#long-post [data-testid="tweetText"]');
      const span = tt.firstElementChild;
      span.textContent = [
        'Alpha paragraph is visible at the top of the viewport with plenty of words so that the entire note tweet is well above the threshold length.',
        'Beta paragraph should be deferred when pushed far below the fold by styling on the container element and only requested after scrolling down.',
        'Gamma paragraph is also pushed far below the fold so we can prove lazy loading works for each paragraph individually rather than all at once.'
      ].join('\\n\\n');
      window.postTestSetup = true;
    })()`);
    // Re-mount posts.js with a tall line-height on host? Better: use real viewport height 320 and taller paragraph text.
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 420,
      height: 220,
      deviceScaleFactor: 1,
      mobile: false,
    });
    const postsCode = fs.readFileSync(path.join(root, 'posts.js'), 'utf8');
    await cdp.evalValue(postsCode);
    await cdp.waitFor(`document.querySelector('#long-post .xct-long-post')?.shadowRoot?.querySelectorAll('.xct-para').length === 3`);
    await cdp.waitFor(`window.calls.some(c => c.source.startsWith('Alpha paragraph'))`);
    await new Promise((r) => setTimeout(r, 350));
    const lazyBefore = await cdp.evalValue(`window.calls.filter(c => c.scene === 'article').map(c => c.source.slice(0, 10))`);
    assert.ok(lazyBefore.includes('Alpha para'));
    assert.equal(lazyBefore.includes('Gamma para'), false);

    // Scroll to Gamma paragraph and verify it triggers translation.
    await cdp.evalValue(`document.querySelector('#long-post .xct-long-post').shadowRoot.querySelectorAll('.xct-para')[2].scrollIntoView({ behavior: 'instant' })`);
    await cdp.waitFor(`window.calls.some(c => c.source.startsWith('Gamma paragraph'))`);

    // 4. Verify replace mode toggles individual paragraphs cleanly.
    await cdp.evalValue(`changeSettings({ postDisplayMode: { newValue: 'replace' } })`);
    await cdp.waitFor(`document.querySelector('#long-post .xct-long-post').shadowRoot.querySelector('.xct-para-source').hidden === true`);
    const replaceCheck = await cdp.evalValue(`(() => {
      const sr = document.querySelector('#long-post .xct-long-post').shadowRoot;
      const paras = [...sr.querySelectorAll('.xct-para')];
      const toggleBtn = paras[2].querySelectorAll('button')[1];
      toggleBtn.click();
      return {
        firstSourceHidden: paras[0].querySelector('.xct-para-source').hidden,
        thirdSourceHidden: paras[2].querySelector('.xct-para-source').hidden,
        thirdBodyHidden: paras[2].querySelector('p').hidden,
        thirdHeaderHidden: paras[2].querySelector('header').hidden,
      };
    })()`);
    assert.equal(replaceCheck.firstSourceHidden, true);
    assert.equal(replaceCheck.thirdSourceHidden, false);
    assert.equal(replaceCheck.thirdBodyHidden, true);
    assert.equal(replaceCheck.thirdHeaderHidden, false);

    // 5. Verify skipNativeLanguage keeps original visible and makes zero translation calls.
    await cdp.evalValue(`(() => {
      window.calls.length = 0;
      changeSettings({ incomingLanguage: { newValue: 'en' }, skipNativeLanguage: { newValue: true }, postDisplayMode: { newValue: 'both' } });
    })()`);
    await new Promise((r) => setTimeout(r, 400));
    const nativeSkip = await cdp.evalValue(`(() => {
      const tt = document.querySelector('#long-post [data-testid="tweetText"]');
      const host = document.querySelector('#long-post .xct-long-post');
      return {
        calls: window.calls.length,
        originalHidden: tt.hasAttribute('data-xct-original-hidden'),
        hostHidden: host?.hidden ?? true,
      };
    })()`);
    assert.equal(nativeSkip.calls, 0);
    assert.equal(nativeSkip.originalHidden, false);
    assert.equal(nativeSkip.hostHidden, true);

    // 6. Verify stop() restores original and removes host.
    await cdp.evalValue(`window.xctPostTranslations.stop()`);
    const cleaned = await cdp.evalValue(`({
      hosts: document.querySelectorAll('.xct-post-translation').length,
      hiddenOrig: document.querySelectorAll('[data-xct-original-hidden]').length,
    })`);
    assert.deepEqual(cleaned, { hosts: 0, hiddenOrig: 0 });

    console.log('PASS: long-post paragraph translation (short post unchanged, interleaved bilingual, links/emoji preserved, lazy scroll, per-paragraph replace toggle, native-language skip, clean stop).');
  } finally {
    cdp.close();
    await fetch(`${CDP_BASE}/json/close/${target.id}`).catch(() => {});
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
