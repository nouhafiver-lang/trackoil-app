import React, { useState, useEffect, useCallback } from "react";
import { appClient } from "@/api/appClient";
import { RefreshCw, Wifi, WifiOff, AlertTriangle, Clock, Database, History } from "lucide-react";
import { PageHeader, Card, LoadingState, EmptyState } from "@/components/ui/shared";
import { useOfflineSync } from "@/lib/useOfflineSync";
import { getQueue, cacheMeta } from "@/lib/offlineDb";
import { retryOperation } from "@/lib/offlineApi";

const statusStyles = {
  pending: "text-amber-700 bg-amber-50 border-amber-200",
  syncing: "text-blue-700 bg-blue-50 border-blue-200",
  error: "text-red-700 bg-red-50 border-red-200",
  conflict: "text-purple-700 bg-purple-50 border-purple-200",
};
const statusLabels = { pending: "في الانتظار", syncing: "جاري المزامنة", error: "خطأ", conflict: "تعارض" };
const actionLabels = { create: "إنشاء", update: "تعديل", delete: "حذف", validate: "مصادقة", export: "تصدير", import: "استيراد", sync: "مزامنة", login: "دخول" };

export default function Sync() {
  const { online, pending, errors, syncing, lastSync, syncNow } = useOfflineSync();
  const [queue, setQueue] = useState([]);
  const [logs, setLogs] = useState([]);
  const [cache, setCache] = useState({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const q = await getQueue();
    setQueue(q);
    const entities = ["Harvest", "Transport", "Crate", "Inventory", "Batch"];
    const meta = {};
    for (const e of entities) meta[e] = await cacheMeta(`list:${e}`);
    setCache(meta);
    try {
      const res = await appClient.entities.AuditLog.list("-created_date");
      setLogs((res || []).slice(0, 50));
    } catch (_) { setLogs([]); }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleSync() { await syncNow(); await load(); }
  async function handleRetry(id) { await retryOperation(id); await load(); }

  if (loading) return <LoadingState />;

  const cards = [
    { label: online ? "متصل بالإنترنت" : "دون اتصال", value: online ? "نشط" : "محلي", icon: online ? Wifi : WifiOff, cls: online ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700" },
    { label: "عمليات في الانتظار", value: pending, icon: Clock, cls: "bg-amber-50 text-amber-700" },
    { label: "أخطاء / تعارضات", value: errors, icon: AlertTriangle, cls: "bg-red-50 text-red-700" },
    { label: "آخر مزامنة", value: lastSync ? new Date(lastSync).toLocaleTimeString("fr-MA") : "—", icon: RefreshCw, cls: "bg-blue-50 text-blue-700" },
  ];

  return (
    <div dir="rtl" className="p-8">
      <PageHeader
        title="مزامنة البيانات"
        subtitle="العمل دون اتصال، قائمة الانتظار، الأخطاء وسجل الإجراءات"
        actionLabel={online ? (syncing ? "جاري المزامنة..." : "مزامنة الآن") : undefined}
        onAction={online ? handleSync : undefined}
        icon={RefreshCw}
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {cards.map(c => (
          <Card key={c.label} className="p-4">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-2 ${c.cls}`}><c.icon className="w-4 h-4" /></div>
            <p className="text-lg font-bold text-stone-800">{c.value}</p>
            <p className="text-[11px] text-stone-500 mt-0.5">{c.label}</p>
          </Card>
        ))}
      </div>

      {!online && (
        <div className="mb-5 bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
          أنت تعمل دون اتصال. تُحفظ العمليات محلياً وتُزامن تلقائياً عند عودة الاتصال.
        </div>
      )}

      <Card className="overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center gap-2">
          <Database className="w-4 h-4 text-emerald-600" />
          <h2 className="text-sm font-semibold text-stone-800">قائمة الانتظار المحلية</h2>
        </div>
        {queue.length === 0 ? (
          <EmptyState icon={RefreshCw} title="لا توجد عمليات في الانتظار" subtitle="كل التغييرات مزامنة" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 border-b border-stone-200">
                <tr>
                  <th className="text-right px-4 py-3 font-medium text-stone-600">الكيان</th>
                  <th className="text-right px-4 py-3 font-medium text-stone-600">الإجراء</th>
                  <th className="text-right px-4 py-3 font-medium text-stone-600">المستخدم</th>
                  <th className="text-right px-4 py-3 font-medium text-stone-600">التاريخ</th>
                  <th className="text-right px-4 py-3 font-medium text-stone-600">الحالة</th>
                  <th className="text-right px-4 py-3 font-medium text-stone-600">الرسالة</th>
                  <th className="text-right px-4 py-3 font-medium text-stone-600">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {queue.map(op => (
                  <tr key={op.op_id} className="hover:bg-stone-50">
                    <td className="px-4 py-3 text-stone-700">{op.entity}</td>
                    <td className="px-4 py-3 text-stone-600">{actionLabels[op.action] || op.action}</td>
                    <td className="px-4 py-3 text-stone-500 text-xs">{op.user_email || "—"}</td>
                    <td className="px-4 py-3 text-stone-500 text-xs">{op.created_at ? new Date(op.created_at).toLocaleString("fr-MA") : "—"}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full border ${statusStyles[op.status] || statusStyles.pending}`}>{statusLabels[op.status] || op.status}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-500 max-w-[220px] truncate">{op.error || "—"}</td>
                    <td className="px-4 py-3">
                      {(op.status === "error" || op.status === "conflict") && (
                        <button onClick={() => handleRetry(op.op_id)} className="text-xs text-emerald-600 hover:underline">إعادة المحاولة</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-stone-800 mb-3 flex items-center gap-2"><Database className="w-4 h-4 text-emerald-600" /> آخر نسخة محفوظة محلياً</h2>
          <div className="space-y-2">
            {Object.entries(cache).map(([entity, meta]) => (
              <div key={entity} className="flex items-center justify-between text-sm p-2 rounded-lg bg-stone-50">
                <span className="text-stone-600">{entity}</span>
                <span className="text-xs text-stone-400">{meta?.cached_at ? new Date(meta.cached_at).toLocaleString("fr-MA") : "لم تُحفظ بعد"}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-stone-800 mb-3 flex items-center gap-2"><History className="w-4 h-4 text-emerald-600" /> سجل الإجراءات</h2>
          {logs.length === 0 ? (
            <p className="text-sm text-stone-400 text-center py-8">لا توجد إجراءات مسجلة</p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {logs.map(l => (
                <div key={l.id} className="flex items-start justify-between gap-2 text-xs border-b border-stone-100 pb-2">
                  <div>
                    <p className="text-stone-700 font-medium">{actionLabels[l.action] || l.action} — {l.entity || "—"}</p>
                    <p className="text-stone-400">{l.user_email || "—"} · {l.at ? new Date(l.at).toLocaleString("fr-MA") : ""}</p>
                  </div>
                  <span className="text-stone-300 font-mono">{l.record_id?.slice(-6) || ""}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}