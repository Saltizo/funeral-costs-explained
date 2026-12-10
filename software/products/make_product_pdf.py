#!/usr/bin/env python3
"""Convert a product worksheet (markdown subset) to a printable PDF.

Usage: python3 software/products/make_product_pdf.py input.md output.pdf

Supported markdown subset (what products/ worksheets use):
  front-matter (skipped), # / ## headings, --- rules, paragraphs with
  **bold** / *italic* inline, "- [ ]" checkbox items, "- " bullets,
  "1." numbered items, "> " blockquotes (rendered as a soft box),
  wrapped continuation lines, inline "[ ]" checkboxes.

Design matches the site aesthetic: warm neutral background, muted green
accent, serif body (DejaVuSerif), no morbid imagery. Flat printable
version; true AcroForm fillable fields are a possible later upgrade.

No em-dashes or en-dashes anywhere in this file (repo rule).
"""
import re
import sys

from reportlab.lib.pagesizes import letter
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (BaseDocTemplate, PageTemplate, Frame,
                                Paragraph, Spacer, HRFlowable, KeepTogether)

# --- palette (mirrors software/site/style.css :root) ---
BG = HexColor('#faf9f7')
FG = HexColor('#2b2a28')
MUTED = HexColor('#6b675f')
ACCENT = HexColor('#5b6e5a')
ACCENT_SOFT = HexColor('#eef1ec')
BORDER = HexColor('#e5e1da')

BOX = '\u25a1'  # white square glyph, used for checkboxes

FONT_DIR = '/home/gank/.local/lib/python3.14/site-packages/matplotlib/mpl-data/fonts/ttf'


def register_fonts():
    pdfmetrics.registerFont(TTFont('Serif', FONT_DIR + '/DejaVuSerif.ttf'))
    pdfmetrics.registerFont(TTFont('Serif-Bold', FONT_DIR + '/DejaVuSerif-Bold.ttf'))
    pdfmetrics.registerFont(TTFont('Serif-Italic', FONT_DIR + '/DejaVuSerif-Italic.ttf'))
    pdfmetrics.registerFont(TTFont('Serif-BoldItalic', FONT_DIR + '/DejaVuSerif-BoldItalic.ttf'))
    from reportlab.pdfbase.pdfmetrics import registerFontFamily
    registerFontFamily('Serif', normal='Serif', bold='Serif-Bold',
                       italic='Serif-Italic', boldItalic='Serif-BoldItalic')


def styles():
    s = {}
    s['title'] = ParagraphStyle('Title', fontName='Serif-Bold', fontSize=21,
                                leading=26, textColor=FG, spaceAfter=6,
                                alignment=TA_LEFT)
    s['subtitle'] = ParagraphStyle('Subtitle', fontName='Serif-Italic',
                                   fontSize=11.5, leading=16, textColor=MUTED,
                                   spaceAfter=14, alignment=TA_LEFT)
    s['h2'] = ParagraphStyle('H2', fontName='Serif-Bold', fontSize=13.5,
                             leading=17, textColor=ACCENT, spaceBefore=16,
                             spaceAfter=7, alignment=TA_LEFT,
                             keepWithNext=1)
    s['body'] = ParagraphStyle('Body', fontName='Serif', fontSize=10.5,
                               leading=15.5, textColor=FG, spaceAfter=7,
                               alignment=TA_LEFT)
    s['checkbox'] = ParagraphStyle('CheckBox', parent=s['body'],
                                   leftIndent=18, firstLineIndent=-18,
                                   spaceAfter=5)
    s['bullet'] = ParagraphStyle('Bullet', parent=s['body'],
                                 leftIndent=18, firstLineIndent=-18,
                                 spaceAfter=5)
    s['numbered'] = ParagraphStyle('Numbered', parent=s['body'],
                                   leftIndent=20, firstLineIndent=-20,
                                   spaceAfter=5)
    s['quote'] = ParagraphStyle('Quote', parent=s['body'],
                                fontName='Serif-Italic', fontSize=10.5,
                                leading=17, backColor=ACCENT_SOFT,
                                borderColor=ACCENT, borderWidth=0.75,
                                borderPadding=9, leftIndent=10,
                                rightIndent=10, spaceBefore=8,
                                spaceAfter=10)
    return s


def escape(text):
    return text.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def inline(text):
    """Markdown inline markup to reportlab Paragraph markup."""
    t = escape(text)
    t = t.replace('[ ]', BOX)
    t = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t)
    t = re.sub(r'\*(.+?)\*', r'<i>\1</i>', t)
    return t


def read_blocks(path):
    """Parse the markdown subset into a list of (kind, payload) blocks."""
    with open(path, encoding='utf-8') as f:
        raw = f.read()
    lines = raw.split('\n')

    # strip front-matter
    if lines and lines[0].strip() == '---':
        for i in range(1, len(lines)):
            if lines[i].strip() == '---':
                lines = lines[i + 1:]
                break

    blocks = []
    i = 0
    n = len(lines)
    while i < n:
        line = lines[i]
        stripped = line.strip()

        if not stripped:
            i += 1
            continue

        if stripped == '---':
            blocks.append(('hr', None))
            i += 1
            continue

        if stripped.startswith('## '):
            blocks.append(('h2', stripped[3:].strip()))
            i += 1
            continue

        if stripped.startswith('# '):
            blocks.append(('h1', stripped[2:].strip()))
            i += 1
            continue

        if stripped.startswith('>'):
            quote = []
            while i < n and lines[i].strip().startswith('>'):
                content = lines[i].strip()
                content = content[1:]
                if content.startswith(' '):
                    content = content[1:]
                quote.append(content)
                i += 1
            blocks.append(('quote', '<br/>'.join(inline(q) for q in quote)))
            continue

        m = re.match(r'^(\d+)\.\s+(.*)$', stripped)
        if m and not line.startswith(' '):
            item = m.group(2)
            i += 1
            item, i = consume_continuation(lines, i, item)
            blocks.append(('numbered', (m.group(1), item)))
            continue

        if stripped.startswith('- [ ] '):
            item = stripped[6:]
            i += 1
            item, i = consume_continuation(lines, i, item)
            blocks.append(('checkbox', item))
            continue

        if stripped.startswith('- '):
            item = stripped[2:]
            i += 1
            item, i = consume_continuation(lines, i, item)
            blocks.append(('bullet', item))
            continue

        # plain paragraph: merge wrapped lines until blank or new block
        para = [stripped]
        i += 1
        while i < n:
            nxt = lines[i]
            ns = nxt.strip()
            if (not ns or ns == '---' or ns.startswith(('# ', '## ', '> ', '- '))
                    or re.match(r'^\d+\.\s', ns)):
                break
            para.append(ns)
            i += 1
        blocks.append(('para', ' '.join(para)))

    return blocks


def consume_continuation(lines, i, text):
    """Merge indented wrapped lines of a list item into `text`.

    Returns (merged_text, next_index) so the caller can resume parsing
    after the merged lines instead of re-reading them.
    """
    while i < len(lines):
        nxt = lines[i]
        if not nxt.strip():
            break
        if nxt.startswith(('  ', '\t')) and not nxt.strip().startswith(('- ', '#', '>')):
            text += ' ' + nxt.strip()
            i += 1
        else:
            break
    return text, i


def build(md_path, pdf_path):
    register_fonts()
    st = styles()
    blocks = read_blocks(md_path)

    doc = BaseDocTemplate(pdf_path, pagesize=letter,
                          leftMargin=65, rightMargin=65,
                          topMargin=58, bottomMargin=62,
                          title='Funeral Pre-Planning Checklist',
                          author='Funeral Costs Explained',
                          subject='A fillable worksheet for funeral decisions')
    frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height,
                  id='main')

    def on_page(canvas, _doc):
        canvas.saveState()
        canvas.setFillColor(BG)
        canvas.rect(0, 0, letter[0], letter[1], stroke=0, fill=1)
        canvas.setFont('Serif', 8)
        canvas.setFillColor(MUTED)
        canvas.drawString(65, 34, 'Funeral Costs Explained')
        canvas.drawRightString(letter[0] - 65, 34,
                               'page %d' % canvas.getPageNumber())
        canvas.restoreState()

    doc.addPageTemplates([PageTemplate(id='page', frames=[frame],
                                       onPage=on_page)])

    story = []
    seen_h1 = False
    first_hr_done = False
    first_para_done = False
    for kind, payload in blocks:
        if kind == 'h1' and not seen_h1:
            story.append(Paragraph(escape(payload), st['title']))
            story.append(HRFlowable(width='100%', thickness=1.4,
                                    color=ACCENT, spaceBefore=2,
                                    spaceAfter=10))
            seen_h1 = True
        elif kind == 'h1':
            story.append(Paragraph(escape(payload), st['title']))
        elif kind == 'h2':
            story.append(Paragraph(escape(payload), st['h2']))
        elif kind == 'hr':
            if not first_hr_done:
                story.append(HRFlowable(width='100%', thickness=0.75,
                                        color=BORDER, spaceBefore=2,
                                        spaceAfter=12))
                first_hr_done = True
            else:
                story.append(HRFlowable(width='100%', thickness=0.5,
                                        color=BORDER, spaceBefore=6,
                                        spaceAfter=8))
        elif kind == 'quote':
            story.append(Paragraph(payload, st['quote']))
        elif kind == 'checkbox':
            story.append(Paragraph(BOX + '&nbsp;&nbsp;' + inline(payload),
                                   st['checkbox']))
        elif kind == 'bullet':
            story.append(Paragraph('\u2022&nbsp;&nbsp;' + inline(payload),
                                   st['bullet']))
        elif kind == 'numbered':
            num, item = payload
            story.append(Paragraph(num + '.&nbsp;&nbsp;' + inline(item),
                                   st['numbered']))
        elif kind == 'para':
            style = st['body']
            if not first_para_done and payload.startswith('*') and payload.endswith('*'):
                style = st['subtitle']
            first_para_done = True
            story.append(Paragraph(inline(payload), style))
        story.append(Spacer(1, 0))

    doc.build(story)
    print('wrote %s' % pdf_path)


if __name__ == '__main__':
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(1)
    build(sys.argv[1], sys.argv[2])
