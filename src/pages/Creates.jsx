import React, { useState, useEffect } from "react";
import { appClient } from "@/api/appClient";
import { Box, Plus, X, Pencil, Trash2, History } from "lucide-react";
import { PageHeader, Card, LoadingState, EmptyState, Badge } from "@/components/ui/shared";
import Crate3D from "@/components/Crate3d";
import { useRole } from "@/lib/userRole";
import { canWrite } from "@/lib/roles";
import { offlineList, offlineCreate, offlineUpdate, offlineDelete } from "@/lib/offlineApi";

const EMPTY = {
  crate_code: "", harvest_id: "", capacity_kg: "", fill_percentage: "", weight_kg: "",
  olive_type: "vert", packaging_mode: "caisse", status: "pleine", location: "",
};

const statusColors = {
  pleine: "text-emerald-600 bg-emerald-50 border-emerald-200",
  partielle: "text-amber-600 bg-amber-50 border-amber-200",
  vide: "text-stone-500 bg-stone-50 border-stone-200",
  en_transit: "text-blue-600 bg-blue-50 border-blue-200",
};
const statusLabels = { pleine: "ممتلئ", partielle: "جزئي", vide: "فارغ", en_transit: "في النقل" };

export default function Crates() {
  const role = useRole();
  const [loading, setLoading] = useState(true);
  const [crates, setCrates] = useState([]);
  const [harvests, setHarvests] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [detail, setDetail] = useState(null);
  const [movements, setMovements] = useState([]);

  useEffect(() => { load(); }, []);

  async function load() {
    try {
      const [c, h] = await Promise.all([offlineList("Crate"), offlineList("Harvest")]);
      setCrates(c || []);
      setHarvests(h || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  const writable = role ? canWrite(role, "/crates") : false;

  function openAdd() { setEditId(null); setForm(EMPTY); setShowForm(true); }
  function openEdit(c) {
    setEditId(c.id);
    setForm({
      crate_code: c.crate_code || "", harvest_id: c.harvest_id || "",
      capacity_kg: String(c.capacity_kg ?? ""), fill_percentage: String(c.fill_percentage ?? ""),
      weight_kg: String(c.weight_kg ?? ""), olive_type: c.olive_type || "vert",
      packaging_mode: c.packaging_mode || "caisse", status: c.status || "pleine", location: c.location || "",
    });
    setShowForm(true);
  }

  async function submit(e) {
    e.preventDefault();
    const harvest = harvests.find(h => h.id === form.harvest_id);
    const payload = {
      ...form,
      capacity_kg: Number(form.capacity_kg) || 0,
      fill_percentage: Number(form.fill_percentage) || 0,
      weight_kg: Number(form.weight_kg) || 0,
      harvest_code: harvest?.harvest_code || "",
      producer_name: harvest?.producer_name || "",
      parcel_number: harvest?.parcel_number || "",
      harvest_date: harvest?.harvest_date ? String(harvest.harvest_date).slice(0, 10) : "",
      lot_number: harvest?.harvest_code || form.crate_code,
    };
    const saved = editId ? await offlineUpdate("Crate", editId, payload) : await offlineCreate("Crate", payload);
    if (navigator.onLine) {
      try {
        await appClient.entities.CrateMovement.create({
          crate_id: saved?.id || editId || "", crate_code: payload.crate_code,
          action: editId ? "fill" : "create", fill_percentage: payload.fill_percentage,
          weight_kg: payload.weight_kg, note: "", at: new Date().toISOString(),
        });
      } catch (_) { /* journal best-effort */ }
    }
    setForm(EMPTY); setEditId(null); setShowForm(false); load();
  }

  async function remove(id) {
    if (!confirm("تأكيد حذف الصندوق؟")) return;
    await offlineDelete("Crate", id);
    load();
  }

  async function openDetail(c) {
    setDetail(c);
    try {
      const res = await appClient.entities.CrateMovement.filter({ crate_id: c.id }, { sort: "-at", limit: 50 });
      setMovements(Array.isArray(res) ? res : (res?.items || []));
    } catch (_) { setMovements([]); }
  }

  if (loading) return <LoadingState />;
  const inputCls = "w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500";

  const avgFill = crates.length ? crates.reduce((s, c) => s + (Number(c.fill_percentage) || 0), 0) / crates.length : 0;
  const totalWeight = crates.reduce((s, c) => s + (Number(c.weight_kg) || 0), 0);
  const fullCount = crates.filter(c => c.status === "pleine").length;

  return (
    <div dir="rtl" className="p-8">
      <PageHeader
        title="الصناديق والتعبئة — عرض ثلاثي الأبعاد"
        subtitle="نسبة الملء، السعة، الوزن، المنتج، القطعة، دفعة الإنتاج والحالة — مع تاريخ الحركات"
        actionLabel={writable ? "إضافة صندوق" : undefined}
        onAction={writable ? openAdd : undefined}
        icon={Plus}
      />

      <div className="grid grid-cols-3 gap-3 mb-6">
        <Card className="p-4"><p className="text-lg font-bold text-stone-800">{crates.length}</p><p className="text-xs text-stone-500">إجمالي الوحدات</p></Card>
        <Card className="p-4"><p className="text-lg font-bold text-stone-800">{avgFill.toFixed(0)}%</p><p className="text-xs text-stone-500">متوسط الملء</p></Card>
        <Card className="p-4"><p className="text-lg font-bold text-stone-800">{totalWeight.toLocaleString()} كغ</p><p className="text-xs text-stone-500">الوزن الإجمالي ({fullCount} ممتلئ)</p></Card>
      </div>

      {showForm && (
        <Card className="p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-stone-700">{editId ? "تعديل وحدة تعبئة" : "إضافة وحدة تعبئة"}</h3>
            <button onClick={() => setShowForm(false)}><X className="w-4 h-4 text-stone-400" /></button>
          </div>
          <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input required placeholder="معرّف الصندوق / الكيس *" value={form.crate_code} onChange={e => setForm({ ...form, crate_code: e.target.value })} className={inputCls} />
            <select value={form.harvest_id} onChange={e => setForm({ ...form, harvest_id: e.target.value })} className={inputCls}>
              <option value="">ربط بعملية جني</option>
              {harvests.map(h => <option key={h.id} value={h.id}>{h.harvest_code || h.id} — {h.producer_name || ""}</option>)}
            </select>
            <select value={form.packaging_mode} onChange={e => setForm({ ...form, packaging_mode: e.target.value })} className={inputCls}>
              <option value="caisse">صندوق</option>
              <option value="sachet">كيس</option>
              <option value="vrac">سائب</option>
            </select>
            <input type="number" step="0.1" placeholder="السعة القصوى (كغ)" value={form.capacity_kg} onChange={e => setForm({ ...form, capacity_kg: e.target.value })} className={inputCls} />
            <input type="number" step="0.1" placeholder="الوزن الحالي (كغ)" value={form.weight_kg} onChange={e => setForm({ ...form, weight_kg: e.target.value })} className={inputCls} />
            <input type="number" min="0" max="100" placeholder="نسبة الملء (%)" value={form.fill_percentage} onChange={e => setForm({ ...form, fill_percentage: e.target.value })} className={inputCls} />
            <select value={form.olive_type} onChange={e => setForm({ ...form, olive_type: e.target.value })} className={inputCls}>
              <option value="vert">أخضر</option>
              <option value="rouge">متغير اللون</option>
              <option value="noir">أسود</option>
              <option value="mixte">مختلط</option>
            </select>
            <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className={inputCls}>
              <option value="pleine">ممتلئ</option>
              <option value="partielle">جزئي</option>
              <option value="vide">فارغ</option>
              <option value="en_transit">في النقل</option>
            </select>
            <input placeholder="الموقع" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} className={inputCls} />
            <div className="md:col-span-3 flex gap-2">
              <button type="submit" className="px-5 py-2 bg-emerald-600 text-white text-sm rounded-lg hover:bg-emerald-700">{editId ? "تحديث" : "حفظ"}</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 bg-stone-100 text-stone-600 text-sm rounded-lg">إلغاء</button>
            </div>
          </form>
        </Card>
      )}

      {crates.length === 0 ? (
        <EmptyState icon={Box} title="لا توجد وحدات تعبئة" subtitle="أضف أول صندوق أو كيس لعرضه ثلاثي الأبعاد" />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {crates.map(c => (
            <Card key={c.id} className="p-4 cursor-pointer hover:shadow-md transition" onClick={() => openDetail(c)}>
              <div className="flex items-start justify-between mb-2">
                <Badge className={statusColors[c.status] || statusColors.pleine}>{statusLabels[c.status] || c.status}</Badge>
                {writable && (
                  <div className="flex items-center gap-1.5">
                    <button onClick={(e) => { e.stopPropagation(); openEdit(c); }} className="text-stone-300 hover:text-emerald-600"><Pencil className="w-3.5 h-3.5" /></button>
                    <button onClick={(e) => { e.stopPropagation(); remove(c.id); }} className="text-stone-300 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                )}
              </div>
              <Crate3D fill={c.fill_percentage} oliveType={c.olive_type} mode={c.packaging_mode} label={c.crate_code} weight={c.weight_kg} status={c.status} size={130} />
              <p className="text-[11px] text-stone-400 text-center mt-1">{c.producer_name || "—"} {c.parcel_number ? `· قطعة #${c.parcel_number}` : ""}</p>
              <p className="text-[11px] text-stone-400 text-center">السعة: {c.capacity_kg || "—"} كغ · الدفعة: {c.lot_number || "—"}</p>
            </Card>
          ))}
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setDetail(null)}>
          <Card className="p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-stone-800">تفاصيل الوحدة {detail.crate_code}</h3>
              <button onClick={() => setDetail(null)}><X className="w-5 h-5 text-stone-400" /></button>
            </div>
            <div className="flex justify-center mb-4">
              <Crate3D fill={detail.fill_percentage} oliveType={detail.olive_type} mode={detail.packaging_mode} label={detail.crate_code} weight={detail.weight_kg} status={detail.status} size={160} />
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm mb-4">
              <p className="text-stone-500">المنتج: <span className="text-stone-800">{detail.producer_name || "—"}</span></p>
              <p className="text-stone-500">القطعة: <span className="text-stone-800">{detail.parcel_number || "—"}</span></p>
              <p className="text-stone-500">تاريخ الجني: <span className="text-stone-800">{detail.harvest_date || "—"}</span></p>
              <p className="text-stone-500">دفعة الإنتاج: <span className="text-stone-800 font-mono">{detail.lot_number || "—"}</span></p>
              <p className="text-stone-500">السعة: <span className="text-stone-800">{detail.capacity_kg || "—"} كغ</span></p>
              <p className="text-stone-500">الموقع: <span className="text-stone-800">{detail.location || "—"}</span></p>
            </div>
            <h4 className="text-sm font-semibold text-stone-700 mb-2 flex items-center gap-2"><History className="w-4 h-4 text-emerald-600" /> تاريخ الحركات</h4>
            {movements.length === 0 ? (
              <p className="text-xs text-stone-400">لا توجد حركات مسجلة بعد.</p>
            ) : (
              <div className="space-y-2">
                {movements.map(m => (
                  <div key={m.id} className="text-xs border-b border-stone-100 pb-2">
                    <p className="text-stone-700">{m.action} — {m.fill_percentage ?? 0}% · {m.weight_kg ?? 0} كغ</p>
                    <p className="text-stone-400">{m.at ? new Date(m.at).toLocaleString("fr-MA") : ""} {m.user_email ? `· ${m.user_email}` : ""}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}