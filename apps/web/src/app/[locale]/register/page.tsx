'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Phone, Lock, User, AtSign } from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

const registerSchema = z.object({
  name: z.string().min(2, 'নাম কমপক্ষে ২ অক্ষরের হতে হবে').max(100),
  username: z
    .string()
    .min(3, 'Username কমপক্ষে ৩ অক্ষরের হতে হবে')
    .max(30)
    .regex(/^[a-z0-9._]+$/, 'শুধু ছোট হাতের ইংরেজি, সংখ্যা, . এবং _ ব্যবহার করুন'),
  phone: z.string().regex(/^\+880[0-9]{10}$/, 'সঠিক বাংলাদেশি নম্বর দিন (+880XXXXXXXXXX)'),
  password: z.string().min(8, 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে'),
  confirmPassword: z.string(),
  preferredLanguage: z.enum(['bn', 'en']).default('bn'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'পাসওয়ার্ড মিলছে না',
  path: ['confirmPassword'],
});

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const t = useTranslations('auth');
  const tc = useTranslations('common');
  const params = useParams();
  const router = useRouter();
  const locale = params.locale as string;
  const isBn = locale === 'bn';
  const { setAuth } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState(1);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
    trigger,
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { preferredLanguage: locale as 'bn' | 'en' },
  });

  const handleNextStep = async () => {
    const valid = await trigger(['name', 'username']);
    if (valid) setStep(2);
  };

  const onSubmit = async (data: RegisterForm) => {
    try {
      const res = await authApi.register({
        name: data.name,
        username: data.username,
        phone: data.phone,
        password: data.password,
        preferredLanguage: data.preferredLanguage,
      });
      const { user, accessToken } = res.data.data;
      setAuth(user, accessToken);

      toast.success(isBn ? 'স্বাগতম একাত্তরে! 🇧🇩🎉' : 'Welcome to Ekattore! 🇧🇩🎉');
      router.push(`/${locale}/feed`);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(
        error.response?.data?.message ||
          (isBn ? 'নিবন্ধন ব্যর্থ হয়েছে।' : 'Registration failed.')
      );
    }
  };

  return (
    <div className="min-h-screen bg-surface-950 flex flex-col">
      {/* Background glows */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-bd-green-500/8 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-bd-red-500/6 rounded-full blur-3xl" />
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
          href={`/${locale === 'bn' ? 'en' : 'bn'}/register`}
          className="text-sm text-slate-500 dark:text-white/50 hover:text-slate-800 dark:hover:text-white transition-colors"
        >
          {tc('switchLang')}
        </Link>
      </div>

      {/* Form */}
      <div className="flex-1 flex items-center justify-center px-4 py-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <div className="card p-8 border-slate-100 dark:border-white/10">
            {/* Header */}
            <div className="text-center mb-6">
              <div className="text-4xl mb-3">🇧🇩</div>
              <h1 className={`text-2xl font-bold text-slate-900 dark:text-white mb-2 ${isBn ? 'font-bangla' : ''}`}>
                {t('registerTitle')}
              </h1>
              <p className={`text-slate-500 dark:text-white/50 text-sm ${isBn ? 'font-bangla' : ''}`}>
                {t('registerSubtitle')}
              </p>
            </div>

            {/* Step indicator */}
            <div className="flex gap-2 mb-7">
              <div className={`h-1 flex-1 rounded-full transition-all duration-300 ${step >= 1 ? 'bg-bd-green-500' : 'bg-white/10'}`} />
              <div className={`h-1 flex-1 rounded-full transition-all duration-300 ${step >= 2 ? 'bg-bd-green-500' : 'bg-white/10'}`} />
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Step 1: Name & Username */}
              {step === 1 && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-4"
                >
                  {/* Name */}
                  <div>
                    <label className={`block text-sm font-medium text-slate-700 dark:text-white/70 mb-1.5 ${isBn ? 'font-bangla' : ''}`}>
                      {t('name')}
                    </label>
                    <div className="relative">
                      <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-white/30" />
                      <input
                        {...register('name')}
                        type="text"
                        placeholder={isBn ? 'আপনার পুরো নাম' : 'Your full name'}
                        className={`input pl-10 ${errors.name ? 'input-error' : ''}`}
                      />
                    </div>
                    {errors.name && (
                      <p className="text-bd-red-500 text-xs mt-1 font-bangla">{errors.name.message}</p>
                    )}
                  </div>

                  {/* Username */}
                  <div>
                    <label className={`block text-sm font-medium text-slate-700 dark:text-white/70 mb-1.5 ${isBn ? 'font-bangla' : ''}`}>
                      {t('username')}
                    </label>
                    <div className="relative">
                      <AtSign size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-white/30" />
                      <input
                        {...register('username')}
                        type="text"
                        placeholder="john.doe"
                        className={`input pl-10 ${errors.username ? 'input-error' : ''}`}
                        dir="ltr"
                      />
                    </div>
                    {errors.username && (
                      <p className="text-bd-red-500 text-xs mt-1 font-bangla">{errors.username.message}</p>
                    )}
                  </div>

                  {/* Language preference */}
                  <div>
                    <label className={`block text-sm font-medium text-slate-700 dark:text-white/70 mb-2 ${isBn ? 'font-bangla' : ''}`}>
                      {isBn ? 'পছন্দের ভাষা' : 'Preferred Language'}
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className={`relative flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all duration-200 ${watch('preferredLanguage') === 'bn' ? 'border-bd-green-500 bg-bd-green-500/10' : 'border-slate-200 dark:border-white/10 bg-surface-700 hover:border-slate-300 dark:hover:border-white/20'}`}>
                        <input {...register('preferredLanguage')} type="radio" value="bn" className="sr-only" />
                        <span className="text-xl">🇧🇩</span>
                        <span className="text-sm font-medium text-slate-800 dark:text-white font-bangla">বাংলা</span>
                      </label>
                      <label className={`relative flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all duration-200 ${watch('preferredLanguage') === 'en' ? 'border-bd-green-500 bg-bd-green-500/10' : 'border-slate-200 dark:border-white/10 bg-surface-700 hover:border-slate-300 dark:hover:border-white/20'}`}>
                        <input {...register('preferredLanguage')} type="radio" value="en" className="sr-only" />
                        <span className="text-xl">🌐</span>
                        <span className="text-sm font-medium text-slate-800 dark:text-white">English</span>
                      </label>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="btn-primary w-full py-3.5 mt-2"
                  >
                    <span className={isBn ? 'font-bangla' : ''}>
                      {isBn ? 'পরবর্তী →' : 'Next →'}
                    </span>
                  </button>
                </motion.div>
              )}

              {/* Step 2: Phone & Password */}
              {step === 2 && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-4"
                >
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
                        placeholder="+880XXXXXXXXXX"
                        className={`input pl-10 ${errors.phone ? 'input-error' : ''}`}
                        dir="ltr"
                      />
                    </div>
                    {errors.phone && (
                      <p className="text-bd-red-500 text-xs mt-1 font-bangla">{errors.phone.message}</p>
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
                        placeholder="কমপক্ষে ৮ অক্ষর"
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
                      <p className="text-bd-red-500 text-xs mt-1 font-bangla">{errors.password.message}</p>
                    )}
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label className={`block text-sm font-medium text-slate-700 dark:text-white/70 mb-1.5 ${isBn ? 'font-bangla' : ''}`}>
                      {t('confirmPassword')}
                    </label>
                    <div className="relative">
                      <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-white/30" />
                      <input
                        {...register('confirmPassword')}
                        type={showPassword ? 'text' : 'password'}
                        placeholder="পাসওয়ার্ড আবার লিখুন"
                        className={`input pl-10 ${errors.confirmPassword ? 'input-error' : ''}`}
                      />
                    </div>
                    {errors.confirmPassword && (
                      <p className="text-bd-red-500 text-xs mt-1 font-bangla">{errors.confirmPassword.message}</p>
                    )}
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="btn-outline flex-1 py-3"
                    >
                      <span className={isBn ? 'font-bangla' : ''}>{isBn ? '← পেছনে' : '← Back'}</span>
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="btn-primary flex-[2] py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSubmitting ? (
                        <span className="flex items-center justify-center gap-2">
                          <span className="spinner" />
                          <span className={isBn ? 'font-bangla' : ''}>{t('registering')}</span>
                        </span>
                      ) : (
                        <span className={isBn ? 'font-bangla' : ''}>{t('registerBtn')}</span>
                      )}
                    </button>
                  </div>
                </motion.div>
              )}
            </form>

            {/* Divider */}
            <div className="relative my-5">
              <div className="divider" />
              <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-surface-800 px-3 text-xs text-slate-400 dark:text-white/30">
                {tc('or')}
              </span>
            </div>

            <p className={`text-center text-sm text-slate-500 dark:text-white/50 ${isBn ? 'font-bangla' : ''}`}>
              {t('hasAccount')}{' '}
              <Link
                href={`/${locale}/login`}
                className="text-bd-green-600 dark:text-bd-green-400 hover:text-bd-green-500 font-semibold transition-colors"
              >
                {t('loginBtn')}
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
