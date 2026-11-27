import { Link } from 'react-router-dom';
import { Leaf } from 'lucide-react';

export default function AuthLayout({ icon: Icon = Leaf, title, subtitle, footer, children }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 text-emerald-700 mb-6">
            <span className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <Leaf className="w-5 h-5" />
            </span>
            <span className="text-xl font-bold font-display">TrackOil</span>
          </Link>
          <div className="mx-auto w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center mb-3">
            <Icon className="w-6 h-6 text-emerald-600" />
          </div>
          <h1 className="text-2xl font-bold text-stone-800">{title}</h1>
          {subtitle && <p className="text-sm text-stone-500 mt-1">{subtitle}</p>}
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6 sm:p-8">
          {children}
        </div>
        {footer && <p className="text-center text-sm text-stone-500 mt-6">{footer}</p>}
      </div>
    </div>
  );
}
