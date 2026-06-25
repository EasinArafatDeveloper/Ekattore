'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Phone, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

const loginSchema = z.object({
  phone: z.string().regex(/^\+880[0-9]{10}$/, 'সঠিক বাংলাদেশি নম্বর দিন (+880XXXXXXXXXX)'),
  password: z.string().min(1, 'পাসওয়ার্ড দিন'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const t = useTranslations('auth');
  const tc = useTranslations('common');
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const locale = params.locale as string;
  const isBn = locale === 'bn';
  const { setAuth } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    try {
      const res = await authApi.login(data.phone, data.password);
      const { user, accessToken } = res.data.data;
      setAuth(user, accessToken);

      toast.success(isBn ? 'স্বাগতম! 🇧🇩' : 'Welcome back! 🇧🇩');

      const redirect = searchParams.get('redirect') || `/${locale}/feed`;
      router.push(redirect);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(
        error.response?.data?.message ||
          (isBn ? 'লগইন ব্যর্থ হয়েছে।' : 'Login failed.')
      );
    }
  };

  return (
    <div className="min-h-screen bg-surface-950 flex flex-col">
      {/* Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 -left-20 w-80 h-80 bg-bd-green-500/8 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-bd-red-500/6 rounded-full blur-3xl" />
      </div>

      {/* Logo bar */}
      <div className="flex justify-between items-center px-6 py-4 relative z-10">
        <Link href={`/${locale}`} className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-bd-green-500 to-bd-green-700 flex items-center justify-center">
            <span className="text-white font-bold text-xs">৭১</span>
          </div>
          <span className="font-bold font-bangla text-slate-900 dark:text-white">একাত্তর</span>
        </Link>
        <Link
          href={`/${locale === 'bn' ? 'en' : 'bn'}/login`}
          className="text-sm text-slate-500 dark:text-white/50 hover:text-slate-800 dark:hover:text-white transition-colors"
        >
          {tc('switchLang')}
        </Link>
      </div>

      {/* Form Card */}
      <div className="flex-1 flex items-center justify-center px-4 py-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <div className="card p-8 border-slate-100 dark:border-white/10">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="text-4xl mb-3">🇧🇩</div>
              <h1 className={`text-2xl font-bold text-slate-900 dark:text-white mb-2 ${isBn ? 'font-bangla' : ''}`}>
                {t('loginTitle')}
              </h1>
              <p className={`text-slate-500 dark:text-white/50 text-sm ${isBn ? 'font-bangla' : ''}`}>
                {t('loginSubtitle')}
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Phone */}
              <div>
                <label className={`block text-sm font-medium text-slate-700 dark:text-white/70 mb-1.5 ${isBn ? 'font-bangla' : ''}`}>
                  {t('phone')}
                </label>
                <div className="relative">
                  <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-white/30" />
                  <input
                    {...register('phone')}
                    type="tel"
                    placeholder={t('phonePlaceholder')}
                    className={`input pl-10 ${errors.phone ? 'input-error' : ''}`}
                    dir="ltr"
                  />
                </div>
                {errors.phone && (
                  <p className="text-bd-red-500 text-xs mt-1 font-bangla">
                    {errors.phone.message}
                  </p>
                )}
                <p className={`text-slate-400 dark:text-white/30 text-xs mt-1 ${isBn ? 'font-bangla' : ''}`}>
                  {t('phoneHint')}
                </p>
              </div>

              {/* Password */}
              <div>
                <label className={`block text-sm font-medium text-slate-700 dark:text-white/70 mb-1.5 ${isBn ? 'font-bangla' : ''}`}>
                  {t('password')}
                </label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-white/30" />
                  <input
                    {...register('password')}
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    className={`input pl-10 pr-12 ${errors.password ? 'input-error' : ''}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-white/30 hover:text-slate-600 dark:hover:text-white/60 transition-colors"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-bd-red-500 text-xs mt-1 font-bangla">
                    {errors.password.message}
                  </p>
                )}
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-primary w-full py-3.5 mt-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="spinner" />
                    <span className={isBn ? 'font-bangla' : ''}>{t('loggingIn')}</span>
                  </span>
                ) : (
                  <span className={isBn ? 'font-bangla' : ''}>{t('loginBtn')}</span>
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="relative my-6">
              <div className="divider" />
              <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-surface-800 px-3 text-xs text-slate-400 dark:text-white/30">
                {tc('or')}
              </span>
            </div>

            {/* Register link */}
            <p className={`text-center text-sm text-slate-500 dark:text-white/50 ${isBn ? 'font-bangla' : ''}`}>
              {t('noAccount')}{' '}
              <Link
                href={`/${locale}/register`}
                className="text-bd-green-600 dark:text-bd-green-400 hover:text-bd-green-500 font-semibold transition-colors"
              >
                {t('registerBtn')}
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
