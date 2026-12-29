#!/usr/bin/env python3
"""Build the standalone, self-contained index.html.

Source files stay readable and separate:
  src/index.template.html  +  css/style.css  +  js/*.js  +  assets/*

The build inlines the stylesheet, self-hosted fonts, JavaScript (including
Three.js and the original PDF documents) and image assets into a single
index.html. That file works when uploaded alone, opened from a USB stick,
or previewed without its sibling folders.
"""

from __future__ import annotations

import base64
import json
import mimetypes
import re
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parent.parent
TEMPLATE = ROOT / "src" / "index.template.html"
OUTPUT = ROOT / "index.html"

CSS_FILE = ROOT / "css" / "style.css"
JS_FILES = [
    ROOT / "assets" / "vendor" / "three.min.js",
    ROOT / "js" / "sculpture.js",
    ROOT / "js" / "script.js",
]

DOCS = {
    "cv": "assets/Brightness-Masilela-CV.pdf",
    "ibm": "assets/certificates/IBM Z Datathon 2025 Participation Certificate_Mapule Brightness Masilela.pdf",
    "ds101": "assets/certificates/data science 101 certificate (1).pdf",
    "dstools": "assets/certificates/data science tools certificate (1).pdf",
    "topsenior": "assets/certificates/top senior.pdf",
    "maish": "assets/certificates/maish2023.pdf",
}

MIME = {
    ".woff2": "font/woff2",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
}


def data_uri(path: Path) -> str:
    mime = MIME.get(path.suffix.lower()) or mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    encoded = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{mime};base64,{encoded}"


def safe_inline_js(source: str) -> str:
    # Prevent an accidental early </script> inside inline JavaScript.
    return re.sub(r"</script", r"<\\/script", source, flags=re.IGNORECASE)


def main() -> None:
    html = TEMPLATE.read_text(encoding="utf-8")

    # 1. Inline the stylesheet and self-hosted fonts.
    css = CSS_FILE.read_text(encoding="utf-8")

    def replace_css_url(match: re.Match[str]) -> str:
        raw = match.group(1).strip().strip("'\"")
        if raw.startswith(("data:", "http:", "https:", "//", "#")):
            return match.group(0)
        target = (CSS_FILE.parent / raw).resolve()
        if not target.is_file():
            raise FileNotFoundError(f"CSS asset not found: {raw}")
        return f"url('{data_uri(target)}')"

    css = re.sub(r"url\(([^)]+)\)", replace_css_url, css)
    html = html.replace(
        '<link rel="stylesheet" href="css/style.css">',
        "<style>\n" + css + "\n  </style>",
    )

    # 2. Remove font preload hints (fonts are now embedded in the CSS).
    html = re.sub(r'\s*<link rel="preload" href="assets/fonts/[^"]+"[^>]*>', "", html)

    # 3. Inline every <img src="assets/..."> as a data URI.
    def replace_img(match: re.Match[str]) -> str:
        raw = match.group(2)
        target = (ROOT / raw).resolve()
        if not target.is_file():
            raise FileNotFoundError(f"Image not found: {raw}")
        return match.group(1) + data_uri(target) + match.group(3)

    html = re.sub(r'(<img\b[^>]*?\bsrc=")(assets/[^"]+)(")', replace_img, html)

    # 4. Inline the favicon.
    favicon = ROOT / "assets" / "favicon.svg"
    html = html.replace(
        '<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">',
        f'<link rel="icon" href="{data_uri(favicon)}" type="image/svg+xml">',
    )

    # 5. Tag every PDF link with its document key and embed the documents.
    href_to_key: dict[str, str] = {}
    embedded: dict[str, str] = {}
    for key, rel in DOCS.items():
        path = ROOT / rel
        if not path.is_file():
            raise FileNotFoundError(f"Document not found: {rel}")
        embedded[key] = base64.b64encode(path.read_bytes()).decode("ascii")
        href_to_key[rel] = key
        href_to_key[rel.replace(" ", "%20")] = key

    def tag_pdf_link(match: re.Match[str]) -> str:
        tag = match.group(0)
        if "data-doc=" in tag:
            return tag
        href_match = re.search(r'href="([^"]+\.pdf)"', tag, flags=re.IGNORECASE)
        if not href_match:
            return tag
        key = href_to_key.get(href_match.group(1)) or href_to_key.get(unquote(href_match.group(1)))
        if not key:
            return tag
        return tag[:3] + f' data-doc="{key}"' + tag[2:]

    html = re.sub(r"<a\b[^>]*>", tag_pdf_link, html, flags=re.IGNORECASE)

    docs_json = json.dumps(embedded, separators=(",", ":"))
    docs_script = f'<script type="application/json" id="embedded-docs">{docs_json}</script>'

    # 6. Inline all JavaScript, replacing the three external script tags.
    inline_js = "\n;\n".join(safe_inline_js(path.read_text(encoding="utf-8")) for path in JS_FILES)
    scripts_block = (
        docs_script
        + "\n  <script>\n"
        + inline_js
        + "\n  </script>"
    )
    old_scripts = re.search(
        r'\s*<script src="assets/vendor/three\.min\.js" defer></script>\s*'
        r'<script src="js/sculpture\.js" defer></script>\s*'
        r'<script src="js/script\.js" defer></script>',
        html,
    )
    if not old_scripts:
        raise RuntimeError("Could not find the external script block in the template.")
    html = html[: old_scripts.start()] + "\n  " + scripts_block + html[old_scripts.end() :]

    # 7. Add a helpful header comment for anyone who opens the generated file.
    banner = (
        "<!--\n"
        "  Brightness Mapule Masilela — Portfolio (standalone build)\n"
        "  This file is self-contained: styles, fonts, scripts, images and PDFs are embedded.\n"
        "  Readable source lives in src/index.template.html, css/, js/ and assets/.\n"
        "  Rebuild after editing with:  python tools/build.py\n"
        "-->\n"
    )
    html = html.replace("<!DOCTYPE html>\n", "<!DOCTYPE html>\n" + banner, 1)

    OUTPUT.write_text(html, encoding="utf-8")
    print(f"Built {OUTPUT.name}: {OUTPUT.stat().st_size:,} bytes")
    print(f"Embedded documents: {', '.join(DOCS)}")


if __name__ == "__main__":
    main()
