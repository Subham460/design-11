#!/usr/bin/env python3
"""Verify QR, poster previews and the prebuilt A4 poster PDFs.

Checks, for both English and Hindi posters:
  * the QR PNG and SVG decode to the canonical record URL;
  * each PDF is one A4 page (~595 x 842 pt);
  * the QR in the PDF, rendered at 150 dpi, decodes to the same URL;
  * the printed legal line is present in the PDF text;
  * the WebP preview is 840x1188 and visually matches the PDF render.

Run:  python3 scripts/verify-artifacts.py
"""
from __future__ import annotations

import io
import sys
from pathlib import Path

import pymupdf
import zxingcpp
from PIL import Image, ImageChops, ImageStat

ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / "assets" / "img"
DOWNLOADS = ROOT / "assets" / "downloads"

EXPECTED_URL = "https://subham460.github.io/design-11/pharmacy/"
A4_PT = (595.0, 842.0)
PREVIEW_SIZE = (840, 1188)

VARIANTS = [
    {
        "name": "English",
        "pdf": "awadh-counter-poster-a4.pdf",
        "preview": "poster-preview.webp",
        "legal": "Demonstration record: Awadh Hospital Pharmacy is a fictional pharmacy",
    },
    {
        "name": "Hindi",
        "pdf": "awadh-counter-poster-a4-hi.pdf",
        "preview": "poster-preview-hi.webp",
        "legal": "Awadh Hospital Pharmacy एक काल्पनिक फार्मेसी है",
    },
]

failures: list[str] = []


def check(condition: bool, message: str) -> None:
    status = "PASS" if condition else "FAIL"
    print(f"  [{status}] {message}")
    if not condition:
        failures.append(message)


def decode_qr(image: Image.Image) -> str:
    results = zxingcpp.read_barcodes(image)
    for result in results:
        if "QR" in str(result.format):
            return result.text
    return ""


def main() -> int:
    print("1. QR source files")
    png = Image.open(IMG / "qr-pharmacy.png").convert("RGB")
    check(decode_qr(png) == EXPECTED_URL, f"qr-pharmacy.png decodes to {EXPECTED_URL}")
    svg_doc = pymupdf.open(IMG / "qr-pharmacy.svg")
    svg_pix = svg_doc[0].get_pixmap(matrix=pymupdf.Matrix(2, 2), alpha=False)
    svg_img = Image.open(io.BytesIO(svg_pix.tobytes("png"))).convert("RGB")
    check(decode_qr(svg_img) == EXPECTED_URL, f"qr-pharmacy.svg decodes to {EXPECTED_URL}")

    for variant in VARIANTS:
        print(f"\n2. {variant['name']} poster")
        pdf_path = DOWNLOADS / variant["pdf"]
        preview_path = IMG / variant["preview"]
        check(pdf_path.exists(), f"{variant['pdf']} exists")
        doc = pymupdf.open(pdf_path)
        check(doc.page_count == 1, f"{variant['pdf']} has exactly 1 page (found {doc.page_count})")
        page = doc[0]
        w, h = page.rect.width, page.rect.height
        check(abs(w - A4_PT[0]) <= 2 and abs(h - A4_PT[1]) <= 2, f"page box is A4 portrait ({w:.1f} x {h:.1f} pt)")

        zoom = 150 / 72
        pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False)
        render = Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB")
        decoded = decode_qr(render)
        check(decoded == EXPECTED_URL, f"QR in PDF at 150 dpi decodes to {EXPECTED_URL} (got {decoded!r})")

        text = page.get_text()
        flat = " ".join(text.split())
        check(variant["legal"] in flat, "legal/demo line is embedded in the PDF text")

        check(preview_path.exists(), f"{variant['preview']} exists")
        preview = Image.open(preview_path).convert("RGB")
        check(preview.size == PREVIEW_SIZE, f"{variant['preview']} is {PREVIEW_SIZE[0]}x{PREVIEW_SIZE[1]} (found {preview.size[0]}x{preview.size[1]})")
        check(decode_qr(preview) == EXPECTED_URL, f"QR in {variant['preview']} decodes to {EXPECTED_URL}")

        # Compare the preview with the PDF render (tolerant of WebP compression).
        pdf_small = render.resize(PREVIEW_SIZE, Image.LANCZOS)
        diff = ImageChops.difference(pdf_small, preview)
        mean = sum(ImageStat.Stat(diff).mean) / 3
        check(mean < 6.0, f"preview matches the PDF render (mean channel difference {mean:.2f})")
        doc.close()

    print()
    if failures:
        print(f"{len(failures)} check(s) FAILED")
        return 1
    print("All artefact checks passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
