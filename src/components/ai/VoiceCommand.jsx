import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "@/lib/LanguageContext";
import { useTranslation } from "@/lib/i18n";
import { Mic, MicOff, Loader2, Send, CheckCircle2, AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/shared";
import { interpretCommand, executeCommand } from "@/lib/voiceEngine";

export default function VoiceCommand({ onLearn }) {
  const { lang } = useLanguage();
  const { t } = useTranslation(lang);
  const navigate = useNavigate();
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const recRef = useRef(null);

  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.lang = lang === "ar" ? "ar-MA" : lang === "fr" ? "fr-FR" : lang === "es" ? "es-ES" : lang === "zh" ? "zh-CN" : "en-US";
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (e) => {
      const txt = e.results[0][0].transcript;
      setTranscript(txt);
      setListening(false);
      runCommand(txt);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    return () => { try { rec.stop(); } catch {} };
     
  }, [lang]);

  function toggle() {
    if (!recRef.current) { alert(t("voiceUnsupported")); return; }
    if (listening) { recRef.current.stop(); setListening(false); return; }
    setTranscript(""); setResult(null);
    try { recRef.current.start(); setListening(true); } catch {}
  }

  async function runCommand(text) {
    if (!text || !text.trim()) return;
    setLoading(true); setResult(null);
    try {
      const cmd = await interpretCommand(text, lang);
      const exec = await executeCommand(cmd);
      setResult(exec);
      onLearn?.({ key: text.slice(0, 80), topic: "voice_" + cmd.action_type, content: exec.reply || text, source: "voice" });
      if (exec.navigate) {
        setTimeout(() => navigate(exec.navigate), 600);
      }
    } catch {
      setResult({ ok: false, reply: "❌ " + t("scanError") });
    }
    setLoading(false);
  }

  function submitText(e) {
    e.preventDefault();
    runCommand(transcript);
  }

  return (
    <Card className="p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 bg-emerald-50 rounded-lg flex items-center justify-center"><Mic className="w-5 h-5 text-emerald-600" /></div>
        <h3 className="font-semibold text-stone-800">{t("voiceTitle")}</h3>
      </div>
      <div className="flex items-center gap-3">
        <button onClick={toggle} className={`w-14 h-14 rounded-full flex items-center justify-center text-white transition flex-shrink-0 ${listening ? "bg-red-500 animate-pulse" : "bg-emerald-600 hover:bg-emerald-700"}`}>
          {listening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
        </button>
        <form onSubmit={submitText} className="flex-1 flex gap-2">
          <input value={transcript} onChange={e => setTranscript(e.target.value)} placeholder={t("voicePlaceholder")} className="flex-1 px-3 py-2 border border-stone-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent" />
          <button type="submit" disabled={loading} className="px-3 py-2 bg-stone-800 text-white rounded-lg text-sm flex items-center gap-1 disabled:opacity-50">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>
      </div>
      {result && (
        <div className={`mt-4 p-4 rounded-lg text-sm leading-relaxed flex items-start gap-2 ${result.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
          {result.ok ? <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />}
          <div>
            <p>{result.reply}</p>
            {result.navigate && <p className="text-xs text-stone-500 mt-1">↗ يتم الانتقال الآن...</p>}
            {result.rows && result.rows.length > 0 && (
              <div className="mt-2 space-y-1">
                {result.rows.slice(0, 5).map((r, i) => (
                  <p key={i} className="text-xs text-stone-600">• {r.name || r.batch_code || r.parcel_number || r.id}</p>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      <p className="mt-3 text-xs text-stone-400">
        أمثلة: «زيد منتج اسمو محمد» / «وريني الدفعات» / «قلب على الدفعة MHJ01-01-001» / «سير لصفحة الجودة»
      </p>
    </Card>
  );
}