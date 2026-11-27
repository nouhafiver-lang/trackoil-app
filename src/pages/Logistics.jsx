import React, { useState, useEffect } from "react";
import { appClient } from "@/api/appClient";
import { Truck, Droplet, Plus, X, Navigation, MapPin, Trash2 } from "lucide-react";
import { PageHeader, Card, LoadingState, EmptyState, Badge } from "@/components/ui/shared";
import { gradeColor as oilGradeColor, OIL_CLASSIFICATION_NOTE } from "@/lib/oilClassification";
import { trackEvent } from "@/lib/googleTracking";

export default function Logistics() {
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("amont");
  const [amont, setAmont] = useState([]);
  const [aval, setAval] = useState([]);
  const [batches, setBatches] = useState([]);
  const [showAmontForm, setShowAmontForm] = useState(false);
  const [showAvalForm, setShowAvalForm] = useState(false);
  const [amontForm, setAmontForm] = useState({ producer_name: "", parcel_number: "", harvest_type: "يدوي", transport_type: "vrac", transport_date: "", transport_time: "", gps_lat: "", gps_lng: "", driver: "", olive_state: "طازجة", volume_kg: "" });
  const [avalForm, setAvalForm] = useState({ batch_id: "", quality_grade: "Extra vierge", packaging_type: "bidon", destination_type: "stockage", recipient: "", transporter: "", quantity_liters: "", ship_date: "" });

  useEffect(() => { load(); }, []);

  async function load() {
    try {
      const [amontData, avalData, batchData] = await Promise.all([
        appClient.entities.OliveTransport.list("-created_date"),
        appClient.entities.Shipment.list("-created_date"),
        appClient.entities.Batch.list(),
      ]);
      setAmont(amontData || []);
      setAval(avalData || []);
      setBatches(batchData || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }

  function captureGPS() {
    if (!navigator.geolocation) { alert("GPS غير متوفر"); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => setAmontForm(f => ({ ...f, gps_lat: pos.coords.latitude.toFixed(6), gps_lng: pos.coords.longitude.toFixed(6) })),
      () => alert("تعذر الحصول على الموقع. فعّل GPS.")
    );
  }

  async function handleAmontSubmit(e) {
    e.preventDefault();
    const now = new Date();
    await appClient.entities.OliveTransport.create({
      ...amontForm,
      transport_date: amontForm.transport_date || now.toISOString().slice(0, 10),
      transport_time: amontForm.transport_time || now.toTimeString().slice(0, 5),
      gps_lat: amontForm.gps_lat ? parseFloat(amontForm.gps_lat) : null,
      gps_lng: amontForm.gps_lng ? parseFloat(amontForm.gps_lng) : null,
      volume_kg: amontForm.volume_kg ? parseFloat(amontForm.volume_kg) : null,
    });
    trackEvent("add_transport_amont", { transport_type: amontForm.transport_type });
    setAmontForm({ producer_name: "", parcel_number: "", harvest_type: "يدوي", transport_type: "vrac", transport_date: "", transport_time: "", gps_lat: "", gps_lng: "", driver: "", olive_state: "طازجة", volume_kg: "" });
    setShowAmontForm(false);
    load();
  }

  async function handleAvalSubmit(e) {
    e.preventDefault();
    const batch = batches.find(b => b.id === avalForm.batch_id);
    const shipCode = `SHP-${String(aval.length + 1).padStart(3, "0")}`;
    await appClient.entities.Shipment.create({
      batch_id: avalForm.batch_id,
      batch_code: batch?.batch_code || "",
      ship_code: shipCode,
      ship_date: avalForm.ship_date || new Date().toISOString().slice(0, 10),
      quantity_liters: parseFloat(avalForm.quantity_liters) || 0,
      recipient: avalForm.recipient,
      transporter: avalForm.transporter,
      quality_grade: avalForm.quality_grade,
      packaging_type: avalForm.packaging_type,
      destination_type: avalForm.destination_type,
      status: "قيد الشحن",
    });
    trackEvent("add_transport_aval", { quality_grade: avalForm.quality_grade });
    setAvalForm({ batch_id: "", quality_grade: "Extra vierge", packaging_type: "bidon", destination_type: "stockage", recipient: "", transporter: "", quantity_liters: "", ship_date: "" });
    setShowAvalForm(false);
    load();
  }

  async function removeAmont(id) { if (confirm("تأكيد الحذف؟")) { await appClient.entities.OliveTransport.delete(id); load(); } }
  async function removeAval(id) { if (confirm("تأكيد الحذف؟")) { await appClient.entities.Shipment.delete(id); load(); } }

  if (loading) return <LoadingState />;
  const inputCls = "w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500";

  return (
    <div dir="rtl" className="p-8">
      <PageHeader title="اللوجستيك" subtitle="النقل الأمامي (الزيتون) والنقل الخلفي (الزيت)" actionLabel="خريطة مباشرة" actionTo="/logistics-map" icon={MapPin} />

      <div className="flex gap-2 mb-6">
        <button onClick={() => setTab("amont")} className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 ${tab === "amont" ? "bg-emerald-600 text-white" : "bg-white border border-stone-200 text-stone-600"}`}>
          <Truck className="w-4 h-4" /> النقل الأمامي (زيتون)
        </button>
        <button onClick={() => setTab("aval")} className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 ${tab === "aval" ? "bg-emerald-600 text-white" : "bg-white border border-stone-200 text-stone-600"}`}>
          <Droplet className="w-4 h-4" /> النقل الخلفي (زيت)
        </button>
      </div>

      {tab === "amont" ? (
        <div>
          <div className="mb-4">
            <button onClick={() => setShowAmontForm(!showAmontForm)} className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg">
              <Plus className="w-4 h-4" /> نقل أمامي جديد
            </button>
          </div>

          {showAmontForm && (
            <Card className="p-6 mb-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-stone-700">نقل الزيتون من الحقل إلى وحدة الطحن</h3>
                <button onClick={() => setShowAmontForm(false)}><X className="w-4 h-4 text-stone-400" /></button>
              </div>
              <form onSubmit={handleAmontSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input required placeholder="المنتج *" value={amontForm.producer_name} onChange={e => setAmontForm({ ...amontForm, producer_name: e.target.value })} className={inputCls} />
                <input placeholder="رقم الحقل" value={amontForm.parcel_number} onChange={e => setAmontForm({ ...amontForm, parcel_number: e.target.value })} className={inputCls} />
                <select value={amontForm.harvest_type} onChange={e => setAmontForm({ ...amontForm, harvest_type: e.target.value })} className={inputCls}>
                  <option value="يدوي">حصاد يدوي</option>
                  <option value="ميكانيكي">ميكانيكي</option>
                  <option value="تساقط">تساقط</option>
                </select>
                <select required value={amontForm.transport_type} onChange={e => setAmontForm({ ...amontForm, transport_type: e.target.value })} className={inputCls}>
                  <option value="vrac">نوع النقل: vrac (سائب)</option>
                  <option value="caisse">نوع النقل: caisse (صناديق)</option>
                  <option value="sachet">نوع النقل: sachet (أكياس)</option>
                </select>
                <input type="date" value={amontForm.transport_date} onChange={e => setAmontForm({ ...amontForm, transport_date: e.target.value })} className={inputCls} />
                <input type="time" value={amontForm.transport_time} onChange={e => setAmontForm({ ...amontForm, transport_time: e.target.value })} className={inputCls} />
                <input placeholder="خط العرض" value={amontForm.gps_lat} onChange={e => setAmontForm({ ...amontForm, gps_lat: e.target.value })} className={inputCls} />
                <input placeholder="خط الطول" value={amontForm.gps_lng} onChange={e => setAmontForm({ ...amontForm, gps_lng: e.target.value })} className={inputCls} />
                <button type="button" onClick={captureGPS} className="px-3 py-2 bg-blue-50 text-blue-600 border border-blue-200 rounded-lg text-sm flex items-center justify-center gap-1.5 hover:bg-blue-100">
                  <Navigation className="w-4 h-4" /> التقاط GPS تلقائي
                </button>
                <input placeholder="السائق" value={amontForm.driver} onChange={e => setAmontForm({ ...amontForm, driver: e.target.value })} className={inputCls} />
                <select value={amontForm.olive_state} onChange={e => setAmontForm({ ...amontForm, olive_state: e.target.value })} className={inputCls}>
                  <option value="طازجة">حالة الزيتون: طازجة</option>
                  <option value="متوسطة">متوسطة</option>
                  <option value="متخمرة">متخمرة</option>
                </select>
                <input type="number" placeholder="الكمية (كغ)" value={amontForm.volume_kg} onChange={e => setAmontForm({ ...amontForm, volume_kg: e.target.value })} className={inputCls} />
                <div className="md:col-span-3 flex gap-2">
                  <button type="submit" className="px-5 py-2 bg-emerald-600 text-white text-sm rounded-lg hover:bg-emerald-700">حفظ</button>
                  <button type="button" onClick={() => setShowAmontForm(false)} className="px-5 py-2 bg-stone-100 text-stone-600 text-sm rounded-lg">إلغاء</button>
                </div>
              </form>
            </Card>
          )}

          {amont.length === 0 ? (
            <EmptyState icon={Truck} title="لا نقل أمامي مسجل" subtitle="أضف أول نقل زيتون من الحقل" />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {amont.map((t) => (
                <Card key={t.id} className="p-5 hover:shadow-md transition-shadow relative group">
                  <button onClick={() => removeAmont(t.id)} className="absolute top-3 left-3 text-stone-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"><Trash2 className="w-4 h-4" /></button>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 bg-amber-50 rounded-lg flex items-center justify-center"><Truck className="w-5 h-5 text-amber-600" /></div>
                    <div>
                      <p className="text-sm font-semibold text-stone-800">{t.producer_name}</p>
                      <p className="text-xs text-stone-400">حقل #{t.parcel_number || "—"}</p>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-xs text-stone-500">
                    <p className="flex items-center gap-1.5"><Truck className="w-3.5 h-3.5" /> {t.transport_type} — {t.harvest_type}</p>
                    <p>السائق: {t.driver || "—"}</p>
                    <p>حالة الزيتون: {t.olive_state}</p>
                    {t.volume_kg != null && <p>الكمية: {t.volume_kg} كغ</p>}
                    <p>{t.transport_date} {t.transport_time}</p>
                    {t.gps_lat != null && <p className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> {t.gps_lat}, {t.gps_lng}</p>}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div>
          <div className="mb-4">
            <button onClick={() => setShowAvalForm(!showAvalForm)} className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg">
              <Plus className="w-4 h-4" /> شحن زيت جديد
            </button>
          </div>

          {showAvalForm && (
            <Card className="p-6 mb-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-stone-700">شحن زيت إلى التخزين / التصدير</h3>
                <button onClick={() => setShowAvalForm(false)}><X className="w-4 h-4 text-stone-400" /></button>
              </div>
              <form onSubmit={handleAvalSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <select required value={avalForm.batch_id} onChange={e => setAvalForm({ ...avalForm, batch_id: e.target.value })} className={inputCls}>
                  <option value="">اختر الدفعة *</option>
                  {batches.map(b => <option key={b.id} value={b.id}>{b.batch_code}</option>)}
                </select>
                <select value={avalForm.quality_grade} onChange={e => setAvalForm({ ...avalForm, quality_grade: e.target.value })} className={inputCls}>
                  <option value="Extra vierge">Extra vierge (بكر ممتاز)</option>
                  <option value="Vierge">Vierge (بكر)</option>
                  <option value="Lampante">Lampante (لامبانت)</option>
                </select>
                <select value={avalForm.packaging_type} onChange={e => setAvalForm({ ...avalForm, packaging_type: e.target.value })} className={inputCls}>
                  <option value="vrac">vrac (سائب)</option>
                  <option value="bidon">bidon (قنينة)</option>
                  <option value="fût">fût (برميل)</option>
                  <option value="bouteille">bouteille (زجاجة)</option>
                  <option value="conteneur">conteneur (حاوية)</option>
                </select>
                <select value={avalForm.destination_type} onChange={e => setAvalForm({ ...avalForm, destination_type: e.target.value })} className={inputCls}>
                  <option value="stockage">stockage (تخزين)</option>
                  <option value="export">export (تصدير)</option>
                  <option value="distribution">distribution (توزيع)</option>
                </select>
                <input placeholder="المستلم / الوجهة" value={avalForm.recipient} onChange={e => setAvalForm({ ...avalForm, recipient: e.target.value })} className={inputCls} />
                <input placeholder="الناقل" value={avalForm.transporter} onChange={e => setAvalForm({ ...avalForm, transporter: e.target.value })} className={inputCls} />
                <input type="number" placeholder="الكمية (لتر)" value={avalForm.quantity_liters} onChange={e => setAvalForm({ ...avalForm, quantity_liters: e.target.value })} className={inputCls} />
                <input type="date" value={avalForm.ship_date} onChange={e => setAvalForm({ ...avalForm, ship_date: e.target.value })} className={inputCls} />
                <div className="md:col-span-3 flex gap-2">
                  <button type="submit" className="px-5 py-2 bg-emerald-600 text-white text-sm rounded-lg hover:bg-emerald-700">حفظ</button>
                  <button type="button" onClick={() => setShowAvalForm(false)} className="px-5 py-2 bg-stone-100 text-stone-600 text-sm rounded-lg">إلغاء</button>
                </div>
              </form>
              <p className="text-xs text-stone-400 mt-3 bg-stone-50 p-3 rounded-lg">{OIL_CLASSIFICATION_NOTE}</p>
            </Card>
          )}

          {aval.length === 0 ? (
            <EmptyState icon={Droplet} title="لا شحنات زيت مسجلة" subtitle="أضف أول شحن زيت" />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {aval.map((s) => (
                <Card key={s.id} className="p-5 hover:shadow-md transition-shadow relative group">
                  <button onClick={() => removeAval(s.id)} className="absolute top-3 left-3 text-stone-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"><Trash2 className="w-4 h-4" /></button>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 bg-emerald-50 rounded-lg flex items-center justify-center"><Droplet className="w-5 h-5 text-emerald-600" /></div>
                    <div>
                      <p className="text-sm font-semibold text-stone-800 font-mono">{s.ship_code || "—"}</p>
                      <p className="text-xs text-stone-400">{s.batch_code || "—"}</p>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-xs text-stone-500">
                    {s.quality_grade && <Badge className={oilGradeColor(s.quality_grade)}>{s.quality_grade}</Badge>}
                    <p>المستلم: {s.recipient || "—"}</p>
                    <p>الناقل: {s.transporter || "—"}</p>
                    <p>التعبئة: {s.packaging_type} — {s.destination_type}</p>
                    {s.quantity_liters != null && <p>الكمية: {s.quantity_liters} لتر</p>}
                    <p>{s.ship_date ? new Date(s.ship_date).toLocaleDateString("ar-MA") : ""}</p>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}