// TrackOil - Export multi-format (PDF / Word / Excel / Image)
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { appClient } from "@/api/appClient";

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const EXCLUDED = ["id", "created_date", "updated_date", "created_by_id"];

function camelToLabel(key) {
  return key.replace(/_/g, " ");
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function toRows(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return { columns: [], rows: [] };
  const keys = Object.keys(arr[0]).filter((k) => !EXCLUDED.includes(k));
  const columns = keys.map(camelToLabel);
  const rows = arr.map((r) => keys.map((k) => {
    const v = r[k];
    if (Array.isArray(v)) return v.join("، ");
    if (typeof v === "object" && v) return JSON.stringify(v).slice(0, 80);
    return v ?? "";
  }));
  return { columns, rows };
}

export async function fetchDatabase() {
  const out = {};
  for (const e of ["Producer", "Parcel", "Harvest", "Batch", "Processing", "LabAnalysis", "Shipment", "Inventory", "Staff", "Archive", "Tracking", "Knowledge"]) {
    try { out[e] = await appClient.entities[e].list(); } catch { out[e] = []; }
  }
  return out;
}

// بناء HTML مشترك للتصميم العصري
function buildReportHtml(db, { forImage = false } = {}) {
  const maxRows = forImage ? 40 : 200;
  let html = `
    <div style="border-bottom:3px solid #059669;padding-bottom:14px;margin-bottom:22px">
      <div style="display:flex;align-items:center;gap:12px">
        <div style="width:42px;height:42px;border-radius:10px;background:#059669;display:flex;align-items:center;justify-content:center;color:#fff;font-size:22px;font-weight:bold">T</div>
        <div>
          <h1 style="margin:0;color:#065f46;font-size:24px;font-family:'Cairo',Tahoma,sans-serif">TrackOil — تقرير التصدير</h1>
          <p style="margin:4px 0 0;color:#6b7280;font-size:11px">منصة تتبع زيت الزيتون الذكية</p>
        </div>
      </div>
      <p style="margin:12px 0 0;color:#6b7280;font-size:11px">تم التصدير: ${new Date().toLocaleString("ar-MA")}</p>
    </div>`;

  Object.entries(db).forEach(([name, rows]) => {
    const { columns, rows: dataRows } = toRows(rows);
    html += `<h2 style="color:#047857;font-size:16px;margin:22px 0 10px;padding:6px 10px;background:#f0fdf4;border-right:4px solid #059669;border-radius:6px;font-family:'Cairo',Tahoma,sans-serif">${name} <span style="color:#6b7280;font-weight:normal;font-size:13px">(${(rows || []).length})</span></h2>`;
    if (!columns.length) { html += `<p style="color:#9ca3af;padding:8px 10px">لا توجد بيانات</p>`; return; }
    html += `<table style="border-collapse:collapse;width:100%;font-family:'Tajawal',Tahoma,sans-serif;font-size:10px"><thead><tr>`;
    html += columns.map((c) => `<th style="background:#065f46;color:#fff;padding:7px 9px;border:1px solid #047857;text-align:right;font-weight:600;white-space:nowrap">${escapeHtml(c)}</th>`).join("");
    html += `</tr></thead><tbody>`;
    dataRows.slice(0, maxRows).forEach((r, i) => {
      const bg = i % 2 ? "#f9fafb" : "#ffffff";
      html += `<tr>` + r.map((c) => `<td style="background:${bg};padding:6px 9px;border:1px solid #e5e7eb;text-align:right;white-space:nowrap;max-width:220px;overflow:hidden;text-overflow:ellipsis">${escapeHtml(c)}</td>`).join("") + `</tr>`;
    });
    html += `</tbody></table>`;
  });
  return html;
}

// ---- PDF (html2canvas → image → PDF, Arabic renders correctly) ----
export async function exportPdf(db, filename = "trackoil_export") {
  const host = document.createElement("div");
  host.dir = "rtl";
  host.style.cssText = "position:fixed;left:-9999px;top:0;width:794px;padding:36px;background:#ffffff;direction:rtl";
  host.innerHTML = buildReportHtml(db, { forImage: false });
  document.body.appendChild(host);
  try {
    const canvas = await html2canvas(host, { scale: 2, backgroundColor: "#ffffff", useCORS: true });
    const imgData = canvas.toDataURL("image/png");
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const W = doc.internal.pageSize.getWidth();
    const H = doc.internal.pageSize.getHeight();
    const imgH = (canvas.height * W) / canvas.width;
    let heightLeft = imgH;
    let position = 0;
    doc.addImage(imgData, "PNG", 0, position, W, imgH);
    heightLeft -= H;
    while (heightLeft > 0) {
      position -= H;
      doc.addPage();
      doc.addImage(imgData, "PNG", 0, position, W, imgH);
      heightLeft -= H;
    }
    doc.save(`${filename}.pdf`);
  } finally {
    document.body.removeChild(host);
  }
}

// ---- Word (.doc) ----
export function exportWord(db, filename = "trackoil_export") {
  const parts = [`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><style>
  body{font-family:Cairo,Tahoma,sans-serif;font-size:11px;direction:rtl}
  h1{color:#065f46;font-size:22px;margin:0 0 4px}
  h2{color:#047857;font-size:15px;background:#f0fdf4;border-right:4px solid #059669;padding:6px 10px;border-radius:6px;margin:20px 0 10px}
  table{border-collapse:collapse;width:100%;margin-bottom:14px}
  th{background:#065f46;color:#fff;text-align:right;padding:7px 9px;border:1px solid #047857;font-size:10px;white-space:nowrap}
  td{padding:6px 9px;border:1px solid #e5e7eb;font-size:10px;text-align:right}
  tr:nth-child(even) td{background:#f9fafb}
  .meta{color:#6b7280;font-size:11px;margin:4px 0 16px}
  </style></head><body>`];
  parts.push(`<h1>TrackOil — تقرير التصدير</h1>`);
  parts.push(`<p class="meta">تم التصدير: ${new Date().toLocaleString("ar-MA")}</p>`);
  Object.entries(db).forEach(([name, rows]) => {
    parts.push(`<h2>${name} (${(rows || []).length})</h2>`);
    const { columns, rows: dataRows } = toRows(rows);
    if (!columns.length) { parts.push("<p>لا توجد بيانات</p>"); return; }
    parts.push("<table><tr>" + columns.map((c) => `<th>${escapeHtml(c)}</th>`).join("") + "</tr>");
    dataRows.slice(0, 300).forEach((r) => {
      parts.push("<tr>" + r.map((c) => `<td>${escapeHtml(c)}</td>`).join("") + "</tr>");
    });
    parts.push("</table>");
  });
  parts.push("</body></html>");
  const blob = new Blob(['\ufeff' + parts.join("")], { type: "application/msword" });
  triggerDownload(blob, `${filename}.doc`);
}

// ---- Excel (.xls) ----
export function exportExcel(db, filename = "trackoil_export") {
  const parts = [`<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" dir="rtl"><head><meta charset="utf-8"><style>
  body{font-family:Cairo,Tahoma,sans-serif;direction:rtl}
  h3{color:#047857;background:#f0fdf4;border-right:4px solid #059669;padding:6px 10px}
  table{border-collapse:collapse;width:100%}
  th{background:#065f46;color:#fff;border:1px solid #047857;padding:6px 8px;text-align:right}
  td{border:1px solid #e5e7eb;padding:5px 8px;text-align:right}
  tr:nth-child(even) td{background:#f9fafb}
  </style></head><body>`];
  Object.entries(db).forEach(([name, rows]) => {
    parts.push(`<h3>${name} (${(rows || []).length})</h3>`);
    const { columns, rows: dataRows } = toRows(rows);
    if (!columns.length) { parts.push("<p>لا توجد بيانات</p>"); return; }
    parts.push("<table><tr>" + columns.map((c) => `<th>${escapeHtml(c)}</th>`).join("") + "</tr>");
    dataRows.forEach((r) => {
      parts.push("<tr>" + r.map((c) => `<td>${escapeHtml(c)}</td>`).join("") + "</tr>");
    });
    parts.push("</table>");
  });
  parts.push("</body></html>");
  const blob = new Blob(['\ufeff' + parts.join("")], { type: "application/vnd.ms-excel" });
  triggerDownload(blob, `${filename}.xls`);
}

// ---- Image (.png) ----
export async function exportImage(db, filename = "trackoil_export") {
  const host = document.createElement("div");
  host.dir = "rtl";
  host.style.cssText = "position:fixed;left:-9999px;top:0;width:1000px;padding:32px;background:#ffffff;direction:rtl;font-family:'Cairo',Tahoma,sans-serif";
  host.innerHTML = buildReportHtml(db, { forImage: true });
  document.body.appendChild(host);
  try {
    const canvas = await html2canvas(host, { scale: 2, backgroundColor: "#ffffff", useCORS: true });
    const blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
    if (blob) triggerDownload(blob, `${filename}.png`);
  } finally {
    document.body.removeChild(host);
  }
}

// ---- JSON ----
export function exportJson(db, filename = "trackoil_export") {
  triggerDownload(new Blob([JSON.stringify(db, null, 2)], { type: "application/json" }), `${filename}.json`);
}