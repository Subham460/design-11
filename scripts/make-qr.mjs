#!/usr/bin/env node
/**
 * Generate the counter-poster QR code for the public record URL.
 * The encoded string is always CANONICAL_RECORD_URL from src/data.mjs.
 * Re-run after any change to SITE_BASE / RECORD_PATH, then rebuild the poster PDFs.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import { CANONICAL_RECORD_URL } from '../src/data.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'assets', 'img');
await mkdir(OUT, { recursive: true });

const options = {
  errorCorrectionLevel: 'H',
  margin: 4,
  color: { dark: '#000000', light: '#ffffff' },
};

const svg = await QRCode.toString(CANONICAL_RECORD_URL, { ...options, type: 'svg', width: 1024 });
await writeFile(join(OUT, 'qr-pharmacy.svg'), svg, 'utf8');

const png = await QRCode.toBuffer(CANONICAL_RECORD_URL, { ...options, type: 'png', width: 1024 });
await writeFile(join(OUT, 'qr-pharmacy.png'), png);

console.log(`QR generated for ${CANONICAL_RECORD_URL}`);
console.log(`  assets/img/qr-pharmacy.svg  ${(Buffer.byteLength(svg) / 1024).toFixed(1)} kB`);
console.log(`  assets/img/qr-pharmacy.png  ${(png.length / 1024).toFixed(1)} kB`);
