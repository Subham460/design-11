#!/usr/bin/env python3
"""Print a JSON summary of a PDF file: page count, page boxes and extracted text.

Usage: python3 scripts/pdf_info.py FILE.pdf
"""
import json
import sys

import pymupdf


def main() -> int:
    if len(sys.argv) != 2:
        print("usage: pdf_info.py FILE.pdf", file=sys.stderr)
        return 2
    doc = pymupdf.open(sys.argv[1])
    pages = []
    for page in doc:
        pages.append(
            {
                "width": round(page.rect.width, 2),
                "height": round(page.rect.height, 2),
                "text": page.get_text(),
            }
        )
    print(json.dumps({"pages": doc.page_count, "pageInfo": pages}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
