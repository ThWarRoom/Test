/* ================================================================
   WAR ROOM TEMPLATE — app.js
   Single-page-style router using fetch() + hash navigation.
   Zero external dependencies. Event delegation throughout so
   that owner-duplicated cards in /content/*.html never need
   their own JavaScript to work.
   ================================================================ */

(() => {
  'use strict';

  /* ----------------------------------------------------------
     Route map — key: nav id, value: content fragment path
  ---------------------------------------------------------- */
  const ROUTES = {
    home:          'content/home.html',
    rules:         'content/rules.html',
    shop:          'content/shop.html',
    persiancoin:   'content/persiancoin.html',
    announcements: 'content/announcements.html',
    downloads:     'content/downloads.html',
    gallery:       'content/gallery.html',
    faq:           'content/faq.html',
    changelog:     'content/changelog.html',
    creator:       'content/creator.html',
  };
  const DEFAULT_ROUTE = 'home';

  const app = document.getElementById('app');
  const navLinks = document.querySelectorAll('.nav-link');
  const navLinksWrap = document.getElementById('navLinks');
  const navToggle = document.getElementById('navToggle');
  const navOverlay = document.getElementById('navOverlay');
  const navbar = document.getElementById('navbar');
  const backToTop = document.getElementById('backToTop');
  const lightbox = document.getElementById('lightbox');

  let isLoading = false;

  /* ----------------------------------------------------------
     Router
  ---------------------------------------------------------- */
  async function loadRoute(routeKey, { skipHashUpdate = false } = {}) {
    const key = ROUTES[routeKey] ? routeKey : DEFAULT_ROUTE;
    if (isLoading) return;
    isLoading = true;

    setActiveNav(key);
    if (!skipHashUpdate) {
      history.pushState(null, '', `#${key}`);
    }

    // fade out current content
    app.classList.remove('in');

    await wait(180);

    app.innerHTML = `
      <div class="route-loading">
        <div class="spinner"></div>
        <span>Loading transmission…</span>
      </div>
    `;

    try {
      const res = await fetch(ROUTES[key], { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      app.innerHTML = html;
    } catch (err) {
      app.innerHTML = buildErrorMarkup(err);
    }

    requestAnimationFrame(() => {
      app.classList.add('in');
    });

    window.scrollTo({ top: 0, behavior: 'auto' });

    // Run page-specific enhancements after fragment injection
    enhanceLoadedContent();

    isLoading = false;
  }

  function buildErrorMarkup(err) {
    return `
      <div class="container">
        <div class="route-error">
          <svg class="icon"><use href="#icon-flag"></use></svg>
          <h3>Page failed to load</h3>
          <p>This template loads pages with <code>fetch()</code>, which most browsers block when a file is opened directly (the <code>file://</code> protocol).</p>
          <p>Run this folder through a local server, or upload it to any web host / GitHub Pages, then open it from <code>http://</code> or <code>https://</code> instead.</p>
          <code>${escapeHtml(err.message || 'fetch failed')}</code>
        </div>
      </div>
    `;
  }

  function setActiveNav(key) {
    navLinks.forEach(link => {
      link.classList.toggle('active', link.dataset.route === key);
    });
  }

  function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  /* ----------------------------------------------------------
     Hash-based navigation (supports back/forward + bookmarking)
  ---------------------------------------------------------- */
  function currentRouteFromHash() {
    const hash = location.hash.replace('#', '');
    return ROUTES[hash] ? hash : DEFAULT_ROUTE;
  }

  window.addEventListener('popstate', () => {
    loadRoute(currentRouteFromHash(), { skipHashUpdate: true });
  });

  /* Delegated route-link handling: covers the static navbar AND
     any [data-route] link the owner adds inside a content
     fragment (e.g. a "Read the Rules" button on the home page). */
  document.addEventListener('click', (e) => {
    const link = e.target.closest('[data-route]');
    if (!link) return;
    e.preventDefault();
    const key = link.dataset.route;
    closeMobileNav();
    loadRoute(key);
  });

  /* ----------------------------------------------------------
     Mobile nav
  ---------------------------------------------------------- */
  function openMobileNav() {
    navLinksWrap.classList.add('open');
    navOverlay.classList.add('open');
  }
  function closeMobileNav() {
    navLinksWrap.classList.remove('open');
    navOverlay.classList.remove('open');
  }
  if (navToggle) {
    navToggle.addEventListener('click', () => {
      navLinksWrap.classList.contains('open') ? closeMobileNav() : openMobileNav();
    });
  }
  if (navOverlay) {
    navOverlay.addEventListener('click', closeMobileNav);
  }

  /* ----------------------------------------------------------
     Navbar scroll state + back-to-top visibility
  ---------------------------------------------------------- */
  let scrollTicking = false;
  window.addEventListener('scroll', () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      navbar.classList.toggle('scrolled', y > 30);
      backToTop.classList.toggle('visible', y > 480);
      scrollTicking = false;
    });
  });

  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ----------------------------------------------------------
     Event delegation for dynamically-injected content
     (FAQ accordion + gallery lightbox). Attached once to #app,
     so any number of owner-duplicated cards work automatically
     with zero per-card JavaScript.
  ---------------------------------------------------------- */
  app.addEventListener('click', (e) => {

    // FAQ accordion toggle
    const question = e.target.closest('.faq-question');
    if (question) {
      const item = question.closest('.faq-item');
      const wrap = item.querySelector('.faq-answer-wrap');
      const isOpen = item.classList.contains('open');

      // close other open items for a clean accordion feel
      app.querySelectorAll('.faq-item.open').forEach(openItem => {
        if (openItem !== item) {
          openItem.classList.remove('open');
          openItem.querySelector('.faq-answer-wrap').style.maxHeight = '0px';
          openItem.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
        }
      });

      if (isOpen) {
        item.classList.remove('open');
        wrap.style.maxHeight = '0px';
        question.setAttribute('aria-expanded', 'false');
      } else {
        item.classList.add('open');
        wrap.style.maxHeight = wrap.scrollHeight + 'px';
        question.setAttribute('aria-expanded', 'true');
      }
      return;
    }

    // Gallery lightbox open
    const galleryItem = e.target.closest('.gallery-item');
    if (galleryItem) {
      const img = galleryItem.querySelector('img');
      if (img && img.src && lightbox) {
        openLightbox(img.src, img.alt);
      }
      return;
    }
  });

  /* recalc open FAQ heights on resize (text reflow) */
  window.addEventListener('resize', () => {
    app.querySelectorAll('.faq-item.open .faq-answer-wrap').forEach(wrap => {
      wrap.style.maxHeight = wrap.scrollHeight + 'px';
    });
  });

  /* ----------------------------------------------------------
     Lightbox
  ---------------------------------------------------------- */
  function openLightbox(src, alt) {
    const img = lightbox.querySelector('img');
    img.src = src;
    img.alt = alt || '';
    lightbox.classList.add('open');
  }
  function closeLightbox() {
    lightbox.classList.remove('open');
    lightbox.querySelector('img').src = '';
  }
  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox || e.target.closest('.lightbox-close')) {
        closeLightbox();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeLightbox();
    });
  }

  /* ----------------------------------------------------------
     Per-route enhancement hook (image fallback icons, etc.)
     Runs after every fragment injection.
  ---------------------------------------------------------- */
  function enhanceLoadedContent() {
    // Image placeholder fallback: if an <img data-fallback-icon="x">
    // fails to load (owner hasn't added the asset yet), show the
    // referenced sprite icon instead of a broken image.
    app.querySelectorAll('img[data-fallback-icon]').forEach(img => {
      img.addEventListener('error', () => {
        const wrap = img.closest('.gallery-item, .with-image-fallback');
        if (!wrap) return;
        img.style.display = 'none';
        let ph = wrap.querySelector('.placeholder');
        if (!ph) {
          ph = document.createElement('div');
          ph.className = 'placeholder';
          ph.innerHTML = `<svg class="icon"><use href="#icon-${img.dataset.fallbackIcon}"></use></svg>`;
          wrap.appendChild(ph);
        }
      }, { once: true });
    });
  }

  /* ----------------------------------------------------------
     Boot
  ---------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    loadRoute(currentRouteFromHash(), { skipHashUpdate: true });
  });

})();
