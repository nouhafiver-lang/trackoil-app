import { useState } from "react";
import { appClient } from "@/api/appClient";
import { useLanguage } from "@/lib/LanguageContext";
import { useTranslation } from "@/lib/i18n";
import { DownloadCloud, UploadCloud, Loader2, Droplet, Info, FileText, FileSpreadsheet, FileType, Image as ImageIcon, FileJson } from "lucide-react";
import { PageHeader, Card } from "@/components/ui/shared";
import { exportPdf, exportWord, exportExcel, exportImage, exportJson, fetchDatabase } from "@/lib/exportFormats";
import { trackEvent } from "@/lib/googleTracking";

const ENTITIES = ["Producer", "Parcel", "Harvest", "Batch", "Processing", "LabAnalysis", "Shipment"];

export default function ImportExport() {
  const { lang } = useLanguage();
  const { t } = useTranslation(lang);
  const [tab, setTab] = useState("import");
  const [importing, setImporting] = useState(false);
  const [busy, setBusy] = useState(null); // pdf|word|excel|image|json
  const [msg, setMsg] = useState(null);
  const [target, setTarget] = useState("Producer");

  async function doImport(file) {
    if (!file) return;
    setImporting(true); setMsg(null);
    try {
      const { file_url } = await appClient.integrations.Core.UploadFile({ file });
      const res = await appClient.integrations.Core.ExtractDataFromUploadedFile({
        file_url,
        json_schema: {
          type: "object",
          properties: {
            rows: {
              type: "array",
              items: { type: "object", additionalProperties: true }
            }
          }
        }
      });
      const raw = res.output;
      const rows = Array.isArray(raw) ? raw : (raw?.rows || (raw ? [raw] : []));
      if (rows.length && appClient.entities[target]) {
        await appClient.entities[target].bulkCreate(rows);
      }
      trackEvent("upload_document", { entity: target, rows_imported: rows.length });
      setMsg(`${t("imported")}: ${rows.length} ${target}`);
    } catch (e) {
      setMsg(t("importError"));
    }
    setImporting(false);
  }

  async function runExport(fmt) {
    setBusy(fmt); setMsg(null);
    try {
      const db = await fetchDatabase();
      const fn = `trackoil_${new Date().toISOString().slice(0, 10)}`;
      if (fmt === "pdf") await exportPdf(db, fn);
      else if (fmt === "word") exportWord(db, fn);
      else if (fmt === "excel") exportExcel(db, fn);
      else if (fmt === "image") await exportImage(db, fn);
      else if (fmt === "json") exportJson(db, fn);
      trackEvent("export_action", { format: fmt });
      setMsg(t("exported") + " — " + fmt.toUpperCase());
    } catch (e) {
      console.error(e);
      setMsg(t("exportError"));
    }
    setBusy(null);
  }

  const exportButtons = [
    { fmt: "pdf", label: "PDF", icon: FileText, color: "bg-red-600 hover:bg-red-700" },
    { fmt: "word", label: "Word", icon: FileType, color: "bg-blue-600 hover:bg-blue-700" },
    { fmt: "excel", label: "Excel", icon: FileSpreadsheet, color: "bg-green-600 hover:bg-green-700" },
    { fmt: "image", label: "Image PNG", icon: ImageIcon, color: "bg-amber-600 hover:bg-amber-700" },
    { fmt: "json", label: "JSON", icon: FileJson, color: "bg-stone-700 hover:bg-stone-800" },
  ];

  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className="p-8">
      <PageHeader title={t("exportTitle")} subtitle={t("exportSubtitle")} icon={Droplet} />

      <div className="flex gap-2 mb-6">
        <button onClick={() => setTab("import")} className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 ${tab === "import" ? "bg-emerald-600 text-white" : "bg-white border border-stone-200 text-stone-600"}`}>
          <UploadCloud className="w-4 h-4" /> {t("tabImport")}
        </button>
        <button onClick={() => setTab("export")} className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 ${tab === "export" ? "bg-emerald-600 text-white" : "bg-white border border-stone-200 text-stone-600"}`}>
          <DownloadCloud className="w-4 h-4" /> {t("tabExport")}
        </button>
      </div>

      {tab === "import" ? (
        <Card className="p-6">
          <h3 className="text-sm font-semibold text-stone-700 mb-4">{t("importTitle")}</h3>
          <label className="block text-sm text-stone-600 mb-2">{t("targetEntity")}</label>
          <select value={target} onChange={e => setTarget(e.target.value)} className="w-full md:w-64 px-3 py-2 border border-stone-300 rounded-lg text-sm mb-4">
            {ENTITIES.map(e => <option key={e} value={e}>{e}</option>)}
          </select>
          <label className="cursor-pointer flex flex-col items-center justify-center gap-2 py-12 border-2 border-dashed border-stone-300 rounded-lg hover:border-emerald-400 hover:bg-emerald-50 transition">
            {importing ? <Loader2 className="w-6 h-6 animate-spin text-emerald-600" /> : <UploadCloud className="w-8 h-8 text-stone-400" />}
            <span className="text-sm text-stone-600">{t("importHint")} + PNG / JPG</span>
            <input type="file" accept=".csv,.xlsx,.json,image/*,application/pdf" className="hidden" disabled={importing} onChange={e => doImport(e.target.files?.[0])} />
          </label>
          <div className="mt-4 flex items-start gap-2 text-xs text-stone-500 bg-stone-50 p-3 rounded-lg">
            <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{t("importReq")}</span>
          </div>
        </Card>
      ) : (
        <Card className="p-6">
          <h3 className="text-sm font-semibold text-stone-700 mb-4">{t("exportTitle2")}</h3>
          <p className="text-sm text-stone-500 mb-4">{t("exportHint")} — PDF / Word / Excel / Image</p>
          <div className="mb-4 flex items-start gap-2 text-xs text-stone-500 bg-stone-50 p-3 rounded-lg">
            <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{t("exportReq")}</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {exportButtons.map((b) => {
              const Icon = b.icon;
              return (
                <button
                  key={b.fmt}
                  onClick={() => runExport(b.fmt)}
                  disabled={!!busy}
                  className={`flex flex-col items-center justify-center gap-2 py-6 text-white text-sm font-medium rounded-lg disabled:opacity-50 transition ${b.color}`}
                >
                  {busy === b.fmt ? <Loader2 className="w-6 h-6 animate-spin" /> : <Icon className="w-6 h-6" />}
                  {b.label}
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {msg && <p className="mt-4 text-sm text-emerald-700">{msg}</p>}
    </div>
  );
}