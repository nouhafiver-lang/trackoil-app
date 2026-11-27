import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Truck, Plus, X, Pencil, Trash2, ArrowLeftRight, MapPin, Calendar, Package, Scale } from "lucide-react";
import { PageHeader, Card, LoadingState, EmptyState, Badge } from "@/components/ui/shared";
import { UNITS, TRANSPORT_MODES, GOODS_TYPES, TRANSPORT_STATUS, unitLabel, statusLabel, goodsLabel, modeLabel, toKg, fmt } from "@/lib/units";
import { useRole } from "@/lib/userRole";
import { canWrite, canValidate } from "@/lib/roles";
import { offlineList, offlineCreate, offlineUpdate, offlineDelete } from "@/lib/offlineApi";

const EMPTY = {
  direction: "amont", truck_plate: "", transporter_name: "", driver_name: "", origin: "", destination: "",
  departure_at: "", arrival_at: "", collection_at: "", quantity: "", unit: "kg", unit_weight_kg: "",
  goods_type: "olives", transport_mode: "vrac", status: "planifie", batch_id: "", batch_code: "",
  producer_name: "", parcel_number: "", campaign: "", crates_count: "", gross_weight: "", tare_weight: "", net_weight: "",
  olive_maturity_green: "", olive_maturity_red: "", olive_maturity_black: "", transport_conditions: "",
  reception_confirmed: false, reception_at: "", mill_origin: "", storage_tank: "",
  shipped_quantity: "", delivered_quantity: "", remaining_quantity: "", documents: "", delivery_confirmed: false, notes: "",
};

const statusColors = {
  planifie: "text-stone-600 bg-stone-50 border-stone-200",
  en_route: "text-amber-600 bg-amber-50 border-amber-200",
  livre: "text-emerald-600 bg-emerald-50 border-emerald-200",
  annule: "text-red-600 bg-red-50 border-red-200",
};

const toInput = (v) => (v ? String(v).slice(0, 16) : "");
const num = (v) => (v === "" || v == null ? undefined : Number(v));

export default function Transports() {
  const role = useRole();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [batches, setBatches] = useState([]);
  const [tab, setTab] = useState("amont");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(EMPTY);

  useEffect(() => { load(); }, []);

  async function load() {
    try {
      const [t, b] = await Promise.all([offlineList("Transport"), offlineList("Batch")]);
      setItems(t || []);
      setBatches(b || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  const writable = role ? canWrite(role, "/transports") : false;
  const validator = role ? canValidate(role) : false;

  async function validateTransport(it) {
    const patch = it.direction === "amont"
      ? { reception_confirmed: true, reception_at: new Date().toISOString() }
      : { delivery_confirmed: true };
    await offlineUpdate("Transport", it.id, patch);
    load();
  }

  function openAdd() { setEditId(null); setForm({ ...EMPTY, direction: tab, goods_type: tab === "amont" ? "olives" : "huile" }); setShowForm(true); }

  function openEdit(it) {
    setEditId(it.id);
    setForm({
      ...EMPTY,
      direction: it.direction || "amont", truck_plate: it.truck_plate || "", transporter_name: it.transporter_name || "",
      driver_name: it.driver_name || "", origin: it.origin || "", destination: it.destination || "",
      departure_at: toInput(it.departure_at), arrival_at: toInput(it.arrival_at), collection_at: toInput(it.collection_at),
      quantity: String(it.quantity ?? ""), unit: it.unit || "kg", unit_weight_kg: String(it.unit_weight_kg ?? ""),
      goods_type: it.goods_type || "olives", transport_mode: it.transport_mode || "vrac", status: it.status || "planifie",
      batch_id: it.batch_id || "", batch_code: it.batch_code || "", producer_name: it.producer_name || "",
      parcel_number: it.parcel_number || "", campaign: it.campaign || "", crates_count: String(it.crates_count ?? ""),
      gross_weight: String(it.gross_weight ?? ""), tare_weight: String(it.tare_weight ?? ""), net_weight: String(it.net_weight ?? ""),
      olive_maturity_green: String(it.olive_maturity_green ?? ""), olive_maturity_red: String(it.olive_maturity_red ?? ""),
      olive_maturity_black: String(it.olive_maturity_black ?? ""), transport_conditions: it.transport_conditions || "",
      reception_confirmed: Boolean(it.reception_confirmed), reception_at: toInput(it.reception_at),
      mill_origin: it.mill_origin || "", storage_tank: it.storage_tank || "",
      shipped_quantity: String(it.shipped_quantity ?? ""), delivered_quantity: String(it.delivered_quantity ?? ""),
      remaining_quantity: String(it.remaining_quantity ?? ""),
      documents: Array.isArray(it.documents) ? it.documents.join(", ") : (it.documents || ""),
      delivery_confirmed: Boolean(it.delivery_confirmed), notes: it.notes || "",
    });
    setShowForm(true);
  }

  async function submit(e) {
    e.preventDefault();
    const batch = batches.find(b => b.id === form.batch_id);
    const payload = {
      ...form,
      quantity: Number(form.quantity) || 0,
      unit_weight_kg: num(form.unit_weight_kg),
      crates_count: num(form.crates_count),
      gross_weight: num(form.gross_weight),
      tare_weight: num(form.tare_weight),
      net_weight: num(form.net_weight) ?? ((Number(form.gross_weight) || 0) - (Number(form.tare_weight) || 0) || undefined),
      olive_maturity_green: num(form.olive_maturity_green),
      olive_maturity_red: num(form.olive_maturity_red),
      olive_maturity_black: num(form.olive_maturity_black),
      shipped_quantity: num(form.shipped_quantity),
      delivered_quantity: num(form.delivered_quantity),
      remaining_quantity: num(form.remaining_quantity),
      documents: form.documents ? form.documents.split(",").map(s => s.trim()).filter(Boolean) : [],
      batch_code: batch?.batch_code || form.batch_code || "",
    };
    if (editId) await offlineUpdate("Transport", editId, payload);
    else await offlineCreate("Transport", payload);
    setForm(EMPTY); setEditId(null); setShowForm(false); load();
  }

  async function remove(id) {
    if (!confirm("تأكيد حذف عملية النقل؟")) return;
    await offlineDelete("Transport", id);
    load();
  }

  if (loading) return <LoadingState />;
  const inputCls = "w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500";
  const filtered = items.filter(i => (i.direction || "amont") === tab);
  const countUnit = ["caisse", "sachet", "palette"].includes(form.unit);
  const isAmont = form.direction === "amont";
  const computedNet = (Number(form.gross_weight) || 0) - (Number(form.tare_weight) || 0);

  return (
    <div dir="rtl" className="p-8">
      <PageHeader
        title="النقل الوارد والصادر"
        subtitle="الزيتون (المادة الأولية MP) من المستثمرة إلى المعصرة، والزيت (المنتج النهائي PF) من المعصرة إلى التخزين والتوزيع"
        actionLabel={writable ? "إضافة نقل" : undefined}
        onAction={writable ? openAdd : undefined}
        icon={Plus}
      />

      <div className="flex flex-wrap gap-2 mb-5">
        {[
          { code: "amont", label: "النقل الوارد — المادة الأولية (MP)" },
          { code: "aval", label: "النقل الصادر — المنتج النهائي (PF)" },
        ].map(t => (
          <button key={t.code} onClick={() => setTab(t.code)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition ${tab === t.code ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-white text-stone-600 border-stone-200 hover:bg-stone-50"}`}>
            {t.label}
            <span className="text-xs rounded-full px-1.5 border border-current/30">{items.filter(i => (i.direction || "amont") === t.code).length}</span>
          </button>
        ))}
      </div>

      {showForm && (
        <Card className="p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-stone-700">{editId ? "تعديل نقل" : "إضافة نقل"} — {isAmont ? "المادة الأولية (MP)" : "المنتج النهائي (PF)"}</h3>
            <button onClick={() => setShowForm(false)}><X className="w-4 h-4 text-stone-400" /></button>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <select value={form.direction} onChange={e => setForm({ ...form, direction: e.target.value, goods_type: e.target.value === "amont" ? "olives" : "huile" })} className={inputCls}>
                <option value="amont">وارد — المادة الأولية (MP)</option>
                <option value="aval">صادر — المنتج النهائي (PF)</option>
              </select>
              <input required placeholder="الناقل *" value={form.transporter_name} onChange={e => setForm({ ...form, transporter_name: e.target.value })} className={inputCls} />
              <input placeholder="السائق" value={form.driver_name} onChange={e => setForm({ ...form, driver_name: e.target.value })} className={inputCls} />
              <input placeholder="رقم الشاحنة / المركبة" value={form.truck_plate} onChange={e => setForm({ ...form, truck_plate: e.target.value })} className={inputCls} />
              <input required placeholder="نقطة الانطلاق *" value={form.origin} onChange={e => setForm({ ...form, origin: e.target.value })} className={inputCls} />
              <input required placeholder="الوجهة *" value={form.destination} onChange={e => setForm({ ...form, destination: e.target.value })} className={inputCls} />
              <div><label className="block text-[11px] text-stone-500 mb-1">الانطلاق</label><input type="datetime-local" value={form.departure_at} onChange={e => setForm({ ...form, departure_at: e.target.value })} className={inputCls} /></div>
              <div><label className="block text-[11px] text-stone-500 mb-1">الوصول</label><input type="datetime-local" value={form.arrival_at} onChange={e => setForm({ ...form, arrival_at: e.target.value })} className={inputCls} /></div>
              <div><label className="block text-[11px] text-stone-500 mb-1">وقت الجمع</label><input type="datetime-local" value={form.collection_at} onChange={e => setForm({ ...form, collection_at: e.target.value })} className={inputCls} /></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input type="number" step="0.01" placeholder="الكمية" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} className={inputCls} />
              <select value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} className={inputCls}>
                {UNITS.map(u => <option key={u.code} value={u.code}>{u.ar} ({u.code})</option>)}
              </select>
              {countUnit ? <input type="number" step="0.1" placeholder="وزن الوحدة (كغ)" value={form.unit_weight_kg} onChange={e => setForm({ ...form, unit_weight_kg: e.target.value })} className={inputCls} /> : <div />}
              <select value={form.transport_mode} onChange={e => setForm({ ...form, transport_mode: e.target.value })} className={inputCls}>
                {TRANSPORT_MODES.map(m => <option key={m.code} value={m.code}>{m.ar}</option>)}
              </select>
              <select value={form.goods_type} onChange={e => setForm({ ...form, goods_type: e.target.value })} className={inputCls}>
                {GOODS_TYPES.map(g => <option key={g.code} value={g.code}>{g.ar}</option>)}
              </select>
              <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className={inputCls}>
                {TRANSPORT_STATUS.map(s => <option key={s.code} value={s.code}>{s.ar}</option>)}
              </select>
              <select value={form.batch_id} onChange={e => setForm({ ...form, batch_id: e.target.value })} className={inputCls}>
                <option value="">ربط بدفعة الإنتاج</option>
                {batches.map(b => <option key={b.id} value={b.id}>{b.batch_code}</option>)}
              </select>
              <input placeholder="الموسم الفلاحي" value={form.campaign} onChange={e => setForm({ ...form, campaign: e.target.value })} className={inputCls} />
            </div>

            {isAmont ? (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-lime-50/50 border border-lime-100 rounded-lg p-3">
                <input placeholder="المنتج" value={form.producer_name} onChange={e => setForm({ ...form, producer_name: e.target.value })} className={inputCls} />
                <input placeholder="رقم القطعة الأرضية" value={form.parcel_number} onChange={e => setForm({ ...form, parcel_number: e.target.value })} className={inputCls} />
                <input type="number" placeholder="عدد الصناديق" value={form.crates_count} onChange={e => setForm({ ...form, crates_count: e.target.value })} className={inputCls} />
                <input placeholder="ظروف النقل" value={form.transport_conditions} onChange={e => setForm({ ...form, transport_conditions: e.target.value })} className={inputCls} />
                <input type="number" step="0.1" placeholder="الوزن الإجمالي (كغ)" value={form.gross_weight} onChange={e => setForm({ ...form, gross_weight: e.target.value })} className={inputCls} />
                <input type="number" step="0.1" placeholder="وزن الفارغ (كغ)" value={form.tare_weight} onChange={e => setForm({ ...form, tare_weight: e.target.value })} className={inputCls} />
                <div className="flex items-center px-3 text-sm text-stone-600 bg-white border border-stone-200 rounded-lg">
                  <Scale className="w-3.5 h-3.5 ml-1.5 text-stone-400" /> الوزن الصافي: {computedNet > 0 ? computedNet.toFixed(1) : "—"} كغ
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <input type="number" min="0" max="100" placeholder="أخضر %" value={form.olive_maturity_green} onChange={e => setForm({ ...form, olive_maturity_green: e.target.value })} className={inputCls} />
                  <input type="number" min="0" max="100" placeholder="متغير %" value={form.olive_maturity_red} onChange={e => setForm({ ...form, olive_maturity_red: e.target.value })} className={inputCls} />
                  <input type="number" min="0" max="100" placeholder="أسود %" value={form.olive_maturity_black} onChange={e => setForm({ ...form, olive_maturity_black: e.target.value })} className={inputCls} />
                </div>
                <label className="flex items-center gap-2 text-sm text-stone-700 px-1">
                  <input type="checkbox" checked={form.reception_confirmed} onChange={e => setForm({ ...form, reception_confirmed: e.target.checked })} className="w-4 h-4 accent-emerald-600" /> تأكيد الاستلام بالمعصرة
                </label>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-amber-50/50 border border-amber-100 rounded-lg p-3">
                <input placeholder="معصرة المنشأ" value={form.mill_origin} onChange={e => setForm({ ...form, mill_origin: e.target.value })} className={inputCls} />
                <input placeholder="خزان التخزين" value={form.storage_tank} onChange={e => setForm({ ...form, storage_tank: e.target.value })} className={inputCls} />
                <input type="number" step="0.1" placeholder="الكمية المشحونة" value={form.shipped_quantity} onChange={e => setForm({ ...form, shipped_quantity: e.target.value })} className={inputCls} />
                <input type="number" step="0.1" placeholder="الكمية المسلّمة" value={form.delivered_quantity} onChange={e => setForm({ ...form, delivered_quantity: e.target.value })} className={inputCls} />
                <input type="number" step="0.1" placeholder="الكمية المتبقية" value={form.remaining_quantity} onChange={e => setForm({ ...form, remaining_quantity: e.target.value })} className={inputCls} />
                <input placeholder="روابط الوثائق (مفصولة بفاصلة)" value={form.documents} onChange={e => setForm({ ...form, documents: e.target.value })} className="md:col-span-2 w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
                <label className="flex items-center gap-2 text-sm text-stone-700 px-1">
                  <input type="checkbox" checked={form.delivery_confirmed} onChange={e => setForm({ ...form, delivery_confirmed: e.target.checked })} className="w-4 h-4 accent-emerald-600" /> تأكيد التسليم
                </label>
              </div>
            )}

            <input placeholder="ملاحظات" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
            <div className="flex gap-2">
              <button type="submit" className="px-5 py-2 bg-emerald-600 text-white text-sm rounded-lg hover:bg-emerald-700">{editId ? "تحديث" : "حفظ"}</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 bg-stone-100 text-stone-600 text-sm rounded-lg">إلغاء</button>
            </div>
          </form>
        </Card>
      )}

      {filtered.length === 0 ? (
        <EmptyState icon={Truck} title="لا توجد عمليات نقل" subtitle="أضف أول عملية نقل لهذا الاتجاه" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map(it => {
            const kg = it.net_weight ?? toKg(it.quantity, it.unit, it.unit_weight_kg);
            return (
              <Card key={it.id} className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${it.direction === "aval" ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600"}`}>
                      <Truck className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-stone-800">{it.truck_plate || "مركبة غير محددة"}</p>
                      <p className="text-xs text-stone-400">{it.transporter_name}{it.driver_name ? ` · ${it.driver_name}` : ""}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={statusColors[it.status] || statusColors.planifie}>{statusLabel(it.status)}</Badge>
                    {writable && <button onClick={() => openEdit(it)} className="text-stone-300 hover:text-emerald-600"><Pencil className="w-4 h-4" /></button>}
                    {writable && <button onClick={() => remove(it.id)} className="text-stone-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>}
                  </div>
                </div>
                <div className="flex items-center gap-2 text-sm text-stone-700 mb-3 flex-wrap">
                  <MapPin className="w-3.5 h-3.5 text-stone-400" />
                  <span>{it.origin || "—"}</span>
                  <ArrowLeftRight className="w-3.5 h-3.5 text-stone-300" />
                  <span>{it.destination || "—"}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-stone-500">
                  <span className="flex items-center gap-1"><Package className="w-3.5 h-3.5" /> {fmt(it.quantity)} {unitLabel(it.unit)}</span>
                  <span>{kg != null ? `${fmt(kg)} كغ` : "تحويل غير محدد"}</span>
                  <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {it.departure_at ? new Date(it.departure_at).toLocaleString("fr-MA") : "—"}</span>
                  <span>{modeLabel(it.transport_mode)} · {goodsLabel(it.goods_type)}</span>
                  {it.direction === "amont" && it.producer_name && <span>المنتج: {it.producer_name}</span>}
                  {it.direction === "amont" && it.parcel_number && <span>القطعة: #{it.parcel_number}</span>}
                  {it.direction === "aval" && it.storage_tank && <span>الخزان: {it.storage_tank}</span>}
                  {it.direction === "aval" && it.delivered_quantity != null && <span>المسلّم: {fmt(it.delivered_quantity)}</span>}
                </div>
                <div className="mt-3 flex items-center gap-3">
                  {it.batch_code && <Link to={`/batches/${it.batch_id}`} className="text-xs font-mono text-emerald-600 hover:underline">{it.batch_code}</Link>}
                  {it.direction === "amont" && <Badge className={it.reception_confirmed ? "text-emerald-700 bg-emerald-50 border-emerald-200" : "text-stone-500 bg-stone-50 border-stone-200"}>{it.reception_confirmed ? "تم الاستلام" : "بانتظار الاستلام"}</Badge>}
                  {it.direction === "aval" && <Badge className={it.delivery_confirmed ? "text-emerald-700 bg-emerald-50 border-emerald-200" : "text-stone-500 bg-stone-50 border-stone-200"}>{it.delivery_confirmed ? "تم التسليم" : "بانتظار التسليم"}</Badge>}
                  {validator && it.direction === "amont" && !it.reception_confirmed && (
                    <button onClick={() => validateTransport(it)} className="text-xs text-emerald-700 hover:underline">مصادقة الاستلام</button>
                  )}
                  {validator && it.direction === "aval" && !it.delivery_confirmed && (
                    <button onClick={() => validateTransport(it)} className="text-xs text-emerald-700 hover:underline">مصادقة التسليم</button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}