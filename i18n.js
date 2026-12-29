// Classic script shared by extension pages and isolated content scripts.
(() => {
  const fallback = {
  "extName": {
    "message": "XTrans – X (Twitter) Translator for Posts, Replies & DMs"
  },
  "extDesc": {
    "message": "Translate X posts, articles, replies and DMs. Read bilingually, preview drafts, and cache article blocks as you scroll."
  },
  "refreshRequired": {
    "message": "Extension updated. Refresh this page."
  },
  "translationFailed": {
    "message": "Translation failed. Please retry."
  },
  "paused": {
    "message": "Translation paused"
  },
  "translating": {
    "message": "Translating…"
  },
  "sending": {
    "message": "Sending translation…"
  },
  "enterToSend": {
    "message": "Press Enter to send translation"
  },
  "sendPaused": {
    "message": "Sending paused"
  },
  "on": {
    "message": "On"
  },
  "off": {
    "message": "Off"
  },
  "show": {
    "message": "Show"
  },
  "hide": {
    "message": "Hide"
  },
  "collapse": {
    "message": "Collapse translation settings"
  },
  "expand": {
    "message": "Expand translation settings"
  },
  "translationTimeout": {
    "message": "Translation timed out. Please retry."
  },
  "retry": {
    "message": "Retry"
  },
  "sendUnconfirmed": {
    "message": "Sending is not confirmed. Check the chat before trying again."
  },
  "sendFailed": {
    "message": "Could not send. Check the chat before retrying."
  },
  "previewLabel": {
    "message": "Translation preview"
  },
  "settings": {
    "message": "Translation settings"
  },
  "outgoing": {
    "message": "Outgoing messages"
  },
  "translateTo": {
    "message": "Translate to"
  },
  "previewHint": {
    "message": "Preview before sending. Send only when the translation is ready."
  },
  "sendTranslation": {
    "message": "Translate outgoing"
  },
  "incoming": {
    "message": "Incoming messages"
  },
  "myLanguage": {
    "message": "Translate into my language"
  },
  "autoTranslate": {
    "message": "Auto-translate"
  },
  "showOriginal": {
    "message": "Show original"
  },
  "settingsHint": {
    "message": "Settings save automatically. Incoming translations appear below the original message."
  },
  "postFailed": {
    "message": "Translation failed. Original text preserved."
  },
  "postTranslation": {
    "message": "Post translation"
  },
  "translationLabel": {
    "message": "Translation · $LANGUAGE$",
    "placeholders": {
      "language": {
        "content": "$1"
      }
    }
  },
  "multipleSenders": {
    "message": "Multiple send handlers detected. Sending paused."
  },
  "sendBusy": {
    "message": "A message is still sending. Check the chat first."
  },
  "draftChanged": {
    "message": "Unsaved engine changes."
  },
  "unsupportedMessage": {
    "message": "Translation sending is unavailable for this message state."
  },
  "senderChanged": {
    "message": "X Chat has changed. Sending paused to protect your draft."
  },
  "invalidTranslation": {
    "message": "Invalid translation request."
  },
  "serviceError": {
    "message": "Translation service returned $STATUS$.",
    "placeholders": {
      "status": {
        "content": "$1"
      }
    }
  },
  "emptyTranslation": {
    "message": "The translation was empty."
  },
  "readSettingsFailed": {
    "message": "Could not read settings. Reopen the extension."
  },
  "saved": {
    "message": "Saved. Open pages update automatically."
  },
  "saveFailed": {
    "message": "Could not save. Please retry."
  },
  "popupSubtitle": {
    "message": "Posts · Articles · Replies · DMs"
  },
  "popupIntro": {
    "message": "Translate posts, article blocks, replies, quote comments and DMs on X. Read bilingually and preview before sending."
  },
  "postsToggle": {
    "message": "Translate posts & articles"
  },
  "readingLanguage": {
    "message": "Post language"
  },
  "postsHint": {
    "message": "Visible posts and replies. Article details translate by visible block, with cached results."
  },
  "openChat": {
    "message": "Open X Chat"
  },
  "sidebarHint": {
    "message": "Chat settings appear beside your conversation in X Chat."
  },
  "privacyHint": {
    "message": "Text goes to the selected engine: Google Translate, Gemini API, local Ollama, or AI through AgentRelay. Skipped native-language text is not sent for translation."
  },
  "lang_en": {
    "message": "English"
  },
  "lang_es": {
    "message": "Spanish"
  },
  "lang_ja": {
    "message": "Japanese"
  },
  "lang_ko": {
    "message": "Korean"
  },
  "lang_fr": {
    "message": "French"
  },
  "lang_de": {
    "message": "German"
  },
  "lang_pt": {
    "message": "Portuguese"
  },
  "lang_ar": {
    "message": "Arabic"
  },
  "lang_ru": {
    "message": "Russian"
  },
  "lang_zh_CN": {
    "message": "Simplified Chinese"
  },
  "optsTitle": {
    "message": "Translation settings"
  },
  "readPrefs": {
    "message": "Reading preferences"
  },
  "autoPosts": {
    "message": "Translate visible posts & articles"
  },
  "readLang": {
    "message": "Reading language"
  },
  "displayMode": {
    "message": "Post display"
  },
  "bilingual": {
    "message": "Bilingual"
  },
  "replaceMode": {
    "message": "Replace in place"
  },
  "postPreview": {
    "message": "Post preview"
  },
  "sample": {
    "message": "Sample posts"
  },
  "sharedLang": {
    "message": "Also used for incoming messages."
  },
  "postEngineTitle": {
    "message": "Post translation engine"
  },
  "translationService": {
    "message": "Translation service"
  },
  "localAddress": {
    "message": "Local service address"
  },
  "accessToken": {
    "message": "Access token"
  },
  "localToken": {
    "message": "Stored only in this browser."
  },
  "aiProvider": {
    "message": "AI engine"
  },
  "existingSession": {
    "message": "Existing session"
  },
  "refreshSessions": {
    "message": "Check connection and refresh sessions"
  },
  "relayScope": {
    "message": "Posts go to the selected AI session. DMs use Google Translate."
  },
  "googleScope": {
    "message": "Posts and DMs use Google Translate."
  },
  "saveEngine": {
    "message": "Save engine"
  },
  "trialPosts": {
    "message": "Try 2 sample posts"
  },
  "trialDone": {
    "message": "Both translations are ready."
  },
  "trialResults": {
    "message": "Trial results"
  },
  "detecting": {
    "message": "Checking connection…"
  },
  "pickSession": {
    "message": "Refresh and choose a session."
  },
  "emptySessions": {
    "message": "Prepare a translation session in AgentRelay, then refresh."
  },
  "showTranslation": {
    "message": "Show translation"
  },
  "checkResult": {
    "message": "Check result"
  },
  "slowTranslation": {
    "message": "Still translating. You can keep reading."
  },
  "relayUnknown": {
    "message": "Result unconfirmed. Check the original request."
  },
  "relayInvalid": {
    "message": "Incomplete or invalid translation."
  },
  "relayFailed": {
    "message": "Translation failed."
  },
  "relayAddressError": {
    "message": "Enter an HTTP loopback address."
  },
  "relayOffline": {
    "message": "Could not reach AgentRelay. Check the address and service."
  },
  "relayAuth": {
    "message": "Check the access token."
  },
  "relayForbidden": {
    "message": "Check browser and AgentRelay origin permissions."
  },
  "relayConfigError": {
    "message": "Check the token, AI engine and session."
  },
  "relayUnavailable": {
    "message": "The selected AI engine is unavailable."
  },
  "relayMissing": {
    "message": "Session or request not found."
  },
  "relayRejected": {
    "message": "AgentRelay rejected this request."
  },
  "relayStale": {
    "message": "Settings have changed."
  },
  "relayPriorPending": {
    "message": "An earlier request is unconfirmed. Check the selected session before retrying."
  },
  "aiGuide": {
    "message": "Set up local AI translation with AgentRelay"
  },
  "replyPreview": {
    "message": "Reply translation"
  },
  "replyTarget": {
    "message": "Translate to"
  },
  "replyAuto": {
    "message": "Follow post"
  },
  "replyAutoTip": {
    "message": "Automatically detects the post's language and translates your reply into it."
  },
  "replyIntercept": {
    "message": "Intercept sending"
  },
  "replyEnabled": {
    "message": "Translate replies & quotes"
  },
  "replyPopupHint": {
    "message": "Keep your reply or quote comment in the original editor and preview its translation below. Optional interception sends the translation."
  },
  "replyTargetSetting": {
    "message": "Reply language"
  },
  "replyChooseLanguage": {
    "message": "Post language is uncertain. Choose a target language."
  },
  "replySlow": {
    "message": "AI is still translating. Please wait…"
  },
  "replyWaitingToSend": {
    "message": "Will send when the translation is ready…"
  },
  "replyEnterHint": {
    "message": "Enter sends translation · Shift + Enter adds a line"
  },
  "replyPreviewOnly": {
    "message": "Preview only · X sends your original text"
  },
  "replySendUnknown": {
    "message": "Sending is unconfirmed. Check the replies before trying again."
  },
  "replySendFailed": {
    "message": "Sending failed. Your original text is retained. Check before retrying."
  },
  "replySendBusy": {
    "message": "Sending. Please wait…"
  },
  "replyDraftChanged": {
    "message": "The draft or reply target changed. Send again when ready."
  },
  "replySenderChanged": {
    "message": "X’s publishing interface changed. Sending paused. Refresh this page."
  },
  "replyTooManyPending": {
    "message": "Too many unconfirmed translations. Check earlier results first."
  },
  "relayNotInstalled": {
    "message": "AgentRelay is not installed on this computer."
  },
  "relayNotRunning": {
    "message": "AgentRelay is installed, but not running."
  },
  "relayPortConflict": {
    "message": "The AgentRelay port is in use by another program."
  },
  "relayGuideNotInstalledBody": {
    "message": "Install and launch AgentRelay on this computer, then click Retry. The extension will automatically fetch your local address and token."
  },
  "relayGuideNotRunningBody": {
    "message": "AgentRelay is installed on this computer, but the local service is not running. Launch AgentRelay, then click Retry."
  },
  "relayGuideLearnMore": {
    "message": "Get AgentRelay"
  },
  "relayGuideRetry": {
    "message": "Retry detection"
  },
  "close": {
    "message": "Close"
  },
  "postEngineLabel": {
    "message": "Posts"
  },
  "replyEngineLabel": {
    "message": "Replies"
  },
  "chatIncomingEngineLabel": {
    "message": "Chat incoming"
  },
  "chatOutgoingEngineLabel": {
    "message": "Chat outgoing"
  },
  "geminiApiKey": {
    "message": "Gemini API Key"
  },
  "geminiGetKey": {
    "message": "Get key"
  },
  "geminiTest": {
    "message": "Test"
  },
  "geminiKeyHint": {
    "message": "Stored locally in this browser. Free keys are available in Google AI Studio."
  },
  "geminiModel": {
    "message": "Gemini model"
  },
  "multiEngineScope": {
    "message": "Each area uses its selected engine independently."
  },
  "geminiConfigError": {
    "message": "Enter your Gemini API Key."
  },
  "geminiPermissionDenied": {
    "message": "Allow access to generativelanguage.googleapis.com to use Gemini API."
  },
  "geminiConnected": {
    "message": "Gemini API connection verified."
  },
  "geminiAuth": {
    "message": "Gemini API key was rejected. Check the key."
  },
  "geminiModelError": {
    "message": "Selected Gemini model is unavailable."
  },
  "geminiRateLimit": {
    "message": "Gemini API is busy or rate-limited. Retry shortly."
  },
  "geminiOffline": {
    "message": "Could not reach Gemini API. Check your network."
  },
  "geminiFailed": {
    "message": "Gemini API translation failed."
  },
  "navProviders": {
    "message": "Translation Engines"
  },
  "navScenes": {
    "message": "Engine Assignment"
  },
  "navPreferences": {
    "message": "Preferences"
  },
  "googleDesc": {
    "message": "Free cloud translation, zero setup, enabled by default."
  },
  "relayDesc": {
    "message": "Local AI bridge with one-click install detection and token exchange."
  },
  "statusEnabled": {
    "message": "Enabled"
  },
  "statusUnconfigured": {
    "message": "Not enabled"
  },
  "enableBtn": {
    "message": "Configure"
  },
  "collapseBtn": {
    "message": "Hide"
  },
  "relayAutoEnable": {
    "message": "One-click enable"
  },
  "testPreview": {
    "message": "Test preview"
  },
  "postSceneHint": {
    "message": "Home timeline, post details, and thread tweets"
  },
  "replySceneHint": {
    "message": "Translation preview and optional send interception for replies and quote-post comments"
  },
  "chatInSceneHint": {
    "message": "Incoming messages received in X Chat"
  },
  "chatOutSceneHint": {
    "message": "Outgoing message preview before sending in X Chat"
  },
  "saveScenes": {
    "message": "Save assignments"
  },
  "themeSetting": {
    "message": "Appearance"
  },
  "themeAuto": {
    "message": "Default"
  },
  "themeLight": {
    "message": "Light"
  },
  "themeDark": {
    "message": "Dark"
  },
  "basicSettings": {
    "message": "Basic"
  },
  "advancedSettings": {
    "message": "Advanced"
  },
  "replyEngineShort": {
    "message": "Engine"
  },
  "skipNativeLanguage": {
    "message": "Skip my language"
  },
  "skipNativeLanguageHint": {
    "message": "Skip posts and replies already in your reading language. Reply and quote drafts are skipped only if they already match the target language."
  },
  "articleEngineLabel": {
    "message": "Article translation"
  },
  "articleSceneHint": {
    "message": "Article details only. Translate and cache blocks as you scroll."
  },
  "articleTranslation": {
    "message": "Article block translation"
  },
  "lang_ab": {
    "message": "Abkhaz"
  },
  "lang_ace": {
    "message": "Acehnese"
  },
  "lang_ach": {
    "message": "Acholi"
  },
  "lang_aa": {
    "message": "Afar"
  },
  "lang_af": {
    "message": "Afrikaans"
  },
  "lang_sq": {
    "message": "Albanian"
  },
  "lang_alz": {
    "message": "Alur"
  },
  "lang_am": {
    "message": "Amharic"
  },
  "lang_hy": {
    "message": "Armenian"
  },
  "lang_as": {
    "message": "Assamese"
  },
  "lang_av": {
    "message": "Avar"
  },
  "lang_awa": {
    "message": "Awadhi"
  },
  "lang_ay": {
    "message": "Aymara"
  },
  "lang_az": {
    "message": "Azerbaijani"
  },
  "lang_ban": {
    "message": "Balinese"
  },
  "lang_bal": {
    "message": "Baluchi"
  },
  "lang_bm": {
    "message": "Bambara"
  },
  "lang_bci": {
    "message": "Baoulé"
  },
  "lang_ba": {
    "message": "Bashkir"
  },
  "lang_eu": {
    "message": "Basque"
  },
  "lang_btx": {
    "message": "Batak Karo"
  },
  "lang_bts": {
    "message": "Batak Simalungun"
  },
  "lang_bbc": {
    "message": "Batak Toba"
  },
  "lang_be": {
    "message": "Belarusian"
  },
  "lang_bem": {
    "message": "Bemba"
  },
  "lang_bn": {
    "message": "Bengali"
  },
  "lang_bew": {
    "message": "Betawi"
  },
  "lang_bho": {
    "message": "Bhojpuri"
  },
  "lang_bik": {
    "message": "Bikol"
  },
  "lang_bs": {
    "message": "Bosnian"
  },
  "lang_br": {
    "message": "Breton"
  },
  "lang_bg": {
    "message": "Bulgarian"
  },
  "lang_bua": {
    "message": "Buryat"
  },
  "lang_yue": {
    "message": "Cantonese"
  },
  "lang_ca": {
    "message": "Catalan"
  },
  "lang_ceb": {
    "message": "Cebuano"
  },
  "lang_ch": {
    "message": "Chamorro"
  },
  "lang_ce": {
    "message": "Chechen"
  },
  "lang_ny": {
    "message": "Chichewa"
  },
  "lang_zh_TW": {
    "message": "Chinese (Traditional)"
  },
  "lang_chk": {
    "message": "Chuukese"
  },
  "lang_cv": {
    "message": "Chuvash"
  },
  "lang_co": {
    "message": "Corsican"
  },
  "lang_crh": {
    "message": "Crimean Tatar (Cyrillic)"
  },
  "lang_crh_Latn": {
    "message": "Crimean Tatar (Latin)"
  },
  "lang_hr": {
    "message": "Croatian"
  },
  "lang_cs": {
    "message": "Czech"
  },
  "lang_da": {
    "message": "Danish"
  },
  "lang_fa_AF": {
    "message": "Dari"
  },
  "lang_dv": {
    "message": "Dhivehi"
  },
  "lang_din": {
    "message": "Dinka"
  },
  "lang_doi": {
    "message": "Dogri"
  },
  "lang_dov": {
    "message": "Dombe"
  },
  "lang_nl": {
    "message": "Dutch"
  },
  "lang_dyu": {
    "message": "Dyula"
  },
  "lang_dz": {
    "message": "Dzongkha"
  },
  "lang_eo": {
    "message": "Esperanto"
  },
  "lang_et": {
    "message": "Estonian"
  },
  "lang_ee": {
    "message": "Ewe"
  },
  "lang_fo": {
    "message": "Faroese"
  },
  "lang_fj": {
    "message": "Fijian"
  },
  "lang_tl": {
    "message": "Filipino"
  },
  "lang_fi": {
    "message": "Finnish"
  },
  "lang_fon": {
    "message": "Fon"
  },
  "lang_fr_CA": {
    "message": "French (Canada)"
  },
  "lang_fy": {
    "message": "Frisian"
  },
  "lang_fur": {
    "message": "Friulian"
  },
  "lang_ff": {
    "message": "Fulani"
  },
  "lang_gaa": {
    "message": "Ga"
  },
  "lang_gl": {
    "message": "Galician"
  },
  "lang_ka": {
    "message": "Georgian"
  },
  "lang_el": {
    "message": "Greek"
  },
  "lang_gn": {
    "message": "Guarani"
  },
  "lang_gu": {
    "message": "Gujarati"
  },
  "lang_ht": {
    "message": "Haitian Creole"
  },
  "lang_cnh": {
    "message": "Hakha Chin"
  },
  "lang_ha": {
    "message": "Hausa"
  },
  "lang_haw": {
    "message": "Hawaiian"
  },
  "lang_iw": {
    "message": "Hebrew"
  },
  "lang_hil": {
    "message": "Hiligaynon"
  },
  "lang_hi": {
    "message": "Hindi"
  },
  "lang_hmn": {
    "message": "Hmong"
  },
  "lang_hu": {
    "message": "Hungarian"
  },
  "lang_hrx": {
    "message": "Hunsrik"
  },
  "lang_iba": {
    "message": "Iban"
  },
  "lang_is": {
    "message": "Icelandic"
  },
  "lang_ig": {
    "message": "Igbo"
  },
  "lang_ilo": {
    "message": "Ilocano"
  },
  "lang_id": {
    "message": "Indonesian"
  },
  "lang_iu_Latn": {
    "message": "Inuktut (Latin)"
  },
  "lang_iu": {
    "message": "Inuktut (Syllabics)"
  },
  "lang_ga": {
    "message": "Irish"
  },
  "lang_it": {
    "message": "Italian"
  },
  "lang_jam": {
    "message": "Jamaican Patois"
  },
  "lang_jw": {
    "message": "Javanese"
  },
  "lang_kac": {
    "message": "Jingpo"
  },
  "lang_kl": {
    "message": "Kalaallisut"
  },
  "lang_kn": {
    "message": "Kannada"
  },
  "lang_kr": {
    "message": "Kanuri"
  },
  "lang_pam": {
    "message": "Kapampangan"
  },
  "lang_kk": {
    "message": "Kazakh"
  },
  "lang_kha": {
    "message": "Khasi"
  },
  "lang_km": {
    "message": "Khmer"
  },
  "lang_cgg": {
    "message": "Kiga"
  },
  "lang_kg": {
    "message": "Kikongo"
  },
  "lang_rw": {
    "message": "Kinyarwanda"
  },
  "lang_ktu": {
    "message": "Kituba"
  },
  "lang_trp": {
    "message": "Kokborok"
  },
  "lang_kv": {
    "message": "Komi"
  },
  "lang_gom": {
    "message": "Konkani"
  },
  "lang_kri": {
    "message": "Krio"
  },
  "lang_ku": {
    "message": "Kurdish (Kurmanji)"
  },
  "lang_ckb": {
    "message": "Kurdish (Sorani)"
  },
  "lang_ky": {
    "message": "Kyrgyz"
  },
  "lang_lo": {
    "message": "Lao"
  },
  "lang_ltg": {
    "message": "Latgalian"
  },
  "lang_la": {
    "message": "Latin"
  },
  "lang_lv": {
    "message": "Latvian"
  },
  "lang_lij": {
    "message": "Ligurian"
  },
  "lang_li": {
    "message": "Limburgish"
  },
  "lang_ln": {
    "message": "Lingala"
  },
  "lang_lt": {
    "message": "Lithuanian"
  },
  "lang_lmo": {
    "message": "Lombard"
  },
  "lang_lg": {
    "message": "Luganda"
  },
  "lang_luo": {
    "message": "Luo"
  },
  "lang_lb": {
    "message": "Luxembourgish"
  },
  "lang_mk": {
    "message": "Macedonian"
  },
  "lang_mad": {
    "message": "Madurese"
  },
  "lang_mai": {
    "message": "Maithili"
  },
  "lang_mak": {
    "message": "Makassar"
  },
  "lang_mg": {
    "message": "Malagasy"
  },
  "lang_ms": {
    "message": "Malay"
  },
  "lang_ms_Arab": {
    "message": "Malay (Jawi)"
  },
  "lang_ml": {
    "message": "Malayalam"
  },
  "lang_mt": {
    "message": "Maltese"
  },
  "lang_mam": {
    "message": "Mam"
  },
  "lang_gv": {
    "message": "Manx"
  },
  "lang_mi": {
    "message": "Maori"
  },
  "lang_mr": {
    "message": "Marathi"
  },
  "lang_mh": {
    "message": "Marshallese"
  },
  "lang_mwr": {
    "message": "Marwadi"
  },
  "lang_mfe": {
    "message": "Mauritian Creole"
  },
  "lang_chm": {
    "message": "Meadow Mari"
  },
  "lang_mni_Mtei": {
    "message": "Meiteilon (Manipuri)"
  },
  "lang_min": {
    "message": "Minang"
  },
  "lang_lus": {
    "message": "Mizo"
  },
  "lang_mn": {
    "message": "Mongolian"
  },
  "lang_my": {
    "message": "Myanmar (Burmese)"
  },
  "lang_nhe": {
    "message": "Nahuatl (Eastern Huasteca)"
  },
  "lang_ndc_ZW": {
    "message": "Ndau"
  },
  "lang_nr": {
    "message": "Ndebele (South)"
  },
  "lang_new": {
    "message": "Nepalbhasa (Newari)"
  },
  "lang_ne": {
    "message": "Nepali"
  },
  "lang_bm_Nkoo": {
    "message": "NKo"
  },
  "lang_no": {
    "message": "Norwegian"
  },
  "lang_nus": {
    "message": "Nuer"
  },
  "lang_oc": {
    "message": "Occitan"
  },
  "lang_or": {
    "message": "Odia (Oriya)"
  },
  "lang_om": {
    "message": "Oromo"
  },
  "lang_os": {
    "message": "Ossetian"
  },
  "lang_pag": {
    "message": "Pangasinan"
  },
  "lang_pap": {
    "message": "Papiamento"
  },
  "lang_ps": {
    "message": "Pashto"
  },
  "lang_fa": {
    "message": "Persian"
  },
  "lang_pl": {
    "message": "Polish"
  },
  "lang_pt_PT": {
    "message": "Portuguese (Portugal)"
  },
  "lang_pa": {
    "message": "Punjabi (Gurmukhi)"
  },
  "lang_pa_Arab": {
    "message": "Punjabi (Shahmukhi)"
  },
  "lang_qu": {
    "message": "Quechua"
  },
  "lang_kek": {
    "message": "Qʼeqchiʼ"
  },
  "lang_rom": {
    "message": "Romani"
  },
  "lang_ro": {
    "message": "Romanian"
  },
  "lang_rn": {
    "message": "Rundi"
  },
  "lang_se": {
    "message": "Sami (North)"
  },
  "lang_sm": {
    "message": "Samoan"
  },
  "lang_sg": {
    "message": "Sango"
  },
  "lang_sa": {
    "message": "Sanskrit"
  },
  "lang_sat_Latn": {
    "message": "Santali (Latin)"
  },
  "lang_sat": {
    "message": "Santali (Ol Chiki)"
  },
  "lang_gd": {
    "message": "Scots Gaelic"
  },
  "lang_nso": {
    "message": "Sepedi"
  },
  "lang_sr": {
    "message": "Serbian"
  },
  "lang_st": {
    "message": "Sesotho"
  },
  "lang_crs": {
    "message": "Seychellois Creole"
  },
  "lang_shn": {
    "message": "Shan"
  },
  "lang_sn": {
    "message": "Shona"
  },
  "lang_scn": {
    "message": "Sicilian"
  },
  "lang_szl": {
    "message": "Silesian"
  },
  "lang_sd": {
    "message": "Sindhi"
  },
  "lang_si": {
    "message": "Sinhala"
  },
  "lang_sk": {
    "message": "Slovak"
  },
  "lang_sl": {
    "message": "Slovenian"
  },
  "lang_so": {
    "message": "Somali"
  },
  "lang_su": {
    "message": "Sundanese"
  },
  "lang_sus": {
    "message": "Susu"
  },
  "lang_sw": {
    "message": "Swahili"
  },
  "lang_ss": {
    "message": "Swati"
  },
  "lang_sv": {
    "message": "Swedish"
  },
  "lang_ty": {
    "message": "Tahitian"
  },
  "lang_tg": {
    "message": "Tajik"
  },
  "lang_ber_Latn": {
    "message": "Tamazight"
  },
  "lang_ber": {
    "message": "Tamazight (Tifinagh)"
  },
  "lang_ta": {
    "message": "Tamil"
  },
  "lang_tt": {
    "message": "Tatar"
  },
  "lang_te": {
    "message": "Telugu"
  },
  "lang_tet": {
    "message": "Tetum"
  },
  "lang_th": {
    "message": "Thai"
  },
  "lang_bo": {
    "message": "Tibetan"
  },
  "lang_ti": {
    "message": "Tigrinya"
  },
  "lang_tiv": {
    "message": "Tiv"
  },
  "lang_tpi": {
    "message": "Tok Pisin"
  },
  "lang_to": {
    "message": "Tongan"
  },
  "lang_lua": {
    "message": "Tshiluba"
  },
  "lang_ts": {
    "message": "Tsonga"
  },
  "lang_tn": {
    "message": "Tswana"
  },
  "lang_tcy": {
    "message": "Tulu"
  },
  "lang_tum": {
    "message": "Tumbuka"
  },
  "lang_tr": {
    "message": "Turkish"
  },
  "lang_tk": {
    "message": "Turkmen"
  },
  "lang_tyv": {
    "message": "Tuvan"
  },
  "lang_ak": {
    "message": "Twi"
  },
  "lang_udm": {
    "message": "Udmurt"
  },
  "lang_uk": {
    "message": "Ukrainian"
  },
  "lang_ur": {
    "message": "Urdu"
  },
  "lang_ug": {
    "message": "Uyghur"
  },
  "lang_uz": {
    "message": "Uzbek"
  },
  "lang_ve": {
    "message": "Venda"
  },
  "lang_vec": {
    "message": "Venetian"
  },
  "lang_vi": {
    "message": "Vietnamese"
  },
  "lang_war": {
    "message": "Waray"
  },
  "lang_cy": {
    "message": "Welsh"
  },
  "lang_wo": {
    "message": "Wolof"
  },
  "lang_xh": {
    "message": "Xhosa"
  },
  "lang_sah": {
    "message": "Yakut"
  },
  "lang_yi": {
    "message": "Yiddish"
  },
  "lang_yo": {
    "message": "Yoruba"
  },
  "lang_yua": {
    "message": "Yucatec Maya"
  },
  "lang_zap": {
    "message": "Zapotec"
  },
  "lang_zu": {
    "message": "Zulu"
  },
  "searchLanguage": {
    "message": "Search language…"
  },
  "noMatchingLanguage": {
    "message": "No matching language"
  },
  "imageToggle": {
    "message": "Translate images"
  },
  "imageEngineLabel": {
    "message": "Image translation"
  },
  "imageSceneHint": {
    "message": "Local OCR on hover and in-place text rendering"
  },
  "imgTranslateBtn": {
    "message": "Translate image"
  },
  "imgTranslating": {
    "message": "Translating…"
  },
  "imgCompareTitle": {
    "message": "$OCR$ · $ENGINE$",
    "placeholders": {
      "ocr": {
        "content": "$1"
      },
      "engine": {
        "content": "$2"
      }
    }
  },
  "imgToggleOriginal": {
    "message": "Original"
  },
  "imgCopy": {
    "message": "Copy"
  },
  "imgCopied": {
    "message": "Copied"
  },
  "imgDownload": {
    "message": "Save"
  },
  "imgZoomIn": {
    "message": "Zoom in"
  },
  "imgZoomOut": {
    "message": "Zoom out"
  },
  "imgZoomReset": {
    "message": "Reset zoom"
  },
  "imgFullscreen": {
    "message": "Fullscreen"
  },
  "imgClose": {
    "message": "Close"
  },
  "imgNoText": {
    "message": "No clear text detected in image."
  },
  "imgFailed": {
    "message": "Image translation failed. Please retry."
  },
  "ollamaPermissionDenied": {
    "message": "Allow access to your local Ollama address (127.0.0.1 or localhost)."
  },
  "replyCopy": {
    "message": "Copy translation"
  },
  "replyCopied": {
    "message": "Copied"
  },
  "replyFillInput": {
    "message": "Fill into input box"
  },
  "replyFilled": {
    "message": "Filled into input"
  },
  "replyLengthWarning": {
    "message": "Translation is ~$COUNT$/$LIMIT$ chars and may exceed the non-Premium reply limit.",
    "placeholders": {
      "count": {
        "content": "$1"
      },
      "limit": {
        "content": "$2"
      }
    }
  },
  "uiLocale": {
    "message": "en"
  }
};
  const cache = new Map();
  let language = 'en';
  try { language = chrome.i18n.getUILanguage(); } catch {}
  function t(key, substitutions = []) {
    const values = Array.isArray(substitutions) ? substitutions : [substitutions];
    const cacheKey = JSON.stringify([key, values]);
    if (cache.has(cacheKey)) return cache.get(cacheKey);
    let text = '';
    try { if (chrome.runtime?.id) text = chrome.i18n.getMessage(key, values); } catch {}
    if (!text) {
      const item = fallback[key];
      text = item?.message || '';
      for (const [name, entry] of Object.entries(item?.placeholders || {})) {
        text = text.replaceAll('$' + name.toUpperCase() + '$', String(values[Number(entry.content.slice(1)) - 1] ?? ''));
      }
    }
    cache.set(cacheKey, text);
    return text;
  }
  // A catalog-owned marker follows Chrome's actual message fallback, independently
  // of the browser locale used to choose the user's reading language.
  let uiLanguage = 'en';
  try { uiLanguage = Intl.getCanonicalLocales(t('uiLocale').replaceAll('_', '-'))[0] || 'en'; } catch {}
  const uiDirection = (() => {
    try {
      const locale = new Intl.Locale(uiLanguage);
      return (locale.getTextInfo?.() || locale.textInfo)?.direction || 'ltr';
    } catch { return 'ltr'; }
  })();
  const numberFormatter = new Intl.NumberFormat(uiLanguage);
  const formatNumber = value => numberFormatter.format(value);
  function languageTag(raw) {
    try { return Intl.getCanonicalLocales(String(raw || 'und').replaceAll('_', '-'))[0] || 'und'; }
    catch { return 'und'; }
  }
  // Google Translate web language picker, verified 2026-12-28. Keep exact service codes.
  // Source: https://translate.google.com/?hl=en (includes newer languages than Cloud NMT).
  const codes = ["ab","ace","ach","aa","af","sq","alz","am","ar","hy","as","av","awa","ay","az","ban","bal","bm","bci","ba","eu","btx","bts","bbc","be","bem","bn","bew","bho","bik","bs","br","bg","bua","yue","ca","ceb","ch","ce","ny","zh-CN","zh-TW","chk","cv","co","crh","crh-Latn","hr","cs","da","fa-AF","dv","din","doi","dov","nl","dyu","dz","en","eo","et","ee","fo","fj","tl","fi","fon","fr","fr-CA","fy","fur","ff","gaa","gl","ka","de","el","gn","gu","ht","cnh","ha","haw","iw","hil","hi","hmn","hu","hrx","iba","is","ig","ilo","id","iu-Latn","iu","ga","it","jam","ja","jw","kac","kl","kn","kr","pam","kk","kha","km","cgg","kg","rw","ktu","trp","kv","gom","ko","kri","ku","ckb","ky","lo","ltg","la","lv","lij","li","ln","lt","lmo","lg","luo","lb","mk","mad","mai","mak","mg","ms","ms-Arab","ml","mt","mam","gv","mi","mr","mh","mwr","mfe","chm","mni-Mtei","min","lus","mn","my","nhe","ndc-ZW","nr","new","ne","bm-Nkoo","no","nus","oc","or","om","os","pag","pap","ps","fa","pl","pt","pt-PT","pa","pa-Arab","qu","kek","rom","ro","rn","ru","se","sm","sg","sa","sat-Latn","sat","gd","nso","sr","st","crs","shn","sn","scn","szl","sd","si","sk","sl","so","es","su","sus","sw","ss","sv","ty","tg","ber-Latn","ber","ta","tt","te","tet","th","bo","ti","tiv","tpi","to","lua","ts","tn","tcy","tum","tr","tk","tyv","ak","udm","uk","ur","ug","uz","ve","vec","vi","war","cy","wo","xh","sah","yi","yo","yua","zap","zu"];
  const aliases = {he:'iw', jv:'jw', fil:'tl', nb:'no'};
  function translationLanguage(raw) {
    const locale = String(raw || '').replaceAll('_', '-').toLowerCase();
    const exact = codes.find(code => code.toLowerCase() === locale);
    if (exact) return exact;
    const parts = locale.split('-');
    const base = parts[0];
    if (base === 'zh') {
      if (parts.includes('hans')) return 'zh-CN';
      if (parts.includes('hant')) return 'zh-TW';
      return parts.some(part => ['tw','hk','mo'].includes(part)) ? 'zh-TW' : 'zh-CN';
    }
    const script = parts.find(part => /^[a-z]{4}$/.test(part));
    const scripted = script && codes.find(code => code.toLowerCase() === base + '-' + script);
    if (scripted) return scripted;
    const regional = codes.find(code => {
      const pair = code.toLowerCase().split('-');
      return pair[0] === base && pair[1]?.length === 2 && parts.includes(pair[1]);
    });
    if (regional) return regional;
    return aliases[base] || (codes.includes(base) ? base : '');
  }
  const readingLanguage = translationLanguage(language) || 'en';
  const common = ['en','es','ja','ko','fr','de','pt','ar','ru','zh-CN','vi'];
  const label = code => t('lang_' + code.replaceAll('-', '_'));
  let collator;
  try { collator = new Intl.Collator(uiLanguage); } catch { collator = new Intl.Collator('en'); }
  const remaining = codes.filter(code => !common.includes(code)).sort((a, b) => collator.compare(label(a), label(b)));
  const languages = [...common, ...remaining].map(code => [code, label(code)]);
  // Autonyms from MediaWiki/ICU; unverified names retain Google's English name.
  // See tests/fixtures/language-autonyms.json for source/fallback coverage.
  const nativeLanguageNames = {
    "ab": "аԥсшәа",
    "ace": "Acèh",
    "ach": "Acholi",
    "aa": "Qafár af",
    "af": "Afrikaans",
    "sq": "shqip",
    "alz": "Alur",
    "am": "አማርኛ",
    "ar": "العربية",
    "hy": "հայերեն",
    "as": "অসমীয়া",
    "av": "авар",
    "awa": "अवधी",
    "ay": "Aymar aru",
    "az": "azərbaycanca",
    "ban": "Basa Bali",
    "bal": "Baluchi",
    "bm": "bamanankan",
    "bci": "wawle",
    "ba": "башҡортса",
    "eu": "euskara",
    "btx": "Batak Karo",
    "bts": "Batak Simalungun",
    "bbc": "Batak Toba",
    "be": "беларуская",
    "bem": "Ichibemba",
    "bn": "বাংলা",
    "bew": "Betawi",
    "bho": "भोजपुरी",
    "bik": "Bikol",
    "bs": "bosanski",
    "br": "brezhoneg",
    "bg": "български",
    "bua": "буряад",
    "yue": "粵語",
    "ca": "català",
    "ceb": "Cebuano",
    "ch": "Chamoru",
    "ce": "нохчийн",
    "ny": "Chi-Chewa",
    "zh-CN": "简体中文",
    "zh-TW": "繁體中文",
    "chk": "Chuukese",
    "cv": "чӑвашла",
    "co": "corsu",
    "crh": "къырымтатарджа (Кирилл)",
    "crh-Latn": "qırımtatarca (Latin)",
    "hr": "hrvatski",
    "cs": "čeština",
    "da": "dansk",
    "fa-AF": "دری",
    "dv": "ދިވެހިބަސް",
    "din": "Thuɔŋjäŋ",
    "doi": "डोगरी",
    "dov": "Dombe",
    "nl": "Nederlands",
    "dyu": "Dyula",
    "dz": "ཇོང་ཁ",
    "en": "English",
    "eo": "Esperanto",
    "et": "eesti",
    "ee": "eʋegbe",
    "fo": "føroyskt",
    "fj": "Na Vosa Vakaviti",
    "tl": "Filipino",
    "fi": "suomi",
    "fon": "fɔ̀ngbè",
    "fr": "français",
    "fr-CA": "français canadien",
    "fy": "Frysk",
    "fur": "furlan",
    "ff": "Fulfulde",
    "gaa": "Ga",
    "gl": "galego",
    "ka": "ქართული",
    "de": "Deutsch",
    "el": "Ελληνικά",
    "gn": "Avañe'ẽ",
    "gu": "ગુજરાતી",
    "ht": "Kreyòl ayisyen",
    "cnh": "Hakha Chin",
    "ha": "Hausa",
    "haw": "Hawaiʻi",
    "iw": "עברית",
    "hil": "Ilonggo",
    "hi": "हिन्दी",
    "hmn": "Hmong",
    "hu": "magyar",
    "hrx": "Hunsrik",
    "iba": "Jaku Iban",
    "is": "íslenska",
    "ig": "Igbo",
    "ilo": "Ilokano",
    "id": "Bahasa Indonesia",
    "iu-Latn": "inuktitut",
    "iu": "ᐃᓄᒃᑎᑐᑦ",
    "ga": "Gaeilge",
    "it": "italiano",
    "jam": "Patois",
    "ja": "日本語",
    "jw": "Jawa",
    "kac": "Jingpo",
    "kl": "kalaallisut",
    "kn": "ಕನ್ನಡ",
    "kr": "kanuri",
    "pam": "Kapampangan",
    "kk": "қазақша",
    "kha": "Khasi",
    "km": "ភាសាខ្មែរ",
    "cgg": "Rukiga",
    "kg": "Kongo",
    "rw": "Ikinyarwanda",
    "ktu": "Kituba",
    "trp": "Kokborok",
    "kv": "коми",
    "gom": "गोंयची कोंकणी / Gõychi Konknni",
    "ko": "한국어",
    "kri": "Krio",
    "ku": "kurdî",
    "ckb": "کوردی",
    "ky": "кыргызча",
    "lo": "ລາວ",
    "ltg": "latgaļu",
    "la": "Latina",
    "lv": "latviešu",
    "lij": "Ligure",
    "li": "Limburgs",
    "ln": "lingála",
    "lt": "lietuvių",
    "lmo": "lombard",
    "lg": "Luganda",
    "luo": "Dholuo",
    "lb": "Lëtzebuergesch",
    "mk": "македонски",
    "mad": "Madhurâ",
    "mai": "मैथिली",
    "mak": "Makassar",
    "mg": "Malagasy",
    "ms": "Bahasa Melayu",
    "ms-Arab": "بهاس ملايو",
    "ml": "മലയാളം",
    "mt": "Malti",
    "mam": "Mam",
    "gv": "Gaelg",
    "mi": "Māori",
    "mr": "मराठी",
    "mh": "Ebon",
    "mwr": "Marwadi",
    "mfe": "kreol morisien",
    "chm": "олык марий",
    "mni-Mtei": "ꯃꯤꯇꯩ ꯂꯣꯟ",
    "min": "Minangkabau",
    "lus": "Mizo ţawng",
    "mn": "монгол",
    "my": "မြန်မာဘာသာ",
    "nhe": "Nahuatl (Eastern Huasteca)",
    "ndc-ZW": "Ndau",
    "nr": "isiNdebele seSewula",
    "new": "नेपाल भाषा",
    "ne": "नेपाली",
    "bm-Nkoo": "ߒߞߏ",
    "no": "norsk",
    "nus": "Thok Nath",
    "oc": "occitan",
    "or": "ଓଡ଼ିଆ",
    "om": "Oromoo",
    "os": "ирон",
    "pag": "Pangasinan",
    "pap": "Papiamentu",
    "ps": "پښتو",
    "fa": "فارسی",
    "pl": "polski",
    "pt": "português (Brasil)",
    "pt-PT": "português europeu",
    "pa": "ਪੰਜਾਬੀ",
    "pa-Arab": "پنجابی",
    "qu": "Runa Simi",
    "kek": "Qʼeqchiʼ",
    "rom": "Romani",
    "ro": "română",
    "rn": "ikirundi",
    "ru": "русский",
    "se": "davvisámegiella",
    "sm": "Gagana Samoa",
    "sg": "Sängö",
    "sa": "संस्कृतम्",
    "sat-Latn": "Santali (Latin)",
    "sat": "ᱥᱟᱱᱛᱟᱲᱤ",
    "gd": "Gàidhlig",
    "nso": "Sesotho sa Leboa",
    "sr": "српски / srpski",
    "st": "Sesotho",
    "crs": "Seychellois Creole",
    "shn": "တႆး",
    "sn": "chiShona",
    "scn": "sicilianu",
    "szl": "ślůnski",
    "sd": "سنڌي",
    "si": "සිංහල",
    "sk": "slovenčina",
    "sl": "slovenščina",
    "so": "Soomaaliga",
    "es": "español",
    "su": "Sunda",
    "sus": "Susu",
    "sw": "Kiswahili",
    "ss": "SiSwati",
    "sv": "svenska",
    "ty": "reo tahiti",
    "tg": "тоҷикӣ",
    "ber-Latn": "Tamazight",
    "ber": "Tamazight (Tifinagh)",
    "ta": "தமிழ்",
    "tt": "татарча / tatarça",
    "te": "తెలుగు",
    "tet": "tetun",
    "th": "ไทย",
    "bo": "བོད་ཡིག",
    "ti": "ትግርኛ",
    "tiv": "Tiv",
    "tpi": "Tok Pisin",
    "to": "lea faka-Tonga",
    "lua": "ciluba",
    "ts": "Xitsonga",
    "tn": "Setswana",
    "tcy": "ತುಳು",
    "tum": "chiTumbuka",
    "tr": "Türkçe",
    "tk": "Türkmençe",
    "tyv": "тыва дыл",
    "ak": "Akan",
    "udm": "удмурт",
    "uk": "українська",
    "ur": "اردو",
    "ug": "ئۇيغۇرچە / Uyghurche",
    "uz": "oʻzbekcha / ўзбекча",
    "ve": "Tshivenda",
    "vec": "vèneto",
    "vi": "Tiếng Việt",
    "war": "Winaray",
    "cy": "Cymraeg",
    "wo": "Wolof",
    "xh": "isiXhosa",
    "sah": "саха тыла",
    "yi": "ייִדיש",
    "yo": "Yorùbá",
    "yua": "maaya t’aan",
    "zap": "Zapotec",
    "zu": "isiZulu"
  };
  const comparable = value => value.normalize('NFKC').toLocaleLowerCase();
  const stripDiacritics = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').normalize('NFKC').toLocaleLowerCase();
  const languageOptions = languages.map(([code, translated]) => {
    const native = nativeLanguageNames[code];
    return [code, comparable(native) === comparable(translated) ? native : native + ' · ' + translated];
  });
  const languageSearchTerms = Object.fromEntries(languages.map(([code, translated]) => {
    const native = nativeLanguageNames[code] || '';
    const english = fallback['lang_' + code.replace(/-/g, '_')]?.message || '';
    const raw = [code, native, translated, english].filter(Boolean);
    const terms = new Set();
    for (const item of raw) {
      terms.add(comparable(item));
      terms.add(stripDiacritics(item));
    }
    return [code, [...terms].join('\n')];
  }));
  function localize(root = document) {
    for (const attr of ['data-i18n','data-i18n-title','data-i18n-aria-label','data-i18n-placeholder']) {
      root.querySelectorAll('[' + attr + ']').forEach(el => {
        if (attr === 'data-i18n') el.textContent = t(el.getAttribute(attr));
        else el.setAttribute(attr.slice(10), t(el.getAttribute(attr)));
      });
    }
  }
  async function matchesLanguage(text, target, marked = '') {
    const base = value => {
      const code = String(value || '').toLowerCase().split(/[-_]/)[0];
      return aliases[code] || code;
    };
    const matches = source => {
      let resolved = translationLanguage(source);
      // A detector often reports only a base language. Prefer an explicit
      // same-language script/region marker instead of skipping a conversion.
      if (!/[-_]/.test(source) && base(source) === base(marked) && /[-_]/.test(marked)) {
        resolved = translationLanguage(marked) || resolved;
      }
      return Boolean(resolved && resolved === translationLanguage(target));
    };
    try {
      const clean = text.replace(/https?:\/\/\S+/g, '').trim();
      const result = await chrome.i18n.detectLanguage(clean);
      const best = result.languages?.[0];
      if (result.isReliable && best?.percentage >= 80) return matches(best.language);
      // CLD marks short Chinese text unreliable even at 100%. Require both
      // its Chinese result and predominantly Han script; mixed or kana text
      // must keep translating rather than being skipped on a weak guess.
      const letters = clean.match(/\p{L}/gu) || [];
      const han = clean.match(/\p{Script=Han}/gu) || [];
      if (base(best?.language) === 'zh' && best.percentage >= 90 && letters.length &&
          han.length / letters.length >= 0.8 && !/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(clean)) {
        return matches('zh');
      }
    } catch {}
    return Boolean(marked && base(marked) !== 'und' && matches(marked));
  }
  globalThis.XCTI18n = { t, language, uiLanguage, uiDirection, formatNumber, languageTag, readingLanguage, languages, localize, matchesLanguage, translationLanguage, languageOptions, languageSearchTerms };
})();
