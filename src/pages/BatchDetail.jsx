import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { appClient } from "@/api/appClient";
import { ArrowRight, Package, Users, MapPin, TreeDeciduous, FlaskConical, Cog, Truck, QrCode, Plus, X, Image as ImageIcon } from "lucide-react";
import { Card, LoadingState, Badge, EmptyState } from "@/components/ui/shared";
import { statusColor, gradeColor, calculateQualityScore } from "@/lib/qualityEngine";
import { classifyOil, gradeColor as oilGradeColor } from "@/lib/oilClassification";
import MediaUploader from "@/components/MediaUploader";

export default function BatchDetail() {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [batch, setBatch] = useState(null);
  const [harvests, setHarvests] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [producers, setProducers] = useState([]);
  const [processing, setProcessing] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [shipments, setShipments] = useState([]);
  const [showAnalysisForm, setShowAnalysisForm] = useState(false);
  const [showProcessingForm, setShowProcessingForm] = useState(false);
  const [analysisForm, setAnalysisForm] = useState({ acidity: "", peroxide: "", polyphenols: "", moisture: "", contaminants_flag: false, sensory_defect: "none", lab_name: "" });
  const [processingForm, setProcessingForm] = useState({ method: "مرحلتان", machine_number: "1", temperature: "", malaxation_duration: "", extraction_yield: "", operator: "" });

  useEffect(() => { load(); }, [id]);

  async function load() {
    try {
      const batchData = await appClient.entities.Batch.get(id);
      setBatch(batchData);

      const harvestIds = batchData.harvest_ids || [];
      const allHarvests = await appClient.entities.Harvest.list();
      const batchHarvests = allHarvests?.filter(h => harvestIds.includes(h.id)) || [];
      setHarvests(batchHarvests);

      const producerIds = [...new Set(batchHarvests.map(h => h.producer_name).filter(Boolean))];
      const allProducers = await appClient.entities.Producer.list();
      setProducers(allProducers?.filter(p => producerIds.includes(p.name)) || []);

      const parcelIds = [...new Set(batchHarvests.map(h => h.parcel_id).filter(Boolean))];
      const allParcels = await appClient.entities.Parcel.list();
      setParcels(allParcels?.filter(p => parcelIds.includes(p.id)) || []);

      const allProcessing = await appClient.entities.Processing.list();
      setProcessing(allProcessing?.find(p => p.batch_id === id) || null);

      const allAnalysis = await appClient.entities.LabAnalysis.list();
      setAnalysis(allAnalysis?.find(a => a.batch_id === id) || null);

      const allShipments = await appClient.entities.Shipment.list();
      setShipments(allShipments?.filter(s => s.batch_id === id) || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }

  async function handleAnalysisSubmit(e) {
    e.preventDefault();
    const data = {
      batch_id: id,
      batch_code: batch.batch_code,
      acidity: parseFloat(analysisForm.acidity) || 0,
      peroxide: parseFloat(analysisForm.peroxide) || 0,
      polyphenols: parseFloat(analysisForm.polyphenols) || 0,
      moisture: parseFloat(analysisForm.moisture) || 0,
      contaminants_flag: analysisForm.contaminants_flag,
      sensory_defect: analysisForm.sensory_defect,
      lab_name: analysisForm.lab_name,
      analysis_date: new Date().toISOString().split("T")[0],
    };

    let existing = analysis;
    if (existing) {
      await appClient.entities.LabAnalysis.update(existing.id, data);
    } else {
      existing = await appClient.entities.LabAnalysis.create(data);
    }
    setAnalysis({ ...existing, ...data });

    // حساب الجودة تلقائياً
    const harvest = harvests[0];
    const result = calculateQualityScore(data, processing, harvest);
    await appClient.entities.Batch.update(id, { quality_score: result.score, grade: result.grade });
    setBatch({ ...batch, quality_score: result.score, grade: result.grade });

    setShowAnalysisForm(false);
    setAnalysisForm({ acidity: "", peroxide: "", polyphenols: "", moisture: "", contaminants_flag: false, sensory_defect: "none", lab_name: "" });
  }

  async function handleProcessingSubmit(e) {
    e.preventDefault();
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, "0");
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const hh = String(now.getHours()).padStart(2, "0");
    const nn = String(now.getMinutes()).padStart(2, "0");
    const processingCode = `${batch.unit_code}-${processingForm.machine_number}-${dd}${mm}${hh}${nn}`;

    const data = {
      batch_id: id,
      batch_code: batch.batch_code,
      ...processingForm,
      temperature: parseFloat(processingForm.temperature) || 0,
      malaxation_duration: parseFloat(processingForm.malaxation_duration) || 0,
      extraction_yield: parseFloat(processingForm.extraction_yield) || 0,
      processing_date: now.toISOString().split("T")[0],
      processing_code: processingCode,
    };

    let result;
    if (processing) {
      result = await appClient.entities.Processing.update(processing.id, data);
      setProcessing({ ...processing, ...data });
    } else {
      result = await appClient.entities.Processing.create(data);
      setProcessing(result);
    }

    // تحديث حالة الدفعة
    await appClient.entities.Batch.update(id, { status: "قيد المعالجة" });
    setBatch({ ...batch, status: "قيد المعالجة" });

    setShowProcessingForm(false);
  }

  async function handleMediaSave(field, fileUrl) {
    const updated = { [field]: fileUrl };
    await appClient.entities.Batch.update(id, updated);
    setBatch({ ...batch, ...updated });
  }

  if (loading) return <LoadingState />;
  if (!batch) return <EmptyState icon={Package} title="الدفعة غير موجودة" />;

  const qualityResult = analysis ? calculateQualityScore(analysis, processing, harvests[0]) : null;

  return (
    <div dir="rtl" className="p-8">
      {/* الرأس */}
      <div className="mb-6">
        <Link to="/batches" className="inline-flex items-center gap-1 text-sm text-stone-500 hover:text-stone-700 mb-3">
          <ArrowRight className="w-4 h-4" /> العودة للدفعات
        </Link>
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-stone-800 font-mono">{batch.batch_code}</h1>
              {batch.grade && <Badge className={gradeColor(batch.grade)}>{batch.grade}</Badge>}
              <Badge className={statusColor(batch.status)}>{batch.status}</Badge>
            </div>
            <p className="text-sm text-stone-500 mt-1">الحجم: {batch.total_volume || 0} لتر — {batch.producer_names?.length || 0} منتج</p>
          </div>
          <Link
            to={`/scan?code=${batch.batch_code}`}
            className="inline-flex items-center gap-2 px-4 py-2 bg-stone-800 hover:bg-stone-900 text-white text-sm font-medium rounded-lg"
          >
            <QrCode className="w-4 h-4" /> عرض QR
          </Link>
        </div>
      </div>

      {/* بطاقة الجودة */}
      {qualityResult && (
        <Card className="p-6 mb-6 bg-gradient-to-l from-emerald-50 to-white">
          <div className="flex items-center gap-6">
            <div className="relative w-24 h-24 flex-shrink-0">
              <svg className="w-24 h-24 transform -rotate-90">
                <circle cx="48" cy="48" r="40" stroke="#e7e5e4" strokeWidth="8" fill="none" />
                <circle
                  cx="48" cy="48" r="40"
                  stroke={qualityResult.score >= 85 ? "#059669" : qualityResult.score >= 60 ? "#3b82f6" : "#ef4444"}
                  strokeWidth="8" fill="none"
                  strokeDasharray={`${(qualityResult.score / 100) * 251.2} 251.2`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-stone-800">{qualityResult.score}</span>
                <span className="text-xs text-stone-400">/100</span>
              </div>
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-stone-800 mb-1">نقاط الجودة</h2>
              <p className="text-sm text-stone-500 mb-3">التصنيف: {qualityResult.grade} — العمر المتوقع: {qualityResult.shelfLife} يوم</p>
              <div className="grid grid-cols-5 gap-2">
                {[
                  { label: "النضج", val: qualityResult.details.freshness },
                  { label: "الكيمياء", val: qualityResult.details.chemistry },
                  { label: "العملية", val: qualityResult.details.process },
                  { label: "التخزين", val: qualityResult.details.storage },
                  { label: "النقل", val: qualityResult.details.transport },
                ].map((d) => (
                  <div key={d.label} className="text-center">
                    <p className="text-xs text-stone-500 mb-1">{d.label}</p>
                    <p className="text-sm font-semibold text-stone-700">{d.val}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* سلسلة التتبع */}
      <h2 className="text-base font-semibold text-stone-800 mb-4">سلسلة التتبع — من الحقل إلى المستهلك</h2>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        {/* المنتجون */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-semibold text-stone-700">المنتجون</h3>
            </div>
            <Badge className="text-stone-600 bg-stone-50 border-stone-200">{producers.length}</Badge>
          </div>
          {producers.length === 0 ? (
            <p className="text-xs text-stone-400">لا توجد بيانات</p>
          ) : (
            <div className="space-y-2">
              {producers.map(p => (
                <div key={p.id} className="flex items-center justify-between text-sm">
                  <span className="text-stone-700">{p.name}</span>
                  <span className="text-xs text-stone-400 font-mono">Z01A0{p.producer_number}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* الحقول */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-semibold text-stone-700">الحقول</h3>
            </div>
            <Badge className="text-stone-600 bg-stone-50 border-stone-200">{parcels.length}</Badge>
          </div>
          {parcels.length === 0 ? (
            <p className="text-xs text-stone-400">لا توجد بيانات</p>
          ) : (
            <div className="space-y-2">
              {parcels.map(p => (
                <div key={p.id} className="flex items-center justify-between text-sm">
                  <span className="text-stone-700">حقل #{p.parcel_number} — {p.variety}</span>
                  <span className="text-xs text-stone-400">{p.surface_ha} هكتار</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* المحاصيل */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <TreeDeciduous className="w-4 h-4 text-amber-600" />
              <h3 className="text-sm font-semibold text-stone-700">المحاصيل</h3>
            </div>
            <Badge className="text-stone-600 bg-stone-50 border-stone-200">{harvests.length}</Badge>
          </div>
          {harvests.length === 0 ? (
            <p className="text-xs text-stone-400">لا توجد بيانات</p>
          ) : (
            <div className="space-y-2">
              {harvests.map(h => (
                <div key={h.id} className="flex items-center justify-between text-sm">
                  <span className="text-stone-700 font-mono text-xs">{h.harvest_code}</span>
                  <span className="text-xs text-stone-400">{h.volume_kg} كغ</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* المعالجة (العصر) */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Cog className="w-4 h-4 text-purple-600" />
              <h3 className="text-sm font-semibold text-stone-700">العيصر (المعالجة)</h3>
            </div>
            {processing ? (
              <Badge className="text-emerald-600 bg-emerald-50 border-emerald-200">مسجل</Badge>
            ) : (
              <button onClick={() => setShowProcessingForm(true)} className="text-xs text-emerald-600 hover:text-emerald-700 flex items-center gap-1">
                <Plus className="w-3 h-3" /> إضافة
              </button>
            )}
          </div>
          {processing ? (
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between"><span className="text-stone-500">الطريقة:</span><span className="text-stone-700">{processing.method}</span></div>
              <div className="flex justify-between"><span className="text-stone-500">الحرارة:</span><span className="text-stone-700">{processing.temperature}°م</span></div>
              <div className="flex justify-between"><span className="text-stone-500">مدة الخلط:</span><span className="text-stone-700">{processing.malaxation_duration} دقيقة</span></div>
              <div className="flex justify-between"><span className="text-stone-500">معدل الاستخراج:</span><span className="text-stone-700">{processing.extraction_yield}%</span></div>
              <div className="flex justify-between"><span className="text-stone-500">الآلة:</span><span className="text-stone-700 font-mono text-xs">{processing.processing_code}</span></div>
            </div>
          ) : (
            <p className="text-xs text-stone-400">لم يتم تسجيل بيانات المعالجة</p>
          )}
        </Card>
      </div>

      {/* التحاليل المخبرية */}
      <Card className="p-5 mb-6">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm font-semibold text-stone-700">التحاليل المخبرية</h3>
          </div>
          <button onClick={() => { setAnalysisForm(analysis ? { acidity: analysis.acidity, peroxide: analysis.peroxide, polyphenols: analysis.polyphenols, moisture: analysis.moisture, contaminants_flag: analysis.contaminants_flag, sensory_defect: analysis.sensory_defect || "none", lab_name: analysis.lab_name } : analysisForm); setShowAnalysisForm(true); }} className="text-xs text-emerald-600 hover:text-emerald-700 flex items-center gap-1">
            {analysis ? "تعديل" : <><Plus className="w-3 h-3" /> إضافة</>}
          </button>
        </div>
        {analysis ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div><p className="text-xs text-stone-500">الحموضة</p><p className="font-semibold text-stone-800">{analysis.acidity}%</p></div>
              <div><p className="text-xs text-stone-500">البيروكسيد</p><p className="font-semibold text-stone-800">{analysis.peroxide}</p></div>
              <div><p className="text-xs text-stone-500">البوليفينولات</p><p className="font-semibold text-stone-800">{analysis.polyphenols} mg/kg</p></div>
              <div><p className="text-xs text-stone-500">الرطوبة</p><p className="font-semibold text-stone-800">{analysis.moisture}%</p></div>
              {analysis.contaminants_flag && <Badge className="text-red-600 bg-red-50 border-red-200">⚠ وجود ملوثات</Badge>}
            </div>
            {(() => {
              const c = classifyOil(analysis);
              if (!c) return null;
              return (
                <div className="mt-4 pt-4 border-t border-stone-100">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="text-xs text-stone-500">تصنيف الزيت:</span>
                    <Badge className={oilGradeColor(c.grade)}>{c.grade} — {c.grade_ar}</Badge>
                    {!c.consumable && <Badge className="text-red-600 bg-red-50 border-red-200">غير صالح للاستهلاك</Badge>}
                  </div>
                  <p className="text-xs text-stone-400">{c.explanation}</p>
                </div>
              );
            })()}
          </>
        ) : (
          <p className="text-xs text-stone-400">لم يتم تسجيل تحاليل مخبرية</p>
        )}
      </Card>

      {/* الشحنات */}
      <Card className="p-5">
        <div className="flex items-center gap-2 mb-3">
          <Truck className="w-4 h-4 text-emerald-600" />
          <h3 className="text-sm font-semibold text-stone-700">الشحنات</h3>
        </div>
        {shipments.length === 0 ? (
          <p className="text-xs text-stone-400">لا توجد شحنات</p>
        ) : (
          <div className="space-y-2">
            {shipments.map(s => (
              <div key={s.id} className="flex items-center justify-between text-sm border-b border-stone-100 pb-2">
                <span className="text-stone-700">{s.recipient || "—"}</span>
                <span className="text-xs text-stone-400">{s.quantity_liters} لتر — {s.ship_date ? new Date(s.ship_date).toLocaleDateString("ar-MA") : ""}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* صور ووثائق المنتج */}
      <Card className="p-5 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <ImageIcon className="w-4 h-4 text-emerald-600" />
          <h3 className="text-sm font-semibold text-stone-700">صور ووثائق المنتج</h3>
        </div>
        <p className="text-xs text-stone-400 mb-4">تظهر هذه الصور والوثائق عند مسح QR من طرف المستهلك.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <MediaUploader label="صورة المنتج النهائي" type="image" accept="image/*" currentUrl={batch.product_image_url} onSave={url => handleMediaSave("product_image_url", url)} />
          <MediaUploader label="شعار العلامة" type="image" accept="image/*" currentUrl={batch.logo_url} onSave={url => handleMediaSave("logo_url", url)} />
          <MediaUploader label="PDF — الحصاد" type="pdf" accept="application/pdf" currentUrl={batch.harvest_pdf_url} onSave={url => handleMediaSave("harvest_pdf_url", url)} />
          <MediaUploader label="PDF — الاستخراج" type="pdf" accept="application/pdf" currentUrl={batch.processing_pdf_url} onSave={url => handleMediaSave("processing_pdf_url", url)} />
          <MediaUploader label="PDF — التحليل المخبري" type="pdf" accept="application/pdf" currentUrl={batch.lab_pdf_url} onSave={url => handleMediaSave("lab_pdf_url", url)} />
          <MediaUploader label="PDF — الشحن" type="pdf" accept="application/pdf" currentUrl={batch.shipment_pdf_url} onSave={url => handleMediaSave("shipment_pdf_url", url)} />
        </div>
      </Card>

      {/* نافذة تحليل */}
      {showAnalysisForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowAnalysisForm(false)}>
          <Card className="p-6 max-w-lg w-full" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-stone-800">التحاليل المخبرية</h3>
              <button onClick={() => setShowAnalysisForm(false)}><X className="w-5 h-5 text-stone-400" /></button>
            </div>
            <form onSubmit={handleAnalysisSubmit} className="grid grid-cols-2 gap-3">
              <div><label className="block text-xs text-stone-600 mb-1">الحموضة (%)</label><input type="number" step="0.01" value={analysisForm.acidity} onChange={e => setAnalysisForm({ ...analysisForm, acidity: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" /></div>
              <div><label className="block text-xs text-stone-600 mb-1">البيروكسيد</label><input type="number" step="0.1" value={analysisForm.peroxide} onChange={e => setAnalysisForm({ ...analysisForm, peroxide: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" /></div>
              <div><label className="block text-xs text-stone-600 mb-1">البوليفينولات (mg/kg)</label><input type="number" value={analysisForm.polyphenols} onChange={e => setAnalysisForm({ ...analysisForm, polyphenols: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" /></div>
              <div><label className="block text-xs text-stone-600 mb-1">الرطوبة (%)</label><input type="number" step="0.1" value={analysisForm.moisture} onChange={e => setAnalysisForm({ ...analysisForm, moisture: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" /></div>
              <div className="col-span-2"><label className="block text-xs text-stone-600 mb-1">المخبر</label><input type="text" value={analysisForm.lab_name} onChange={e => setAnalysisForm({ ...analysisForm, lab_name: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" /></div>
              <div className="col-span-2"><label className="block text-xs text-stone-600 mb-1">العيوب الحسية</label><select value={analysisForm.sensory_defect} onChange={e => setAnalysisForm({ ...analysisForm, sensory_defect: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"><option value="none">لا شيء</option><option value="light">عيب خفيف</option><option value="heavy">عيب مهم</option></select></div>
              <div className="col-span-2"><label className="flex items-center gap-2 text-sm text-stone-700"><input type="checkbox" checked={analysisForm.contaminants_flag} onChange={e => setAnalysisForm({ ...analysisForm, contaminants_flag: e.target.checked })} className="w-4 h-4 accent-emerald-600" /> وجود ملوثات</label></div>
              <div className="col-span-2 flex gap-2 pt-2"><button type="submit" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg flex-1">حفظ وحساب الجودة</button></div>
            </form>
          </Card>
        </div>
      )}

      {/* نافذة معالجة */}
      {showProcessingForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowProcessingForm(false)}>
          <Card className="p-6 max-w-lg w-full" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-stone-800">بيانات المعالجة (العصر)</h3>
              <button onClick={() => setShowProcessingForm(false)}><X className="w-5 h-5 text-stone-400" /></button>
            </div>
            <form onSubmit={handleProcessingSubmit} className="grid grid-cols-2 gap-3">
              <div><label className="block text-xs text-stone-600 mb-1">الطريقة</label><select value={processingForm.method} onChange={e => setProcessingForm({ ...processingForm, method: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"><option value="مرحلتان">مرحلتان</option><option value="ثلاث مراحل">ثلاث مراحل</option><option value="عصر تقليدي">عصر تقليدي</option></select></div>
              <div><label className="block text-xs text-stone-600 mb-1">رقم الآلة</label><input type="text" value={processingForm.machine_number} onChange={e => setProcessingForm({ ...processingForm, machine_number: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" /></div>
              <div><label className="block text-xs text-stone-600 mb-1">درجة الحرارة (°م)</label><input type="number" value={processingForm.temperature} onChange={e => setProcessingForm({ ...processingForm, temperature: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" /></div>
              <div><label className="block text-xs text-stone-600 mb-1">مدة الخلط (دقيقة)</label><input type="number" value={processingForm.malaxation_duration} onChange={e => setProcessingForm({ ...processingForm, malaxation_duration: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" /></div>
              <div><label className="block text-xs text-stone-600 mb-1">معدل الاستخراج (%)</label><input type="number" step="0.1" value={processingForm.extraction_yield} onChange={e => setProcessingForm({ ...processingForm, extraction_yield: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" /></div>
              <div><label className="block text-xs text-stone-600 mb-1">المشغل</label><input type="text" value={processingForm.operator} onChange={e => setProcessingForm({ ...processingForm, operator: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" /></div>
              <div className="col-span-2 flex gap-2 pt-2"><button type="submit" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg flex-1">حفظ</button></div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}