import React, { useState, useEffect } from "react";
import { appClient } from "@/api/appClient";
import { useLanguage } from "@/lib/LanguageContext";
import { useTranslation } from "@/lib/i18n";
import { Bell, AlertTriangle, CheckCircle, XCircle } from "lucide-react";
import { LoadingState } from "@/components/ui/shared";

function AlertCard({ type, title, message, value, threshold, time }) {
  const config = {
    danger: { bg: 'bg-red-50', border: 'border-red-200', icon: XCircle, iconColor: 'text-red-500', titleColor: 'text-red-700' },
    warning: { bg: 'bg-amber-50', border: 'border-amber-200', icon: AlertTriangle, iconColor: 'text-amber-500', titleColor: 'text-amber-700' },
    ok: { bg: 'bg-emerald-50', border: 'border-emerald-200', icon: CheckCircle, iconColor: 'text-emerald-500', titleColor: 'text-emerald-700' },
  };
  const c = config[type] || config.ok;
  const Icon = c.icon;
  return (
    <div className={`flex items-start gap-4 p-4 rounded-xl border ${c.bg} ${c.border}`}>
      <Icon className={`w-5 h-5 flex-shrink-0 mt-0.5 ${c.iconColor}`} />
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-semibold ${c.titleColor}`}>{title}</p>
        <p className="text-sm text-stone-600 mt-0.5">{message}</p>
        {value !== undefined && (
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs text-stone-500">Valeur: <strong>{value}</strong></span>
            {threshold && <span className="text-xs text-stone-400">| Seuil: {threshold}</span>}
          </div>
        )}
      </div>
      {time && <span className="text-xs text-stone-400 flex-shrink-0">{time}</span>}
    </div>
  );
}

export default function Alerts() {
  const { lang } = useLanguage();
  const { t } = useTranslation(lang);
  const [loading, setLoading] = useState(true);
  const [alerts, setAlerts] = useState([]);
  const isRTL = lang === 'ar';

  useEffect(() => {
    loadAlerts();
  }, []);

  async function loadAlerts() {
    try {
      const [analyses, batches] = await Promise.all([
        appClient.entities.LabAnalysis.list('-analysis_date', 20),
        appClient.entities.Batch.list('-created_date', 20),
      ]);

      const generated = [];

      // Check acidity alerts
      (analyses || []).forEach(a => {
        if (a.acidity > 0.8) {
          generated.push({
            type: 'danger',
            title: t('acidityAlert'),
            message: `Lot ${a.batch_code || '—'} — Acidité hors norme Extra Vierge (COI max 0.8%)`,
            value: `${a.acidity}%`,
            threshold: '≤ 0.8%',
            time: a.analysis_date,
          });
        } else if (a.acidity > 0.5) {
          generated.push({
            type: 'warning',
            title: t('acidityAlert'),
            message: `Lot ${a.batch_code || '—'} — Acidité proche du seuil critique`,
            value: `${a.acidity}%`,
            threshold: '≤ 0.8%',
            time: a.analysis_date,
          });
        }
        if (a.peroxide > 15) {
          generated.push({
            type: a.peroxide > 20 ? 'danger' : 'warning',
            title: 'Indice de peroxyde',
            message: `Lot ${a.batch_code || '—'} — IP ${a.peroxide > 20 ? 'hors norme' : 'élevé'}`,
            value: `${a.peroxide} meq/kg`,
            threshold: '≤ 20 meq/kg',
            time: a.analysis_date,
          });
        }
        if (a.contaminants_flag) {
          generated.push({
            type: 'danger',
            title: 'Contaminants détectés',
            message: `Lot ${a.batch_code || '—'} — Présence de contaminants signalée`,
            time: a.analysis_date,
          });
        }
      });

      // Quality score alerts
      (batches || []).forEach(b => {
        if (b.quality_score < 60) {
          generated.push({
            type: 'warning',
            title: t('qualityAlert'),
            message: `Lot ${b.batch_code} — Score qualité bas (${b.quality_score}/100)`,
            value: `${b.quality_score}/100`,
            threshold: '≥ 60',
          });
        }
      });

      if (generated.length === 0) {
        generated.push({
          type: 'ok',
          title: 'Système nominal',
          message: t('noAlerts'),
        });
      }

      setAlerts(generated);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <LoadingState />;

  const danger = alerts.filter(a => a.type === 'danger');
  const warning = alerts.filter(a => a.type === 'warning');
  const ok = alerts.filter(a => a.type === 'ok');

  return (
    <div className="p-6" dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="mb-6 flex items-center gap-3">
        <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
          <Bell className="w-5 h-5 text-red-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-stone-800">{t('alertsTitle')}</h1>
          <p className="text-xs text-stone-500">Surveillance qualité basée sur normes COI — ONSSA</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {danger.length > 0 && <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-bold rounded-full">{danger.length} critiques</span>}
          {warning.length > 0 && <span className="px-2 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded-full">{warning.length} avertissements</span>}
        </div>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {[
          { label: 'Critiques', count: danger.length, color: 'text-red-600 bg-red-50 border-red-100' },
          { label: 'Avertissements', count: warning.length, color: 'text-amber-600 bg-amber-50 border-amber-100' },
          { label: 'OK', count: ok.length, color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
        ].map(s => (
          <div key={s.label} className={`rounded-xl border p-4 text-center ${s.color}`}>
            <p className="text-2xl font-black">{s.count}</p>
            <p className="text-xs font-medium mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        {alerts.map((a, i) => <AlertCard key={i} {...a} />)}
      </div>
    </div>
  );
}