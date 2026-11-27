import React, { useState, useEffect } from "react";
import { appClient } from "@/api/appClient";
import { useLanguage } from "@/lib/LanguageContext";
import { useTranslation } from "@/lib/i18n";
import { BarChart3, Award, ShieldCheck, Download } from "lucide-react";
import { LoadingState } from "@/components/ui/shared";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { exportPdf } from "@/lib/exportFormats";

export default function Reports() {
  const { lang } = useLanguage();
  const { t } = useTranslation(lang);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({});
  const isRTL = lang === 'ar';

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    try {
      const [batches, analyses, producers, harvests] = await Promise.all([
        appClient.entities.Batch.list(),
        appClient.entities.LabAnalysis.list(),
        appClient.entities.Producer.list(),
        appClient.entities.Harvest.list(),
      ]);

      const gradeCount = { 'بريميوم': 0, 'عادي': 0, 'مخاطر': 0 };
      (batches || []).forEach(b => { if (gradeCount[b.grade] !== undefined) gradeCount[b.grade]++; });

      const avgAcidity = analyses?.length
        ? (analyses.reduce((s, a) => s + (a.acidity || 0), 0) / analyses.length).toFixed(3)
        : 0;
      const avgPeroxide = analyses?.length
        ? (analyses.reduce((s, a) => s + (a.peroxide || 0), 0) / analyses.length).toFixed(1)
        : 0;
      const avgPolyphenols = analyses?.length
        ? Math.round(analyses.reduce((s, a) => s + (a.polyphenols || 0), 0) / analyses.length)
        : 0;

      const totalVolume = (batches || []).reduce((s, b) => s + (b.total_volume || 0), 0);
      const avgQuality = batches?.length
        ? Math.round(batches.reduce((s, b) => s + (b.quality_score || 0), 0) / batches.length)
        : 0;

      const pieData = Object.entries(gradeCount).map(([name, value]) => ({ name, value }));
      const qualityData = (batches || []).slice(-8).map(b => ({
        name: (b.batch_code || '—').slice(-6),
        score: b.quality_score || 0,
      }));

      // COI compliance check
      const extraVierge = analyses?.filter(a => a.acidity <= 0.8 && a.peroxide <= 20 && !a.contaminants_flag).length || 0;
      const compliance = analyses?.length ? Math.round((extraVierge / analyses.length) * 100) : 0;

      setData({ batches: batches?.length || 0, analyses: analyses?.length || 0, producers: producers?.length || 0, harvests: harvests?.length || 0, avgAcidity, avgPeroxide, avgPolyphenols, totalVolume, avgQuality, pieData, qualityData, compliance, extraVierge, raw: { Producer: producers || [], Parcel: [], Harvest: harvests || [], Batch: batches || [], LabAnalysis: analyses || [] } });
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

    if (loading) return <LoadingState />;

  async function doExportPdf() {
    await exportPdf(data.raw || {}, `trackoil_rapport_${new Date().toISOString().slice(0, 10)}`);
  }

  const PIE_COLORS = ['#10b981', '#3b82f6', '#ef4444'];

  return (
    <div className="p-6" dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
            <BarChart3 className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-stone-800">{t('reports')}</h1>
            <p className="text-xs text-stone-500">Saison 2025/2026 — Conforme COI/ONSSA</p>
          </div>
        </div>
        <button onClick={doExportPdf} className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-sm rounded-lg hover:bg-emerald-700">
          <Download className="w-4 h-4" />
          {t('exportReport')}
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: isRTL ? 'دفعات إجمالية' : 'Lots totaux', value: data.batches, color: 'text-purple-700' },
          { label: isRTL ? 'الحجم (لتر)' : 'Volume (L)', value: data.totalVolume?.toLocaleString(), color: 'text-emerald-700' },
          { label: isRTL ? 'متوسط الجودة' : 'Qualité moy.', value: `${data.avgQuality}/100`, color: 'text-blue-700' },
          { label: isRTL ? 'امتثال COI' : 'Conformité COI', value: `${data.compliance}%`, color: 'text-amber-700' },
        ].map(k => (
          <div key={k.label} className="bg-white rounded-xl border border-stone-200 p-4 text-center">
            <p className={`text-2xl font-black ${k.color}`}>{k.value}</p>
            <p className="text-xs text-stone-500 mt-1">{k.label}</p>
          </div>
        ))}
      </div>

      {/* Chemical averages */}
      <div className="bg-white rounded-xl border border-stone-200 p-5 mb-5">
        <h2 className="text-sm font-semibold text-stone-700 mb-4 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          {isRTL ? 'المتوسطات الكيميائية — معايير COI' : 'Moyennes chimiques — Normes COI'}
        </h2>
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: isRTL ? 'الحموضة' : 'Acidité', value: `${data.avgAcidity}%`, norm: '≤ 0.8%', ok: parseFloat(data.avgAcidity) <= 0.8 },
            { label: isRTL ? 'البيروكسيد' : 'Peroxyde', value: `${data.avgPeroxide} meq/kg`, norm: '≤ 20', ok: parseFloat(data.avgPeroxide) <= 20 },
            { label: isRTL ? 'البوليفينولات' : 'Polyphénols', value: `${data.avgPolyphenols} mg/kg`, norm: '> 200', ok: data.avgPolyphenols > 200 },
          ].map(c => (
            <div key={c.label} className={`p-3 rounded-lg border text-center ${c.ok ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
              <p className={`text-lg font-black ${c.ok ? 'text-emerald-700' : 'text-red-700'}`}>{c.value}</p>
              <p className="text-xs text-stone-600 mt-1">{c.label}</p>
              <p className="text-xs text-stone-400">{c.norm}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Quality trend */}
        <div className="bg-white rounded-xl border border-stone-200 p-5">
          <h2 className="text-sm font-semibold text-stone-700 mb-4">{isRTL ? 'تطور الجودة' : 'Évolution qualité'}</h2>
          {data.qualityData?.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={data.qualityData} barSize={20}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="score" fill="#10b981" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-sm text-stone-400 text-center py-8">—</p>}
        </div>

        {/* Grade distribution */}
        <div className="bg-white rounded-xl border border-stone-200 p-5">
          <h2 className="text-sm font-semibold text-stone-700 mb-4">{isRTL ? 'توزيع التصنيفات' : 'Répartition des grades'}</h2>
          {data.pieData?.some(d => d.value > 0) ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={data.pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({name, value}) => `${name}: ${value}`}>
                  {data.pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="text-sm text-stone-400 text-center py-8">—</p>}
        </div>
      </div>

      {/* COI compliance */}
      <div className="mt-5 bg-white rounded-xl border border-stone-200 p-5">
        <h2 className="text-sm font-semibold text-stone-700 mb-3 flex items-center gap-2">
          <Award className="w-4 h-4 text-amber-600" />
          {isRTL ? 'الامتثال للمعايير الدولية' : 'Conformité aux normes internationales'}
        </h2>
        <div className="space-y-2">
          {[
            { label: 'COI/T.15/NC n°3 — Huile Vierge Extra', pct: data.compliance, ref: 'Acidité ≤ 0.8%, IP ≤ 20' },
            { label: 'Règlement CE 178/2002 — Traçabilité', pct: 100, ref: 'Lot → Parcelle → Producteur' },
            { label: 'ONSSA Maroc — Contrôle qualité', pct: data.compliance, ref: 'Analyses laboratoire' },
          ].map(s => (
            <div key={s.label} className="flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-stone-700 truncate">{s.label}</p>
                <p className="text-xs text-stone-400">{s.ref}</p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <div className="w-24 bg-stone-100 rounded-full h-2">
                  <div className={`h-2 rounded-full ${s.pct >= 80 ? 'bg-emerald-500' : 'bg-amber-500'}`} style={{ width: `${s.pct}%` }} />
                </div>
                <span className="text-xs font-bold text-stone-600 w-8">{s.pct}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}