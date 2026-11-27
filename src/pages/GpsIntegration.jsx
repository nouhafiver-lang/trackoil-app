import React, { useState, useEffect } from "react";
import { appClient } from "@/api/appClient";
import { Map as MapIcon, Plus, X, Navigation, AlertTriangle, CheckCircle2, RefreshCw, Link2 } from "lucide-react";
import { MapContainer, TileLayer, CircleMarker, Popup, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { PageHeader, Card, LoadingState, EmptyState, Badge } from "@/components/ui/shared";

const MOROCCO = [31.7, -7.0];
const EMPTY = { name: "Shab GPS", provider: "shab_gps", base_url: "", api_key_env: "SHAB_GPS_API_KEY", active: false };

export default function GpsIntegration() {
  const [loading, setLoading] = useState(true);
  const [connections, setConnections] = useState([]);
  const [transports, setTransports] = useState([]);
  const [positions, setPositions] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState(null);
  const [selectedTransport, setSelectedTransport] = useState("");
  const [plate, setPlate] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => { load(); }, []);

  async function load() {
    try {
      const [c, t, p] = await Promise.all([
        appClient.entities.GpsConnection.list("-created_date").catch(() => []),
        appClient.entities.Transport.list("-created_date").catch(() => []),
        appClient.entities.GpsPosition.list("-recorded_at").catch(() => []),
      ]);
      setConnections(c || []);
      setTransports(t || []);
      setPositions(p || []);
      if ((c || []).length) checkStatus();
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function checkStatus() {
    try {
      const res = await appClient.functions.invoke("shabGps", { action: "status" });
      setStatus(res.data);
    } catch (e) {
      setStatus({ configured: false, missing: [e?.response?.data?.error || e?.message || "تعذر الاتصال بالخدمة"] });
    }
  }

  function openAdd() { setEditId(null); setForm(EMPTY); setShowForm(true); }
  function openEdit(c) {
    setEditId(c.id);
    setForm({ name: c.name || "", provider: c.provider || "shab_gps", base_url: c.base_url || "", api_key_env: c.api_key_env || "SHAB_GPS_API_KEY", active: Boolean(c.active) });
    setShowForm(true);
  }

  async function save(e) {
    e.preventDefault();
    if (editId) await appClient.entities.GpsConnection.update(editId, form);
    else await appClient.entities.GpsConnection.create(form);
    setShowForm(false); setForm(EMPTY); setEditId(null); load();
  }

  async function associateVehicle() {
    if (!selectedTransport || !plate) return;
    setBusy(true); setMessage("");
    try {
      await appClient.entities.Transport.update(selectedTransport, { truck_plate: plate });
      setMessage("تم ربط المركبة بعملية النقل.");
      load();
    } catch (e) {
      setMessage(e?.message || "تعذر ربط المركبة");
    } finally { setBusy(false); }
  }

  async function syncPositions() {
    if (!selectedTransport || !plate) { setMessage("اختر عملية نقل وأدخل رقم المركبة أولاً."); return; }
    setBusy(true); setMessage("");
    try {
      const res = await appClient.functions.invoke("shabGps", {
        action: "sync", base_url: connections[0]?.base_url || "",
        transport_id: selectedTransport, vehicle_plate: plate,
      });
      if (res.data?.configured) {
        setMessage(res.data?.ok ? `تم استيراد ${res.data.imported || 0} موقع.` : "فشلت المزامنة — راجع الإعدادات.");
        load();
      } else {
        setMessage(`غير مُهيأ: ${(res.data?.missing || []).join(" · ")}`);
      }
    } catch (e) {
      setMessage(e?.response?.data?.error || e?.message || "تعذرت المزامنة. تحقق من المفتاح والعنوان.");
    } finally { setBusy(false); }
  }

  if (loading) return <LoadingState />;
  const inputCls = "w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500";
  const missing = status?.missing || [];

  const byTransport = {};
  positions.forEach(p => { (byTransport[p.transport_id] ||= []).push(p); });
  Object.keys(byTransport).forEach(k => byTransport[k].sort((a, b) => new Date(a.recorded_at) - new Date(b.recorded_at)));
  const route = selectedTransport ? (byTransport[selectedTransport] || []).map(p => [p.lat, p.lng]) : [];
  const latest = positions.slice(0, 1);

  return (
    <div dir="rtl" className="p-8">
      <PageHeader title="تتبع GPS — Shab GPS" subtitle="ربط المركبات بعمليات النقل، عرض المسارات، التأخيرات والتوقفات" actionLabel="إضافة اتصال" onAction={openAdd} icon={Plus} />

      {message && <div className="mb-4 text-sm bg-blue-50 border border-blue-100 text-blue-800 rounded-lg p-3">{message}</div>}

      <Card className={`p-5 mb-6 ${status?.configured ? "border-emerald-200 bg-emerald-50/40" : "border-amber-200 bg-amber-50/40"}`}>
        <div className="flex items-start gap-3">
          {status?.configured ? <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5" /> : <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />}
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-stone-800">{status?.configured ? "اتصال GPS جاهز" : "اتصال GPS يحتاج إلى إعداد"}</h3>
            {!status?.configured && (
              <div className="mt-2 text-xs text-stone-600 space-y-1">
                <p>لتشغيل التتبع الحقيقي، يجب توفير:</p>
                <ul className="list-disc pr-5 space-y-0.5">
                  <li>عنوان API الخاص بـ Shab GPS (<span className="font-mono">base_url</span>).</li>
                  <li>سر <span className="font-mono">SHAB_GPS_API_KEY</span> في صفحة «Secrets».</li>
                  <li>توثيق نقاط النهاية (endpoints) وتنسيق بيانات المواقع.</li>
                  <li>معرّف المركبة/الجهاز لكل شاحنة.</li>
                </ul>
                {missing.length > 0 && <p className="text-amber-700 mt-2">المفقود حالياً: {missing.join(" · ")}</p>}
              </div>
            )}
          </div>
        </div>
      </Card>

      {showForm && (
        <Card className="p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-stone-700">{editId ? "تعديل اتصال GPS" : "إضافة اتصال GPS"}</h3>
            <button onClick={() => setShowForm(false)}><X className="w-4 h-4 text-stone-400" /></button>
          </div>
          <form onSubmit={save} className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input required placeholder="اسم الاتصال" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className={inputCls} />
            <select value={form.provider} onChange={e => setForm({ ...form, provider: e.target.value })} className={inputCls}>
              <option value="shab_gps">Shab GPS</option>
              <option value="generic">مزود عام</option>
            </select>
            <input placeholder="عنوان API (https://...)" value={form.base_url} onChange={e => setForm({ ...form, base_url: e.target.value })} className={inputCls} />
            <input placeholder="اسم متغير السر" value={form.api_key_env} onChange={e => setForm({ ...form, api_key_env: e.target.value })} className={inputCls} />
            <label className="flex items-center gap-2 text-sm text-stone-700 px-1">
              <input type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} className="w-4 h-4 accent-emerald-600" /> مُفعّل
            </label>
            <div className="md:col-span-3 flex gap-2">
              <button type="submit" className="px-5 py-2 bg-emerald-600 text-white text-sm rounded-lg hover:bg-emerald-700">حفظ</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 bg-stone-100 text-stone-600 text-sm rounded-lg">إلغاء</button>
            </div>
          </form>
        </Card>
      )}

      <Card className="p-5 mb-6">
        <h3 className="text-sm font-semibold text-stone-800 mb-3 flex items-center gap-2"><Link2 className="w-4 h-4 text-emerald-600" /> ربط مركبة بعملية نقل</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select value={selectedTransport} onChange={e => setSelectedTransport(e.target.value)} className={inputCls}>
            <option value="">اختر عملية نقل</option>
            {transports.map(t => <option key={t.id} value={t.id}>{t.direction === "aval" ? "صادر" : "وارد"} — {t.truck_plate || t.transporter_name || t.id.slice(-6)}</option>)}
          </select>
          <input placeholder="رقم المركبة" value={plate} onChange={e => setPlate(e.target.value)} className={inputCls} />
          <button onClick={associateVehicle} disabled={busy} className="px-4 py-2 bg-stone-800 text-white text-sm rounded-lg hover:bg-stone-900 disabled:opacity-50">ربط المركبة</button>
          <button onClick={syncPositions} disabled={busy} className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-600 text-white text-sm rounded-lg hover:bg-emerald-700 disabled:opacity-50">
            <RefreshCw className={`w-4 h-4 ${busy ? "animate-spin" : ""}`} /> مزامنة المواقع
          </button>
        </div>
        {connections.length > 0 && <p className="text-xs text-stone-400 mt-2">الاتصال: {connections[0].name} — {connections[0].base_url || "بدون عنوان"}</p>}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <Card className="overflow-hidden p-0">
            <div style={{ height: "460px" }}>
              <MapContainer center={MOROCCO} zoom={6} style={{ height: "100%", width: "100%" }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" />
                {positions.map((p, i) => (
                  <CircleMarker key={i} center={[p.lat, p.lng]} radius={8}
                    pathOptions={{ color: p.delay_flag ? "#f59e0b" : p.stop_flag ? "#ef4444" : "#10b981", fillColor: p.delay_flag ? "#f59e0b" : p.stop_flag ? "#ef4444" : "#10b981", fillOpacity: 0.8 }}>
                    <Popup>
                      <strong>{p.vehicle_plate || "مركبة"}</strong><br />
                      {p.status} · {p.speed || 0} كم/س<br />
                      {p.recorded_at ? new Date(p.recorded_at).toLocaleString("fr-MA") : ""}
                    </Popup>
                  </CircleMarker>
                ))}
                {route.length > 1 && <Polyline positions={route} pathOptions={{ color: "#10b981", dashArray: "6 6" }} />}
              </MapContainer>
            </div>
          </Card>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-stone-700 flex items-center gap-2"><Navigation className="w-4 h-4 text-emerald-600" /> آخر المواقع</h3>
          {positions.length === 0 ? (
            <EmptyState icon={MapIcon} title="لا توجد مواقع GPS" subtitle="اربط مركبة وزامن المواقع" />
          ) : (
            <div className="space-y-2 max-h-[420px] overflow-y-auto">
              {positions.slice(0, 40).map((p, i) => (
                <Card key={i} className="p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-semibold text-stone-800">{p.vehicle_plate || "—"}</span>
                    <div className="flex gap-1">
                      {p.delay_flag && <Badge className="text-amber-700 bg-amber-50 border-amber-200">تأخر</Badge>}
                      {p.stop_flag && <Badge className="text-red-700 bg-red-50 border-red-200">توقف</Badge>}
                    </div>
                  </div>
                  <p className="text-xs text-stone-500">{p.lat?.toFixed(4)}, {p.lng?.toFixed(4)} · {p.speed || 0} كم/س</p>
                  <p className="text-[11px] text-stone-400">{p.recorded_at ? new Date(p.recorded_at).toLocaleString("fr-MA") : ""}</p>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}