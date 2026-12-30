#!/usr/bin/env node
/**
 * Acceptance QA for the Awadh Hospital Pharmacy public record.
 *
 *   npm test                          # local static server + full suite
 *   BASE_URL=https://…/design-11/ npm test   # same suite against production
 *
 * Needs: Playwright Chromium, @axe-core/playwright, python3 with pymupdf + zxing-cpp + Pillow.
 */
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

import { pharmacy, dates, PHARMACISTS, STOCK, STOCK_COUNTS, PRICES, SITE_BASE, CANONICAL_RECORD_URL } from '../src/data.mjs';
import { STR } from '../src/i18n.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = process.env.QA_OUT || '/tmp/qa-output';
await mkdir(OUT, { recursive: true });

const norm = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
const ci = (haystack, needle) => norm(haystack).toLowerCase().includes(norm(needle).toLowerCase());
const failures = [];
let checks = 0;

function check(condition, label, detail = '') {
  checks += 1;
  if (!condition) {
    failures.push(`${label}${detail ? ` — ${detail}` : ''}`);
    console.log(`  ✗ ${label}${detail ? ` — ${detail}` : ''}`);
  }
  return Boolean(condition);
}

function section(title) {
  console.log(`\n=== ${title} ===`);
}

/* ------------------------------------------------------------------ */
/* static server (local mode)                                          */
/* ------------------------------------------------------------------ */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
};

async function startLocalServer() {
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      let rel = decodeURIComponent(url.pathname);
      if (rel === '/design-11' || rel === '/design-11/') rel = '/design-11/index.html';
      if (rel.startsWith('/design-11/')) rel = rel.slice('/design-11'.length);
      if (rel.endsWith('/')) rel += 'index.html';
      const file = normalize(join(ROOT, rel));
      if (!file.startsWith(ROOT) || !existsSync(file)) {
        const body = await readFile(join(ROOT, '404.html'));
        res.writeHead(404, { 'content-type': MIME['.html'] });
        res.end(body);
        return;
      }
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch (error) {
      res.writeHead(500, { 'content-type': 'text/plain' });
      res.end(String(error));
    }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { server, origin: `http://127.0.0.1:${server.address().port}` };
}

const externalBase = process.env.BASE_URL ? process.env.BASE_URL.replace(/\/+$/, '') : '';
const local = externalBase ? null : await startLocalServer();
const SITE_PATH = new URL(SITE_BASE).pathname.replace(/\/$/, '');
const BASE = externalBase || `${local.origin}/design-11`;
const ORIGIN = new URL(BASE).origin;
const IS_LOCAL = !externalBase;

console.log(`Testing ${BASE} (${IS_LOCAL ? 'local server' : 'external / production'})`);

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

function pythonJson(script, args) {
  const result = spawnSync('python3', [join(ROOT, 'scripts', script), ...args], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  if (result.status !== 0) throw new Error(`${script} failed: ${result.stderr}`);
  return JSON.parse(result.stdout);
}

function decodeQr(paths) {
  const result = spawnSync('python3', [join(ROOT, 'scripts', 'decode_qr.py'), ...paths], { encoding: 'utf8' });
  return { status: result.status, texts: result.stdout.split('\n').map((s) => s.trim()).filter(Boolean), stderr: result.stderr };
}

function watch(page, bucket) {
  page.on('console', (msg) => {
    if (msg.type() === 'error') bucket.consoleErrors.push(msg.text());
  });
  page.on('pageerror', (error) => bucket.pageErrors.push(error.message));
  page.on('requestfailed', (request) => {
    const failure = request.failure()?.errorText || '';
    if (!/ERR_ABORTED/.test(failure)) bucket.failedRequests.push(`${request.url()} (${failure})`);
  });
  page.on('response', (response) => {
    if (response.status() >= 400) bucket.badResponses.push(`${response.status()} ${response.url()}`);
    const url = response.url();
    if (!url.startsWith(ORIGIN) && !url.startsWith('data:') && !url.startsWith('blob:')) bucket.thirdParty.push(url);
  });
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(ORIGIN) && !url.startsWith('data:') && !url.startsWith('blob:')) bucket.thirdParty.push(url);
  });
}

function bucketReset(bucket) {
  bucket.consoleErrors.length = 0;
  bucket.pageErrors.length = 0;
  bucket.failedRequests.length = 0;
  bucket.badResponses.length = 0;
  bucket.thirdParty.length = 0;
}

async function loadPage(page, url) {
  await page.goto(url, { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(180);
  await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = 'auto';
    document.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = 'eager'; });
    window.scrollTo(0, document.body.scrollHeight);
    await new Promise((ok) => setTimeout(ok, 120));
    window.scrollTo(0, 0);
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images).map((img) =>
        img.complete ? null : new Promise((ok) => { img.onload = img.onerror = ok; setTimeout(ok, 4000); })
      )
    );
    window.scrollTo(0, 0);
  });
}

function overlaps(a, b) {
  const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return x > 0.75 && y > 0.75;
}

async function headerOverlaps(page) {
  const groups = ['.utility__inner', '.masthead__inner', '.mainnav__inner', '.poster-toolbar__inner'];
  const bad = [];
  for (const selector of groups) {
    const rects = await page.evaluate((sel) => {
      const parent = document.querySelector(sel);
      if (!parent) return [];
      return Array.from(parent.children)
        .filter((el) => {
          const style = getComputedStyle(el);
          const rect = el.getBoundingClientRect();
          return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0.5 && rect.height > 0.5;
        })
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { cls: el.className || el.tagName, left: r.left, right: r.right, top: r.top, bottom: r.bottom };
        });
    }, selector);
    for (let i = 0; i < rects.length; i += 1) {
      for (let j = i + 1; j < rects.length; j += 1) {
        if (overlaps(rects[i], rects[j])) bad.push(`${selector}: "${rects[i].cls}" overlaps "${rects[j].cls}"`);
      }
    }
  }
  return bad;
}

/* ------------------------------------------------------------------ */
/* content assertions                                                  */
/* ------------------------------------------------------------------ */

async function recordContent(page, lang, viewport) {
  const c = STR[lang];
  const label = `[${lang}] record`;
  const viewportHeight = viewport.height;

  const data = await page.evaluate(async () => {
    const fontFamilies = ['Source Serif 4', 'Inter', 'Noto Serif Devanagari', 'Noto Sans Devanagari'];
    await Promise.all(fontFamilies.map((family) => document.fonts.load(`16px "${family}"`, '₹ A अ')));
    await document.fonts.ready;
    const text = (sel) => (document.querySelector(sel)?.textContent || '').replace(/\s+/g, ' ').trim();
    const visible = (el) => {
      const style = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return style.display !== 'none' && style.visibility !== 'hidden' && r.width > 0 && r.height > 0;
    };
    const rect = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { top: r.top + window.scrollY, bottom: r.bottom + window.scrollY, height: r.height };
    };
    const priceRows = Array.from(document.querySelectorAll('[data-price-row]'));
    const stockRows = Array.from(document.querySelectorAll('[data-stock-row]'));
    return {
      lang: document.documentElement.lang,
      title: document.title,
      metaDesc: document.querySelector('meta[name="description"]')?.content || '',
      h1s: Array.from(document.querySelectorAll('h1')).map((h) => h.textContent.replace(/\s+/g, ' ').trim()),
      bodyText: document.body.innerText.replace(/\s+/g, ' ').trim(),
      identityText: text('#licence'),
      identityRect: rect('#licence'),
      h1Rect: rect('h1'),
      pharmacists: Array.from(document.querySelectorAll('.pharm-card')).map((card) => ({
        text: card.innerText.replace(/\s+/g, ' ').trim(),
        imgAlt: card.querySelector('img')?.alt || '',
        imgOk: Boolean(card.querySelector('img')?.complete && card.querySelector('img')?.naturalWidth > 0),
      })),
      stockRows: stockRows.map((row) => ({
        status: row.getAttribute('data-status'),
        text: row.innerText.replace(/\s+/g, ' ').trim(),
        hidden: row.hidden,
        cells: Array.from(row.querySelectorAll('td')).map((td) => td.innerText.replace(/\s+/g, ' ').trim()),
      })),
      priceRows: priceRows.map((row) => ({
        hidden: row.hidden,
        cells: Array.from(row.querySelectorAll('td')),
        cellTexts: Array.from(row.querySelectorAll('td')).map((td) => td.innerText.replace(/\s+/g, ' ').trim()),
        labels: Array.from(row.querySelectorAll('.cell-label')).map((el) => ({ text: el.textContent.trim(), visible: visible(el) })),
      })),
      priceValues: priceRows.flatMap((row) => Array.from(row.querySelectorAll('td.price .val')).map((v) => v.textContent.replace(/\s+/g, ' ').trim())),
      priceHeaders: Array.from(document.querySelectorAll('.table--prices thead th')).map((th) => ({ text: th.textContent.trim(), scope: th.getAttribute('scope') })),
      stockHeaders: Array.from(document.querySelectorAll('.table--stock thead th')).map((th) => ({ text: th.textContent.trim(), scope: th.getAttribute('scope') })),
      captions: Array.from(document.querySelectorAll('.table caption')).map((cap) => cap.textContent.trim()),
      regions: Array.from(document.querySelectorAll('.record-main .tablewrap')).map((el) => ({
        role: el.getAttribute('role'),
        tabindex: el.getAttribute('tabindex'),
        labelledby: el.getAttribute('aria-labelledby'),
        target: el.getAttribute('aria-labelledby') ? Boolean(document.getElementById(el.getAttribute('aria-labelledby'))) : false,
      })),
      telHrefs: Array.from(document.querySelectorAll('a[href^="tel:"]')).map((a) => a.getAttribute('href')),
      langLinks: Array.from(document.querySelectorAll('.lang__link')).map((a) => ({
        href: a.getAttribute('href'),
        text: a.textContent.trim(),
        active: a.getAttribute('aria-current') === 'true',
        hreflang: a.getAttribute('hreflang'),
        lang: a.getAttribute('lang'),
      })),
      stockCountText: text('[data-stock-count]'),
      priceCountText: text('[data-price-count]'),
      fonts: {
        serif: document.fonts.check('16px "Source Serif 4"'),
        sans: document.fonts.check('16px "Inter"'),
        notoSerif: document.fonts.check('16px "Noto Serif Devanagari"'),
        notoSans: document.fonts.check('16px "Noto Sans Devanagari"'),
      },
      cookie: document.cookie,
    };
  });

  check(data.lang === (lang === 'hi' ? 'hi' : 'en-IN'), `${label}: html lang is ${lang === 'hi' ? 'hi' : 'en-IN'}`, data.lang);
  check(data.title === c.title.record, `${label}: localized title matches i18n`, data.title);
  check(data.metaDesc === c.metaDesc.record, `${label}: localized meta description matches i18n`);
  check(data.h1s.length === 1 && data.h1s[0].includes(pharmacy.name), `${label}: one h1 carrying the pharmacy name`, JSON.stringify(data.h1s));
  check(data.cookie === '', `${label}: no cookies set in document.cookie`);

  /* R2 identity */
  for (const required of [pharmacy.name, pharmacy.licenceHolder[lang], pharmacy.premises[lang], ...pharmacy.licences.flatMap((l) => [l.form, l.number])]) {
    check(ci(data.identityText, required) || ci(data.bodyText, required), `${label}: identity shows "${required}"`);
  }
  if (viewport.height <= 900 && (viewport.width === 1440 || viewport.width === 390)) {
    check(data.h1Rect && data.h1Rect.bottom <= viewportHeight, `${label}: h1 is inside the first ${viewport.width}×${viewportHeight} viewport`, `bottom=${data.h1Rect?.bottom}`);
    check(data.identityRect && data.identityRect.bottom <= viewportHeight, `${label}: licence holder, numbers and premises are inside the first ${viewport.width}×${viewportHeight} viewport`, `bottom=${data.identityRect?.bottom}`);
  }

  /* R3 pharmacists */
  check(data.pharmacists.length === PHARMACISTS.length, `${label}: ${PHARMACISTS.length} pharmacist cards rendered`, String(data.pharmacists.length));
  for (const pharmacist of PHARMACISTS) {
    const card = data.pharmacists.find((entry) => entry.text.includes(pharmacist.name));
    check(Boolean(card), `${label}: pharmacist ${pharmacist.name} listed`);
    if (!card) continue;
    for (const required of [pharmacist.role[lang], pharmacist.registration, pharmacist.consent[lang]]) {
      check(ci(card.text, required), `${label}: ${pharmacist.name} card shows "${required}"`);
    }
    check(card.imgAlt.toLowerCase().includes(pharmacist.name.toLowerCase()) && card.imgAlt.length > 10, `${label}: ${pharmacist.name} photo has descriptive alt text`, card.imgAlt);
    check(card.imgOk, `${label}: ${pharmacist.name} photo loaded`);
  }
  check(ci(data.bodyText, c.pharm.illustrative), `${label}: pharmacist photos labelled illustrative`);

  /* R4/R5 stock */
  check(data.stockRows.length === STOCK.length, `${label}: ${STOCK.length} stock rows rendered`, String(data.stockRows.length));
  check(data.stockRows.every((row) => !row.hidden), `${label}: all stock rows visible before any search`);
  const statusCounts = data.stockRows.reduce((acc, row) => { acc[row.status] = (acc[row.status] || 0) + 1; return acc; }, {});
  check(statusCounts.in === STOCK_COUNTS.in && statusCounts.low === STOCK_COUNTS.low && statusCounts.out === STOCK_COUNTS.out, `${label}: stock status counts are 20 / 6 / 2`, JSON.stringify(statusCounts));
  for (const row of data.stockRows) {
    check([c.stock.status.in, c.stock.status.low, c.stock.status.out].some((statusText) => ci(row.text, statusText)), `${label}: stock row "${row.text.slice(0, 32)}…" has a text status`, row.text);
  }
  for (const required of [dates.stockUpdated[lang], dates.stockNext[lang], c.stock.indicativeTitle, c.stock.cadenceValue, c.stock.eyebrow]) {
    check(ci(data.bodyText, required), `${label}: stock section shows "${required}"`);
  }
  const expectedStockCount = c.stock.countTemplate.replace('{shown}', String(STOCK.length)).replace('{total}', String(STOCK.length));
  check(norm(data.stockCountText).toLowerCase() === norm(expectedStockCount).toLowerCase(), `${label}: stock count reads ${expectedStockCount}`, data.stockCountText);
  check(data.stockHeaders.length === 4 && data.stockHeaders.every((th) => th.scope === 'col'), `${label}: stock table has 4 th[scope=col]`);
  check(data.captions.some((cap) => cap.includes('28') || cap.includes('स्टॉक')), `${label}: stock table caption present`);

  /* R6 prices */
  const expectedHeaders = c.prices.columns;
  const expectedHeaderList = [expectedHeaders.manufacturer, expectedHeaders.brand, expectedHeaders.generic, expectedHeaders.ptr, expectedHeaders.ptc];
  check(data.priceHeaders.length === 5, `${label}: price table has exactly 5 columns`, String(data.priceHeaders.length));
  check(data.priceHeaders.every((th, i) => th.text === expectedHeaderList[i] && th.scope === 'col'), `${label}: price table headers and th[scope=col] match the required labels`, JSON.stringify(data.priceHeaders));
  if (lang === 'en') {
    check(
      JSON.stringify(data.priceHeaders.map((th) => th.text)) === JSON.stringify(['Manufacturer name', 'Brand name', 'Generic drug name', 'PTR: Price to Retail (Hospital)', 'PTC: Price to Consumer']),
      '[en] price table uses the exact five English column labels',
      JSON.stringify(data.priceHeaders.map((th) => th.text)),
    );
  }
  check(data.priceRows.length === PRICES.length, `${label}: ${PRICES.length} price rows rendered`, String(data.priceRows.length));
  check(data.priceRows.every((row) => !row.hidden), `${label}: all price rows visible before any search`);
  const inrPattern = /^₹[0-9][0-9,]*\.[0-9]{2}$/;
  check(data.priceValues.length === PRICES.length * 2 && data.priceValues.every((value) => inrPattern.test(value)), `${label}: every PTR/PTC value is ₹ with two decimals and Indian grouping`, data.priceValues.find((v) => !inrPattern.test(v)) || `count ${data.priceValues.length}`);
  const inr = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n).replace(/\s+/g, ' ').trim();
  const expectedValues = PRICES.flatMap((row) => [row.ptr, row.ptc]).map(inr);
  check(JSON.stringify(data.priceValues) === JSON.stringify(expectedValues), `${label}: PTR/PTC values match data formatted as en-IN INR`, `${data.priceValues.slice(0, 4).join(' | ')} vs ${expectedValues.slice(0, 4).join(' | ')}`);
  check(data.priceRows.every((row) => row.cellTexts[0] && row.cellTexts[1] && row.cellTexts[2]), `${label}: every price row has manufacturer, brand and generic name`);
  for (const required of [c.prices.ptrTitle, c.prices.ptrText, c.prices.ptcTitle, c.prices.ptcText, c.prices.effective, c.prices.eyebrow, c.prices.demoTag, c.prices.demoNote]) {
    check(ci(data.bodyText, required), `${label}: price section shows "${required}"`);
  }
  const expectedPriceCount = c.prices.countTemplate.replace('{shown}', String(PRICES.length)).replace('{total}', String(PRICES.length));
  check(norm(data.priceCountText).toLowerCase() === norm(expectedPriceCount).toLowerCase(), `${label}: price count reads ${expectedPriceCount}`, data.priceCountText);
  check(data.captions.length >= 2, `${label}: both stock and price tables have captions`);
  check(data.regions.length === 2 && data.regions.every((r) => r.role === 'region' && r.tabindex === '0' && r.labelledby && r.target), `${label}: stock and price table scroll regions are keyboard-focusable and labelled`, JSON.stringify(data.regions));

  const labelCheck = data.priceRows.every((row) => row.labels.length === 5 && row.labels.map((l) => l.text).join('|') === expectedHeaderList.join('|'));
  check(labelCheck, `${label}: every price row carries all five value labels in the DOM`);
  if (viewport.width <= 390) {
    check(data.priceRows.every((row) => row.labels.every((l) => l.visible)), `${label}: mobile price cards show the DOM value labels`);
  }
  /* Identifier preservation: official names remain Latin even on the Hindi page. */
  check(ci(data.bodyText, PRICES[0].manufacturer) && ci(data.bodyText, PRICES[0].brand), `${label}: manufacturer/brand identifiers stay as printed`);

  /* R7 poster section on record page */
  check(data.bodyText.replace(/\s+/g, '').includes(CANONICAL_RECORD_URL), `${label}: record page prints the canonical URL`);
  check(ci(data.bodyText, dates.priceEffective[lang]) || ci(data.bodyText, dates.stockUpdated[lang]), `${label}: data dates come from the data file`);

  /* R8 corrections */
  for (const required of [c.corrections.eyebrow, c.corrections.h2, c.corrections.phoneLabel, c.corrections.hoursLabel, c.corrections.demoNote]) {
    check(ci(data.bodyText, required), `${label}: corrections block shows "${required}"`);
  }
  check(data.telHrefs.length >= 4, `${label}: tel: links present across page (${data.telHrefs.length})`);
  check(data.telHrefs.every((href) => href === `tel:${pharmacy.contacts.phoneHref.replace('tel:', '')}`), `${label}: tel: links use the data phone number`);
  check(ci(data.bodyText, pharmacy.contacts.hours[lang]), `${label}: correction hours shown`);
  check(pharmacy.contacts.phoneDisplay.replace(/\s+/g, ' ').split(' ')[0] === '+91' && data.bodyText.includes('+91 90000 00000'), `${label}: placeholder phone appears as printed`);

  /* R9 demo */
  for (const required of [c.masthead.demoBadge, c.footer.demoBadge, c.footer.about, c.footer.disclaimer]) {
    check(ci(data.bodyText, required), `${label}: demo disclosure "${required}"`);
  }

  /* R10 language switch */
  check(data.langLinks.length === 2, `${label}: language switcher has two links`, String(data.langLinks.length));
  const active = data.langLinks.filter((l) => l.active);
  check(active.length === 1 && active[0].text === (lang === 'hi' ? 'हिंदी' : 'EN'), `${label}: switcher marks the active language`, JSON.stringify(data.langLinks));
  check(data.langLinks.every((l) => l.hreflang && l.lang), `${label}: switcher links carry hreflang/lang`);

  /* fonts */
  check(data.fonts.serif && data.fonts.sans && data.fonts.notoSerif && data.fonts.notoSans, `${label}: self-hosted serif, sans and Devanagari fonts loaded`, JSON.stringify(data.fonts));
}

async function orderContent(page, lang) {
  const c = STR[lang];
  const label = `[${lang}] order`;
  const data = await page.evaluate(() => {
    const text = (sel) => (document.querySelector(sel)?.textContent || '').replace(/\s+/g, ' ').trim();
    return {
      lang: document.documentElement.lang,
      title: document.title,
      metaDesc: document.querySelector('meta[name="description"]')?.content || '',
      h1s: Array.from(document.querySelectorAll('h1')).map((h) => h.textContent.replace(/\s+/g, ' ').trim()),
      bodyText: document.body.innerText.replace(/\s+/g, ' ').trim(),
      transcriptText: text('.transcript'),
      transcriptLang: document.querySelector('.transcript')?.getAttribute('lang'),
      transcriptLabel: text('.transcript__label'),
      formatHeaders: Array.from(document.querySelectorAll('.table--format thead th')).map((th) => ({ text: th.textContent.trim(), scope: th.getAttribute('scope') })),
      mappingRows: document.querySelectorAll('.table--mapping tbody tr').length,
      summary: document.querySelector('#summary')?.innerText.replace(/\s+/g, ' ').trim() || '',
      tocLinks: Array.from(document.querySelectorAll('.toc a')).map((a) => a.getAttribute('href')),
      tocTargets: Array.from(document.querySelectorAll('.toc a')).map((a) => Boolean(document.getElementById(a.getAttribute('href').slice(1)))),
      langLinks: Array.from(document.querySelectorAll('.lang__link')).map((a) => ({ text: a.textContent.trim(), active: a.getAttribute('aria-current') === 'true', href: a.getAttribute('href') })),
    };
  });

  check(data.lang === (lang === 'hi' ? 'hi' : 'en-IN'), `${label}: html lang set`);
  check(data.title === c.title.order, `${label}: localized title`);
  check(data.metaDesc === c.metaDesc.order, `${label}: localized meta description`);
  check(data.h1s.length === 1 && data.h1s[0] === c.order.h1, `${label}: one h1 with localized heading`, JSON.stringify(data.h1s));
  check(data.transcriptLang === (lang === 'hi' ? 'en' : null), `${label}: transcript is marked as English on the Hindi page`, String(data.transcriptLang));
  check(data.transcriptLabel === c.order.transcriptNote, `${label}: transcript label says English wording is verbatim`);

  const verbatim = [
    'Office of the Commissioner, Food Safety and Drug Administration, Uttar Pradesh (U.P.), Lucknow',
    'F.S.D.A./A.K./2026-27/838 (number handwritten)',
    '01/10/2026',
    'Paragraph 25 of the Drug Price Control Order (DPCO), 2013 provides that:',
    '"Every retailer and dealer shall display the price list, as furnished by the manufacturer or importer, at a conspicuous place on the premises where he carries on business, so that it is easily accessible to any person wishing to see or know it."',
    'The above provision of the DPCO applies to all pharmacies, including hospital pharmacies.',
    "The facts found during enforcement action taken by UPFSDA in recent months make it clear that licensed firms are not taking the action required under this provision.",
    "It is noteworthy that the Hon'ble Supreme Court has also taken cognizance of these facts in W.P.(C) No. 717/2026, Sanjay Kulshreshtha vs. Union of India, and other cases.",
    'Sections 18(B), 22(1)(cca) and 22(1)(d) of the Drugs and Cosmetics Act, 1940',
    'It shall be mandatory for every pharmacy (Retail) to set up a public website and display the following information on it:',
    'Licence details (name of the pharmacy, licence number, name of the licence holder and address of the licensed premises).',
    'Details of the pharmacist appointed by the pharmacy (firm/hospital): name, registration number and photograph.',
    'Stock details (weekly).',
    'The above information shall be updated regularly.',
    'Pharmacies operating within hospital premises, or operated for hospital in-patients, where patients have no practical alternative for buying medicines/medical devices/nutraceuticals, must display their price list on the website in the following format:',
    '"Price to Retail" means the rate at which the hospital pharmacy purchases medicines from the manufacturer/marketer.',
    '"Price to Consumer" means the price fixed by the hospital pharmacy for sale to the patient.',
    'It shall be mandatory for all pharmacies to prominently display the website URL at their counter and to make it available to customers through an app, QR code, etc.',
    'UPFSDA is issuing the above directions in the wider public interest, keeping in view the uninterrupted supply of safe and quality medicines. This is not a price control order; it is based on self-disclosure of necessary information by pharmacies in the public interest.',
    '(Dr. Roshan Jacob)',
    'F.S.D.A./A.K./2026-27/ (number left blank), of even date.',
    'Copy forwarded to the following for information and necessary action:',
    'All Drug Inspectors, Office of the District Magistrate, Food Safety and Drug Administration, U.P., with the direction to ensure that a copy of the said order reaches all pharmacies in their area of work.',
    'All Chemist & Drugist Associations, U.P.',
    'Guard file.',
  ];
  const flatTranscript = norm(data.transcriptText);
  for (const phrase of verbatim) {
    check(flatTranscript.includes(phrase), `${label}: transcript reproduces "${phrase.slice(0, 56)}${phrase.length > 56 ? '…' : ''}"`);
  }
  check(data.formatHeaders.length === 5 && data.formatHeaders.every((th) => th.scope === 'col'), `${label}: format table has 5 th[scope=col]`);
  check(
    JSON.stringify(data.formatHeaders.map((th) => th.text)) === JSON.stringify(['Manufacturer name', 'Brand name', 'Generic drug name', 'PTR: Price to Retail (Hospital)', 'PTC: Price to Consumer']),
    `${label}: order format table uses the five required labels`,
    JSON.stringify(data.formatHeaders.map((th) => th.text)),
  );
  check(data.mappingRows === 4, `${label}: mapping table has four directions`, String(data.mappingRows));
  check(data.tocLinks.length > 0 && data.tocTargets.every(Boolean), `${label}: every table-of-contents link targets an element`, JSON.stringify(data.tocLinks));
  for (const required of [c.order.eyebrow, c.order.h1, c.order.deck, c.order.noticeTitle, c.order.noticeBody, c.order.mappingTitle, c.order.mappingNote, c.order.printBtn]) {
    check(ci(data.bodyText, required), `${label}: page shows "${required.slice(0, 48)}"`);
  }
  check(data.bodyText.toLowerCase().includes('not an official government of uttar pradesh publication') || data.bodyText.includes('उत्तर प्रदेश सरकार का आधिकारिक प्रकाशन नहीं'), `${label}: disclaimer about not being a government publication present`);
  if (lang === 'hi') {
    check(Boolean(data.summary), '[hi] order: Hindi summary section present');
    for (const required of [STR.hi.order.summaryTitle, ...STR.hi.order.summaryPoints]) {
      check(data.summary.includes(norm(required)), `[hi] order: summary includes "${required.slice(0, 50)}…"`);
    }
    check(/अनौपचारिक|आधिकारिक अनुवाद नहीं/.test(data.summary), '[hi] order: summary is clearly labelled as unofficial');
  } else {
    check(!data.summary, '[en] order: no Hindi summary on English page');
  }
  const active = data.langLinks.filter((l) => l.active);
  check(data.langLinks.length === 2 && active.length === 1 && data.langLinks.every((l) => l.href), `${label}: language switcher present with active language`, JSON.stringify(data.langLinks));
}

async function posterContent(page, lang, viewport) {
  const c = STR[lang];
  const label = `[${lang}] poster`;
  const data = await page.evaluate(() => {
    const poster = document.querySelector('#counter-poster');
    const rect = poster?.getBoundingClientRect();
    const text = poster?.innerText.replace(/\s+/g, ' ').trim() || '';
    return {
      lang: document.documentElement.lang,
      title: document.title,
      metaDesc: document.querySelector('meta[name="description"]')?.content || '',
      h1Count: document.querySelectorAll('h1').length,
      posterLang: poster?.getAttribute('lang'),
      posterText: text,
      posterRect: rect ? { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height } : null,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      bodyScrollWidth: document.documentElement.scrollWidth,
      qrAlt: poster?.querySelector('.poster__qr img')?.alt || '',
      qrSrc: poster?.querySelector('.poster__qr img')?.getAttribute('src') || '',
      qrOk: Boolean(poster?.querySelector('.poster__qr img')?.complete && poster?.querySelector('.poster__qr img')?.naturalWidth > 0),
      checklistCount: poster?.querySelectorAll('.poster__checklist li').length || 0,
      telHrefs: Array.from(poster?.querySelectorAll('a[href^="tel:"]') || []).map((a) => a.getAttribute('href')),
      langLinks: Array.from(document.querySelectorAll('.poster-toolbar .lang__link')).map((a) => ({ text: a.textContent.trim(), active: a.getAttribute('aria-current') === 'true', href: a.getAttribute('href') })),
      toolbar: document.querySelector('.poster-toolbar')?.innerText.replace(/\s+/g, ' ').trim() || '',
      pdfHref: document.querySelector('.poster-toolbar a.btn--outline')?.getAttribute('href') || '',
    };
  });

  check(data.lang === (lang === 'hi' ? 'hi' : 'en-IN'), `${label}: html lang set`);
  check(data.title === c.title.poster, `${label}: localized title`);
  check(data.metaDesc === c.metaDesc.poster, `${label}: localized meta description`);
  check(data.h1Count === 1, `${label}: one h1`, String(data.h1Count));
  check(data.posterLang === (lang === 'hi' ? 'hi' : 'en-IN'), `${label}: poster article lang set`);
  const posterFlat = norm(data.posterText).replace(/\s+/g, '').toLowerCase();
  for (const required of [pharmacy.name, ...pharmacy.licences.map((l) => l.number), pharmacy.premises[lang], pharmacy.contacts.phoneDisplay, pharmacy.contacts.hours[lang], c.poster.headline, c.poster.checkTitle, c.poster.demoLine, c.poster.legal, c.poster.edition]) {
    check(ci(data.posterText, required), `${label}: poster shows "${norm(required).slice(0, 54)}"`);
  }
  check(posterFlat.includes(CANONICAL_RECORD_URL.toLowerCase()), `${label}: poster prints the canonical URL (line-break tolerant)`, CANONICAL_RECORD_URL);
  check(data.checklistCount === c.poster.checks.length && data.checklistCount >= 4, `${label}: poster checklist has ${c.poster.checks.length} items`, String(data.checklistCount));
  check(data.qrOk && data.qrAlt.length > 10, `${label}: poster QR image loaded with alt text`, data.qrAlt);
  check(data.telHrefs.every((href) => href === pharmacy.contacts.phoneHref), `${label}: poster phone is a tel: link`);
  check(ci(data.toolbar, c.poster.back) && ci(data.toolbar, c.poster.printBtn) && ci(data.toolbar, c.poster.pdfBtn), `${label}: toolbar shows back, print and PDF labels`);
  check(data.pdfHref.endsWith(lang === 'hi' ? 'awadh-counter-poster-a4-hi.pdf' : 'awadh-counter-poster-a4.pdf'), `${label}: toolbar PDF link points to the ${lang} PDF`, data.pdfHref);
  const active = data.langLinks.filter((l) => l.active);
  check(data.langLinks.length === 2 && active.length === 1 && active[0].text === (lang === 'hi' ? 'हिंदी' : 'EN'), `${label}: poster toolbar language switcher marks the active language`, JSON.stringify(data.langLinks));
  if (data.posterRect) {
    check(data.posterRect.left >= -0.5 && data.posterRect.right <= viewport.width + 0.5, `${label}: poster fits inside the ${viewport.width}px screen viewport`, JSON.stringify(data.posterRect));
    if (viewport.width >= 900) {
      check(Math.abs(data.posterRect.width - 793.7) < 1.5 && Math.abs(data.posterRect.height - 1122.5) < 2, `${label}: poster is A4 at 96dpi on wide screens`, `${data.posterRect.width.toFixed(1)}×${data.posterRect.height.toFixed(1)}`);
    }
  }
}

/* ------------------------------------------------------------------ */
/* main                                                                */
/* ------------------------------------------------------------------ */

const browser = await chromium.launch();

const ALL_WIDTHS = [
  { width: 1440, height: 900 },
  { width: 1280, height: 900 },
  { width: 1024, height: 768 },
  { width: 961, height: 900 },
  { width: 901, height: 900 },
  { width: 820, height: 900 },
  { width: 768, height: 900 },
  { width: 600, height: 900 },
  { width: 390, height: 844 },
  { width: 360, height: 800 },
  { width: 320, height: 700 },
];

const PAGES = [
  { key: 'record-en', path: '/pharmacy/', type: 'record', lang: 'en', widths: ALL_WIDTHS },
  { key: 'record-hi', path: '/hi/pharmacy/', type: 'record', lang: 'hi', widths: ALL_WIDTHS },
  { key: 'order-en', path: '/order/', type: 'order', lang: 'en', widths: ALL_WIDTHS },
  { key: 'order-hi', path: '/hi/order/', type: 'order', lang: 'hi', widths: ALL_WIDTHS },
  { key: 'poster-en', path: '/poster/', type: 'poster', lang: 'en', widths: ALL_WIDTHS.filter((v) => [1440, 1280, 961, 820, 390, 320].includes(v.width)) },
  { key: 'poster-hi', path: '/hi/poster/', type: 'poster', lang: 'hi', widths: ALL_WIDTHS.filter((v) => [1440, 961, 390, 320].includes(v.width)) },
  { key: 'notfound', path: '/404.html', type: 'notfound', lang: 'en', widths: [ALL_WIDTHS[0], ALL_WIDTHS[8], ALL_WIDTHS[10]] },
];

const buckets = [];
const linkTargets = new Map();

try {
  /* ---------------- A. matrix ---------------- */
  section('A. Pages × viewports: load, errors, overflow, headings, images, header overlap');
  for (const job of PAGES) {
    let context = null;
    let currentWidth = 0;
    for (const viewport of job.widths) {
      if (!context || currentWidth !== viewport.width) {
        if (context) await context.close();
        context = await browser.newContext({ viewport, deviceScaleFactor: 1, colorScheme: 'light' });
        currentWidth = viewport.width;
      }
      const page = await context.newPage();
      const bucket = { consoleErrors: [], pageErrors: [], failedRequests: [], badResponses: [], thirdParty: [] };
      watch(page, bucket);
      const tag = `${job.key} @${viewport.width}`;
      await loadPage(page, `${BASE}${job.path}`);

      const probe = await page.evaluate(() => {
        const doc = document.documentElement;
        const imgs = Array.from(document.images).map((img) => ({ src: img.getAttribute('src'), ok: img.complete && img.naturalWidth > 0, alt: img.getAttribute('alt') }));
        const errors = Array.from(document.querySelectorAll('img')).filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.getAttribute('src'));
        return {
          scrollWidth: Math.max(doc.scrollWidth, document.body.scrollWidth),
          clientWidth: doc.clientWidth,
          h1Count: document.querySelectorAll('h1').length,
          brokenImages: errors,
          imagesWithoutAlt: imgs.filter((img) => !img.ok || img.alt === null).map((img) => img.src),
          bodyText: document.body.innerText.replace(/\s+/g, ' ').trim(),
          landmarks: {
            header: document.querySelectorAll('header, [role="banner"]').length,
            nav: document.querySelectorAll('nav').length,
            main: document.querySelectorAll('main').length,
            footer: document.querySelectorAll('footer').length,
          },
          skip: Boolean(document.querySelector('.skip-link')),
        };
      });

      check(probe.scrollWidth <= probe.clientWidth + 1, `${tag}: no horizontal overflow`, `${probe.scrollWidth} > ${probe.clientWidth}`);
      check(bucket.consoleErrors.length === 0, `${tag}: no console errors`, bucket.consoleErrors.join(' | '));
      check(bucket.pageErrors.length === 0, `${tag}: no page errors`, bucket.pageErrors.join(' | '));
      check(bucket.failedRequests.length === 0 && bucket.badResponses.length === 0, `${tag}: no failed requests / 4xx-5xx`, [...bucket.failedRequests, ...bucket.badResponses].join(' | '));
      check(bucket.thirdParty.length === 0, `${tag}: no third-party requests`, Array.from(new Set(bucket.thirdParty)).join(' | '));
      check(probe.h1Count === 1, `${tag}: exactly one h1`, String(probe.h1Count));
      check(probe.brokenImages.length === 0 && probe.imagesWithoutAlt.length === 0, `${tag}: images load and carry alt text`, [...probe.brokenImages, ...probe.imagesWithoutAlt].join(' | '));
      check(probe.landmarks.main >= 1 && probe.landmarks.nav >= 1 || job.type === 'notfound', `${tag}: landmarks present`, JSON.stringify(probe.landmarks));
      if (job.type !== 'poster') {
        check(probe.landmarks.header >= 1 && probe.landmarks.footer >= 1 || job.type === 'notfound' && probe.landmarks.main === 1, `${tag}: header/footer landmarks present`, JSON.stringify(probe.landmarks));
      }
      const overlaps = await headerOverlaps(page);
      check(overlaps.length === 0, `${tag}: no header child overlap`, overlaps.join(' | '));

      if (job.type === 'record') {
        if (viewport.width === 1440 || viewport.width === 390) await recordContent(page, job.lang, viewport);
      } else if (job.type === 'order') {
        if (viewport.width === 1440) await orderContent(page, job.lang);
      } else if (job.type === 'poster') {
        await posterContent(page, job.lang, viewport);
      } else if (job.type === 'notfound') {
        check(probe.bodyText.includes(STR.en.notFound.h1) && probe.bodyText.includes(STR.hi.notFound.h1), `${tag}: 404 page shows English and Hindi messages`);
      }

      /* collect internal links/assets from the fully-loaded page */
      const refs = await page.evaluate(() => {
        const out = [];
        const add = (raw, base) => {
          if (!raw) return;
          if (/^(mailto:|tel:|data:|javascript:)/i.test(raw)) return;
          try { out.push(new URL(raw, base).href); } catch { /* ignore */ }
        };
        document.querySelectorAll('a[href]').forEach((a) => add(a.getAttribute('href'), location.href));
        document.querySelectorAll('img[src]').forEach((img) => add(img.getAttribute('src'), location.href));
        document.querySelectorAll('script[src]').forEach((s) => add(s.getAttribute('src'), location.href));
        document.querySelectorAll('link[rel="stylesheet"][href], link[rel="icon"][href], link[rel="preload"][href]').forEach((l) => add(l.getAttribute('href'), location.href));
        return out;
      });
      for (const ref of refs) {
        const url = new URL(ref);
        if (url.origin !== ORIGIN) continue;
        const key = url.origin + url.pathname + url.search;
        if (!linkTargets.has(key)) linkTargets.set(key, { paths: new Set(), hashes: new Set() });
        if (url.pathname.endsWith('/')) linkTargets.get(key).paths.add(job.key);
        if (url.hash) linkTargets.get(key).hashes.add(decodeURIComponent(url.hash.slice(1)));
      }

      buckets.push({ tag, bucket });
      await page.close();
    }
    if (context) await context.close();
    console.log(`  checked ${job.key} at ${job.widths.map((v) => v.width).join(', ')}`);
  }
  check(buckets.length > 0, 'matrix executed');

  /* ---------------- B. interactions ---------------- */
  section('B. Interactions');
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const bucket = { consoleErrors: [], pageErrors: [], failedRequests: [], badResponses: [], thirdParty: [] };
    watch(page, bucket);
    await loadPage(page, `${BASE}/pharmacy/`);

    const hay = (item) => `${item.name} ${item.form.en} ${item.form.hi} ${item.category.en} ${item.category.hi}`.toLowerCase();
    const expectedSearch = (query, status = 'all') =>
      STOCK.filter((item) => (status === 'all' || item.status === status) && query.toLowerCase().split(/\s+/).filter(Boolean).every((token) => hay(item).includes(token))).length;

    const visibleCount = () => page.evaluate(() => Array.from(document.querySelectorAll('[data-stock-row]')).filter((r) => !r.hidden).length);
    const stockCountText = () => page.locator('[data-stock-count]').textContent();

    /* stock search */
    for (const query of ['paracetamol', 'syrup', 'respiratory']) {
      await page.fill('#stock-search', query);
      await page.waitForTimeout(60);
      const expected = expectedSearch(query);
      check((await visibleCount()) === expected, `[stock] search "${query}" shows ${expected} rows`, `${await visibleCount()} visible`);
      check(norm(await stockCountText()) === `${expected} of 28 items shown`, `[stock] count label for "${query}"`, await stockCountText());
    }
    /* no results */
    await page.fill('#stock-search', 'zzzz-no-such-medicine');
    await page.waitForTimeout(60);
    check((await visibleCount()) === 0, '[stock] nonsense query hides all rows');
    check(await page.locator('[data-stock-empty]').isVisible(), '[stock] empty state is visible');
    check(!(await page.locator('.table--stock').isVisible()), '[stock] table hidden when there are no results');
    check(norm(await stockCountText()) === '0 of 28 items shown', '[stock] empty count label', await stockCountText());
    await page.click('[data-stock-reset]');
    await page.waitForTimeout(80);
    check((await visibleCount()) === 28, '[stock] reset restores 28 rows');
    check((await page.inputValue('#stock-search')) === '', '[stock] reset clears the search field');
    check(norm(await stockCountText()) === '28 of 28 items shown', '[stock] reset restores count label', await stockCountText());
    check(!(await page.locator('[data-stock-empty]').isVisible()), '[stock] empty state hidden after reset');

    /* status filters */
    for (const [status, expected] of [['in', STOCK_COUNTS.in], ['low', STOCK_COUNTS.low], ['out', STOCK_COUNTS.out]]) {
      await page.click(`[data-stock-filter="${status}"]`);
      await page.waitForTimeout(60);
      const count = await visibleCount();
      const statuses = await page.evaluate(() => Array.from(document.querySelectorAll('[data-stock-row]')).filter((r) => !r.hidden).map((r) => r.getAttribute('data-status')));
      check(count === expected && statuses.every((s) => s === status), `[stock] ${status} filter shows ${expected} rows`, `${count}`);
      check((await page.getAttribute(`[data-stock-filter="${status}"]`, 'aria-pressed')) === 'true', `[stock] ${status} filter aria-pressed=true`);
      check((await page.getAttribute('[data-stock-filter="all"]', 'aria-pressed')) === 'false', `[stock] ${status} filter deactivates All`);
    }
    /* combined query + out filter */
    await page.fill('#stock-search', 'paracetamol');
    await page.waitForTimeout(60);
    const combined = expectedSearch('paracetamol', 'out');
    check((await visibleCount()) === combined, `[stock] search + out filter matches ${combined} rows`, String(await visibleCount()));
    if (combined === 0) check(await page.locator('[data-stock-empty]').isVisible(), '[stock] combined empty state visible');
    /* clear button clears search only */
    await page.click('[data-stock-clear]');
    await page.waitForTimeout(60);
    check((await page.inputValue('#stock-search')) === '' && (await visibleCount()) === STOCK_COUNTS.out, '[stock] clear button clears query and keeps Out filter');
    await page.click('[data-stock-filter="all"]');
    await page.waitForTimeout(60);
    check((await visibleCount()) === 28, '[stock] All filter restores 28 rows');

    /* price search */
    const visiblePrices = () => page.evaluate(() => Array.from(document.querySelectorAll('[data-price-row]')).filter((r) => !r.hidden).length);
    const priceHay = (row) => `${row.manufacturer} ${row.brand} ${row.generic}`.toLowerCase();
    const expectedPrices = (query) => PRICES.filter((row) => query.toLowerCase().split(/\s+/).filter(Boolean).every((token) => priceHay(row).includes(token))).length;
    for (const query of ['kashi', 'injection', 'arogya labs']) {
      await page.fill('#price-search', query);
      await page.waitForTimeout(60);
      const expected = expectedPrices(query);
      check((await visiblePrices()) === expected, `[prices] search "${query}" shows ${expected} rows`, String(await visiblePrices()));
      check(norm(await page.locator('[data-price-count]').textContent()) === `${expected} of 20 medicines shown`, `[prices] count label for "${query}"`, await page.locator('[data-price-count]').textContent());
    }
    await page.fill('#price-search', 'zzzz');
    await page.waitForTimeout(60);
    check((await visiblePrices()) === 0 && (await page.locator('[data-price-empty]').isVisible()), '[prices] empty state on nonsense query');
    check(norm(await page.locator('[data-price-count]').textContent()) === '0 of 20 medicines shown', '[prices] empty count label', await page.locator('[data-price-count]').textContent());
    await page.click('[data-price-reset]');
    await page.waitForTimeout(60);
    check((await visiblePrices()) === 20 && (await page.inputValue('#price-search')) === '', '[prices] reset restores 20 rows and clears query');
    check(norm(await page.locator('[data-price-count]').textContent()) === '20 of 20 medicines shown', '[prices] reset restores count label', await page.locator('[data-price-count]').textContent());

    /* language switch keeps hash */
    await page.goto(`${BASE}/pharmacy/#price-list`, { waitUntil: 'load' });
    await page.waitForTimeout(250);
    const hrefHi = await page.getAttribute('[data-lang-link][hreflang="hi"]', 'href');
    check(hrefHi.endsWith('../hi/pharmacy/#price-list'), '[lang] Hindi switch preserves #price-list', hrefHi);
    await Promise.all([page.waitForURL('**/hi/pharmacy/#price-list'), page.click('[data-lang-link][hreflang="hi"]')]);
    await page.waitForTimeout(500);
    check(page.url().endsWith('/hi/pharmacy/#price-list'), '[lang] switching navigates to Hindi record with same hash', page.url());
    check((await page.getAttribute('html', 'lang')) === 'hi', '[lang] switched page has lang=hi');
    check((await page.title()) === STR.hi.title.record, '[lang] switched page has Hindi title', await page.title());
    const hrefEn = await page.getAttribute('[data-lang-link][hreflang="en"]', 'href');
    check(hrefEn.endsWith('../../pharmacy/#price-list'), '[lang] English switch on Hindi page preserves hash', hrefEn);
    await Promise.all([page.waitForURL('**/pharmacy/#price-list'), page.click('[data-lang-link][hreflang="en"]')]);
    await page.waitForTimeout(400);
    check(page.url().endsWith('/pharmacy/#price-list') && (await page.getAttribute('html', 'lang')) === 'en-IN', '[lang] switching back restores English page and hash', page.url());

    /* poster PDF <-> page language switch on poster page */
    await page.goto(`${BASE}/poster/`, { waitUntil: 'load' });
    await page.waitForTimeout(250);
    await Promise.all([page.waitForURL('**/hi/poster/'), page.click('.poster-toolbar [data-lang-link][hreflang="hi"]')]);
    check((await page.getAttribute('html', 'lang')) === 'hi' && (await page.title()) === STR.hi.title.poster, '[lang] poster switcher opens Hindi poster');

    check(bucket.consoleErrors.length === 0 && bucket.pageErrors.length === 0, '[interactions] no console/page errors', [...bucket.consoleErrors, ...bucket.pageErrors].join(' | '));
    await context.close();
  }

  /* ---------------- mobile menu ---------------- */
  section('C. Mobile menu, header collapse, print stubs');
  for (const width of [390, 820, 900, 901, 961, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    await loadPage(page, `${BASE}/pharmacy/`);
    const state = async () => page.evaluate(() => {
      const toggle = document.querySelector('[data-menu-toggle]');
      const list = document.getElementById('section-menu');
      const ts = getComputedStyle(toggle);
      const ls = getComputedStyle(list);
      const r = list.getBoundingClientRect();
      return {
        toggleDisplay: ts.display,
        expanded: toggle.getAttribute('aria-expanded'),
        listDisplay: ls.display,
        listOpen: list.classList.contains('is-open'),
        listWidth: r.width,
        listHeight: r.height,
      };
    });
    let s = await state();
    if (width <= 900) {
      check(s.toggleDisplay !== 'none', `@${width}: menu toggle visible`, s.toggleDisplay);
      check(s.expanded === 'false' && s.listDisplay === 'none', `@${width}: menu closed by default`, JSON.stringify(s));
      await page.click('[data-menu-toggle]');
      await page.waitForTimeout(80);
      s = await state();
      check(s.expanded === 'true' && s.listOpen && s.listDisplay !== 'none' && s.listHeight > 100, `@${width}: menu opens with aria-expanded=true`, JSON.stringify(s));
      await page.keyboard.press('Escape');
      await page.waitForTimeout(80);
      s = await state();
      const focusOnToggle = await page.evaluate(() => document.activeElement === document.querySelector('[data-menu-toggle]'));
      check(s.expanded === 'false' && !s.listOpen && s.listDisplay === 'none', `@${width}: Escape closes the menu`, JSON.stringify(s));
      check(focusOnToggle, `@${width}: Escape returns focus to the menu button`);
      await page.click('[data-menu-toggle]');
      await page.waitForTimeout(80);
      await page.click('#section-menu a[href$="#stock"]');
      await page.waitForTimeout(250);
      s = await state();
      check(s.expanded === 'false' && !s.listOpen, `@${width}: clicking a menu link closes the menu`, JSON.stringify(s));
      check(page.url().endsWith('#stock'), `@${width}: menu link navigates to #stock`, page.url());
    } else {
      check(s.toggleDisplay === 'none', `@${width}: menu toggle hidden on desktop`, s.toggleDisplay);
      check(s.listDisplay === 'flex' && s.listHeight > 20, `@${width}: desktop nav visible`, JSON.stringify(s));
    }
    await context.close();
  }

  /* print buttons */
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.addInitScript(() => {
      window.__printCalls = 0;
      window.print = () => { window.__printCalls += 1; };
    });
    for (const path of ['/order/', '/poster/', '/hi/poster/']) {
      await page.goto(`${BASE}${path}`, { waitUntil: 'load' });
      await page.waitForTimeout(250);
      await page.click('[data-print]');
      const calls = await page.evaluate(() => window.__printCalls);
      check(calls >= 1, `[print] button on ${path} calls window.print()`);
    }
    await context.close();
  }

  /* ---------------- D. accessibility (axe) ---------------- */
  section('D. axe-core (WCAG 2 A/AA + best practices) at 1440 and 390');
  {
    const axePages = ['/pharmacy/', '/hi/pharmacy/', '/order/', '/hi/order/', '/poster/', '/hi/poster/', '/404.html'];
    for (const width of [1440, 390]) {
      for (const path of axePages) {
        const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' });
        const page = await context.newPage();
        await loadPage(page, `${BASE}${path}`);
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
          .analyze();
        const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
        const minor = results.violations.filter((v) => v.impact !== 'serious' && v.impact !== 'critical');
        check(serious.length === 0, `[axe] ${path} @${width}: no serious/critical violations`, serious.map((v) => `${v.id} (${v.impact}) ×${v.nodes.length}: ${v.nodes[0]?.target}`).join(' | '));
        for (const violation of minor) {
          console.log(`    note: ${path} @${width}: ${violation.id} [${violation.impact}] ×${violation.nodes.length} — ${violation.nodes.slice(0, 2).map((n) => n.target.join(' ')).join('; ')}`);
        }
        await context.close();
      }
    }
  }

  /* ---------------- E. reduced motion ---------------- */
  section('E. Reduced motion');
  {
    const normal = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
    const p1 = await normal.newPage();
    await p1.goto(`${BASE}/pharmacy/`, { waitUntil: 'load' });
    const normalScroll = await p1.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior);
    await normal.close();

    const reduced = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const p2 = await reduced.newPage();
    await p2.goto(`${BASE}/pharmacy/`, { waitUntil: 'load' });
    const info = await p2.evaluate(() => {
      const btn = document.querySelector('.btn');
      const img = document.querySelector('.feature__art img');
      const durations = [btn, img].map((el) => {
        const style = getComputedStyle(el);
        return [style.transitionDuration, style.animationDuration].join(',');
      });
      return { scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior, durations };
    });
    const allShort = info.durations.every((d) => d.split(',').every((part) => part.trim() === '0s' || parseFloat(part) <= 0.0001));
    check(info.scrollBehavior === 'auto', '[motion] reduced-motion sets scroll-behavior: auto', info.scrollBehavior);
    check(allShort, '[motion] reduced-motion shortens transitions/animations', JSON.stringify(info.durations));
    console.log(`    (normal scroll-behavior: ${normalScroll})`);
    await reduced.close();
  }

  /* ---------------- F. links, anchors, assets ---------------- */
  section('F. Link, anchor and asset integrity');
  {
    for (const [url, info] of linkTargets) {
      const res = await fetch(url, { redirect: 'follow' });
      const ok = check(res.ok, `[link] ${url.replace(ORIGIN, '')} → ${res.status}`, res.ok ? '' : 'not 200');
      if (ok && info.hashes.size) {
        const html = await res.text();
        for (const hash of info.hashes) {
          const id = hash.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const found = new RegExp(`(?:id|name)=["']${id}["']`).test(html);
          check(found, `[anchor] ${url.replace(ORIGIN, '')} has target #${hash}`);
        }
      }
    }
    const linkList = Array.from(linkTargets.keys());
    check(linkList.some((u) => u.endsWith('/pharmacy/')), '[link] record URL was crawled');
    check(linkList.some((u) => u.endsWith('.pdf')), '[link] poster PDFs were crawled');
    check(linkList.some((u) => u.endsWith('.woff2')), '[link] font files were crawled');

    /* old/deleted assets must not be referenced anywhere */
    const allHtml = (await Promise.all(['/index.html', '/pharmacy/index.html', '/hi/pharmacy/index.html', '/order/index.html', '/hi/order/index.html', '/poster/index.html', '/hi/poster/index.html', '/404.html'].map(async (p) => {
      const res = await fetch(`${BASE}${p}`);
      return res.ok ? res.text() : '';
    }))).join('\n');
    check(!/data\.js|base\.css|assets\/js\/data|\.reveal/.test(allHtml), '[assets] no stale references to old base.css / data.js / reveal classes');
    check(!/googletagmanager|google-analytics|gtag\(|facebook\.net|hotjar|clarity\.ms|cdn\.jsdelivr|fonts\.googleapis|fonts\.gstatic|unpkg\.com|cdnjs/.test(allHtml), '[assets] no analytics, trackers or third-party CDNs in HTML');
    check(!/document\.cookie\s*=|localStorage\.|sessionStorage\./.test(allHtml), '[assets] no cookie or storage writes in page source');
    for (const asset of ['/assets/css/monocle.css', '/assets/js/main.js', '/assets/js/record.js', '/assets/js/poster.js', '/assets/img/qr-pharmacy.png', '/assets/img/qr-pharmacy.svg', '/assets/img/poster-preview.webp', '/assets/img/poster-preview-hi.webp', '/assets/downloads/awadh-counter-poster-a4.pdf', '/assets/downloads/awadh-counter-poster-a4-hi.pdf', '/.nojekyll']) {
      const res = await fetch(`${BASE}${asset}`);
      check(res.ok, `[asset] ${asset} → ${res.status}`);
    }
    for (const stale of ['/assets/css/base.css', '/assets/js/data.js', '/assets/img/qr-pharmacy-old.png', '/assets/downloads/old-poster.pdf']) {
      const res = await fetch(`${BASE}${stale}`);
      check(res.status === 404, `[asset] deleted ${stale} returns 404`, String(res.status));
    }
  }

  /* ---------------- G. redirect & 404 ---------------- */
  section('G. Root redirect, 404 and no third-party fetches');
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const bucket = { consoleErrors: [], pageErrors: [], failedRequests: [], badResponses: [], thirdParty: [] };
    watch(page, bucket);
    await page.goto(`${BASE}/`, { waitUntil: 'load' });
    await page.waitForURL('**/pharmacy/', { timeout: 10000 });
    await page.waitForTimeout(200);
    check(page.url() === `${BASE}/pharmacy/`, '[redirect] root URL lands on /pharmacy/', page.url());
    check((await page.title()) === STR.en.title.record, '[redirect] landing page title is the English record', await page.title());
    check(bucket.consoleErrors.length === 0 && bucket.pageErrors.length === 0 && bucket.badResponses.length === 0 && bucket.thirdParty.length === 0, '[redirect] no errors/third parties during redirect', JSON.stringify(bucket));

    /* deep links with hashes exist and land on the right section */
    for (const [path, hash] of [['/pharmacy/#licence', 'licence'], ['/pharmacy/#pharmacists', 'pharmacists'], ['/pharmacy/#stock', 'stock'], ['/pharmacy/#price-list', 'price-list'], ['/pharmacy/#poster', 'poster'], ['/pharmacy/#corrections', 'corrections'], ['/hi/pharmacy/#price-list', 'price-list'], ['/order/#dpco-25', 'dpco-25'], ['/order/#format', 'format'], ['/order/#mapping', 'mapping'], ['/hi/order/#summary', 'summary']]) {
      const p = await context.newPage();
      await p.goto(`${BASE}${path}`, { waitUntil: 'load' });
      await p.waitForTimeout(350);
      const target = await p.evaluate((id) => {
        const el = document.getElementById(id);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom, height: r.height };
      }, hash);
      check(Boolean(target) && target.bottom > 0 && target.top < 900, `[deep-link] ${path} scrolls #${hash} into view`, JSON.stringify(target));
      await p.close();
    }

    /* 404 handling on unknown path */
    const p404 = await context.newPage();
    const response = await p404.goto(`${BASE}/no-such-page-xyz/`, { waitUntil: 'load' });
    if (IS_LOCAL) {
      check(response.status() === 404, '[404] local server returns 404 for an unknown path', String(response.status()));
    } else {
      check(response.status() === 404, '[404] production returns 404 for an unknown path', String(response.status()));
    }
    await p404.waitForTimeout(200);
    const notFoundState = await p404.evaluate(() => ({
      title: document.title,
      text: document.body.innerText.replace(/\s+/g, ' ').trim(),
      hasMain: Boolean(document.querySelector('main')),
      styled: getComputedStyle(document.body).backgroundColor,
      h1: document.querySelector('h1')?.textContent.trim() || '',
    }));
    check(notFoundState.h1 === STR.en.notFound.h1, '[404] unknown path serves the custom not-found page', notFoundState.h1);
    check(notFoundState.text.includes(STR.hi.notFound.h1), '[404] custom not-found page includes Hindi message');
    check(notFoundState.styled === 'rgb(253, 252, 243)', '[404] custom not-found page loads the site stylesheet', notFoundState.styled);
    await p404.close();
    await context.close();
  }

  /* ---------------- H. QR / poster PDF / print CSS ---------------- */
  section('H. QR decode, poster PDF, print stylesheets, order PDF');
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1, colorScheme: 'light' });
    const page = await context.newPage();
    for (const [lang, path] of [['en', '/poster/'], ['hi', '/hi/poster/']]) {
      await loadPage(page, `${BASE}${path}`);
      const shot = `${OUT}/poster-page-${lang}.png`;
      await page.locator('#counter-poster').screenshot({ path: shot });
      const decoded = decodeQr([shot]);
      check(decoded.status === 0 && decoded.texts.includes(CANONICAL_RECORD_URL), `[qr] rendered ${lang} poster page decodes to ${CANONICAL_RECORD_URL}`, decoded.texts.join(',') + decoded.stderr);

      await page.emulateMedia({ media: 'print' });
      await page.waitForTimeout(120);
      const printState = await page.evaluate(() => {
        const toolbar = document.querySelector('.poster-toolbar');
        const stage = document.querySelector('.poster-stage');
        const poster = document.querySelector('#counter-poster');
        const r = poster.getBoundingClientRect();
        return {
          toolbar: getComputedStyle(toolbar).display,
          skip: getComputedStyle(document.querySelector('.skip-link')).display,
          stageHeight: stage.style.height,
          transform: getComputedStyle(document.querySelector('#poster-scale')).transform,
          width: r.width,
          height: r.height,
          top: r.top,
          bodyBg: getComputedStyle(document.body).backgroundColor,
        };
      });
      check(printState.toolbar === 'none' && printState.skip === 'none', `[print] ${lang} poster toolbar and skip link hidden in print`, JSON.stringify(printState));
      check(Math.abs(printState.width - 793.7) < 1.5 && Math.abs(printState.height - 1122.5) < 2, `[print] ${lang} poster is one A4 sheet in print`, `${printState.width.toFixed(1)}×${printState.height.toFixed(1)}`);
      check(printState.transform === 'none', `[print] ${lang} screen scaling is removed in print`, printState.transform);
      const pdfPath = `${OUT}/poster-print-${lang}.pdf`;
      await page.pdf({ path: pdfPath, format: 'A4', printBackground: true, preferCSSPageSize: true, margin: { top: '0', right: '0', bottom: '0', left: '0' } });
      const pdf = pythonJson('pdf_info.py', [pdfPath]);
      check(pdf.pages === 1, `[print] ${lang} poster PDF has 1 page`, String(pdf.pages));
      check(Math.abs(pdf.pageInfo[0].width - 595) < 2 && Math.abs(pdf.pageInfo[0].height - 842) < 2, `[print] ${lang} poster PDF page is A4`, JSON.stringify({ w: pdf.pageInfo[0].width, h: pdf.pageInfo[0].height }));
      check(norm(pdf.pageInfo[0].text).includes(norm(STR[lang].poster.demoLine).slice(0, 40)), `[print] ${lang} poster legal line is in the PDF`);
      await page.emulateMedia({ media: 'screen' });
    }
    await context.close();

    /* order print CSS at a mobile viewport (so mobile stacking must not leak) */
    for (const [lang, path] of [['en', '/order/'], ['hi', '/hi/order/']]) {
      const orderContext = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light' });
      const page = await orderContext.newPage();
      await page.goto(`${BASE}${path}`, { waitUntil: 'load' });
      await page.waitForTimeout(250);
      await page.emulateMedia({ media: 'print' });
      await page.waitForTimeout(150);
      const hidden = await page.evaluate(() => {
        const isHidden = (sel) => {
          const el = document.querySelector(sel);
          return !el || getComputedStyle(el).display === 'none';
        };
        const formatTable = document.querySelector('.table--format');
        return {
          chromeHidden: ['.utility', '.masthead', '.mainnav', '.site-footer', '.order-hero', '.toc', '.mapping', '.summary'].every(isHidden),
          printHead: document.querySelector('.print-head') ? getComputedStyle(document.querySelector('.print-head')).display : 'none',
          tableDisplay: formatTable ? getComputedStyle(formatTable).display : 'none',
          trDisplay: formatTable?.querySelector('tr') ? getComputedStyle(formatTable.querySelector('tr')).display : 'none',
          thDisplay: formatTable?.querySelector('th') ? getComputedStyle(formatTable.querySelector('th')).display : 'none',
          thWidths: Array.from(formatTable?.querySelectorAll('th') || []).map((th) => th.getBoundingClientRect().width),
          transcript: document.querySelector('.transcript')?.innerText.replace(/\s+/g, ' ').trim() || '',
          bodyPadding: getComputedStyle(document.body).padding,
        };
      });
      check(hidden.chromeHidden, `[print] ${lang} order hides site chrome, hero, TOC, summary and mapping`, JSON.stringify(hidden).slice(0, 240));
      check(hidden.printHead === 'block', `[print] ${lang} order shows the print header`, hidden.printHead);
      check(hidden.tableDisplay === 'table' && hidden.trDisplay === 'table-row' && hidden.thDisplay === 'table-cell', `[print] ${lang} order format table prints as a real table (mobile stacking does not leak)`, JSON.stringify({ t: hidden.tableDisplay, tr: hidden.trDisplay, th: hidden.thDisplay }));
      check(hidden.thWidths.length === 5 && hidden.thWidths.every((w) => w > 40 && w < 140), `[print] ${lang} order format table keeps five columns`, JSON.stringify(hidden.thWidths));
      const pdfPath = `${OUT}/order-print-${lang}.pdf`;
      await page.pdf({ path: pdfPath, format: 'A4', printBackground: true, preferCSSPageSize: true });
      const pdf = pythonJson('pdf_info.py', [pdfPath]);
      const first = norm(pdf.pageInfo[0].text);
      const allText = norm(pdf.pageInfo.map((p) => p.text).join(' '));
      check(pdf.pages >= 2 && pdf.pages <= 6, `[print] ${lang} order PDF has a sensible page count`, String(pdf.pages));
      check(pdf.pageInfo.every((p) => Math.abs(p.width - 595) < 2 && Math.abs(p.height - 842) < 2), `[print] ${lang} order PDF pages are A4`, JSON.stringify(pdf.pageInfo.map((p) => [p.width, p.height])));
      check(first.includes('ORDER') && first.includes('Paragraph 25 of the Drug Price Control Order (DPCO), 2013 provides that:'), `[print] ${lang} order PDF starts with the order text`, first.slice(0, 160));
      check(allText.includes('Guard file.') && allText.includes('(Dr. Roshan Jacob)'), `[print] ${lang} order PDF is not clipped (signature + copy list present)`);
      check(allText.includes(STR[lang].order.transcriptNote) || first.includes('Office of the Commissioner'), `[print] ${lang} order PDF carries the transcript header`);
      check(!/Back to|LICENCE.*PHARMACISTS.*WEEKLY STOCK|SECTIONS/.test(allText), `[print] ${lang} order PDF has no site navigation text`);
      await orderContext.close();
    }
  }

  /* ---------------- I. production-only HTTP checks ---------------- */
  if (!IS_LOCAL) {
    section('I. Production HTTP checks');
    for (const path of ['/', '/pharmacy/', '/hi/pharmacy/', '/poster/', '/hi/poster/', '/order/', '/hi/order/']) {
      const res = await fetch(`${BASE}${path}`, { redirect: 'follow' });
      check(res.status === 200, `[prod] ${path} → ${res.status}`);
    }
    const missing = await fetch(`${BASE}/definitely-not-a-page-xyz/`);
    check(missing.status === 404, '[prod] unknown path returns 404', String(missing.status));
    const rootRes = await fetch(`${BASE}/`, { redirect: 'manual' });
    check(rootRes.status === 200, '[prod] root is served as a page (meta refresh redirect)', String(rootRes.status));
  }

  /* ---------------- J. artefact verification ---------------- */
  section('J. Prebuilt QR / poster PDF / preview artefacts');
  {
    if (IS_LOCAL) {
      const result = spawnSync('python3', [join(ROOT, 'scripts', 'verify-artifacts.py')], { encoding: 'utf8' });
      const failed = result.status !== 0;
      check(!failed, '[artefacts] verify-artifacts.py reports all checks passing', failed ? result.stdout.split('\n').filter((l) => l.includes('FAIL')).join(' | ') : '');
      if (process.env.QA_VERBOSE) console.log(result.stdout);
    } else {
      /* Production: fetch live QR and PDFs, decode them directly. */
      const qrFile = `${OUT}/prod-qr-pharmacy.png`;
      const qrRes = await fetch(`${BASE}/assets/img/qr-pharmacy.png`);
      check(qrRes.ok, '[prod-qr] live QR PNG returns 200', String(qrRes.status));
      await writeFile(qrFile, Buffer.from(await qrRes.arrayBuffer()));
      const decoded = decodeQr([qrFile]);
      check(decoded.texts.includes(CANONICAL_RECORD_URL), `[prod-qr] live QR PNG decodes to ${CANONICAL_RECORD_URL}`, decoded.texts.join(','));
      for (const [lang, file] of [['en', 'awadh-counter-poster-a4.pdf'], ['hi', 'awadh-counter-poster-a4-hi.pdf']]) {
        const res = await fetch(`${BASE}/assets/downloads/${file}`);
        check(res.ok, `[prod-pdf] ${file} returns 200`, String(res.status));
        const localPdf = `${OUT}/prod-${file}`;
        await writeFile(localPdf, Buffer.from(await res.arrayBuffer()));
        const info = pythonJson('pdf_info.py', [localPdf]);
        check(info.pages === 1 && Math.abs(info.pageInfo[0].width - 595) < 2 && Math.abs(info.pageInfo[0].height - 842) < 2, `[prod-pdf] ${lang} poster PDF is 1 A4 page`, JSON.stringify({ pages: info.pages, w: info.pageInfo[0].width, h: info.pageInfo[0].height }));
        check(norm(info.pageInfo[0].text).includes(norm(STR[lang].poster.demoLine).slice(0, 40)), `[prod-pdf] ${lang} poster PDF carries the legal line`);
      }
      for (const [lang, file] of [['en', 'poster-preview.webp'], ['hi', 'poster-preview-hi.webp']]) {
        const res = await fetch(`${BASE}/assets/img/${file}`);
        check(res.ok, `[prod-preview] ${file} returns 200`, String(res.status));
      }
      const decodePdf = spawnSync('python3', ['-c', `
import io, json, sys, pymupdf, zxingcpp
from PIL import Image
out = {}
for path in sys.argv[1:]:
    doc = pymupdf.open(path)
    pix = doc[0].get_pixmap(matrix=pymupdf.Matrix(150/72, 150/72), alpha=False)
    img = Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB")
    out[path] = [r.text for r in zxingcpp.read_barcodes(img)]
print(json.dumps(out))
`, `${OUT}/prod-awadh-counter-poster-a4.pdf`, `${OUT}/prod-awadh-counter-poster-a4-hi.pdf`], { encoding: 'utf8' });
      if (decodePdf.status === 0) {
        const result = JSON.parse(decodePdf.stdout);
        for (const [pdf, texts] of Object.entries(result)) {
          check(texts.includes(CANONICAL_RECORD_URL), `[prod-pdf-qr] QR in ${pdf.split('/').pop()} decodes to ${CANONICAL_RECORD_URL}`, texts.join(','));
        }
      } else {
        check(false, '[prod-pdf-qr] could not render/decode production PDFs', decodePdf.stderr);
      }
    }
  }
} finally {
  await browser.close();
  if (local) local.server.close();
}

/* ---------------- summary ---------------- */
console.log(`\n${'='.repeat(60)}`);
if (failures.length) {
  console.log(`QA FAILED: ${failures.length} of ${checks} checks failed`);
  const unique = Array.from(new Set(failures));
  for (const failure of unique) console.log(` - ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`QA PASSED: ${checks} checks, 0 failures`);
}
