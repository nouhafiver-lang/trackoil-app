import React, { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { appClient } from "@/api/appClient";
import { QrCode, Search, Droplet, Users, Calendar, Gauge, ShieldCheck, Award, Package, FileText } from "lucide-react";
import { Card, LoadingState, Badge } from "@/components/ui/shared";
import { Image } from "@/components/ui/image";
import { gradeColor, calculateQualityScore } from "@/lib/qualityEngine";
import QrScanner from "@/components/QrScanner";

export default function Scan() {
  const [searchParams] = useSearchParams();
  const [code, setCode] = useState(searchParams.get("code") || "");
  const [searched, setSearched] = useState(!!searchParams.get("code"));
  const [loading, setLoading] = useState(false);
  const [batch, setBatch] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [processing, setProcessing] = useState(null);
  const [harvests, setHarvests] = useState([]);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (searchParams.get("code")) {
      handleSearch(searchParams.get("code"));
    }
  }, []);

  async function handleSearch(searchCode) {
    const query = searchCode || code;
    setCode(query);
    if (!query) return;
    setLoading(true);
    setNotFound(false);
    setSearched(true);
    setBatch(null);
    try {
      const allBatches = await appClient.entities.Batch.list();
      const found = allBatches?.find(b => b.batch_code === query);
      if (!found) {
        setNotFound(true);
        return;
      }
      setBatch(found);

      const allAnalysis = await appClient.entities.LabAnalysis.list();
      setAnalysis(allAnalysis?.find(a => a.batch_id === found.id) || null);

      const allProcessing = await appClient.entities.Processing.list();
      setProcessing(allProcessing?.find(p => p.batch_id === found.id) || null);

      const harvestIds = found.harvest_ids || [];
      const allHarvests = await appClient.entities.Harvest.list();
      setHarvests(allHarvests?.filter(h => harvestIds.includes(h.id)) || []);
    } catch (err) {
      console.error(err);
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }

  function handleScanResult(scannedCode) {
    setCode(scannedCode);
    handleSearch(scannedCode);
  }

  const qualityResult = (batch && analysis) ? calculateQualityScore(analysis, processing, harvests[0]) : null;

  return (
    <div dir="rtl" className="min-h-screen bg-gradient-to-b from-emerald-50 to-stone-50 flex flex-col items-center pt-12 px-4">
      <div className="w-full max-w-2xl">
        {/* الشعار */}
        <div className="text-center mb-8">
          <div className="inline-flex w-16 h-16 bg-gradient-to-br from-emerald-600 to-green-700 rounded-2xl items-center justify-center shadow-lg mb-4">
            <Droplet className="w-8 h-8 text-white" fill="currentColor" />
          </div>
          <h1 className="text-2xl font-bold text-stone-800">تراك أويل</h1>
          <p className="text-sm text-stone-500 mt-1">تتبع زيت الزيتون من الحقل إلى المستهلك</p>
        </div>

        {/* البحث */}
        <Card className="p-6 mb-6">
          <QrScanner onResult={handleScanResult} label="امسح QR" />
          <div className="flex gap-2 mt-4">
            <div className="relative flex-1">
              <QrCode className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
              <input
                type="text"
                value={code}
                onChange={e => setCode(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleSearch()}
                placeholder="أدخل رمز التتبع (مثال: MHJ01-01-001)"
                className="w-full pr-10 pl-4 py-3 border border-stone-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
            <button
              onClick={() => handleSearch()}
              disabled={loading}
              className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg flex items-center gap-2 disabled:opacity-50"
            >
              <Search className="w-4 h-4" /> بحث
            </button>
          </div>
        </Card>

        {loading && <LoadingState />}

        {notFound && !loading && (
          <Card className="p-8 text-center">
            <QrCode className="w-12 h-12 text-stone-300 mx-auto mb-3" />
            <p className="text-sm text-stone-600 font-medium">لم يتم العثور على الدفعة</p>
            <p className="text-xs text-stone-400 mt-1">تأكد من صحة رمز التتبع المدخل</p>
          </Card>
        )}

        {/* النتيجة */}
        {batch && !loading && (
          <div className="space-y-4">
            {/* بطاقة الجودة */}
            {qualityResult && (
              <Card className="p-6 bg-gradient-to-l from-emerald-50 to-white">
                <div className="flex items-center gap-5">
                  <div className="relative w-20 h-20 flex-shrink-0">
                    <svg className="w-20 h-20 transform -rotate-90">
                      <circle cx="40" cy="40" r="34" stroke="#e7e5e4" strokeWidth="7" fill="none" />
                      <circle
                        cx="40" cy="40" r="34"
                        stroke={qualityResult.score >= 85 ? "#059669" : qualityResult.score >= 60 ? "#3b82f6" : "#ef4444"}
                        strokeWidth="7" fill="none"
                        strokeDasharray={`${(qualityResult.score / 100) * 213.6} 213.6`}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-xl font-bold text-stone-800">{qualityResult.score}</span>
                      <span className="text-[10px] text-stone-400">/100</span>
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Award className="w-4 h-4 text-emerald-600" />
                      <h2 className="text-base font-semibold text-stone-800">جودة مضمونة</h2>
                    </div>
                    <p className="text-sm text-stone-600">التصنيف: <span className="font-medium">{qualityResult.grade}</span></p>
                    <p className="text-xs text-stone-500 mt-0.5">العمر المتوقع: {qualityResult.shelfLife} يوم</p>
                  </div>
                  <Badge className={gradeColor(qualityResult.grade)}>{qualityResult.grade}</Badge>
                </div>
              </Card>
            )}

            {/* معلومات الدفعة */}
            <Card className="p-5">
              <h3 className="text-sm font-semibold text-stone-700 mb-3 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> معلومات المنتج
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-stone-500">رمز التتبع:</span><span className="font-mono font-medium text-stone-800">{batch.batch_code}</span></div>
                <div className="flex justify-between"><span className="text-stone-500">الحجم:</span><span className="text-stone-800">{batch.total_volume} لتر</span></div>
                <div className="flex justify-between"><span className="text-stone-500">تاريخ الإنتاج:</span><span className="text-stone-800">{batch.created_at_label || "—"}</span></div>
                <div className="flex justify-between"><span className="text-stone-500">المعاكسة:</span><span className="text-stone-800">معصرة الحاجوي — وادي الجديدة</span></div>
              </div>
            </Card>

            {/* صور ووثائق المنتج */}
            {(batch.product_image_url || batch.logo_url || batch.harvest_pdf_url || batch.processing_pdf_url || batch.lab_pdf_url || batch.shipment_pdf_url) && (
              <Card className="p-5">
                <h3 className="text-sm font-semibold text-stone-700 mb-3 flex items-center gap-2">
                  <Package className="w-4 h-4 text-emerald-600" /> صور ووثائق المنتج
                </h3>
                {(batch.logo_url || batch.product_image_url) && (
                  <div className="grid grid-cols-2 gap-3 mb-3">
                    {batch.logo_url && (
                      <div>
                        <p className="text-xs text-stone-500 mb-1">الشعار</p>
                        <Image src={batch.logo_url} alt="شعار" fittingType="fit" className="w-full h-24 rounded-lg border border-stone-200 bg-stone-50" />
                      </div>
                    )}
                    {batch.product_image_url && (
                      <div>
                        <p className="text-xs text-stone-500 mb-1">المنتج النهائي</p>
                        <Image src={batch.product_image_url} alt="منتج" fittingType="fill" className="w-full h-24 rounded-lg border border-stone-200" />
                      </div>
                    )}
                  </div>
                )}
                <div className="space-y-2">
                  {batch.harvest_pdf_url && <a href={batch.harvest_pdf_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 p-2.5 bg-stone-50 rounded-lg text-sm text-stone-700 hover:bg-stone-100 transition"><FileText className="w-4 h-4 text-red-500" /> PDF — الحصاد</a>}
                  {batch.processing_pdf_url && <a href={batch.processing_pdf_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 p-2.5 bg-stone-50 rounded-lg text-sm text-stone-700 hover:bg-stone-100 transition"><FileText className="w-4 h-4 text-red-500" /> PDF — الاستخراج</a>}
                  {batch.lab_pdf_url && <a href={batch.lab_pdf_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 p-2.5 bg-stone-50 rounded-lg text-sm text-stone-700 hover:bg-stone-100 transition"><FileText className="w-4 h-4 text-red-500" /> PDF — التحليل المخبري</a>}
                  {batch.shipment_pdf_url && <a href={batch.shipment_pdf_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 p-2.5 bg-stone-50 rounded-lg text-sm text-stone-700 hover:bg-stone-100 transition"><FileText className="w-4 h-4 text-red-500" /> PDF — الشحن</a>}
                </div>
              </Card>
            )}

            {/* التحاليل */}
            {analysis && (
              <Card className="p-5">
                <h3 className="text-sm font-semibold text-stone-700 mb-3 flex items-center gap-2">
                  <Gauge className="w-4 h-4 text-amber-600" /> التحاليل المخبرية
                </h3>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="bg-stone-50 rounded-lg p-3"><p className="text-xs text-stone-500">الحموضة</p><p className="font-semibold text-stone-800">{analysis.acidity}%</p></div>
                  <div className="bg-stone-50 rounded-lg p-3"><p className="text-xs text-stone-500">البيروكسيد</p><p className="font-semibold text-stone-800">{analysis.peroxide}</p></div>
                  <div className="bg-stone-50 rounded-lg p-3"><p className="text-xs text-stone-500">البوليفينولات</p><p className="font-semibold text-stone-800">{analysis.polyphenols} mg/kg</p></div>
                  <div className="bg-stone-50 rounded-lg p-3"><p className="text-xs text-stone-500">الرطوبة</p><p className="font-semibold text-stone-800">{analysis.moisture}%</p></div>
                </div>
              </Card>
            )}

            {/* المنتجون */}
            {batch.producer_names && batch.producer_names.length > 0 && (
              <Card className="p-5">
                <h3 className="text-sm font-semibold text-stone-700 mb-3 flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-600" /> المنتجون
                </h3>
                <div className="flex flex-wrap gap-2">
                  {batch.producer_names.map((name, i) => (
                    <Badge key={i} className="text-emerald-700 bg-emerald-50 border-emerald-200">{name}</Badge>
                  ))}
                </div>
              </Card>
            )}

            {/* المحاصيل */}
            {harvests.length > 0 && (
              <Card className="p-5">
                <h3 className="text-sm font-semibold text-stone-700 mb-3 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-amber-600" /> تواريخ الحصاد
                </h3>
                <div className="space-y-2 text-sm">
                  {harvests.map(h => (
                    <div key={h.id} className="flex justify-between">
                      <span className="text-stone-600">{h.producer_name}</span>
                      <span className="text-stone-500">{h.harvest_date ? new Date(h.harvest_date).toLocaleDateString("ar-MA") : "—"}</span>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            <div className="text-center pt-2">
              <p className="text-xs text-stone-400">هذه المعلومات مضمونة وموثقة من قبل نظام تراك أويل</p>
              <Link to="/" className="text-xs text-emerald-600 hover:underline mt-1 inline-block">العودة للوحة التحكم</Link>
            </div>
          </div>
        )}

        {!searched && !loading && (
          <Card className="p-8 text-center">
            <QrCode className="w-12 h-12 text-stone-300 mx-auto mb-3" />
            <p className="text-sm text-stone-600 font-medium">أدخل رمز التتبع</p>
            <p className="text-xs text-stone-400 mt-1">ابحث عن أي دفعة باستخدام رمزها الفريد</p>
          </Card>
        )}
      </div>
    </div>
  );
}