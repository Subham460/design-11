#!/usr/bin/env node
/**
 * Render the English and Hindi A4 counter posters to one-page PDFs and preview images.
 * Run `npm run build` (and `npm run qr` if the record URL changed) first.
 */
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DOWNLOADS = join(ROOT, 'assets', 'downloads');
const IMG = join(ROOT, 'assets', 'img');
await mkdir(DOWNLOADS, { recursive: true });
await mkdir(IMG, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    const file = normalize(join(ROOT, rel));
    if (!file.startsWith(ROOT) || !existsSync(file)) {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('Not found');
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
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;

const browser = await chromium.launch();
const jobs = [
  {
    url: `${base}/poster/`,
    pdf: join(DOWNLOADS, 'awadh-counter-poster-a4.pdf'),
    preview: join(IMG, 'poster-preview.webp'),
  },
  {
    url: `${base}/hi/poster/`,
    pdf: join(DOWNLOADS, 'awadh-counter-poster-a4-hi.pdf'),
    preview: join(IMG, 'poster-preview-hi.webp'),
  },
];

try {
  for (const job of jobs) {
    const context = await browser.newContext({
      viewport: { width: 1200, height: 1600 },
      deviceScaleFactor: 1,
      colorScheme: 'light',
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    await page.goto(job.url, { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.images).map((img) => (img.complete ? null : new Promise((ok) => { img.onload = img.onerror = ok; }))));
    });
    /* Make sure no print transforms or screen-only offsets sneak into the PDF. */
    await page.emulateMedia({ media: 'print' });
    await page.pdf({
      path: job.pdf,
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: '0', right: '0', bottom: '0', left: '0' },
    });
    await context.close();
    console.log(`rendered ${job.url.replace(base, '')} → ${job.pdf.replace(ROOT + '/', '')} (${(await readFile(job.pdf)).length} bytes)`);
  }
} finally {
  await browser.close();
  server.close();
}

/* Preview images are rasterised from the actual PDFs so they match print exactly. */
const preview = spawnSync('python3', [join(ROOT, 'scripts', 'poster_preview.py')], { stdio: 'inherit' });
if (preview.status !== 0) {
  console.error('Poster preview rendering failed.');
  process.exit(preview.status || 1);
}
