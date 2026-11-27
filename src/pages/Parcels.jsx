import React, { useState, useEffect } from "react";
import { appClient } from "@/api/appClient";
import { MapPin, Plus, TreePine, Ruler, Trash2, Pencil, X } from "lucide-react";
import { PageHeader, Card, LoadingState, EmptyState, Badge } from "@/components/ui/shared";
import SmartFill from "@/components/SmartFill";

export default function Parcels() {
  const [loading, setLoading] = useState(true);
  const [parcels, setParcels] = useState([]);
  const [producers, setProducers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ producer_id: "", parcel_number: "", surface_ha: "", variety: "بيشولين مغربية", soil_type: "", tree_count: "", planting_age: "", irrigation_type: "بعلي" });

  useEffect(() => { load(); }, []);

  async function load() {
    try {
      const [data, prodData] = await Promise.all([
        appClient.entities.Parcel.list(),
        appClient.entities.Producer.list(),
      ]);
      setParcels(data || []);
      setProducers(prodData || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }

  function openAdd() {
    setEditId(null);
    setForm({ producer_id: "", parcel_number: "", surface_ha: "", variety: "بيشولين مغربية", soil_type: "", tree_count: "", planting_age: "", irrigation_type: "بعلي" });
    setShowForm(true);
  }

  function openEdit(p) {
    setEditId(p.id);
    setForm({ producer_id: p.producer_id || "", parcel_number: p.parcel_number || "", surface_ha: String(p.surface_ha ?? ""), variety: p.variety || "بيشولين مغربية", soil_type: p.soil_type || "", tree_count: String(p.tree_count ?? ""), planting_age: String(p.planting_age ?? ""), irrigation_type: p.irrigation_type || "بعلي" });
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const producer = producers.find(p => p.id === form.producer_id);
    const parcelNum = form.parcel_number || String(parcels.length + 1).padStart(2, "0");
    const payload = {
      ...form,
      parcel_number: parcelNum,
      surface_ha: parseFloat(form.surface_ha) || 0,
      tree_count: parseInt(form.tree_count) || 0,
      planting_age: parseInt(form.planting_age) || 0,
      producer_name: producer?.name || "",
    };
    if (editId) {
      await appClient.entities.Parcel.update(editId, payload);
    } else {
      await appClient.entities.Parcel.create(payload);
    }
    setForm({ producer_id: "", parcel_number: "", surface_ha: "", variety: "بيشولين مغربية", soil_type: "", tree_count: "", planting_age: "", irrigation_type: "بعلي" });
    setEditId(null);
    setShowForm(false);
    load();
  }

  async function remove(id) {
    if (!confirm("تأكيد حذف الزيتونة؟")) return;
    try { await appClient.entities.Parcel.delete(id); load(); } catch (e) {}
  }

  if (loading) return <LoadingState />;

  return (
    <div dir="rtl" className="p-8">
      <PageHeader title="الزيتون (الحقول)" subtitle="إدارة زيتون وقطع الزيتون الفلاحية" actionLabel="إضافة زيتونة" onAction={openAdd} icon={Plus} />

      {showForm && (
        <Card className="p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-stone-700">{editId ? "تعديل زيتونة" : "إضافة زيتونة"}</h3>
            <button onClick={() => setShowForm(false)}><X className="w-4 h-4 text-stone-400" /></button>
          </div>
          <SmartFill entityName="حقل زيتون" fields={[{key:"parcel_number",label:"رقم الزيتونة",type:"text"},{key:"surface_ha",label:"المساحة (هكتار)",type:"number"},{key:"variety",label:"الصنف",type:"text"},{key:"tree_count",label:"عدد الأشجار",type:"number"},{key:"planting_age",label:"عمر الغرس (سنوات)",type:"number"},{key:"soil_type",label:"نوع التربة",type:"text"},{key:"irrigation_type",label:"نوع الري",type:"text",options:["بعلي","تنقيط","غمر"]}]} onFill={data => setForm(prev => ({ ...prev, ...data }))} />
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">المنتج *</label>
              <select required value={form.producer_id} onChange={e => setForm({ ...form, producer_id: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm">
                <option value="">اختر المنتج</option>
                {producers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">رقم الزيتونة</label>
              <input type="text" value={form.parcel_number} placeholder="تلقائي" onChange={e => setForm({ ...form, parcel_number: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">المساحة (هكتار)</label>
              <input type="number" step="0.01" value={form.surface_ha} onChange={e => setForm({ ...form, surface_ha: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">الصنف</label>
              <input type="text" value={form.variety} onChange={e => setForm({ ...form, variety: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">عدد الأشجار</label>
              <input type="number" value={form.tree_count} onChange={e => setForm({ ...form, tree_count: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">عمر الغرس (سنوات)</label>
              <input type="number" value={form.planting_age} onChange={e => setForm({ ...form, planting_age: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">نوع التربة</label>
              <input type="text" value={form.soil_type} onChange={e => setForm({ ...form, soil_type: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">نوع الري</label>
              <select value={form.irrigation_type} onChange={e => setForm({ ...form, irrigation_type: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm">
                <option value="بعلي">بعلي</option>
                <option value="تنقيط">تنقيط</option>
                <option value="غمر">غمر</option>
              </select>
            </div>
            <div className="md:col-span-2 flex gap-2">
              <button type="submit" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg">{editId ? "تحديث" : "حفظ"}</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-sm font-medium rounded-lg">إلغاء</button>
            </div>
          </form>
        </Card>
      )}

      {parcels.length === 0 ? (
        <EmptyState icon={MapPin} title="لا توجد زيتون" subtitle="ابدأ بإضافة أول زيتونة" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {parcels.map((p) => (
            <Card key={p.id} className="p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="w-11 h-11 bg-emerald-50 rounded-lg flex items-center justify-center">
                  <TreePine className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="text-stone-600 bg-stone-50 border-stone-200">زيتونة #{p.parcel_number}</Badge>
                  <button onClick={() => openEdit(p)} className="text-stone-300 hover:text-emerald-600"><Pencil className="w-4 h-4" /></button>
                  <button onClick={() => remove(p.id)} className="text-stone-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              <h3 className="font-semibold text-stone-800">{p.producer_name || "—"}</h3>
              <p className="text-sm text-stone-500 mt-1">الصنف: {p.variety || "—"}</p>
              <div className="mt-3 pt-3 border-t border-stone-100 grid grid-cols-2 gap-2 text-xs text-stone-500">
                <span className="flex items-center gap-1"><Ruler className="w-3.5 h-3.5" /> {p.surface_ha || 0} هكتار</span>
                <span className="flex items-center gap-1"><TreePine className="w-3.5 h-3.5" /> {p.tree_count || 0} شجرة</span>
                <span>الري: {p.irrigation_type || "—"}</span>
                <span>العمر: {p.planting_age || 0} سنة</span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}