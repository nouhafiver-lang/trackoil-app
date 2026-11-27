import { Link } from "react-router-dom";
import { Leaf, FlaskConical, Truck, QrCode, Mic, BarChart3, ArrowLeft, CheckCircle2, Globe, Sprout, ShieldCheck } from "lucide-react";
import { Image } from "@/components/ui/image";

const HERO = "https://media.base44.com/images/public/6a5d50d0bd63bb033771753f/da3211d50_generated_image.png";
const HARVEST = "https://media.base44.com/images/public/6a5d50d0bd63bb033771753f/f90a6e4a9_generated_image.png";
const LAB = "https://media.base44.com/images/public/6a5d50d0bd63bb033771753f/8407b265c_generated_image.png";
const LOGISTICS = "https://media.base44.com/images/public/6a5d50d0bd63bb033771753f/2499e0731_generated_image.png";
const LOGO = "https://media.base44.com/images/public/6a5d50d0bd63bb033771753f/9932a4ed2_logo_white_.png";

const features = [
{ icon: Sprout, title: "تتبع من الزيتونة إلى الزجاجة", desc: "كل قطرة زيت لها مسار كامل: المنتج، الزيتونة، الحصاد، الاستخلاص، التحليل المخبري، والشحن." },
{ icon: FlaskConical, title: "محرك جودة بالذكاء الاصطناعي", desc: "درجة جودة من 100 حسب الحموضة، البيروكسيد، البوليفينولات — مطابق لمعايير COI و ONSSA." },
{ icon: Truck, title: "لوجستيك وتتبع GPS لحظي", desc: "تابع شحنات زيت الزيتون في الوقت الحقيقي واربطها بالدفعات والمستلمين." },
{ icon: QrCode, title: "تتبع ثنائي عبر QR", desc: "المستهلك يمسح الكود ويرى كل رحلة زيت الزيتون بشفافية تامة." },
{ icon: Mic, title: "مساعد ذكي بالدارجة", desc: "زيد منتج، زيتونة، أو شحنة بالصوت أو بالنص — والمساعد كيوزع المستخلص تلقائيا." },
{ icon: BarChart3, title: "تقارير رسمية مفصلة", desc: "تصدير PDF / Word / Excel / صورة مطابق لمتطلبات ONSSA و DRA و Foodex." }];


const steps = [
{ img: HARVEST, title: "الزيتونة والحصاد", desc: "\u0645\u0639\u0644\u0648\u0645\u0627\u062A \u0627\u0644\u0632\u064A\u062A\u0648\u0646 \u0628\u0645\u0639\u0644\u0648\u0645\u0627\u062A GPS\u060C \u0627\u0644\u0623\u0635\u0646\u0627\u0641\u060C \u0637\u0631\u0642 \u0627\u0644\u0631\u064A\u060C \u0648\u0645\u0624\u0634\u0631 \u0627\u0644\u0646\u0636\u062C." },
{ img: LAB, title: "الاستخلاص والتحليل", desc: "طرق العصر، درجة الحرارة، الخلط (Malaxation)، والتحاليل المختبرية الكيميائية." },
{ img: LOGISTICS, title: "الشحن والتتبع", desc: "شحنات زيت الزيتون بالكميات، الناقلين، ظروف النقل، وتتبع GPS لحظي." }];


export default function Landing() {
  return (
    <div dir="rtl" className="min-h-screen bg-stone-50 font-body">
      {/* Nav */}
      <header className="absolute top-0 inset-x-0 z-20">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl overflow-hidden shadow-lg bg-white ring-1 ring-white/30">
              <Image src={LOGO} alt="TrackOil" fittingType="fill" className="w-full h-full" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white font-display drop-shadow">TrackOil</h1>
              <p className="text-xs text-emerald-50/90">منصة تتبع زيت الزيتون الذكية</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/pricing" className="px-5 py-2.5 text-sm font-medium text-white bg-white/10 backdrop-blur rounded-lg hover:bg-white/20 transition border border-white/20">
              الباقات
            </Link>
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
      <section className="relative h-[680px] min-h-[600px] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <Image src={HERO} alt="بستان زيتون مغربي عند الغروب" fittingType="fill" className="w-full h-full" />
          <div className="absolute inset-0 bg-gradient-to-b from-stone-900/70 via-stone-900/55 to-stone-900/75" />
        </div>
        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center text-white">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-100 text-sm font-medium mb-6">
            <Leaf className="w-4 h-4" /> من الزيتونة إلى المستهلك — شفافية تامة
          </span>
          <h2 className="text-4xl md:text-6xl font-bold font-display leading-tight mb-6">
            زيت الزيتون ديالك،<br />
            <span className="text-emerald-400">تتبعو من الزيتونة للزجاجة</span>
          </h2>
          <p className="text-lg md:text-xl text-stone-200 mb-9 max-w-2xl mx-auto leading-relaxed">TrackOil منصة ذكية متخصصة فزيت الزيتون، كتربط المنتجين، وحدات الطحن، والناقلين فمنصة وحدة — بمحرك ذكاء اصطناعي كيقيّم الجودة، كيكشف الاحتيال، وكيولّد تقارير رسمية مطابقة لمعايير COI و ONSSA.


          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register" className="inline-flex items-center gap-2 px-8 py-4 bg-emerald-600 hover:bg-emerald-500 text-white text-base font-semibold rounded-xl shadow-xl transition">
              بدا مجاناً <ArrowLeft className="w-5 h-5" />
            </Link>
            <Link to="/login" className="inline-flex items-center gap-2 px-8 py-4 bg-white/10 backdrop-blur border border-white/30 text-white text-base font-semibold rounded-xl hover:bg-white/20 transition">
              عندي حساب
            </Link>
          </div>
          <div className="mt-10 flex items-center justify-center gap-6 text-sm text-stone-300">
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> مطابق COI</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> ONSSA / DRA</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> 5 لغات</span>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-emerald-700 text-white">
        <div className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
          { n: "100%", l: "تتبع وشفافية" },
          { n: "COI", l: "معايير دولية" },
          { n: "5", l: "لغات مدعومة" },
          { n: "AI", l: "محرك جودة ذكي" }].
          map((s) =>
          <div key={s.l}>
              <p className="text-3xl md:text-4xl font-bold font-display">{s.n}</p>
              <p className="text-sm text-emerald-100 mt-1">{s.l}</p>
            </div>
          )}
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-stone-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-stone-800 font-display mb-3">منصة أولييكول متكاملة، ماشي غير تطبيق</h2>
            <p className="text-stone-500 max-w-2xl mx-auto">كل ما تحتاجه لإدارة جودة وتتبع زيت الزيتون من الزيتونة حتى المستهلك.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="bg-white rounded-2xl p-7 border border-stone-200 hover:shadow-lg hover:-translate-y-1 transition-all">
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center mb-5">
                    <Icon className="w-6 h-6 text-emerald-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-stone-800 mb-2">{f.title}</h3>
                  <p className="text-sm text-stone-500 leading-relaxed">{f.desc}</p>
                </div>);

            })}
          </div>
        </div>
      </section>

      {/* Traceability flow with images */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-stone-800 font-display mb-3">رحلة كل قطرة زيت</h2>
            <p className="text-stone-500">من الزيتونة إلى الزجاجة، كل مرحلة موثقة وقابلة للتتبع.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {steps.map((s, i) =>
            <div key={s.title} className="relative">
                <div className="aspect-[4/3] rounded-2xl overflow-hidden shadow-md mb-5">
                  <Image src={s.img} alt={s.title} fittingType="fill" className="w-full h-full" />
                </div>
                <div className="flex items-center gap-3 mb-2">
                  <span className="w-8 h-8 rounded-full bg-emerald-600 text-white text-sm font-bold flex items-center justify-center">{i + 1}</span>
                  <h3 className="text-lg font-semibold text-stone-800">{s.title}</h3>
                </div>
                <p className="text-sm text-stone-500 leading-relaxed pr-11">{s.desc}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Compliance */}
      <section className="py-16 bg-stone-900 text-white">
        <div className="max-w-5xl mx-auto px-6 text-center">
          <ShieldCheck className="w-12 h-12 text-emerald-400 mx-auto mb-4" />
          <h2 className="text-2xl md:text-3xl font-bold font-display mb-4">مطابقة للمعايير الدولية والوطنية</h2>
          <p className="text-stone-300 max-w-2xl mx-auto mb-8">
            تقارير جاهزة للتصدير، مطابقة لمعايير مجلس الزيتون الدولي (COI)، مكتب السلامة الصحية (ONSSA)،
            المديرية الجهوية للفلاحة (DRA)، و Morocco Foodex.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {["COI/T.15/NC n°3", "Règlement CE 178/2002", "ONSSA Maroc", "DRA", "Morocco Foodex"].map((b) =>
            <span key={b} className="px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-sm">{b}</span>
            )}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-emerald-700">
        <div className="max-w-4xl mx-auto px-6 text-center text-white">
          <h2 className="text-3xl md:text-4xl font-bold font-display mb-4">بدا تتبع زيت الزيتون ديالك اليوم</h2>
          <p className="text-emerald-100 mb-8 text-lg">سجّل دابا وكتفتح ليك المنصة كاملة — بلا بطاقة بنكية.</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register" className="px-8 py-4 bg-white text-emerald-700 text-base font-bold rounded-xl hover:bg-emerald-50 transition shadow-xl">
              إنشاء حساب مجاني
            </Link>
            <Link to="/login" className="px-8 py-4 bg-emerald-600 border border-emerald-400 text-white text-base font-bold rounded-xl hover:bg-emerald-500 transition">
              تسجيل الدخول
            </Link>
          </div>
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
            <span className="flex items-center gap-1.5"><Globe className="w-4 h-4" /> AR · FR · EN · ES · ZH</span>
          </div>
        </div>
        <p className="text-center text-xs text-stone-600 mt-6">© {new Date().getFullYear()} TrackOil — جميع الحقوق محفوظة</p>
      </footer>
    </div>);

}