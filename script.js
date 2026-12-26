document.addEventListener('DOMContentLoaded', function () {
    // --- Helpers ---
    const t = (key, fallback) => {
        const value = window.i18n && window.i18n.t ? window.i18n.t(key) : null;
        return value || fallback;
    };

    // --- Cache DOM elements for performance and clarity ---
    const hamburgerBtn = document.getElementById('hamburger-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    const yearSpan = document.getElementById('copyright-year');
    const sections = document.querySelectorAll('section[id]');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // --- Theme Toggle ---
    const themeToggle = document.getElementById('theme-toggle');
    const themeToggleMobile = document.getElementById('theme-toggle-mobile');
    const themeToggleIcon = document.getElementById('theme-toggle-icon');
    const themeToggleIconMobile = document.getElementById('theme-toggle-icon-mobile');

    function getSystemTheme() {
        return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }

    function getStoredTheme() {
        try {
            const saved = localStorage.getItem('theme');
            return saved === 'light' || saved === 'dark' ? saved : null;
        } catch (error) {
            return null;
        }
    }

    function setThemeIcon(element, theme) {
        if (!element) return;
        const use = element.querySelector('use');
        if (use) use.setAttribute('href', theme === 'light' ? '#icon-moon' : '#icon-sun');
    }

    // Two-state toggle: null means "follow system", otherwise the literal override.
    let themeOverride = getStoredTheme();

    function applyTheme() {
        const theme = themeOverride ?? getSystemTheme();
        const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
        const metaThemeColor = document.querySelector('meta[name="theme-color"]');
        if (colorSchemeMeta) colorSchemeMeta.content = themeOverride ?? 'light dark';
        if (metaThemeColor) metaThemeColor.content = theme === 'light' ? '#f8f8f8' : '#0a0a0a';
        setThemeIcon(themeToggleIcon, theme);
        setThemeIcon(themeToggleIconMobile, theme);
    }

    function toggleTheme() {
        const current = themeOverride ?? getSystemTheme();
        const next = current === 'light' ? 'dark' : 'light';
        // Only store explicit divergence from the system preference at toggle time.
        themeOverride = next === getSystemTheme() ? null : next;
        try {
            if (themeOverride) {
                localStorage.setItem('theme', themeOverride);
            } else {
                localStorage.removeItem('theme');
            }
        } catch (error) {
            // Storage can be blocked; the scheme still updates for this page view.
        }
        applyTheme();
    }

    // Init theme (the inline head script already applied it before paint)
    applyTheme();

    if (themeToggle) themeToggle.addEventListener('click', toggleTheme);
    if (themeToggleMobile) themeToggleMobile.addEventListener('click', toggleTheme);

    // Keep in sync with overrides changed in another tab.
    window.addEventListener('storage', (event) => {
        if (event.key === 'theme' || event.key === null) {
            themeOverride = getStoredTheme();
            applyTheme();
        }
    });

    // Follow system changes while no explicit override is stored.
    window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
        if (!themeOverride) applyTheme();
    });

    // --- Scroll-Triggered Reveals (vanilla IntersectionObserver + CSS transitions) ---
    // Animations are progressive enhancement: without JS (or with reduced motion) content is visible.
    if (!prefersReducedMotion && 'IntersectionObserver' in window) {
        const revealConfigs = [
            {
                id: 'about',
                items: [
                    { selector: 'h2', x: -30 },
                    { selector: 'p', y: 15, stagger: 0.08 },
                    { selector: '.about-links a', y: 10, stagger: 0.08 },
                ],
            },
            {
                id: 'projects',
                items: [
                    { selector: 'h2', x: -30 },
                    { selector: ':scope > p', y: 15 },
                    { selector: '.card', y: 30, stagger: 0.15 },
                ],
            },
            {
                id: 'the-lab',
                items: [
                    { selector: 'h2', x: -30 },
                    { selector: '.card', y: 30, stagger: 0.1 },
                ],
            },
            {
                id: 'ux-studies',
                items: [
                    { selector: 'h2', x: -30 },
                    { selector: '.card', y: 30, stagger: 0.1 },
                ],
            },
            {
                id: 'contact',
                items: [
                    { selector: '.contact-text h2', x: -30 },
                    { selector: '.contact-text p', y: 15 },
                    { selector: '#contact-form input, #contact-form textarea, #contact-form button', y: 15, stagger: 0.08 },
                ],
            },
        ];

        const revealObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const element = entry.target;
                element.classList.add('is-visible');
                observer.unobserve(element);

                // Drop the inline custom properties and helper classes once the transition ends,
                // so effects like .card:hover keep their own transition rules.
                const delay = parseFloat(element.style.getPropertyValue('--reveal-delay')) || 0;
                window.setTimeout(() => {
                    element.classList.remove('reveal', 'is-visible');
                    element.style.removeProperty('--reveal-x');
                    element.style.removeProperty('--reveal-y');
                    element.style.removeProperty('--reveal-delay');
                }, (delay + 0.85) * 1000);
            });
        }, { rootMargin: '0px 0px -20% 0px', threshold: 0 });

        revealConfigs.forEach(({ id, items }) => {
            const section = document.getElementById(id);
            if (!section) return;

            items.forEach(({ selector, x = 0, y = 0, stagger = 0 }) => {
                section.querySelectorAll(selector).forEach((element, index) => {
                    element.style.setProperty('--reveal-x', `${x}px`);
                    element.style.setProperty('--reveal-y', `${y}px`);
                    if (stagger) {
                        element.style.setProperty('--reveal-delay', `${(index * stagger).toFixed(2)}s`);
                    }
                    element.classList.add('reveal');
                    revealObserver.observe(element);
                });
            });
        });
    }

    // Cross Field Animation
    const crossGrid = document.getElementById('cross-grid');
    const crossWidth = 30;
    const gap = 10;
    const numRows = 5;
    let numCols = 0;

    function createGrid() {
        if (!crossGrid) return;
        crossGrid.replaceChildren();
        const gridWidth = crossGrid.offsetWidth;
        numCols = Math.floor(gridWidth / (crossWidth + gap));
        crossGrid.style.gridTemplateColumns = `repeat(${numCols}, 1fr)`;

        for (let i = 0; i < numRows * numCols; i++) {
            const cross = document.createElement('div');
            cross.classList.add('cross');
            const bar1 = document.createElement('span');
            bar1.classList.add('cross-bar');
            const bar2 = document.createElement('span');
            bar2.classList.add('cross-bar');
            cross.appendChild(bar1);
            cross.appendChild(bar2);
            crossGrid.appendChild(cross);
        }
    }

    createGrid();
    window.addEventListener('resize', () => {
        clearTimeout(window.resizeTimer);
        window.resizeTimer = setTimeout(createGrid, 250);
    });

    if (crossGrid) {
        crossGrid.addEventListener('mouseover', (e) => {
            if (e.target.classList.contains('cross')) {
                const target = e.target;
                target.classList.add('active');
                setTimeout(() => {
                    target.classList.remove('active');
                }, 1000);
            }
        });
    }

    // --- Menu Handling (native modal <dialog>) ---
    if (hamburgerBtn && mobileMenu) {
        const menuCloseBtn = document.getElementById('mobile-menu-close');

        const openMenu = () => {
            if (mobileMenu.open) return;
            mobileMenu.showModal();
            hamburgerBtn.setAttribute('aria-expanded', 'true');
        };

        const closeMenu = () => {
            if (mobileMenu.open) mobileMenu.close();
        };

        hamburgerBtn.addEventListener('click', openMenu);

        if (menuCloseBtn) menuCloseBtn.addEventListener('click', closeMenu);

        // Clicking the full-screen dialog background (outside its content) dismisses it.
        mobileMenu.addEventListener('click', (e) => {
            if (e.target === mobileMenu) closeMenu();
        });

        // Close the menu after choosing a section link.
        mobileMenu.querySelectorAll('a[href^="#"]').forEach(link => {
            link.addEventListener('click', closeMenu);
        });

        // Covers Esc, light dismiss, and browser close requests in one place.
        mobileMenu.addEventListener('close', () => {
            hamburgerBtn.setAttribute('aria-expanded', 'false');
        });

        // Close the mobile menu if the viewport grows past the breakpoint.
        window.addEventListener('resize', () => {
            if (window.innerWidth > 768 && mobileMenu.open) closeMenu();
        });
    }

    // --- AJAX Form ---
    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
        // Keep aria-invalid in sync with the visual :user-invalid state.
        const syncFieldValidity = (field) => {
            if (!field.matches?.('input, select, textarea')) return;
            field.setAttribute('aria-invalid', field.matches(':user-invalid') ? 'true' : 'false');
        };

        const formFields = contactForm.querySelectorAll('input:not([type="hidden"]), select, textarea');
        formFields.forEach(syncFieldValidity);
        contactForm.addEventListener('blur', (e) => syncFieldValidity(e.target), true);
        contactForm.addEventListener('input', (e) => syncFieldValidity(e.target));
        contactForm.addEventListener('change', (e) => syncFieldValidity(e.target));
        contactForm.addEventListener('invalid', (e) => {
            e.target.setAttribute('aria-invalid', 'true');
        }, true);

        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = contactForm.querySelector('button[type="submit"]');
            const status = document.getElementById('form-status');
            const idleLabel = submitBtn.textContent;

            submitBtn.textContent = t('contact.sending', 'Sending...');
            submitBtn.disabled = true;
            submitBtn.setAttribute('aria-busy', 'true');
            if (status) status.textContent = '';

            const timeoutSignal = typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal
                ? AbortSignal.timeout(15000)
                : undefined;

            try {
                const response = await fetch('https://api.web3forms.com/submit', {
                    method: 'POST',
                    body: new FormData(contactForm),
                    signal: timeoutSignal
                });

                if (!response.ok) throw new Error(`HTTP ${response.status}`);

                const success = document.createElement('div');
                success.className = 'form-success-message is-visible';
                success.setAttribute('role', 'status');
                success.setAttribute('tabindex', '-1');

                const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
                icon.setAttribute('class', 'icon');
                icon.setAttribute('aria-hidden', 'true');
                icon.setAttribute('focusable', 'false');
                const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
                use.setAttribute('href', '#icon-check');
                icon.append(use);

                const title = document.createElement('h3');
                title.textContent = t('contact.success_title', 'Message sent!');
                const body = document.createElement('p');
                body.textContent = t('contact.success_body', 'Mikel will get back to you soon.');

                success.append(icon, title, body);
                contactForm.replaceChildren(success);
                success.focus();

                if (typeof gtag === 'function') {
                    gtag('event', 'contact_submit', { form_id: 'contact-form' });
                }
            } catch (error) {
                submitBtn.textContent = idleLabel;
                submitBtn.disabled = false;
                submitBtn.removeAttribute('aria-busy');
                const timedOut = error instanceof DOMException && error.name === 'TimeoutError';
                if (status) {
                    status.textContent = timedOut
                        ? t('contact.timeout', 'The request timed out. Please check your connection and try again.')
                        : t('contact.error', 'The message could not be sent. Please try again.');
                }
            }
        });
    }

    if (yearSpan) yearSpan.textContent = new Date().getFullYear();

    // --- Active Nav ---
    const navLinks = document.querySelectorAll('.nav-list a[href^="#"], .mobile-nav-links a[href^="#"]');

    if (typeof CSS !== 'undefined' && CSS.supports('scroll-target-group: auto')) {
        const syncAriaCurrent = () => {
            const currentHrefs = new Set(
                Array.from(
                    document.querySelectorAll('.nav-list a:target-current, .mobile-nav-links a:target-current'),
                    (link) => link.getAttribute('href')
                )
            );
            navLinks.forEach((link) => {
                link.setAttribute('aria-current', currentHrefs.has(link.getAttribute('href')) ? 'true' : 'false');
            });
        };
        syncAriaCurrent();
        document.addEventListener('scrollend', syncAriaCurrent);
    } else {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                const id = entry.target.getAttribute('id');
                navLinks.forEach(link => {
                    const isActive = link.getAttribute('href') === `#${id}`;
                    link.classList.toggle('target-current', isActive);
                    link.setAttribute('aria-current', isActive ? 'true' : 'false');
                });
            });
        }, { rootMargin: '-50% 0px -50% 0px', threshold: 0 });

        sections.forEach(section => observer.observe(section));
    }
});
