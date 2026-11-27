import { Link } from 'react-router-dom';
import { UserX } from 'lucide-react';
import AuthLayout from '@/components/AuthLayout';

export default function UserNotRegisteredError() {
  return (
    <AuthLayout icon={UserX} title="حساب غير مسجل" subtitle="This account is not registered for this app">
      <p className="text-sm text-stone-600 leading-relaxed">
        هذا الحساب غير مخول بالوصول إلى المنصة. سجّل حساباً جديداً أو تواصل مع المسؤول.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/register" className="flex-1 text-center px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700">
          إنشاء حساب
        </Link>
        <Link to="/login" className="flex-1 text-center px-4 py-2.5 rounded-lg border border-stone-200 text-sm font-medium hover:bg-stone-50">
          تسجيل الدخول
        </Link>
      </div>
    </AuthLayout>
  );
}
