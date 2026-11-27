// Unités de mesure et modes de transport — conversions explicites uniquement.
// Chaque produit conserve son unité ; aucune conversion silencieuse.

export const UNITS = [
  { code: "kg",      ar: "كيلوغرام", fr: "Kilogramme", group: "weight", factor: 1 },
  { code: "t",       ar: "طن",       fr: "Tonne",      group: "weight", factor: 1000 },
  { code: "l",       ar: "لتر",      fr: "Litre",      group: "volume", factor: 1 },
  { code: "caisse",  ar: "صندوق",    fr: "Caisse",     group: "count",  factor: 1 },
  { code: "sachet",  ar: "كيس",      fr: "Sachet",     group: "count",  factor: 1 },
  { code: "palette", ar: "بليتة",    fr: "Palette",    group: "count",  factor: 1 },
];

export const TRANSPORT_MODES = [
  { code: "vrac",   ar: "سائب (Vrac)", fr: "Vrac" },
  { code: "caisse", ar: "صناديق",      fr: "Caisses" },
  { code: "sachet", ar: "أكياس",       fr: "Sachets" },
];

export const GOODS_TYPES = [
  { code: "olives", ar: "زيتون",       fr: "Olives" },
  { code: "huile",  ar: "زيت زيتون",   fr: "Huile d'olive" },
  { code: "autres", ar: "أخرى",        fr: "Autres" },
];

export const TRANSPORT_STATUS = [
  { code: "planifie", ar: "مبرمج",     fr: "Planifié" },
  { code: "en_route", ar: "في الطريق", fr: "En route" },
  { code: "livre",    ar: "تم التسليم", fr: "Livré" },
  { code: "annule",   ar: "ملغى",      fr: "Annulé" },
];

export function unitLabel(code) {
  const u = UNITS.find((x) => x.code === code);
  return u ? u.ar : code;
}

export function modeLabel(code) {
  const m = TRANSPORT_MODES.find((x) => x.code === code);
  return m ? m.ar : code;
}

export function goodsLabel(code) {
  const g = GOODS_TYPES.find((x) => x.code === code);
  return g ? g.ar : code;
}

export function statusLabel(code) {
  const s = TRANSPORT_STATUS.find((x) => x.code === code);
  return s ? s.ar : code;
}

/**
 * Convertit une quantité vers les kilogrammes.
 * Les unités de comptage (caisse/sachet/palette) exigent unit_weight_kg explicite.
 * Les litres ne sont PAS convertis en kg (densité non fournie) → retourne null.
 */
export function toKg(quantity, unit, unitWeightKg) {
  const q = Number(quantity) || 0;
  if (unit === "kg") return q;
  if (unit === "t") return q * 1000;
  if (["caisse", "sachet", "palette"].includes(unit)) {
    const w = Number(unitWeightKg);
    return w > 0 ? q * w : null;
  }
  return null;
}

/** Convertit une quantité vers les litres (seul "l" est convertible). */
export function toLiters(quantity, unit) {
  const q = Number(quantity) || 0;
  return unit === "l" ? q : null;
}

export function fmt(n, digits = 0) {
  if (n == null || Number.isNaN(Number(n))) return "—";
  return Number(n).toLocaleString("fr-MA", { maximumFractionDigits: digits });
}