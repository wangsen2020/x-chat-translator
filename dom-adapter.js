// Shared DOM adapter for both MAIN and ISOLATED worlds.
// Centralizes selectors with primary -> feature-fallback matching and runtime health checks.
(() => {
  if (globalThis.XCTDom) return;

  const RULES = {
    postText: [
      'article[data-testid="tweet"] [data-testid="tweetText"]',
      'article div[dir="auto"][lang]',
    ],
    articleRichText: [
      '[data-testid="twitterArticleRichTextView"]',
    ],
    articleBlock: [
      '[data-testid="primaryColumn"] [data-testid="twitterArticleReadView"] [data-testid="twitterArticleRichTextView"] [data-block="true"]',
      '[data-testid="twitterArticleRichTextView"] [data-block="true"]',
      'main article [data-block="true"]',
    ],
    composerInput: [
      '[contenteditable="true"][data-testid^="tweetTextarea_"]',
      'form [data-composer] textarea',
      'form textarea[aria-multiline="true"]',
      '[role="dialog"] [contenteditable="true"][role="textbox"]',
    ],
    composerSubmit: [
      '[data-testid="tweetButton"], [data-testid="tweetButtonInline"]',
      'button[data-slot="xds-button"]:not([aria-haspopup]):not([aria-label])',
      'form button[type="submit"]',
    ],
    composerToolbar: [
      '[data-testid="toolBar"]',
      '[data-composer] [role="group"]',
    ],
    typeaheadOption: [
      '[data-testid^="typeaheadDropdown"] [role="option"], [data-testid="TypeaheadUser"]',
      '[role="listbox"] [role="option"]',
    ],
    dmRoute: [
      '[data-testid="xchatEmbedRoute"]',
    ],
    primaryColumn: [
      '[data-testid="primaryColumn"]',
      'main',
    ],
    dmContainer: [
      '[data-testid="dm-composer-container"]',
    ],
    dmInput: [
      '[data-testid="dm-composer-textarea"]',
    ],
    dmSendButton: [
      '[data-testid="dm-composer-send-button"]',
    ],
  };

  const diagnostics = {
    surfaces: {},
    warnings: [],
  };
  const warnedKeys = new Set();

  function safeQueryAll(root, selector) {
    if (!root?.querySelectorAll) return [];
    try {
      return [...root.querySelectorAll(selector)];
    } catch {
      return [];
    }
  }

  function queryAll(key, root = document) {
    const list = RULES[key];
    if (!list) return [];
    const seen = new Set();
    const out = [];
    for (const selector of list) {
      for (const node of safeQueryAll(root, selector)) {
        if (!seen.has(node)) {
          seen.add(node);
          out.push(node);
        }
      }
    }
    return out;
  }

  function query(key, root = document) {
    const list = RULES[key];
    if (!list || !root?.querySelector) return null;
    for (const selector of list) {
      try {
        const hit = root.querySelector(selector);
        if (hit) return hit;
      } catch {}
    }
    return null;
  }

  function matches(node, key) {
    const list = RULES[key];
    if (!node?.matches || !list) return false;
    return list.some((selector) => {
      try {
        return node.matches(selector);
      } catch {
        return false;
      }
    });
  }

  function closest(node, key) {
    const list = RULES[key];
    if (!node?.closest || !list) return null;
    for (const selector of list) {
      try {
        const hit = node.closest(selector);
        if (hit) return hit;
      } catch {}
    }
    return null;
  }

  function isPostTextCandidate(node) {
    if (!node || !matches(node, 'postText')) return false;
    if (node.closest('[contenteditable="true"], [data-testid="twitterArticleRichTextView"], a')) return false;
    if (node.parentElement?.closest('div[dir="auto"][lang]')) return false;
    return true;
  }

  function findPostTexts(root = document) {
    return queryAll('postText', root).filter(isPostTextCandidate);
  }

  function findArticleBlocks(root = document) {
    return queryAll('articleBlock', root).filter((node) => !node.closest('[contenteditable="true"]'));
  }

  function findComposerInputs(root = document) {
    return queryAll('composerInput', root).filter((node) => {
      if (!node.isConnected) return false;
      if (node.closest('[data-testid="SearchBox_Search_Input"]')) return false;
      return true;
    });
  }

  function findComposerScope(input) {
    if (!input) return null;
    return input.closest('[data-composer]') || input.closest('form') || input.closest('[role="dialog"]') || input.parentElement;
  }

  function findComposerSubmit(input) {
    const scope = findComposerScope(input);
    if (!scope) return null;
    const primary = safeQueryAll(scope, RULES.composerSubmit[0]);
    if (primary.length === 1) return primary[0];
    if (primary.length > 1) return primary[primary.length - 1];

    const slotButtons = safeQueryAll(scope, RULES.composerSubmit[1]).filter((btn) => {
      const text = (btn.textContent || '').trim();
      return text.length > 0 && text.length <= 20;
    });
    if (slotButtons.length) return slotButtons[slotButtons.length - 1];

    const submitButtons = safeQueryAll(scope, RULES.composerSubmit[2]);
    return submitButtons[0] || null;
  }

  function findComposerToolbar(input) {
    const scope = findComposerScope(input);
    if (!scope) return null;
    for (let current = input.parentElement, depth = 0; current && depth < 10; current = current.parentElement, depth++) {
      const toolbars = safeQueryAll(current, RULES.composerToolbar[0]);
      if (toolbars.length === 1 && findComposerInputs(current).length === 1) return toolbars[0];
    }
    return safeQueryAll(scope, RULES.composerToolbar[1])[0] || null;
  }

  function findComposerMountAnchor(input) {
    const label = input?.closest('[data-testid$="_label"]');
    if (label) return label.parentElement || label;
    const draftRoot = input?.closest('.DraftEditor-root');
    if (draftRoot) return draftRoot;
    if (input?.tagName === 'TEXTAREA') {
      // Redesigned composer wraps the mirror div + textarea in a grid inside max-h-[50vh] inside row-start-2.
      return input.closest('.relative.row-start-2') || input.parentElement?.parentElement || input;
    }
    return input;
  }

  function extractStatusIdFromHref(href) {
    return String(href || '').match(/\/status\/(\d+)(?:\/|$|\?)/)?.[1] || '';
  }

  function findStatusContext(input) {
    const scope = input?.closest('article') || input?.closest('[role="dialog"]');
    // X's modal reply wraps both the original post and [data-composer] inside <form>,
    // so only exclude the textarea wrapper itself (and preview/mirror/buttons/embeds).
    const editorBox = findComposerMountAnchor(input) || input;
    const embeddedFrame = (el) => el?.closest('[data-slot="embedded-tweet-frame"]');
    let postId = '';
    const pathId = extractStatusIdFromHref(location.pathname);
    const searchReplyId = (() => {
      try {
        const raw = new URLSearchParams(location.search).get('in_reply_to') || '';
        return /^\d+$/.test(raw) ? raw : '';
      } catch {
        return '';
      }
    })();
    if (scope) {
      const links = safeQueryAll(scope, 'a[href*="/status/"]');
      for (const link of links) {
        if ((editorBox && editorBox.contains(link)) || embeddedFrame(link)) continue;
        const id = extractStatusIdFromHref(link.getAttribute('href'));
        if (id) {
          postId = id;
          break;
        }
      }
    }
    if (!postId) {
      postId = searchReplyId || pathId;
    }

    let textNode = null;
    if (scope) {
      const outsideEditor = (n) => !(editorBox && editorBox.contains(n)) && !n.closest('button, a, .xct-reply-preview, [aria-hidden="true"]') && !embeddedFrame(n);
      const candidates = findPostTexts(scope).filter(outsideEditor);
      textNode = candidates[0] || safeQueryAll(scope, 'div[dir="auto"][lang], span[dir="auto"][lang]').find(outsideEditor) || null;
      if (!textNode) {
        // Redesigned reply modal omits [lang] on some post blocks; pick the main textual block outside the editor.
        const blocks = safeQueryAll(scope, 'div[dir="auto"], span[dir="auto"]').filter((n) => {
          if (!outsideEditor(n)) return false;
          if (n.parentElement?.closest('div[dir="auto"], span[dir="auto"]')) return false;
          const txt = (n.textContent || '').trim();
          return txt.length >= 4 && /\p{L}/u.test(txt) && !/^@\S+$/.test(txt) && !/^(回复|Replying to)\s+@/i.test(txt);
        });
        blocks.sort((a, b) => (b.textContent || '').length - (a.textContent || '').length);
        textNode = blocks[0] || null;
      }
    } else if (postId) {
      textNode = findPostTexts(document).find((n) => !embeddedFrame(n)) || null;
    }

    const postText = textNode?.textContent?.trim() || '';
    const language = textNode?.getAttribute?.('lang') || '';
    const hint = `${input?.getAttribute?.('aria-label') || ''} ${input?.getAttribute?.('placeholder') || ''}`;
    const isReply = Boolean(postId || postText || /回复|Reply/i.test(hint));
    return {
      postId,
      kind: isReply ? 'reply' : 'post',
      postText,
      language,
    };
  }

  function recordDiagnostic(surface, mode, detail) {
    diagnostics.surfaces[surface] = {
      mode,
      detail,
      updatedAt: Date.now(),
    };
  }

  function warnOnce(surface, reason, detail) {
    const key = `${surface}:${reason}:${location.pathname}`;
    if (warnedKeys.has(key)) return;
    warnedKeys.add(key);
    const entry = { surface, reason, detail, path: location.pathname, at: Date.now() };
    diagnostics.warnings.push(entry);
    if (diagnostics.warnings.length > 20) diagnostics.warnings.shift();
    console.warn(`[XCT][DOMAdapter] ${surface} mismatch (${reason})`, detail || '');
  }

  function checkPostsHealth(matchedCount) {
    if (matchedCount > 0) {
      const usedPrimary = safeQueryAll(document, RULES.postText[0]).length > 0;
      recordDiagnostic('posts', usedPrimary ? 'primary' : 'fallback', { matchedCount });
      return;
    }
    const statusArticles = safeQueryAll(document, 'article').filter((a) => a.querySelector('a[href*="/status/"]'));
    if (statusArticles.length >= 2) {
      recordDiagnostic('posts', 'mismatch', { statusArticles: statusArticles.length });
      warnOnce('posts', 'no-post-text-matched', { statusArticles: statusArticles.length });
    }
  }

  function checkComposerHealth(matchedCount) {
    if (matchedCount > 0) {
      const usedPrimary = safeQueryAll(document, RULES.composerInput[0]).length > 0;
      recordDiagnostic('replies', usedPrimary ? 'primary' : 'fallback', { matchedCount });
      return;
    }
    const composerHints = safeQueryAll(document, 'form [data-composer], main form textarea, [role="dialog"] [contenteditable="true"]').length;
    if (composerHints > 0) {
      recordDiagnostic('replies', 'mismatch', { composerHints });
      warnOnce('replies', 'no-composer-matched', { composerHints });
    }
  }

  globalThis.XCTDom = {
    RULES,
    diagnostics,
    query,
    queryAll,
    matches,
    closest,
    isPostTextCandidate,
    findPostTexts,
    findArticleBlocks,
    findComposerInputs,
    findComposerScope,
    findComposerSubmit,
    findComposerToolbar,
    findComposerMountAnchor,
    findStatusContext,
    checkPostsHealth,
    checkComposerHealth,
  };
})();
