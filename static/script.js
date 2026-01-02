
// ----------------------------
// GENERATE PDF
// ----------------------------
function generatePDF() {
  const srNo = document.getElementById("srNo").value.trim();
  const item = document.getElementById("item").value.trim();
  const description = document.getElementById("description").value.trim();
  const size = document.getElementById("size").value.trim();
  const packQty = document.getElementById("packQty").value.trim();
  const copies = parseInt(document.getElementById("copies").value, 10);

  // Get selected label positions
  const selectedLabels = Array.from(
    document.querySelectorAll('input[type="checkbox"]:checked')
  ).map(cb => parseInt(cb.value, 10));

  // Basic validation
  if (selectedLabels.length === 0) {
    alert("Please select at least one label position.");
    return;
  }

  if (!copies || copies < 1) {
    alert("Number of copies must be at least 1.");
    return;
  }

  // Build final labels array (supports multi-page)
  let labels = [];
  for (let i = 0; i < copies; i++) {
    labels.push(...selectedLabels);
  }

  const payload = {
    srNo,
    item,
    description,
    size,
    packQty,
    labels
  };

  // Send to backend
  fetch("/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  })
    .then(response => {
      if (!response.ok) {
        throw new Error("Failed to generate PDF");
      }
      return response.blob();
    })
    .then(blob => {
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = "labels.pdf";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    })
    .catch(error => {
      console.error(error);
      alert("Something went wrong while generating the PDF.");
    });
}


// ----------------------------
// CLEAR SELECTED LABELS
// ----------------------------
function clearSelectedLabels() {
  const checkedBoxes = document.querySelectorAll(
    'input[type="checkbox"]:checked'
  );

  if (checkedBoxes.length === 0) {
    alert("No selected labels to clear.");
    return;
  }

  checkedBoxes.forEach(cb => {
    cb.checked = false;
  });
}


// ----------------------------
// CLEAR ALL (RESET FORM)
// ----------------------------
function clearAll() {
  // Clear input fields
  document.getElementById("srNo").value = "";
  document.getElementById("item").value = "";
  document.getElementById("description").value = "";
  document.getElementById("size").value = "";
  document.getElementById("packQty").value = "";
  document.getElementById("copies").value = 1;

  // Uncheck all label positions
  document
    .querySelectorAll('input[type="checkbox"]')
    .forEach(cb => (cb.checked = false));
}
