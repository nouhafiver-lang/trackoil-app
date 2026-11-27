import React, { useState, useRef } from "react";
import { appClient } from "@/api/appClient";
import { Sparkles, Mic, Loader2 } from "lucide-react";

// مساعد ذكي: يحوّل النص أو الصوت إلى بيانات منظمة ويملأ حقول النموذج أوتوماتيكياً.
// props: entityName (وصف الكيان), fields [{key,label,type:"text"|"number",options?[]}], onFill(data)
export default function SmartFill({ entityName, fields, onFill }) {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const recRef = useRef(null);

  function buildSchema() {
    const props = {};
    fields.forEach(f => {
      props[f.key] = f.type === "number" ? { type: "number" } : { type: "string" };
    });
    return { type: "object", properties: props };
  }

  async function run(text) {
    const query = (text ?? input).trim();
    if (!query) return;
    setBusy(true);
    try {
      const fieldList = fields.map(f => {
        let line = `- ${f.key} (${f.label})`;
        if (f.options) line += ` — القيم الممكنة: ${f.options.join(" / ")}`;
        line += ` — النوع: ${f.type}`;
        return line;
      }).join("\n");
      const prompt = `أنت مساعد ذكي في منصة TrackOil لتتبع زيت الزيتون. استخرج بيانات "${entityName}" من النص المُدخل (دارجة مغربية أو عربية أو فرنسية) واملأ الحقول بدقة. إذا لم تجد قيمة، اتركها null. أرجع JSON فقط مطابقاً للمخطط، بمفاتيح بالإنجليزية كما هي.\n\nالحقول:\n${fieldList}\n\nالنص: "${query}"`;
      const res = await appClient.integrations.Core.InvokeLLM({ prompt, response_json_schema: buildSchema() });
      const data = {};
      Object.keys(res || {}).forEach(k => {
        const f = fields.find(x => x.key === k);
        if (!f) return;
        const val = res[k];
        if (val == null || val === "") return;
        data[k] = f.type === "number" ? String(val) : val;
      });
      onFill(data);
      setInput("");
    } catch (e) {
      console.error(e);
      alert("تعذر استخراج البيانات. حاول إعادة الصياغة.");
    } finally { setBusy(false); }
  }

  function toggleVoice() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert("التعرف الصوتي غير مدعوم في هذا المتصفح"); return; }
    if (listening) { recRef.current?.stop(); return; }
    const rec = new SR();
    rec.lang = "ar-MA";
    rec.interimResults = false;
    rec.onresult = (e) => {
      const text = e.results[0][0].transcript;
      setInput(text);
      setListening(false);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
  }

  return (
    <div className="bg-emerald-50/60 border border-emerald-100 rounded-lg p-3 mb-4">
      <div className="flex items-center gap-2 mb-2">
        <Sparkles className="w-4 h-4 text-emerald-600" />
        <span className="text-xs font-medium text-emerald-700">مساعد ذكي — اكتب أو تكلم بالدارجة وكيملأ الحقول أوتوماتيك</span>
      </div>
      <div className="flex gap-2">
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="مثال: فلان من منطقة مكناس، الهاتف 0612345678، 5 هكتار زيتون بيشولتين..."
          rows={2}
          className="flex-1 px-3 py-2 border border-stone-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 resize-none"
        />
        <div className="flex flex-col gap-2">
          <button type="button" onClick={toggleVoice} className={`p-2.5 rounded-lg border ${listening ? "bg-red-50 border-red-200 text-red-500 animate-pulse" : "bg-white border-stone-200 text-stone-500 hover:text-emerald-600"}`}>
            <Mic className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => run()} disabled={busy} className="px-3 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm rounded-lg flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            املأ
          </button>
        </div>
      </div>
    </div>
  );
}