#!/usr/bin/env python3
"""Rasterise the rendered A4 poster PDFs to preview WebP images.

Requires: pymupdf, Pillow  (pip install pymupdf pillow)
"""
from pathlib import Path

import pymupdf
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
JOBS = [
    ("awadh-counter-poster-a4.pdf", "poster-preview.webp"),
    ("awadh-counter-poster-a4-hi.pdf", "poster-preview-hi.webp"),
]
TARGET_W, TARGET_H = 840, 1188

for pdf_name, webp_name in JOBS:
    pdf_path = ROOT / "assets" / "downloads" / pdf_name
    out_path = ROOT / "assets" / "img" / webp_name
    doc = pymupdf.open(pdf_path)
    assert doc.page_count == 1, f"{pdf_name}: expected 1 page, got {doc.page_count}"
    page = doc[0]
    zoom = (TARGET_W * 1.5) / page.rect.width
    pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False)
    img = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
    img = img.resize((TARGET_W, TARGET_H), Image.LANCZOS)
    img.save(out_path, "WEBP", quality=88, method=6)
    doc.close()
    print(f"preview {webp_name}: {img.size[0]}x{img.size[1]} ({out_path.stat().st_size / 1024:.1f} kB)")
