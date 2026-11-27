import { Link, useLocation, Outlet } from "react-router-dom";
import { Users, TreePine, Sprout, FlaskConical, Truck, LayoutDashboard, QrCode, Bell, BarChart3, ChevronDown, Globe, Mic, DownloadCloud, UserCheck, Archive, Calculator, ArrowLeftRight, Package, RefreshCw, Plug, Navigation, Factory, Warehouse } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import { useTranslation } from "@/lib/i18n";
import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { canAccess, roleLabel } from "@/lib/roles";
import SuspendedPage from "@/pages/SuspendedPage";
import { LoadingState } from "@/components/ui/shared";
import OfflineIndicator from "@/components/OfflineIndicator";

export default function Layout() {
  const location = useLocation();
  const { lang, setLang, currentLang, languages } = useLanguage();
  const { t } = useTranslation(lang);
  const [langOpen, setLangOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [account, setAccount] = useState(null);
  const [checkingAccount, setCheckingAccount] = useState(true);
  const isRTL = currentLang.dir === 'rtl';

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => setUser(null));
    base44.functions.invoke("accountAccess", {})
      .then((res) => setAccount(res.data))
      .catch(() => setAccount(null))
      .finally(() => setCheckingAccount(false));
  }, []);

  if (checkingAccount) return <LoadingState />;
  if (account && account.account_status === "suspended") return <SuspendedPage trial_end_at={account.trial_end_at} />;

  const role = user?.sector_role || "admin";

  const navItems = [
    { to: "/dashboard", label: t('dashboard'), icon: LayoutDashboard },
    { to: "/producers", label: t('producers'), icon: Users },
    { to: "/parcels", label: t('parcels'), icon: TreePine },
    { to: "/harvests", label: 'جني الزيتون', icon: Sprout },
    { to: "/crates", label: 'الصناديق والتعبئة', icon: Package },
    { to: "/transports", label: 'النقل الوارد والصادر', icon: ArrowLeftRight },
    { to: "/harvest-calculator", label: 'أداة حساب الجني', icon: Calculator },
    { to: "/super-calculator", label: 'محرك الحسابات الذكي', icon: Calculator },
    { to: "/batches", label: 'دفعات الإنتاج', icon: Factory },
    { to: "/analysis", label: t('analysis'), icon: FlaskConical },
    { to: "/inventory-management", label: 'المخزون والتخزين', icon: Warehouse },
    { to: "/shipments", label: 'الشحن', icon: Truck },
    { to: "/logistics-map", label: 'تتبع GPS', icon: Navigation },
    { to: "/gps", label: 'ربط Shab GPS', icon: Navigation },
    { to: "/sync", label: 'مزامنة البيانات', icon: RefreshCw },
    { to: "/erp", label: 'ربط ERP', icon: Plug },
    { to: "/alerts", label: t('alerts'), icon: Bell },
    { to: "/reports", label: t('reports'), icon: BarChart3 },
    { to: "/assistant", label: t('aiAssistant'), icon: Mic },
    { to: "/io", label: t('ioNav'), icon: DownloadCloud },
    { to: "/staff-directory", label: t('staffNav'), icon: UserCheck },
    { to: "/archive-center", label: t('archiveNav'), icon: Archive },
    { to: "/scan", label: t('scanQr'), icon: QrCode },
  ].filter((item) => canAccess(role, item.to));

  return (
    <div dir={currentLang.dir} className="min-h-screen bg-stone-50 flex">
      {/* Sidebar */}
      <aside className={`w-64 bg-white border-stone-200 flex flex-col fixed h-screen z-30 shadow-sm ${isRTL ? 'border-l right-0' : 'border-r left-0'}`}>
        {/* Logo */}
        <div className="p-4 border-b border-stone-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl overflow-hidden shadow-md flex-shrink-0 bg-white ring-1 ring-stone-200">
              <img
                src="https://media.base44.com/images/public/6a5d50d0bd63bb033771753f/9932a4ed2_logo_white_.png"
                alt="TrackOil Logo"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h1 className="text-base font-bold text-stone-800 font-display leading-tight">TrackOil</h1>
              <p className="text-xs text-stone-400 leading-tight">{t('appSubtitle')}</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
          {navItems.map((item) => {
            const isActive = location.pathname === item.to;
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                    : "text-stone-600 hover:bg-stone-50 hover:text-stone-800"
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Language Selector + Role */}
        <div className="p-3 border-t border-stone-100">
          <div className="mb-2"><OfflineIndicator /></div>
          {account && account.subscription_status === "trial" && (
            <div className="mb-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-100">
              <p className="text-xs text-stone-500">فترة التجربة</p>
              <p className="text-sm font-semibold text-amber-700">{account.days_left} أيام متبقية</p>
            </div>
          )}
          {user && (
            <div className="mb-2 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-100">
              <p className="text-xs text-stone-500">الدور</p>
              <p className="text-sm font-semibold text-emerald-700">{roleLabel(role, lang)}</p>
            </div>
          )}
          <div className="relative">
            <button
              onClick={() => setLangOpen(!langOpen)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm text-stone-600 hover:bg-stone-50 transition-colors border border-stone-200"
            >
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-stone-400" />
                <span>{currentLang.flag} {currentLang.label}</span>
              </div>
              <ChevronDown className={`w-3 h-3 transition-transform ${langOpen ? 'rotate-180' : ''}`} />
            </button>
            {langOpen && (
              <div className={`absolute bottom-full mb-1 w-full bg-white border border-stone-200 rounded-lg shadow-lg overflow-hidden z-50 ${isRTL ? 'right-0' : 'left-0'}`}>
                {languages.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => { setLang(l.code); setLangOpen(false); }}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-emerald-50 transition-colors ${lang === l.code ? 'bg-emerald-50 text-emerald-700 font-medium' : 'text-stone-600'}`}
                  >
                    <span>{l.flag}</span>
                    <span>{l.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <p className="text-xs text-stone-400 mt-2 text-center">{t('mill')}</p>
        </div>
      </aside>

      {/* Main content */}
      <main className={`flex-1 min-h-screen ${isRTL ? 'mr-64' : 'ml-64'}`}>
        <Outlet />
      </main>
    </div>
  );
}