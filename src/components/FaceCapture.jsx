import { useState, useRef, useEffect } from "react";
import { Camera, X, Check, Loader2, RotateCcw } from "lucide-react";

// مكوّن يفتح الكاميرا الحقيقية المتصلة بالجهاز، يعرض المعاينة، ويلتقط صورة للتحقق بالوجه
export default function FaceCapture({ onClose, onCaptured }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");
  const [snapshot, setSnapshot] = useState(null);

  useEffect(() => {
    let active = true;
    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setError("الكاميرا غير مدعومة على هذا الجهاز");
          return;
        }
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
        if (!active) { stream.getTracks().forEach(t => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setStreaming(true);
      } catch (e) {
        setError(e?.message || "تعذر الوصول للكاميرا. تأكد من السماح بالإذن.");
      }
    }
    start();
    return () => {
      active = false;
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    };
  }, []);

  function capture() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth || 320;
    canvas.height = video.videoHeight || 240;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    setSnapshot(canvas.toDataURL("image/png"));
  }

  function confirm() {
    onCaptured(snapshot);
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl p-5 max-w-sm w-full">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-stone-800 flex items-center gap-2">
            <Camera className="w-4 h-4 text-emerald-600" /> التحقق بالوجه
          </h3>
          <button onClick={onClose}><X className="w-5 h-5 text-stone-400" /></button>
        </div>
        {error ? (
          <div className="text-center py-8">
            <p className="text-sm text-red-600 mb-3">{error}</p>
            <button onClick={onClose} className="px-4 py-2 bg-stone-100 text-stone-700 rounded-lg text-sm">إغلاق</button>
          </div>
        ) : snapshot ? (
          <div className="text-center">
            <img src={snapshot} alt="صورة الوجه" className="w-full rounded-lg mb-3 border border-stone-200" />
            <div className="flex gap-2">
              <button onClick={() => setSnapshot(null)} className="flex-1 px-4 py-2 bg-stone-100 text-stone-700 rounded-lg text-sm flex items-center justify-center gap-1.5">
                <RotateCcw className="w-4 h-4" /> إعادة
              </button>
              <button onClick={confirm} className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm flex items-center justify-center gap-1.5">
                <Check className="w-4 h-4" /> تأكيد
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center">
            <div className="relative bg-stone-900 rounded-lg overflow-hidden mb-3" style={{ aspectRatio: "4/3" }}>
              <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
              {!streaming && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-white/70 text-sm gap-2">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span>تشغيل الكاميرا...</span>
                </div>
              )}
              {streaming && (
                <div className="absolute inset-8 border-2 border-emerald-400/70 rounded-full pointer-events-none" />
              )}
            </div>
            <canvas ref={canvasRef} className="hidden" />
            <button onClick={capture} disabled={!streaming} className="w-full px-4 py-2.5 bg-emerald-600 text-white rounded-lg text-sm disabled:opacity-50 flex items-center justify-center gap-2 hover:bg-emerald-700">
              <Camera className="w-4 h-4" /> التقاط الصورة
            </button>
          </div>
        )}
      </div>
    </div>
  );
}