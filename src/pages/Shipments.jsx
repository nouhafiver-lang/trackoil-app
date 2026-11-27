import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Truck, Calendar, Package, Plus, Trash2, Pencil, X } from "lucide-react";
import { PageHeader, Card, LoadingState, EmptyState, Badge } from "@/components/ui/shared";
import { useRole } from "@/lib/userRole";
import { canWrite } from "@/lib/roles";
import { offlineList, offlineCreate, offlineUpdate, offlineDelete } from "@/lib/offlineApi";
import SmartFill from "@/components/SmartFill";

const statusColors = {
  "قيد الشحن": "text-amber-600 bg-amber-50 border-amber-200",
  "تم التسليم": "text-emerald-600 bg-emerald-50 border-emerald-200",
  "ملغى": "text-red-600 bg-red-50 border-red-200",
};

export default function Shipments() {
  const [loading, setLoading] = useState(true);
  const [shipments, setShipments] = useState([]);
  const [batches, setBatches] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ batch_id: "", ship_code: "", ship_date: "", pallets_count: "", quantity_liters: "", recipient: "", recipient_address: "", transporter: "", transport_conditions: "", status: "قيد الشحن" });
  const role = useRole();
  const writable = role ? canWrite(role, "/shipments") : false;

  useEffect(() => { load(); }, []);

  async function load() {
    try {
      const [data, batchData] = await Promise.all([
        offlineList("Shipment"),
        offlineList("Batch"),
      ]);
      setShipments(data || []);
      setBatches(batchData || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }

  function openAdd() {
    setEditId(null);
    setForm({ batch_id: "", ship_code: "", ship_date: "", pallets_count: "", quantity_liters: "", recipient: "", recipient_address: "", transporter: "", transport_conditions: "", status: "قيد الشحن" });
    setShowForm(true);
  }

  function openEdit(s) {
    setEditId(s.id);
    setForm({
      batch_id: s.batch_id || "", ship_code: s.ship_code || "", ship_date: s.ship_date ? s.ship_date.slice(0, 10) : "",
      pallets_count: String(s.pallets_count ?? ""), quantity_liters: String(s.quantity_liters ?? ""),
      recipient: s.recipient || "", recipient_address: s.recipient_address || "", transporter: s.transporter || "",
      transport_conditions: s.transport_conditions || "", status: s.status || "قيد الشحن",
    });
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const batch = batches.find(b => b.id === form.batch_id);
    const shipCode = form.ship_code || `SHP-${String(shipments.length + 1).padStart(3, "0")}`;
    const payload = {
      ...form,
      batch_id: form.batch_id,
      batch_code: batch?.batch_code || "",
      ship_code: shipCode,
      pallets_count: parseInt(form.pallets_count) || 0,
      quantity_liters: parseFloat(form.quantity_liters) || 0,
    };
    if (editId) {
      await offlineUpdate("Shipment", editId, payload);
    } else {
      await offlineCreate("Shipment", payload);
    }
    setForm({ batch_id: "", ship_code: "", ship_date: "", pallets_count: "", quantity_liters: "", recipient: "", recipient_address: "", transporter: "", transport_conditions: "", status: "قيد الشحن" });
    setEditId(null);
    setShowForm(false);
    load();
  }

  async function remove(id) {
    if (!confirm("تأكيد حذف الشحنة؟")) return;
    try { await offlineDelete("Shipment", id); load(); } catch (e) {}
  }

  if (loading) return <LoadingState />;
  const inputCls = "w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500";

  return (
    <div dir="rtl" className="p-8">
      <PageHeader title="الشحن والتسليم" subtitle="شحن المنتج النهائي (PF) وتسليمه" actionLabel={writable ? "إضافة شحنة" : undefined} onAction={writable ? openAdd : undefined} icon={Plus} />

      {showForm && (
        <Card className="p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-stone-700">{editId ? "تعديل شحنة" : "إضافة شحنة"}</h3>
            <button onClick={() => setShowForm(false)}><X className="w-4 h-4 text-stone-400" /></button>
          </div>
          <SmartFill entityName="شحنة زيت زيتون" fields={[{key:"ship_date",label:"تاريخ الشحن (YYYY-MM-DD)",type:"text"},{key:"pallets_count",label:"عدد البليتات",type:"number"},{key:"quantity_liters",label:"الكمية (لتر)",type:"number"},{key:"recipient",label:"المستلم",type:"text"},{key:"recipient_address",label:"عنوان المستلم",type:"text"},{key:"transporter",label:"الناقل",type:"text"},{key:"transport_conditions",label:"ظروف النقل",type:"text"},{key:"status",label:"الحالة",type:"text",options:["قيد الشحن","تم التسليم","ملغى"]}]} onFill={data => setForm(prev => ({ ...prev, ...data }))} />
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <select required value={form.batch_id} onChange={e => setForm({ ...form, batch_id: e.target.value })} className={inputCls}>
              <option value="">اختر الدفعة *</option>
              {batches.map(b => <option key={b.id} value={b.id}>{b.batch_code}</option>)}
            </select>
            <input placeholder="رمز الشحنة (تلقائي)" value={form.ship_code} onChange={e => setForm({ ...form, ship_code: e.target.value })} className={inputCls} />
            <input type="date" value={form.ship_date} onChange={e => setForm({ ...form, ship_date: e.target.value })} className={inputCls} />
            <input type="number" placeholder="عدد البليتات" value={form.pallets_count} onChange={e => setForm({ ...form, pallets_count: e.target.value })} className={inputCls} />
            <input type="number" placeholder="الكمية (لتر)" value={form.quantity_liters} onChange={e => setForm({ ...form, quantity_liters: e.target.value })} className={inputCls} />
            <input placeholder="المستلم" value={form.recipient} onChange={e => setForm({ ...form, recipient: e.target.value })} className={inputCls} />
            <input placeholder="عنوان المستلم" value={form.recipient_address} onChange={e => setForm({ ...form, recipient_address: e.target.value })} className={inputCls} />
            <input placeholder="الناقل" value={form.transporter} onChange={e => setForm({ ...form, transporter: e.target.value })} className={inputCls} />
            <input placeholder="ظروف النقل" value={form.transport_conditions} onChange={e => setForm({ ...form, transport_conditions: e.target.value })} className={inputCls} />
            <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className={inputCls}>
              {Object.keys(statusColors).map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <div className="md:col-span-3 flex gap-2">
              <button type="submit" className="px-5 py-2 bg-emerald-600 text-white text-sm rounded-lg hover:bg-emerald-700">{editId ? "تحديث" : "حفظ"}</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 bg-stone-100 text-stone-600 text-sm rounded-lg">إلغاء</button>
            </div>
          </form>
        </Card>
      )}

      {shipments.length === 0 ? (
        <EmptyState icon={Truck} title="لا توجد شحنات" subtitle="ابدأ بإضافة أول شحنة" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {shipments.map((s) => (
            <Card key={s.id} className="p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="w-11 h-11 bg-emerald-50 rounded-lg flex items-center justify-center">
                  <Truck className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={statusColors[s.status] || "text-stone-600 bg-stone-50 border-stone-200"}>{s.status}</Badge>
                  {writable && <button onClick={() => openEdit(s)} className="text-stone-300 hover:text-emerald-600"><Pencil className="w-4 h-4" /></button>}
                  {writable && <button onClick={() => remove(s.id)} className="text-stone-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>}
                </div>
              </div>
              <Link to={`/batches/${s.batch_id}`} className="font-mono text-sm font-semibold text-emerald-600 hover:underline">{s.batch_code}</Link>
              <div className="mt-3 pt-3 border-t border-stone-100 space-y-1.5 text-xs text-stone-500">
                <p className="flex items-center gap-1.5"><Package className="w-3.5 h-3.5" /> {s.quantity_liters} لتر — {s.pallets_count} بليتة</p>
                <p>المستلم: {s.recipient || "—"}</p>
                <p>الناقل: {s.transporter || "—"}</p>
                <p className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> {s.ship_date ? new Date(s.ship_date).toLocaleDateString("ar-MA") : "—"}</p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}