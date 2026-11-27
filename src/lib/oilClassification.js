// تصنيف زيت الزيتون وفق معايير COI — لا يُمنح تصنيف تجاري دون النتائج الكاملة.
export const OIL_CLASSIFICATION_NOTE =
  "التصنيف يعتمد على الحموضة الحرة + مؤشر البيروكسيد + الامتصاص UV (K232 / K270 / ΔK) + التحليل الحسي. لا يكفي رقم الحموضة وحده، والتصنيف يُترك مؤقتاً حتى استكمال النتائج.";

export const OIL_CATEGORIES = [
  {
    grade: "Extra vierge",
    ar: "زيت الزيتون البكر الممتاز",
    criteria: "حموضة ≤ 0.8% · بيروكسيد ≤ 20 meq O₂/kg · K232 ≤ 2.5 · K270 ≤ 0.22 · ΔK ≤ 0.01 · بدون عيوب حسية.",
    conformity: "مطابق للاستهلاك المباشر وفق معايير COI.",
  },
  {
    grade: "Vierge",
    ar: "زيت الزيتون البكر",
    criteria: "حموضة ≤ 2.0% · بيروكسيد ≤ 20 · K270 ≤ 0.25 · عيوب حسية ≤ 2.5.",
    conformity: "صالح للاستهلاك المباشر مع جودة مقبولة.",
  },
  {
    grade: "Lampante",
    ar: "زيت الزيتون البكر غير الصالح للاستهلاك المباشر (اللامبانتي)",
    criteria: "حموضة > 2% أو عيوب حسية مهمة أو ملوثات أو تجاوز حدود البيروكسيد / الامتصاص UV.",
    conformity: "غير صالح للاستهلاك المباشر — يوجّه للتكرير.",
  },
];

/**
 * تصنيف كامل. يعيد null إذا كانت النتائج الأساسية ناقصة.
 * @param {object} data { acidity, peroxide, k232, k270, delta_k, contaminants_flag, sensory_defect }
 */
export function classifyOil({ acidity, peroxide, k232, k270, delta_k, contaminants_flag = false, sensory_defect = "none" } = {}) {
  if (acidity == null || peroxide == null || k232 == null || k270 == null) return null;
  const ac = Number(acidity);
  const po = Number(peroxide);
  const k2 = Number(k232);
  const k27 = Number(k270);
  const dk = Number(delta_k || 0);
  if ([ac, po, k2, k27].some(Number.isNaN)) return null;

  if (contaminants_flag || sensory_defect === "heavy") {
    return {
      grade: "Lampante",
      grade_ar: "اللامبانتي",
      consumable: false,
      color: "red",
      explanation: "وجود ملوثات أو عيب حسي مهم — غير صالح للاستهلاك المباشر.",
    };
  }

  if (ac <= 0.8 && po <= 20 && k2 <= 2.5 && k27 <= 0.22 && dk <= 0.01 && (sensory_defect === "none" || !sensory_defect)) {
    return {
      grade: "Extra vierge",
      grade_ar: "البكر الممتاز",
      consumable: true,
      color: "emerald",
      explanation: "كل المؤشرات ضمن حدود الزيت البكر الممتاز.",
    };
  }

  if (ac <= 2.0 && po <= 20 && k27 <= 0.25 && sensory_defect !== "heavy") {
    return {
      grade: "Vierge",
      grade_ar: "البكر",
      consumable: true,
      color: "amber",
      explanation: "المؤشرات ضمن حدود الزيت البكر — جودة مقبولة.",
    };
  }

  return {
    grade: "Lampante",
    grade_ar: "اللامبانتي",
    consumable: false,
    color: "red",
    explanation: "تجاوز حدود الزيت البكر — غير صالح للاستهلاك المباشر، يوجّه للتكرير.",
  };
}

export function gradeColor(grade) {
  switch (grade) {
    case "Extra vierge":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "Vierge":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "Lampante":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-stone-50 text-stone-600 border-stone-200";
  }
}