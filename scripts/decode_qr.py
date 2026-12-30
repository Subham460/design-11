#!/usr/bin/env python3
"""Decode QR codes from one or more image files (PNG, WebP, rendered PDF pages).

Usage: python3 scripts/decode_qr.py IMAGE [IMAGE ...]
Prints one decoded string per line; exits non-zero if any image has no QR code.
"""
import sys
from pathlib import Path

from PIL import Image
import zxingcpp


def main(argv: list[str]) -> int:
    if len(argv) < 2:
        print(__doc__)
        return 2
    failed = False
    for arg in argv[1:]:
        path = Path(arg)
        try:
            image = Image.open(path).convert("RGB")
        except Exception as exc:  # pragma: no cover - defensive
            print(f"ERROR {arg}: {exc}", file=sys.stderr)
            failed = True
            continue
        results = zxingcpp.read_barcodes(image)
        texts = [r.text for r in results if "QR" in str(r.format)]
        if not texts:
            print(f"ERROR {arg}: no QR code found", file=sys.stderr)
            failed = True
            continue
        for text in texts:
            print(text)
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
