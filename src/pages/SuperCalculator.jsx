import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { appClient } from "@/api/appClient";
import { Calculator, Sprout, Droplet, Boxes, AlertTriangle, TrendingDown, Truck, Warehouse, Scale } from "lucide-react";
import { PageHeader, Card, LoadingState } from "@/components/ui/shared";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { toKg, fmt } from "@/lib/units";

const DEFAULT_DENSITY = 0.916;

export default function SuperCalculator() {
  const [loading, setLoading] = useState(true);
  const [density, setDensity] = useState(Number(localStorage.getItem("trackoil_density") || DEFAULT_DENSITY));
  const [data, setData] = useState(null);

  useEffect(() => { load(); }, []);

  function updateDensity(v) {
    const val = Number(v) || DEFAULT_DENSITY;
    setDensity(val);
    localStorage.setItem("trackoil_density", String(val));
  }

  async function load() {
    try {
      const [harvests, transports, batches, inventory, shipments] = await Promise.all([
        appClient.entities.Harvest.list(),
        appClient.entities.Transport.list(),
        appClient.entities.Batch.list(),
        appClient.entities.Inventory.list(),
        appClient.entities.Shipment.list(),
      ]);

      const hs = harvests || [];
      const ts = transports || [];
      const bs = batches || [];
      const inv = inventory || [];
      const sh = shipments || [];

      const harvestedKg = hs.reduce((s, h) => s + (Number(h.volume_kg) || 0), 0);
      const receivedKg = ts.filter(t => (t.direction || "amont") === "amont")
        .reduce((s, t) => s + (Number(t.net_weight) || toKg(t.quantity, t.unit, t.unit_weight_kg) || 0), 0);

      const linkedIds = new Set(bs.flatMap(b => b.harvest_ids || []));
      const crushedHarvests = hs.filter(h => linkedIds.has(h.id));
      const crushedKg = crushedHarvests.length
        ? crushedHarvests.reduce((s, h) => s + (Number(h.volume_kg) || 0), 0)
        : hs.reduce((s, h) => s + (Number(h.delivered_volume_kg) || 0), 0);

      const oilLiters = bs.reduce((s, b) => s + (Number(b.total_volume) || 0), 0);
      const oilKg = oilLiters * density;
      const massYield = crushedKg > 0 ? (oilKg / crushedKg) * 100 : 0;
      const lossesKg = Math.max(0, crushedKg - oilKg);

      const stockLiters = inv.filter(i => (i.storage_type || "huile") === "huile")
        .reduce((s, i) => s + (Number(i.quantity_liters) || 0), 0);
      const shippedLiters = ts.filter(t => t.direction === "aval")
        .reduce((s, t) => s + (Number(t.shipped_quantity) || Number(t.quantity) || 0), 0);
      const deliveredLiters = ts.filter(t => t.direction === "aval")
        .reduce((s, t) => s + (Number(t.delivered_quantity) || 0), 0);
      const shipmentLiters = sh.reduce((s, x) => s + (Number(x.quantity_liters) || 0), 0);
      const exits = shippedLiters + shipmentLiters;
      const inventoryGap = oilLiters - exits - stockLiters;

      // Par producteur
      const producers = {};
      hs.forEach(h => {
        const k = h.producer_name || "غير محدد";
        producers[k] ||= { name: k, harvested: 0, estimated: 0, delivered: 0, parcels: new Set() };
        producers[k].harvested += Number(h.volume_kg) || 0;
        producers[k].estimated += Number(h.estimated_volume_kg) || 0;
        producers[k].delivered += Number(h.delivered_volume_kg) || 0;
        if (h.parcel_number) producers[k].parcels.add(h.parcel_number);
      });
      ts.filter(t => (t.direction || "amont") === "amont").forEach(t => {
        const k = t.producer_name || "غير محدد";
        producers[k] ||= { name: k, harvested: 0, estimated: 0, delivered: 0, parcels: new Set(), received: 0 };
        producers[k].received = (producers[k].received || 0) + (Number(t.net_weight) || toKg(t.quantity, t.unit, t.unit_weight_kg) || 0);
      });

      // Par parcelle
      const parcels = {};
      hs.forEach(h => {
        const k = h.parcel_number || h.parcel_id || "غير محدد";
        parcels[k] ||= { parcel: k, producer: h.producer_name || "—", estimated: 0, measured: 0, delivered: 0 };
        parcels[k].estimated += Number(h.estimated_volume_kg) || 0;
        parcels[k].measured += Number(h.volume_kg) || 0;
        parcels[k].delivered += Number(h.delivered_volume_kg) || 0;
      });

      // Par campagne
      const campaigns = {};
      hs.forEach(h => {
        const k = h.campaign || "غير محددة";
        campaigns[k] ||= { campaign: k, harvested: 0, oil: 0, crushed: 0 };
        campaigns[k].harvested += Number(h.volume_kg) || 0;
      });
      bs.forEach(b => {
        const k = (b.created_at_label || "").slice(0, 4) || "غير محددة";
        campaigns[k] ||= { campaign: k, harvested: 0, oil: 0, crushed: 0 };
        campaigns[k].oil += Number(b.total_volume) || 0;
      });

      setData({
        harvestedKg, receivedKg, crushedKg, oilLiters, oilKg, massYield, lossesKg,
        stockLiters, shippedLiters, deliveredLiters, exits, inventoryGap,
        producers: Object.values(producers).map(p => ({ ...p, parcels: p.parcels.size, gap: p.harvested - (p.received || 0) })),
        parcels: Object.values(parcels),
        campaigns: Object.values(campaigns).map(c => ({ ...c, yieldPct: c.harvested > 0 ? (c.oil / c.harvested) * 100 : 0 })),
        chart: [
          { name: "محصول (كغ)", value: Math.round(harvestedKg) },
          { name: "مستلم (كغ)", value: Math.round(receivedKg) },
          { name: "معصور (كغ)", value: Math.round(crushedKg) },
          { name: "زيت (كغ)", value: Math.round(oilKg) },
        ],
        gaps: [
          { label: "الجني ← الاستلام", value: harvestedKg - receivedKg },
          { label: "الاستلام ← العصر", value: receivedKg - crushedKg },
          { label: "العصر ← الزيت", value: crushedKg - oilKg },
          { label: "الإنتاج ← (المخزون + الصادر)", value: oilLiters - exits - stockLiters },
        ],
      });
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  if (loading) return <LoadingState />;
  const d = data || {};

  const cards = [
    { label: "الكمية المجنية", value: `${fmt(d.harvestedKg)} كغ`, icon: Sprout, cls: "bg-lime-50 text-lime-700" },
    { label: "الكمية المستلمة", value: `${fmt(d.receivedKg)} كغ`, icon: Calculator, cls: "bg-blue-50 text-blue-700" },
    { label: "الكمية المعصورة", value: `${fmt(d.crushedKg)} كغ`, icon: Boxes, cls: "bg-amber-50 text-amber-700" },
    { label: "الزيت المنتج", value: `${fmt(d.oilLiters)} ل`, icon: Droplet, cls: "bg-emerald-50 text-emerald-700" },
    { label: "نسبة الاستخلاص الكتلية", value: `${d.massYield ? d.massYield.toFixed(1) : 0}%`, icon: TrendingDown, cls: "bg-purple-50 text-purple-700" },
    { label: "الخسائر", value: `${fmt(d.lossesKg)} كغ`, icon: AlertTriangle, cls: "bg-red-50 text-red-700" },
    { label: "المخزون المتاح", value: `${fmt(d.stockLiters)} ل`, icon: Warehouse, cls: "bg-stone-100 text-stone-700" },
  ];

  return (
    <div dir="rtl" className="p-8">
      <PageHeader title="محرك الحسابات والتحليل الذكي" subtitle="ربط الجني والوزن والعصر والاستخلاص والتخزين والنقل — كل نتيجة قابلة للتتبع إلى بياناتها" icon={Calculator} />

      <Card className="p-4 mb-5 flex flex-wrap items-center gap-3">
        <Scale className="w-4 h-4 text-emerald-600" />
        <span className="text-sm text-stone-600">كثافة الزيت (كغ/لتر):</span>
        <input type="number" step="0.001" value={density} onChange={e => updateDensity(e.target.value)} className="w-24 px-3 py-1.5 border border-stone-300 rounded-lg text-sm" />
        <span className="text-xs text-stone-400">التحويل الصريح: 1 لتر = {density} كغ. لا يُخلط بين الاستخلاص الكتلي والحجمي.</span>
      </Card>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {cards.map(c => (
          <Card key={c.label} className="p-4">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-2 ${c.cls}`}><c.icon className="w-4 h-4" /></div>
            <p className="text-lg font-bold text-stone-800">{c.value}</p>
            <p className="text-xs text-stone-500 mt-0.5">{c.label}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <Card className="p-6">
          <h2 className="text-sm font-semibold text-stone-800 mb-4">سلسلة التحويل</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={d.chart || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {(d.chart || []).map((_, i) => <Cell key={i} fill={["#65a30d", "#2563eb", "#d97706", "#059669"][i]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-sm font-semibold text-stone-800 mb-4">الفوارق بين المراحل</h2>
          <div className="space-y-2">
            {(d.gaps || []).map(g => (
              <div key={g.label} className="flex items-center justify-between p-3 rounded-lg bg-stone-50 border border-stone-100">
                <span className="text-sm text-stone-600">{g.label}</span>
                <span className={`text-sm font-semibold ${g.value > 0 ? "text-amber-700" : g.value < 0 ? "text-red-600" : "text-emerald-600"}`}>{g.value > 0 ? "+" : ""}{fmt(g.value)}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-stone-100 text-xs text-stone-500 space-y-1">
            <p>• الاستخلاص الكتلي = (كتلة الزيت ÷ كتلة الزيتون المعصور) × 100.</p>
            <p>• الحركات: إنتاج {fmt(d.oilLiters)} ل، صادر {fmt(d.exits)} ل، مخزون {fmt(d.stockLiters)} ل، فارق الجرد {fmt(d.inventoryGap)} ل.</p>
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center gap-2"><Sprout className="w-4 h-4 text-lime-600" /><h2 className="text-sm font-semibold text-stone-800">حسب المنتج</h2></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 border-b border-stone-200">
              <tr>
                <th className="text-right px-4 py-3 font-medium text-stone-600">المنتج</th>
                <th className="text-right px-4 py-3 font-medium text-stone-600">مقدّرة (كغ)</th>
                <th className="text-right px-4 py-3 font-medium text-stone-600">مجنية (كغ)</th>
                <th className="text-right px-4 py-3 font-medium text-stone-600">مستلمة (كغ)</th>
                <th className="text-right px-4 py-3 font-medium text-stone-600">مسلّمة (كغ)</th>
                <th className="text-right px-4 py-3 font-medium text-stone-600">الفارق</th>
                <th className="text-right px-4 py-3 font-medium text-stone-600">القطع</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(d.producers || []).map(p => (
                <tr key={p.name} className="hover:bg-stone-50">
                  <td className="px-4 py-3 text-stone-700">{p.name}</td>
                  <td className="px-4 py-3 text-stone-600">{fmt(p.estimated)}</td>
                  <td className="px-4 py-3 font-semibold text-stone-800">{fmt(p.harvested)}</td>
                  <td className="px-4 py-3 text-stone-600">{fmt(p.received || 0)}</td>
                  <td className="px-4 py-3 text-stone-600">{fmt(p.delivered)}</td>
                  <td className={`px-4 py-3 font-medium ${p.gap > 0 ? "text-amber-700" : p.gap < 0 ? "text-red-600" : "text-emerald-600"}`}>{p.gap > 0 ? "+" : ""}{fmt(p.gap)}</td>
                  <td className="px-4 py-3 text-stone-500">{p.parcels}</td>
                </tr>
              ))}
              {(d.producers || []).length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-stone-400">لا توجد بيانات</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-100 flex items-center gap-2"><Truck className="w-4 h-4 text-blue-600" /><h2 className="text-sm font-semibold text-stone-800">النقل: مشحون مقابل مسلّم</h2></div>
          <div className="p-5 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-stone-500">المشحون (صادر)</span><span className="font-semibold text-stone-800">{fmt(d.shippedLiters)} ل</span></div>
            <div className="flex justify-between"><span className="text-stone-500">المسلّم (صادر)</span><span className="font-semibold text-stone-800">{fmt(d.deliveredLiters)} ل</span></div>
            <div className="flex justify-between"><span className="text-stone-500">فارق النقل الصادر</span><span className={`font-semibold ${d.shippedLiters - d.deliveredLiters > 0 ? "text-amber-700" : "text-emerald-600"}`}>{fmt(d.shippedLiters - d.deliveredLiters)} ل</span></div>
            <div className="flex justify-between pt-2 border-t border-stone-100"><span className="text-stone-500">فارق النقل الوارد</span><span className={`font-semibold ${d.harvestedKg - d.receivedKg > 0 ? "text-amber-700" : "text-emerald-600"}`}>{fmt(d.harvestedKg - d.receivedKg)} كغ</span></div>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-100 flex items-center gap-2"><Boxes className="w-4 h-4 text-amber-600" /><h2 className="text-sm font-semibold text-stone-800">المخزون والحركات</h2></div>
          <div className="p-5 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-stone-500">الإنتاج (دخول)</span><span className="font-semibold text-stone-800">{fmt(d.oilLiters)} ل</span></div>
            <div className="flex justify-between"><span className="text-stone-500">الخروج (صادر)</span><span className="font-semibold text-stone-800">{fmt(d.exits)} ل</span></div>
            <div className="flex justify-between"><span className="text-stone-500">المخزون المتاح</span><span className="font-semibold text-stone-800">{fmt(d.stockLiters)} ل</span></div>
            <div className="flex justify-between pt-2 border-t border-stone-100"><span className="text-stone-500">فارق الجرد</span><span className={`font-semibold ${d.inventoryGap > 0 ? "text-amber-700" : d.inventoryGap < 0 ? "text-red-600" : "text-emerald-600"}`}>{fmt(d.inventoryGap)} ل</span></div>
          </div>
        </Card>
      </div>

      <p className="text-[11px] text-stone-400 mt-4">
        المصادر: <Link to="/harvests" className="underline">الجني</Link> · <Link to="/transports" className="underline">النقل</Link> · <Link to="/batches" className="underline">دفعات الإنتاج</Link> · <Link to="/inventory-management" className="underline">المخزون</Link> · <Link to="/shipments" className="underline">الشحن</Link>
      </p>
    </div>
  );
}