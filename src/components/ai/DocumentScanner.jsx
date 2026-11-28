import { useState } from "react";
import { appClient } from "@/api/appClient";
import { ocrImage } from "@/lib/ocr";
import { useLanguage } from "@/lib/LanguageContext";
import { useTranslation } from "@/lib/i18n";
import { Camera, Upload, Loader2, FileText, ScanFace, PenTool } from "lucide-react";
import { Card } from "@/components/ui/shared";

export default function DocumentScanner({ onLearn }) {
  const { lang } = useLanguage();
  const { t } = useTranslation(lang);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);

  async function handleFile(file) {
    if (!file) return;
    setBusy(true); setResult(null); setError(null); setPreview(null);
    try {
      const { file_url } = await appClient.integrations.Core.UploadFile({ file });
      if (file.type.startsWith("image/")) setPreview(file_url);

      let localOcr = "";
      if (file.type.startsWith("image/")) {
        try { localOcr = (await ocrImage(file))?.text || ""; } catch {}
      }

      let res = null;
      try {
        res = await appClient.integrations.Core.InvokeLLM({
          prompt: `تحليل وثيقة/صورة في سياق تتبع زيت الزيتون. استخرج: نص OCR كامل، هل يوجد توقيع (signature)؟ هل يوجد وجه (face)؟ نوع الوثيقة، وأي بيانات منظمة مفيدة (اسم المنتج، رقم الدفعة، الحموضة...).\n\nTexte OCR local (si disponible):\n${localOcr || "(aucun)"}`,
          file_urls: [file_url],
          response_json_schema: {
            type: "object",
            properties: {
              ocr_text: { type: "string" },
              has_signature: { type: "boolean" },
              has_face: { type: "boolean" },
              doc_type: { type: "string" },
              structured: { type: "object", additionalProperties: true }
            }
          },
        });
      } catch {}

      if (!res) {
        res = {
          ocr_text: localOcr,
          has_signature: /signature|signé|توقيع/i.test(localOcr),
          has_face: false,
          doc_type: localOcr ? "document scanné (OCR local)" : "document",
          structured: {},
        };
      } else if (!res.ocr_text && localOcr) {
        res.ocr_text = localOcr;
      }

      setResult(res);
      onLearn?.({ key: file.name || "scan", topic: res.doc_type || "scan", content: res.ocr_text || "", source: "scan" });
    } catch {
      setError(t("scanError"));
    }
    setBusy(false);
  }

  return (
    <Card className="p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center"><Camera className="w-5 h-5 text-blue-600" /></div>
        <h3 className="font-semibold text-stone-800">{t("scanTitle")}</h3>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="cursor-pointer flex flex-col items-center justify-center gap-2 py-8 border-2 border-dashed border-stone-300 rounded-lg hover:border-emerald-400 hover:bg-emerald-50 transition">
          <Camera className="w-6 h-6 text-stone-400" />
          <span className="text-sm text-stone-600">{t("camera")}</span>
          <input type="file" accept="image/*" capture="environment" className="hidden" onChange={e => handleFile(e.target.files?.[0])} />
        </label>
        <label className="cursor-pointer flex flex-col items-center justify-center gap-2 py-8 border-2 border-dashed border-stone-300 rounded-lg hover:border-blue-400 hover:bg-blue-50 transition">
          <Upload className="w-6 h-6 text-stone-400" />
          <span className="text-sm text-stone-600">{t("upload")}</span>
          <input type="file" accept="image/*,application/pdf" className="hidden" onChange={e => handleFile(e.target.files?.[0])} />
        </label>
      </div>
      {busy && <div className="flex items-center justify-center py-6"><Loader2 className="w-6 h-6 animate-spin text-emerald-600" /></div>}
      {preview && !busy && preview.length < 500 && <img src={preview} alt="" className="mt-4 max-h-40 rounded-lg border border-stone-200 mx-auto" />}
      {result && !busy && (
        <div className="mt-4 space-y-3 text-sm">
          <div className="flex gap-2 flex-wrap">
            <span className={`px-2 py-1 rounded border ${result.has_signature ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-stone-50 text-stone-500 border-stone-200"}`}>
              <PenTool className="w-3 h-3 inline" /> {t("signature")}: {result.has_signature ? t("yes") : t("no")}
            </span>
            <span className={`px-2 py-1 rounded border ${result.has_face ? "bg-purple-50 text-purple-700 border-purple-200" : "bg-stone-50 text-stone-500 border-stone-200"}`}>
              <ScanFace className="w-3 h-3 inline" /> {t("face")}: {result.has_face ? t("detected") : t("no")}
            </span>
          </div>
          {result.doc_type && <p className="text-stone-600"><FileText className="w-4 h-4 inline mb-0.5" /> {result.doc_type}</p>}
          {result.ocr_text && <div className="p-3 bg-stone-50 rounded-lg text-stone-700 whitespace-pre-wrap max-h-48 overflow-y-auto">{result.ocr_text}</div>}
        </div>
      )}
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
    </Card>
  );
}