import { useState, useRef, useEffect } from "react";
import { Camera, X, Image as ImageIcon, Keyboard, Loader2 } from "lucide-react";

// QR Scanner — Camera (BarcodeDetector) + photo upload + manual entry
export default function QrScanner({ onResult, label = "امسح QR" }) {
  const [mode, setMode] = useState("idle"); // idle | camera | manual
  const [scanning, setScanning] = useState(false);
  const [err, setErr] = useState(null);
  const [manual, setManual] = useState("");
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const detectorRef = useRef(null);
  const supportedRef = useRef(typeof window !== "undefined" && "BarcodeDetector" in window);

  async function startCamera() {
    setErr(null);
    setMode("camera");
    setScanning(true);
    setTimeout(initCamera, 100);
  }

  async function initCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      if (supportedRef.current) {
        detectorRef.current = new window.BarcodeDetector({ formats: ["qr_code"] });
        rafRef.current = requestAnimationFrame(scanLoop);
      } else {
        setErr("متصفحك ماكيقراش QR تلقائيا — صورت QR وعاني ارجع الصورة");
      }
    } catch (e) {
      setErr("ماقدرناش نوصلو للكاميرا — استعمل الإدخال اليدوي أو رفع الصورة");
      setScanning(false);
    }
  }

  function scanLoop() {
    if (!videoRef.current || !detectorRef.current) return;
    if (videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
      detectorRef.current
        .detect(videoRef.current)
        .then((codes) => {
          if (codes && codes.length > 0) {
            const code = codes[0].rawValue;
            stopCamera();
            setScanning(false);
            onResult?.(code);
            return;
          }
          rafRef.current = requestAnimationFrame(scanLoop);
        })
        .catch(() => {
          rafRef.current = requestAnimationFrame(scanLoop);
        });
    } else {
      rafRef.current = requestAnimationFrame(scanLoop);
    }
  }

  function stopCamera() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    rafRef.current = null;
    detectorRef.current = null;
  }

  function stop() {
    stopCamera();
    setScanning(false);
    setMode("idle");
  }

  useEffect(() => () => stopCamera(), []);

  // صورة مرفوعة — فك الـ QR منها إن توفر BarcodeDetector
  async function handlePhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr(null);
    try {
      if (supportedRef.current) {
        const det = new window.BarcodeDetector({ formats: ["qr_code"] });
        const codes = await det.detect(file);
        if (codes && codes.length > 0) {
          onResult?.(codes[0].rawValue);
          return;
        }
        setErr("ما لقيت QR فالصورة — دخل الرمز يدويا");
      } else {
        setErr("هاذ المتصفح ماكيقراش QR من الصورة — دخل الرمز يدويا");
      }
      setMode("manual");
    } catch {
      setErr("خطأ فالقراءة — دخل الرمز يدويا");
      setMode("manual");
    }
  }

  function submitManual(e) {
    e.preventDefault();
    if (manual.trim()) {
      onResult?.(manual.trim());
      setManual("");
      setMode("idle");
    }
  }

  return (
    <div className="w-full">
      {mode === "camera" ? (
        <div className="relative rounded-xl overflow-hidden border-2 border-emerald-300 bg-black aspect-square max-h-80 mx-auto">
          <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
          <canvas ref={canvasRef} className="hidden" />
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-48 h-48 border-4 border-white/80 rounded-2xl shadow-lg" />
          </div>
          <div className="absolute top-2 left-2 right-2 flex items-center justify-between text-white text-xs">
            <span className="bg-black/50 px-2 py-1 rounded flex items-center gap-1">
              {scanning ? <Loader2 className="w-3 h-3 animate-spin" /> : null} {label}
            </span>
            <button onClick={stop} className="bg-black/50 p-1.5 rounded hover:bg-black/70">
              <X className="w-4 h-4" />
            </button>
          </div>
          {err && (
            <div className="absolute bottom-2 left-2 right-2 bg-black/70 text-white text-xs p-2 rounded text-center">
              {err}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={startCamera}
            className="flex flex-col items-center justify-center gap-1 py-5 border-2 border-dashed border-emerald-300 rounded-lg hover:bg-emerald-50 transition text-emerald-700"
          >
            <Camera className="w-6 h-6" />
            <span className="text-xs font-medium">الكاميرا</span>
          </button>
          <label className="cursor-pointer flex flex-col items-center justify-center gap-1 py-5 border-2 border-dashed border-blue-300 rounded-lg hover:bg-blue-50 transition text-blue-700">
            <ImageIcon className="w-6 h-6" />
            <span className="text-xs font-medium">رفع صورة</span>
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhoto} />
          </label>
          <button
            onClick={() => { setMode("manual"); setErr(null); }}
            className="flex flex-col items-center justify-center gap-1 py-5 border-2 border-dashed border-stone-300 rounded-lg hover:bg-stone-50 transition text-stone-700"
          >
            <Keyboard className="w-6 h-6" />
            <span className="text-xs font-medium">يدوي</span>
          </button>
        </div>
      )}

      {mode === "manual" && (
        <form onSubmit={submitManual} className="mt-3 flex gap-2">
          <input
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            placeholder="دخل رمز التتبع (مثال: MHJ01-01-001)"
            className="flex-1 px-3 py-2.5 border border-stone-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500"
            autoFocus
          />
          <button type="submit" className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm rounded-lg">
            بحث
          </button>
          <button type="button" onClick={() => setMode("idle")} className="px-3 py-2.5 bg-stone-100 text-stone-600 text-sm rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </form>
      )}

      {err && mode !== "camera" && (
        <p className="mt-2 text-xs text-amber-600 text-center">{err}</p>
      )}
    </div>
  );
}