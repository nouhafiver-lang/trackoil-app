import React, { useState, useEffect } from "react";
import { appClient } from "@/api/appClient";
import { Users, Plus, X, Phone, MapPin, Award, Trash2, Pencil } from "lucide-react";
import { PageHeader, Card, LoadingState, EmptyState, Badge } from "@/components/ui/shared";
import SmartFill from "@/components/SmartFill";

export default function Producers() {
  const [loading, setLoading] = useState(true);
  const [producers, setProducers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ name: "", region: "", address: "", phone: "", producer_number: "" });

  useEffect(() => { load(); }, []);

  async function load() {
    try {
      const data = await appClient.entities.Producer.list();
      setProducers(data || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }

  function openAdd() {
    setEditId(null);
    setForm({ name: "", region: "", address: "", phone: "", producer_number: "" });
    setShowForm(true);
  }

  function openEdit(p) {
    setEditId(p.id);
    setForm({ name: p.name || "", region: p.region || "", address: p.address || "", phone: p.phone || "", producer_number: p.producer_number || "" });
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const producerNumber = form.producer_number || String(producers.length + 1).padStart(3, "0");
    if (editId) {
      await appClient.entities.Producer.update(editId, { ...form, producer_number: producerNumber });
    } else {
      await appClient.entities.Producer.create({
        ...form,
        zone_code: "Z01",
        group_code: "A0",
        producer_number: producerNumber,
        trust_score: 50,
      });
    }
    setForm({ name: "", region: "", address: "", phone: "", producer_number: "" });
    setEditId(null);
    setShowForm(false);
    load();
  }

  async function remove(id) {
    if (!confirm("تأكيد حذف المنتج؟")) return;
    try { await appClient.entities.Producer.delete(id); load(); } catch (e) {}
  }

  if (loading) return <LoadingState />;

  return (
    <div dir="rtl" className="p-8">
      <PageHeader
        title="المنتجين"
        subtitle="إدارة منتجي الزيتون المسجلين"
        actionLabel="إضافة منتج"
        onAction={openAdd}
        icon={Plus}
      />

      {showForm && (
        <Card className="p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-stone-700">{editId ? "تعديل منتج" : "إضافة منتج"}</h3>
            <button onClick={() => setShowForm(false)}><X className="w-4 h-4 text-stone-400" /></button>
          </div>
          <SmartFill entityName="منتج زيتون" fields={[{key:"name",label:"الاسم الكامل",type:"text"},{key:"region",label:"المنطقة",type:"text"},{key:"phone",label:"الهاتف",type:"text"},{key:"address",label:"العنوان",type:"text"},{key:"producer_number",label:"رقم المنتج",type:"text"}]} onFill={data => setForm(prev => ({ ...prev, ...data }))} />
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">الاسم الكامل *</label>
              <input type="text" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">رقم المنتج</label>
              <input type="text" value={form.producer_number} placeholder="تلقائي" onChange={e => setForm({ ...form, producer_number: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">المنطقة</label>
              <input type="text" value={form.region} onChange={e => setForm({ ...form, region: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">الهاتف</label>
              <input type="text" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-stone-700 mb-1">العنوان</label>
              <input type="text" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm" />
            </div>
            <div className="md:col-span-2 flex gap-2">
              <button type="submit" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg">{editId ? "تحديث" : "حفظ"}</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-sm font-medium rounded-lg">إلغاء</button>
            </div>
          </form>
        </Card>
      )}

      {producers.length === 0 ? (
        <EmptyState icon={Users} title="لا يوجد منتجون" subtitle="ابدأ بإضافة أول منتج" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {producers.map((p) => (
            <Card key={p.id} className="p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="w-11 h-11 bg-emerald-50 rounded-lg flex items-center justify-center">
                  <Users className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="text-stone-600 bg-stone-50 border-stone-200">Z01A0{p.producer_number || "000"}</Badge>
                  <button onClick={() => openEdit(p)} className="text-stone-300 hover:text-emerald-600"><Pencil className="w-4 h-4" /></button>
                  <button onClick={() => remove(p.id)} className="text-stone-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              <h3 className="font-semibold text-stone-800">{p.name}</h3>
              {p.region && (
                <p className="text-sm text-stone-500 mt-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {p.region}
                </p>
              )}
              {p.phone && (
                <p className="text-sm text-stone-500 mt-1 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" /> {p.phone}
                </p>
              )}
              {p.trust_score != null && (
                <div className="mt-3 pt-3 border-t border-stone-100">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-stone-500 flex items-center gap-1"><Award className="w-3.5 h-3.5" /> نسبة الثقة</span>
                    <span className="text-xs font-medium text-stone-700">{p.trust_score}%</span>
                  </div>
                  <div className="w-full bg-stone-100 rounded-full h-1.5">
                    <div className="h-1.5 bg-emerald-500 rounded-full" style={{ width: `${p.trust_score}%` }} />
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}