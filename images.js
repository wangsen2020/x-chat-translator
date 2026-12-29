// Non-invasive hover image translator for X.com (local OCR + unified engine config).
(() => {
  if (globalThis.__xctImageTranslator) globalThis.__xctImageTranslator.stop();
  const { t, readingLanguage } = globalThis.XCTI18n || {};
  if (!t) return;

  let enabled = true;
  let targetLanguage = readingLanguage || 'zh-CN';
  let stopped = false;
  let activeImg = null;
  let hideTimer = null;
  let busy = false;
  let modalOpen = false;
  let modalCleanup = null;

  const ENGINE_LABELS = {
    google: 'Google',
    gemini: 'Gemini',
    ollama: 'Ollama',
    relay: 'AgentRelay',
  };

  function isTranslatableImage(img) {
    if (!img || img.tagName !== 'IMG') return false;
    const src = img.currentSrc || img.src || '';
    if (!src || src.startsWith('data:') || src.startsWith('blob:')) return false;
    if (src.includes('/profile_images/') || src.includes('/emoji/') || src.includes('/hashflags/')) return false;
    const isMedia = src.includes('pbs.twimg.com/media/') || src.includes('pbs.twimg.com/card_img/');
    if (!isMedia) return false;
    const r = img.getBoundingClientRect();
    const w = Math.max(r.width, img.naturalWidth || 0);
    const h = Math.max(r.height, img.naturalHeight || 0);
    return w >= 160 && h >= 120 && r.width >= 100 && r.height >= 80;
  }

  function pickBestImageUrl(img) {
    const srcset = String(img?.srcset || '').trim();
    if (srcset) {
      let best = '', bestW = -1;
      for (const entry of srcset.split(',')) {
        const parts = entry.trim().split(/\s+/);
        const match = parts[1]?.match(/^(\d+)w$/i);
        if (match && Number(match[1]) > bestW) { bestW = Number(match[1]); best = parts[0]; }
      }
      if (best) return best;
    }
    const raw = img?.currentSrc || img?.src || '';
    try {
      const url = new URL(raw);
      if (url.hostname === 'pbs.twimg.com' && url.pathname.startsWith('/media/')) {
        const name = url.searchParams.get('name');
        if (!name || ['small', 'medium', '360x360', '240x240', 'thumb'].includes(name)) {
          url.searchParams.set('name', 'large');
        }
        return url.toString();
      }
    } catch {}
    return raw;
  }

  const host = document.createElement('div');
  host.className = 'xct-image-ui';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    :host{position:fixed;inset:0;pointer-events:none;z-index:2147483640;font:12px/1.4 system-ui,"Microsoft YaHei",sans-serif;color:#e7e9ea}
    [hidden]{display:none!important}
    .fab{position:fixed;pointer-events:auto;box-sizing:border-box;display:inline-flex;align-items:center;height:30px;padding:0 10px;border:1px solid rgba(255,255,255,.22);border-radius:999px;background:rgba(15,20,25,.88);color:#fff;font:600 12px/28px system-ui,"Microsoft YaHei",sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.38);backdrop-filter:blur(6px);white-space:nowrap}
    .fab:hover:not(:disabled){background:#1d9bf0;border-color:#1d9bf0}
    .fab:disabled{opacity:.85;cursor:wait}
    .fab svg{width:14px;height:14px;flex:none;margin-inline-end:6px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .spin{width:12px;height:12px;flex:none;margin-inline-end:6px;box-sizing:border-box;border:2px solid rgba(255,255,255,.35);border-top-color:#fff;border-radius:50%;animation:xct-spin .8s linear infinite}
    @keyframes xct-spin{to{transform:rotate(1turn)}}
    @media(prefers-reduced-motion:reduce){.spin{animation:none}}
    .toast{position:fixed;pointer-events:auto;max-width:300px;padding:8px 10px;border-radius:8px;background:#181b1e;color:#fca5a5;border:1px solid #ef4444;box-shadow:0 6px 20px rgba(0,0,0,.45);display:flex;align-items:center}
    .toast span{flex:1 1 auto;min-width:0;margin-inline-end:10px}
    .toast button{flex:none;height:26px;padding:0 8px;border:1px solid rgba(255,255,255,.25);border-radius:6px;background:transparent;color:#fff;font:12px/24px system-ui;cursor:pointer;white-space:nowrap}
    .toast button:hover{background:rgba(255,255,255,.12)}
    .modal{position:fixed;pointer-events:auto;box-sizing:border-box;display:flex;flex-direction:column;border:1px solid #3c4146;border-radius:10px;background:#101214;color:#e7e9ea;box-shadow:0 12px 36px rgba(0,0,0,.6);overflow:hidden}
    .modal.fs{inset:0!important;width:100vw!important;height:100vh!important;border-radius:0;border:0}
    .m-head{display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border-bottom:1px solid #2e3338;background:#181b1e;flex:none}
    .m-title{flex:1 1 auto;min-width:0;margin-inline-end:10px;font-size:12px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .m-actions{display:flex;align-items:center;flex:none}
    .m-btn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;height:28px;min-width:28px;padding:0 8px;margin-inline-end:6px;border:1px solid #3c4146;border-radius:6px;background:#20252a;color:#e7e9ea;font:12px/26px system-ui,"Microsoft YaHei",sans-serif;cursor:pointer;white-space:nowrap}
    .m-btn:last-child{margin-inline-end:0}
    .m-btn:hover{border-color:#1d9bf0;color:#79c9ff}
    .m-btn.active{background:#1d9bf0;border-color:#1d9bf0;color:#fff}
    .m-btn.close{font-size:16px;padding:0 6px}
    .m-stage{position:relative;flex:1 1 auto;min-height:120px;overflow:hidden;background:#090b0d;cursor:grab;user-select:none}
    .m-stage.drag{cursor:grabbing}
    .m-stage img{position:absolute;top:0;left:0;transform-origin:0 0;max-width:none;max-height:none;display:block}
  </style>
  <button type="button" class="fab" hidden>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h10M10 5v3c0 5-2 8-5 10M7 12c1.5 2.5 3.5 4.5 6 6M14 19l4-10 4 10M15.5 16h5"/></svg>
    <span class="fab-label"></span>
  </button>
  <div class="toast" role="alert" hidden><span class="toast-msg"></span><button type="button" class="toast-close">×</button></div>
  <div class="modal" role="dialog" aria-modal="false" hidden>
    <div class="m-head">
      <span class="m-title"></span>
      <div class="m-actions">
        <button type="button" class="m-btn m-toggle"></button>
        <button type="button" class="m-btn m-copy"></button>
        <button type="button" class="m-btn m-dl"></button>
        <button type="button" class="m-btn m-zout" aria-label="Zoom out">-</button>
        <button type="button" class="m-btn m-zreset">100%</button>
        <button type="button" class="m-btn m-zin" aria-label="Zoom in">+</button>
        <button type="button" class="m-btn m-fs"></button>
        <button type="button" class="m-btn close m-close">×</button>
      </div>
    </div>
    <div class="m-stage"><img class="m-img" draggable="false" alt=""></div>
  </div>`;

  const fab = root.querySelector('.fab');
  const fabLabel = root.querySelector('.fab-label');
  const fabIcon = root.querySelector('.fab svg');
  const toast = root.querySelector('.toast');
  const toastMsg = root.querySelector('.toast-msg');
  const toastClose = root.querySelector('.toast-close');
  const modal = root.querySelector('.modal');
  const mTitle = root.querySelector('.m-title');
  const mToggle = root.querySelector('.m-toggle');
  const mCopy = root.querySelector('.m-copy');
  const mDl = root.querySelector('.m-dl');
  const mZout = root.querySelector('.m-zout');
  const mZreset = root.querySelector('.m-zreset');
  const mZin = root.querySelector('.m-zin');
  const mFs = root.querySelector('.m-fs');
  const mClose = root.querySelector('.m-close');
  const mStage = root.querySelector('.m-stage');
  const mImg = root.querySelector('.m-img');

  fabLabel.textContent = t('imgTranslateBtn');
  mToggle.textContent = t('imgToggleOriginal');
  mCopy.textContent = t('imgCopy');
  mDl.textContent = t('imgDownload');
  mZout.title = t('imgZoomOut');
  mZreset.title = t('imgZoomReset');
  mZin.title = t('imgZoomIn');
  mFs.textContent = t('imgFullscreen');
  mClose.setAttribute('aria-label', t('imgClose'));
  toastClose.setAttribute('aria-label', t('imgClose'));
  toastClose.onclick = () => { toast.hidden = true; };

  function setBusy(state) {
    busy = state;
    fab.disabled = state;
    const existingSpin = fab.querySelector('.spin');
    if (state) {
      fabIcon.style.display = 'none';
      if (!existingSpin) {
        const s = document.createElement('span');
        s.className = 'spin';
        fab.insertBefore(s, fabLabel);
      }
      fabLabel.textContent = t('imgTranslating');
    } else {
      existingSpin?.remove();
      fabIcon.style.display = '';
      fabLabel.textContent = t('imgTranslateBtn');
    }
  }

  function positionFab(img) {
    if (!img || !img.isConnected) { fab.hidden = true; return; }
    const r = img.getBoundingClientRect();
    if (r.width < 100 || r.height < 80 || r.bottom < 0 || r.top > window.innerHeight) { fab.hidden = true; return; }
    fab.hidden = false;
    const fw = Math.max(fab.offsetWidth || 88, 60);
    const left = Math.max(8, Math.min(window.innerWidth - fw - 8, r.right - fw - 8));
    const top = Math.max(8, Math.min(window.innerHeight - 38, r.top + 8));
    fab.style.left = Math.round(left) + 'px';
    fab.style.top = Math.round(top) + 'px';
  }

  function showToast(img, message) {
    const r = img?.getBoundingClientRect();
    toastMsg.textContent = message;
    toast.hidden = false;
    const left = r ? Math.max(8, Math.min(window.innerWidth - 310, r.right - 260)) : 16;
    const top = r ? Math.max(8, Math.min(window.innerHeight - 50, r.top + 44)) : 16;
    toast.style.left = Math.round(left) + 'px';
    toast.style.top = Math.round(top) + 'px';
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { toast.hidden = true; }, 4500);
  }

  function closeModal() {
    modalOpen = false;
    modal.hidden = true;
    modal.classList.remove('fs');
    if (typeof modalCleanup === 'function') { modalCleanup(); modalCleanup = null; }
  }

  function openModal(img, data) {
    closeModal();
    modalOpen = true;
    const ocrTag = data.ocrEngine === 'paddleocr-v4' ? 'PP-OCRv4' : 'Tesseract';
    const engTag = ENGINE_LABELS[data.translationEngine] || data.translationEngine || 'Google';
    mTitle.textContent = t('imgCompareTitle', [ocrTag, engTag]);
    const origUrl = pickBestImageUrl(img);
    const composedUrl = data.composedDataUrl || origUrl;
    let showOrig = false, isFs = false, scale = 1, tx = 0, ty = 0;

    const r = img.getBoundingClientRect();
    const natW = Number(data.imageWidth) || img.naturalWidth || r.width || 480;
    const natH = Number(data.imageHeight) || img.naturalHeight || r.height || 320;
    const aspect = natH / Math.max(1, natW);
    const maxW = Math.min(window.innerWidth - 32, Math.max(360, Math.min(620, r.width || 500)));
    let stageW = maxW, stageH = stageW * aspect;
    const maxH = window.innerHeight - 90;
    if (stageH > maxH) { stageH = maxH; stageW = stageH / aspect; }
    const popW = Math.max(320, Math.round(stageW));
    const popH = Math.round(stageH + 46);
    const left = Math.round(r.right + 12 + popW <= window.innerWidth - 8 ? r.right + 12 : Math.max(8, (window.innerWidth - popW) / 2));
    const top = Math.round(Math.max(8, Math.min(r.top, window.innerHeight - popH - 8)));

    modal.style.width = popW + 'px';
    modal.style.height = popH + 'px';
    modal.style.left = left + 'px';
    modal.style.top = top + 'px';
    mImg.src = composedUrl;
    mImg.style.width = Math.round(stageW) + 'px';
    mImg.style.height = Math.round(stageH) + 'px';
    mToggle.classList.remove('active');
    mFs.classList.remove('active');
    modal.hidden = false;

    const apply = () => {
      mImg.style.transform = `translate(${Math.round(tx)}px, ${Math.round(ty)}px) scale(${scale})`;
      mZreset.textContent = `${Math.round(scale * 100)}%`;
    };
    const fitCurrent = () => {
      const sr = mStage.getBoundingClientRect();
      const fw = Math.min(sr.width, sr.height / aspect);
      const fh = fw * aspect;
      mImg.style.width = Math.round(fw) + 'px';
      mImg.style.height = Math.round(fh) + 'px';
      scale = 1;
      tx = Math.round((sr.width - fw) / 2);
      ty = Math.round((sr.height - fh) / 2);
      apply();
    };
    fitCurrent();

    const zoomAt = (factor, cx, cy) => {
      const next = Math.min(6, Math.max(0.5, scale * factor));
      if (Math.abs(next - scale) < 1e-4) return;
      const sr = mStage.getBoundingClientRect();
      const px = typeof cx === 'number' ? cx - sr.left : sr.width / 2;
      const py = typeof cy === 'number' ? cy - sr.top : sr.height / 2;
      const ratio = next / scale;
      tx = px - (px - tx) * ratio;
      ty = py - (py - ty) * ratio;
      scale = next;
      apply();
    };

    mToggle.onclick = () => {
      showOrig = !showOrig;
      mImg.src = showOrig ? origUrl : composedUrl;
      mToggle.classList.toggle('active', showOrig);
    };
    mCopy.onclick = async () => {
      try {
        const blob = await (await fetch(composedUrl)).blob();
        await navigator.clipboard.write([new ClipboardItem({ [blob.type || 'image/png']: blob })]);
        mCopy.textContent = t('imgCopied');
        setTimeout(() => { mCopy.textContent = t('imgCopy'); }, 1500);
      } catch {}
    };
    mDl.onclick = () => {
      const a = document.createElement('a');
      a.href = composedUrl;
      a.download = `xtrans-image-${Date.now()}.png`;
      a.click();
    };
    mZin.onclick = () => zoomAt(1.25);
    mZout.onclick = () => zoomAt(0.8);
    mZreset.onclick = fitCurrent;
    mFs.onclick = () => {
      isFs = !isFs;
      modal.classList.toggle('fs', isFs);
      mFs.classList.toggle('active', isFs);
      setTimeout(fitCurrent, 0);
    };
    mClose.onclick = closeModal;

    const onWheel = (e) => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.15 : 0.87, e.clientX, e.clientY); };
    let dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
    const onDown = (e) => { dragging = true; sx = e.clientX; sy = e.clientY; ox = tx; oy = ty; mStage.classList.add('drag'); };
    const onMove = (e) => { if (!dragging) return; tx = ox + (e.clientX - sx); ty = oy + (e.clientY - sy); apply(); };
    const onUp = () => { dragging = false; mStage.classList.remove('drag'); };
    const onKey = (e) => { if (e.key === 'Escape') closeModal(); };
    const onOutside = (e) => {
      if (!modalOpen || isFs) return;
      const path = e.composedPath ? e.composedPath() : [];
      if (path.includes(modal) || path.includes(fab)) return;
      closeModal();
    };
    mStage.addEventListener('wheel', onWheel, { passive: false });
    mStage.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onOutside, true);

    modalCleanup = () => {
      mStage.removeEventListener('wheel', onWheel);
      mStage.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onOutside, true);
    };
  }

  fab.addEventListener('mouseenter', () => clearTimeout(hideTimer));
  fab.addEventListener('mouseleave', () => {
    if (!busy) hideTimer = setTimeout(() => { fab.hidden = true; }, 220);
  });
  fab.addEventListener('click', async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!activeImg || busy) return;
    const targetImg = activeImg;
    const imageUrl = pickBestImageUrl(targetImg);
    if (!imageUrl) return;
    toast.hidden = true;
    setBusy(true);
    try {
      const res = await chrome.runtime.sendMessage({
        type: 'XCT_IMAGE_TRANSLATE',
        imageUrl,
        language: targetLanguage,
      });
      if (!res?.ok) throw Error(res?.error || 'imgFailed');
      openModal(targetImg, res.result);
    } catch (err) {
      const key = err?.message;
      const msg = (key && t(key)) || t('imgFailed');
      showToast(targetImg, msg);
    } finally {
      setBusy(false);
    }
  });

  function onPointerOver(e) {
    if (stopped || !enabled || busy) return;
    const el = e.target;
    if (el?.tagName === 'IMG' && isTranslatableImage(el)) {
      clearTimeout(hideTimer);
      activeImg = el;
      positionFab(el);
    }
  }
  function onPointerOut(e) {
    if (busy) return;
    if (e.target === activeImg) {
      hideTimer = setTimeout(() => { fab.hidden = true; }, 250);
    }
  }
  function onScroll() {
    if (!fab.hidden && activeImg) positionFab(activeImg);
  }
  function onStorage(changes, area) {
    if (area !== 'local') return;
    if (changes.imageTranslationEnabled) enabled = changes.imageTranslationEnabled.newValue !== false;
    if (changes.incomingLanguage) targetLanguage = changes.incomingLanguage.newValue || readingLanguage || 'zh-CN';
    if (!enabled) { fab.hidden = true; closeModal(); }
  }

  function mount() {
    if (document.body && !host.isConnected) document.body.appendChild(host);
  }
  function stop() {
    stopped = true;
    clearTimeout(hideTimer);
    closeModal();
    document.removeEventListener('pointerover', onPointerOver, true);
    document.removeEventListener('pointerout', onPointerOut, true);
    window.removeEventListener('scroll', onScroll, true);
    try { chrome.storage.onChanged.removeListener(onStorage); } catch {}
    host.remove();
  }

  globalThis.__xctImageTranslator = { stop, isTranslatableImage, pickBestImageUrl };
  chrome.storage.local.get(['imageTranslationEnabled', 'incomingLanguage']).then((data) => {
    if (stopped) return;
    enabled = data.imageTranslationEnabled !== false;
    targetLanguage = data.incomingLanguage || readingLanguage || 'zh-CN';
    mount();
    document.addEventListener('pointerover', onPointerOver, true);
    document.addEventListener('pointerout', onPointerOut, true);
    window.addEventListener('scroll', onScroll, true);
    chrome.storage.onChanged.addListener(onStorage);
  }).catch(() => {});
})();
