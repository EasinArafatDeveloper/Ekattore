'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  Home, Bell, Search, LogOut, Settings, User,
  ChevronDown, Menu, X, MessageCircle
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useQuery } from '@tanstack/react-query';
import { notificationsApi, authApi, usersApi } from '@/lib/api';
import toast from 'react-hot-toast';

export function Navbar() {
  const t = useTranslations('nav');
  const params = useParams();
  const router = useRouter();
  const locale = params.locale as string;
  const isBn = locale === 'bn';
  const { user, logout, updateUser } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Fetch notification count
  const { data: notifData } = useQuery({
    queryKey: ['notifications-count'],
    queryFn: async () => {
      const res = await notificationsApi.getAll();
      return res.data.data;
    },
    refetchInterval: 30000, // poll every 30s
  });

  const unreadCount = notifData?.unreadCount || 0;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {}
    logout();
    toast.success(isBn ? 'লগআউট হয়েছে।' : 'Logged out.');
    router.push(`/${locale}/login`);
  };

  const handleLanguageToggle = () => {
    const newLocale = locale === 'bn' ? 'en' : 'bn';
    // Set NEXT_LOCALE cookie explicitly to persist language selection across refreshes/reloads
    document.cookie = `NEXT_LOCALE=${newLocale}; path=/; max-age=${365 * 24 * 60 * 60}; SameSite=Lax`;
    
    // Also save preference to backend if logged in
    if (user) {
      usersApi.updateProfile(user.id, { preferredLanguage: newLocale }).then(() => {
        updateUser({ preferredLanguage: newLocale as 'bn' | 'en' });
      });
    }
    setShowUserMenu(false);
  };

  const navItems = [
    { href: `/${locale}/feed`, icon: Home, label: t('home') },
    { href: `/${locale}/notifications`, icon: Bell, label: t('notifications'), badge: unreadCount },
    { href: `/${locale}/messages`, icon: MessageCircle, label: isBn ? 'বার্তা' : 'Messages' },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-14 bg-white dark:bg-surface-800 border-b border-slate-200 dark:border-white/5 shadow-sm">
      <div className="max-w-[1280px] mx-auto px-4 h-full flex items-center gap-3">
        {/* Logo */}
        <Link href={`/${locale}/feed`} className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-bd-green-500 to-bd-green-700 flex items-center justify-center shadow-glow-green">
            <span className="text-white font-bold text-xs">৭১</span>
          </div>
          <span className="font-bold font-bangla text-slate-800 dark:text-white hidden sm:block text-lg">একাত্তর</span>
        </Link>

        {/* Search */}
        <div className="flex-1 max-w-xs hidden md:block">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-white/30" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('search')}
              className={`w-full pl-9 pr-4 py-2 text-sm rounded-xl bg-slate-100 dark:bg-surface-700 border border-slate-200 dark:border-white/8 text-slate-800 dark:text-white placeholder:text-slate-400 dark:placeholder:text-white/30 focus:outline-none focus:border-bd-green-500/40 transition-all ${isBn ? 'font-bangla' : ''}`}
            />
          </div>
        </div>

        {/* Nav Items */}
        <nav className="flex items-center gap-1 mx-auto">
          {navItems.map(({ href, icon: Icon, label, badge }) => (
            <Link
              key={href}
              href={href}
              className="relative flex flex-col items-center gap-0.5 px-5 py-2 rounded-xl text-slate-500 hover:text-bd-green-600 hover:bg-slate-100 dark:text-white/50 dark:hover:text-bd-green-400 dark:hover:bg-white/5 transition-all duration-200 group"
            >
              <div className="relative">
                <Icon size={22} strokeWidth={1.8} />
                {badge != null && badge > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-bd-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {badge > 9 ? '9+' : badge}
                  </span>
                )}
              </div>
              <span className={`text-[10px] hidden sm:block ${isBn ? 'font-bangla' : ''}`}>{label}</span>
            </Link>
          ))}
        </nav>

        {/* User Menu */}
        <div className="relative shrink-0" ref={userMenuRef}>
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/8 transition-all duration-200"
          >
            {user?.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full object-cover ring-2 ring-bd-green-500/30" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-bd-green-500 to-bd-green-700 flex items-center justify-center text-white text-sm font-bold">
                {user?.name?.charAt(0) || '?'}
              </div>
            )}
            <ChevronDown size={14} className="text-slate-450 dark:text-white/40 hidden sm:block" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 top-full mt-2 w-52 card border-slate-150 dark:border-white/10 shadow-card-lg py-1 animate-slide-down">
              {/* User info */}
              <div className="px-4 py-3 border-b border-slate-100 dark:border-white/8">
                <p className={`font-semibold text-slate-800 dark:text-white text-sm ${isBn ? 'font-bangla' : ''}`}>{user?.name}</p>
                <p className="text-slate-450 dark:text-white/40 text-xs">@{user?.username}</p>
              </div>

              <Link
                href={`/${locale}/profile/${user?.username}`}
                onClick={() => setShowUserMenu(false)}
                className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-650 hover:bg-slate-50 hover:text-slate-900 dark:text-white/70 dark:hover:bg-white/5 dark:hover:text-white transition-colors"
              >
                <User size={15} />
                <span className={isBn ? 'font-bangla' : ''}>{t('profile')}</span>
              </Link>

              <Link
                href={`/${locale}/settings`}
                onClick={() => setShowUserMenu(false)}
                className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-650 hover:bg-slate-50 hover:text-slate-900 dark:text-white/70 dark:hover:bg-white/5 dark:hover:text-white transition-colors"
              >
                <Settings size={15} />
                <span className={isBn ? 'font-bangla' : ''}>{t('settings')}</span>
              </Link>

              {/* Language toggle */}
              <Link
                href={`/${locale === 'bn' ? 'en' : 'bn'}/feed`}
                onClick={handleLanguageToggle}
                className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-650 hover:bg-slate-50 hover:text-slate-900 dark:text-white/70 dark:hover:bg-white/5 dark:hover:text-white transition-colors"
              >
                <span className="text-base">🌐</span>
                <span>{locale === 'bn' ? 'English' : 'বাংলা'}</span>
              </Link>

              <div className="border-t border-slate-100 dark:border-white/8 mt-1" />

              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-bd-red-500 hover:bg-bd-red-500/10 transition-colors"
              >
                <LogOut size={15} />
                <span className={isBn ? 'font-bangla' : ''}>{t('logout')}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
