import React, { useState, useEffect } from "react";
import { appClient } from "@/api/appClient";
import { Link } from "react-router-dom";
import { Plug, Plus, X, Pencil, PlayCircle, Download, Upload, AlertTriangle, CheckCircle2, FileJson } from "lucide-react";
import { PageHeader, Card, LoadingState, EmptyState, Badge } from "@/components/ui/shared";

const EMPTY = { name: "", erp_type: "odoo", base_url: "", auth_type: "api_key", api_key_env: "ERP_API_KEY", company_code: "", active: false, mapping_json: "" };
const ENTITIES = ["Producer", "Parcel", "Harvest", "Batch", "LabAnalysis", "Transport", "Inventory", "Shipment", "Crate"];

export default function ErpIntegration() {
  const [loading, setLoading] = useState(true);
  const [connections, setConnections] = useState([]);
  const [logs, setLogs] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [importEntity, setImportEntity] = useState("Harvest");

  useEffect(() => { load(); }, []);

  async function load() {
    try {
      const [c, l] = await Promise.all([
        appClient.entities.ErpConnection.list("-created_date").catch(() => []),
        appClient.entities.ErpLog.list("-created_date").catch(() => []),
      ]);
      setConnections(c || []);
      setLogs((l || []).slice(0, 30));
      if ((c || []).length && !editId) checkStatus(c[0].id);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function checkStatus(connectionId) {
    try {
      const res = await appClient.functions.invoke("erpSync", { action: "status", connection_id: connectionId });
      setStatus(res.data);
    } catch (e) {
      setStatus({ configured: false, missing: [e?.response?.data?.error || e?.message || "تعذر الاتصال بالخدمة"] });
    }
  }

  function openAdd() { setEditId(null); setForm(EMPTY); setStatus(null); setShowForm(true); }
  function openEdit(c) {
    setEditId(c.id);
    setForm({
      name: c.name || "", erp_type: c.erp_type || "odoo", base_url: c.base_url || "",
      auth_type: c.auth_type || "api_key", api_key_env: c.api_key_env || "ERP_API_KEY",
      company_code: c.company_code || "", active: Boolean(c.active), mapping_json: c.mapping_json || "",
    });
    setShowForm(true);
    checkStatus(c.id);
  }

  async function save(e) {
    e.preventDefault();
    if (editId) await appClient.entities.ErpConnection.update(editId, form);
    else await appClient.entities.ErpConnection.create(form);
    setShowForm(false); setForm(EMPTY); setEditId(null); load();
  }

  async function runAction(action) {
    const connectionId = editId || connections[0]?.id;
    setBusy(action); setMessage("");
    try {
      const payload = { action, connection_id: connectionId };
      if (action === "export") {
        const res = await appClient.functions.invoke("erpSync", payload);
        const blob = new Blob([JSON.stringify(res.data?.data || {}, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = `trackoil-erp-export-${new Date().toISOString().slice(0, 10)}.json`; a.click();
        URL.revokeObjectURL(url);
        setMessage("تم تصدير البيانات بصيغة JSON.");
      } else if (action === "push") {
        const res = await appClient.functions.invoke("erpSync", { ...payload, payload: { exported_at: new Date().toISOString() } });
        setMessage(res.data?.configured ? (res.data?.ok ? "تم الإرسال إلى ERP." : "فشل الإرسال — راجع السجل.") : `الاتصال غير مُهيأ: ${(res.data?.missing || []).join(" · ")}`);
      } else {
        const res = await appClient.functions.invoke("erpSync", payload);
        setStatus(res.data);
        setMessage(res.data?.configured ? "الاتصال مُهيأ." : "الاتصال غير مُهيأ بعد.");
      }
      load();
    } catch (e) {
      setMessage(e?.response?.data?.error || e?.message || "تعذر تنفيذ العملية. تحقق من الأسرار والإعدادات.");
    } finally { setBusy(""); }
  }

  async function importJson(file) {
    if (!file) return;
    setBusy("import"); setMessage("");
    try {
      const text = await file.text();
      const records = JSON.parse(text);
      if (!Array.isArray(records)) throw new Error("الملف يجب أن يحتوي على مصفوفة JSON");
      const res = await appClient.functions.invoke("erpSync", { action: "import", entity: importEntity, records });
      setMessage(`تم استيراد ${res.data?.imported ?? records.length} سجل إلى ${importEntity}.`);
      load();
    } catch (e) {
      setMessage(e?.response?.data?.error || e?.message || "فشل الاستيراد");
    } finally { setBusy(""); }
  }

  if (loading) return <LoadingState />;
  const inputCls = "w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500";
  const missing = status?.missing || [];

  return (
    <div dir="rtl" className="p-8">
      <PageHeader title="ربط أنظمة ERP" subtitle="واجهة REST، استيراد وتصدير، مزامنة المخزون والإنتاج — دون أي اتصال وهمي" actionLabel="إضافة اتصال" onAction={openAdd} icon={Plus} />

      {message && <div className="mb-4 text-sm bg-blue-50 border border-blue-100 text-blue-800 rounded-lg p-3">{message}</div>}

      <Card className={`p-5 mb-6 ${status?.configured ? "border-emerald-200 bg-emerald-50/40" : "border-amber-200 bg-amber-50/40"}`}>
        <div className="flex items-start gap-3">
          {status?.configured ? <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5" /> : <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />}
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-stone-800">{status?.configured ? "الاتصال جاهز" : "الاتصال يحتاج إلى إعداد"}</h3>
            {!status?.configured && (
              <div className="mt-2 text-xs text-stone-600 space-y-1">
                <p>لتشغيل المزامنة، يجب توفير العناصر التالية:</p>
                <ul className="list-disc pr-5 space-y-0.5">
                  <li>عنوان API الكامل لنظام ERP (Odoo: <span className="font-mono">https://votre-odoo/api</span>).</li>
                  <li>سر <span className="font-mono">ERP_API_KEY</span> في صفحة «Secrets» بلوحة التحكم.</li>
                  <li>خريطة الحقول <span className="font-mono">mapping_json</span> بين TrackOil و ERP.</li>
                  <li>لـ Odoo: اسم قاعدة البيانات، المستخدم، ومفتاح API.</li>
                </ul>
                {missing.length > 0 && <p className="text-amber-700 mt-2">المفقود حالياً: {missing.join(" · ")}</p>}
              </div>
            )}
            <div className="flex flex-wrap gap-2 mt-3">
              <button onClick={() => runAction("test")} disabled={!!busy} className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-stone-200 rounded-lg text-xs text-stone-700 hover:bg-stone-50 disabled:opacity-50"><PlayCircle className="w-3.5 h-3.5" /> اختبار الاتصال</button>
              <button onClick={() => runAction("export")} disabled={!!busy} className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-stone-200 rounded-lg text-xs text-stone-700 hover:bg-stone-50 disabled:opacity-50"><Download className="w-3.5 h-3.5" /> تصدير JSON</button>
              <button onClick={() => runAction("push")} disabled={!!busy} className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-stone-200 rounded-lg text-xs text-stone-700 hover:bg-stone-50 disabled:opacity-50"><Upload className="w-3.5 h-3.5" /> إرسال إلى ERP</button>
              <Link to="/io" className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-stone-200 rounded-lg text-xs text-stone-700 hover:bg-stone-50"><FileJson className="w-3.5 h-3.5" /> CSV / Excel</Link>
            </div>
          </div>
        </div>
      </Card>

      {showForm && (
        <Card className="p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-stone-700">{editId ? "تعديل اتصال ERP" : "إضافة اتصال ERP"}</h3>
            <button onClick={() => setShowForm(false)}><X className="w-4 h-4 text-stone-400" /></button>
          </div>
          <form onSubmit={save} className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input required placeholder="اسم الاتصال" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className={inputCls} />
            <select value={form.erp_type} onChange={e => setForm({ ...form, erp_type: e.target.value })} className={inputCls}>
              <option value="odoo">Odoo</option>
              <option value="sap">SAP</option>
              <option value="sage">Sage</option>
              <option value="generic">REST عام</option>
            </select>
            <input placeholder="عنوان API (https://...)" value={form.base_url} onChange={e => setForm({ ...form, base_url: e.target.value })} className={inputCls} />
            <select value={form.auth_type} onChange={e => setForm({ ...form, auth_type: e.target.value })} className={inputCls}>
              <option value="api_key">مفتاح API</option>
              <option value="basic">Basic Auth</option>
              <option value="oauth2">OAuth2</option>
            </select>
            <input placeholder="اسم متغير السر" value={form.api_key_env} onChange={e => setForm({ ...form, api_key_env: e.target.value })} className={inputCls} />
            <input placeholder="رمز الشركة" value={form.company_code} onChange={e => setForm({ ...form, company_code: e.target.value })} className={inputCls} />
            <label className="flex items-center gap-2 text-sm text-stone-700 px-1">
              <input type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} className="w-4 h-4 accent-emerald-600" /> مُفعّل
            </label>
            <input placeholder='mapping_json: {"Harvest":{"code":"x_harvest_code"}}' value={form.mapping_json} onChange={e => setForm({ ...form, mapping_json: e.target.value })} className="md:col-span-3 w-full px-3 py-2 border border-stone-300 rounded-lg text-sm font-mono" />
            <div className="md:col-span-3 flex gap-2">
              <button type="submit" className="px-5 py-2 bg-emerald-600 text-white text-sm rounded-lg hover:bg-emerald-700">حفظ</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 bg-stone-100 text-stone-600 text-sm rounded-lg">إلغاء</button>
            </div>
          </form>
        </Card>
      )}

      <Card className="p-5 mb-6">
        <h3 className="text-sm font-semibold text-stone-800 mb-3">استيراد من ملف JSON</h3>
        <div className="flex flex-wrap items-center gap-2">
          <select value={importEntity} onChange={e => setImportEntity(e.target.value)} className="px-3 py-2 border border-stone-300 rounded-lg text-sm">
            {ENTITIES.map(e => <option key={e} value={e}>{e}</option>)}
          </select>
          <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-stone-200 rounded-lg text-xs text-stone-700 hover:bg-stone-50 cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> {busy === "import" ? "جاري الاستيراد..." : "اختر ملف JSON"}
            <input type="file" accept="application/json" onChange={e => importJson(e.target.files?.[0])} className="hidden" />
          </label>
          <span className="text-xs text-stone-400">الملف: مصفوفة JSON من السجلات.</span>
        </div>
      </Card>

      {connections.length > 0 && (
        <Card className="overflow-hidden mb-6">
          <div className="px-5 py-4 border-b border-stone-100"><h3 className="text-sm font-semibold text-stone-800">الاتصالات المُعرّفة</h3></div>
          <div className="divide-y divide-stone-100">
            {connections.map(c => (
              <div key={c.id} className="px-5 py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-stone-800">{c.name} <span className="text-xs text-stone-400">({c.erp_type})</span></p>
                  <p className="text-xs text-stone-400 font-mono">{c.base_url || "بدون عنوان"}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={c.active ? "text-emerald-700 bg-emerald-50 border-emerald-200" : "text-stone-500 bg-stone-50 border-stone-200"}>{c.active ? "مُفعّل" : "متوقف"}</Badge>
                  <button onClick={() => openEdit(c)} className="text-stone-300 hover:text-emerald-600"><Pencil className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-100"><h3 className="text-sm font-semibold text-stone-800">سجل التبادلات</h3></div>
        {logs.length === 0 ? <EmptyState icon={Plug} title="لا توجد عمليات تبادل" subtitle="ستظهر هنا محاولات المزامنة والأخطاء" /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 border-b border-stone-200">
                <tr>
                  <th className="text-right px-4 py-3 font-medium text-stone-600">الاتجاه</th>
                  <th className="text-right px-4 py-3 font-medium text-stone-600">الكيان</th>
                  <th className="text-right px-4 py-3 font-medium text-stone-600">الحالة</th>
                  <th className="text-right px-4 py-3 font-medium text-stone-600">السجلات</th>
                  <th className="text-right px-4 py-3 font-medium text-stone-600">الرسالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {logs.map(l => (
                  <tr key={l.id}>
                    <td className="px-4 py-3 text-stone-700">{l.direction}</td>
                    <td className="px-4 py-3 text-stone-500">{l.entity_name || "—"}</td>
                    <td className="px-4 py-3">
                      <Badge className={l.status === "success" ? "text-emerald-700 bg-emerald-50 border-emerald-200" : l.status === "error" ? "text-red-700 bg-red-50 border-red-200" : "text-stone-500 bg-stone-50 border-stone-200"}>{l.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-stone-600">{l.records_count ?? 0}</td>
                    <td className="px-4 py-3 text-xs text-stone-500 max-w-[320px] truncate">{l.message || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}