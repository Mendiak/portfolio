// i18n.js - Runtime strings for the current page language.
// Page copy and metadata are rendered statically per URL (English at /, Spanish at /es/),
// so this module only loads the locale file for the active document language.
(function () {
    'use strict';

    const SUPPORTED_LANGS = ['en', 'es'];
    const DEFAULT_LANG = 'en';

    // Captured synchronously: document.currentScript is null after this turn.
    const scriptSrc = document.currentScript && document.currentScript.src;

    function detectLang() {
        const lang = (document.documentElement.lang || '').toLowerCase().slice(0, 2);
        return SUPPORTED_LANGS.includes(lang) ? lang : DEFAULT_LANG;
    }

    function localeUrl(lang) {
        const relative = `./locales/${lang}.json`;
        return scriptSrc ? new URL(relative, scriptSrc).href : new URL(relative, document.baseURI).href;
    }

    // Get nested value from object using dot notation
    function getNestedValue(obj, path) {
        return path.split('.').reduce((current, key) => current && current[key], obj);
    }

    const currentLang = detectLang();
    let translations = {};

    async function loadTranslations(lang) {
        try {
            const response = await fetch(localeUrl(lang));
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            return await response.json();
        } catch (error) {
            console.error(`Error loading translations for ${lang}:`, error);
            return null;
        }
    }

    const ready = loadTranslations(currentLang).then((data) => {
        if (data) translations = data;
        return translations;
    });

    // Remove the legacy preference used by the old client-side language switcher.
    try {
        localStorage.removeItem('lang');
    } catch (error) {
        // Storage can be blocked; nothing to clean up.
    }

    // Expose API for external use (script.js reads UI strings through t()).
    window.i18n = {
        getCurrentLang: () => currentLang,
        getSupportedLangs: () => [...SUPPORTED_LANGS],
        getTranslations: () => translations,
        ready,
        t: (key) => getNestedValue(translations, key)
    };

    console.log(
        "%c Hello world! %c I see you're checking under the hood. 🚀\n%cInterested in the source code? Check it out at: https://github.com/Mendiak/portfolio",
        "color: #ffb94f; font-weight: bold; font-size: 1.2rem;",
        "color: inherit; font-size: 1rem;",
        "color: #888; font-size: 0.9rem;"
    );
})();
