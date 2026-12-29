// Reusable searchable language select (Element-UI el-select filterable style).
// Classic script shared by popup, options, and isolated content scripts (Light & Shadow DOM).
(() => {
  if (globalThis.XCTLanguageSelect) return;

  const STYLE_ATTR = 'data-xct-lang-select';
  const CSS = `
.xct-ls {
  position: relative;
  display: block;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}
.xct-ls.xct-ls-flex {
  flex: 1 1 auto;
  width: auto;
  min-width: 0;
}
.xct-ls-native {
  position: absolute !important;
  width: 1px !important;
  height: 1px !important;
  min-width: 0 !important;
  min-height: 0 !important;
  max-width: 1px !important;
  max-height: 1px !important;
  padding: 0 !important;
  margin: -1px !important;
  overflow: hidden !important;
  clip: rect(0, 0, 0, 0) !important;
  white-space: nowrap !important;
  border: 0 !important;
  opacity: 0 !important;
  pointer-events: none !important;
}
.xct-ls-trigger {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  position: relative;
  width: 100%;
  height: 30px;
  min-height: 30px;
  max-height: 30px;
  padding-inline: 10px 28px;
  margin: 0;
  border: 1px solid var(--xct-ls-border, var(--line, color-mix(in srgb, currentColor 35%, transparent)));
  border-radius: 6px;
  background-color: var(--xct-ls-bg, var(--field, transparent));
  color: var(--xct-ls-text, inherit);
  font: 12px/28px system-ui, "Microsoft YaHei", sans-serif;
  text-align: start;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  transition: border-color .15s ease;
}
.xct-ls-trigger:hover:not(:disabled) {
  border-color: var(--xct-ls-border-hover, color-mix(in srgb, currentColor 55%, transparent));
}
.xct-ls-trigger:focus-visible,
.xct-ls.is-open .xct-ls-trigger {
  outline: 2px solid var(--xct-ls-accent, #1d9bf0);
  outline-offset: 0;
  border-color: var(--xct-ls-accent, #1d9bf0);
}
.xct-ls-trigger:disabled {
  opacity: .55;
  cursor: default;
}
.xct-ls-label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.xct-ls-arrow {
  position: absolute;
  inset-inline-end: 10px;
  top: 50%;
  width: 10px;
  height: 6px;
  margin-top: -3px;
  pointer-events: none;
  fill: var(--xct-ls-muted, #8b98a5);
  transition: transform .15s ease;
}
.xct-ls.is-open .xct-ls-arrow {
  transform: rotate(180deg);
}
.xct-ls-panel {
  position: fixed;
  z-index: 2147483647;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  padding: 6px;
  border: 1px solid var(--xct-ls-panel-border, var(--line, color-mix(in srgb, currentColor 32%, transparent)));
  border-radius: 8px;
  background-color: var(--xct-ls-panel-bg, var(--panel, Canvas));
  color: var(--xct-ls-panel-text, var(--text, CanvasText));
  box-shadow: 0 8px 24px rgba(0, 0, 0, .42);
  font: 12px/1.4 system-ui, "Microsoft YaHei", sans-serif;
  text-align: start;
}
.xct-ls-panel[hidden] {
  display: none !important;
}
.xct-ls-search-wrap {
  position: relative;
  display: flex;
  align-items: center;
  flex: none;
  margin: 0 0 6px 0;
}
.xct-ls-search-icon {
  position: absolute;
  inset-inline-start: 8px;
  top: 50%;
  width: 13px;
  height: 13px;
  margin-top: -6.5px;
  pointer-events: none;
  fill: none;
  stroke: var(--xct-ls-muted, #8b98a5);
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.xct-ls-search {
  box-sizing: border-box;
  display: block;
  width: 100%;
  height: 30px;
  min-height: 30px;
  max-height: 30px;
  padding: 0 26px 0 26px;
  margin: 0;
  border: 1px solid var(--xct-ls-border, var(--line, color-mix(in srgb, currentColor 35%, transparent)));
  border-radius: 6px;
  background-color: var(--xct-ls-bg, var(--field, Canvas));
  color: var(--xct-ls-panel-text, var(--text, CanvasText));
  font: 12px/28px system-ui, "Microsoft YaHei", sans-serif;
  outline: none;
}
.xct-ls-search:focus {
  border-color: var(--xct-ls-accent, #1d9bf0);
}
.xct-ls-clear {
  box-sizing: border-box;
  position: absolute;
  inset-inline-end: 4px;
  top: 50%;
  width: 20px;
  height: 20px;
  margin-top: -10px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--xct-ls-muted, #8b98a5);
  font: 14px/1 system-ui, sans-serif;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.xct-ls-clear:hover {
  color: var(--xct-ls-panel-text, var(--text, CanvasText));
  background: color-mix(in srgb, currentColor 12%, transparent);
}
.xct-ls-clear[hidden] {
  display: none !important;
}
.xct-ls-list {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  margin: 0;
  padding: 0;
  list-style: none;
}
.xct-ls-option {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 28px;
  padding: 4px 8px;
  margin: 0;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: inherit;
  font: 12px/1.35 system-ui, "Microsoft YaHei", sans-serif;
  text-align: start;
  cursor: pointer;
}
.xct-ls-option-text {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.xct-ls-option-check {
  flex: none;
  width: 14px;
  margin-inline-start: 8px;
  color: var(--xct-ls-accent, #1d9bf0);
  font-weight: 700;
  text-align: center;
}
.xct-ls-option.is-active,
.xct-ls-option:hover {
  background-color: var(--xct-ls-hover, color-mix(in srgb, #1d9bf0 16%, transparent));
}
.xct-ls-option.is-selected {
  color: var(--xct-ls-accent, #1d9bf0);
  font-weight: 600;
}
.xct-ls-empty {
  padding: 12px 8px;
  text-align: center;
  color: var(--xct-ls-muted, #8b98a5);
  font-size: 12px;
}
`;

  const instances = new WeakMap();
  let openController = null;
  let seq = 0;

  const normalize = (value) =>
    String(value || '')
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .normalize('NFKC')
      .toLocaleLowerCase()
      .trim();

  function ensureStyles(rootNode) {
    if (!rootNode) return;
    const host = rootNode === document ? document.head || document.documentElement : rootNode;
    if (!host || host.querySelector?.(`style[${STYLE_ATTR}]`)) return;
    const style = document.createElement('style');
    style.setAttribute(STYLE_ATTR, '');
    style.textContent = CSS;
    host.appendChild(style);
  }

  function translate(key, fallbackText) {
    try {
      const value = globalThis.XCTI18n?.t?.(key);
      if (value) return value;
    } catch {}
    return fallbackText;
  }

  function enhance(selectEl, opts = {}) {
    if (!selectEl || selectEl.tagName !== 'SELECT') return null;
    if (instances.has(selectEl)) return instances.get(selectEl);

    const rootNode = selectEl.getRootNode();
    ensureStyles(rootNode);

    const id = 'xct-ls-' + (++seq);
    const wrap = document.createElement('div');
    wrap.className = 'xct-ls' + (opts.flex ? ' xct-ls-flex' : '');

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'xct-ls-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', id + '-list');
    if (selectEl.getAttribute('aria-label')) {
      trigger.setAttribute('aria-label', selectEl.getAttribute('aria-label'));
    }

    const labelSpan = document.createElement('span');
    labelSpan.className = 'xct-ls-label';
    const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    arrow.setAttribute('viewBox', '0 0 10 6');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.classList.add('xct-ls-arrow');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M0 0h10L5 6z');
    arrow.appendChild(path);
    trigger.append(labelSpan, arrow);

    const panel = document.createElement('div');
    panel.className = 'xct-ls-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');

    const searchWrap = document.createElement('div');
    searchWrap.className = 'xct-ls-search-wrap';
    const searchIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    searchIcon.setAttribute('viewBox', '0 0 24 24');
    searchIcon.setAttribute('aria-hidden', 'true');
    searchIcon.classList.add('xct-ls-search-icon');
    searchIcon.innerHTML = '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>';

    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.className = 'xct-ls-search';
    searchInput.autocomplete = 'off';
    searchInput.spellcheck = false;
    searchInput.setAttribute('placeholder', translate('searchLanguage', 'Search language…'));
    searchInput.setAttribute('aria-label', translate('searchLanguage', 'Search language…'));

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'xct-ls-clear';
    clearBtn.hidden = true;
    clearBtn.textContent = '×';
    clearBtn.setAttribute('aria-label', 'Clear');
    searchWrap.append(searchIcon, searchInput, clearBtn);

    const list = document.createElement('div');
    list.id = id + '-list';
    list.className = 'xct-ls-list';
    list.setAttribute('role', 'listbox');

    panel.append(searchWrap, list);

    selectEl.parentNode.insertBefore(wrap, selectEl);
    wrap.append(selectEl, trigger, panel);

    selectEl.classList.add('xct-ls-native');
    selectEl.tabIndex = -1;
    selectEl.setAttribute('aria-hidden', 'true');

    let isOpen = false;
    let activeIndex = -1;
    let filtered = [];

    const protoValue = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    const protoDisabled = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'disabled');

    function getRawValue() {
      return protoValue.get.call(selectEl);
    }
    function setRawValue(v) {
      protoValue.set.call(selectEl, v);
    }
    function getRawDisabled() {
      return protoDisabled.get.call(selectEl);
    }

    function getOptions() {
      const searchIndex = globalThis.XCTI18n?.languageSearchTerms || {};
      return Array.from(selectEl.options, (opt) => ({
        value: opt.value,
        label: opt.textContent || opt.label || opt.value,
        disabled: opt.disabled,
        terms: searchIndex[opt.value] || '',
      }));
    }

    function syncTrigger() {
      const value = getRawValue();
      const selected = Array.from(selectEl.options).find((o) => o.value === value) || selectEl.options[0];
      labelSpan.textContent = selected ? (selected.textContent || selected.label || selected.value) : '';
      trigger.disabled = getRawDisabled();
      if (trigger.disabled && isOpen) close(false);
    }

    function scoreOption(opt, q) {
      const code = opt.value.toLocaleLowerCase();
      if (code === q) return 0;
      const normLabel = normalize(opt.label);
      const normTerms = normalize(opt.terms);
      if (code.startsWith(q)) return 1;
      const parts = normTerms.split('\n').filter(Boolean);
      if (parts.some((p) => p.startsWith(q)) || normLabel.startsWith(q)) return 2;
      if (normLabel.includes(q) || normTerms.includes(q) || code.includes(q)) return 3;
      return -1;
    }

    function updateActiveDom() {
      const buttons = list.querySelectorAll('.xct-ls-option');
      buttons.forEach((btn, idx) => {
        const active = idx === activeIndex;
        btn.classList.toggle('is-active', active);
        if (active) {
          btn.setAttribute('aria-selected', 'true');
          btn.scrollIntoView({ block: 'nearest' });
        } else {
          btn.setAttribute('aria-selected', btn.classList.contains('is-selected') ? 'true' : 'false');
        }
      });
    }

    function renderList() {
      const q = normalize(searchInput.value);
      clearBtn.hidden = !searchInput.value;
      const options = getOptions();
      if (!q) {
        filtered = options;
      } else {
        const scored = [];
        for (let i = 0; i < options.length; i++) {
          const s = scoreOption(options[i], q);
          if (s >= 0) scored.push({ opt: options[i], score: s, index: i });
        }
        scored.sort((a, b) => a.score - b.score || a.index - b.index);
        filtered = scored.map((entry) => entry.opt);
      }

      if (!filtered.length) {
        activeIndex = -1;
        const empty = document.createElement('div');
        empty.className = 'xct-ls-empty';
        empty.textContent = translate('noMatchingLanguage', 'No matching language');
        list.replaceChildren(empty);
        return;
      }

      const currentValue = getRawValue();
      const selectedIdx = filtered.findIndex((o) => o.value === currentValue);
      activeIndex = selectedIdx >= 0 ? selectedIdx : 0;

      const frag = document.createDocumentFragment();
      filtered.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'xct-ls-option' +
          (opt.value === currentValue ? ' is-selected' : '') +
          (idx === activeIndex ? ' is-active' : '');
        btn.setAttribute('role', 'option');
        btn.setAttribute('aria-selected', opt.value === currentValue ? 'true' : 'false');
        btn.disabled = opt.disabled;

        const text = document.createElement('span');
        text.className = 'xct-ls-option-text';
        text.textContent = opt.label;
        const check = document.createElement('span');
        check.className = 'xct-ls-option-check';
        check.setAttribute('aria-hidden', 'true');
        check.textContent = opt.value === currentValue ? '✓' : '';
        btn.append(text, check);

        btn.addEventListener('mouseenter', () => {
          activeIndex = idx;
          updateActiveDom();
        });
        btn.addEventListener('mousedown', (e) => {
          e.preventDefault();
        });
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          choose(opt.value);
        });
        frag.appendChild(btn);
      });
      list.replaceChildren(frag);
      if (selectedIdx >= 0 && !q) {
        const el = list.querySelectorAll('.xct-ls-option')[selectedIdx];
        el?.scrollIntoView({ block: 'nearest' });
      }
    }

    function position() {
      const rect = trigger.getBoundingClientRect();
      const vw = window.innerWidth || document.documentElement.clientWidth || 320;
      const vh = window.innerHeight || document.documentElement.clientHeight || 480;
      const margin = 8;
      const width = Math.min(vw - margin * 2, Math.max(rect.width, 220));
      let left = rect.left;
      if (left + width > vw - margin) left = vw - margin - width;
      if (left < margin) left = margin;

      const spaceBelow = vh - rect.bottom - margin;
      const spaceAbove = rect.top - margin;
      const openBelow = spaceBelow >= 180 || spaceBelow >= spaceAbove;
      const available = Math.max(110, openBelow ? spaceBelow : spaceAbove);
      const listMax = Math.max(70, Math.min(240, available - 52));

      panel.style.width = Math.round(width) + 'px';
      panel.style.left = Math.round(left) + 'px';
      list.style.maxHeight = Math.round(listMax) + 'px';

      if (openBelow) {
        panel.style.top = Math.round(rect.bottom + 4) + 'px';
        panel.style.bottom = 'auto';
      } else {
        panel.style.top = 'auto';
        panel.style.bottom = Math.round(vh - rect.top + 4) + 'px';
      }
    }

    function onDocPointerDown(e) {
      const path = e.composedPath ? e.composedPath() : [];
      if (path.includes(wrap) || path.includes(panel)) return;
      if (wrap.contains(e.target) || panel.contains(e.target)) return;
      close(false);
    }

    function onScroll(e) {
      const path = e.composedPath ? e.composedPath() : [];
      if (path.includes(list) || list.contains(e.target)) return;
      close(false);
    }

    function onResize() {
      close(false);
    }

    function open() {
      if (isOpen || getRawDisabled()) return;
      if (openController && openController !== controller) openController.close(false);
      isOpen = true;
      openController = controller;
      wrap.classList.add('is-open');
      trigger.setAttribute('aria-expanded', 'true');
      searchInput.value = '';
      panel.hidden = false;
      renderList();
      position();
      searchInput.focus({ preventScroll: true });
      document.addEventListener('pointerdown', onDocPointerDown, true);
      window.addEventListener('scroll', onScroll, true);
      window.addEventListener('resize', onResize);
    }

    function close(restoreFocus = false) {
      if (!isOpen) return;
      isOpen = false;
      if (openController === controller) openController = null;
      wrap.classList.remove('is-open');
      trigger.setAttribute('aria-expanded', 'false');
      panel.hidden = true;
      document.removeEventListener('pointerdown', onDocPointerDown, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
      if (restoreFocus && !trigger.disabled) trigger.focus({ preventScroll: true });
    }

    function choose(value) {
      const changed = getRawValue() !== value;
      setRawValue(value);
      syncTrigger();
      close(true);
      if (changed) selectEl.dispatchEvent(new Event('change', { bubbles: true }));
    }

    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (isOpen) close(true);
      else open();
    });
    trigger.addEventListener('keydown', (e) => {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        open();
      }
    });

    searchInput.addEventListener('input', () => {
      renderList();
      position();
    });
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close(true);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (filtered.length) {
          activeIndex = (activeIndex + 1) % filtered.length;
          updateActiveDom();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (filtered.length) {
          activeIndex = (activeIndex - 1 + filtered.length) % filtered.length;
          updateActiveDom();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (activeIndex >= 0 && filtered[activeIndex] && !filtered[activeIndex].disabled) {
          choose(filtered[activeIndex].value);
        }
      } else if (e.key === 'Tab') {
        close(false);
      }
    });

    clearBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      searchInput.value = '';
      renderList();
      position();
      searchInput.focus({ preventScroll: true });
    });

    selectEl.addEventListener('focus', () => {
      if (!trigger.disabled) trigger.focus({ preventScroll: true });
    });

    // Keep <label for="..."> working in Light DOM and Shadow DOM.
    if (selectEl.id) {
      const lbl = rootNode.querySelector?.(`label[for="${selectEl.id}"]`);
      if (lbl && !lbl.contains(wrap)) {
        lbl.addEventListener('click', (e) => {
          if (e.target === lbl) {
            e.preventDefault();
            trigger.focus({ preventScroll: true });
          }
        });
      }
    }

    // Bidirectional descriptor sync for programmatic select.value / select.disabled updates.
    Object.defineProperty(selectEl, 'value', {
      configurable: true,
      get() { return getRawValue(); },
      set(v) {
        setRawValue(v);
        syncTrigger();
        if (isOpen) renderList();
      },
    });
    Object.defineProperty(selectEl, 'disabled', {
      configurable: true,
      get() { return getRawDisabled(); },
      set(v) {
        protoDisabled.set.call(selectEl, v);
        syncTrigger();
      },
    });

    const observer = new MutationObserver(() => {
      syncTrigger();
      if (isOpen) renderList();
    });
    observer.observe(selectEl, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['disabled'],
    });

    const controller = {
      open,
      close,
      sync: syncTrigger,
      destroy() {
        close(false);
        observer.disconnect();
        instances.delete(selectEl);
      },
    };
    instances.set(selectEl, controller);
    syncTrigger();
    return controller;
  }

  globalThis.XCTLanguageSelect = { enhance };
})();
