from flask import Flask, request, send_file, render_template
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm
import io
from collections import defaultdict

app = Flask(__name__)

# -------------------------------------------------
# PAGE & LABEL CONFIGURATION
# -------------------------------------------------
PAGE_WIDTH, PAGE_HEIGHT = A4

COLS = 2
ROWS = 6
LABELS_PER_PAGE = 12

MARGIN = 10 * mm
GAP = 5 * mm

LABEL_WIDTH = (PAGE_WIDTH - 2 * MARGIN - GAP) / COLS
LABEL_HEIGHT = (PAGE_HEIGHT - 2 * MARGIN - (ROWS - 1) * GAP) / ROWS


# -------------------------------------------------
# HELPERS
# -------------------------------------------------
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


# -------------------------------------------------
# ROUTES
# -------------------------------------------------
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
          "position": 3,
          "srNo": "...",
          "item": "...",
          "description": "...",
          "size": "...",
          "packQty": "..."
        }
      ]
    }
    """

    data = request.json
    labels = data.get("labels", [])

    if not labels:
        return "No label data provided", 400

    # Group labels by page number
    pages = defaultdict(list)
    for label in labels:
        page = label.get("page", 1)
        pages[page].append(label)

    buffer = io.BytesIO()
    c = canvas.Canvas(buffer, pagesize=A4)

    # Process pages in order
    for page_number in sorted(pages.keys()):
        page_labels = pages[page_number]

        for label in page_labels:
            position = label.get("position")

            if not position or not (1 <= position <= 12):
                continue

            x, y = get_label_position(position)

            # Draw label border
            c.rect(x, y, LABEL_WIDTH, LABEL_HEIGHT)

            text_x = x + 5
            text_y = y + LABEL_HEIGHT - 12

            c.setFont("Helvetica", 9)

            # Draw label content
            c.drawString(text_x, text_y, f"SR NO: {label.get('srNo', '')}")
            c.drawString(text_x, text_y - 12, f"ITEM: {label.get('item', '')}")
            c.drawString(text_x, text_y - 24, f"DESC: {label.get('description', '')}")
            c.drawString(text_x, text_y - 36, f"SIZE: {label.get('size', '')}")
            c.drawString(text_x, text_y - 48, f"PACK QTY: {label.get('packQty', '')}")

        # New A4 sheet for next page
        c.showPage()

    c.save()
    buffer.seek(0)

    return send_file(
        buffer,
        as_attachment=True,
        download_name="labels.pdf",
        mimetype="application/pdf"
    )


# -------------------------------------------------
# LOCAL RUN
# -------------------------------------------------
if __name__ == "__main__":
    app.run(debug=True)
