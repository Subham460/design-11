import {
  pharmacy,
  dates,
  PHARMACISTS,
  STOCK,
  STOCK_COUNTS,
  STOCK_STATUSES,
  PRICES,
  SITE_BASE,
  CANONICAL_RECORD_URL,
} from './data.mjs';
import { STR } from './i18n.mjs';

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

const INTL_INR = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const fmtINR = (value) => INTL_INR.format(value);

const escAttr = esc;

const ICONS = {
  phone:
    '<svg class="icon" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false"><path d="M5.2 2.8h2.1l1 3-1.6 1.1a9.4 9.4 0 0 0 4.4 4.4l1.1-1.6 3 1v2.1a1.7 1.7 0 0 1-1.8 1.7C7.4 14.1 3 9.7 3.5 3.6a1.7 1.7 0 0 1 1.7-1.8Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  arrowRight:
    '<svg class="icon" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false"><path d="M3.5 10h12M11 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/></svg>',
  arrowDown:
    '<svg class="icon" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false"><path d="M10 3.5v12M5 11l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/></svg>',
  download:
    '<svg class="icon" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false"><path d="M10 2.5v10M5.5 9l4.5 4.5L14.5 9M3 16.5h14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/></svg>',
  print:
    '<svg class="icon" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false"><path d="M6 7V2.5h8V7M6 14H3V7h14v7h-3M6 11.5h8v6H6z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  search:
    '<svg class="icon" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false"><circle cx="8.5" cy="8.5" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m12.3 12.3 4.7 4.7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/></svg>',
  check:
    '<svg class="icon" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false"><path d="m3.5 10.5 4 4 9-9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/></svg>',
  scan:
    '<svg class="icon" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false"><path d="M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4M3 10h14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/></svg>',
};

/* ------------------------------------------------------------------ */
/* paths                                                               */
/* ------------------------------------------------------------------ */

/**
 * Every page is plain static HTML. Links are relative so the site works
 * at a domain root, under /design-11/ on GitHub Pages, and on localhost.
 */
export function pagePaths(kind, lang) {
  const hi = lang === 'hi';
  const root = hi ? '../../' : '../';

  const recordEn = !hi && kind === 'record' ? './' : `${root}pharmacy/`;
  const recordHi = hi && kind === 'record' ? './' : `${root}hi/pharmacy/`;
  const orderEn = !hi && kind === 'order' ? './' : `${root}order/`;
  const orderHi = hi && kind === 'order' ? './' : `${root}hi/order/`;
  const posterEn = !hi && kind === 'poster' ? './' : `${root}poster/`;
  const posterHi = hi && kind === 'poster' ? './' : `${root}hi/poster/`;

  return {
    root,
    lang,
    hi,
    recordEn,
    recordHi,
    orderEn,
    orderHi,
    posterEn,
    posterHi,
    record: hi ? recordHi : recordEn,
    recordOther: hi ? recordEn : recordHi,
    order: hi ? orderHi : orderEn,
    orderOther: hi ? orderEn : orderHi,
    poster: hi ? posterHi : posterEn,
    posterOther: hi ? posterEn : posterHi,
    pdfEn: `${root}assets/downloads/awadh-counter-poster-a4.pdf`,
    pdfHi: `${root}assets/downloads/awadh-counter-poster-a4-hi.pdf`,
    pdf: hi ? `${root}assets/downloads/awadh-counter-poster-a4-hi.pdf` : `${root}assets/downloads/awadh-counter-poster-a4.pdf`,
    pdfOther: hi ? `${root}assets/downloads/awadh-counter-poster-a4.pdf` : `${root}assets/downloads/awadh-counter-poster-a4-hi.pdf`,
    qr: `${root}assets/img/qr-pharmacy.png`,
    qrSvg: `${root}assets/img/qr-pharmacy.svg`,
    posterPreview: `${root}assets/img/poster-preview.webp`,
    posterPreviewHi: `${root}assets/img/poster-preview-hi.webp`,
    favicon: `${root}assets/img/favicon.svg`,
    css: `${root}assets/css/monocle.css`,
    js: `${root}assets/js/main.js`,
    recordJs: `${root}assets/js/record.js`,
    posterJs: `${root}assets/js/poster.js`,
  };
}

const CANONICAL = {
  record: { en: `${SITE_BASE}/pharmacy/`, hi: `${SITE_BASE}/hi/pharmacy/` },
  order: { en: `${SITE_BASE}/order/`, hi: `${SITE_BASE}/hi/order/` },
  poster: { en: `${SITE_BASE}/poster/`, hi: `${SITE_BASE}/hi/poster/` },
};

/* ------------------------------------------------------------------ */
/* head / header / footer                                              */
/* ------------------------------------------------------------------ */

function fontsPreload(root) {
  return [
    `<link rel="preload" href="${root}assets/fonts/source-serif-4-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>`,
    `<link rel="preload" href="${root}assets/fonts/inter-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin>`,
    `<link rel="preload" href="${root}assets/fonts/noto-serif-devanagari-devanagari-400-normal.woff2" as="font" type="font/woff2" crossorigin>`,
  ].join('\n  ');
}

function head({ lang, kind, page, paths, title, desc, posterPreview = false, ogImage = '' }) {
  const c = STR[lang];
  const hi = lang === 'hi';
  const canonical = CANONICAL[kind]?.[lang] ?? '';
  const altEn = CANONICAL[kind]?.en ?? '';
  const altHi = CANONICAL[kind]?.hi ?? '';
  return `<!doctype html>
<html lang="${c.htmlLang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${escAttr(desc)}">
  <meta name="theme-color" content="#fdfcf3">
  <meta name="color-scheme" content="light">
  <link rel="icon" href="${paths.favicon}" type="image/svg+xml">
  ${canonical ? `<link rel="canonical" href="${canonical}">` : ''}
  ${altEn ? `<link rel="alternate" hreflang="en-IN" href="${altEn}">` : ''}
  ${altHi ? `<link rel="alternate" hreflang="hi" href="${altHi}">` : ''}
  ${altEn ? `<link rel="alternate" hreflang="x-default" href="${altEn}">` : ''}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${esc(pharmacy.name)}">
  <meta property="og:title" content="${escAttr(title)}">
  <meta property="og:description" content="${escAttr(desc)}">
  ${canonical ? `<meta property="og:url" content="${canonical}">` : ''}
  <meta property="og:locale" content="${hi ? 'hi_IN' : 'en_IN'}">
  ${ogImage ? `<meta property="og:image" content="${ogImage}">` : ''}
  ${fontsPreload(paths.root)}
  <link rel="stylesheet" href="${paths.css}">
  <script>document.documentElement.classList.add('js');</script>
</head>
<body class="page page--${page} page--${lang}${posterPreview ? ' page--poster-preview' : ''}" data-page="${page}" data-lang="${lang}">`;
}

function langSwitch(lang, hrefEn, hrefHi) {
  const c = STR[lang];
  const item = (code, label, href, langAttr) => {
    const active = lang === code;
    const aria = code === 'en' ? c.utility.switchToEn : c.utility.switchToHi;
    return `<a class="lang__link${active ? ' is-active' : ''}" href="${href}" hreflang="${code === 'en' ? 'en' : 'hi'}" lang="${langAttr}" aria-label="${label} — ${aria}"${active ? ' aria-current="true"' : ''} data-lang-link data-base-href="${href}">${label}</a>`;
  };
  return `<nav class="lang" aria-label="${c.utility.langGroup}">${item('en', 'EN', hrefEn, 'en')}<span class="lang__sep" aria-hidden="true">/</span>${item('hi', 'हिंदी', hrefHi, 'hi')}</nav>`;
}

function siteHeader(lang, kind, active, paths) {
  const c = STR[lang];
  const home = paths.record;
  const langEnHref = {
    record: paths.recordEn,
    order: paths.orderEn,
    poster: paths.posterEn,
  }[kind];
  const langHiHref = {
    record: paths.recordHi,
    order: paths.orderHi,
    poster: paths.posterHi,
  }[kind];

  const navItems = [
    ['licence', `${paths.record}#licence`],
    ['pharmacists', `${paths.record}#pharmacists`],
    ['stock', `${paths.record}#stock`],
    ['prices', `${paths.record}#price-list`],
    ['poster', `${paths.record}#poster`],
    ['corrections', `${paths.record}#corrections`],
    ['order', paths.order],
  ];

  return `<a class="skip-link" href="#main">${c.skip}</a>
<aside class="utility" aria-label="${c.utility.aria}">
  <div class="wrap utility__inner">
    <div class="utility__left">
      <span class="utility__tag">${c.utility.tag}</span>
      <nav class="utility__links" aria-label="${c.utility.tag}">
        <a href="${paths.order}"${kind === 'order' ? ' aria-current="page"' : ''}>${c.utility.order}</a>
        <a href="${paths.poster}">${c.utility.poster}</a>
      </nav>
    </div>
    <div class="utility__right">
      ${langSwitch(lang, langEnHref, langHiHref)}
      <a class="btn btn--signal btn--call" href="${pharmacy.contacts.phoneHref}" aria-label="${c.utility.ctaAria}">
        ${ICONS.phone}
        <span class="btn__label btn__label--long">${c.utility.cta}</span>
        <span class="btn__label btn__label--short">${c.utility.ctaShort}</span>
      </a>
    </div>
  </div>
</aside>
<header class="masthead">
  <div class="wrap masthead__inner">
    <div class="masthead__brand">
      <a class="wordmark" href="${home}">${esc(pharmacy.name)}</a>
      <p class="masthead__tagline">${c.masthead.tagline}</p>
    </div>
    <div class="masthead__folio">
      <span class="tag tag--outline">${c.masthead.demoBadge}</span>
      <p class="masthead__note">${c.masthead.folio}</p>
    </div>
  </div>
</header>
<nav class="mainnav" aria-label="${c.nav.aria}">
  <div class="wrap mainnav__inner">
    <button class="mainnav__toggle" type="button" aria-expanded="false" aria-controls="section-menu" data-menu-toggle data-label-close="${c.nav.menuCloseAria}" aria-label="${c.nav.menuOpenAria}">
      <span class="mainnav__toggle-label">${c.nav.menu}</span>
      <span class="mainnav__burger" aria-hidden="true"><i></i><i></i></span>
    </button>
    <ul class="mainnav__list" id="section-menu">
      ${navItems
        .map(([key, href]) => {
          const current = key === 'order' && kind === 'order';
          return `<li><a href="${href}"${current ? ' aria-current="page"' : ''}>${c.nav[key]}</a></li>`;
        })
        .join('\n      ')}
    </ul>
    <p class="mainnav__stamp">${dates.stockUpdated[lang]}</p>
  </div>
</nav>`;
}

function siteFooter(lang, paths, extraScript = '') {
  const c = STR[lang];
  const tel = pharmacy.contacts.phoneHref;
  const recordLinks = [
    ['#licence', c.nav.licence],
    ['#pharmacists', c.nav.pharmacists],
    ['#stock', c.nav.stock],
    ['#price-list', c.nav.prices],
    ['#poster', c.nav.poster],
    ['#corrections', c.nav.corrections],
  ];
  return `<footer class="site-footer">
  <div class="wrap">
    <div class="site-footer__top">
      <div class="site-footer__brand">
        <a class="wordmark wordmark--footer" href="${paths.record}">${esc(pharmacy.name)}</a>
        <p class="masthead__tagline">${c.masthead.tagline}</p>
        <p class="site-footer__badge"><span class="tag tag--outline">${c.footer.demoBadge}</span></p>
        <p class="site-footer__about">${c.footer.about}</p>
      </div>
      <nav class="site-footer__col" aria-label="${c.footer.recordTitle}">
        <h2 class="footer-h">${c.footer.recordTitle}</h2>
        <ul>
          ${recordLinks.map(([hash, label]) => `<li><a href="${paths.record}${hash}">${label}</a></li>`).join('\n          ')}
        </ul>
      </nav>
      <nav class="site-footer__col" aria-label="${c.footer.counterTitle}">
        <h2 class="footer-h">${c.footer.counterTitle}</h2>
        <ul>
          <li><a href="${paths.order}">${c.footer.orderLink}</a></li>
          <li><a href="${paths.posterEn}">${c.footer.posterEn}</a></li>
          <li><a href="${paths.posterHi}">${c.footer.posterHi}</a></li>
          <li><a href="${paths.pdfEn}">${c.footer.posterEn} · PDF</a></li>
          <li><a href="${paths.pdfHi}">${c.footer.posterHi} · PDF</a></li>
          <li><a href="${paths.qr}">${c.footer.qrPng}</a></li>
        </ul>
      </nav>
      <div class="site-footer__col site-footer__contact">
        <h2 class="footer-h">${c.footer.contactTitle}</h2>
        <p class="footer-phone"><a href="${tel}">${pharmacy.contacts.phoneDisplay}</a></p>
        <p>${pharmacy.contacts.hours[lang]}</p>
        <p><a href="mailto:${pharmacy.contacts.email}">${pharmacy.contacts.email}</a></p>
        <p class="footer-privacy">${c.footer.privacy}</p>
      </div>
    </div>
    <div class="site-footer__bottom">
      <p class="site-footer__rights"><strong>${c.footer.rights}</strong></p>
      <p>${c.footer.disclaimer}</p>
      <p class="site-footer__edition">${c.footer.edition}</p>
    </div>
  </div>
</footer>
<script src="${paths.js}" defer></script>${extraScript ? `\n<script src="${extraScript}" defer></script>` : ''}`;
}

/* ------------------------------------------------------------------ */
/* record page                                                         */
/* ------------------------------------------------------------------ */

function identityBlock(lang) {
  const c = STR[lang];
  const licences = pharmacy.licences
    .map(
      (l) =>
        `<li><span class="licence__form">${l.form}</span><span class="licence__no">${esc(l.number)}</span></li>`,
    )
    .join('');
  return `<div class="identity" id="licence">
  <dl class="identity__list">
    <div class="identity__row">
      <dt>${c.identity.holder}</dt>
      <dd>${esc(pharmacy.licenceHolder[lang])}</dd>
    </div>
    <div class="identity__row">
      <dt>${c.identity.numbers}</dt>
      <dd><ul class="licences">${licences}</ul></dd>
    </div>
    <div class="identity__row">
      <dt>${c.identity.premises}</dt>
      <dd>${esc(pharmacy.premises[lang])}</dd>
    </div>
  </dl>
  <p class="identity__note">${c.identity.confirmed}</p>
</div>`;
}

function heroSection(lang, paths) {
  const c = STR[lang];
  const insideHrefs = ['#licence', '#pharmacists', '#stock', '#price-list', '#poster', paths.order];
  return `<section class="hero" aria-labelledby="record-title">
  <div class="wrap hero__grid">
    <div class="hero__lead">
      <p class="hero__meta">
        <span class="eyebrow">${c.hero.metaLeft}</span>
        <span class="hero__dot" aria-hidden="true"></span>
        <span class="hero__metatext">${c.hero.metaRight}</span>
        <span class="tag tag--demo">${c.masthead.demoBadge}</span>
      </p>
      <p class="hero__namecap">${c.hero.nameCaption}</p>
      <h1 class="hero__title" id="record-title">${esc(pharmacy.name)}</h1>
      <p class="hero__deck">${c.hero.deck}</p>
      ${identityBlock(lang)}
      <p class="hero__links">
        <a class="textlink" href="${paths.order}">${c.hero.readOrder} ${ICONS.arrowRight}</a>
        <a class="textlink" href="#stock">${c.hero.seeStock} ${ICONS.arrowDown}</a>
      </p>
    </div>
    <aside class="hero__inside" aria-labelledby="inside-title">
      <p class="eyebrow" id="inside-title">${c.inside.title}</p>
      <ol class="inside">
        ${c.inside.items
          .map(
            (item, i) => `<li class="inside__item">
          <a href="${insideHrefs[i]}">
            <span class="inside__no" aria-hidden="true">${item.no}</span>
            <span class="inside__copy">
              <span class="inside__title">${item.title}</span>
              <span class="inside__text">${item.text}</span>
            </span>
            <span class="inside__meta">${item.meta}</span>
          </a>
        </li>`,
          )
          .join('\n        ')}
      </ol>
    </aside>
    <aside class="hero__side" aria-labelledby="side-title">
      <div class="signal-card">
        <div class="signal-card__strip">
          <span>${c.side.strip}</span>
          <span>${c.side.stripMeta}</span>
        </div>
        <div class="signal-card__body">
          <p class="eyebrow eyebrow--sm">${c.side.kicker}</p>
          <h2 class="signal-card__title" id="side-title">${c.side.title}</h2>
          <p class="signal-card__text">${c.side.body}</p>
          <div class="signal-card__qrrow">
            <a class="qr-tile" href="${paths.poster}" aria-label="${c.side.button}">
              <img src="${paths.qr}" width="112" height="112" alt="${esc(pharmacy.name)} — ${c.poster.qrAlt}">
            </a>
            <a class="btn btn--ink" href="${paths.poster}">${ICONS.scan}<span>${c.side.button}</span></a>
          </div>
          <ul class="signal-card__list" aria-label="${c.side.listAria}">
            <li><a href="${paths.poster}"><span>${c.side.list[0].label}</span><span class="meta">${c.side.list[0].meta}</span></a></li>
            <li><a href="${paths.posterOther}"><span>${c.side.list[1].label}</span><span class="meta">${c.side.list[1].meta}</span></a></li>
          </ul>
        </div>
      </div>
    </aside>
  </div>
</section>`;
}

function featuresSection(lang, paths) {
  const c = STR[lang];
  const art = ['ill-licence.svg', 'ill-pharmacists.svg', 'ill-stock.svg', 'ill-prices.svg'];
  return `<section class="features" aria-label="${c.features.aria}">
  <div class="wrap features__grid">
    ${c.features.items
      .map(
        (item, i) => `<a class="feature" href="${item.href}">
      <span class="feature__art"><img src="${paths.root}assets/img/${art[i]}" alt="${escAttr(item.alt)}" width="400" height="300" loading="lazy"></span>
      <span class="feature__body">
        <span class="feature__tag"><span class="feature__no">${item.no}</span>${item.tag}</span>
        <span class="feature__title">${item.title}</span>
        <span class="feature__text">${item.text}</span>
      </span>
    </a>`,
      )
      .join('\n    ')}
  </div>
</section>`;
}

function pharmacistsSection(lang, paths) {
  const c = STR[lang];
  return `<section class="section" id="pharmacists" aria-labelledby="pharmacists-title">
  <header class="section__head">
    <div class="section__headline">
      <p class="eyebrow">${c.pharm.eyebrow}</p>
      <h2 id="pharmacists-title">${c.pharm.h2}</h2>
    </div>
    <p class="section__deck">${c.pharm.deck}</p>
  </header>
  <div class="pharm-grid">
    ${PHARMACISTS.map(
      (p) => `<article class="pharm-card">
      <figure class="pharm-card__photo">
        <img src="${paths.root}${p.photo}" alt="${escAttr(`${p.name}, ${p.role[lang]}${c.pharm.photoAltSuffix}`)}" width="640" height="800" loading="lazy">
      </figure>
      <div class="pharm-card__body">
        <p class="eyebrow eyebrow--sm">${p.role[lang]}</p>
        <h3 class="pharm-card__name">${esc(p.name)}</h3>
        <dl class="pharm-card__meta">
          <div>
            <dt>${c.pharm.regLabel}</dt>
            <dd class="reg">${esc(p.registration)}</dd>
          </div>
          <div>
            <dt>${c.pharm.consentLabel}</dt>
            <dd>${p.consent[lang]}</dd>
          </div>
        </dl>
        <p class="fineprint">${c.pharm.illustrative}</p>
      </div>
    </article>`,
    ).join('\n    ')}
    <aside class="pharm-note">
      <div class="pharm-note__lead">
        <p class="eyebrow eyebrow--sm">${c.pharm.noteTitle}</p>
        <p>${c.pharm.noteBody}</p>
      </div>
      <ul class="ticks">
        ${c.pharm.notePoints.map((point) => `<li>${ICONS.check}${point}</li>`).join('\n        ')}
      </ul>
    </aside>
  </div>
</section>`;
}

function phoneLink() {
  return `<a href="${pharmacy.contacts.phoneHref}">${pharmacy.contacts.phoneDisplay}</a>`;
}

function stockSection(lang, paths) {
  const c = STR[lang];
  const total = STOCK_COUNTS.all;
  const countText = c.stock.countTemplate.replace('{shown}', total).replace('{total}', total);
  const rows = STOCK.map((item) => {
    const search = `${item.name} ${item.form.en} ${item.form.hi} ${item.category.en} ${item.category.hi}`.toLowerCase();
    return `<tr data-stock-row data-status="${item.status}" data-search="${escAttr(search)}">
          <td class="c-item" data-label="${escAttr(c.stock.columns.item)}"><span class="cell-label">${c.stock.columns.item}</span><span class="medname">${esc(item.name)}</span></td>
          <td class="c-form" data-label="${escAttr(c.stock.columns.form)}"><span class="cell-label">${c.stock.columns.form}</span>${esc(item.form[lang])}</td>
          <td class="c-cat" data-label="${escAttr(c.stock.columns.category)}"><span class="cell-label">${c.stock.columns.category}</span>${esc(item.category[lang])}</td>
          <td class="c-status" data-label="${escAttr(c.stock.columns.status)}"><span class="cell-label">${c.stock.columns.status}</span><span class="status status--${item.status}"><span class="status__mark" aria-hidden="true"></span>${c.stock.status[item.status]}</span></td>
        </tr>`;
  }).join('\n        ');

  return `<section class="section" id="stock" aria-labelledby="stock-title">
  <header class="section__head">
    <div class="section__headline">
      <p class="eyebrow">${c.stock.eyebrow}</p>
      <h2 id="stock-title">${c.stock.h2}</h2>
    </div>
    <p class="section__deck">${c.stock.deck}</p>
  </header>

  <div class="datebar">
    <div class="datebar__item">
      <span class="label">${c.stock.lastUpdated}</span>
      <time datetime="${dates.stockUpdated.iso}">${dates.stockUpdated[lang]}</time>
    </div>
    <div class="datebar__item">
      <span class="label">${c.stock.nextRefresh}</span>
      <time datetime="${dates.stockNext.iso}">${dates.stockNext[lang]}</time>
    </div>
    <div class="datebar__item datebar__item--cadence">
      <span class="label">${c.stock.cadenceLabel}</span>
      <span>${c.stock.cadenceValue}</span>
    </div>
    <p class="datebar__note">${c.stock.dateNote}</p>
  </div>

  <div class="notice" role="note">
    <span class="notice__mark" aria-hidden="true"></span>
    <div class="notice__copy">
      <p class="notice__title">${c.stock.indicativeTitle}</p>
      <p>${c.stock.indicativeBefore}${phoneLink()}${c.stock.indicativeAfter}</p>
    </div>
  </div>

  <div class="record-layout">
    <div class="record-main" data-stock-root>
      <div class="controls">
        <div class="field">
          <label for="stock-search">${c.stock.searchLabel}</label>
          <div class="field__row">
            <span class="field__icon" aria-hidden="true">${ICONS.search}</span>
            <input id="stock-search" type="search" placeholder="${escAttr(c.stock.searchPlaceholder)}" autocomplete="off" spellcheck="false" data-stock-search>
            <button type="button" class="btn btn--ghost btn--sm" data-stock-clear hidden>${c.stock.clear}</button>
          </div>
        </div>
        <div class="filters" role="group" aria-label="${c.stock.filterLabel}">
          <button type="button" class="filter is-active" data-stock-filter="all" aria-pressed="true">${c.stock.filters.all} <span class="filter__count">${STOCK_COUNTS.all}</span></button>
          ${STOCK_STATUSES.map(
            (key) =>
              `<button type="button" class="filter" data-stock-filter="${key}" aria-pressed="false">${c.stock.filters[key]} <span class="filter__count">${STOCK_COUNTS[key]}</span></button>`,
          ).join('\n          ')}
        </div>
        <p class="resultline" role="status" aria-live="polite" data-stock-count data-template="${escAttr(c.stock.countTemplate)}" data-total="${total}">${countText}</p>
      </div>

      <div class="tablewrap" role="region" tabindex="0" aria-labelledby="stock-caption">
        <table class="table table--stock" data-stock-table>
          <caption class="sr-only" id="stock-caption">${c.stock.caption}</caption>
          <thead>
            <tr>
              <th scope="col">${c.stock.columns.item}</th>
              <th scope="col">${c.stock.columns.form}</th>
              <th scope="col">${c.stock.columns.category}</th>
              <th scope="col">${c.stock.columns.status}</th>
            </tr>
          </thead>
          <tbody>
        ${rows}
          </tbody>
        </table>
      </div>

      <div class="empty" data-stock-empty hidden>
        <p class="empty__title">${c.stock.emptyTitle}</p>
        <p>${c.stock.emptyBody}</p>
        <button type="button" class="btn btn--outline btn--sm" data-stock-reset>${c.stock.reset}</button>
      </div>
    </div>

    <aside class="record-aside">
      <div class="aside-card">
        <p class="eyebrow eyebrow--sm">${c.stock.howTitle}</p>
        <ul class="ticks">
          ${c.stock.howPoints.map((point) => `<li>${ICONS.check}${point}</li>`).join('\n          ')}
        </ul>
      </div>
      <div class="aside-card aside-card--demo">
        <span class="tag tag--black">${c.stock.demoTag}</span>
        <p>${c.stock.demoNote}</p>
      </div>
    </aside>
  </div>
</section>`;
}

function priceSection(lang, paths) {
  const c = STR[lang];
  const total = PRICES.length;
  const countText = c.prices.countTemplate.replace('{shown}', total).replace('{total}', total);
  const rows = PRICES.map((row) => {
    const search = `${row.manufacturer} ${row.brand} ${row.generic}`.toLowerCase();
    return `<tr data-price-row data-search="${escAttr(search)}">
          <td class="c-manu" data-label="${escAttr(c.prices.columns.manufacturer)}"><span class="cell-label">${c.prices.columns.manufacturer}</span><span class="val">${esc(row.manufacturer)}</span></td>
          <td class="c-brand" data-label="${escAttr(c.prices.columns.brand)}"><span class="cell-label">${c.prices.columns.brand}</span><span class="val val--brand">${esc(row.brand)}</span></td>
          <td class="c-gen" data-label="${escAttr(c.prices.columns.generic)}"><span class="cell-label">${c.prices.columns.generic}</span><span class="val">${esc(row.generic)}</span></td>
          <td class="c-ptr price" data-label="${escAttr(c.prices.columns.ptr)}"><span class="cell-label">${c.prices.columns.ptr}</span><span class="val">${fmtINR(row.ptr)}</span></td>
          <td class="c-ptc price" data-label="${escAttr(c.prices.columns.ptc)}"><span class="cell-label">${c.prices.columns.ptc}</span><span class="val">${fmtINR(row.ptc)}</span></td>
        </tr>`;
  }).join('\n        ');

  return `<section class="section" id="price-list" aria-labelledby="prices-title">
  <header class="section__head">
    <div class="section__headline">
      <p class="eyebrow">${c.prices.eyebrow}</p>
      <h2 id="prices-title">${c.prices.h2}</h2>
    </div>
    <p class="section__deck">${c.prices.deck}</p>
  </header>

  <div class="defs" aria-label="${c.prices.defsKicker}">
    <article class="def">
      <h3 class="def__title">${c.prices.ptrTitle}</h3>
      <p class="def__text">${c.prices.ptrText}</p>
    </article>
    <article class="def">
      <h3 class="def__title">${c.prices.ptcTitle}</h3>
      <p class="def__text">${c.prices.ptcText}</p>
    </article>
  </div>

  <div class="datebar datebar--prices">
    <div class="datebar__item">
      <span class="label">${c.prices.effective}</span>
      <time datetime="${dates.priceEffective.iso}">${dates.priceEffective[lang]}</time>
    </div>
    <div class="datebar__item datebar__item--note">
      <span>${c.prices.currencyNote}</span>
    </div>
    <div class="datebar__item datebar__item--tag">
      <span class="tag tag--black">${c.prices.demoTag}</span>
      <span class="datebar__small">${c.prices.demoNote}</span>
    </div>
  </div>

  <div class="record-main record-main--wide" data-price-root>
    <div class="controls controls--prices">
      <div class="field">
        <label for="price-search">${c.prices.searchLabel}</label>
        <div class="field__row">
          <span class="field__icon" aria-hidden="true">${ICONS.search}</span>
          <input id="price-search" type="search" placeholder="${escAttr(c.prices.searchPlaceholder)}" autocomplete="off" spellcheck="false" data-price-search>
          <button type="button" class="btn btn--ghost btn--sm" data-price-clear hidden>${c.prices.clear}</button>
        </div>
      </div>
      <p class="resultline resultline--prices" role="status" aria-live="polite" data-price-count data-template="${escAttr(c.prices.countTemplate)}" data-total="${total}">${countText}</p>
    </div>

    <div class="tablewrap" role="region" tabindex="0" aria-labelledby="prices-caption">
      <table class="table table--prices" data-price-table>
        <caption class="sr-only" id="prices-caption">${c.prices.caption}</caption>
        <thead>
          <tr>
            <th scope="col" class="col-manu">${c.prices.columns.manufacturer}</th>
            <th scope="col" class="col-brand">${c.prices.columns.brand}</th>
            <th scope="col" class="col-gen">${c.prices.columns.generic}</th>
            <th scope="col" class="col-ptr">${c.prices.columns.ptr}</th>
            <th scope="col" class="col-ptc">${c.prices.columns.ptc}</th>
          </tr>
        </thead>
        <tbody>
        ${rows}
        </tbody>
      </table>
    </div>

    <div class="empty" data-price-empty hidden>
      <p class="empty__title">${c.prices.emptyTitle}</p>
      <p>${c.prices.emptyBody}</p>
      <button type="button" class="btn btn--outline btn--sm" data-price-reset>${c.prices.reset}</button>
    </div>

    <div class="notice notice--table" role="note">
      <span class="notice__mark" aria-hidden="true"></span>
      <div class="notice__copy">
        <p class="notice__title">${c.prices.indicativeTitle}</p>
        <p>${c.prices.indicativeBefore}${phoneLink()}${c.prices.indicativeAfter}</p>
      </div>
    </div>
  </div>
</section>`;
}

function posterSection(lang, paths) {
  const c = STR[lang];
  const preview = lang === 'hi' ? paths.posterPreviewHi : paths.posterPreview;
  return `<section class="section" id="poster" aria-labelledby="poster-title">
  <header class="section__head">
    <div class="section__headline">
      <p class="eyebrow">${c.posterSection.eyebrow}</p>
      <h2 id="poster-title">${c.posterSection.h2}</h2>
    </div>
    <p class="section__deck">${c.posterSection.deck}</p>
  </header>
  <div class="poster-feature">
    <a class="poster-feature__preview" href="${paths.poster}">
      <img src="${preview}" width="840" height="1188" alt="${escAttr(c.posterSection.previewAlt)}" loading="lazy">
    </a>
    <div class="poster-feature__body">
      <p class="caption">${c.posterSection.caption}</p>
      <span class="tag tag--outline">${c.posterSection.badge}</span>
      <ul class="ticks ticks--loose">
        ${c.posterSection.checklist.map((item) => `<li>${ICONS.check}${item}</li>`).join('\n        ')}
      </ul>
      <div class="btnrow">
        <a class="btn btn--ink" href="${paths.poster}">${ICONS.print}<span>${c.posterSection.print}</span></a>
        <a class="btn btn--outline" href="${paths.pdf}">${ICONS.download}<span>${c.posterSection.pdf}</span></a>
      </div>
      <p class="btnrow btnrow--links">
        <a class="textlink" href="${paths.posterOther}">${c.posterSection.otherPrint} ${ICONS.arrowRight}</a>
        <a class="textlink" href="${paths.pdfOther}">${c.posterSection.otherPdf} ${ICONS.arrowRight}</a>
      </p>
      <div class="qr-inline">
        <img src="${paths.qr}" width="72" height="72" alt="${escAttr(c.poster.qrAlt)}" loading="lazy">
        <div>
          <span class="label">${c.posterSection.qrCaption}</span>
          <span class="qr-inline__url">${CANONICAL_RECORD_URL}</span>
        </div>
      </div>
      <p class="fineprint">${c.posterSection.note}</p>
    </div>
  </div>
</section>`;
}

function correctionsSection(lang) {
  const c = STR[lang];
  return `<section class="section section--last" id="corrections" aria-labelledby="corrections-title">
  <div class="corrections">
    <div class="corrections__lead">
      <p class="eyebrow eyebrow--light">${c.corrections.eyebrow}</p>
      <h2 id="corrections-title">${c.corrections.h2}</h2>
      <p class="corrections__deck">${c.corrections.deck}</p>
      <p class="corrections__fine">${c.corrections.demoNote}</p>
    </div>
    <div class="corrections__call">
      <p class="corrections__label">${c.corrections.phoneLabel}</p>
      <a class="corrections__phone" href="${pharmacy.contacts.phoneHref}">${pharmacy.contacts.phoneDisplay}</a>
      <p class="corrections__hours"><span>${c.corrections.hoursLabel}</span> ${pharmacy.contacts.hours[lang]}</p>
      <p class="corrections__body">${c.corrections.body}</p>
    </div>
  </div>
</section>`;
}

export function renderRecord(lang) {
  const c = STR[lang];
  const paths = pagePaths('record', lang);
  const title = c.title.record;
  const desc = c.metaDesc.record;
  return `${head({ lang, kind: 'record', page: 'record', paths, title, desc, ogImage: `${SITE_BASE}/assets/img/poster-preview.webp` })}
${siteHeader(lang, 'record', null, paths)}
<main id="main" tabindex="-1">
${heroSection(lang, paths)}
${featuresSection(lang, paths)}
<div class="wrap">
${pharmacistsSection(lang, paths)}
${stockSection(lang, paths)}
${priceSection(lang, paths)}
${posterSection(lang, paths)}
${correctionsSection(lang)}
</div>
</main>
${siteFooter(lang, paths, paths.recordJs)}
</body>
</html>
`;
}

/* ------------------------------------------------------------------ */
/* order page                                                          */
/* ------------------------------------------------------------------ */

export const ORDER_TRANSCRIPT_HTML = `
  <header class="doc__head">
    <p class="doc__office">Office of the Commissioner, Food Safety and Drug Administration, Uttar Pradesh (U.P.), Lucknow</p>
    <dl class="doc__refs">
      <div><dt>Letter No.:</dt><dd>F.S.D.A./A.K./2026-27/838 (number handwritten)</dd></div>
      <div><dt>Date:</dt><dd>01/10/2026</dd></div>
    </dl>
  </header>

  <h2 class="doc__title">ORDER</h2>

  <div class="doc__body">
    <div id="dpco-25">
      <p>Paragraph 25 of the Drug Price Control Order (DPCO), 2013 provides that:</p>
      <blockquote>
        <p>"Every retailer and dealer shall display the price list, as furnished by the manufacturer or importer, at a conspicuous place on the premises where he carries on business, so that it is easily accessible to any person wishing to see or know it."</p>
      </blockquote>
    </div>

    <p>The above provision of the DPCO applies to all pharmacies, including hospital pharmacies.</p>

    <p>The facts found during enforcement action taken by UPFSDA in recent months make it clear that licensed firms are not taking the action required under this provision. It has come to light during inspection/enforcement that drug manufacturers, marketers and stockists give heavy discounts to pharmacies located in various hospitals and sell medicines to them at rates far below the Maximum Retail Price (MRP), but no benefit of this discount reaches patients. The MRP of many medicines has been found to be several multiples of their purchase price, and pharmacies sell medicines to patients at prices far higher than their own purchase price.</p>

    <p>Such a wide gap between the purchase price of medicines and their MRP/selling price also gives rise to the apprehension that the medicines may be counterfeit/spurious.</p>

    <p>It is noteworthy that the Hon'ble Supreme Court has also taken cognizance of these facts in W.P.(C) No. 717/2026, Sanjay Kulshreshtha vs. Union of India, and other cases.</p>

    <p>In view of the above facts, and in exercise of the powers conferred by Sections 18(B), 22(1)(cca) and 22(1)(d) of the Drugs and Cosmetics Act, 1940, all pharmacy licence holders located in the State are hereby directed as follows:</p>

    <ol class="doc__directions" id="directions">
      <li>
        <p>It shall be mandatory for every pharmacy (Retail) to set up a public website and display the following information on it:</p>
        <ul class="doc__bullets">
          <li>Licence details (name of the pharmacy, licence number, name of the licence holder and address of the licensed premises).</li>
          <li>Details of the pharmacist appointed by the pharmacy (firm/hospital): name, registration number and photograph.</li>
          <li>Stock details (weekly).</li>
        </ul>
      </li>
      <li>
        <p>The above information shall be updated regularly.</p>
      </li>
      <li>
        <p>Pharmacies operating within hospital premises, or operated for hospital in-patients, where patients have no practical alternative for buying medicines/medical devices/nutraceuticals, must display their price list on the website in the following format:</p>
        <div class="tablewrap tablewrap--doc">
          <table class="table table--format" id="format">
            <caption class="sr-only">Price-list format prescribed by the order</caption>
            <thead>
              <tr>
                <th scope="col">Manufacturer name</th>
                <th scope="col">Brand name</th>
                <th scope="col">Generic drug name</th>
                <th scope="col">PTR: Price to Retail (Hospital)</th>
                <th scope="col">PTC: Price to Consumer</th>
              </tr>
            </thead>
          </table>
        </div>
        <ol class="doc__alpha" type="a">
          <li><p>"Price to Retail" means the rate at which the hospital pharmacy purchases medicines from the manufacturer/marketer.</p></li>
          <li><p>"Price to Consumer" means the price fixed by the hospital pharmacy for sale to the patient.</p></li>
        </ol>
      </li>
      <li>
        <p>It shall be mandatory for all pharmacies to prominently display the website URL at their counter and to make it available to customers through an app, QR code, etc.</p>
      </li>
    </ol>

    <p>UPFSDA is issuing the above directions in the wider public interest, keeping in view the uninterrupted supply of safe and quality medicines. This is not a price control order; it is based on self-disclosure of necessary information by pharmacies in the public interest.</p>

    <p class="doc__sig"><em>(Signature mark)</em><br><strong>(Dr. Roshan Jacob)</strong><br>Commissioner</p>
  </div>

  <div class="doc__copy">
    <p><strong>Letter No.:</strong> F.S.D.A./A.K./2026-27/ <em>(number left blank)</em>, of even date.</p>
    <p><strong>Copy forwarded to the following for information and necessary action:</strong></p>
    <ol>
      <li>Secretary, Food Safety and Drug Administration, U.P., Lucknow.</li>
      <li>All Divisional Commissioners, U.P.</li>
      <li>Additional Commissioner (Administration), Food Safety and Drug Administration, U.P., Lucknow.</li>
      <li>All District Magistrates, U.P.</li>
      <li>Deputy Commissioner (Drugs), Food Safety and Drug Administration, U.P., Lucknow.</li>
      <li>All Assistant Commissioners (Drugs), Office of the Divisional Commissioner, Food Safety and Drug Administration, U.P.</li>
      <li>All Drug Inspectors, Office of the District Magistrate, Food Safety and Drug Administration, U.P., with the direction to ensure that a copy of the said order reaches all pharmacies in their area of work.</li>
      <li>All Chemist &amp; Drugist Associations, U.P.</li>
      <li>Guard file.</li>
    </ol>
    <p class="doc__sig"><em>(Signature mark)</em><br><strong>(Dr. Roshan Jacob)</strong><br>Commissioner</p>
  </div>
`;

function orderSummary(lang) {
  if (lang !== 'hi') return '';
  const c = STR[lang];
  return `<section class="summary" id="summary" aria-labelledby="summary-title">
    <p class="eyebrow">${c.order.summaryEyebrow}</p>
    <h2 id="summary-title">${c.order.summaryTitle}</h2>
    <ul class="summary__list">
      ${c.order.summaryPoints.map((point) => `<li>${point}</li>`).join('\n      ')}
    </ul>
  </section>`;
}

function mappingSection(lang) {
  const c = STR[lang];
  return `<section class="mapping" id="mapping" aria-labelledby="mapping-title">
    <header class="mapping__head">
      <p class="eyebrow">${c.order.mappingEyebrow}</p>
      <h2 id="mapping-title">${c.order.mappingTitle}</h2>
      <p>${c.order.mappingIntro}</p>
    </header>
    <div class="tablewrap" role="region" tabindex="0" aria-labelledby="mapping-caption">
      <table class="table table--mapping">
        <caption class="sr-only" id="mapping-caption">${c.order.mappingCaption}</caption>
        <thead>
          <tr>
            <th scope="col" class="map-col-direction">${c.order.mappingDirection}</th>
            <th scope="col" class="map-col-where">${c.order.mappingWhere}</th>
          </tr>
        </thead>
        <tbody>
          ${c.order.mappingRows
            .map(
              (row) => `<tr>
            <td class="map-direction" data-label="${escAttr(c.order.mappingDirection)}"><span class="cell-label">${c.order.mappingDirection}</span><span class="map-no" aria-hidden="true">${row.no}</span><p>${row.direction}</p></td>
            <td class="map-where" data-label="${escAttr(c.order.mappingWhere)}"><span class="cell-label">${c.order.mappingWhere}</span><p>${row.where}</p><a class="textlink" href="${row.href}">${row.link} ${ICONS.arrowRight}</a></td>
          </tr>`,
            )
            .join('\n          ')}
        </tbody>
      </table>
    </div>
    <p class="fineprint">${c.order.mappingNote}</p>
  </section>`;
}

export function renderOrder(lang) {
  const c = STR[lang];
  const paths = pagePaths('order', lang);
  const hi = lang === 'hi';
  const tocKeys = hi ? ['order', 'dpco', 'directions', 'format', 'summary', 'mapping'] : ['order', 'dpco', 'directions', 'format', 'mapping'];
  const tocIds = { order: 'order', dpco: 'dpco-25', directions: 'directions', format: 'format', summary: 'summary', mapping: 'mapping' };
  const toc = tocKeys.map((key) => `<li><a href="#${tocIds[key]}">${c.order.toc[key]}</a></li>`).join('\n        ');

  return `${head({ lang, kind: 'order', page: 'order', paths, title: c.title.order, desc: c.metaDesc.order })}
${siteHeader(lang, 'order', 'order', paths)}
<main id="main" tabindex="-1">
  <section class="order-hero">
    <div class="wrap order-hero__grid">
      <div class="order-hero__lead">
        <p class="eyebrow">${c.order.eyebrow}</p>
        <h1>${c.order.h1}</h1>
        <p class="order-hero__deck">${c.order.deck}</p>
        <div class="order-hero__actions">
          <button class="btn btn--ink" type="button" data-print>${ICONS.print}<span>${c.order.printBtn}</span></button>
          <span class="fineprint">${c.order.printHint}</span>
        </div>
      </div>
      <aside class="order-hero__side">
        <div class="order-notice">
          <p class="eyebrow eyebrow--sm">${c.order.noticeTitle}</p>
          <p>${c.order.noticeBody}</p>
        </div>
        <dl class="order-meta">
          <div><dt>${c.order.letterLabel}</dt><dd>${c.order.letterValue}</dd></div>
          <div><dt>${c.order.dateLabel}</dt><dd><time datetime="${dates.order.iso}">01/10/2026</time></dd></div>
          <div><dt>${c.order.issuedByLabel}</dt><dd>${c.order.issuedBy}</dd></div>
        </dl>
      </aside>
    </div>
  </section>

  <div class="wrap order-layout">
    <nav class="toc no-print" aria-labelledby="toc-title" data-toc>
      <p class="eyebrow eyebrow--sm" id="toc-title">${c.order.tocTitle}</p>
      <ol>
        ${toc}
      </ol>
    </nav>

    <div class="order-body">
      <div class="print-head" aria-hidden="true">
        <p class="print-head__brand">${esc(pharmacy.name)}</p>
        <p class="print-head__title">${c.order.transcriptHeader}</p>
        <p class="print-head__note">${c.order.transcriptNote}</p>
      </div>
      <article class="transcript" id="order" aria-label="${escAttr(c.order.toc.order)}"${hi ? ' lang="en"' : ''}>
        <p class="transcript__label">${c.order.transcriptNote}</p>
        ${ORDER_TRANSCRIPT_HTML}
      </article>
      ${orderSummary(lang)}
      ${mappingSection(lang)}
    </div>
  </div>
</main>
${siteFooter(lang, paths)}
</body>
</html>
`;
}

/* ------------------------------------------------------------------ */
/* poster page                                                         */
/* ------------------------------------------------------------------ */

export function renderPoster(lang) {
  const c = STR[lang];
  const paths = pagePaths('poster', lang);
  const hi = lang === 'hi';
  const urlParts = ['https://subham460.github.io', '/design-11', '/pharmacy/'];

  return `${head({ lang, kind: 'poster', page: 'poster', paths, title: c.title.poster, desc: c.metaDesc.poster })}
<a class="skip-link no-print" href="#counter-poster">${c.skip}</a>
<header class="poster-toolbar no-print">
  <div class="wrap poster-toolbar__inner">
    <a class="backlink" href="${paths.record}"><span aria-hidden="true">←</span> ${c.poster.back}</a>
    <div class="poster-toolbar__title">
      <strong>${c.poster.toolbarTitle}</strong>
      <span>${c.poster.toolbarHint}</span>
    </div>
    <div class="poster-toolbar__actions">
      <button class="btn btn--ink btn--sm" type="button" data-print>${ICONS.print}<span>${c.poster.printBtn}</span></button>
      <a class="btn btn--outline btn--sm" href="${paths.pdf}">${ICONS.download}<span>${c.poster.pdfBtn}</span></a>
      <div class="poster-toolbar__lang">${langSwitch(lang, paths.posterEn, paths.posterHi)}</div>
    </div>
  </div>
</header>

<main id="main" tabindex="-1">
<div class="poster-stage">
  <div class="poster-scale" id="poster-scale">
    <article class="poster${hi ? ' poster--hi' : ''}" id="counter-poster" lang="${c.htmlLang}" aria-label="${escAttr(c.title.poster)}">
      <header class="poster__top">
        <div class="poster__brand">
          <p class="poster__name">${esc(pharmacy.name)}</p>
          <p class="poster__loc">${esc(pharmacy.shortLocation[lang])}</p>
        </div>
        <p class="poster__topright">${c.poster.topRight}</p>
      </header>

      <div class="poster__hero">
        <p class="poster__kicker"><span class="poster__kicker-mark" aria-hidden="true"></span>${c.poster.kicker}</p>
        <h1 class="poster__headline">${c.poster.headline}</h1>
        <p class="poster__deck">${c.poster.deck}</p>
      </div>

      <section class="poster__scan" aria-labelledby="poster-url-kicker">
        <div class="poster__urlblock">
          <p class="poster__label" id="poster-url-kicker">${c.poster.urlKicker}</p>
          <p class="poster__url" aria-label="${CANONICAL_RECORD_URL}">
            ${urlParts.map((part) => `<span>${part}</span>`).join('\n            ')}
          </p>
          <p class="poster__scanline"><span class="poster__scan-icon" aria-hidden="true">${ICONS.scan}</span>${c.poster.scan}</p>
        </div>
        <div class="poster__qr">
          <img src="${paths.qrSvg}" alt="${escAttr(c.poster.qrAlt)}" width="240" height="240">
        </div>
      </section>

      <section class="poster__checks" aria-labelledby="poster-checks-title">
        <h2 class="poster__checks-title" id="poster-checks-title">${c.poster.checkTitle}</h2>
        <ul class="poster__checklist">
          ${c.poster.checks
            .map((check, i) => `<li><span class="poster__checkno" aria-hidden="true">0${i + 1}</span><span>${check}</span></li>`)
            .join('\n          ')}
        </ul>
      </section>

      <section class="poster__details" aria-label="${c.poster.detailsLabel}">
        <div class="poster__detail poster__detail--premises">
          <h3>${c.poster.premisesLabel}</h3>
          <p>${esc(pharmacy.premises[lang])}</p>
        </div>
        <div class="poster__detail poster__detail--licences">
          <h3>${c.poster.licencesLabel}</h3>
          <ul class="poster__licences">
            ${pharmacy.licences.map((l) => `<li><span>${l.form}</span> <strong>${esc(l.number)}</strong></li>`).join('\n            ')}
          </ul>
        </div>
        <div class="poster__detail poster__detail--call">
          <h3>${c.poster.callLabel}</h3>
          <a class="poster__phone" href="${pharmacy.contacts.phoneHref}">${pharmacy.contacts.phoneDisplay}</a>
          <p class="poster__hours">${pharmacy.contacts.hours[lang]}</p>
          <p class="poster__callnote">${c.poster.callNote}</p>
        </div>
      </section>

      <footer class="poster__end">
        <p class="poster__legal">${c.poster.demoLine}</p>
        <div class="poster__endrow">
          <span>${c.poster.legal}</span>
          <span>${c.poster.edition}</span>
        </div>
      </footer>
    </article>
  </div>
</div>
</main>
<script src="${paths.js}" defer></script>
<script src="${paths.posterJs}" defer></script>
</body>
</html>
`;
}

/* ------------------------------------------------------------------ */
/* root redirect & 404                                                 */
/* ------------------------------------------------------------------ */

export function renderRootRedirect() {
  return `<!doctype html>
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Awadh Hospital Pharmacy — Public record</title>
  <meta http-equiv="refresh" content="0; url=./pharmacy/">
  <link rel="canonical" href="${CANONICAL_RECORD_URL}">
  <link rel="icon" href="./assets/img/favicon.svg" type="image/svg+xml">
  <meta name="robots" content="noindex">
  <script>location.replace('./pharmacy/' + location.hash);</script>
</head>
<body>
  <p>Redirecting to the <a href="./pharmacy/">public record of Awadh Hospital Pharmacy</a>.</p>
</body>
</html>
`;
}

export function render404() {
  /* Root-relative path on the production host; works at any nested 404 URL. */
  const sitePath = new URL(SITE_BASE).pathname.replace(/\/$/, '');
  return `<!doctype html>
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(STR.en.title.notFound)}</title>
  <meta name="robots" content="noindex">
  <link rel="icon" href="${sitePath}/assets/img/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="${sitePath}/assets/css/monocle.css">
</head>
<body class="page page--notfound page--en">
  <main id="main" class="notfound" tabindex="-1">
    <div class="notfound__inner">
      <a class="wordmark" href="${sitePath}/pharmacy/">${esc(pharmacy.name)}</a>
      <p class="eyebrow">${STR.en.notFound.eyebrow}</p>
      <h1>${STR.en.notFound.h1}</h1>
      <p lang="hi">${STR.hi.notFound.h1} ${STR.hi.notFound.body}</p>
      <p>${STR.en.notFound.body}</p>
      <p class="btnrow">
        <a class="btn btn--ink" href="${sitePath}/pharmacy/">${STR.en.notFound.cta} ${ICONS.arrowRight}</a>
        <a class="btn btn--outline" href="${sitePath}/hi/pharmacy/">${STR.hi.notFound.cta} ${ICONS.arrowRight}</a>
      </p>
    </div>
  </main>
</body>
</html>
`;
}

export function renderSitemap() {
  const urls = [
    ['', '1.0'],
    ['pharmacy/', '1.0'],
    ['hi/pharmacy/', '0.9'],
    ['poster/', '0.5'],
    ['hi/poster/', '0.5'],
    ['order/', '0.6'],
    ['hi/order/', '0.5'],
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls
  .map(
    ([path, priority]) => `  <url>
    <loc>${SITE_BASE}/${path}</loc>
    <lastmod>${dates.stockUpdated.iso}</lastmod>
    <priority>${priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`;
}
