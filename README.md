# Mikel Aramendia · Portfolio
### [mendiak.github.io/portfolio](https://mendiak.github.io/portfolio/)

![Portfolio Preview](./assets/images/og.jpg)

Portfolio of Mikel Aramendia, a frontend developer and UX designer in Barcelona. A personal web sanctuary and experimental playground focused on **Swiss Design** principles: minimalism, modularity, and typographic clarity. Built with a "Vanilla First" philosophy.

---

## 📐 Design Philosophy
This project is an exploration of the **International Typographic Style**. It prioritizes:
- **Modular Grids:** Systematic layouts that ensure visual balance.
- **Minimalist Aesthetic:** Stripping away the unnecessary to let content speak.
- **Interactive Nuance:** Subtle, purposeful motion that enhances rather than distracts.

## 🚀 Key Features
- **Bilingual, statically rendered pages:** English lives at `/` (`index.html`); Spanish is pre-rendered at `/es/` from `locales/es.json`, with reciprocal `hreflang`, self-referencing canonicals and localized metadata.
- **Custom i18n runtime:** A tiny vanilla JavaScript module loads only the active page's locale file for dynamic UI strings (menu labels, contact form feedback) — no client-side page translation, no language flicker.
- **Interactive Motion:** Smooth, scroll-triggered reveals and hero animation built with CSS transitions and a small `IntersectionObserver` script (no animation library, respects `prefers-reduced-motion`).
- **Dark Mode:** A refined theme system with manual override and system preference detection.
- **Accessible by Default:** Keyboard-friendly dialog menu, visible focus states, accessible color contrast, reduced motion support and bilingual form feedback.
- **Performance-minded:** Optimized WebP assets, self-hosted variable fonts with `font-display: swap`, analytics loaded after first interaction/idle, no icon font and a lean static payload.
- **Open Source Showcase:** Integrated GitHub connectivity for featured projects.
- **Responsive Architecture:** Fluid layouts designed to be readable across all viewport scales.

## 🛠️ Tech Stack
- **Languages:** HTML5, CSS3 (Custom Properties), JavaScript (ES6+).
- **Motion:** Native CSS animations + `IntersectionObserver` (no third-party animation runtime).
- **Analytics:** GA4 via `gtag.js`, deferred until first interaction or 5s after load to keep the main thread free during load.
- **Tools:** Node.js (build script only, no dependencies) and static files. Run `npm run build` after editing copy to regenerate `es/index.html` and `sitemap.xml`.

## 📂 Project Structure
```text
├── assets/
│   ├── fonts/       # Self-hosted Inter & Geist Mono (woff2) + custom display font
│   └── images/      # Optimized webp images, favicon and social preview
├── locales/         # en.json / es.json translations, metadata and schema strings
├── scripts/
│   └── build.mjs    # Zero-dependency build: es/index.html + sitemap.xml + validations
├── es/
│   └── index.html   # Generated Spanish page (do not edit by hand)
├── i18n.js          # Loads the active locale for runtime strings (t())
├── script.js        # Main interactive logic, scroll reveals + GA4 contact event
├── styles.css       # Swiss Design system, variables, @font-face and reveal motion
├── index.html       # English page (source template with data-i18n keys)
├── 404.html         # Branded not-found page (noindex) linking to both languages
├── sitemap.xml      # Generated sitemap with en/es hreflang alternates
├── robots.txt       # Crawler rules and sitemap reference
└── package.json     # npm run build / npm run serve
```

## ⌨️ Development
Clone the repository, make sure you have Node.js 18+ and serve the root directory with any static server:

```bash
git clone https://github.com/Mendiak/portfolio.git
cd portfolio
npm run build      # after editing index.html, locales/*.json or adding content
npm run serve      # or: python -m http.server 8000
```

Then open `http://localhost:8000/` (English) or `http://localhost:8000/es/` (Spanish).

### Editing copy or metadata
1. Edit the English copy/markup in `index.html` (elements carry `data-i18n` / `data-i18n-attr` keys).
2. Mirror the text in `locales/en.json` (runtime strings + validation) and translate it in `locales/es.json` (also holds `meta` and `schema` strings for the Spanish page).
3. Run `npm run build`. The script translates the Spanish page, strips the `data-i18n` attributes, rewrites asset paths for `/es/`, localizes JSON-LD, regenerates `sitemap.xml` with today's `lastmod` (or pass `--lastmod=YYYY-MM-DD`) and fails on missing translations, broken local references or SEO regressions (title/description length warnings, multiple H1s, missing alt text, missing hreflang/canonical).

### SEO / analytics notes
- Canonical English URL: `https://mendiak.github.io/portfolio/` — Spanish: `https://mendiak.github.io/portfolio/es/`. Keep `hreflang` pairs in both HTML pages and in `sitemap.xml` in sync.
- After deploying, resubmit `sitemap.xml` in Google Search Console if URLs changed.
- The contact form fires a `contact_submit` GA4 event on success; mark it as a key event in GA4 Admin → Events.

## 📄 License
This project is open-source and available under the [MIT License](./LICENSE).

---
*Created by [Mikel Aramendia](https://www.linkedin.com/in/mikel-aramendia-lacalle/)*
