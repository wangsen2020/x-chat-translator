// MAIN world: keep Draft.js untouched and replace only the explicitly authorized reply payload.
(() => {
  if (globalThis.__xctReplyBridge) return;
  globalThis.__xctReplyBridge = true;
  const request = 'xct:reply-request', response = 'xct:reply-response';
  const nativeFetch = window.fetch, nativeOpen = XMLHttpRequest.prototype.open, nativeSend = XMLHttpRequest.prototype.send;
  let upstreamFetch = nativeFetch, upstreamOpen = nativeOpen, upstreamSend = nativeSend;
  let inFetch = false, inOpen = false, inSend = false;
  const urls = new WeakMap();
  let active;
  let interception = true;
  const uncertain = new Set();
  const normalize = text => text.replace(/\r\n/g, '\n');
  const sourceKey = (postId, source) => {
    const quoteId = String(postId).match(/^https?:\/\/(?:www\.)?(?:x|twitter)\.com\/[^?#]*\/status\/(\d+)/)?.[1];
    return JSON.stringify([quoteId ? 'quote:' + quoteId : postId, source]);
  };
  function isHooked(fn, target) {
    for (let cur = fn, depth = 0; typeof cur === 'function' && depth < 10; depth++, cur = cur.__sentry_original__) {
      if (cur === target) return true;
    }
    return false;
  }
  function ensureHooks() {
    if (!isHooked(window.fetch, fetchReply) && typeof window.fetch === 'function') {
      upstreamFetch = window.fetch;
      try {window.fetch = fetchReply;} catch {}
    }
    if (!isHooked(XMLHttpRequest.prototype.open, open) && typeof XMLHttpRequest.prototype.open === 'function') {
      upstreamOpen = XMLHttpRequest.prototype.open;
      try {XMLHttpRequest.prototype.open = open;} catch {}
    }
    if (!isHooked(XMLHttpRequest.prototype.send, send) && typeof XMLHttpRequest.prototype.send === 'function') {
      upstreamSend = XMLHttpRequest.prototype.send;
      try {XMLHttpRequest.prototype.send = send;} catch {}
    }
    return isHooked(window.fetch, fetchReply) &&
           isHooked(XMLHttpRequest.prototype.open, open) &&
           isHooked(XMLHttpRequest.prototype.send, send);
  }
  function rejectReplay(body) {
    if (!interception) return;
    let vars;
    try {vars = JSON.parse(body)?.variables;} catch {return;}
    if (typeof vars?.tweet_text === 'string' && uncertain.has(sourceKey(vars.attachment_url || String(vars.reply?.in_reply_to_tweet_id), normalize(vars.tweet_text)))) {
      throw Error('replySendUnknown');
    }
  }
  function detectCurrentUserPremium(input, fiberLimit = null, fiberPremium = null) {
    const scope = XCTDom.findComposerScope(input);
    const progress = scope?.querySelector('[role="progressbar"][aria-valuemax]');
    if (progress) {
      const max = Number(progress.getAttribute('aria-valuemax'));
      if (Number.isFinite(max) && max > 0) {
        if (max > 280) return true;
        if (max === 280) return false;
      }
    }
    if (typeof fiberLimit === 'boolean') return fiberLimit;
    if (typeof fiberPremium === 'boolean') return fiberPremium;
    const state = window.__INITIAL_STATE__;
    const uid = state?.session?.user_id;
    const me = uid ? state?.entities?.users?.entities?.[uid] : null;
    for (const flag of [me?.is_blue_verified, me?.ext_is_blue_verified, me?.ext?.isBlueVerified?.r?.ok]) {
      if (typeof flag === 'boolean') return flag;
    }
    return null;
  }
  function context(editorId) {
    if (!/^[a-z0-9-]{1,80}$/.test(editorId || '')) return null;
    const input = document.querySelector(`[data-xct-reply-id="${editorId}"]`);
    if (!input?.isConnected || !XCTDom.matches(input, 'composerInput')) return null;
    let source, post, kind = 'reply', fiberLimit = null, fiberPremium = null;
    if (input.tagName === 'TEXTAREA') {
      source = input.value || '';
      const fallback = XCTDom.findStatusContext(input);
      if (fallback) {
        post = { id_str: fallback.postId, lang: fallback.language, full_text: fallback.postText };
        kind = fallback.kind;
      }
    } else {
      let fiber = input[Object.keys(input).find(key => key.startsWith('__reactFiber$'))];
      findContext: for (let depth = 0; fiber && depth < 180; depth++, fiber = fiber.return) {
        for (const p of [fiber.memoizedProps, fiber.alternate?.memoizedProps]) {
        if (!p || typeof p !== 'object') continue;
        if (fiberLimit === null) {
          for (const limit of [p.maxLength, p.maxTweetLength, p.characterLimit]) {
            if (typeof limit === 'number' && Number.isFinite(limit) && limit > 0) {
              fiberLimit = limit > 280 ? true : limit === 280 ? false : null;
              if (fiberLimit !== null) break;
            }
          }
        }
        if (fiberPremium === null) {
          const viewer = p.currentUser || p.viewer;
          if (viewer && typeof viewer === 'object') {
            for (const flag of [viewer.is_blue_verified, viewer.isBlueVerified, viewer.ext_is_blue_verified]) {
              if (typeof flag === 'boolean') { fiberPremium = flag; break; }
            }
          }
        }
        if (p.editorState?.getCurrentContent) {
          const candidate = p.editorState.getCurrentContent().getPlainText();
          if (typeof input.innerText !== 'string' || normalize(candidate) === normalize(input.innerText)) source = candidate;
        }
        if (p.inReplyToStatusId && p.inReplyToStatus && String(p.inReplyToStatus.id_str) === String(p.inReplyToStatusId)) {
          post = p.inReplyToStatus; kind = 'reply'; break findContext;
        }
        const quoted = p.quotedStatus || p.quotedTweet;
        const quotedId = p.quotedStatusId || p.quotedTweetId;
        if (quotedId && quoted && String(quoted.id_str || quoted.rest_id) === String(quotedId)) {
          post = {...quoted, id_str:String(quotedId)}; kind = 'quote'; break findContext;
        }
        // X's quote dialog keeps its attachment in composerData rather than
        // inReplyToStatus or a rendered article. Bind to this editor's index
        // so another composer cannot supply the quote target. composer.text can
        // lag behind Draft.js; the live editorState above owns the draft text.
        const index = Number(input.getAttribute('data-testid')?.match(/^tweetTextarea_(\d+)$/)?.[1]);
        const composer = Number.isInteger(index) && Array.isArray(p.composerData) ? p.composerData[index] : null;
        if (composer?.quotedStatus?.id_str && typeof source === 'string') {
          post = composer.quotedStatus; kind = 'quote'; break findContext;
        }
        }
      }
    }
    if (typeof source !== 'string' || !post) return null;
    if (input.tagName !== 'TEXTAREA' && !/^\d+$/.test(post.id_str)) return null;
    const button = XCTDom.findComposerSubmit(input);
    if (!button) return null;
    button.dataset.xctReplyButton = editorId;
    const isPremium = detectCurrentUserPremium(input, fiberLimit, fiberPremium);
    return {input, button, kind, source:normalize(source), postId:post.id_str, language:post.lang || '', postText:post.full_text || '', isPremium};
  }
  function fillEditor(input, text, editorId) {
    input.focus();
    if (input.tagName === 'TEXTAREA') {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
      if (setter) setter.call(input, text);
      else input.value = text;
      try { input.setSelectionRange(text.length, text.length); } catch {}
      try {
        input.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'insertReplacementText', data: text}));
      } catch {
        input.dispatchEvent(new Event('input', {bubbles: true}));
      }
      return;
    }
    const sel = window.getSelection();
    if (sel) {
      const range = document.createRange();
      range.selectNodeContents(input);
      sel.removeAllRanges();
      sel.addRange(range);
    }
    try {
      const dt = new DataTransfer();
      dt.setData('text/plain', text);
      input.dispatchEvent(new ClipboardEvent('paste', {bubbles: true, cancelable: true, clipboardData: dt}));
    } catch {}
    if (context(editorId)?.source !== normalize(text)) {
      try { document.execCommand('insertText', false, text); } catch {}
    }
    if (context(editorId)?.source !== normalize(text)) {
      input.textContent = text;
      try {
        input.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'insertText', data: text}));
      } catch {
        input.dispatchEvent(new Event('input', {bubbles: true}));
      }
    }
    try {
      const endSel = window.getSelection();
      if (endSel) {
        const range = document.createRange();
        range.selectNodeContents(input);
        range.collapse(false);
        endSel.removeAllRanges();
        endSel.addRange(range);
      }
    } catch {}
  }
  function weightedLength(text) {
    let urls = 0;
    const rest = String(text || '').replace(/https?:\/\/\S+/g, () => { urls++; return ''; });
    let count = urls * 23;
    for (const ch of rest) {
      const cp = ch.codePointAt(0);
      count += (cp <= 0x10ff || (cp >= 0x2000 && cp <= 0x200d) || (cp >= 0x2010 && cp <= 0x201f) || (cp >= 0x2032 && cp <= 0x2037)) ? 1 : 2;
    }
    return count;
  }
  function reply(id, value) {
    document.dispatchEvent(new CustomEvent(response, {detail:{id, ...value}}));
  }
  function finish(operation, ok, errorCode, tweetId) {
    if (active !== operation) return;
    clearTimeout(operation.timer);
    if (!ok && operation.stagedSource != null) {
      const input = document.querySelector(`[data-xct-reply-id="${operation.editorId}"]`);
      if (input?.isConnected) fillEditor(input, operation.stagedSource, operation.editorId);
    }
    if (errorCode === 'replySendUnknown') {
      uncertain.add(operation.signature);
      if (uncertain.size > 50) uncertain.delete(uncertain.values().next().value);
    }
    active = undefined;
    reply(operation.id, {ok, errorCode, tweetId});
  }
  const CREATE_ORIGINS = new Set([location.origin, 'https://x.com', 'https://www.x.com', 'https://api.x.com', 'https://twitter.com', 'https://api.twitter.com']);
  function isCreate(url) {
    try {const parsed = new URL(url, location.href); return CREATE_ORIGINS.has(parsed.origin) && /\/graphql\/[^/]+\/(?:CreateTweet|CreateNoteTweet|createTweetNoteTweetMutation)$/.test(parsed.pathname);}
    catch {return false;}
  }
  function targetMatches(vars, operation) {
    if (operation.kind === 'post') return !vars?.reply?.in_reply_to_tweet_id && !vars?.attachment_url;
    if (operation.kind !== 'quote') {
      return operation.postId
        ? String(vars?.reply?.in_reply_to_tweet_id) === operation.postId
        : Boolean(vars?.reply?.in_reply_to_tweet_id);
    }
    if (vars?.reply?.in_reply_to_tweet_id) return false;
    try {
      const url = new URL(vars.attachment_url);
      return ['x.com','www.x.com','twitter.com','www.twitter.com'].includes(url.hostname) &&
        url.pathname.match(/\/status\/(\d+)(?:\/|$)/)?.[1] === operation.postId;
    } catch { return false; }
  }
  function rewrite(body, operation) {
    if (operation.sent) throw Error('replySendBusy');
    let data;
    try {data = JSON.parse(body);} catch {throw Error('replySenderChanged');}
    const vars = data?.variables, current = context(operation.editorId);
    const expected = operation.expectedSource ?? operation.source;
    const wireText = typeof vars?.tweet_text === 'string' ? normalize(vars.tweet_text) : null;
    if (!current || current.source !== expected || current.postId !== operation.postId || current.kind !== operation.kind ||
        wireText === null || (wireText !== expected && wireText !== expected.trim()) ||
        !targetMatches(vars, operation)) throw Error('replyDraftChanged');
    vars.tweet_text = operation.translation;
    operation.sent = true;
    return JSON.stringify(data);
  }
  function result(operation, status, data) {
    const raw = data?.data?.create_tweet?.tweet_results?.result ||
      data?.data?.notetweet_create?.tweet_results?.result ||
      data?.data?.create_tweet?.tweet_results ||
      data?.data?.notetweet_create?.tweet_results;
    const tweet = raw?.tweet || raw;
    if (/^\d+$/.test(tweet?.rest_id || '') && (!operation.postId || !tweet.legacy?.in_reply_to_status_id_str ||
        tweet.legacy.in_reply_to_status_id_str === operation.postId)) {
      finish(operation, true, undefined, tweet.rest_id);
    } else if ((status >= 400 && status < 500) || (Array.isArray(data?.errors) && data.errors.length && !raw)) {
      finish(operation, false, 'replySendFailed');
    } else finish(operation, false, 'replySendUnknown');
  }
  async function fetchReply(input, init) {
    if (inFetch) return nativeFetch.apply(this, arguments);
    const operation = active;
    const url = typeof input === 'string' || input instanceof URL ? String(input) : input?.url;
    if (!isCreate(url)) {
      let promise;
      inFetch = true;
      try {promise = upstreamFetch.apply(this, arguments);} finally {inFetch = false;}
      return await promise;
    }
    if (!operation) {
      if (interception && uncertain.size) rejectReplay(typeof init?.body === 'string' ? init.body : input instanceof Request ? await input.clone().text() : '');
      let promise;
      inFetch = true;
      try {promise = upstreamFetch.apply(this, arguments);} finally {inFetch = false;}
      return await promise;
    }
    if (operation.sent && upstreamFetch !== nativeFetch) {
      return nativeFetch.apply(this, arguments);
    }
    let body;
    try {
      body = rewrite(typeof init?.body === 'string' ? init.body : input instanceof Request ? await input.clone().text() : '', operation);
    } catch (error) {
      if (!operation.sent) finish(operation, false, error.message);
      throw error;
    }
    try {
      const requestInput = input instanceof Request ? new Request(input, {...init, body}) : input;
      let promise;
      inFetch = true;
      try {
        promise = upstreamFetch.call(this, requestInput, input instanceof Request ? undefined : {...init, body});
      } finally {inFetch = false;}
      const outcome = await promise;
      outcome.clone().json().then(data => result(operation, outcome.status, data), () => finish(operation, false, 'replySendUnknown'));
      return outcome;
    } catch (error) {finish(operation, false, 'replySendUnknown'); throw error;}
  }
  function open(method, url) {
    urls.set(this, String(url));
    if (inOpen) return nativeOpen.apply(this, arguments);
    inOpen = true;
    try {return upstreamOpen.apply(this, arguments);} finally {inOpen = false;}
  }
  function send(body) {
    if (inSend) return nativeSend.apply(this, arguments);
    const operation = active;
    if (!isCreate(urls.get(this))) {
      inSend = true;
      try {return upstreamSend.apply(this, arguments);} finally {inSend = false;}
    }
    if (!operation) {
      rejectReplay(body);
      inSend = true;
      try {return upstreamSend.apply(this, arguments);} finally {inSend = false;}
    }
    if (operation.sent && upstreamSend !== nativeSend) {
      return nativeSend.apply(this, arguments);
    }
    try {body = rewrite(body, operation);} catch (error) {if (!operation.sent) finish(operation, false, error.message); throw error;}
    this.addEventListener('loadend', () => {
      let data;
      try {data = this.responseType === 'json' ? this.response : JSON.parse(this.responseText);} catch {}
      result(operation, this.status, data);
    }, {once:true});
    inSend = true;
    try {return upstreamSend.call(this, body);} catch (error) {finish(operation, false, 'replySendUnknown'); throw error;}
    finally {inSend = false;}
  }
  window.fetch = fetchReply;
  XMLHttpRequest.prototype.open = open;
  XMLHttpRequest.prototype.send = send;
  document.addEventListener(request, event => {
    const detail = event.detail || {}, {id, editorId} = detail;
    if (typeof id !== 'string') return;
    if (detail.action === 'configure') {interception = detail.enabled === true; return;}
    const current = context(editorId);
    if (detail.action === 'context') {
      ensureHooks();
      reply(id, {ok:!!current, context:current && {source:current.source, postId:current.postId, kind:current.kind, language:current.language, postText:current.postText, isPremium:current.isPremium}});
      return;
    }
    if (detail.action === 'fill') {
      const input = /^[a-z0-9-]{1,80}$/.test(editorId || '') ? document.querySelector(`[data-xct-reply-id="${editorId}"]`) : null;
      if (!input?.isConnected || !XCTDom.matches(input, 'composerInput') || typeof detail.translation !== 'string' || !detail.translation.length || detail.translation.length > 15000) {
        reply(id, {ok:false, errorCode:'replySenderChanged'}); return;
      }
      fillEditor(input, detail.translation, editorId);
      reply(id, {ok:true});
      return;
    }
    if (detail.action !== 'send') return;
    if (active) {reply(id, {ok:false, errorCode:'replySendBusy'}); return;}
    if (!current || current.source !== detail.source || current.postId !== detail.postId || current.kind !== (detail.kind || 'reply') || !current.source.trim()) {
      reply(id, {ok:false, errorCode:'replyDraftChanged'}); return;
    }
    if (typeof detail.translation !== 'string' || !detail.translation.trim() || detail.translation.length > 15000 ||
        !ensureHooks() || current.button.disabled || current.button.getAttribute('aria-disabled') === 'true') {
      reply(id, {ok:false, errorCode:'replySenderChanged'}); return;
    }
    const signature = sourceKey(current.kind === 'quote' ? 'https://x.com/i/status/' + current.postId : current.postId, current.source);
    if (uncertain.has(signature)) {reply(id, {ok:false, errorCode:'replySendUnknown'}); return;}
    const operation = active = {id, editorId, source:current.source, expectedSource:current.source, postId:current.postId, kind:current.kind, translation:detail.translation, signature};
    if (current.input.tagName === 'TEXTAREA' && weightedLength(detail.translation) > 280 && weightedLength(current.source) <= 280) {
      operation.stagedSource = current.source;
      operation.expectedSource = normalize(detail.translation);
      fillEditor(current.input, detail.translation, editorId);
    }
    operation.timer = setTimeout(() => finish(operation, false, operation.sent ? 'replySendUnknown' : 'replySenderChanged'), 30000);
    try {current.button.click();} catch {finish(operation, false, operation.sent ? 'replySendUnknown' : 'replySenderChanged');}
  });
})();
