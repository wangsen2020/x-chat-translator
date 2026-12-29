// Zero-dependency raw-CDP test for searchable language select (popup & Shadow DOM).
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
  return { ws, send, evalValue, close: () => ws.close() };
}

(async () => {
  const targetResp = await fetch(`${CDP_BASE}/json/new?about:blank`, { method: 'PUT' });
  const target = await targetResp.json();
  const cdp = await createClient(target.webSocketDebuggerUrl);
  try {
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 320,
      height: 520,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const popupHtml = fs.readFileSync(path.join(root, 'popup.html'), 'utf8')
      .replace(/<script[\s\S]*?<\/script>/g, '');
    await cdp.evalValue(`document.open(); document.write(${JSON.stringify(popupHtml)}); document.close();`);

    const zhCatalog = JSON.parse(fs.readFileSync(path.join(root, '_locales/zh_CN/messages.json'), 'utf8'));
    await cdp.evalValue(`(() => {
      const catalog = ${JSON.stringify(zhCatalog)};
      window.saved = {};
      window.listeners = [];
      window.chrome = {
        runtime: { id: 'fixture', openOptionsPage() {} },
        i18n: {
          getUILanguage: () => 'zh-CN',
          getMessage: (key) => catalog[key]?.message || '',
        },
        storage: {
          local: {
            get: async () => ({ incomingLanguage: 'bn', replyTargetLanguage: 'auto' }),
            set: async (values) => { Object.assign(window.saved, values); },
          },
          onChanged: {
            addListener: (fn) => window.listeners.push(fn),
            removeListener: () => {},
          },
        },
      };
    })()`);

    for (const file of ['i18n.js', 'language-select.js', 'popup.js']) {
      await cdp.evalValue(fs.readFileSync(path.join(root, file), 'utf8'));
    }
    await new Promise((r) => setTimeout(r, 80));

    // 1. Check stacked 2-line layout: label + ? on top line, full-width 30px select below, zero CSS gap.
    const metrics = await cdp.evalValue(`(() => {
      const groups = [...document.querySelectorAll('.field-group')];
      const triggers = [...document.querySelectorAll('.xct-ls-trigger')];
      const noGap = [...document.querySelectorAll('.toggle-row, .field-group, .field-head, .xct-ls, .xct-ls-trigger, .xct-ls-panel, .xct-ls-search-wrap, .xct-ls-list, .xct-ls-option')]
        .every(el => {
          const cs = getComputedStyle(el);
          return (cs.columnGap === 'normal' || cs.columnGap === '0px') && (cs.rowGap === 'normal' || cs.rowGap === '0px');
        });
      const toggleRects = [...document.querySelectorAll('.toggle-row')].map(row => {
        const span = row.querySelector('span').getBoundingClientRect();
        const sw = row.querySelector('.switch').getBoundingClientRect();
        return {
          switchWidth: Math.round(sw.width),
          switchHeight: Math.round(sw.height),
          switchAfterLabel: sw.left > span.right,
          switchRight: Math.round(sw.right),
        };
      });
      const groupRects = groups.map(group => {
        const head = group.querySelector('.field-head').getBoundingClientRect();
        const lbl = group.querySelector('.field-label').getBoundingClientRect();
        const tip = group.querySelector('.info-tip').getBoundingClientRect();
        const trig = group.querySelector('.xct-ls-trigger').getBoundingClientRect();
        const searchMarginRight = getComputedStyle(group.querySelector('.xct-ls-search')).marginRight;
        return {
          labelCenterY: lbl.top + lbl.height / 2,
          tipCenterY: tip.top + tip.height / 2,
          labelToTip: Math.round(tip.left - lbl.right),
          headToTrigger: Math.round(trig.top - head.bottom),
          triggerWidth: Math.round(trig.width),
          triggerRight: Math.round(trig.right),
          searchMarginRight,
        };
      });
      return {
        count: triggers.length,
        heights: triggers.map(el => Math.round(el.getBoundingClientRect().height)),
        fontSizes: triggers.map(el => getComputedStyle(el).fontSize),
        maxRight: Math.max(...groupRects.map(r => r.triggerRight)),
        innerWidth: window.innerWidth,
        noGap,
        toggleRects,
        groupRects,
        readingLabel: triggers[1].querySelector('.xct-ls-label').textContent,
        replyLabel: triggers[0].querySelector('.xct-ls-label').textContent,
      };
    })()`);
    assert.equal(metrics.count, 2);
    assert.deepEqual(metrics.heights, [30, 30]);
    assert.deepEqual(metrics.fontSizes, ['12px', '12px']);
    assert.ok(metrics.maxRight <= metrics.innerWidth, `overflow: ${metrics.maxRight} > ${metrics.innerWidth}`);
    assert.equal(metrics.noGap, true);
    assert.equal(metrics.toggleRects.length, 3);
    for (const tr of metrics.toggleRects) {
      assert.equal(tr.switchWidth, 36);
      assert.equal(tr.switchHeight, 20);
      assert.equal(tr.switchAfterLabel, true);
      assert.ok(Math.abs(tr.switchRight - metrics.groupRects[0].triggerRight) <= 1, `switch not right-aligned: ${tr.switchRight} vs ${metrics.groupRects[0].triggerRight}`);
    }
    assert.equal(metrics.groupRects.length, 2);
    for (const r of metrics.groupRects) {
      assert.ok(Math.abs(r.labelCenterY - r.tipCenterY) <= 2, `label/? not same line: ${r.labelCenterY} vs ${r.tipCenterY}`);
      assert.ok(Math.abs(r.labelToTip - 6) <= 1, `label->tip gap: ${r.labelToTip}px`);
      assert.ok(Math.abs(r.headToTrigger - 6) <= 1, `head->trigger gap: ${r.headToTrigger}px`);
      assert.ok(r.triggerWidth >= 280, `dropdown not full width: ${r.triggerWidth}px`);
      assert.equal(r.searchMarginRight, '0px');
    }
    assert.match(metrics.readingLabel, /孟加拉语/);
    assert.match(metrics.replyLabel, /跟随帖子/);

    // 2. Search by Chinese, English, diacritic-stripped native name, and code.
    const searchChecks = await cdp.evalValue(`(() => {
      const readingWrap = document.querySelector('#reading-language').closest('.xct-ls');
      const trigger = readingWrap.querySelector('.xct-ls-trigger');
      const input = readingWrap.querySelector('.xct-ls-search');
      const panel = readingWrap.querySelector('.xct-ls-panel');
      const list = readingWrap.querySelector('.xct-ls-list');

      const query = (q) => {
        input.value = q;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        return {
          items: [...list.querySelectorAll('.xct-ls-option')].map(b => b.textContent.replace('✓', '').trim()),
          empty: list.querySelector('.xct-ls-empty')?.textContent || '',
        };
      };

      trigger.click();
      const panelRect = panel.getBoundingClientRect();
      const searchHeight = Math.round(input.getBoundingClientRect().height);
      const byZh = query('越南');
      const byEn = query('vietnamese');
      const byNoAccent = query('tieng viet');
      const byCode = query('vi');
      const noMatch = query('zzzz-no-such-lang');

      // Select Vietnamese via Enter after searching.
      query('越南');
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));

      return {
        panelInsideViewport: panelRect.left >= 0 && panelRect.right <= window.innerWidth && panelRect.top >= 0 && panelRect.bottom <= window.innerHeight,
        searchHeight,
        byZhFirst: byZh.items[0],
        byEnHasVi: byEn.items.some(t => t.includes('越南语')),
        byNoAccentHasVi: byNoAccent.items.some(t => t.includes('Tiếng Việt')),
        byCodeFirst: byCode.items[0],
        noMatchEmpty: noMatch.empty,
        selectedValue: document.querySelector('#reading-language').value,
        savedIncoming: window.saved.incomingLanguage,
        triggerAfter: trigger.querySelector('.xct-ls-label').textContent,
        panelHiddenAfter: panel.hidden,
      };
    })()`);
    assert.equal(searchChecks.panelInsideViewport, true);
    assert.equal(searchChecks.searchHeight, 30);
    assert.match(searchChecks.byZhFirst, /越南语/);
    assert.equal(searchChecks.byEnHasVi, true);
    assert.equal(searchChecks.byNoAccentHasVi, true);
    assert.match(searchChecks.byCodeFirst, /越南语/);
    assert.equal(searchChecks.noMatchEmpty, '无匹配语言');
    assert.equal(searchChecks.selectedValue, 'vi');
    assert.equal(searchChecks.savedIncoming, 'vi');
    assert.match(searchChecks.triggerAfter, /越南语/);
    assert.equal(searchChecks.panelHiddenAfter, true);

    // 3. Escape cancels without changing value; programmatic value/disabled/option text syncs.
    const syncChecks = await cdp.evalValue(`(() => {
      const replySelect = document.querySelector('#reply-language');
      const wrap = replySelect.closest('.xct-ls');
      const trigger = wrap.querySelector('.xct-ls-trigger');
      const input = wrap.querySelector('.xct-ls-search');
      const panel = wrap.querySelector('.xct-ls-panel');

      trigger.click();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      const afterEsc = { val: replySelect.value, hidden: panel.hidden };

      replySelect.value = 'fr';
      const afterVal = trigger.querySelector('.xct-ls-label').textContent;

      replySelect.options[0].textContent = '跟随帖子 · 英语';
      replySelect.value = 'auto';
      const afterOptText = trigger.querySelector('.xct-ls-label').textContent;

      replySelect.disabled = true;
      const afterDisabled = trigger.disabled;
      replySelect.disabled = false;

      return { afterEsc, afterVal, afterOptText, afterDisabled };
    })()`);
    assert.deepEqual(syncChecks.afterEsc, { val: 'auto', hidden: true });
    assert.match(syncChecks.afterVal, /法语/);
    assert.equal(syncChecks.afterOptText, '跟随帖子 · 英语');
    assert.equal(syncChecks.afterDisabled, true);

    // 4. Shadow DOM host (simulating replies.js header flex row).
    const shadowCheck = await cdp.evalValue(`(() => {
      const host = document.createElement('div');
      document.body.appendChild(host);
      const sr = host.attachShadow({ mode: 'open' });
      sr.innerHTML = '<label style="display:flex;align-items:center"><span>目标</span><select class="target-select"></select></label>';
      const sel = sr.querySelector('select');
      sel.replaceChildren(new Option('自动', 'auto'), ...window.XCTI18n.languageOptions.map(([c, n]) => new Option(n, c)));
      window.XCTLanguageSelect.enhance(sel, { flex: true });
      const trigger = sr.querySelector('.xct-ls-trigger');
      const input = sr.querySelector('.xct-ls-search');
      trigger.click();
      input.value = 'japanese';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      return {
        value: sel.value,
        label: trigger.querySelector('.xct-ls-label').textContent,
        height: Math.round(trigger.getBoundingClientRect().height),
        hasStyleInShadow: Boolean(sr.querySelector('style[data-xct-lang-select]')),
      };
    })()`);
    assert.equal(shadowCheck.value, 'ja');
    assert.match(shadowCheck.label, /日语/);
    assert.equal(shadowCheck.height, 30);
    assert.equal(shadowCheck.hasStyleInShadow, true);

    // 5. Verify English locale short labels keep single-line rows & exact 10px spacing.
    const enCatalog = JSON.parse(fs.readFileSync(path.join(root, '_locales/en/messages.json'), 'utf8'));
    await cdp.send('Page.navigate', { url: 'about:blank' });
    await new Promise((r) => setTimeout(r, 80));
    await cdp.evalValue(`document.open(); document.write(${JSON.stringify(popupHtml)}); document.close();`);
    await cdp.evalValue(`(() => {
      const catalog = ${JSON.stringify(enCatalog)};
      window.chrome = {
        runtime: { id: 'fixture', openOptionsPage() {} },
        i18n: {
          getUILanguage: () => 'en',
          getMessage: (key) => catalog[key]?.message || '',
        },
        storage: {
          local: {
            get: async () => ({ incomingLanguage: 'zh-CN', replyTargetLanguage: 'auto' }),
            set: async () => {},
          },
          onChanged: { addListener() {}, removeListener() {} },
        },
      };
    })()`);
    for (const file of ['i18n.js', 'language-select.js', 'popup.js']) {
      await cdp.evalValue(fs.readFileSync(path.join(root, file), 'utf8'));
    }
    await new Promise((r) => setTimeout(r, 80));
    const enMetrics = await cdp.evalValue(`(() => {
      return [...document.querySelectorAll('.field-group')].map(group => {
        const head = group.querySelector('.field-head').getBoundingClientRect();
        const lbl = group.querySelector('.field-label').getBoundingClientRect();
        const tip = group.querySelector('.info-tip').getBoundingClientRect();
        const trig = group.querySelector('.xct-ls-trigger').getBoundingClientRect();
        return {
          text: group.querySelector('.field-label').textContent,
          labelCenterY: lbl.top + lbl.height / 2,
          tipCenterY: tip.top + tip.height / 2,
          labelToTip: Math.round(tip.left - lbl.right),
          headToTrigger: Math.round(trig.top - head.bottom),
          triggerWidth: Math.round(trig.width),
          triggerRight: Math.round(trig.right),
        };
      });
    })()`);
    for (const r of enMetrics) {
      assert.ok(Math.abs(r.labelCenterY - r.tipCenterY) <= 2, `EN label/? not same line: ${r.text}`);
      assert.ok(Math.abs(r.labelToTip - 6) <= 1, `EN label->tip gap: ${r.labelToTip}px`);
      assert.ok(Math.abs(r.headToTrigger - 6) <= 1, `EN head->trigger gap: ${r.headToTrigger}px`);
      assert.ok(r.triggerWidth >= 280, `EN dropdown not full width: ${r.triggerWidth}px`);
      assert.ok(r.triggerRight <= 320, `EN overflow: ${r.triggerRight}`);
    }

    console.log('PASS: searchable language select (stacked 2-line layout, ? right after label, full-width 30px select, zero gap, zh/en/accentless/code search, Enter/Escape/Arrow keys, empty state, descriptor/DOM sync, Shadow DOM).');
  } finally {
    cdp.close();
    await fetch(`${CDP_BASE}/json/close/${target.id}`).catch(() => {});
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
