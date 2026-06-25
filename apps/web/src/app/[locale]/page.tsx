'use client';

import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Users, Zap, Globe, Shield, Smartphone, Heart } from 'lucide-react';
import Link from 'next/link';

const features = [
  {
    icon: Globe,
    key: 'bilingual',
    titleBn: 'বাংলা ও English',
    titleEn: 'Bilingual Platform',
    descBn: 'আপনার ভাষায় কথা বলুন — বাংলা বা English, যেটি ভালো লাগে',
    descEn: 'Express yourself in Bengali or English — your choice',
  },
  {
    icon: Zap,
    key: 'fast',
    titleBn: 'দ্রুত ও লো-ডেটা মোড',
    titleEn: 'Fast & Low Data Mode',
    descBn: 'গ্রামের ধীর ইন্টারনেটেও একাত্তর দিব্যি চলে',
    descEn: 'Works perfectly even on slow rural internet connections',
  },
  {
    icon: Users,
    key: 'community',
    titleBn: 'বাংলাদেশি কমিউনিটি',
    titleEn: 'Bangladesh Community',
    descBn: 'শুধু বাংলাদেশিদের জন্য — শুধু আমাদের নিজেদের মানুষের সাথে',
    descEn: 'Exclusively for Bangladeshis — connecting our own people',
  },
  {
    icon: Shield,
    key: 'safe',
    titleBn: 'নিরাপদ ও বিশ্বস্ত',
    titleEn: 'Safe & Trusted',
    descBn: 'আপনার তথ্য বাংলাদেশে থাকে — বিদেশি সার্ভারে নয়',
    descEn: 'Your data stays in Bangladesh — not on foreign servers',
  },
  {
    icon: Smartphone,
    key: 'pwa',
    titleBn: 'App-এর মতো অভিজ্ঞতা',
    titleEn: 'App-like Experience',
    descBn: 'PWA — install করুন, offline-এও কাজ করবে',
    descEn: 'Install as PWA — works offline too',
  },
  {
    icon: Heart,
    key: 'pride',
    titleBn: '১৯৭১ এর গর্বে গড়া',
    titleEn: 'Built with 1971\'s Pride',
    descBn: 'মুক্তিযুদ্ধের চেতনায় তৈরি বাংলাদেশের নিজের প্ল্যাটফর্ম',
    descEn: 'Built in the spirit of our liberation war — truly ours',
  },
];

export default function LandingPage() {
  const t = useTranslations();
  const params = useParams();
  const locale = params.locale as string;
  const isBn = locale === 'bn';

  return (
    <div className="min-h-screen bg-surface-950 overflow-hidden">
      {/* ── Navbar ── */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-slate-100 dark:border-white/10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Logo */}
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-bd-green-500 to-bd-green-700 flex items-center justify-center shadow-glow-green">
              <span className="text-white font-bold text-sm">৭১</span>
            </div>
            <span className="font-bold text-lg text-slate-900 dark:text-white font-bangla">একাত্তর</span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href={`/${locale}/login`}
              className="btn-ghost text-sm px-4 py-2"
            >
              {isBn ? 'লগইন' : 'Login'}
            </Link>
            <Link
              href={`/${locale}/register`}
              className="btn-primary text-sm"
            >
              {isBn ? 'যোগ দিন' : 'Join Now'}
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero Section ── */}
      <section className="pt-32 pb-24 px-4 relative">
        {/* Background glow */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-bd-green-500/10 rounded-full blur-3xl" />
          <div className="absolute top-1/3 right-1/4 w-72 h-72 bg-bd-red-500/8 rounded-full blur-3xl" />
          <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-full h-px bg-gradient-to-r from-transparent via-bd-green-500/30 to-transparent" />
        </div>

        <div className="max-w-4xl mx-auto text-center relative z-10">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold bg-bd-green-500/15 text-bd-green-400 border border-bd-green-500/20 mb-6">
              🇧🇩 {isBn ? 'বাংলাদেশের নিজের সামাজিক মাধ্যম' : 'Bangladesh\'s Own Social Network'}
            </span>
          </motion.div>

          {/* Main Heading */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-6xl md:text-7xl font-bold mb-6 leading-tight"
          >
            <span className="font-bangla text-gradient-bd">একাত্তর</span>
            <br />
            <span className="text-slate-800 dark:text-white text-4xl md:text-5xl font-semibold">
              {isBn ? 'আমাদের নিজের মাধ্যম' : 'Our Own Platform'}
            </span>
          </motion.h1>

          {/* Subheading */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className={`text-lg md:text-xl text-slate-650 dark:text-white/60 max-w-2xl mx-auto mb-10 leading-relaxed ${isBn ? 'font-bangla' : ''}`}
          >
            {isBn
              ? '১৯৭১ এর মুক্তিযুদ্ধের চেতনায় গড়া বাংলাদেশের নিজস্ব সামাজিক মাধ্যম। বন্ধু, পরিবার ও দেশের মানুষের সাথে যুক্ত থাকুন।'
              : 'Built in the spirit of Bangladesh\'s 1971 liberation war. Connect with friends, family, and fellow Bangladeshis.'}
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex items-center justify-center gap-4 flex-wrap"
          >
            <Link
              href={`/${locale}/register`}
              className="btn-primary text-base px-8 py-3.5 shadow-glow-green"
            >
              {isBn ? '🚀 এখনই যোগ দিন' : '🚀 Join Now — Free'}
            </Link>
            <Link
              href={`/${locale}/login`}
              className="btn-outline text-base px-8 py-3.5"
            >
              {isBn ? 'লগইন করুন' : 'Sign In'}
            </Link>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="mt-16 grid grid-cols-3 gap-6 max-w-lg mx-auto"
          >
            {[
              { value: '১৬ কোটি+', label: isBn ? 'বাংলাদেশির জন্য' : 'For 160M+ Bangladeshis' },
              { value: '১০০%', label: isBn ? 'বাংলাদেশি' : 'Bangladeshi Made' },
              { value: '১৯৭১', label: isBn ? 'এর অনুপ্রেরণায়' : 'In Spirit' },
            ].map((stat) => (
              <div key={stat.value} className="text-center">
                <div className={`text-2xl font-bold text-gradient-bd ${isBn ? 'font-bangla' : ''}`}>
                  {stat.value}
                </div>
                <div className="text-xs text-slate-500 dark:text-white/50 mt-1">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── Features Grid ── */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className={`text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-4 ${isBn ? 'font-bangla' : ''}`}>
              {isBn ? 'কেন একাত্তর?' : 'Why Ekattore?'}
            </h2>
            <p className={`text-slate-500 dark:text-white/50 text-lg ${isBn ? 'font-bangla' : ''}`}>
              {isBn ? 'বাংলাদেশিদের জন্য, বাংলাদেশিদের দ্বারা তৈরি' : 'Made by Bangladeshis, for Bangladeshis'}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={feature.key}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="card-hover p-6 group"
              >
                <div className="w-12 h-12 rounded-xl bg-bd-green-500/15 flex items-center justify-center mb-4 group-hover:bg-bd-green-500/25 transition-colors duration-200">
                  <feature.icon size={24} className="text-bd-green-500 dark:text-bd-green-400" />
                </div>
                <h3 className={`font-semibold text-slate-900 dark:text-white mb-2 text-lg ${isBn ? 'font-bangla' : ''}`}>
                  {isBn ? feature.titleBn : feature.titleEn}
                </h3>
                <p className={`text-slate-500 dark:text-white/50 text-sm leading-relaxed ${isBn ? 'font-bangla' : ''}`}>
                  {isBn ? feature.descBn : feature.descEn}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── BD Flag Stripe ── */}
      <div className="h-px bg-gradient-to-r from-transparent via-bd-green-500/40 to-transparent" />

      {/* ── CTA Section ── */}
      <section className="py-24 px-4 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-bd-green-500/5 to-transparent pointer-events-none" />
        <div className="max-w-2xl mx-auto text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="card p-10 border-bd-green-500/20"
          >
            <div className="text-5xl mb-4">🇧🇩</div>
            <h2 className={`text-3xl font-bold text-slate-900 dark:text-white mb-4 ${isBn ? 'font-bangla' : ''}`}>
              {isBn ? 'আজই একাত্তরে যোগ দিন' : 'Join Ekattore Today'}
            </h2>
            <p className={`text-slate-650 dark:text-white/60 mb-8 ${isBn ? 'font-bangla' : ''}`}>
              {isBn
                ? 'বাংলাদেশের নিজের সামাজিক মাধ্যমের অংশ হন। সম্পূর্ণ বিনামূল্যে।'
                : 'Be part of Bangladesh\'s own social network. Completely free.'}
            </p>
            <Link
              href={`/${locale}/register`}
              className="btn-primary text-base px-10 py-4 shadow-glow-green inline-flex"
            >
              {isBn ? '✨ বিনামূল্যে অ্যাকাউন্ট খুলুন' : '✨ Create Free Account'}
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-slate-100 dark:border-white/10 py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-slate-400 dark:text-white/30">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-bd-green-500/10 dark:bg-bd-green-500/30 flex items-center justify-center">
              <span className="text-bd-green-600 dark:text-bd-green-400 text-xs font-bold">৭১</span>
            </div>
            <span className="font-bangla">একাত্তর — বাংলাদেশের নিজের সামাজিক মাধ্যম</span>
          </div>
          <div className="flex gap-1 text-slate-400 dark:text-white/30">
            <span>© ২০২৪</span>
            <span className="mx-1">·</span>
            <span className="font-bangla">সর্বস্বত্ব সংরক্ষিত</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
