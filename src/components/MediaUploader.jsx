import React, { useState } from "react";
import { appClient } from "@/api/appClient";
import { X, FileText, Image as ImageIcon, Loader2 } from "lucide-react";
import { Image } from "@/components/ui/image";

export default function MediaUploader({ label, type = "image", currentUrl, accept, onSave }) {
  const [uploading, setUploading] = useState(false);
  const [url, setUrl] = useState(currentUrl || "");

  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await appClient.integrations.Core.UploadPublicFile({ file });
      const fileUrl = res.file_url;
      setUrl(fileUrl);
      await onSave(fileUrl);
    } catch (err) {
      console.error(err);
      alert("فشل رفع الملف. حاول مرة أخرى.");
    } finally {
      setUploading(false);
    }
  }

  async function handleRemove() {
    setUrl("");
    await onSave("");
  }

  const isImage = type === "image";

  return (
    <div>
      <label className="block text-xs text-stone-600 mb-1.5">{label}</label>
      {url ? (
        <div className="relative group">
          {isImage ? (
            <Image src={url} alt={label} fittingType="fill" className="w-full h-32 rounded-lg border border-stone-200" />
          ) : (
            <a href={url} target="_blank" rel="noreferrer" className="flex items-center gap-2 p-3 bg-stone-50 rounded-lg border border-stone-200 text-sm text-stone-700 hover:bg-stone-100 transition">
              <FileText className="w-5 h-5 text-red-500 flex-shrink-0" />
              <span className="truncate flex-1">عرض / تحميل PDF</span>
            </a>
          )}
          <button
            type="button"
            onClick={handleRemove}
            className="absolute top-1 left-1 bg-white/90 rounded-full p-1 shadow opacity-0 group-hover:opacity-100 transition"
          >
            <X className="w-3.5 h-3.5 text-red-500" />
          </button>
        </div>
      ) : (
        <label className={`flex flex-col items-center justify-center h-32 border-2 border-dashed border-stone-300 rounded-lg cursor-pointer hover:border-emerald-400 hover:bg-emerald-50/30 transition ${uploading ? "pointer-events-none opacity-60" : ""}`}>
          {uploading ? (
            <Loader2 className="w-5 h-5 text-emerald-500 animate-spin" />
          ) : (
            <>
              {isImage ? <ImageIcon className="w-6 h-6 text-stone-400 mb-1" /> : <FileText className="w-6 h-6 text-stone-400 mb-1" />}
              <span className="text-xs text-stone-500">اضغط للرفع</span>
            </>
          )}
          <input type="file" accept={accept} onChange={handleFile} className="hidden" />
        </label>
      )}
    </div>
  );
}