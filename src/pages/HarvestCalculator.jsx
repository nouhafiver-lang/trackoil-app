import React, { useState, useEffect } from "react";
import { appClient } from "@/api/appClient";
import { Calculator, Sprout, Scale, Truck, TrendingUp, Package, Target } from "lucide-react";
import { PageHeader, Card, LoadingState } from "@/components/ui/shared";
import MaturityGauge from "@/components/MaturityGauge";
import { toKg, fmt } from "@/lib/units";

const EMPTY_SIM = {
  surface_ha: "", trees: "", variety: "بيشولتين مغربية", campaign: "",
  quantity: "", crates: "", avg_crate_weight: "", loss_pct: "0",
  maturity_green: "", maturity_red: "", maturity_black: "", estimated: "", harvest_date: "",
};

export default function HarvestCalculator() {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState([]);
  const [sim, setSim] = useState(EMPTY_SIM);

  useEffect(() => { load(); }, []);

  async function load() {
    try {
      const [parcels, harvests, transports] = await Promise.all([
        appClient.entities.Parcel.list(),
        appClient.entities.Harvest.list(),
        appClient.entities.Transport.list(),
      ]);

      const computed = (parcels || []).map(p => {
        const hs = (harvests || []).filter(h => h.parcel_id === p.id);
        const estimated = hs.reduce((s, h) => s + (Number(h.estimated_volume_kg) || 0), 0);
        const measured = hs.reduce((s, h) => s + (Number(h.volume_kg) || 0), 0);
        const delivered = hs.reduce((s, h) => s + (Number(h.delivered_volume_kg) || 0), 0);
        const crates = hs.reduce((s, h) => s + (Number(h.crates_count) || 0), 0);
        const transported = (transports || [])
          .filter(t => (t.direction || "amont") === "amont" && (
            (t.parcel_number && t.parcel_number === p.parcel_number) ||
            (t.producer_name && t.producer_name === p.producer_name)
          ))
          .reduce((s, t) => s + (Number(t.net_weight) || toKg(t.quantity, t.unit, t.unit_weight_kg) || 0), 0);

        return {
          p, estimated, measured, delivered, crates, transported,
          gap: measured - estimated,
          gapPct: estimated > 0 ? ((measured - estimated) / estimated) * 100 : null,
          perHa: p.surface_ha > 0 ? measured / p.surface_ha : null,
          perTree: p.tree_count > 0 ? measured / p.tree_count : null,
          deliveryRate: measured > 0 ? (delivered / measured) * 100 : null,
        };
      });
      setRows(computed);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  if (loading) return <LoadingState />;

  const totals = rows.reduce((a, r) => ({
    estimated: a.estimated + r.estimated,
    measured: a.measured + r.measured,
    delivered: a.delivered + r.delivered,
    transported: a.transported + r.transported,
    crates: a.crates + r.crates,
    gap: a.gap + r.gap,
  }), { estimated: 0, measured: 0, delivered: 0, transported: 0, crates: 0, gap: 0 });

  const simTotal = Number(sim.quantity) || (Number(sim.crates) || 0) * (Number(sim.avg_crate_weight) || 0);
  const simPerHa = Number(sim.surface_ha) > 0 ? simTotal / Number(sim.surface_ha) : null;
  const simPerTree = Number(sim.trees) > 0 ? simTotal / Number(sim.trees) : null;
  const simEstimated = Number(sim.estimated) || 0;
  const simGap = simEstimated > 0 ? simTotal - simEstimated : null;
  const simGapPct = simEstimated > 0 ? (simGap / simEstimated) * 100 : null;
  const simForecast = simTotal * (1 - (Number(sim.loss_pct) || 0) / 100);

  const cards = [
    { label: "الكمية المقدّرة", value: `${fmt(totals.estimated)} كغ`, icon: Calculator, cls: "bg-blue-50 text-blue-700" },
    { label: "الكمية المقاسة", value: `${fmt(totals.measured)} كغ`, icon: Scale, cls: "bg-emerald-50 text-emerald-700" },
    { label: "الفارق (مقاسة − مقدّرة)", value: `${totals.gap > 0 ? "+" : ""}${fmt(totals.gap)} كغ`, icon: TrendingUp, cls: totals.gap > 0 ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-700" },
    { label: "الكمية المنقولة", value: `${fmt(totals.transported)} كغ`, icon: Truck, cls: "bg-purple-50 text-purple-700" },
    { label: "عدد الصناديق", value: fmt(totals.crates), icon: Package, cls: "bg-stone-100 text-stone-700" },
  ];

  const inputCls = "w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500";

  return (
    <div dir="rtl" className="p-8">
      <PageHeader title="أداة حساب جني الزيتون" subtitle="تقدير الإنتاج، الإنتاجية لكل هكتار وشجرة، والفارق بين التقدير والواقع" icon={Sprout} />

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        {cards.map(c => (
          <Card key={c.label} className="p-4">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-2 ${c.cls}`}><c.icon className="w-4 h-4" /></div>
            <p className="text-base font-bold text-stone-800">{c.value}</p>
            <p className="text-[11px] text-stone-500 mt-0.5">{c.label}</p>
          </Card>
        ))}
      </div>

      <Card className="p-5 mb-6">
        <h2 className="text-sm font-semibold text-stone-800 mb-3 flex items-center gap-2"><Target className="w-4 h-4 text-emerald-600" /> محاكاة حقل / حملة</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input type="number" step="0.01" placeholder="المساحة (هكتار)" value={sim.surface_ha} onChange={e => setSim({ ...sim, surface_ha: e.target.value })} className={inputCls} />
          <input type="number" placeholder="عدد أشجار الزيتون" value={sim.trees} onChange={e => setSim({ ...sim, trees: e.target.value })} className={inputCls} />
          <input placeholder="الصنف" value={sim.variety} onChange={e => setSim({ ...sim, variety: e.target.value })} className={inputCls} />
          <input placeholder="الموسم الفلاحي" value={sim.campaign} onChange={e => setSim({ ...sim, campaign: e.target.value })} className={inputCls} />
          <input type="number" step="0.1" placeholder="الكمية المجنية (كغ)" value={sim.quantity} onChange={e => setSim({ ...sim, quantity: e.target.value })} className={inputCls} />
          <input type="number" placeholder="عدد الصناديق" value={sim.crates} onChange={e => setSim({ ...sim, crates: e.target.value })} className={inputCls} />
          <input type="number" step="0.1" placeholder="متوسط وزن الصندوق (كغ)" value={sim.avg_crate_weight} onChange={e => setSim({ ...sim, avg_crate_weight: e.target.value })} className={inputCls} />
          <input type="number" step="0.1" placeholder="الكمية المقدّرة قبل الجني (كغ)" value={sim.estimated} onChange={e => setSim({ ...sim, estimated: e.target.value })} className={inputCls} />
          <input type="number" step="0.1" min="0" max="100" placeholder="نسبة الفقد المتوقعة (%)" value={sim.loss_pct} onChange={e => setSim({ ...sim, loss_pct: e.target.value })} className={inputCls} />
          <input type="date" value={sim.harvest_date} onChange={e => setSim({ ...sim, harvest_date: e.target.value })} className={inputCls} />
          <div className="grid grid-cols-3 gap-1 md:col-span-2">
            <input type="number" min="0" max="100" placeholder="أخضر %" value={sim.maturity_green} onChange={e => setSim({ ...sim, maturity_green: e.target.value })} className={inputCls} />
            <input type="number" min="0" max="100" placeholder="متغير %" value={sim.maturity_red} onChange={e => setSim({ ...sim, maturity_red: e.target.value })} className={inputCls} />
            <input type="number" min="0" max="100" placeholder="أسود %" value={sim.maturity_black} onChange={e => setSim({ ...sim, maturity_black: e.target.value })} className={inputCls} />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mt-4 pt-4 border-t border-stone-100">
          <div><p className="text-[11px] text-stone-500">الإنتاج الكلي</p><p className="text-sm font-bold text-stone-800">{fmt(simTotal)} كغ</p></div>
          <div><p className="text-[11px] text-stone-500">لكل هكتار</p><p className="text-sm font-bold text-stone-800">{simPerHa != null ? fmt(simPerHa, 1) : "—"} كغ</p></div>
          <div><p className="text-[11px] text-stone-500">لكل شجرة</p><p className="text-sm font-bold text-stone-800">{simPerTree != null ? fmt(simPerTree, 1) : "—"} كغ</p></div>
          <div><p className="text-[11px] text-stone-500">الفارق عن التقدير</p><p className={`text-sm font-bold ${simGap == null ? "text-stone-400" : simGap > 0 ? "text-amber-700" : "text-red-600"}`}>{simGap == null ? "—" : `${simGap > 0 ? "+" : ""}${fmt(simGap)} كغ`}{simGapPct != null ? ` (${simGapPct.toFixed(1)}%)` : ""}</p></div>
          <div><p className="text-[11px] text-stone-500">توقّع التسليم للمعصرة</p><p className="text-sm font-bold text-stone-800">{fmt(simForecast)} كغ</p></div>
          <div><p className="text-[11px] text-stone-500">تركيبة النضج</p><MaturityGauge green={sim.maturity_green} red={sim.maturity_red} black={sim.maturity_black} size={44} compact /></div>
        </div>
        <p className="text-[11px] text-stone-400 mt-3">البيانات المقدّرة (قبل الجني) والمقاسة (بعد الوزن) معروضة منفصلتين ولا تُخلط في أي حساب.</p>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 border-b border-stone-200">
              <tr>
                <th className="text-right px-3 py-3 font-medium text-stone-600">القطعة</th>
                <th className="text-right px-3 py-3 font-medium text-stone-600">المنتج</th>
                <th className="text-right px-3 py-3 font-medium text-stone-600">مقدّرة (كغ)</th>
                <th className="text-right px-3 py-3 font-medium text-stone-600">مقاسة (كغ)</th>
                <th className="text-right px-3 py-3 font-medium text-stone-600">الفارق</th>
                <th className="text-right px-3 py-3 font-medium text-stone-600">الفارق %</th>
                <th className="text-right px-3 py-3 font-medium text-stone-600">كغ/هكتار</th>
                <th className="text-right px-3 py-3 font-medium text-stone-600">كغ/شجرة</th>
                <th className="text-right px-3 py-3 font-medium text-stone-600">صناديق</th>
                <th className="text-right px-3 py-3 font-medium text-stone-600">منقول (كغ)</th>
                <th className="text-right px-3 py-3 font-medium text-stone-600">مسلّم (كغ)</th>
                <th className="text-right px-3 py-3 font-medium text-stone-600">نسبة التسليم</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.map(r => (
                <tr key={r.p.id} className="hover:bg-stone-50">
                  <td className="px-3 py-3 font-mono text-xs text-stone-700">#{r.p.parcel_number}</td>
                  <td className="px-3 py-3 text-stone-700">{r.p.producer_name || "—"}</td>
                  <td className="px-3 py-3 text-stone-600">{fmt(r.estimated)}</td>
                  <td className="px-3 py-3 font-semibold text-stone-800">{fmt(r.measured)}</td>
                  <td className={`px-3 py-3 font-medium ${r.gap > 0 ? "text-amber-700" : r.gap < 0 ? "text-red-600" : "text-emerald-600"}`}>{r.gap > 0 ? "+" : ""}{fmt(r.gap)}</td>
                  <td className="px-3 py-3 text-stone-500">{r.gapPct != null ? `${r.gapPct.toFixed(1)}%` : "—"}</td>
                  <td className="px-3 py-3 text-stone-600">{r.perHa != null ? fmt(r.perHa, 1) : "—"}</td>
                  <td className="px-3 py-3 text-stone-600">{r.perTree != null ? fmt(r.perTree, 1) : "—"}</td>
                  <td className="px-3 py-3 text-stone-600">{fmt(r.crates)}</td>
                  <td className="px-3 py-3 text-stone-600">{fmt(r.transported)}</td>
                  <td className="px-3 py-3 text-stone-600">{fmt(r.delivered)}</td>
                  <td className="px-3 py-3 text-stone-500">{r.deliveryRate != null ? `${r.deliveryRate.toFixed(0)}%` : "—"}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={12} className="px-3 py-10 text-center text-stone-400">لا توجد قطع أرضية مسجلة بعد</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}