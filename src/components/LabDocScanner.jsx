import React, { useState, useRef } from "react";
import { appClient } from "@/api/appClient";
import { ocrImage } from "@/lib/ocr";
import { FileScan, Loader2, Upload } from "lucide-react";

// استيراد نتائج المختبر من PDF/صورة واستخراج القيم أوتوماتيكياً (OCR + AI).
export default function LabDocScanner({ onExtract }) {
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);

  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const up = await appClient.integrations.Core.UploadPrivateFile({ file });
      const signed = await appClient.integrations.Core.CreateFileSignedUrl({ file_uri: up.file_uri, expires_in: 600 });
      const fileUrl = signed.signed_url;
      let ocrText = "";
      if (file.type.startsWith("image/")) {
        try { ocrText = (await ocrImage(file))?.text || ""; } catch {}
      }
      const schema = {
        type: "object",
        properties: {
          acidity: { type: "number" },
          peroxide: { type: "number" },
          k232: { type: "number" },
          k270: { type: "number" },
          delta_k: { type: "number" },
          polyphenols: { type: "number" },
          moisture: { type: "number" },
          organoleptic_score: { type: "number" },
          sensory_defect: { type: "string" },
          contaminants_flag: { type: "boolean" },
          lab_name: { type: "string" },
          analysis_date: { type: "string" },
        },
      };
      const res = await appClient.integrations.Core.ExtractDataFromUploadedFile({ file_url: fileUrl, json_schema: schema, text: ocrText });
      if (res?.status === "success" && res.output) {
        const data = Array.isArray(res.output) ? res.output[0] : res.output;
        onExtract(data);
      } else {
        alert("تعذر استخراج البيانات من الوثيقة. حاول بصورة أوضح أو PDF قابل للقراءة.");
      }
    } catch (err) {
      console.error(err);
      alert("فشل تحليل الوثيقة. حاول مرة أخرى.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="bg-amber-50/60 border border-amber-100 rounded-lg p-3 mb-4">
      <div className="flex items-center gap-2 mb-2">
        <FileScan className="w-4 h-4 text-amber-600" />
        <span className="text-xs font-medium text-amber-700">استيراد من وثيقة — ارفع PDF أو صورة لنشرة التحليل وكيستخرج القيم أوتوماتيك</span>
      </div>
      <label className={`flex items-center justify-center gap-2 h-10 border-2 border-dashed border-amber-300 rounded-lg cursor-pointer hover:bg-amber-100/50 text-sm text-stone-600 ${busy ? "opacity-60 pointer-events-none" : ""}`}>
        {busy ? <><Loader2 className="w-4 h-4 animate-spin" /> جاري التحليل...</> : <><Upload className="w-4 h-4" /> ارفع نشرة التحليل (PDF / صورة)</>}
        <input ref={inputRef} type="file" accept="image/*,application/pdf" onChange={handleFile} className="hidden" />
      </label>
    </div>
  );
}