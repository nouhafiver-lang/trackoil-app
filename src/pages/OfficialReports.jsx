import React, { useState, useEffect } from "react";
import { appClient } from "@/api/appClient";
import { useLanguage } from "@/lib/LanguageContext";
import { useTranslation } from "@/lib/i18n";
import { FileText, Download, FileSpreadsheet, ArrowUp, ArrowDown } from "lucide-react";
import { LoadingState } from "@/components/ui/shared";
import { generatePdfReport, downloadCsv } from "@/lib/reportExport";

export default function OfficialReports() {
  const { lang } = useLanguage();
  const { t } = useTranslation(lang);
  const isRTL = lang === "ar";
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({});
  const [busy, setBusy] = useState("");

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const [batches, analyses, producers, parcels, harvests, processings, shipments] = await Promise.all([
        appClient.entities.Batch.list(),
        appClient.entities.LabAnalysis.list(),
        appClient.entities.Producer.list(),
        appClient.entities.Parcel.list(),
        appClient.entities.Harvest.list(),
        appClient.entities.Processing.list(),
        appClient.entities.Shipment.list(),
      ]);
      setData({ batches, analyses, producers, parcels, harvests, processings, shipments });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  const array = (x) => x || [];
  const conform = (a) => a && a.acidity <= 0.8 && a.peroxide <= 20 && !a.contaminants_flag;
  const compliancePct = () => {
    const a = array(data.analyses);
    if (!a.length) return 0;
    return Math.round((a.filter(conform).length / a.length) * 100);
  };

  function row(label, value) {
    return (
      <div key={label + value} className="flex items-center justify-between border-b border-stone-100 py-2 last:border-0">
        <span className="text-sm text-stone-500">{label}</span>
        <span className="text-sm font-semibold text-stone-800">{value ?? "—"}</span>
      </div>
    );
  }

  function onssaPdf() {
    setBusy("onssa");
    const a = array(data.analyses);
    const conformCount = a.filter(conform).length;
    generatePdfReport({
      title: "Rapport ONSSA — Contrôle qualité huile d'olive",
      subtitle: "Office National de Sécurité Sanitaire des Produits Alimentaires (Maroc)",
      filename: "Rapport_ONSSA_TrackOil.pdf",
      sections: [
        {
          heading: "1. Synthèse de conformité",
          paragraph: `Taux de conformité globale aux seuils COI/ONSSA : ${compliancePct()}% (${conformCount}/${a.length} analyses conformes). Seuils: acidité ≤ 0,8% — indice de peroxyde ≤ 20 meq/O2/kg — sans contaminants.`,
          table: {
            columns: ["Lot", "Acidité (%)", "Peroxyde", "Polyphénols", "Conformité"],
            rows: a.map((x) => [
              x.batch_code || x.batch_id || "—",
              x.acidity ?? "—",
              x.peroxide ?? "—",
              x.polyphenols ?? "—",
              conform(x) ? "Conforme" : "Non conforme",
            ]),
          },
        },
        {
          heading: "2. Lots et grades qualité",
          table: {
            columns: ["Code lot", "Volume (L)", "Grade", "Score", "Statut"],
            rows: array(data.batches).map((b) => [
              b.batch_code || "—",
              b.total_volume ?? "—",
              b.grade || "—",
              b.quality_score ?? "—",
              b.status || "—",
            ]),
          },
        },
      ],
    });
    setBusy("");
  }

  function draPdf() {
    setBusy("dra");
    const h = array(data.harvests);
    const p = array(data.parcels);
    generatePdfReport({
      title: "Rapport DRA — Suivi agronomique et récolte",
      subtitle: "Direction Régionale de l'Agriculture — Traçabilité parcelle → récolte",
      filename: "Rapport_DRA_TrackOil.pdf",
      sections: [
        {
          heading: "1. Inventaire des parcelles",
          table: {
            columns: ["Parcelle", "Producteur", "Surface (ha)", "Variété", "Irrigation"],
            rows: p.map((x) => [
              x.parcel_number || "—",
              x.producer_name || "—",
              x.surface_ha ?? "—",
              x.variety || "—",
              x.irrigation_type || "—",
            ]),
          },
        },
        {
          heading: "2. Récoltes et indice de maturité",
          table: {
            columns: ["Code récolte", "Parcelle", "Date", "Volume (kg)", "Indice maturité"],
            rows: h.map((x) => [
              x.harvest_code || "—",
              x.parcel_number || "—",
              x.harvest_date || "—",
              x.volume_kg ?? "—",
              x.maturity_index ?? "—",
            ]),
          },
        },
      ],
    });
    setBusy("");
  }

  function foodexPdf() {
    setBusy("foodex");
    const s = array(data.shipments);
    const a = array(data.analyses);
    const byBatch = (code) => a.find((x) => x.batch_code === code);
    generatePdfReport({
      title: "Rapport Morocco Foodex — Exportation",
      subtitle: "Établissement et contrôle de conformité des lots exportés",
      filename: "Rapport_MoroccoFoodex_TrackOil.pdf",
      sections: [
        {
          heading: "1. Expéditions",
          table: {
            columns: ["Code expédition", "Lot", "Volume (L)", "Destinataire", "Pays/Adresse", "Statut"],
            rows: s.map((x) => [
              x.ship_code || "—",
              x.batch_code || "—",
              x.quantity_liters ?? "—",
              x.recipient || "—",
              x.recipient_address || "—",
              x.status || "—",
            ]),
          },
        },
        {
          heading: "2. Conformité export (d'après analyses labo)",
          table: {
            columns: ["Lot", "Acidité", "Peroxyde", "Conformité"],
            rows: s.map((x) => {
              const lab = byBatch(x.batch_code);
              return [
                x.batch_code || "—",
                lab?.acidity ?? "—",
                lab?.peroxide ?? "—",
                lab ? (conform(lab) ? "Conforme" : "Non conforme") : "—" ,
              ];
            }),
          },
        },
      ],
    });
    setBusy("");
  }

  function traceabilityPdf(direction) {
    setBusy(direction);
    const batches = array(data.batches);
    const sections = batches.map((b) => {
      const harvests = array(data.harvests).filter((h) =>
        (b.harvest_ids || []).includes(h.id)
      );
      const parcels = array(data.parcels).filter((pc) =>
        harvests.some((h) => h.parcel_id === pc.id)
      );
      const producers = array(data.producers).filter((pr) =>
        parcels.some((pc) => pc.producer_id === pr.id)
      );
      const processing = array(data.processings).filter((p) => p.batch_id === b.id);
      const lab = array(data.analyses).filter((a) => a.batch_id === b.id);
      const ships = array(data.shipments).filter((s) => s.batch_id === b.id);

      if (direction === "ascending") {
        return {
          heading: `Lot ${b.batch_code} — Traçabilité ascendante`,
          paragraph: `Consommateur → Lot → Récoltes → Parcelles → Producteurs`,
          table: {
            columns: ["Niveau", "Code / Nom", "Détail"],
            rows: [
              ["Lot", b.batch_code || "—", `${b.total_volume || 0} L — ${b.grade || "—"}`],
              ...harvests.map((h) => ["Récolte", h.harvest_code || h.id, `${h.harvest_date || "—"} — ${h.volume_kg || 0} kg`]),
              ...parcels.map((pc) => ["Parcelle", pc.parcel_number || "—", `${pc.surface_ha || 0} ha — ${pc.variety || "—"}`]),
              ...producers.map((pr) => ["Producteur", pr.name || "—", `${pr.region || ""} ${pr.country || ""}`.trim()]),
            ],
          },
        };
      }
      return {
        heading: `Lot ${b.batch_code} — Traçabilité descendante`,
        paragraph: `Lot → Traitement → Analyses → Expéditions`,
        table: {
          columns: ["Niveau", "Code", "Détail"],
          rows: [
            ["Lot", b.batch_code || "—", `${b.total_volume || 0} L`],
            ...processing.map((p) => ["Traitement", p.processing_code || "—", `${p.method || ""} ${p.temperature || ""}°C`.trim()]),
            ...lab.map((a) => ["Analyse", a.batch_code || a.id, `Ac ${a.acidity || 0} / IP ${a.peroxide || 0}`]),
            ...ships.map((s) => ["Expédition", s.ship_code || "—", `${s.recipient || ""} — ${s.status || ""}`.trim()]),
          ],
        },
      };
    });

    generatePdfReport({
      title:
        direction === "ascending"
          ? "Traçabilité ascendante — Consommateur → Origine"
          : "Traçabilité descendante — Origine → Consommateur",
      subtitle: "Conforme Règlement CE 178/2002 sur la traçabilité alimentaire",
      filename:
        direction === "ascending"
          ? "Traceabilite_Ascendante_TrackOil.pdf"
          : "Traceabilite_Descendante_TrackOil.pdf",
      sections,
    });
    setBusy("");
  }

  function fullCsv() {
    setBusy("csv");
    const b = array(data.batches);
    const a = array(data.analyses);
    const labByBatch = (id) => a.find((x) => x.batch_id === id);
    downloadCsv(
      "TrackOil_Export_complet",
      ["batch_code", "unit_code", "volume_L", "grade", "score", "status", "acidity", "peroxide", "polyphenols", "conformite"],
      b.map((x) => {
        const lab = labByBatch(x.id);
        return [
          x.batch_code,
          x.unit_code,
          x.total_volume,
          x.grade,
          x.quality_score,
          x.status,
          lab?.acidity,
          lab?.peroxide,
          lab?.polyphenols,
          lab ? (conform(lab) ? "Conforme" : "Non conforme") : "",
        ];
      })
    );
    setBusy("");
  }

  if (loading) return <LoadingState />;

  const colorMap = {
    emerald: { bg: "bg-emerald-50", text: "text-emerald-600" },
    blue: { bg: "bg-blue-50", text: "text-blue-600" },
    amber: { bg: "bg-amber-50", text: "text-amber-600" },
  };

  const reports = [
    { key: "onssa",  title: isRTL ? "تقرير ONSSA" : "Rapport ONSSA", desc: isRTL ? "مراقبة الجودة وفق عتبات مكتب السلامة الصحية" : "Contrôle qualité — Office de sécurité sanitaire", onClick: onssaPdf,  icon: FileText, color: "emerald" },
    { key: "dra",    title: isRTL ? "تقرير DRA" : "Rapport DRA", desc: isRTL ? "متابعة فلاحية وحصاد" : "Suivi agronomique et récolte", onClick: draPdf, icon: FileText, color: "blue" },
    { key: "foodex", title: isRTL ? "تقرير Morocco Foodex" : "Rapport Morocco Foodex", desc: isRTL ? "مراقبة التصدير" : "Contrôle export", onClick: foodexPdf, icon: FileText, color: "amber" },
  ];

  return (
    <div className="p-8" dir={isRTL ? "rtl" : "ltr"}>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-stone-800 font-display">
          {isRTL ? "الوثائق التنظيمية والتنزل" : "Documents réglementaires & Téléchargement"}
        </h1>
        <p className="text-sm text-stone-500 mt-1">
          {isRTL
            ? "توليد تقارير PDF و Excel لكل المنظمات (ONSSA · DRA · Morocco Foodex) + التتبعية الصاعدة/النازلة"
            : "Génération PDF & Excel pour ONSSA, DRA, Morocco Foodex + traçabilité ascendante/descendante"}
        </p>
      </div>

      {/* Compliance summary */}
      <div className="bg-white rounded-xl border border-stone-200 p-5 mb-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {row(isRTL ? "التحاليل" : "Analyses", array(data.analyses).length)}
          {row(isRTL ? "الدفعات" : "Lots", array(data.batches).length)}
          {row(isRTL ? "الشحنات" : "Expéditions", array(data.shipments).length)}
          {row(isRTL ? "نسبة الامتثال" : "Conformité", `${compliancePct()}%`)}
        </div>
      </div>

      {/* Regulator reports */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {reports.map((r) => {
          const Icon = r.icon;
          return (
            <div key={r.key} className="bg-white rounded-xl border border-stone-200 p-5">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${colorMap[r.color].bg}`}>
                <Icon className={`w-5 h-5 ${colorMap[r.color].text}`} />
              </div>
              <h3 className="text-sm font-semibold text-stone-800">{r.title}</h3>
              <p className="text-xs text-stone-500 mt-1 mb-4">{r.desc}</p>
              <button
                onClick={r.onClick}
                disabled={!!busy}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-stone-800 hover:bg-stone-900 text-white text-sm rounded-lg disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                {busy === r.key ? (isRTL ? "جاري..." : "Génération...") : isRTL ? "تنزيل PDF" : "Télécharger PDF"}
              </button>
            </div>
          );
        })}
      </div>

      {/* Traceability */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-stone-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <ArrowUp className="w-5 h-5 text-emerald-600" />
            <h3 className="text-sm font-semibold text-stone-800">
              {isRTL ? "التتبعية الصاعدة" : "Traçabilité ascendante"}
            </h3>
          </div>
          <p className="text-xs text-stone-500 mb-4">
            {isRTL ? "من المستهلك إلى المزرعة (منتج → قطعة → حصاد → دفعة)" : "Du consommateur à l'origine"}
          </p>
          <button
            onClick={() => traceabilityPdf("ascending")}
            disabled={!!busy}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm rounded-lg disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {busy === "ascending" ? (isRTL ? "جاري..." : "...") : isRTL ? "تنزيل PDF" : "Télécharger PDF"}
          </button>
        </div>
        <div className="bg-white rounded-xl border border-stone-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <ArrowDown className="w-5 h-5 text-blue-600" />
            <h3 className="text-sm font-semibold text-stone-800">
              {isRTL ? "التتبعية النازلة" : "Traçabilité descendante"}
            </h3>
          </div>
          <p className="text-xs text-stone-500 mb-4">
            {isRTL ? "من المزرعة إلى المستهلك" : "De l'origine au consommateur"}
          </p>
          <button
            onClick={() => traceabilityPdf("descending")}
            disabled={!!busy}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {busy === "descending" ? (isRTL ? "جاري..." : "...") : isRTL ? "تنزيل PDF" : "Télécharger PDF"}
          </button>
        </div>
      </div>

      {/* Full export */}
      <div className="bg-white rounded-xl border border-stone-200 p-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-stone-700" />
            <div>
              <h3 className="text-sm font-semibold text-stone-800">
                {isRTL ? "تصدير شامل (Excel/CSV)" : "Export complet (Excel/CSV)"}
              </h3>
              <p className="text-xs text-stone-500">
                {isRTL ? "كل الدفعات مع التحاليل والامتثال" : "Tous les lots + analyses + conformité"}
              </p>
            </div>
          </div>
          <button
            onClick={fullCsv}
            disabled={!!busy}
            className="flex items-center gap-2 px-4 py-2 bg-stone-800 hover:bg-stone-900 text-white text-sm rounded-lg disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {busy === "csv" ? (isRTL ? "جاري..." : "...") : isRTL ? "تنزيل CSV" : "Télécharger CSV"}
          </button>
        </div>
      </div>

      <p className="text-xs text-stone-400 mt-4">
        {isRTL
          ? "ملاحظة: أصناف PDF بالفرنسية (المكتبات العربية غير مدعومة في jsPDF). تصدير Word سيتوفر قريبا."
          : "Note : les PDF sont en français (jsPDF ne supporte pas l'arabe). Export Word à venir."}
      </p>
    </div>
  );
}