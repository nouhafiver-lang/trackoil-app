import { jsPDF } from "jspdf";

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadCsv(filename, headers, rows) {
  const esc = (v) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.map(esc).join(",")];
  rows.forEach((r) => lines.push(r.map(esc).join(",")));
  const csv = "\uFEFF" + lines.join("\n");
  triggerDownload(
    new Blob([csv], { type: "text/csv;charset=utf-8;" }),
    filename.endsWith(".csv") ? filename : filename + ".csv"
  );
}

// sections: [{ heading, paragraph?, table?: { columns, rows } }]
export function generatePdfReport({ title, subtitle, sections, filename }) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 40;
  let y = 56;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(20);
  doc.text(title, M, y);
  y += 20;

  if (subtitle) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(110);
    doc.text(subtitle, M, y);
    y += 14;
  }

  doc.setFontSize(9);
  doc.setTextColor(150);
  doc.text(`TrackOil — généré le ${new Date().toLocaleString("fr-FR")}`, M, y);
  y += 12;
  doc.setDrawColor(210);
  doc.line(M, y, W - M, y);
  y += 20;

  const ensure = (need) => {
    if (y + need > H - M) {
      doc.addPage();
      y = M;
    }
  };

  sections.forEach((sec) => {
    ensure(30);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(15);
    doc.text(sec.heading, M, y);
    y += 18;

    if (sec.paragraph) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(60);
      const lines = doc.splitTextToSize(sec.paragraph, W - M * 2);
      lines.forEach((l) => {
        ensure(14);
        doc.text(l, M, y);
        y += 14;
      });
      y += 4;
    }

    if (sec.table && sec.table.rows.length > 0) {
      const { columns, rows } = sec.table;
      const colW = (W - M * 2) / columns.length;

      ensure(22);
      doc.setFillColor(240, 245, 240);
      doc.rect(M, y - 12, W - M * 2, 18, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(40);
      columns.forEach((c, i) =>
        doc.text(String(c).slice(0, 24), M + i * colW + 4, y)
      );
      y += 16;

      doc.setFont("helvetica", "normal");
      doc.setTextColor(50);
      rows.forEach((r) => {
        ensure(16);
        r.forEach((cell, i) => {
          const txt = doc.splitTextToSize(String(cell ?? ""), colW - 8);
          doc.text(txt[0] ?? "", M + i * colW + 4, y);
        });
        y += 14;
      });
      y += 8;
    } else if (sec.table) {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(10);
      doc.setTextColor(120);
      doc.text("(Aucune donnée)", M, y);
      y += 16;
    }
  });

  const pages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(`Page ${i}/${pages}`, W - M, H - 20, { align: "right" });
  }

  doc.save(filename.endsWith(".pdf") ? filename : filename + ".pdf");
}