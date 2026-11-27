import React, { useState, useEffect } from "react";
import { appClient } from "@/api/appClient";
import { useLanguage } from "@/lib/LanguageContext";
import { useTranslation } from "@/lib/i18n";
import { Map as MapIcon, X, Navigation, Truck, Trash2 } from "lucide-react";
import { MapContainer, TileLayer, CircleMarker, Popup, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { PageHeader, Card, LoadingState, EmptyState } from "@/components/ui/shared";

const MOROCCO = [31.7, -7.0];
const STATUS_COLOR = { "في الطريق": "#10b981", "متوقف": "#f59e0b", "تم التسليم": "#3b82f6" };

export default function LogisticsMap() {
  const { lang } = useLanguage();
  const { t } = useTranslation(lang);
  const isRTL = lang === 'ar';
  const [shipments, setShipments] = useState([]);
  const [tracking, setTracking] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ shipment_id: "", lat: "", lng: "", speed: "", status: "في الطريق" });

  useEffect(() => { load(); }, []);

  async function load() {
    try {
      const [ships, tracks] = await Promise.all([
        appClient.entities.Shipment.list(),
        appClient.entities.Tracking.list(),
      ]);
      setShipments(ships || []);
      setTracking(tracks || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function addPoint(e) {
    e.preventDefault();
    try {
      const ship = shipments.find(s => s.id === form.shipment_id);
      await appClient.entities.Tracking.create({
        shipment_id: form.shipment_id,
        ship_code: ship?.ship_code || "",
        lat: Number(form.lat),
        lng: Number(form.lng),
        speed: Number(form.speed) || 0,
        timestamp: new Date().toISOString(),
        status: form.status,
      });
      setForm({ shipment_id: "", lat: "", lng: "", speed: "", status: "في الطريق" });
      setShowForm(false);
      load();
    } catch (e) { console.error(e); }
  }

  async function removePoint(trackId) {
    if (!confirm(isRTL ? "تأكيد حذف نقطة التتبع؟" : "Confirmer la suppression du point GPS ?")) return;
    try { await appClient.entities.Tracking.delete(trackId); load(); } catch (e) {}
  }

  // latest position per shipment
  const latestByShip = {};
  tracking.forEach(tr => {
    const sid = tr.shipment_id;
    if (!latestByShip[sid] || new Date(tr.timestamp) > new Date(latestByShip[sid].timestamp)) {
      latestByShip[sid] = tr;
    }
  });
  const positions = Object.values(latestByShip);

  // route for selected shipment
  const route = selected
    ? tracking.filter(tr => tr.shipment_id === selected)
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
        .map(tr => [tr.lat, tr.lng])
    : [];

  if (loading) return <LoadingState />;
  const inputCls = "w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500";

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="p-8">
      <PageHeader title={t('logisticsNav')} subtitle={isRTL ? "مسارات الشحنات على الخريطة + تتبع GPS/IoT لحظي" : "Routes des expéditions + suivi GPS/IoT en temps réel"} actionLabel={isRTL ? "نقطة تتبع" : "Point GPS"} onAction={() => setShowForm(true)} icon={MapIcon} />

      {showForm && (
        <Card className="p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-stone-700">{isRTL ? "إضافة نقطة تتبع" : "Nouveau point GPS"}</h3>
            <button onClick={() => setShowForm(false)}><X className="w-4 h-4 text-stone-400" /></button>
          </div>
          <form onSubmit={addPoint} className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <select required value={form.shipment_id} onChange={e => setForm({ ...form, shipment_id: e.target.value })} className={inputCls}>
              <option value="">{isRTL ? "اختر شحنة" : "Choisir expédition"}</option>
              {shipments.map(s => <option key={s.id} value={s.id}>{s.ship_code || s.batch_code || s.id.slice(-6)}</option>)}
            </select>
            <input required type="number" step="any" placeholder={isRTL ? "خط العرض (lat)" : "Latitude"} value={form.lat} onChange={e => setForm({ ...form, lat: e.target.value })} className={inputCls} />
            <input required type="number" step="any" placeholder={isRTL ? "خط الطول (lng)" : "Longitude"} value={form.lng} onChange={e => setForm({ ...form, lng: e.target.value })} className={inputCls} />
            <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className={inputCls}>
              {Object.keys(STATUS_COLOR).map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <input type="number" placeholder={isRTL ? "السرعة km/h" : "Vitesse km/h"} value={form.speed} onChange={e => setForm({ ...form, speed: e.target.value })} className={inputCls} />
            <div className="md:col-span-3 flex gap-2">
              <button type="submit" className="px-5 py-2 bg-emerald-600 text-white text-sm rounded-lg hover:bg-emerald-700">{t('save')}</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 bg-stone-100 text-stone-600 text-sm rounded-lg">{t('cancel')}</button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <Card className="overflow-hidden p-0">
            <div style={{ height: "500px" }}>
              <MapContainer center={MOROCCO} zoom={6} style={{ height: "100%", width: "100%" }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" />
                {positions.map((p, i) => (
                  <CircleMarker key={i} center={[p.lat, p.lng]} radius={9} pathOptions={{ color: STATUS_COLOR[p.status] || "#10b981", fillColor: STATUS_COLOR[p.status] || "#10b981", fillOpacity: 0.8 }}
                    eventHandlers={{ click: () => setSelected(p.shipment_id) }}>
                    <Popup>
                      <strong>{p.ship_code || "Shipment"}</strong><br />
                      {p.status}<br />
                      {p.speed ? `${p.speed} km/h` : ""}<br />
                      {p.timestamp ? new Date(p.timestamp).toLocaleString() : ""}
                    </Popup>
                  </CircleMarker>
                ))}
                {route.length > 1 && (
                  <Polyline positions={route} pathOptions={{ color: "#10b981", dashArray: "6 6" }} />
                )}
              </MapContainer>
            </div>
          </Card>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-stone-700 flex items-center gap-2"><Truck className="w-4 h-4 text-emerald-600" /> {isRTL ? "الشحنات النشطة" : "Expéditions actives"}</h3>
          {positions.length === 0 ? (
            <EmptyState icon={Navigation} title={isRTL ? "ما كاين حتى تتبع" : "Aucun suivi GPS"} subtitle={isRTL ? "زيد نقطة تتبع" : "Ajoutez un point GPS"} />
          ) : (
            positions.map((p, i) => {
            const ship = shipments.find(s => s.id === p.shipment_id);
            const isSel = selected === p.shipment_id;
            return (
              <Card key={i} className={`p-4 cursor-pointer transition ${isSel ? "border-emerald-400 ring-1 ring-emerald-200" : ""}`} >
                <div onClick={() => setSelected(isSel ? null : p.shipment_id)}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-stone-800">{p.ship_code || ship?.batch_code || "—"}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs px-2 py-0.5 rounded-full text-white" style={{ background: STATUS_COLOR[p.status] || "#10b981" }}>{p.status}</span>
                      <button onClick={(e) => { e.stopPropagation(); removePoint(p.id); }} className="text-stone-300 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                  <div className="text-xs text-stone-500 space-y-0.5">
                    <p>{p.lat?.toFixed(4)}, {p.lng?.toFixed(4)}</p>
                    {p.speed ? <p>{p.speed} km/h</p> : null}
                    {ship?.recipient && <p>{isRTL ? "إلى" : "Vers"}: {ship.recipient}</p>}
                  </div>
                </div>
              </Card>
            );
            })
          )}
        </div>
      </div>
    </div>
  );
}