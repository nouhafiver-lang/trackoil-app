import { Link } from 'react-router-dom';
import { LockKeyhole } from 'lucide-react';
import AuthLayout from '@/components/AuthLayout';

export default function SuspendedPage({ trial_end_at }) {
  const endDate = trial_end_at ? new Date(trial_end_at).toLocaleDateString() : '';
  return (
    <AuthLayout icon={LockKeyhole} title="الحساب موقوف" subtitle="Account suspended">
      <p className="text-sm text-stone-600 leading-relaxed">
        تم إيقاف الوصول إلى هذا الحساب. يرجى تجديد الاشتراك أو التواصل مع المسؤول.
      </p>
      {endDate && <p className="text-xs text-stone-400 mt-3">تاريخ الانتهاء: {endDate}</p>}
      <Link to="/pricing" className="mt-6 block w-full text-center px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700">
        الاشتراكات والأسعار
      </Link>
    </AuthLayout>
  );
}
