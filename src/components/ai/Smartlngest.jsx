// TrackOil - Smart Ingestion
// المساعد الذكي: كيحلل أي نص والي بلا ترتيب وكيوزع المستخلص على الكيانات المناسبة تلقائيا
import { useState } from "react";
import { appClient } from "@/api/appClient";
import { Wand2, Loader2, CheckCircle2, AlertCircle, Database } from "lucide-react";
import { Card } from "@/components/ui/shared";

const ENTITY_LABELS = {
  Producer: "منتج",
  Parcel: "حقل",
  Harvest: "حصاد",
  Batch: "دفعة",
  Processing: "معالجة",
  LabAnalysis: "تحليل مختبري",
  Shipment: "شحن",
};

export default function SmartIngest() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  async function run() {
    if (!text.trim()) return;
    setLoading(true); setResult(null);
    try {
      const res = await appClient.integrations.Core.InvokeLLM({
        prompt: `أنت محرك استيراد ذكي لمنصة TrackOil لتتبع زيت الزيتون.
حلل النص التالي واستخرج كل المعلومات المتعلقة بالمنتجين، الحقول، الحصاد، الدفعات، المعالجة، التحاليل المختبرية، والشحنات.
مهم جداً: سمّ كل كيان باسم واضح ومعبّر (مثلا اسم المنتج، رقم الحقل، رمز الدفعة) — ما تخليش شي حقل فارغ بلا قيمة معقولة. عمّر كل الحقول اللي تقدر تستنتجها من النص. إلا ما لقيتيش قيمة لحقل معين، خليه null (ما تخترعش قيم).
رُبط البيانات عبر أسماء المنتجين، أرقام الحقول، وأرقام الدفعات (batch_code) قدر الإمكان.
الكيانات والحقول:
- producers: { name, phone, region, address, country, certifications }
- parcels: { producer_name, parcel_number, surface_ha, variety, soil_type, tree_count, irrigation_type }
- harvests: { producer_name, parcel_number, harvest_date, method, volume_kg, maturity_index, operator }
- batches: { batch_code, unit_code, total_volume, status }
- processings: { batch_code, method, temperature, malaxation_duration, machine_number, operator, processing_date }
- lab_analyses: { batch_code, acidity, peroxide, polyphenols, moisture, analysis_date, lab_name }
- shipments: { batch_code, recipient, recipient_address, transporter, transport_conditions, ship_date, quantity_liters, pallets_count }

النص:
"""${text}"""

أرجع فقط JSON بهذا الشكل:
{ "producers": [...], "parcels": [...], "harvests": [...], "batches": [...], "processings": [...], "lab_analyses": [...], "shipments": [...] }`,
        response_json_schema: {
          type: "object",
          properties: {
            producers: { type: "array", items: { type: "object", additionalProperties: true } },
            parcels: { type: "array", items: { type: "object", additionalProperties: true } },
            harvests: { type: "array", items: { type: "object", additionalProperties: true } },
            batches: { type: "array", items: { type: "object", additionalProperties: true } },
            processings: { type: "array", items: { type: "object", additionalProperties: true } },
            lab_analyses: { type: "array", items: { type: "object", additionalProperties: true } },
            shipments: { type: "array", items: { type: "object", additionalProperties: true } },
          },
        },
      });

      const summary = await applyIngestion(res);
      setResult({ ok: true, summary });
    } catch (err) {
      console.error(err);
      setResult({ ok: false, reply: "تعذر تحليل النص. حاول مرة أخرى." });
    }
    setLoading(false);
  }

  function findByName(list, name) {
    if (!name) return null;
    const n = String(name).trim();
    return list.find((r) => r.name && r.name.trim() === n) || null;
  }

  async function applyIngestion(parsed) {
    const log = [];
    // 1) المنتجون
    const producers = parsed.producers || [];
    const producerMap = {}; // name -> id
    for (const p of producers) {
      try {
        const created = await appClient.entities.Producer.create({
          name: p.name || "بدون اسم",
          phone: p.phone, region: p.region, address: p.address,
          country: p.country || "المغرب", certifications: p.certifications,
        });
        producerMap[created.name] = created.id;
        log.push({ entity: "Producer", label: created.name, id: created.id });
      } catch {}
    }
    // جلب المنتجين الموجودين للربط
    let allProducers = [];
    try { allProducers = await appClient.entities.Producer.list(); } catch {}

    // 2) الحقول
    const parcels = parsed.parcels || [];
    const parcelMap = {}; // "parcel_number|producer_name" -> id
    for (const par of parcels) {
      try {
        const pid = producerMap[par.producer_name] || (allProducers.find(p => p.name === par.producer_name) || {}).id;
        const created = await appClient.entities.Parcel.create({
          producer_id: pid,
          producer_name: par.producer_name,
          parcel_number: par.parcel_number,
          surface_ha: par.surface_ha,
          variety: par.variety,
          soil_type: par.soil_type,
          tree_count: par.tree_count,
          irrigation_type: par.irrigation_type,
        });
        parcelMap[`${par.parcel_number}|${par.producer_name || ""}`] = created.id;
        log.push({ entity: "Parcel", label: par.parcel_number, id: created.id });
      } catch {}
    }
    let allParcels = [];
    try { allParcels = await appClient.entities.Parcel.list(); } catch {}

    // 3) الحصاد
    const harvests = parsed.harvests || [];
    for (const h of harvests) {
      try {
        let parcelId = parcelMap[`${h.parcel_number}|${h.producer_name || ""}`] ||
          (allParcels.find(p => p.parcel_number === h.parcel_number && (!h.producer_name || p.producer_name === h.producer_name)) || {}).id;
        const created = await appClient.entities.Harvest.create({
          parcel_id: parcelId,
          producer_name: h.producer_name,
          parcel_number: h.parcel_number,
          harvest_date: h.harvest_date,
          method: h.method,
          volume_kg: h.volume_kg,
          maturity_index: h.maturity_index,
          operator: h.operator,
        });
        log.push({ entity: "Harvest", label: created.id, id: created.id });
      } catch {}
    }

    // 4) الدفعات
    const batches = parsed.batches || [];
    const batchMap = {}; // batch_code -> id
    for (const b of batches) {
      try {
        const created = await appClient.entities.Batch.create({
          batch_code: b.batch_code,
          unit_code: b.unit_code || "MHJ01",
          total_volume: b.total_volume,
          status: b.status || "جديد",
        });
        batchMap[created.batch_code] = created.id;
        log.push({ entity: "Batch", label: b.batch_code, id: created.id });
      } catch {}
    }
    let allBatches = [];
    try { allBatches = await appClient.entities.Batch.list(); } catch {}

    // 5) المعالجة
    const processings = parsed.processings || [];
    for (const p of processings) {
      try {
        const bid = batchMap[p.batch_code] || (allBatches.find(b => b.batch_code === p.batch_code) || {}).id;
        const created = await appClient.entities.Processing.create({
          batch_id: bid, batch_code: p.batch_code, method: p.method,
          temperature: p.temperature, malaxation_duration: p.malaxation_duration,
          machine_number: p.machine_number, operator: p.operator, processing_date: p.processing_date,
        });
        log.push({ entity: "Processing", label: p.batch_code, id: created.id });
      } catch {}
    }

    // 6) التحاليل
    const labs = parsed.lab_analyses || [];
    for (const a of labs) {
      try {
        const bid = batchMap[a.batch_code] || (allBatches.find(b => b.batch_code === a.batch_code) || {}).id;
        const created = await appClient.entities.LabAnalysis.create({
          batch_id: bid, batch_code: a.batch_code, acidity: a.acidity, peroxide: a.peroxide,
          polyphenols: a.polyphenols, moisture: a.moisture, analysis_date: a.analysis_date, lab_name: a.lab_name,
        });
        log.push({ entity: "LabAnalysis", label: a.batch_code, id: created.id });
      } catch {}
    }

    // 7) الشحن
    const shipments = parsed.shipments || [];
    for (const s of shipments) {
      try {
        const bid = batchMap[s.batch_code] || (allBatches.find(b => b.batch_code === s.batch_code) || {}).id;
        const created = await appClient.entities.Shipment.create({
          batch_id: bid, batch_code: s.batch_code, recipient: s.recipient,
          recipient_address: s.recipient_address, transporter: s.transporter,
          transport_conditions: s.transport_conditions, ship_date: s.ship_date,
          quantity_liters: s.quantity_liters, pallets_count: s.pallets_count,
          status: "قيد الشحن",
        });
        log.push({ entity: "Shipment", label: s.batch_code || created.id, id: created.id });
      } catch {}
    }

    // ملخص بالعدد لكل كيان
    const counts = {};
    log.forEach((l) => { counts[l.entity] = (counts[l.entity] || 0) + 1; });
    return { counts, log };
  }

  return (
    <Card className="p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 bg-violet-50 rounded-lg flex items-center justify-center"><Wand2 className="w-5 h-5 text-violet-600" /></div>
        <div>
          <h3 className="font-semibold text-stone-800">الملء الذكي التلقائي</h3>
          <p className="text-xs text-stone-500">الصق أي معلومات (منتج، حقل، نقل...) والمساعد يوزّع كل قطعة فبلاصتها المناسبة بلا ما تختار شي حاجة.</p>
        </div>
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={6}
        placeholder="مثال: المنتج tayla من مكناس، الهاتف 0612345678. عنده حقل رقم P14 بمساحة 5 هكتار، صنف بيشولين. حصاد 12/11/2025 طريقة يدوية 800 كغ. شحن الدفعة MHJ01-01-003 إلى تطوان عبر الحاج علي 1000 لتر."
        className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:ring-2 focus:ring-violet-500 focus:border-transparent resize-y"
      />
      <button
        onClick={run}
        disabled={loading || !text.trim()}
        className="mt-3 w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium rounded-lg disabled:opacity-50 transition"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
        {loading ? "كنحلل وكنوزع..." : "حلل ووزع تلقائيا"}
      </button>

      {result && (
        <div className={`mt-4 p-4 rounded-lg text-sm ${result.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
          {result.ok ? (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle2 className="w-4 h-4" />
                <p className="font-medium">توزيع المستخلص تم بنجاح</p>
              </div>
              <div className="flex flex-wrap gap-2 mb-3">
                {Object.entries(result.summary.counts).map(([ent, n]) => (
                  <span key={ent} className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-emerald-200 rounded-full text-xs">
                    <Database className="w-3 h-3 text-violet-500" />
                    {ENTITY_LABELS[ent] || ent}: <b>{n}</b>
                  </span>
                ))}
              </div>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {result.summary.log.map((l, i) => (
                  <p key={i} className="text-xs text-stone-600">✓ {ENTITY_LABELS[l.entity]}: {l.label}</p>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {result.reply}</div>
          )}
        </div>
      )}
    </Card>
  );
}