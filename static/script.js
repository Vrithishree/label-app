/* =========================================================
   GLOBAL STATE
========================================================= */

let currentPage = 1;
let activeLabels = []; // <-- MULTI-SELECTION

/*
labelsData = {
  1: { 1:{}, 2:{}, ...12:{} },
  2: { 1:{}, 2:{}, ...12:{} }
}
*/
let labelsData = {};


/* =========================================================
   HELPERS
========================================================= */

function emptyLabel() {
  return {
    srNo: "",
    item: "",
    description: "",
    size: "",
    packQty: ""
  };
}

function ensurePage(page) {
  if (!labelsData[page]) {
    labelsData[page] = {};
    for (let i = 1; i <= 12; i++) {
      labelsData[page][i] = emptyLabel();
    }
  }
}


/* =========================================================
   INITIALIZATION
========================================================= */

ensurePage(1);
renderPreview();


/* =========================================================
   PREVIEW RENDERING
========================================================= */

function renderPreview() {
  const container = document.getElementById("a4Preview");
  container.innerHTML = "";

  for (let i = 1; i <= 12; i++) {
    const data = labelsData[currentPage][i];
    const labelDiv = document.createElement("div");
    labelDiv.className = "preview-label";

    if (activeLabels.includes(i)) {
      labelDiv.classList.add("active");
    }

    if (data.srNo || data.item || data.description || data.size || data.packQty) {
      labelDiv.innerHTML = `
        <strong>SR NO:</strong> ${data.srNo}<br>
        <strong>ITEM:</strong> ${data.item}<br>
        <strong>DESC:</strong> ${data.description}<br>
        <strong>SIZE:</strong> ${data.size}<br>
        <strong>PACK:</strong> ${data.packQty}
      `;
    } else {
      labelDiv.innerText = `Label ${i}`;
    }

    labelDiv.onclick = () => toggleLabelSelection(i);
    container.appendChild(labelDiv);
  }

  document.getElementById("pageIndicator").innerText = `Page ${currentPage}`;
}


/* =========================================================
   LABEL SELECTION (MULTI)
========================================================= */

function toggleLabelSelection(labelNumber) {
  const index = activeLabels.indexOf(labelNumber);

  if (index === -1) {
    activeLabels.push(labelNumber);
  } else {
    activeLabels.splice(index, 1);
  }

  // Load form values from the first selected label
  if (activeLabels.length > 0) {
    const d = labelsData[currentPage][activeLabels[0]];
    srNo.value = d.srNo;
    item.value = d.item;
    description.value = d.description;
    size.value = d.size;
    packQty.value = d.packQty;
  } else {
    clearForm();
  }

  renderPreview();
}


/* =========================================================
   SAVE (DONE BUTTON)
========================================================= */

function saveLabel() {
  if (activeLabels.length === 0) {
    alert("Select at least one label.");
    return;
  }

  const newData = {
    srNo: srNo.value,
    item: item.value,
    description: description.value,
    size: size.value,
    packQty: packQty.value
  };

  activeLabels.forEach(labelNum => {
    labelsData[currentPage][labelNum] = { ...newData };
  });

  renderPreview();
}


/* =========================================================
   CLEAR FUNCTIONS
========================================================= */

function clearActiveLabel() {
  if (activeLabels.length === 0) return;

  activeLabels.forEach(labelNum => {
    labelsData[currentPage][labelNum] = emptyLabel();
  });

  clearForm();
  renderPreview();
}

function clearPage() {
  for (let i = 1; i <= 12; i++) {
    labelsData[currentPage][i] = emptyLabel();
  }

  activeLabels = [];
  clearForm();
  renderPreview();
}

function clearAll() {
  if (!confirm("Clear all pages?")) return;

  labelsData = {};
  currentPage = 1;
  activeLabels = [];

  ensurePage(1);
  clearForm();
  renderPreview();
}


/* =========================================================
   PAGE NAVIGATION
========================================================= */

function nextPage() {
  currentPage++;
  ensurePage(currentPage);
  activeLabels = [];

  clearForm();
  renderPreview();
}

function prevPage() {
  if (currentPage === 1) return;

  currentPage--;
  activeLabels = [];

  clearForm();
  renderPreview();
}

function clearForm() {
  srNo.value = "";
  item.value = "";
  description.value = "";
  size.value = "";
  packQty.value = "";
}


/* =========================================================
   PDF GENERATION
========================================================= */

function generatePDF() {
  let payload = [];

  for (const page in labelsData) {
    for (const position in labelsData[page]) {
      const d = labelsData[page][position];

      if (d.srNo || d.item || d.description || d.size || d.packQty) {
        payload.push({
          page: Number(page),
          position: Number(position),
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
    alert("No labels to generate.");
    return;
  }

  fetch("/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ labels: payload })
  })
    .then(res => res.blob())
    .then(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "labels.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    });
}
