import React, { useState, useEffect } from "react";
import { appClient } from "@/api/appClient";
import { Link } from "react-router-dom";
import { useLanguage } from "@/lib/LanguageContext";
import { useTranslation } from "@/lib/i18n";
import { Package, Users, MapPin, TreeDeciduous, FlaskConical, TrendingUp, Truck } from "lucide-react";
import { StatCard, Card, LoadingState, Badge } from "@/components/ui/shared";
import { statusColor, gradeColor } from "@/lib/qualityEngine";

export default function Dashboard() {
  const { lang } = useLanguage();
  const { t } = useTranslation(lang);
  const isRTL = lang === 'ar';
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({});
  const [recentBatches, setRecentBatches] = useState([]);
  const [qualityData, setQualityData] = useState([]);

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    try {
      const [producers, parcels, harvests, batches, analyses, shipments] = await Promise.all([
        appClient.entities.Producer.list(),
        appClient.entities.Parcel.list(),
        appClient.entities.Harvest.list(),
        appClient.entities.Batch.list("-created_date", 10),
        appClient.entities.LabAnalysis.list(),
        appClient.entities.Shipment.list(),
      ]);

      const totalVolume = (batches || []).reduce((sum, b) => sum + (b.total_volume || 0), 0);
      const avgScore = (batches || []).length > 0
        ? Math.round((batches || []).reduce((s, b) => s + (b.quality_score || 0), 0) / batches.length)
        : 0;

      setStats({
        producers: producers?.length || 0,
        parcels: parcels?.length || 0,
        harvests: harvests?.length || 0,
        batches: batches?.length || 0,
        analyses: analyses?.length || 0,
        shipments: shipments?.length || 0,
        totalVolume,
        avgScore,
      });
      setRecentBatches(batches || []);

      // بيانات للرسم البياني
      const grades = { "بريميوم": 0, "عادي": 0, "مخاطر": 0 };
      (batches || []).forEach(b => {
        if (b.grade && grades[b.grade] !== undefined) grades[b.grade]++;
      });
      setQualityData(grades);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <LoadingState />;

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-stone-800 font-display">{t('dashboard')}</h1>
        <p className="text-sm text-stone-500 mt-1">{t('appSubtitle')} — {t('mill')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label={t('producers')} value={stats.producers} icon={Users} color="emerald" />
        <StatCard label={t('parcels')} value={stats.parcels} icon={MapPin} color="blue" />
        <StatCard label={t('harvests')} value={stats.harvests} icon={TreeDeciduous} color="amber" />
        <StatCard label={t('batches')} value={stats.batches} icon={Package} color="purple" />
        <StatCard label={t('totalVolume')} value={stats.totalVolume.toLocaleString()} icon={TrendingUp} color="emerald" />
        <StatCard label={t('avgQuality')} value={`${stats.avgScore}/100`} icon={FlaskConical} color="blue" />
        <StatCard label={t('labTests')} value={stats.analyses} icon={FlaskConical} color="amber" />
        <StatCard label={t('shipments')} value={stats.shipments} icon={Truck} color="emerald" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* آخر الدفعات */}
        <Card className="lg:col-span-2 p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold text-stone-800">{t('recentBatches')}</h2>
            <Link to="/batches" className="text-sm text-emerald-600 hover:text-emerald-700">{t('viewAll')}</Link>
          </div>
          {recentBatches.length === 0 ? (
            <p className="text-sm text-stone-400 text-center py-8">{t('noBatches')}</p>
          ) : (
            <div className="space-y-3">
              {recentBatches.slice(0, 6).map((batch) => (
                <Link
                  key={batch.id}
                  to={`/batches/${batch.id}`}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-stone-50 transition-colors border border-stone-100"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-stone-100 rounded-lg flex items-center justify-center">
                      <Package className="w-5 h-5 text-stone-500" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-stone-800">{batch.batch_code || "—"}</p>
                      <p className="text-xs text-stone-400">{batch.total_volume ? `${batch.total_volume} لتر` : "—"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {batch.grade && (
                      <Badge className={gradeColor(batch.grade)}>{batch.grade}</Badge>
                    )}
                    <Badge className={statusColor(batch.status)}>{batch.status}</Badge>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* توزيع الجودة */}
        <Card className="p-6">
          <h2 className="text-base font-semibold text-stone-800 mb-5">{t('qualityDist')}</h2>
          <div className="space-y-4">
            {Object.entries(qualityData).map(([grade, count]) => {
              const total = Object.values(qualityData).reduce((a, b) => a + b, 0) || 1;
              const pct = Math.round((count / total) * 100);
              return (
                <div key={grade}>
                  <div className="flex items-center justify-between mb-1.5">
                    <Badge className={gradeColor(grade)}>{grade}</Badge>
                    <span className="text-sm text-stone-500">{count} دفعة ({pct}%)</span>
                  </div>
                  <div className="w-full bg-stone-100 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full ${
                        grade === "بريميوم" ? "bg-emerald-500" : grade === "عادي" ? "bg-blue-500" : "bg-red-500"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          {Object.values(qualityData).every(v => v === 0) && (
            <p className="text-sm text-stone-400 text-center py-8">لا توجد بيانات بعد</p>
          )}
        </Card>
      </div>
    </div>
  );
}