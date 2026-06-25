'use client';

import Link from 'next/link';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  Home, Bell, Settings, User, LogOut,
  MessageCircle, Compass, Bookmark, BarChart2, MessageSquare
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useQuery } from '@tanstack/react-query';
import { notificationsApi, usersApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { useState } from 'react';

interface ContactUser {
  _id: string;
  name: string;
  username: string;
  avatar?: string;
  isVerified?: boolean;
}

export function LeftSidebar() {
  const t = useTranslations('nav');
  const params = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const locale = params.locale as string;
  const isBn = locale === 'bn';
  const { user, logout } = useAuthStore();
  const [showAllContacts, setShowAllContacts] = useState(false);

  const { data: notifData } = useQuery({
    queryKey: ['notifications-count'],
    queryFn: async () => {
      const res = await notificationsApi.getAll();
      return res.data.data;
    },
    refetchInterval: 30000,
  });

  const { data: contactsData } = useQuery({
    queryKey: ['contacts-sidebar'],
    queryFn: async () => {
      const res = await usersApi.getSuggestions();
      return res.data.data.suggestions as ContactUser[];
    },
  });

  const { data: myProfileRes } = useQuery({
    queryKey: ['my-profile-sidebar', user?.username],
    queryFn: async () => {
      if (!user?.username) return null;
      const res = await usersApi.getProfile(user.username);
      return res.data.data.user;
    },
    enabled: !!user?.username,
  });

  const unreadCount = notifData?.unreadCount || 0;
  const contacts = contactsData || [];
  const visibleContacts = showAllContacts ? contacts : contacts.slice(0, 4);

  const handleLogout = () => {
    logout();
    toast.success(isBn ? 'লগআউট সফল হয়েছে।' : 'Logout successful.');
    router.push(`/${locale}/login`);
  };

  const menuItems = [
    { href: `/${locale}/feed`, icon: Home, label: isBn ? 'ফিড' : 'Feed' },
    { href: `/${locale}/explore`, icon: Compass, label: isBn ? 'এক্সপ্লোর' : 'Explore' },
    { href: `/${locale}/bookmarks`, icon: Bookmark, label: isBn ? 'সংরক্ষিত' : 'My favorites' },
    { href: `/${locale}/messages`, icon: MessageSquare, label: isBn ? 'বার্তা' : 'Direct' },
    { href: `/${locale}/notifications`, icon: Bell, label: isBn ? 'নোটিফিকেশন' : 'Notifications', badge: unreadCount },
    { href: `/${locale}/settings`, icon: Settings, label: isBn ? 'সেটিংস' : 'Settings' },
  ];

  const stats = [
    { value: myProfileRes?.postCount?.toString() || '0', label: isBn ? 'পোস্ট' : 'Posts' },
    { value: myProfileRes?.followerCount?.toString() || '0', label: isBn ? 'ফলোয়ার' : 'Followers' },
    { value: myProfileRes?.followingCount?.toString() || '0', label: isBn ? 'ফলোয়িং' : 'Following' },
  ];

  return (
    <div className="flex flex-col gap-3">
      {/* ── Profile Card ── */}
      <div className="card overflow-hidden">
        {/* Cover strip */}
        <div className="h-20 bg-gradient-to-r from-bd-green-500 via-bd-green-600 to-emerald-700 relative overflow-hidden">
          {myProfileRes?.coverPhoto ? (
            <img src={myProfileRes.coverPhoto} alt="Cover" className="w-full h-full object-cover" />
          ) : (
            <div className="absolute inset-0 opacity-30" style={{backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.15\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")'}} />
          )}
        </div>

        <div className="px-4 pb-4 -mt-8 relative z-10">
          {/* Avatar */}
          <Link href={`/${locale}/profile/${user?.username}`} className="block mb-3">
            <div className="w-16 h-16 rounded-full border-4 border-white dark:border-surface-800 overflow-hidden bg-gradient-to-br from-bd-green-500 to-bd-green-700 shadow-md hover:scale-105 transition-transform duration-200">
              {(myProfileRes?.avatar || user?.avatar) ? (
                <img src={myProfileRes?.avatar || user?.avatar} alt={myProfileRes?.name || user?.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-white text-xl font-bold">
                  {(myProfileRes?.name || user?.name)?.charAt(0) || '?'}
                </div>
              )}
            </div>
          </Link>

          {/* Name & username */}
          <Link href={`/${locale}/profile/${user?.username}`} className="block mb-0.5">
            <h3 className="font-bold text-slate-900 dark:text-white text-sm hover:text-bd-green-600 dark:hover:text-bd-green-400 transition-colors font-bangla truncate">
              {myProfileRes?.name || user?.name || 'ব্যবহারকারী'}
            </h3>
          </Link>
          <p className="text-slate-500 dark:text-white/40 text-xs truncate mb-3">
            @{user?.username || 'user'}
          </p>

          {/* Stats Row */}
          <div className="grid grid-cols-3 gap-1 pt-3 border-t border-slate-100 dark:border-white/5">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center py-1 rounded-lg hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer">
                <div className="font-bold text-slate-900 dark:text-white text-sm">{stat.value}</div>
                <div className="text-slate-500 dark:text-white/40 text-[10px] uppercase tracking-wide">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Navigation Menu ── */}
      <div className="card p-2">
        {menuItems.map(({ href, icon: Icon, label, badge }) => {
          const isActive = pathname === href || pathname.startsWith(href + '/');
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group mb-0.5 last:mb-0 ${
                isActive
                  ? 'bg-bd-green-50 dark:bg-bd-green-500/15 text-bd-green-600 dark:text-bd-green-400 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50 dark:text-white/70 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  size={17}
                  className={`transition-transform group-hover:scale-110 duration-200 ${
                    isActive ? 'text-bd-green-500' : 'text-slate-400 dark:text-white/40'
                  }`}
                />
                <span className={isBn ? 'font-bangla' : ''}>{label}</span>
              </div>
              {badge != null && badge > 0 && (
                <span className="min-w-[18px] h-[18px] px-1.5 rounded-full bg-bd-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {badge}
                </span>
              )}
            </Link>
          );
        })}

        {/* Logout */}
        <div className="border-t border-slate-100 dark:border-white/5 mt-1 pt-1">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-bd-red-500 hover:bg-bd-red-500/8 transition-all duration-200 group"
          >
            <LogOut size={17} className="group-hover:-translate-x-0.5 transition-transform" />
            <span className={isBn ? 'font-bangla' : ''}>{t('logout')}</span>
          </button>
        </div>
      </div>

      {/* ── Contacts ── */}
      {contacts.length > 0 && (
        <div className="card p-4">
          <h4 className="font-bold text-slate-800 dark:text-white text-sm mb-3 font-bangla">
            {isBn ? 'পরিচিত মানুষ' : 'Contacts'}
          </h4>
          <div className="flex flex-col gap-2">
            {visibleContacts.map((contact) => (
              <Link
                key={contact._id}
                href={`/${locale}/profile/${contact.username}`}
                className="flex items-center gap-3 group rounded-xl hover:bg-slate-50 dark:hover:bg-white/5 px-1.5 py-1.5 -mx-1.5 transition-colors"
              >
                <div className="relative shrink-0">
                  {contact.avatar ? (
                    <img
                      src={contact.avatar}
                      alt={contact.name}
                      className="w-9 h-9 rounded-full object-cover ring-1 ring-slate-200 dark:ring-white/10"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-bd-green-400 to-bd-green-600 flex items-center justify-center text-white text-xs font-bold">
                      {contact.name.charAt(0)}
                    </div>
                  )}
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-white dark:border-surface-800 rounded-full" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-800 dark:text-white text-xs truncate font-bangla group-hover:text-bd-green-600 dark:group-hover:text-bd-green-400 transition-colors">
                    {contact.name}
                  </p>
                  <p className="text-slate-400 dark:text-white/40 text-[10px] truncate">
                    @{contact.username}
                  </p>
                </div>
                <MessageCircle
                  size={14}
                  className="text-slate-300 dark:text-white/20 group-hover:text-bd-green-500 transition-colors shrink-0"
                />
              </Link>
            ))}
          </div>

          {contacts.length > 4 && (
            <button
              onClick={() => setShowAllContacts(!showAllContacts)}
              className="mt-3 w-full text-center text-xs text-bd-green-600 dark:text-bd-green-400 hover:text-bd-green-700 font-semibold transition-colors"
            >
              {showAllContacts
                ? (isBn ? 'কম দেখুন' : 'Show less')
                : (isBn ? 'সব দেখুন' : 'View All')}
            </button>
          )}
        </div>
      )}

      {/* ── Footer ── */}
      <div className="px-1 text-[10px] text-slate-400 dark:text-white/25 leading-relaxed">
        <p>{isBn ? 'একাত্তর © ২০২৪ · মুক্তিযুদ্ধের চেতনায় গড়া' : 'Ekattore © 2024 · Built in the spirit of 1971'}</p>
      </div>
    </div>
  );
}
