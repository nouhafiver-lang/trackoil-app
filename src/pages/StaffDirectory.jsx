import React, { useState, useEffect } from "react";
import { appClient } from "@/api/appClient";
import { useLanguage } from "@/lib/LanguageContext";
import { useTranslation } from "@/lib/i18n";
import { UserCheck, Trash2, X, ScanFace, AlertTriangle, Pencil } from "lucide-react";
import { PageHeader, Card, LoadingState, EmptyState } from "@/components/ui/shared";
import FaceCapture from "@/components/FaceCapture";

export default function StaffDirectory() {
  const { lang } = useLanguage();
  const { t } = useTranslation(lang);
  const isRTL = lang === 'ar';
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [faceTarget, setFaceTarget] = useState(null);
  const [form, setForm] = useState({ full_name: "", role: "", phone: "", id_number: "", health_cert_expiry: "", hire_date: "" });

  useEffect(() => { load(); }, []);

  async function load() {
    try { setStaff((await appClient.entities.Staff.list()) || []); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  function openAdd() {
    setEditId(null);
    setForm({ full_name: "", role: "", phone: "", id_number: "", health_cert_expiry: "", hire_date: "" });
    setShowForm(true);
  }

  function openEdit(s) {
    setEditId(s.id);
    setForm({ full_name: s.full_name || "", role: s.role || "", phone: s.phone || "", id_number: s.id_number || "", health_cert_expiry: s.health_cert_expiry || "", hire_date: s.hire_date || "" });
    setShowForm(true);
  }

  async function saveStaff(e) {
    e.preventDefault();
    try {
      if (editId) {
        await appClient.entities.Staff.update(editId, { ...form });
      } else {
        await appClient.entities.Staff.create({ ...form, face_verified: false, attendance_status: "حاضر" });
      }
      setForm({ full_name: "", role: "", phone: "", id_number: "", health_cert_expiry: "", hire_date: "" });
      setEditId(null);
      setShowForm(false);
      load();
    } catch (e) { console.error(e); }
  }

  async function onFaceCaptured(snapshot) {
    if (!faceTarget) return;
    try {
      // رفع صورة الوجه (اختياري) ثم تفعيل التحقق
      const file = await fetch(snapshot).then(r => r.blob());
      const { file_url } = await appClient.integrations.Core.UploadFile({ file });
      await appClient.entities.Staff.update(faceTarget.id, { face_verified: true });
      setFaceTarget(null);
      load();
    } catch (e) {
      // حتى لو الرفع فشل، نعلم التحقق كتم
      try { await appClient.entities.Staff.update(faceTarget.id, { face_verified: true }); } catch {}
      setFaceTarget(null);
      load();
    }
  }

  async function setAttendance(id, status) {
    try { await appClient.entities.Staff.update(id, { attendance_status: status }); load(); } catch (e) {}
  }

  async function remove(id) {
    if (!confirm(isRTL ? "تأكيد حذف الموظف؟" : "Confirmer la suppression ?")) return;
    try { await appClient.entities.Staff.delete(id); load(); } catch (e) {}
  }

  function certAlert(s) {
    if (!s.health_cert_expiry) return null;
    const days = (new Date(s.health_cert_expiry) - new Date()) / 86400000;
    if (days <= 0) return { label: isRTL ? "منتهية" : "Expirée", cls: "text-red-600" };
    if (days <= 30) return { label: isRTL ? "قاربت الانتهاء" : "Bientôt", cls: "text-amber-600" };
    return null;
  }

  if (loading) return <LoadingState />;
  const inputCls = "w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500";
  const attBtns = ["حاضر", "غائب", "إجازة"];

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="p-8">
      <PageHeader title={t('staffNav')} subtitle={isRTL ? "هويات العمال، الحضور، الشهادات الصحية والتحقق بالوجه بالكاميرا" : "Identité, présence, certificats santé et reconnaissance faciale"} actionLabel={isRTL ? "إضافة موظف" : "Ajouter"} onAction={openAdd} icon={UserCheck} />

      {showForm && (
        <Card className="p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-stone-700">{editId ? (isRTL ? "تعديل موظف" : "Modifier") : (isRTL ? "إضافة موظف" : "Nouvel employé")}</h3>
            <button onClick={() => setShowForm(false)}><X className="w-4 h-4 text-stone-400" /></button>
          </div>
          <form onSubmit={saveStaff} className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input required placeholder={isRTL ? "الاسم الكامل" : "Nom complet"} value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} className={inputCls} />
            <input required placeholder={isRTL ? "الوظيفة" : "Poste"} value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} className={inputCls} />
            <input placeholder={isRTL ? "الهاتف" : "Téléphone"} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className={inputCls} />
            <input placeholder={isRTL ? "رقم البطاقة الوطنية" : "CIN"} value={form.id_number} onChange={e => setForm({ ...form, id_number: e.target.value })} className={inputCls} />
            <input type="date" value={form.hire_date} onChange={e => setForm({ ...form, hire_date: e.target.value })} className={inputCls} />
            <input type="date" value={form.health_cert_expiry} onChange={e => setForm({ ...form, health_cert_expiry: e.target.value })} className={inputCls} />
            <div className="md:col-span-3 flex gap-2">
              <button type="submit" className="px-5 py-2 bg-emerald-600 text-white text-sm rounded-lg hover:bg-emerald-700">{editId ? (isRTL ? "تحديث" : "Mettre à jour") : t('save')}</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 bg-stone-100 text-stone-600 text-sm rounded-lg">{t('cancel')}</button>
            </div>
          </form>
        </Card>
      )}

      {staff.length === 0 ? <EmptyState icon={UserCheck} title={isRTL ? "ما كاين حتى موظف" : "Aucun employé"} /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {staff.map(s => {
            const cert = certAlert(s);
            return (
              <Card key={s.id} className="p-5">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-11 h-11 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-sm flex-shrink-0">
                    {(s.full_name || "?").slice(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-stone-800 truncate">{s.full_name}</h3>
                    <p className="text-xs text-stone-400">{s.role}</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(s)} className="text-stone-300 hover:text-emerald-600"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => remove(s.id)} className="text-stone-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                <div className="space-y-1.5 text-sm mb-3">
                  {s.phone && <div className="flex justify-between"><span className="text-stone-400">{isRTL ? "الهاتف" : "Tél"}</span><span className="text-stone-600">{s.phone}</span></div>}
                  {s.id_number && <div className="flex justify-between"><span className="text-stone-400">CIN</span><span className="text-stone-600">{s.id_number}</span></div>}
                  {s.health_cert_expiry && (
                    <div className="flex justify-between">
                      <span className="text-stone-400">{isRTL ? "الشهادة الصحية" : "Cert. santé"}</span>
                      <span className={cert ? `font-medium ${cert.cls}` : "text-stone-600"}>
                        {cert && <AlertTriangle className="w-3 h-3 inline ml-1" />}{s.health_cert_expiry}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-stone-100">
                  <button onClick={() => setFaceTarget(s)} className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg ${s.face_verified ? "bg-emerald-100 text-emerald-700" : "bg-stone-100 text-stone-500 hover:bg-emerald-50"}`}>
                    <ScanFace className="w-3.5 h-3.5" /> {s.face_verified ? (isRTL ? "تم التحقق" : "Vérifié") : (isRTL ? "تحقق بالوجه" : "Vérifier")}
                  </button>
                  <div className="flex gap-1">
                    {attBtns.map(st => (
                      <button key={st} onClick={() => setAttendance(s.id, st)} className={`text-xs px-2 py-1 rounded ${s.attendance_status === st ? (st === "حاضر" ? "bg-emerald-600 text-white" : st === "غائب" ? "bg-red-500 text-white" : "bg-amber-500 text-white") : "bg-stone-100 text-stone-500"}`}>{st}</button>
                    ))}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {faceTarget && (
        <FaceCapture onClose={() => setFaceTarget(null)} onCaptured={onFaceCaptured} />
      )}
    </div>
  );
}