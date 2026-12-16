const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');

(async () => {
  let browser, owned = false;
  try {
    browser = await chromium.connectOverCDP(process.env.CDP_URL || 'http://127.0.0.1:9222');
  } catch {
    browser = await chromium.launch({ headless: true });
    owned = true;
  }
  const page = owned ? await browser.newPage() : await browser.contexts()[0].newPage();
  try {
    await page.setContent(`
      <article role="none">
        <div><div dir="auto">Author</div></div>
        <div dir="auto" lang="en"><span id="x-text"><span>Hello world</span></span></div>
        <div data-slot="embedded-tweet-frame">
          <article>
            <div dir="auto" lang="en"><span>Quoted text</span></div>
          </article>
        </div>
      </article>
    `);
    await page.evaluate(() => {
      window.calls = [];
      window.settingsListeners = [];
      window.chrome = {
        runtime: { sendMessage: async () => ({}) },
        storage: {
          local: { get: async () => ({ incomingLanguage: 'zh-CN' }) },
          onChanged: {
            addListener: fn => settingsListeners.push(fn),
            removeListener: fn => settingsListeners.splice(settingsListeners.indexOf(fn), 1),
          },
        },
      };
      window.xctTranslationService = {
        available: () => true,
        languages: [['zh-CN', '简体中文']],
        translate: async (source, language) => {
          calls.push({ source, language });
          return `${language}: ${source}`;
        },
      };
      window.changeSettings = changes => settingsListeners.forEach(fn => fn(changes, 'local'));
    });
    await page.addScriptTag({ path: path.join(__dirname, '..', 'dom-adapter.js') });
    await page.addScriptTag({ path: path.join(__dirname, '..', 'i18n.js') });
    await page.addScriptTag({ path: path.join(__dirname, '..', 'posts.js') });
    await page.addStyleTag({ path: path.join(__dirname, '..', 'posts.css') });

    const notes = page.locator('.xct-post-translation');
    await page.waitForFunction(() => {
      const list = [...document.querySelectorAll('.xct-post-translation')];
      return list.length === 2 && list.every(el => el.shadowRoot?.querySelector('p')?.textContent.includes('zh-CN:'));
    });

    assert.equal(await notes.count(), 2);
    const translated = await page.evaluate(() =>
      [...document.querySelectorAll('.xct-post-translation')].map(el => el.shadowRoot.querySelector('p').textContent)
    );
    assert.deepEqual(translated, ['zh-CN: Hello world', 'zh-CN: Quoted text']);
    assert.deepEqual(await page.evaluate(() => calls.map(c => c.source)), ['Hello world', 'Quoted text']);
    assert.equal(await page.evaluate(() => document.querySelectorAll('div[dir="auto"]:not([lang]) + .xct-post-translation').length), 0);

    await page.evaluate(() => changeSettings({ postDisplayMode: { newValue: 'replace' } }));
    await notes.first().getByRole('button', { name: 'Show original' }).waitFor({ state: 'visible' });
    assert.equal(await page.locator('article div[dir="auto"][lang]').first().isVisible(), false);
    assert.equal(await page.locator('article div[dir="auto"][lang]').nth(1).isVisible(), false);

    await page.evaluate(() => xctPostTranslations.stop());
    console.log('PASS: redesigned X DOM translates main post and quote, skips author, hides original in replace mode');
  } finally {
    await page.close();
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
