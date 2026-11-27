import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { FlaskConical, Plus, Trash2, X, Pencil, ShieldCheck, AlertTriangle } from "lucide-react";
import { PageHeader, Card, LoadingState, EmptyState, Badge } from "@/components/ui/shared";
import { classifyOil, gradeColor as oilGradeColor, OIL_CLASSIFICATION_NOTE, OIL_CATEGORIES } from "@/lib/oilClassification";
import SmartFill from "@/components/SmartFill";
import LabDocScanner from "@/components/LabDocScanner";
import DocumentsUploader from "@/components/DocumentsUploader";
import { useRole } from "@/lib/userRole";
import { canWrite } from "@/lib/roles";
import { offlineList, offlineCreate, offlineUpdate, offlineDelete } from "@/lib/offlineApi";

const EMPTY = {
  batch_id: "", acidity: "", peroxide: "", k232: "", k270: "", delta_k: "", polyphenols: "", moisture: "",
  organoleptic_score: "", contaminants_flag: false, sensory_defect: "none", lab_name: "", analysis_date: "", documents: [],
};

const numOr = (v) => (v === "" || v == null ? undefined : Number(v));

export default function Analysis() {
  const role = useRole();
  const [loading, setLoading] = useState(true);
  const [analyses, setAnalyses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(EMPTY);

  useEffect(() => { load(); }, []);

  async function load() {
    try {
      const [data, batchData] = await Promise.all([offlineList("LabAnalysis"), offlineList("Batch")]);
      setAnalyses(data || []);
      setBatches(batchData || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }

  const writable = role ? canWrite(role, "/analysis") : false;

  function openAdd() { setEditId(null); setForm(EMPTY); setShowForm(true); }
  function openEdit(a) {
    setEditId(a.id);
    setForm({
      batch_id: a.batch_id || "", acidity: String(a.acidity ?? ""), peroxide: String(a.peroxide ?? ""),
      k232: String(a.k232 ?? ""), k270: String(a.k270 ?? ""), delta_k: String(a.delta_k ?? ""),
      polyphenols: String(a.polyphenols ?? ""), moisture: String(a.moisture ?? ""),
      organoleptic_score: String(a.organoleptic_score ?? ""), contaminants_flag: Boolean(a.contaminants_flag),
      sensory_defect: a.sensory_defect || "none", lab_name: a.lab_name || "",
      analysis_date: a.analysis_date ? String(a.analysis_date).slice(0, 10) : "",
      documents: Array.isArray(a.documents) ? a.documents : [],
    });
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const batch = batches.find(b => b.id === form.batch_id);
    const base = {
      ...form,
      batch_code: batch?.batch_code || "",
      acidity: numOr(form.acidity), peroxide: numOr(form.peroxide),
      k232: numOr(form.k232), k270: numOr(form.k270), delta_k: numOr(form.delta_k),
      polyphenols: numOr(form.polyphenols), moisture: numOr(form.moisture),
      organoleptic_score: numOr(form.organoleptic_score),
      analysis_date: form.analysis_date || new Date().toISOString().slice(0, 10),
    };
    const cls = classifyOil(base);
    const payload = {
      ...base,
      classification: cls?.grade === "Extra vierge" ? "extra_vierge" : cls?.grade === "Vierge" ? "vierge" : cls?.grade === "Lampante" ? "lampante" : "incomplete",
      conformity_status: cls ? (cls.grade === "Lampante" ? "non_conforme" : "conforme") : "a_verifier",
    };
    if (editId) await offlineUpdate("LabAnalysis", editId, payload);
    else await offlineCreate("LabAnalysis", payload);
    setForm(EMPTY); setEditId(null); setShowForm(false); load();
  }

  async function remove(id) {
    if (!confirm("تأكيد حذف التحليل؟")) return;
    await offlineDelete("LabAnalysis", id);
    load();
  }

  if (loading) return <LoadingState />;
  const inputCls = "w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500";
  const preview = classifyOil(form);

  return (
    <div dir="rtl" className="p-8">
      <PageHeader title="التحليل الفيزيائي والكيميائي" subtitle="الحموضة، البيروكسيد، K232 / K270 / ΔK، التحليل الحسي والتصنيف" actionLabel={writable ? "إضافة تحليل" : undefined} onAction={writable ? openAdd : undefined} icon={Plus} />

      {showForm && (
        <Card className="p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-stone-700">{editId ? "تعديل تحليل" : "إضافة تحليل"}</h3>
            <button onClick={() => setShowForm(false)}><X className="w-4 h-4 text-stone-400" /></button>
          </div>
          <LabDocScanner onExtract={data => setForm(prev => ({
            ...prev,
            acidity: data.acidity != null ? String(data.acidity) : prev.acidity,
            peroxide: data.peroxide != null ? String(data.peroxide) : prev.peroxide,
            k232: data.k232 != null ? String(data.k232) : prev.k232,
            k270: data.k270 != null ? String(data.k270) : prev.k270,
            delta_k: data.delta_k != null ? String(data.delta_k) : prev.delta_k,
            polyphenols: data.polyphenols != null ? String(data.polyphenols) : prev.polyphenols,
            moisture: data.moisture != null ? String(data.moisture) : prev.moisture,
            organoleptic_score: data.organoleptic_score != null ? String(data.organoleptic_score) : prev.organoleptic_score,
            sensory_defect: ["none", "light", "heavy"].includes(data.sensory_defect) ? data.sensory_defect : prev.sensory_defect,
            contaminants_flag: typeof data.contaminants_flag === "boolean" ? data.contaminants_flag : prev.contaminants_flag,
            lab_name: data.lab_name || prev.lab_name,
            analysis_date: data.analysis_date ? String(data.analysis_date).slice(0, 10) : prev.analysis_date,
          }))} />
          <SmartFill entityName="تحليل مخبري لزيت الزيتون" fields={[
            { key: "acidity", label: "الحموضة الحرة (%)", type: "number" },
            { key: "peroxide", label: "مؤشر البيروكسيد", type: "number" },
            { key: "k232", label: "K232", type: "number" },
            { key: "k270", label: "K270", type: "number" },
            { key: "delta_k", label: "ΔK", type: "number" },
            { key: "polyphenols", label: "البوليفينولات", type: "number" },
            { key: "moisture", label: "الرطوبة (%)", type: "number" },
            { key: "organoleptic_score", label: "النتيجة الحسية", type: "number" },
            { key: "sensory_defect", label: "العيوب الحسية", type: "text", options: ["none", "light", "heavy"] },
            { key: "lab_name", label: "المختبر", type: "text" },
            { key: "analysis_date", label: "تاريخ التحليل", type: "text" },
          ]} onFill={data => setForm(prev => ({ ...prev, ...data }))} />

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <select required value={form.batch_id} onChange={e => setForm({ ...form, batch_id: e.target.value })} className={`${inputCls} md:col-span-2`}>
              <option value="">اختر دفعة الإنتاج *</option>
              {batches.map(b => <option key={b.id} value={b.id}>{b.batch_code}</option>)}
            </select>
            <input type="date" value={form.analysis_date} onChange={e => setForm({ ...form, analysis_date: e.target.value })} className={inputCls} />
            <input placeholder="المختبر" value={form.lab_name} onChange={e => setForm({ ...form, lab_name: e.target.value })} className={inputCls} />
            <input type="number" step="0.01" placeholder="الحموضة (%)" value={form.acidity} onChange={e => setForm({ ...form, acidity: e.target.value })} className={inputCls} />
            <input type="number" step="0.1" placeholder="البيروكسيد" value={form.peroxide} onChange={e => setForm({ ...form, peroxide: e.target.value })} className={inputCls} />
            <input type="number" step="0.01" placeholder="K232" value={form.k232} onChange={e => setForm({ ...form, k232: e.target.value })} className={inputCls} />
            <input type="number" step="0.01" placeholder="K270" value={form.k270} onChange={e => setForm({ ...form, k270: e.target.value })} className={inputCls} />
            <input type="number" step="0.001" placeholder="ΔK" value={form.delta_k} onChange={e => setForm({ ...form, delta_k: e.target.value })} className={inputCls} />
            <input type="number" placeholder="البوليفينولات (mg/kg)" value={form.polyphenols} onChange={e => setForm({ ...form, polyphenols: e.target.value })} className={inputCls} />
            <input type="number" step="0.1" placeholder="الرطوبة (%)" value={form.moisture} onChange={e => setForm({ ...form, moisture: e.target.value })} className={inputCls} />
            <input type="number" step="0.1" placeholder="النتيجة الحسية (0-10)" value={form.organoleptic_score} onChange={e => setForm({ ...form, organoleptic_score: e.target.value })} className={inputCls} />
            <select value={form.sensory_defect} onChange={e => setForm({ ...form, sensory_defect: e.target.value })} className={inputCls}>
              <option value="none">عيوب حسية: لا شيء</option>
              <option value="light">عيب خفيف</option>
              <option value="heavy">عيب مهم</option>
            </select>
            <label className="flex items-center gap-2 text-sm text-stone-700 px-2">
              <input type="checkbox" checked={form.contaminants_flag} onChange={e => setForm({ ...form, contaminants_flag: e.target.checked })} className="w-4 h-4 accent-emerald-600" /> وجود ملوثات
            </label>
            <div className="md:col-span-4">
              <p className="text-xs text-stone-500 mb-1">الوثائق المرفقة (نشرة التحليل، شهادة المراقبة)</p>
              <DocumentsUploader documents={form.documents} onChange={docs => setForm({ ...form, documents: docs })} />
            </div>
            <div className="md:col-span-4 flex items-center gap-3 pt-1">
              <button type="submit" className="px-5 py-2 bg-emerald-600 text-white text-sm rounded-lg hover:bg-emerald-700">{editId ? "تحديث" : "حفظ"}</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 bg-stone-100 text-stone-600 text-sm rounded-lg">إلغاء</button>
              {preview ? (
                <Badge className={oilGradeColor(preview.grade)}>{preview.grade_ar} — {preview.grade}</Badge>
              ) : (
                <span className="text-xs text-amber-700">أدخل الحموضة والبيروكسيد وK232 وK270 لتصنيف مؤكد.</span>
              )}
            </div>
          </form>
        </Card>
      )}

      <div className="mb-4 text-xs text-stone-500 bg-emerald-50 border border-emerald-100 p-3 rounded-lg flex items-start gap-2">
        <FlaskConical className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
        <span>{OIL_CLASSIFICATION_NOTE}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
        {OIL_CATEGORIES.map(c => (
          <Card key={c.grade} className="p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-stone-800">{c.ar}</h3>
              <Badge className={oilGradeColor(c.grade)}>{c.grade}</Badge>
            </div>
            <p className="text-xs text-stone-500 leading-relaxed">{c.criteria}</p>
            <p className="text-xs text-stone-400 mt-2">{c.conformity}</p>
          </Card>
        ))}
      </div>

      {analyses.length === 0 ? (
        <EmptyState icon={FlaskConical} title="لا توجد تحاليل" subtitle="ابدأ بإضافة أول تحليل" />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 border-b border-stone-200">
                <tr>
                  <th className="text-right px-3 py-3 font-medium text-stone-600">دفعة الإنتاج</th>
                  <th className="text-right px-3 py-3 font-medium text-stone-600">الحموضة</th>
                  <th className="text-right px-3 py-3 font-medium text-stone-600">البيروكسيد</th>
                  <th className="text-right px-3 py-3 font-medium text-stone-600">K232</th>
                  <th className="text-right px-3 py-3 font-medium text-stone-600">K270</th>
                  <th className="text-right px-3 py-3 font-medium text-stone-600">ΔK</th>
                  <th className="text-right px-3 py-3 font-medium text-stone-600">التصنيف</th>
                  <th className="text-right px-3 py-3 font-medium text-stone-600">المطابقة</th>
                  <th className="text-right px-3 py-3 font-medium text-stone-600">التاريخ</th>
                  <th className="text-right px-3 py-3 font-medium text-stone-600">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {analyses.map(a => {
                  const c = classifyOil(a);
                  return (
                    <tr key={a.id} className="hover:bg-stone-50">
                      <td className="px-3 py-3"><Link to={`/batches/${a.batch_id}`} className="font-mono text-xs text-emerald-600 hover:underline">{a.batch_code || "—"}</Link></td>
                      <td className="px-3 py-3 text-stone-700">{a.acidity ?? "—"}%</td>
                      <td className="px-3 py-3 text-stone-700">{a.peroxide ?? "—"}</td>
                      <td className="px-3 py-3 text-stone-700">{a.k232 ?? "—"}</td>
                      <td className="px-3 py-3 text-stone-700">{a.k270 ?? "—"}</td>
                      <td className="px-3 py-3 text-stone-700">{a.delta_k ?? "—"}</td>
                      <td className="px-3 py-3">
                        {c ? <Badge className={oilGradeColor(c.grade)}>{c.grade_ar}</Badge> : <Badge className="text-amber-700 bg-amber-50 border-amber-200">بيانات غير مكتملة</Badge>}
                      </td>
                      <td className="px-3 py-3">
                        {c ? (
                          c.consumable ? <span className="text-emerald-600 flex items-center gap-1 text-xs"><ShieldCheck className="w-3.5 h-3.5" /> مطابق</span> : <span className="text-red-600 flex items-center gap-1 text-xs"><AlertTriangle className="w-3.5 h-3.5" /> غير مطابق</span>
                        ) : <span className="text-stone-400 text-xs">قيد التحقق</span>}
                      </td>
                      <td className="px-3 py-3 text-stone-500">{a.analysis_date ? new Date(a.analysis_date).toLocaleDateString("ar-MA") : "—"}</td>
                      <td className="px-3 py-3">
                        {writable && (
                          <div className="flex gap-2">
                            <button onClick={() => openEdit(a)} className="text-stone-400 hover:text-emerald-600"><Pencil className="w-4 h-4" /></button>
                            <button onClick={() => remove(a.id)} className="text-stone-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}