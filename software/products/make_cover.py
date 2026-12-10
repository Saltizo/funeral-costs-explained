#!/usr/bin/env python3
"""Generate a calm product cover image (PNG) for Gumroad listings.

Usage: python3 software/products/make_cover.py output.png

Design mirrors the site aesthetic (software/site/style.css palette):
warm neutral background, muted green accent, serif title, no morbid
imagery. 1280x768, the size Gumroad recommends for product covers.

No em-dashes or en-dashes anywhere in this file (repo rule).
"""
import sys

from PIL import Image, ImageDraw, ImageFont

W, H = 1280, 768
BG = (250, 249, 247)
FG = (43, 42, 40)
MUTED = (107, 103, 95)
ACCENT = (91, 110, 90)
BORDER = (229, 225, 218)

FONT_DIR = "/usr/share/fonts/gnu-free"
TITLE = FONT_DIR + "/FreeSerifBold.otf"
BODY = FONT_DIR + "/FreeSerif.otf"
ITALIC = FONT_DIR + "/FreeSerifItalic.otf"


def font(path, size):
    return ImageFont.truetype(path, size)


def main(out_path):
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    # top accent rule
    d.rectangle([0, 0, W, 10], fill=ACCENT)

    # small brand line
    brand = font(BODY, 26)
    d.text((96, 96), "FUNERAL COSTS EXPLAINED", font=brand, fill=MUTED)

    # title, wrapped manually to fit
    title_font = font(TITLE, 76)
    lines = ["Funeral", "Pre-Planning", "Checklist"]
    y = 160
    for line in lines:
        d.text((96, y), line, font=title_font, fill=FG)
        y += 92

    # subtitle
    sub_font = ImageFont.truetype(ITALIC, 34)
    d.text((96, y + 18), "The decisions, the costs, and the paperwork,",
           font=sub_font, fill=MUTED)
    d.text((96, y + 62), "in the order that works.", font=sub_font,
           fill=MUTED)

    # checklist motif: three outlined boxes with muted rules, right side
    box_x = W - 260
    box_y = 210
    for i in range(3):
        top = box_y + i * 96
        d.rectangle([box_x, top, box_x + 44, top + 44],
                    outline=ACCENT, width=4)
        d.rectangle([box_x + 68, top + 18, box_x + 210, top + 22],
                    fill=BORDER)

    # footer note
    foot = font(BODY, 24)
    d.text((96, H - 96), "Printable worksheet with checkboxes",
           font=foot, fill=MUTED)

    # bottom border rule
    d.rectangle([0, H - 10, W, H], fill=ACCENT)

    img.save(out_path)
    print("wrote %s (%dx%d)" % (out_path, W, H))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1
         else "products/001-preplanning-checklist/cover.png")
