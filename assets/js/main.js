/* Awadh Hospital Pharmacy — shared interactions (no dependencies) */
(function () {
  'use strict';

  var doc = document;

  /* ---------- Mobile section menu ---------- */
  function initMenu() {
    var toggle = doc.querySelector('[data-menu-toggle]');
    var list = doc.getElementById('section-menu');
    if (!toggle || !list) return;

    var openLabel = toggle.getAttribute('aria-label') || '';
    var closeLabel = toggle.getAttribute('data-label-close') || openLabel;

    function setOpen(open, restoreFocus) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? closeLabel : openLabel);
      list.classList.toggle('is-open', open);
      if (!open && restoreFocus) toggle.focus();
    }

    toggle.addEventListener('click', function () {
      var isOpen = toggle.getAttribute('aria-expanded') === 'true';
      setOpen(!isOpen, false);
    });

    list.addEventListener('click', function (event) {
      if (event.target.closest('a')) setOpen(false, false);
    });

    doc.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false, true);
      }
    });

    doc.addEventListener('click', function (event) {
      if (toggle.getAttribute('aria-expanded') !== 'true') return;
      if (!event.target.closest('.mainnav')) setOpen(false, false);
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 900 && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false, false);
      }
    });
  }

  /* ---------- Language switch keeps the current section hash ---------- */
  function initLanguageLinks() {
    var links = doc.querySelectorAll('[data-lang-link]');
    if (!links.length) return;

    function sync() {
      var hash = window.location.hash || '';
      links.forEach(function (link) {
        var base = link.getAttribute('data-base-href');
        if (!base) return;
        link.setAttribute('href', base + hash);
      });
    }

    sync();
    window.addEventListener('hashchange', sync);
  }

  /* ---------- Print buttons ---------- */
  function initPrint() {
    doc.querySelectorAll('[data-print]').forEach(function (button) {
      button.addEventListener('click', function () {
        window.print();
      });
    });
  }

  /* ---------- Order page table of contents (scrollspy) ---------- */
  function initToc() {
    var toc = doc.querySelector('[data-toc]');
    if (!toc) return;
    var links = Array.prototype.slice.call(toc.querySelectorAll('a[href^="#"]'));
    if (!links.length) return;

    var targets = links
      .map(function (link) {
        var id = link.getAttribute('href').slice(1);
        var el = doc.getElementById(id);
        return el ? { link: link, el: el } : null;
      })
      .filter(Boolean);

    function setActive() {
      var current = targets[0];
      var probe = window.scrollY + 140;
      targets.forEach(function (item) {
        if (item.el.getBoundingClientRect().top + window.scrollY <= probe) current = item;
      });
      links.forEach(function (link) {
        link.classList.toggle('is-active', current && link === current.link);
      });
    }

    var ticking = false;
    window.addEventListener(
      'scroll',
      function () {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(function () {
          setActive();
          ticking = false;
        });
      },
      { passive: true }
    );
    setActive();
  }

  /* ---------- Deep links: land on the section once fonts/layout settle ---------- */
  function initHashLanding() {
    if (!window.location.hash) return;
    var id;
    try {
      id = decodeURIComponent(window.location.hash.slice(1));
    } catch (error) {
      return;
    }
    var target = doc.getElementById(id);
    if (!target) return;

    function jump() {
      try {
        target.scrollIntoView({ block: 'start', behavior: 'instant' });
      } catch (error) {
        target.scrollIntoView(true);
      }
    }

    function afterFonts() {
      var ready = doc.fonts && doc.fonts.ready ? doc.fonts.ready : Promise.resolve();
      ready.then(jump);
    }

    if (doc.readyState === 'complete') afterFonts();
    else window.addEventListener('load', afterFonts, { once: true });
  }

  initMenu();
  initLanguageLinks();
  initPrint();
  initToc();
  initHashLanding();
})();
