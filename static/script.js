/* ================= GLOBAL STATE ================= */

let currentPage = 1;
let labelsData = {};
let selectedLabels = [];

/* ================= PHYSICAL SHEET CONSTANTS (mm) ================= */

const PAGE_LEFT_MARGIN = 5;    // 0.5 cm
const PAGE_TOP_MARGIN  = 10;   // 1.0 cm
const LABEL_WIDTH      = 95;   // adjust if your sticker width differs
const LABEL_HEIGHT     = 42;   // adjust if your sticker height differs
const LABEL_GAP_Y      = 5;    // 0.5 cm gap between labels
const CONTENT_TOP_PAD  = 5;    // 0.5 cm inside label

/* ================= HELPERS ================= */

function emptyLabel() {
  return { srNo:"", item:"", description:"", size:"", packQty:"" };
}

function ensurePage(p) {
  if (!labelsData[p]) {
    labelsData[p] = {};
    for (let i = 1; i <= 12; i++) {
      labelsData[p][i] = emptyLabel();
    }
  }
}

function clearForm() {
  item.value = "";
  description.value = "";
  size.value = "";
  packQty.value = "";
}

/* ================= PAGE CHECKS ================= */

function pageHasContent(p) {
  return labelsData[p] &&
    Object.values(labelsData[p]).some(l =>
      Object.values(l).some(v => v)
    );
}

function pageHasSelection(p) {
  return selectedLabels.some(l => l.page === p);
}

function pageIsFull(p) {
  if (!labelsData[p]) return false;
  let count = 0;
  for (let i = 1; i <= 12; i++) {
    const hasC = Object.values(labelsData[p][i]).some(v => v);
    const hasS = selectedLabels.some(l => l.page === p && l.label === i);
    if (hasC || hasS) count++;
  }
  return count === 12;
}

/* ================= PAGE NORMALIZATION ================= */

function normalizePages() {
  const pages = Object.keys(labelsData).map(Number);
  const last = pages.length ? Math.max(...pages) : 1;

  if (pageIsFull(last)) ensurePage(last + 1);

  pages.forEach(p => {
    if (p !== last && !pageHasContent(p) && !pageHasSelection(p)) {
      delete labelsData[p];
    }
  });
}

/* ================= INIT ================= */

ensurePage(1);
renderPreview();

/* ================= PREVIEW ================= */

function renderPreview() {
  const box = document.getElementById("a4Preview");
  box.innerHTML = "";

  for (let i = 1; i <= 12; i++) {
    const d = labelsData[currentPage][i];
    const div = document.createElement("div");
    div.className = "preview-label";

    if (selectedLabels.some(l => l.page === currentPage && l.label === i)) {
      div.classList.add("active");
    }

    if (d.srNo !== "") {
      div.innerHTML = `
        <b>SR:</b> ${d.srNo}<br>
        <b>ITEM:</b> ${d.item}<br>
        <b>DESC:</b>
        <span style="
          display:inline;
          max-width:100%;
          white-space:normal;
          word-break:break-word;
        "> ${d.description}</span><br>
        <b>SIZE:</b> ${d.size}<br>
        <b>PACK:</b> ${d.packQty}
      `;
    } else {
      div.innerText = `Label ${i}`;
    }

    div.onclick = () => toggleLabel(i);
    box.appendChild(div);
  }

  pageIndicator.innerText = `Page ${currentPage}`;
}

/* ================= LABEL SELECTION ================= */

function toggleLabel(i) {
  const idx = selectedLabels.findIndex(
    l => l.page === currentPage && l.label === i
  );

  idx === -1
    ? selectedLabels.push({ page: currentPage, label: i })
    : selectedLabels.splice(idx, 1);

  normalizePages();
  renderPreview();
}

/* ================= BULK SELECT ================= */

function bulkSelect() {
  selectedLabels = [];
  let n = parseInt(bulkCount.value);
  if (!n || n < 1) return alert("Enter valid label count");

  let p = 1, l = 1;
  while (n-- > 0) {
    ensurePage(p);
    selectedLabels.push({ page: p, label: l });
    l++;
    if (l > 12) { l = 1; p++; }
  }

  normalizePages();
  currentPage = 1;
  renderPreview();
}

/* ================= SAVE ================= */

function saveLabel() {
  const start = parseInt(startSrNo.value);
  if (isNaN(start)) return alert("Enter Starting SR NO");

  selectedLabels.forEach((e, i) => {
    labelsData[e.page][e.label] = {
      srNo: start + i,
      item: item.value,
      description: description.value,
      size: size.value,
      packQty: packQty.value
    };
  });

  normalizePages();
  renderPreview();
}

/* ================= NAVIGATION ================= */

function nextPage() {
  const max = Math.max(...Object.keys(labelsData).map(Number));
  if (currentPage < max) { currentPage++; renderPreview(); }
}

function prevPage() {
  if (currentPage > 1) { currentPage--; renderPreview(); }
}

/* ================= CHARACTER COUNTER ================= */

description.addEventListener("input", () => {
  descCount.innerText = description.value.length;
});

/* ================= PRINT (PHYSICAL ACCURACY) ================= */

function printSheet() {
  const wrap = document.createElement("div");

  Object.keys(labelsData).sort((a,b)=>a-b).forEach((p,pi,arr)=>{
    const page = document.createElement("div");
    page.style.width = "210mm";
    page.style.height = "297mm";
    page.style.position = "relative";
    page.style.pageBreakAfter =
      pi === arr.length - 1 ? "auto" : "always";

    for (let i = 1; i <= 12; i++) {
      const d = labelsData[p][i];
      if (d.srNo === "") continue;

      const col = (i - 1) % 2;
      const row = Math.floor((i - 1) / 2);

      const div = document.createElement("div");
      div.style.position = "absolute";
      div.style.left =
        `${PAGE_LEFT_MARGIN + col * LABEL_WIDTH}mm`;
      div.style.top =
        `${PAGE_TOP_MARGIN + row * (LABEL_HEIGHT + LABEL_GAP_Y) + CONTENT_TOP_PAD}mm`;
      div.style.width = `${LABEL_WIDTH - 5}mm`;
      div.style.fontSize = "9pt";
      div.style.whiteSpace = "normal";
      div.style.wordBreak = "break-word";

      div.innerHTML = `
        <b>SR:</b> ${d.srNo}<br>
        <b>ITEM:</b> ${d.item}<br>
        <b>DESC:</b> ${d.description}<br>
        <b>SIZE:</b> ${d.size}<br>
        <b>PACK:</b> ${d.packQty}
      `;
      page.appendChild(div);
    }
    wrap.appendChild(page);
  });

  document.body.innerHTML = "";
  document.body.appendChild(wrap);
  window.print();
  location.reload();
}

/* ================= PDF GENERATION ================= */

function generatePDF() {
  let payload = [];

  for (const page in labelsData) {
    for (const pos in labelsData[page]) {
      const d = labelsData[page][pos];
      if (d.srNo !== "") {
        payload.push({
          page: Number(page),
          position: Number(pos),
          srNo: d.srNo,
          item: d.item,
          description: d.description,
          size: d.size,
          packQty: d.packQty
        });
      }
    }
  }

  if (payload.length === 0) {
    alert("No saved labels to generate PDF");
    return;
  }

  fetch("/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ labels: payload })
  })
  .then(res => res.blob())
  .then(blob => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "labels.pdf";
    a.click();
  });
}

