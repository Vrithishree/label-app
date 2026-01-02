from flask import Flask, request, send_file, render_template
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm
import io

app = Flask(__name__)

# -------------------------
# PAGE & LABEL CONFIG
# -------------------------
PAGE_WIDTH, PAGE_HEIGHT = A4

COLS = 2
ROWS = 6
LABELS_PER_PAGE = 12

MARGIN = 10 * mm
GAP = 5 * mm

LABEL_WIDTH = (PAGE_WIDTH - 2 * MARGIN - GAP) / COLS
LABEL_HEIGHT = (PAGE_HEIGHT - 2 * MARGIN - (ROWS - 1) * GAP) / ROWS


# -------------------------
# HELPERS
# -------------------------
def get_label_position(position):
    """
    Maps label number (1–12) to x, y coordinates
    Layout:
    1   2
    3   4
    ...
    11  12
    """
    col = (position - 1) % COLS
    row = (position - 1) // COLS

    x = MARGIN + col * (LABEL_WIDTH + GAP)
    y = PAGE_HEIGHT - (MARGIN + (row + 1) * LABEL_HEIGHT + row * GAP)

    return x, y


def chunk_list(data, size):
    """Split list into chunks of given size"""
    for i in range(0, len(data), size):
        yield data[i:i + size]


# -------------------------
# ROUTES
# -------------------------
@app.route('/')
def home():
    return render_template('index.html')


@app.route('/generate', methods=['POST'])
def generate_pdf():
    data = request.json

    sr_no = data.get('srNo', '')
    item = data.get('item', '')
    description = data.get('description', '')
    size = data.get('size', '')
    pack_qty = data.get('packQty', '')
    labels = data.get('labels', [])

    buffer = io.BytesIO()
    c = canvas.Canvas(buffer, pagesize=A4)

    pages = list(chunk_list(labels, LABELS_PER_PAGE))

    for page_index, page_labels in enumerate(pages):
        for pos in page_labels:
            if pos < 1 or pos > 12:
                continue

            x, y = get_label_position(pos)

            # Draw label border
            c.rect(x, y, LABEL_WIDTH, LABEL_HEIGHT)

            # Text positioning
            text_x = x + 5
            text_y = y + LABEL_HEIGHT - 12

            c.setFont("Helvetica", 9)
            c.drawString(text_x, text_y, f"SR NO: {sr_no}")
            c.drawString(text_x, text_y - 12, f"ITEM: {item}")
            c.drawString(text_x, text_y - 24, f"DESC: {description}")
            c.drawString(text_x, text_y - 36, f"SIZE: {size}")
            c.drawString(text_x, text_y - 48, f"PACK QTY: {pack_qty}")

        # Add new page if not last
        if page_index < len(pages) - 1:
            c.showPage()

    c.save()
    buffer.seek(0)

    return send_file(
        buffer,
        as_attachment=True,
        download_name="labels.pdf",
        mimetype="application/pdf"
    )


# -------------------------
# RUN LOCALLY
# -------------------------
if __name__ == "__main__":
    app.run(debug=True)
