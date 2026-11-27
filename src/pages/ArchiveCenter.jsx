import React, { useEffect, useState } from "react";
import { Archive, Plus, Trash2, X, Pencil, FileText, Link2, Tag, Calendar } from "lucide-react";
import { PageHeader, Card, LoadingState, EmptyState, Badge } from "@/components/ui/shared";
import DocumentsUploader from "@/components/DocumentsUploader";
import { useRole } from "@/lib/userRole";
import { canWrite } from "@/lib/roles";
import { offlineList, offlineCreate, offlineUpdate, offlineDelete } from "@/lib/offlineApi";

const DOC_TYPES = ["شهادة تقنية", "تقرير تنظيمي", "وثيقة ممسوحة", "تحليل مخبري", "أخرى"];
const EMPTY = { title: "", doc_type: "أخرى", file_url: "", entity_ref: "", tags: [], archived_date: "", source: "", notes: "" };

export default function ArchiveCenter() {
  const role = useRole();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  useEffect(() => { load(); }, []);
  async function load() {
    try { setItems((await offlineList("Archive")) || []); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  const writable = role ? canWrite(role, "/archive-center") : false;
  const inputCls = "w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500";

  function openAdd() { setEditId(null); setForm({ ...EMPTY, archived_date: new Date().toISOString().slice(0, 10) }); setShowForm(true); }
  function openEdit(it) {
    setEditId(it.id);
    setForm({
      title: it.title || "", doc_type: it.doc_type || "أخرى", file_url: it.file_url || "",
      entity_ref: it.entity_ref || "", tags: Array.isArray(it.tags) ? it.tags : [],
      archived_date: it.archived_date ? String(it.archived_date).slice(0, 10) : "", source: it.source || "", notes: it.notes || "",
      documents: Array.isArray(it.documents) ? it.documents : [],
    });
    setShowForm(true);
  }

  async function save(e) {
    e.preventDefault();
    const payload = { ...form, tags: Array.isArray(form.tags) ? form.tags : String(form.tags || "").split(",").map(s => s.trim()).filter(Boolean), archived_date: form.archived_date || new Date().toISOString().slice(0, 10) };
    if (editId) await offlineUpdate("Archive", editId, payload);
    else await offlineCreate("Archive", payload);
    setShowForm(false); setEditId(null); setForm(EMPTY); load();
  }

  async function remove(id) {
    if (!confirm("تأكيد حذف الوثيقة من الأرشيف؟")) return;
    await offlineDelete("Archive", id); load();
  }

  const filtered = items.filter(it => {
    const hay = `${it.title || ""} ${it.doc_type || ""} ${it.entity_ref || ""} ${it.source || ""} ${(it.tags || []).join(" ")}`.toLowerCase();
    return (!q || hay.includes(q.toLowerCase())) && (!typeFilter || it.doc_type === typeFilter);
  });

  if (loading) return <LoadingState />;

  return (
    <div dir="rtl" className="p-8">
      <PageHeader title="مركز الأرشيف" subtitle="أرشفة الوثائق التقنية والتنظيمية وربطها بالكيانات" actionLabel={writable ? "إضافة وثيقة" : undefined} onAction={writable ? openAdd : undefined} icon={Archive} />

      <Card className="p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="بحث بالعنوان، الوسم، المصدر..." className={inputCls} />
          <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className={inputCls}>
            <option value="">كل أنواع الوثائق</option>
            {DOC_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <div className="text-sm text-stone-500 flex items-center">النتائج: {filtered.length}</div>
        </div>
      </Card>

      {showForm && (
        <Card className="p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-stone-700">{editId ? "تعديل وثيقة" : "إضافة وثيقة للأرشيف"}</h3>
            <button onClick={() => setShowForm(false)}><X className="w-4 h-4 text-stone-400" /></button>
          </div>
          <form onSubmit={save} className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="عنوان الوثيقة *" className={inputCls} />
            <select value={form.doc_type} onChange={e => setForm({ ...form, doc_type: e.target.value })} className={inputCls}>
              {DOC_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <input value={form.entity_ref} onChange={e => setForm({ ...form, entity_ref: e.target.value })} placeholder="الكيان/المرجع المرتبط (رمز دفعة، منتج...)" className={inputCls} />
            <input value={form.source} onChange={e => setForm({ ...form, source: e.target.value })} placeholder="المصدر (مختبر، ONSSA، إدارة...)" className={inputCls} />
            <input type="date" value={form.archived_date} onChange={e => setForm({ ...form, archived_date: e.target.value })} className={inputCls} />
            <input value={Array.isArray(form.tags) ? form.tags.join(", ") : form.tags} onChange={e => setForm({ ...form, tags: e.target.value })} placeholder="وسوم مفصولة بفاصلة" className={inputCls} />
            <input value={form.file_url} onChange={e => setForm({ ...form, file_url: e.target.value })} placeholder="رابط الملف (اختياري)" className={`${inputCls} md:col-span-2`} />
            <div className="md:col-span-2">
              <p className="text-xs text-stone-500 mb-1">مرفقات</p>
              <DocumentsUploader documents={form.documents || []} onChange={docs => setForm({ ...form, documents: docs, file_url: form.file_url || docs?.[0]?.url || docs?.[0]?.file_url || "" })} />
            </div>
            <textarea value={form.notes || ""} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="ملاحظات" className={`${inputCls} md:col-span-2`} rows={3} />
            <div className="md:col-span-2 flex gap-2">
              <button type="submit" className="px-5 py-2 bg-emerald-600 text-white text-sm rounded-lg hover:bg-emerald-700">{editId ? "تحديث" : "حفظ"}</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 bg-stone-100 text-stone-600 text-sm rounded-lg">إلغاء</button>
            </div>
          </form>
        </Card>
      )}

      {filtered.length === 0 ? (
        <EmptyState icon={Archive} title="لا توجد وثائق مؤرشفة" subtitle="أضف الشهادات والتقارير والوثائق لربطها بسلسلة التتبع" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(it => (
            <Card key={it.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                    <h3 className="font-medium text-stone-800 truncate">{it.title}</h3>
                  </div>
                  <Badge className="text-emerald-700 bg-emerald-50 border-emerald-200">{it.doc_type || "أخرى"}</Badge>
                </div>
                {writable && (
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => openEdit(it)} className="text-stone-400 hover:text-emerald-600"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => remove(it.id)} className="text-stone-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                  </div>
                )}
              </div>
              <div className="mt-3 space-y-1.5 text-xs text-stone-500">
                {it.entity_ref && <div className="flex items-center gap-1.5"><Link2 className="w-3.5 h-3.5" /><span className="truncate">{it.entity_ref}</span></div>}
                {it.source && <div className="truncate">المصدر: {it.source}</div>}
                {it.archived_date && <div className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /><span>{String(it.archived_date).slice(0, 10)}</span></div>}
                {Array.isArray(it.tags) && it.tags.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap"><Tag className="w-3.5 h-3.5" />{it.tags.map((t, i) => <span key={i} className="px-1.5 py-0.5 bg-stone-100 rounded">{t}</span>)}</div>
                )}
              </div>
              {(it.file_url || it.documents?.[0]?.url || it.documents?.[0]?.file_url) && (
                <a href={it.file_url || it.documents?.[0]?.url || it.documents?.[0]?.file_url} target="_blank" rel="noreferrer" className="mt-3 inline-flex text-xs text-emerald-600 hover:underline">فتح الوثيقة</a>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}