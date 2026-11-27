// TrackOil - Quality Engine
// محرك حساب الجودة بناءً على المعطيات الكيميائية والعملية

export function calculateQualityScore(analysis, processing, harvest) {
  if (!analysis) return { score: 0, grade: "غير محدد", shelfLife: 0 };

  // 1. نقاط الكيمياء (30%)
  let chemistryScore = 0;
  // الحموضة: كلما قلت كلما تحسنت (المثالي < 0.3%, الحد الأقصى 0.8% للعذراء الممتازة)
  const acidityScore = analysis.acidity != null
    ? Math.max(0, Math.min(100, 100 - (analysis.acidity / 0.8) * 100))
    : 50;
  // البيروكسيد: المثالي < 10, الحد الأقصى 20
  const peroxideScore = analysis.peroxide != null
    ? Math.max(0, Math.min(100, 100 - (analysis.peroxide / 20) * 100))
    : 50;
  // البوليفينولات: كلما زادت كلما تحسنت (المثالي > 300)
  const polyphenolsScore = analysis.polyphenols != null
    ? Math.max(0, Math.min(100, (analysis.polyphenols / 500) * 100))
    : 50;
  chemistryScore = (acidityScore * 0.4 + peroxideScore * 0.3 + polyphenolsScore * 0.3);

  // 2. نقاط العملية (20%)
  let processScore = 50;
  if (processing) {
    // درجة الحرارة المثالية < 27°م
    const tempScore = processing.temperature != null
      ? Math.max(0, 100 - Math.max(0, processing.temperature - 20) * 5)
      : 50;
    processScore = tempScore;
  }

  // 3. نقاط الملوثات (خصم مباشر)
  let contaminantPenalty = analysis.contaminants_flag ? 20 : 0;

  // 4. نقاط النضج (25%)
  let freshnessScore = 50;
  if (harvest && harvest.maturity_index != null) {
    // المثالي بين 2.5 و 4.5
    const mi = harvest.maturity_index;
    if (mi >= 2.5 && mi <= 4.5) freshnessScore = 100;
    else if (mi < 2.5) freshnessScore = Math.max(0, 100 - (2.5 - mi) * 30);
    else freshnessScore = Math.max(0, 100 - (mi - 4.5) * 20);
  }

  // 5. نقاط التخزين (15%) - افتراضية
  const storageScore = 75;
  // 6. نقاط النقل (10%) - افتراضية
  const transportScore = 80;

  const totalScore = Math.round(
    freshnessScore * 0.25 +
    chemistryScore * 0.30 +
    processScore * 0.20 +
    storageScore * 0.15 +
    transportScore * 0.10
  ) - contaminantPenalty;

  const score = Math.max(0, Math.min(100, totalScore));

  let grade = "عادي";
  if (score >= 85) grade = "بريميوم";
  else if (score >= 60) grade = "عادي";
  else grade = "مخاطر";

  // التنبؤ بعمر الرف (أيام)
  const shelfLife = Math.round(score * 1.8 + 30);

  return {
    score,
    grade,
    shelfLife,
    details: {
      freshness: Math.round(freshnessScore),
      chemistry: Math.round(chemistryScore),
      process: Math.round(processScore),
      storage: Math.round(storageScore),
      transport: Math.round(transportScore),
    }
  };
}

export function gradeColor(grade) {
  switch (grade) {
    case "بريميوم": return "text-emerald-600 bg-emerald-50 border-emerald-200";
    case "عادي": return "text-blue-600 bg-blue-50 border-blue-200";
    case "مخاطر": return "text-red-600 bg-red-50 border-red-200";
    default: return "text-gray-600 bg-gray-50 border-gray-200";
  }
}

export function statusColor(status) {
  switch (status) {
    case "جديد": return "text-slate-600 bg-slate-50 border-slate-200";
    case "قيد المعالجة": return "text-amber-600 bg-amber-50 border-amber-200";
    case "في التخزين": return "text-blue-600 bg-blue-50 border-blue-200";
    case "معبأ": return "text-purple-600 bg-purple-50 border-purple-200";
    case "مشحون": return "text-emerald-600 bg-emerald-50 border-emerald-200";
    default: return "text-gray-600 bg-gray-50 border-gray-200";
  }
}