import React, { useState } from "react";
import { appClient } from "@/api/appClient";
import { Upload, X, FileText, Loader2, ExternalLink } from "lucide-react";

// رفع وثائق متعددة (PDF / صور) في التخزين الخاص — الوصول عبر رابط موقّع مؤقت.
export default function DocumentsUploader({ documents = [], onChange }) {
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState("");

  async function handleFiles(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setBusy(true);
    try {
      const uris = [];
      for (const file of files) {
        const res = await appClient.integrations.Core.UploadPrivateFile({ file });
        if (res?.file_uri) uris.push(res.file_uri);
      }
      onChange([...(documents || []), ...uris]);
    } catch (err) {
      console.error(err);
      alert("فشل رفع الوثيقة. حاول مرة أخرى.");
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }

  async function openDoc(uri) {
    setOpening(uri);
    try {
      const res = await appClient.integrations.Core.CreateFileSignedUrl({ file_uri: uri, expires_in: 300 });
      window.open(res.signed_url, "_blank");
    } catch (err) {
      alert("تعذر فتح الوثيقة. حاول مرة أخرى.");
    } finally { setOpening(""); }
  }

  function removeAt(idx) {
    onChange((documents || []).filter((_, i) => i !== idx));
  }

  return (
    <div>
      <label className={`flex items-center justify-center gap-2 h-11 border-2 border-dashed border-stone-300 rounded-lg cursor-pointer hover:bg-stone-50 text-sm text-stone-600 ${busy ? "opacity-60 pointer-events-none" : ""}`}>
        {busy ? <><Loader2 className="w-4 h-4 animate-spin" /> جاري الرفع...</> : <><Upload className="w-4 h-4" /> إرفاق نشرة تحليل / وثيقة مراقبة (خاص)</>}
        <input type="file" multiple accept="application/pdf,image/*" onChange={handleFiles} className="hidden" />
      </label>
      {(documents || []).length > 0 && (
        <div className="mt-2 space-y-1.5">
          {documents.map((uri, i) => (
            <div key={`${uri}-${i}`} className="flex items-center gap-2 p-2 bg-stone-50 rounded-lg border border-stone-200">
              <FileText className="w-4 h-4 text-red-500 flex-shrink-0" />
              <button type="button" onClick={() => openDoc(uri)} className="text-xs text-stone-700 truncate flex-1 text-right hover:underline">
                {opening === uri ? "جاري الفتح..." : `وثيقة ${i + 1}`}
              </button>
              <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
              <button type="button" onClick={() => removeAt(i)} className="text-stone-400 hover:text-red-500"><X className="w-3.5 h-3.5" /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}