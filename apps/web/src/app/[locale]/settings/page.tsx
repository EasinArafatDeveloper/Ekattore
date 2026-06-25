'use client';

import { useState } from 'react';
import { useParams, useRouter, usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useMutation } from '@tanstack/react-query';
import { usersApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { Navbar } from '@/components/layout/Navbar';
import { LeftSidebar } from '@/components/layout/LeftSidebar';
import { RightSidebar } from '@/components/layout/RightSidebar';
import {
  Settings as SettingsIcon, Globe, Shield, Bell, Eye, EyeOff, Check,
  Zap, Moon, Sun, Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const t = useTranslations('settings');
  const tCommon = useTranslations('common');
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const currentLocale = params.locale as string;
  const isBn = currentLocale === 'bn';
  const { user, updateUser } = useAuthStore();

  // Settings states initialized from auth store
  const [profileVisibility, setProfileVisibility] = useState<'public' | 'friends' | 'private'>(
    user?.settings?.profileVisibility || 'public'
  );
  const [lowDataMode, setLowDataMode] = useState<boolean>(
    user?.settings?.lowDataMode || false
  );
  const [notifications, setNotifications] = useState<boolean>(
    user?.settings?.notifications || true
  );
  const [darkMode, setDarkMode] = useState<boolean>(
    user?.settings?.darkMode || true
  );

  // Mutation to save settings
  const saveSettingsMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!user) return;
      const res = await usersApi.updateProfile(user.id, { settings: data });
      return res.data.data.user;
    },
    onSuccess: (updatedUser) => {
      updateUser(updatedUser);
      toast.success(t('saved'));
    },
    onError: () => {
      toast.error(isBn ? 'সেটিংস সংরক্ষণ ব্যর্থ হয়েছে।' : 'Failed to save settings.');
    },
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveSettingsMutation.mutate({
      profileVisibility,
      lowDataMode,
      notifications,
      darkMode,
    });
  };

  // Language switch helper
  const handleLanguageChange = (newLocale: string) => {
    if (newLocale === currentLocale) return;
    
    // Update locale prefix in path
    const pathWithoutLocale = pathname.replace(/^\/(?:bn|en)/, '');
    const newPath = `/${newLocale}${pathWithoutLocale}`;
    
    // Set NEXT_LOCALE cookie explicitly to persist language selection across refreshes/reloads
    document.cookie = `NEXT_LOCALE=${newLocale}; path=/; max-age=${365 * 24 * 60 * 60}; SameSite=Lax`;
    
    // Call API and update local store preference
    if (user) {
      usersApi.updateProfile(user.id, { preferredLanguage: newLocale }).then(() => {
        updateUser({ preferredLanguage: newLocale as 'bn' | 'en' });
      });
    }
    
    router.push(newPath);
    toast.success(newLocale === 'bn' ? 'ভাষা বাংলা করা হয়েছে।' : 'Language changed to English.');
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-surface-900 pb-10">
      <Navbar />

      <div className="max-w-[1280px] mx-auto px-4 pt-14">
        <div className="flex gap-5 py-5 items-start">
          {/* Left Sidebar */}
          <aside className="w-[260px] shrink-0 hidden lg:block">
            <div className="sticky top-[72px]">
              <LeftSidebar />
            </div>
          </aside>

          {/* Center settings panel */}
          <main className="flex-1 min-w-0 max-w-[620px] flex flex-col gap-4">
            <div className="card p-4 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-bd-green-50 dark:bg-bd-green-500/10 flex items-center justify-center">
                <SettingsIcon className="w-4 h-4 text-bd-green-600 dark:text-bd-green-400" />
              </div>
              <h1 className="text-base font-bold font-bangla text-slate-800 dark:text-white">{t('title')}</h1>
            </div>

            <form onSubmit={handleSave} className="flex flex-col gap-4">
              {/* i18n Language selector card */}
              <div className="card p-5 flex flex-col gap-3">
                <div className="flex items-center gap-2 border-b border-slate-100 dark:border-white/5 pb-3">
                  <Globe className="w-4 h-4 text-bd-green-600 dark:text-bd-green-400" />
                  <h3 className="font-bold text-slate-700 dark:text-white text-xs uppercase tracking-wide">{t('language')}</h3>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-1">
                  <button
                    type="button"
                    onClick={() => handleLanguageChange('bn')}
                    className={`p-3 rounded-xl border flex items-center justify-between transition-all duration-200 select-none ${
                      isBn
                        ? 'border-bd-green-500 bg-bd-green-50 dark:bg-bd-green-500/10 text-bd-green-700 dark:text-white'
                        : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-surface-800 text-slate-500 dark:text-white/60 hover:border-slate-300 dark:hover:border-white/20'
                    }`}
                  >
                    <span className="font-semibold text-xs">বাংলা (Bengali)</span>
                    {isBn && <Check size={14} className="text-bd-green-500" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLanguageChange('en')}
                    className={`p-3 rounded-xl border flex items-center justify-between transition-all duration-200 select-none ${
                      !isBn
                        ? 'border-bd-green-500 bg-bd-green-50 dark:bg-bd-green-500/10 text-bd-green-700 dark:text-white'
                        : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-surface-800 text-slate-500 dark:text-white/60 hover:border-slate-300 dark:hover:border-white/20'
                    }`}
                  >
                    <span className="font-semibold text-xs">English</span>
                    {!isBn && <Check size={14} className="text-bd-green-500" />}
                  </button>
                </div>
              </div>

              {/* Data & Performance Settings */}
              <div className="card p-5 flex flex-col gap-4">
                <div className="flex items-center gap-2 border-b border-slate-100 dark:border-white/5 pb-3">
                  <Zap className="w-4 h-4 text-bd-green-600 dark:text-bd-green-400" />
                  <h3 className="font-bold text-slate-700 dark:text-white text-xs uppercase tracking-wide">
                    {isBn ? 'পারফরম্যান্স' : 'Performance'}
                  </h3>
                </div>

                {/* Low data mode toggle */}
                <div className="flex items-start justify-between gap-4 mt-1">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-semibold text-slate-800 dark:text-white text-xs font-bangla">{t('lowData')}</span>
                    <span className="text-slate-400 dark:text-white/40 text-[10px] font-bangla">{t('lowDataDesc')}</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={lowDataMode}
                      onChange={(e) => setLowDataMode(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-200 dark:bg-white/10 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-bd-green-500" />
                  </label>
                </div>
              </div>

              {/* Notifications Settings */}
              <div className="card p-5 flex flex-col gap-4">
                <div className="flex items-center gap-2 border-b border-slate-100 dark:border-white/5 pb-3">
                  <Bell className="w-4 h-4 text-bd-green-600 dark:text-bd-green-400" />
                  <h3 className="font-bold text-slate-700 dark:text-white text-xs uppercase tracking-wide">{t('notifications')}</h3>
                </div>

                <div className="flex items-center justify-between gap-4 mt-1">
                  <span className="font-semibold text-slate-800 dark:text-white text-xs font-bangla">{t('notifications')}</span>
                  <label className="relative inline-flex items-center cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={notifications}
                      onChange={(e) => setNotifications(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-200 dark:bg-white/10 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-bd-green-500" />
                  </label>
                </div>
              </div>

              {/* Privacy settings */}
              <div className="card p-5 flex flex-col gap-3">
                <div className="flex items-center gap-2 border-b border-slate-100 dark:border-white/5 pb-3">
                  <Shield className="w-4 h-4 text-bd-green-600 dark:text-bd-green-400" />
                  <h3 className="font-bold text-slate-700 dark:text-white text-xs uppercase tracking-wide">{t('privacy')}</h3>
                </div>

                <div className="flex flex-col gap-1.5 mt-2">
                  <label className="text-slate-500 dark:text-white/50 text-[10px] uppercase font-bangla">{t('profileVisibility')}</label>
                  <div className="relative">
                    <select
                      value={profileVisibility}
                      onChange={(e: any) => setProfileVisibility(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-surface-800 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-white rounded-xl py-2.5 px-3 text-xs focus:outline-none focus:border-bd-green-500/40 font-bangla appearance-none pr-8 cursor-pointer"
                    >
                      <option value="public">🌍 {t('public')}</option>
                      <option value="friends">👥 {t('friendsOnly')}</option>
                      <option value="private">🔒 {t('private')}</option>
                    </select>
                    <Shield size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-white/40 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Submit CTA button */}
              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  disabled={saveSettingsMutation.isPending}
                  className="btn-primary text-xs px-8 py-3 flex items-center gap-1.5"
                >
                  {saveSettingsMutation.isPending ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <Check size={13} />
                  )}
                  <span className="font-bangla">{t('save')}</span>
                </button>
              </div>
            </form>
          </main>

          {/* Right Sidebar */}
          <aside className="w-[280px] shrink-0 hidden xl:block">
            <div className="sticky top-[72px]">
              <RightSidebar />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
