import React, { useState, useEffect } from "react";
import { Boxes, AlertTriangle, Trash2, X, Pencil, Thermometer, Warehouse, Droplets, Sprout } from "lucide-react";
import { PageHeader, Card, LoadingState, EmptyState } from "@/components/ui/shared";
import { useRole } from "@/lib/userRole";
import { canWrite } from "@/lib/roles";
import { offlineList, offlineCreate, offlineUpdate, offlineDelete } from "@/lib/offlineApi";

const EMPTY = {
  item_name: "", storage_type: "huile", batch_code: "", quantity_liters: "", quantity_kg: "",
  location: "", tank: "", capacity_liters: "", min_threshold: 100, expiry_date: "",
  storage_mode: "vrac", temperature: "", temp_min: "", temp_max: "", storage_duration_days: "",
  storage_conditions: "", ventilation: "جيدة", light_protection: false, oxygen_protection: false,
  olive_state: "جيدة", entry_date: "", exit_date: "", product_state: "جيد",
};

export default function InventoryManagement() {
  const role = useRole();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [tab, setTab] = useState("huile");

  useEffect(() => { load(); }, []);

  async function load() {
    try { setItems((await offlineList("Inventory")) || []); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  const writable = role ? canWrite(role, "/inventory-management") : false;

  function openAdd() { setEditId(null); setForm({ ...EMPTY, storage_type: tab }); setShowForm(true); }

  function openEdit(it) {
    setEditId(it.id);
    setForm({
      item_name: it.item_name || "", storage_type: it.storage_type || "huile", batch_code: it.batch_code || "",
      quantity_liters: String(it.quantity_liters ?? ""), quantity_kg: String(it.quantity_kg ?? ""),
      location: it.location || "", tank: it.tank || "", capacity_liters: String(it.capacity_liters ?? ""),
      min_threshold: String(it.min_threshold ?? 100), expiry_date: it.expiry_date ? it.expiry_date.slice(0, 10) : "",
      storage_mode: it.storage_mode || "vrac", temperature: String(it.temperature ?? ""),
      temp_min: String(it.temp_min ?? ""), temp_max: String(it.temp_max ?? ""),
      storage_duration_days: String(it.storage_duration_days ?? ""), storage_conditions: it.storage_conditions || "",
      ventilation: it.ventilation || "جيدة", light_protection: Boolean(it.light_protection),
      oxygen_protection: Boolean(it.oxygen_protection), olive_state: it.olive_state || "جيدة",
      entry_date: it.entry_date ? it.entry_date.slice(0, 10) : "", exit_date: it.exit_date ? it.exit_date.slice(0, 10) : "",
      product_state: it.product_state || "جيد",
    });
    setShowForm(true);
  }

  async function save(e) {
    e.preventDefault();
    const payload = {
      ...form,
      quantity_liters: Number(form.quantity_liters) || 0,
      quantity_kg: form.quantity_kg !== "" ? Number(form.quantity_kg) : undefined,
      capacity_liters: form.capacity_liters !== "" ? Number(form.capacity_liters) : undefined,
      min_threshold: Number(form.min_threshold) || 100,
      temperature: form.temperature !== "" ? Number(form.temperature) : undefined,
      temp_min: form.temp_min !== "" ? Number(form.temp_min) : undefined,
      temp_max: form.temp_max !== "" ? Number(form.temp_max) : undefined,
      storage_duration_days: form.storage_duration_days !== "" ? Number(form.storage_duration_days) : undefined,
    };
    if (editId) await offlineUpdate("Inventory", editId, payload);
    else await offlineCreate("Inventory", payload);
    setForm(EMPTY); setEditId(null); setShowForm(false); load();
  }

  async function remove(id) {
    if (!confirm("تأكيد حذف عنصر المخزون؟")) return;
    await offlineDelete("Inventory", id);
    load();
  }

  function tempAlert(it) {
    if (it.temperature == null) return null;
    if (it.temp_min != null && Number(it.temperature) < Number(it.temp_min)) return "الحرارة أقل من الحد الأدنى المحدد";
    if (it.temp_max != null && Number(it.temperature) > Number(it.temp_max)) return "الحرارة أعلى من الحد الأقصى المحدد";
    return null;
  }

  function getStatus(item) {
    const qty = item.storage_type === "olives" ? (item.quantity_kg || 0) : (item.quantity_liters || 0);
    const min = item.min_threshold || 0;
    if (qty <= 0) return { label: "نافد", cls: "bg-red-100 text-red-700 border-red-200" };
    if (qty <= min) return { label: "منخفض", cls: "bg-amber-100 text-amber-700 border-amber-200" };
    if (item.expiry_date) {
      const days = (new Date(item.expiry_date) - new Date()) / 86400000;
      if (days <= 0) return { label: "منتهي", cls: "bg-red-100 text-red-700 border-red-200" };
      if (days <= 30) return { label: "قارب الانتهاء", cls: "bg-orange-100 text-orange-700 border-orange-200" };
    }
    return { label: "متوفر", cls: "bg-emerald-100 text-emerald-700 border-emerald-200" };
  }

  if (loading) return <LoadingState />;
  const inputCls = "w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500";
  const filtered = items.filter(i => (i.storage_type || "huile") === tab);
  const alerts = filtered.filter(i => getStatus(i).label !== "متوفر" || tempAlert(i));
  const isOlives = form.storage_type === "olives";

  return (
    <div dir="rtl" className="p-8">
      <PageHeader title="إدارة المخزون والتخزين" subtitle="بطاقة تخزين للزيتون وبطاقة للزيت: الحرارة، المدة، التهوية، الحماية والتواريخ" actionLabel={writable ? "إضافة عنصر" : undefined} onAction={writable ? openAdd : undefined} icon={Boxes} />

      <div className="flex gap-2 mb-5">
        {[
          { code: "huile", label: "زيت الزيتون (المنتج النهائي PF)", icon: Droplets },
          { code: "olives", label: "الزيتون (المادة الأولية MP)", icon: Sprout },
        ].map(t => (
          <button key={t.code} onClick={() => setTab(t.code)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition ${tab === t.code ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-white text-stone-600 border-stone-200 hover:bg-stone-50"}`}>
            <t.icon className="w-4 h-4" /> {t.label}
            <span className="text-xs rounded-full px-1.5 border border-current/30">{items.filter(i => (i.storage_type || "huile") === t.code).length}</span>
          </button>
        ))}
      </div>

      {alerts.length > 0 && (
        <div className="mb-5 bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
          <p className="text-sm text-amber-800 font-medium">{alerts.length} تنبيه مخزون أو حرارة يتطلب انتباهك</p>
        </div>
      )}

      {showForm && (
        <Card className="p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-stone-700">{editId ? "تعديل عنصر مخزون" : "إضافة عنصر مخزون"} — {isOlives ? "الزيتون (MP)" : "الزيت (PF)"}</h3>
            <button onClick={() => setShowForm(false)}><X className="w-4 h-4 text-stone-400" /></button>
          </div>
          <form onSubmit={save} className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input required placeholder="اسم المنتج" value={form.item_name} onChange={e => setForm({ ...form, item_name: e.target.value })} className={inputCls} />
            <select value={form.storage_type} onChange={e => setForm({ ...form, storage_type: e.target.value })} className={inputCls}>
              <option value="huile">زيت الزيتون (PF)</option>
              <option value="olives">الزيتون (MP)</option>
            </select>
            <input placeholder="رقم دفعة الإنتاج" value={form.batch_code} onChange={e => setForm({ ...form, batch_code: e.target.value })} className={inputCls} />
            <input placeholder="الموقع" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} className={inputCls} />
            <input type="number" placeholder="حد التنبيه" value={form.min_threshold} onChange={e => setForm({ ...form, min_threshold: e.target.value })} className={inputCls} />
            <input type="date" value={form.expiry_date} onChange={e => setForm({ ...form, expiry_date: e.target.value })} className={inputCls} />

            {isOlives ? (
              <>
                <input type="number" step="0.1" placeholder="الكمية (كغ)" value={form.quantity_kg} onChange={e => setForm({ ...form, quantity_kg: e.target.value })} className={inputCls} />
                <select value={form.storage_mode} onChange={e => setForm({ ...form, storage_mode: e.target.value })} className={inputCls}>
                  <option value="vrac">سائب</option>
                  <option value="caisse">صناديق</option>
                  <option value="sachet">أكياس</option>
                </select>
                <select value={form.ventilation} onChange={e => setForm({ ...form, ventilation: e.target.value })} className={inputCls}>
                  <option value="جيدة">تهوية جيدة</option>
                  <option value="متوسطة">متوسطة</option>
                  <option value="ضعيفة">ضعيفة</option>
                </select>
                <select value={form.olive_state} onChange={e => setForm({ ...form, olive_state: e.target.value })} className={inputCls}>
                  <option value="جيدة">حالة الثمار: جيدة</option>
                  <option value="متوسطة">متوسطة</option>
                  <option value="متضررة">متضررة</option>
                </select>
                <div><label className="block text-[11px] text-stone-500 mb-1">تاريخ الاستلام</label><input type="date" value={form.entry_date} onChange={e => setForm({ ...form, entry_date: e.target.value })} className={inputCls} /></div>
                <input type="number" placeholder="مدة التخزين (أيام)" value={form.storage_duration_days} onChange={e => setForm({ ...form, storage_duration_days: e.target.value })} className={inputCls} />
              </>
            ) : (
              <>
                <input type="number" step="0.1" placeholder="الكمية (لتر)" value={form.quantity_liters} onChange={e => setForm({ ...form, quantity_liters: e.target.value })} className={inputCls} />
                <input placeholder="خزان التخزين" value={form.tank} onChange={e => setForm({ ...form, tank: e.target.value })} className={inputCls} />
                <input type="number" step="0.1" placeholder="سعة الخزان (لتر)" value={form.capacity_liters} onChange={e => setForm({ ...form, capacity_liters: e.target.value })} className={inputCls} />
                <label className="flex items-center gap-2 text-sm text-stone-700 px-1"><input type="checkbox" checked={form.light_protection} onChange={e => setForm({ ...form, light_protection: e.target.checked })} className="w-4 h-4 accent-emerald-600" /> الحماية من الضوء</label>
                <label className="flex items-center gap-2 text-sm text-stone-700 px-1"><input type="checkbox" checked={form.oxygen_protection} onChange={e => setForm({ ...form, oxygen_protection: e.target.checked })} className="w-4 h-4 accent-emerald-600" /> الحماية من الأكسجين</label>
                <div><label className="block text-[11px] text-stone-500 mb-1">تاريخ الدخول</label><input type="date" value={form.entry_date} onChange={e => setForm({ ...form, entry_date: e.target.value })} className={inputCls} /></div>
                <div><label className="block text-[11px] text-stone-500 mb-1">تاريخ الخروج</label><input type="date" value={form.exit_date} onChange={e => setForm({ ...form, exit_date: e.target.value })} className={inputCls} /></div>
              </>
            )}

            <input type="number" step="0.1" placeholder="درجة الحرارة (°م)" value={form.temperature} onChange={e => setForm({ ...form, temperature: e.target.value })} className={inputCls} />
            <input type="number" step="0.1" placeholder="الحد الأدنى للحرارة" value={form.temp_min} onChange={e => setForm({ ...form, temp_min: e.target.value })} className={inputCls} />
            <input type="number" step="0.1" placeholder="الحد الأقصى للحرارة" value={form.temp_max} onChange={e => setForm({ ...form, temp_max: e.target.value })} className={inputCls} />
            <input placeholder="ظروف الحفظ" value={form.storage_conditions} onChange={e => setForm({ ...form, storage_conditions: e.target.value })} className="md:col-span-3 w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
            <div className="md:col-span-3 flex gap-2">
              <button type="submit" className="px-5 py-2 bg-emerald-600 text-white text-sm rounded-lg hover:bg-emerald-700">{editId ? "تحديث" : "حفظ"}</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 bg-stone-100 text-stone-600 text-sm rounded-lg">إلغاء</button>
            </div>
          </form>
        </Card>
      )}

      {filtered.length === 0 ? (
        <EmptyState icon={Boxes} title="لا يوجد مخزون في هذا التصنيف" subtitle="أضف أول عنصر مخزون" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(it => {
            const s = getStatus(it);
            const ta = tempAlert(it);
            return (
              <Card key={it.id} className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="text-sm font-semibold text-stone-800">{it.item_name}</h3>
                    {it.batch_code && <p className="text-xs text-stone-400 mt-0.5">{it.batch_code}</p>}
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${s.cls}`}>{s.label}</span>
                </div>
                <div className="space-y-1.5 text-sm">
                  {it.storage_type === "olives" ? (
                    <div className="flex justify-between"><span className="text-stone-400">الكمية</span><span className="font-semibold text-stone-700">{(it.quantity_kg || 0).toLocaleString()} كغ</span></div>
                  ) : (
                    <div className="flex justify-between"><span className="text-stone-400">الكمية</span><span className="font-semibold text-stone-700">{(it.quantity_liters || 0).toLocaleString()} ل</span></div>
                  )}
                  <div className="flex justify-between"><span className="text-stone-400">حد التنبيه</span><span className="text-stone-600">{it.min_threshold || 0}</span></div>
                  {it.location && <div className="flex justify-between"><span className="text-stone-400">الموقع</span><span className="text-stone-600">{it.location}</span></div>}
                  {it.tank && <div className="flex justify-between"><span className="text-stone-400">الخزان</span><span className="text-stone-600">{it.tank}{it.capacity_liters ? ` / ${it.capacity_liters} ل` : ""}</span></div>}
                  {it.expiry_date && <div className="flex justify-between"><span className="text-stone-400">الانتهاء</span><span className="text-stone-600">{it.expiry_date}</span></div>}
                </div>
                <div className="mt-3 pt-3 border-t border-stone-100 space-y-1 text-xs text-stone-500">
                  <p className="flex items-center gap-1.5"><Warehouse className="w-3.5 h-3.5" /> {it.storage_type === "olives" ? `زيتون · ${it.storage_mode || "—"} · ${it.ventilation || "—"}` : `زيت · ${it.storage_mode || "vrac"}`}</p>
                  {it.temperature != null && <p className="flex items-center gap-1.5"><Thermometer className="w-3.5 h-3.5" /> {it.temperature}°م {it.storage_duration_days ? `· ${it.storage_duration_days} يوم` : ""}</p>}
                  {it.storage_type === "huile" && <p>الضوء: {it.light_protection ? "محمي" : "غير محمي"} · الأكسجين: {it.oxygen_protection ? "محمي" : "غير محمي"}</p>}
                  {(it.entry_date || it.exit_date) && <p>دخول: {it.entry_date || "—"} · خروج: {it.exit_date || "—"}</p>}
                  {it.storage_conditions && <p className="text-stone-400">{it.storage_conditions}</p>}
                  {ta && <p className="text-red-600 font-medium">⚠ {ta}</p>}
                </div>
                {writable && (
                  <div className="mt-3 flex items-center gap-3">
                    <button onClick={() => openEdit(it)} className="text-xs text-emerald-600 hover:text-emerald-700 flex items-center gap-1"><Pencil className="w-3 h-3" /> تعديل</button>
                    <button onClick={() => remove(it.id)} className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1"><Trash2 className="w-3 h-3" /> حذف</button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}