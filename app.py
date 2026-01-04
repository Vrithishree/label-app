from flask import Flask, request, send_file, render_template
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm, cm
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from collections import defaultdict
import io

app = Flask(__name__)

# =====================================================
# PAGE & LABEL CONFIGURATION
# =====================================================

PAGE_WIDTH, PAGE_HEIGHT = A4

COLS = 2
ROWS = 6
LABELS_PER_PAGE = 12

MARGIN_X = 10 * mm
MARGIN_Y = 10 * mm
GAP_X = 5 * mm
GAP_Y = 5 * mm

LABEL_WIDTH = (PAGE_WIDTH - 2 * MARGIN_X - GAP_X) / COLS
LABEL_HEIGHT = (PAGE_HEIGHT - 2 * MARGIN_Y - (ROWS - 1) * GAP_Y) / ROWS


# =====================================================
# LABEL POSITION CALCULATION
# =====================================================

def get_label_position(position):
    col = (position - 1) % COLS
    row = (position - 1) // COLS

    x = MARGIN_X + col * (LABEL_WIDTH + GAP_X)
    y = PAGE_HEIGHT - (MARGIN_Y + (row + 1) * LABEL_HEIGHT + row * GAP_Y)

    return x, y


# =====================================================
# ROUTES
# =====================================================

@app.route("/")
def home():
    return render_template("index.html")


@app.route("/generate", methods=["POST"])
def generate_pdf():
    """
    Expected JSON:
    {
      "labels": [
        {
          "page": 1,
          "position": 1,
          "srNo": 1001,
          "item": "...",
          "description": "...",
          "size": "...",
          "packQty": "..."
        }
      ]
    }
    """

    payload = request.json.get("labels", [])
    if not payload:
        return "No label data provided", 400

    # Group labels by page
    pages = defaultdict(list)
    for label in payload:
        pages[label.get("page", 1)].append(label)

    buffer = io.BytesIO()
    c = canvas.Canvas(buffer, pagesize=A4)

    # Base font
    c.setFont("Helvetica", 9)

    # Paragraph style for wrapped description
    desc_style = ParagraphStyle(
        name="DescStyle",
        fontName="Helvetica",
        fontSize=9,
        leading=11,
        alignment=TA_LEFT
    )

    # =====================================================
    # PDF GENERATION
    # =====================================================

    for page_num in sorted(pages.keys()):
        for label in pages[page_num]:
            pos = label.get("position")
            if not pos or not (1 <= pos <= 12):
                continue

            x, y = get_label_position(pos)

            # Text start position (1 cm below label top)
            text_x = x + 5
            text_y = y + LABEL_HEIGHT - (1 * cm)

            # Fixed fields
            c.drawString(text_x, text_y,        f"SR NO: {label.get('srNo', '')}")
            c.drawString(text_x, text_y - 12,   f"ITEM: {label.get('item', '')}")

            # =================================================
            # DESCRIPTION (SAME LINE AS 'DESC:')
            # =================================================

            desc_text = label.get("description", "")

            desc_para = Paragraph(
                f"DESC:&nbsp;{desc_text}",
                desc_style
            )

            available_width = LABEL_WIDTH - 10
            max_desc_height = 40  # prevents overflow

            w, h = desc_para.wrap(available_width, max_desc_height)
            desc_para.drawOn(c, text_x, text_y - 24 - h)

            # Remaining fields
            c.drawString(
                text_x,
                text_y - 24 - h - 12,
                f"SIZE: {label.get('size', '')}"
            )
            c.drawString(
                text_x,
                text_y - 24 - h - 24,
                f"PACK QTY: {label.get('packQty', '')}"
            )

        c.showPage()
        c.setFont("Helvetica", 9)

    c.save()
    buffer.seek(0)

    return send_file(
        buffer,
        as_attachment=True,
        download_name="labels.pdf",
        mimetype="application/pdf"
    )


# =====================================================
# LOCAL RUN
# =====================================================

if __name__ == "__main__":
    app.run(debug=True)
