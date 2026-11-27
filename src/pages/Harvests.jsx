import React, { useState, useEffect } from "react";
import { Sprout, Plus, Trash2, Pencil, X, Calculator } from "lucide-react";
import { PageHeader, Card, LoadingState, EmptyState, Badge } from "@/components/ui/shared";
import SmartFill from "@/components/SmartFill";
import MaturityGauge from "@/components/MaturityGauge";
import { useRole } from "@/lib/userRole";
import { canWrite } from "@/lib/roles";
import { offlineList, offlineCreate, offlineUpdate, offlineDelete } from "@/lib/offlineApi";

const EMPTY = {
  parcel_id: "", harvest_date: "", campaign: "", method: "يدوي", volume_kg: "", estimated_volume_kg: "",
  delivered_volume_kg: "", crates_count: "", maturity_index: "",
  maturity_green: "", maturity_red: "", maturity_black: "",
  maturity_green_kg: "", maturity_red_kg: "", maturity_black_kg: "",
  operator: "", storage_conditions: "",
};

export default function Harvests() {
  const role = useRole();
  const [loading, setLoading] = useState(true);
  const [harvests, setHarvests] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(EMPTY);

  useEffect(() => { load(); }, []);

  async function load() {
    try {
      const [data, parcelData] = await Promise.all([offlineList("Harvest"), offlineList("Parcel")]);
      setHarvests(data || []);
      setParcels(parcelData || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }

  const writable = role ? canWrite(role, "/harvests") : false;

  function openAdd() { setEditId(null); setForm(EMPTY); setShowForm(true); }

  function openEdit(h) {
    setEditId(h.id);
    setForm({
      parcel_id: h.parcel_id || "",
      harvest_date: h.harvest_date ? h.harvest_date.slice(0, 10) : "",
      campaign: h.campaign || "",
      method: h.method || "يدوي",
      volume_kg: String(h.volume_kg ?? ""),
      estimated_volume_kg: String(h.estimated_volume_kg ?? ""),
      delivered_volume_kg: String(h.delivered_volume_kg ?? ""),
      crates_count: String(h.crates_count ?? ""),
      maturity_index: String(h.maturity_index ?? ""),
      maturity_green: String(h.maturity_green ?? ""),
      maturity_red: String(h.maturity_red ?? ""),
      maturity_black: String(h.maturity_black ?? ""),
      maturity_green_kg: String(h.maturity_green_kg ?? ""),
      maturity_red_kg: String(h.maturity_red_kg ?? ""),
      maturity_black_kg: String(h.maturity_black_kg ?? ""),
      operator: h.operator || "",
      storage_conditions: h.storage_conditions || "",
    });
    setShowForm(true);
  }

  function calcMaturityFromKg() {
    const g = Number(form.maturity_green_kg) || 0;
    const r = Number(form.maturity_red_kg) || 0;
    const b = Number(form.maturity_black_kg) || 0;
    const total = g + r + b;
    if (total <= 0) return;
    const pg = Math.round((g / total) * 100);
    const pr = Math.round((r / total) * 100);
    setForm(prev => ({ ...prev, maturity_green: String(pg), maturity_red: String(pr), maturity_black: String(100 - pg - pr) }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const mg = parseFloat(form.maturity_green) || 0;
    const mr = parseFloat(form.maturity_red) || 0;
    const mb = parseFloat(form.maturity_black) || 0;
    const mTotal = mg + mr + mb;
    if (mTotal > 0 && Math.abs(mTotal - 100) > 0.5) {
      alert("مجموع تركيبة النضج يجب أن يساوي 100%.");
      return;
    }
    const parcel = parcels.find(p => p.id === form.parcel_id);
    const harvestDate = new Date(form.harvest_date);
    const dd = String(harvestDate.getDate()).padStart(2, "0");
    const mm = String(harvestDate.getMonth() + 1).padStart(2, "0");
    const harvestCode = `Z01A0${parcel?.parcel_number || "00"}${dd}${mm}`;
    const payload = {
      ...form,
      volume_kg: parseFloat(form.volume_kg) || 0,
      estimated_volume_kg: parseFloat(form.estimated_volume_kg) || 0,
      delivered_volume_kg: parseFloat(form.delivered_volume_kg) || 0,
      crates_count: parseInt(form.crates_count) || 0,
      maturity_index: parseFloat(form.maturity_index) || 0,
      maturity_green: mg, maturity_red: mr, maturity_black: mb,
      maturity_green_kg: parseFloat(form.maturity_green_kg) || 0,
      maturity_red_kg: parseFloat(form.maturity_red_kg) || 0,
      maturity_black_kg: parseFloat(form.maturity_black_kg) || 0,
      harvest_code: harvestCode,
      parcel_number: parcel?.parcel_number || "",
      producer_name: parcel?.producer_name || "",
    };
    if (editId) await offlineUpdate("Harvest", editId, payload);
    else await offlineCreate("Harvest", payload);
    setForm(EMPTY); setEditId(null); setShowForm(false); load();
  }

  async function remove(id) {
    if (!confirm("تأكيد حذف عملية الجني؟")) return;
    await offlineDelete("Harvest", id);
    load();
  }

  if (loading) return <LoadingState />;
  const inputCls = "w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500";

  return (
    <div dir="rtl" className="p-8">
      <PageHeader title="جني الزيتون" subtitle="تقديرات، قياسات، صناديق، موسم فلاحي وتركيبة نضج الثمار" actionLabel={writable ? "إضافة جني" : undefined} onAction={writable ? openAdd : undefined} icon={Plus} />

      {showForm && (
        <Card className="p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-stone-700">{editId ? "تعديل جني" : "إضافة جني"}</h3>
            <button onClick={() => setShowForm(false)}><X className="w-4 h-4 text-stone-400" /></button>
          </div>
          <SmartFill
            entityName="جني زيتون"
            fields={[
              { key: "harvest_date", label: "تاريخ الجني (YYYY-MM-DD)", type: "text" },
              { key: "campaign", label: "الموسم الفلاحي", type: "text" },
              { key: "volume_kg", label: "الكمية المقاسة (كغ)", type: "number" },
              { key: "estimated_volume_kg", label: "الكمية المقدّرة (كغ)", type: "number" },
              { key: "delivered_volume_kg", label: "الكمية المسلّمة للمعصرة (كغ)", type: "number" },
              { key: "crates_count", label: "عدد الصناديق", type: "number" },
              { key: "maturity_index", label: "مؤشر النضج", type: "number" },
              { key: "maturity_green", label: "نسبة الثمار الخضراء (%)", type: "number" },
              { key: "maturity_red", label: "نسبة الثمار المتغيرة اللون (%)", type: "number" },
              { key: "maturity_black", label: "نسبة الثمار السوداء (%)", type: "number" },
              { key: "method", label: "طريقة الجني", type: "text", options: ["يدوي", "ميكانيكي", "تساقط"] },
              { key: "operator", label: "المشغّل", type: "text" },
              { key: "storage_conditions", label: "ظروف التخزين", type: "text" },
            ]}
            onFill={data => setForm(prev => ({ ...prev, ...data }))}
          />
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">القطعة الأرضية *</label>
              <select required value={form.parcel_id} onChange={e => setForm({ ...form, parcel_id: e.target.value })} className={inputCls}>
                <option value="">اختر القطعة</option>
                {parcels.map(p => <option key={p.id} value={p.id}>{p.producer_name} — قطعة #{p.parcel_number}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">تاريخ الجني *</label>
              <input type="date" required value={form.harvest_date} onChange={e => setForm({ ...form, harvest_date: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">الموسم الفلاحي</label>
              <input type="text" placeholder="2026/2027" value={form.campaign} onChange={e => setForm({ ...form, campaign: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">الكمية المقاسة (كغ) *</label>
              <input type="number" required value={form.volume_kg} onChange={e => setForm({ ...form, volume_kg: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">الكمية المقدّرة قبل الجني (كغ)</label>
              <input type="number" value={form.estimated_volume_kg} onChange={e => setForm({ ...form, estimated_volume_kg: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">الكمية المسلّمة للمعصرة (كغ)</label>
              <input type="number" value={form.delivered_volume_kg} onChange={e => setForm({ ...form, delivered_volume_kg: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">عدد الصناديق</label>
              <input type="number" value={form.crates_count} onChange={e => setForm({ ...form, crates_count: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">طريقة الجني</label>
              <select value={form.method} onChange={e => setForm({ ...form, method: e.target.value })} className={inputCls}>
                <option value="يدوي">يدوي</option>
                <option value="ميكانيكي">ميكانيكي</option>
                <option value="تساقط">تساقط</option>
              </select>
            </div>

            <div className="md:col-span-2 bg-lime-50/40 border border-lime-100 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-stone-700">تركيبة نضج الثمار</label>
                <button type="button" onClick={calcMaturityFromKg} className="inline-flex items-center gap-1 text-xs text-emerald-700 hover:underline">
                  <Calculator className="w-3.5 h-3.5" /> احسب النسب من الكميات
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2 mb-2">
                <input type="number" min="0" placeholder="وزن الأخضر (كغ)" value={form.maturity_green_kg} onChange={e => setForm({ ...form, maturity_green_kg: e.target.value })} className={inputCls} />
                <input type="number" min="0" placeholder="وزن المتغير (كغ)" value={form.maturity_red_kg} onChange={e => setForm({ ...form, maturity_red_kg: e.target.value })} className={inputCls} />
                <input type="number" min="0" placeholder="وزن الأسود (كغ)" value={form.maturity_black_kg} onChange={e => setForm({ ...form, maturity_black_kg: e.target.value })} className={inputCls} />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-green-600" /><input type="number" min="0" max="100" placeholder="أخضر %" value={form.maturity_green} onChange={e => setForm({ ...form, maturity_green: e.target.value })} className={inputCls} /></div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-red-600" /><input type="number" min="0" max="100" placeholder="متغير %" value={form.maturity_red} onChange={e => setForm({ ...form, maturity_red: e.target.value })} className={inputCls} /></div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-stone-900" /><input type="number" min="0" max="100" placeholder="أسود %" value={form.maturity_black} onChange={e => setForm({ ...form, maturity_black: e.target.value })} className={inputCls} /></div>
              </div>
              <div className="mt-3">
                <MaturityGauge green={form.maturity_green} red={form.maturity_red} black={form.maturity_black} size={76} showTotal />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">المشغّل</label>
              <input type="text" value={form.operator} onChange={e => setForm({ ...form, operator: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">ظروف التخزين</label>
              <input type="text" value={form.storage_conditions} onChange={e => setForm({ ...form, storage_conditions: e.target.value })} className={inputCls} />
            </div>
            <div className="md:col-span-2 flex gap-2">
              <button type="submit" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg">{editId ? "تحديث" : "حفظ"}</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-sm font-medium rounded-lg">إلغاء</button>
            </div>
          </form>
        </Card>
      )}

      {harvests.length === 0 ? (
        <EmptyState icon={Sprout} title="لا توجد عمليات جني" subtitle="ابدأ بتسجيل أول عملية جني" />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 border-b border-stone-200">
                <tr>
                  <th className="text-right px-4 py-3 font-medium text-stone-600">رمز الجني</th>
                  <th className="text-right px-4 py-3 font-medium text-stone-600">المنتج</th>
                  <th className="text-right px-4 py-3 font-medium text-stone-600">الموسم</th>
                  <th className="text-right px-4 py-3 font-medium text-stone-600">التاريخ</th>
                  <th className="text-right px-4 py-3 font-medium text-stone-600">مقاسة / مقدّرة</th>
                  <th className="text-right px-4 py-3 font-medium text-stone-600">صناديق</th>
                  <th className="text-right px-4 py-3 font-medium text-stone-600">الطريقة</th>
                  <th className="text-right px-4 py-3 font-medium text-stone-600">النضج</th>
                  <th className="text-right px-4 py-3 font-medium text-stone-600">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {harvests.map((h) => (
                  <tr key={h.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3 font-mono text-xs text-stone-700">{h.harvest_code || "—"}</td>
                    <td className="px-4 py-3 text-stone-700">{h.producer_name || "—"}</td>
                    <td className="px-4 py-3 text-stone-500">{h.campaign || "—"}</td>
                    <td className="px-4 py-3 text-stone-500">{h.harvest_date ? new Date(h.harvest_date).toLocaleDateString("ar-MA") : "—"}</td>
                    <td className="px-4 py-3 text-stone-700">{h.volume_kg || 0} / {h.estimated_volume_kg || 0} كغ</td>
                    <td className="px-4 py-3 text-stone-600">{h.crates_count || 0}</td>
                    <td className="px-4 py-3"><Badge className="text-stone-600 bg-stone-50 border-stone-200">{h.method}</Badge></td>
                    <td className="px-4 py-3"><MaturityGauge green={h.maturity_green} red={h.maturity_red} black={h.maturity_black} size={38} compact /></td>
                    <td className="px-4 py-3">
                      {writable && (
                        <div className="flex gap-2">
                          <button onClick={() => openEdit(h)} className="text-stone-400 hover:text-emerald-600"><Pencil className="w-4 h-4" /></button>
                          <button onClick={() => remove(h.id)} className="text-stone-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}