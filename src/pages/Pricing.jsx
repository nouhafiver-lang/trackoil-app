import { Link } from "react-router-dom";
import { Check, ArrowLeft, Sprout, ShieldCheck, Sparkles, Building2 } from "lucide-react";
import { Image } from "@/components/ui/image";

const LOGO = "https://media.base44.com/images/public/6a5d50d0bd63bb033771753f/9932a4ed2_logo_white_.png";

const packs = [
  {
    code: "basic",
    name: "Basic",
    tagline: "Pour débuter",
    icon: Sprout,
    color: "emerald",
    price: "Gratuit",
    period: "",
    features: [
      "Gestion simple des lots",
      "Ajout manuel des producteurs",
      "Stock basique",
      "Dashboard simple (quantité, stock)",
      "1 utilisateur (admin)",
    ],
  },
  {
    code: "pro",
    name: "Pro",
    tagline: "Structurer l'activité",
    icon: ShieldCheck,
    color: "blue",
    price: "299",
    period: "DH/mois",
    popular: true,
    features: [
      "Tout du Basic +",
      "Traçabilité avancée (par parcelle)",
      "Analyse qualité (acidité, K232…)",
      "Alertes automatiques (qualité / stock)",
      "Upload documents (PDF, COI…)",
      "Multi-utilisateurs (admin + opérateur)",
    ],
  },
  {
    code: "advanced",
    name: "Advanced",
    tagline: "Automatisation + gain de temps",
    icon: Sparkles,
    color: "purple",
    price: "699",
    period: "DH/mois",
    features: [
      "Tout du Pro +",
      "AI Assistant (commandes + analyse docs)",
      "OCR (scanner documents)",
      "Gestion logistique (entrées/sorties/export)",
      "Rapports automatiques",
      "Historique complet des lots",
      "Intégration API",
    ],
  },
  {
    code: "enterprise",
    name: "Enterprise",
    tagline: "Grandes structures / export",
    icon: Building2,
    color: "red",
    price: "Sur devis",
    period: "",
    features: [
      "Tout du Advanced +",
      "Multi-sites",
      "Gestion équipes (rôles avancés)",
      "Dashboard personnalisé",
      "Audit & conformité (ISO, ONSSA)",
      "Support dédié",
      "Data export avancé",
    ],
  },
];

const colorMap = {
  emerald: { ring: "ring-emerald-500", bg: "bg-emerald-50", text: "text-emerald-600", btn: "bg-emerald-600 hover:bg-emerald-700", border: "border-emerald-200" },
  blue: { ring: "ring-blue-500", bg: "bg-blue-50", text: "text-blue-600", btn: "bg-blue-600 hover:bg-blue-700", border: "border-blue-200" },
  purple: { ring: "ring-purple-500", bg: "bg-purple-50", text: "text-purple-600", btn: "bg-purple-600 hover:bg-purple-700", border: "border-purple-200" },
  red: { ring: "ring-red-500", bg: "bg-red-50", text: "text-red-600", btn: "bg-red-600 hover:bg-red-700", border: "border-red-200" },
};

const roles = [
  { emoji: "👑", name: "Admin", desc: "Accès total — gère utilisateurs, lots, paramètres, voit tous les dashboards" },
  { emoji: "👷", name: "Opérateur", desc: "Ajoute lots, met à jour stock, upload documents, accès limité au dashboard" },
  { emoji: "🧪", name: "Qualité", desc: "Ajoute résultats d'analyse, suit conformité, déclenche alertes qualité" },
  { emoji: "🚚", name: "Logistique", desc: "Gère entrées/sorties, suit export, met à jour statut livraison" },
  { emoji: "👁️", name: "Viewer", desc: "Consulte dashboard, voit rapports uniquement (lecture seule)" },
];

export default function Pricing() {
  return (
    <div dir="rtl" className="min-h-screen bg-stone-50 font-body">
      {/* Nav */}
      <header className="absolute top-0 inset-x-0 z-20">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl overflow-hidden shadow-lg bg-white ring-1 ring-white/30">
              <Image src={LOGO} alt="TrackOil" fittingType="fill" className="w-full h-full" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white font-display drop-shadow">TrackOil</h1>
              <p className="text-xs text-emerald-50/90">منصة تتبع زيت الزيتون الذكية</p>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/login" className="px-5 py-2.5 text-sm font-medium text-white bg-white/10 backdrop-blur rounded-lg hover:bg-white/20 transition border border-white/20">
              تسجيل الدخول
            </Link>
            <Link to="/register" className="px-5 py-2.5 text-sm font-medium text-emerald-900 bg-white rounded-lg hover:bg-emerald-50 transition shadow-md">
              إنشاء حساب
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative pt-32 pb-20 bg-stone-900 overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-900 via-stone-900 to-stone-950" />
        </div>
        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center text-white">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-100 text-sm font-medium mb-6">
            <Sparkles className="w-4 h-4" /> Packs adaptés à chaque structure
          </span>
          <h2 className="text-4xl md:text-5xl font-bold font-display leading-tight mb-5">
            اختر الباقة المناسبة ليك
          </h2>
          <p className="text-lg text-stone-300 max-w-2xl mx-auto">
            من التعاونيات الصغيرة حتى المصدّرين الكبار — TrackOil كينمو معاك. بدا مجاناً، وزيد الباقة ملي تكبر.
          </p>
        </div>
      </section>

      {/* Packs */}
      <section className="py-20 bg-stone-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {packs.map((p) => {
              const c = colorMap[p.color];
              const Icon = p.icon;
              return (
                <div
                  key={p.code}
                  className={`relative bg-white rounded-2xl p-7 border-2 ${p.popular ? c.border + " ring-2 " + c.ring + " shadow-xl lg:scale-105" : "border-stone-200 shadow-sm"} transition-all hover:shadow-lg`}
                >
                  {p.popular && (
                    <span className={`absolute -top-3 right-1/2 translate-x-1/2 px-3 py-1 ${c.btn} text-white text-xs font-bold rounded-full`}>
                      الأكثر شعبية
                    </span>
                  )}
                  <div className={`w-12 h-12 rounded-xl ${c.bg} flex items-center justify-center mb-5`}>
                    <Icon className={`w-6 h-6 ${c.text}`} />
                  </div>
                  <h3 className="text-xl font-bold text-stone-800 font-display">{p.name}</h3>
                  <p className="text-sm text-stone-500 mb-4">{p.tagline}</p>
                  <div className="mb-5">
                    <span className="text-3xl font-bold text-stone-800 font-display">{p.price}</span>
                    {p.period && <span className="text-sm text-stone-400 mr-1">{p.period}</span>}
                  </div>
                  <ul className="space-y-2.5 mb-6">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-stone-600">
                        <Check className={`w-4 h-4 ${c.text} flex-shrink-0 mt-0.5`} />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    to="/register"
                    className={`block w-full text-center px-4 py-3 ${p.popular ? c.btn + " text-white" : "bg-stone-100 hover:bg-stone-200 text-stone-800"} text-sm font-semibold rounded-xl transition`}
                  >
                    {p.price === "Sur devis" ? "تواصل معنا" : "بدا دابا"}
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Roles */}
      <section className="py-20 bg-white">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-stone-800 font-display mb-3">5 أدوار واضحة لفريقك</h2>
            <p className="text-stone-500">كل واحد كيشوف غير الخدمة ديالو — بلا تعقيد.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {roles.map((r) => (
              <div key={r.name} className="bg-stone-50 rounded-2xl p-6 border border-stone-200 hover:shadow-md transition">
                <div className="text-3xl mb-3">{r.emoji}</div>
                <h3 className="text-lg font-semibold text-stone-800 mb-2">{r.name}</h3>
                <p className="text-sm text-stone-500 leading-relaxed">{r.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-emerald-700">
        <div className="max-w-4xl mx-auto px-6 text-center text-white">
          <h2 className="text-3xl font-bold font-display mb-4">بدا مجاناً بالباقة Basic</h2>
          <p className="text-emerald-100 mb-8 text-lg">بلا بطاقة بنكية — سجّل دابا وكتفتح ليك المنصة كاملة.</p>
          <Link to="/register" className="inline-flex items-center gap-2 px-8 py-4 bg-white text-emerald-700 text-base font-bold rounded-xl hover:bg-emerald-50 transition shadow-xl">
            إنشاء حساب مجاني <ArrowLeft className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-stone-950 text-stone-400 py-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg overflow-hidden bg-white">
              <Image src={LOGO} alt="TrackOil" fittingType="fill" className="w-full h-full" />
            </div>
            <div>
              <p className="text-white font-semibold">TrackOil</p>
              <p className="text-xs">منصة تتبع زيت الزيتون — المغرب</p>
            </div>
          </div>
          <div className="flex items-center gap-6 text-sm">
            <Link to="/login" className="hover:text-white transition">تسجيل الدخول</Link>
            <Link to="/register" className="hover:text-white transition">إنشاء حساب</Link>
            <Link to="/" className="hover:text-white transition">الرئيسية</Link>
          </div>
        </div>
        <p className="text-center text-xs text-stone-600 mt-6">© {new Date().getFullYear()} TrackOil — جميع الحقوق محفوظة</p>
      </footer>
    </div>
  );
}