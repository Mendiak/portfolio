#!/usr/bin/env node
/**
 * Build script for the portfolio static site.
 *
 * Source of truth:
 *   - index.html         English page (also the HTML template, with data-i18n keys)
 *   - locales/*.json     Copy for runtime strings + Spanish page + schema translations
 *
 * Outputs:
 *   - es/index.html      Static Spanish page (same URL structure, own canonical + hreflang)
 *   - sitemap.xml        Both language URLs with reciprocal hreflang alternates
 *
 * Usage:
 *   node scripts/build.mjs [--lastmod=YYYY-MM-DD]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const BASE_URL = 'https://mendiak.github.io/portfolio/';
const ES_URL = `${BASE_URL}es/`;

const PAGES = {
    en: { lang: 'en', url: BASE_URL, output: 'index.html', ogLocale: 'en_US', ogLocaleAlt: 'es_ES' },
    es: { lang: 'es', url: ES_URL, output: 'es/index.html', ogLocale: 'es_ES', ogLocaleAlt: 'en_US' }
};

const errors = [];
const warnings = [];

function readJson(relativePath) {
    const fullPath = path.join(ROOT, relativePath);
    try {
        return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    } catch (error) {
        errors.push(`Cannot read ${relativePath}: ${error.message}`);
        return {};
    }
}

function getPath(obj, key) {
    return key.split('.').reduce((current, part) => (current == null ? undefined : current[part]), obj);
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function escapeAttr(value) {
    return escapeHtml(value).replace(/"/g, '&quot;');
}

function decodeEntities(value) {
    return value
        .replace(/&quot;/g, '"')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&');
}

function getLastmod() {
    const arg = process.argv.find((a) => a.startsWith('--lastmod='));
    const value = arg ? arg.slice('--lastmod='.length) : new Date().toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        errors.push(`Invalid --lastmod value "${value}" (expected YYYY-MM-DD)`);
    }
    return value;
}

function setAttr(attrs, name, value) {
    const escaped = escapeAttr(value);
    const pattern = new RegExp(`(\\s${name}=")[^"]*(")`);
    if (pattern.test(attrs)) {
        return attrs.replace(pattern, `$1${escaped}$2`);
    }
    const selfClosing = /\s*\/\s*$/.test(attrs);
    const body = attrs.replace(/\s*\/\s*$/, '');
    return `${body} ${name}="${escaped}"${selfClosing ? ' /' : ''}`;
}

function collectI18nKeys(html) {
    const textKeys = [];
    const attrKeys = [];
    for (const match of html.matchAll(/<[a-zA-Z][\w-]*\s[^<>]*?\bdata-i18n="([^"]+)"/g)) {
        textKeys.push(match[1]);
    }
    for (const match of html.matchAll(/\bdata-i18n-attr(?:-aria)?="([^"]+)"/g)) {
        for (const pair of match[1].split(',')) {
            const [attrName, key] = pair.split('|').map((part) => part.trim());
            if (attrName && key) attrKeys.push({ attrName, key });
        }
    }
    return { textKeys, attrKeys };
}

/**
 * Translate data-i18n leaf elements and data-i18n-attr / data-i18n-attr-aria attributes.
 * Elements with data-i18n must contain text only (no child tags).
 */
function localizeHtml(sourceHtml, locale) {
    let html = sourceHtml;

    html = html.replace(
        /<([a-zA-Z][\w-]*)(\s[^<>]*?\bdata-i18n="([^"]+)"[^<>]*?)>([^<>]*)<\/\1>/g,
        (full, tag, attrs, key, text) => {
            const value = getPath(locale, key);
            if (value === undefined || value === null) {
                return full;
            }
            return `<${tag}${attrs}>${escapeHtml(value)}</${tag}>`;
        }
    );

    html = html.replace(
        /<([a-zA-Z][\w-]*)(\s[^<>]*?\bdata-i18n-attr(?:-aria)?="[^"]+"[^<>]*?)>/g,
        (full, tag, attrs) => {
            let nextAttrs = attrs;
            for (const match of attrs.matchAll(/\bdata-i18n-attr(?:-aria)?="([^"]+)"/g)) {
                for (const pair of match[1].split(',')) {
                    const [attrName, key] = pair.split('|').map((part) => part.trim());
                    if (!attrName || !key) continue;
                    const value = getPath(locale, key);
                    if (value === undefined || value === null) continue;
                    nextAttrs = setAttr(nextAttrs, attrName, value);
                }
            }
            return `<${tag}${nextAttrs}>`;
        }
    );

    return html;
}

function stripI18nAttributes(html) {
    return html.replace(/\sdata-i18n(?:-attr(?:-aria)?)?="[^"]*"/g, '');
}

function localizeJsonLd(html, page, locale) {
    const schema = locale.schema || {};
    return html.replace(
        /<script type="application\/ld\+json">\s*([\s\S]*?)<\/script>/g,
        (full, json) => {
            let data;
            try {
                data = JSON.parse(json);
            } catch (error) {
                errors.push(`Invalid JSON-LD: ${error.message}`);
                return full;
            }
            const nodes = Array.isArray(data['@graph']) ? data['@graph'] : [data];
            for (const node of nodes) {
                switch (node['@type']) {
                    case 'ProfilePage':
                        node['@id'] = `${page.url}#profilepage`;
                        node.url = page.url;
                        node.name = schema.profile_name;
                        node.description = schema.profile_description;
                        node.inLanguage = page.lang;
                        break;
                    case 'Person':
                        node.jobTitle = schema.job_title;
                        node.description = schema.person_description;
                        break;
                    case 'WebSite':
                        node.description = schema.site_description;
                        break;
                    default:
                        break;
                }
            }
            return `<script type="application/ld+json">\n${JSON.stringify(data, null, 2)}\n</script>`;
        }
    );
}

function applyHeadForPage(html, page) {
    let out = html;
    out = out.replace(/<html lang="[^"]*">/, `<html lang="${page.lang}">`);
    out = out.replace(
        /<link rel="canonical" href="[^"]*">/,
        `<link rel="canonical" href="${page.url}">`
    );
    out = out.replace(
        /<meta property="og:url" content="[^"]*">/,
        `<meta property="og:url" content="${page.url}">`
    );
    out = out.replace(
        /<meta name="twitter:url" content="[^"]*">/,
        `<meta name="twitter:url" content="${page.url}">`
    );
    out = out.replace(
        /<meta property="og:locale" content="[^"]*">/,
        `<meta property="og:locale" content="${page.ogLocale}">`
    );
    out = out.replace(
        /<meta property="og:locale:alternate" content="[^"]*">/,
        `<meta property="og:locale:alternate" content="${page.ogLocaleAlt}">`
    );
    return out;
}

/** Rewrite root-relative "./..." references for a page living in a subdirectory (/es/). */
function rewritePathsForSubdirectory(html) {
    let out = html;
    out = out.replace(/\bhref="\.\/assets\//g, 'href="../assets/');
    out = out.replace(/\bsrc="\.\/assets\//g, 'src="../assets/');
    out = out.replace(/\bhref="styles\.css"/g, 'href="../styles.css"');
    out = out.replace(/\bsrc="\.\/i18n\.js"/g, 'src="../i18n.js"');
    out = out.replace(/\bsrc="\.\/script\.js"/g, 'src="../script.js"');
    out = out.replace(/\bhref="\.\/es\/"/g, 'href="../"');
    // The language switcher on the Spanish page points back to English.
    out = out.replace(/<a id="lang-toggle(?:-mobile)?"[^>]*>/g, (tag) =>
        tag.replace('hreflang="es"', 'hreflang="en"').replace(' lang="es"', ' lang="en"')
    );
    return out;
}

function buildSitemap(lastmod) {
    const alternates = [
        `    <xhtml:link rel="alternate" hreflang="en" href="${BASE_URL}" />`,
        `    <xhtml:link rel="alternate" hreflang="es" href="${ES_URL}" />`,
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${BASE_URL}" />`
    ].join('\n');

    const entries = [BASE_URL, ES_URL]
        .map(
            (url) =>
                `  <url>\n    <loc>${url}</loc>\n${alternates}\n    <lastmod>${lastmod}</lastmod>\n  </url>`
        )
        .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries}\n</urlset>\n`;
}

function validateKeys(html, en, es) {
    const { textKeys, attrKeys } = collectI18nKeys(html);
    for (const key of textKeys) {
        if (!getPath(es, key)) errors.push(`Missing Spanish translation: ${key}`);
        if (!getPath(en, key)) warnings.push(`Missing English locale value: ${key}`);
    }
    for (const { key } of attrKeys) {
        if (!getPath(es, key)) errors.push(`Missing Spanish translation: ${key}`);
        if (!getPath(en, key)) warnings.push(`Missing English locale value: ${key}`);
    }
}

function validateLocalReferences(html, pageDir) {
    for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
        const ref = match[1];
        if (/^(?:https?:|mailto:|tel:|#|javascript:)/i.test(ref) || ref === '') continue;
        const resolved = path.resolve(pageDir, ref.split('#')[0].split('?')[0]);
        if (!fs.existsSync(resolved)) {
            errors.push(`Broken local reference in ${path.relative(ROOT, pageDir)}: ${ref}`);
        }
    }
}

function validateSeo(html, page, { allowI18n = false } = {}) {
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/);
    const descriptionMatch = html.match(/<meta name="description"[^>]*content="([^"]*)"/);
    const title = titleMatch ? decodeEntities(titleMatch[1]) : '';
    const description = descriptionMatch ? decodeEntities(descriptionMatch[1]) : '';

    if (!title) errors.push(`${page.output}: missing <title>`);
    if (!description) errors.push(`${page.output}: missing meta description`);
    if (title.length < 30 || title.length > 60) {
        warnings.push(`${page.output}: <title> is ${title.length} characters (aim for 30-60): "${title}"`);
    }
    if (description.length < 70 || description.length > 160) {
        warnings.push(`${page.output}: meta description is ${description.length} characters (aim for 70-160)`);
    }
    if (!/<meta name="robots" content="index, follow/.test(html)) {
        errors.push(`${page.output}: missing indexable robots meta`);
    }
    if (!/<link rel="canonical" href="[^"]+">/.test(html)) {
        errors.push(`${page.output}: missing canonical link`);
    }
    if (!/hreflang="es"/.test(html) || !/hreflang="x-default"/.test(html)) {
        errors.push(`${page.output}: missing hreflang alternates`);
    }
    const h1Count = (html.match(/<h1[\s>]/g) || []).length;
    if (h1Count !== 1) errors.push(`${page.output}: expected exactly one <h1>, found ${h1Count}`);
    if (!allowI18n && /data-i18n/.test(html)) {
        errors.push(`${page.output}: untranslated data-i18n attributes left behind`);
    }
    if (/<img(?![^>]*\balt=)/.test(html)) errors.push(`${page.output}: image without alt attribute`);
}

function main() {
    const lastmod = getLastmod();
    const en = readJson('locales/en.json');
    const es = readJson('locales/es.json');
    const sourceHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

    const esDir = path.join(ROOT, 'es');
    fs.mkdirSync(esDir, { recursive: true });

    validateKeys(sourceHtml, en, es);
    validateSeo(applyHeadForPage(sourceHtml, PAGES.en), PAGES.en, { allowI18n: true });
    validateLocalReferences(sourceHtml, ROOT);

    // --- Spanish page ---
    let esHtml = localizeHtml(sourceHtml, es);
    esHtml = localizeJsonLd(esHtml, PAGES.es, es);
    esHtml = applyHeadForPage(esHtml, PAGES.es);
    esHtml = rewritePathsForSubdirectory(esHtml);
    esHtml = stripI18nAttributes(esHtml);
    esHtml = esHtml.replace(
        '<!DOCTYPE html>',
        '<!DOCTYPE html>\n<!-- Generated by scripts/build.mjs from index.html + locales/es.json. Edit those files and run `npm run build`. -->'
    );

    // Spanish metadata comes from es.json (the template src values are English).
    esHtml = esHtml.replace(
        /<title[^>]*>[\s\S]*?<\/title>/,
        `<title>${escapeHtml(es.meta.title)}</title>`
    );
    esHtml = esHtml.replace(
        /<meta name="description"([^>]*?)content="[^"]*"/,
        `<meta name="description"$1content="${escapeAttr(es.meta.description)}"`
    );

    validateSeo(esHtml, PAGES.es);
    validateLocalReferences(esHtml, esDir);

    if (errors.length) {
        console.error('Build failed:');
        for (const error of errors) console.error(`  ✗ ${error}`);
        process.exit(1);
    }

    fs.writeFileSync(path.join(ROOT, PAGES.es.output), esHtml, 'utf8');
    fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), buildSitemap(lastmod), 'utf8');

    for (const warning of warnings) console.warn(`  ! ${warning}`);
    console.log(`Built ${PAGES.es.output} and sitemap.xml (lastmod ${lastmod}).`);
    if (warnings.length) console.log(`${warnings.length} warning(s).`);
}

main();
