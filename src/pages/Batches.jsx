import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Package, Plus, Droplet, TrendingUp, Trash2 } from "lucide-react";
import { PageHeader, Card, LoadingState, EmptyState, Badge } from "@/components/ui/shared";
import { statusColor, gradeColor } from "@/lib/qualityEngine";
import { trackEvent } from "@/lib/googleTracking";
import { useRole } from "@/lib/userRole";
import { canWrite } from "@/lib/roles";
import { offlineList, offlineCreate, offlineDelete } from "@/lib/offlineApi";

export default function Batches() {
  const [loading, setLoading] = useState(true);
  const [batches, setBatches] = useState([]);
  const [harvests, setHarvests] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ selectedHarvests: [], unit_code: "MHJ01" });
  const role = useRole();
  const writable = role ? canWrite(role, "/batches") : false;

  useEffect(() => { load(); }, []);

  async function load() {
    try {
      const [data, harvestData] = await Promise.all([
        offlineList("Batch"),
        offlineList("Harvest"),
      ]);
      setBatches(data || []);
      setHarvests(harvestData || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (form.selectedHarvests.length === 0) return;
    const selected = harvests.filter(h => form.selectedHarvests.includes(h.id));
    const totalVolume = selected.reduce((sum, h) => sum + (h.volume_kg || 0), 0) * 0.2;
    const batchNum = String(batches.length + 1).padStart(3, "0");
    const batchCode = `${form.unit_code}-01-${batchNum}`;
    await offlineCreate("Batch", {
      batch_code: batchCode,
      unit_code: form.unit_code,
      harvest_ids: form.selectedHarvests,
      producer_names: [...new Set(selected.map(h => h.producer_name).filter(Boolean))],
      status: "جديد",
      total_volume: Math.round(totalVolume),
      quality_score: 0,
      grade: "",
      created_at_label: new Date().toLocaleDateString("ar-MA"),
    });
    trackEvent("add_lot", { batch_code: batchCode, volume_liters: Math.round(totalVolume), harvests_count: form.selectedHarvests.length });
    setForm({ selectedHarvests: [], unit_code: "MHJ01" });
    setShowForm(false);
    load();
  }

  async function remove(id) {
    if (!confirm("تأكيد حذف الدفعة؟")) return;
    try { await offlineDelete("Batch", id); load(); } catch (e) {}
  }

  function toggleHarvest(id) {
    setForm(prev => ({
      ...prev,
      selectedHarvests: prev.selectedHarvests.includes(id)
        ? prev.selectedHarvests.filter(h => h !== id)
        : [...prev.selectedHarvests, id]
    }));
  }

  if (loading) return <LoadingState />;

  return (
    <div dir="rtl" className="p-8">
      <PageHeader title="دفعات الإنتاج" subtitle="إدارة دفعات إنتاج زيت الزيتون وربطها بعمليات الجني" actionLabel={writable ? "دفعة جديدة" : undefined} onAction={writable ? () => setShowForm(true) : undefined} icon={Plus} />

      {showForm && (
        <Card className="p-6 mb-6">
          <form onSubmit={handleSubmit}>
            <h3 className="text-sm font-semibold text-stone-700 mb-3">اختر محاصيل الزيتون المرتبطة بالدفعة</h3>
            {harvests.length === 0 ? (
              <p className="text-sm text-stone-400">لا توجد محاصيل متاحة. أضف محاصيل أولاً.</p>
            ) : (
              <div className="space-y-2 mb-4 max-h-64 overflow-y-auto">
                {harvests.map((h) => (
                  <label key={h.id} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${form.selectedHarvests.includes(h.id) ? "border-emerald-300 bg-emerald-50" : "border-stone-200 hover:bg-stone-50"}`}>
                    <input type="checkbox" checked={form.selectedHarvests.includes(h.id)} onChange={() => toggleHarvest(h.id)} className="w-4 h-4 accent-emerald-600" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-stone-800">{h.harvest_code || "—"}</p>
                      <p className="text-xs text-stone-500">{h.producer_name} — {h.volume_kg} كغ — {h.harvest_date ? new Date(h.harvest_date).toLocaleDateString("ar-MA") : ""}</p>
                    </div>
                  </label>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <button type="submit" disabled={form.selectedHarvests.length === 0} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg">إنشاء الدفعة</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-sm font-medium rounded-lg">إلغاء</button>
            </div>
          </form>
        </Card>
      )}

      {batches.length === 0 ? (
        <EmptyState icon={Package} title="لا توجد دفعات" subtitle="ابدأ بإنشاء أول دفعة" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {batches.map((b) => (
            <Card key={b.id} className="p-5 hover:shadow-md transition-shadow h-full relative group">
              {writable && (
                <button
                  onClick={(e) => { e.preventDefault(); remove(b.id); }}
                  className="absolute top-3 left-3 text-stone-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"
                  title="حذف"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <Link to={`/batches/${b.id}`} className="block">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-11 h-11 bg-emerald-50 rounded-lg flex items-center justify-center">
                    <Package className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div className="flex gap-1.5">
                    {b.grade && <Badge className={gradeColor(b.grade)}>{b.grade}</Badge>}
                    <Badge className={statusColor(b.status)}>{b.status}</Badge>
                  </div>
                </div>
                <h3 className="font-mono text-sm font-semibold text-stone-800">{b.batch_code}</h3>
                <div className="mt-3 pt-3 border-t border-stone-100 space-y-1.5 text-xs text-stone-500">
                  <p className="flex items-center gap-1.5"><Droplet className="w-3.5 h-3.5" /> {b.total_volume || 0} لتر</p>
                  <p className="flex items-center gap-1.5"><TrendingUp className="w-3.5 h-3.5" /> الجودة: {b.quality_score || 0}/100</p>
                  {b.producer_names && b.producer_names.length > 0 && (
                    <p>{b.producer_names.length} منتج</p>
                  )}
                </div>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}