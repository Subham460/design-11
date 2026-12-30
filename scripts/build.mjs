#!/usr/bin/env node
/**
 * Build the static site from src/data.mjs, src/i18n.mjs and src/templates.mjs.
 * Output is plain HTML at the repository root — no runtime, no framework.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  renderRecord,
  renderOrder,
  renderPoster,
  renderRootRedirect,
  render404,
  renderSitemap,
} from '../src/templates.mjs';
import { SITE_BASE, STOCK_COUNTS, PRICES } from '../src/data.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const files = [
  ['index.html', renderRootRedirect()],
  ['404.html', render404()],
  ['pharmacy/index.html', renderRecord('en')],
  ['hi/pharmacy/index.html', renderRecord('hi')],
  ['order/index.html', renderOrder('en')],
  ['hi/order/index.html', renderOrder('hi')],
  ['poster/index.html', renderPoster('en')],
  ['hi/poster/index.html', renderPoster('hi')],
  ['sitemap.xml', renderSitemap()],
  [
    'robots.txt',
    `User-agent: *\nAllow: /\nSitemap: ${SITE_BASE}/sitemap.xml\n`,
  ],
];

for (const [rel, content] of files) {
  const target = join(ROOT, rel);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, content, 'utf8');
  console.log(`built ${rel.padEnd(28)} ${(Buffer.byteLength(content) / 1024).toFixed(1)} kB`);
}

console.log(
  `\nData check: ${STOCK_COUNTS.all} stock items — ${STOCK_COUNTS.in} in, ${STOCK_COUNTS.low} low, ${STOCK_COUNTS.out} out; ${PRICES.length} price rows.`,
);
