'use client';

import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usersApi, notificationsApi } from '@/lib/api';
import { UserPlus, Check, X, Users, Sparkles, BarChart3 } from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/store/authStore';

interface SuggestedUser {
  _id: string;
  name: string;
  username: string;
  avatar?: string;
  isVerified?: boolean;
  bio?: string;
}

interface NotificationData {
  notifications: Array<{
    _id: string;
    type: string;
    sender: { _id: string; name: string; username: string; avatar?: string };
    isRead: boolean;
    createdAt: string;
  }>;
  unreadCount: number;
}

export function RightSidebar() {
  const params = useParams();
  const locale = params.locale as string;
  const isBn = locale === 'bn';
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  // Fetch suggestions
  const { data: suggestions, isLoading: suggestionsLoading } = useQuery({
    queryKey: ['user-suggestions'],
    queryFn: async () => {
      const res = await usersApi.getSuggestions();
      return res.data.data.suggestions as SuggestedUser[];
    },
  });

  // Fetch notifications (for friend requests)
  const { data: notifData } = useQuery({
    queryKey: ['notifications-count'],
    queryFn: async () => {
      const res = await notificationsApi.getAll();
      return res.data.data as NotificationData;
    },
    refetchInterval: 30000,
  });

  // Friend requests from notifications
  const friendRequests = (notifData?.notifications || []).filter(
    (n) => n.type === 'friend_request' && !n.isRead
  ).slice(0, 3);

  // Follow mutation
  const followMutation = useMutation({
    mutationFn: async (userId: string) => {
      const res = await usersApi.follow(userId);
      return { userId, following: res.data.data.following };
    },
    onSuccess: (result) => {
      toast.success(
        result.following
          ? isBn ? 'ফলো করা হয়েছে!' : 'Started following!'
          : isBn ? 'আনফলো করা হয়েছে।' : 'Unfollowed.'
      );
      queryClient.invalidateQueries({ queryKey: ['user-suggestions'] });
    },
    onError: () => {
      toast.error(isBn ? 'কিছু ভুল হয়েছে।' : 'Something went wrong.');
    },
  });

  // Dismiss notification mutation
  const dismissMutation = useMutation({
    mutationFn: async (id: string) => {
      await notificationsApi.markRead(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications-count'] });
    },
  });

  return (
    <div className="flex flex-col gap-3">

      {/* ── Friend Requests ── */}
      {friendRequests.length > 0 && (
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-slate-800 dark:text-white text-sm font-bangla">
                {isBn ? 'ফ্রেন্ড রিকোয়েস্ট' : 'Requests'}
              </h3>
              <span className="min-w-[18px] h-[18px] px-1.5 rounded-full bg-bd-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                {friendRequests.length}
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            {friendRequests.map((req) => (
              <div key={req._id} className="flex items-center gap-3">
                <Link href={`/${locale}/profile/${req.sender.username}`} className="shrink-0">
                  {req.sender.avatar ? (
                    <img
                      src={req.sender.avatar}
                      alt={req.sender.name}
                      className="w-10 h-10 rounded-full object-cover ring-1 ring-slate-200 dark:ring-white/10"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-bd-green-500 to-bd-green-700 flex items-center justify-center text-white text-sm font-bold">
                      {req.sender.name.charAt(0)}
                    </div>
                  )}
                </Link>
                <div className="flex-1 min-w-0">
                  <Link href={`/${locale}/profile/${req.sender.username}`}>
                    <p className="font-semibold text-slate-800 dark:text-white text-xs truncate font-bangla hover:text-bd-green-600 dark:hover:text-bd-green-400 transition-colors">
                      {req.sender.name}
                    </p>
                  </Link>
                  <p className="text-slate-400 dark:text-white/40 text-[10px]">
                    {isBn ? 'ফ্রেন্ড রিকোয়েস্ট পাঠিয়েছে' : 'wants to add you to friends'}
                  </p>
                  <div className="flex gap-2 mt-1.5">
                    <button
                      onClick={() => dismissMutation.mutate(req._id)}
                      className="px-3 py-1 rounded-lg bg-bd-green-500 text-white text-[11px] font-semibold hover:bg-bd-green-600 transition-colors"
                    >
                      {isBn ? 'গ্রহণ' : 'Accept'}
                    </button>
                    <button
                      onClick={() => dismissMutation.mutate(req._id)}
                      className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-white/60 text-[11px] font-semibold hover:bg-slate-200 dark:hover:bg-white/10 transition-colors"
                    >
                      {isBn ? 'প্রত্যাখ্যান' : 'Decline'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Suggested Users ── */}
      <div className="card p-4">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="text-bd-green-500 w-4 h-4" />
          <h3 className="font-bold text-slate-800 dark:text-white text-sm font-bangla">
            {isBn ? 'আপনার জন্য সাজেশন' : 'Suggestions for you'}
          </h3>
        </div>

        {suggestionsLoading ? (
          <div className="flex flex-col gap-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full skeleton shrink-0" />
                <div className="flex-1 flex flex-col gap-1.5">
                  <div className="w-24 h-3 rounded skeleton" />
                  <div className="w-16 h-2 rounded skeleton" />
                </div>
                <div className="w-8 h-8 rounded-lg skeleton" />
              </div>
            ))}
          </div>
        ) : !suggestions || suggestions.length === 0 ? (
          <p className="text-slate-400 dark:text-white/40 text-xs py-2 font-bangla">
            {isBn ? 'এখন কোনো সাজেশন নেই' : 'No suggestions available'}
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {suggestions.slice(0, 5).map((sug) => (
              <div key={sug._id} className="flex items-center gap-3 group">
                <Link href={`/${locale}/profile/${sug.username}`} className="shrink-0 relative">
                  {sug.avatar ? (
                    <img
                      src={sug.avatar}
                      alt={sug.name}
                      className="w-10 h-10 rounded-full object-cover ring-1 ring-slate-200 dark:ring-white/10 group-hover:ring-bd-green-400/50 transition-all"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-bd-green-400 to-bd-green-700 flex items-center justify-center text-white text-sm font-bold">
                      {sug.name.charAt(0)}
                    </div>
                  )}
                </Link>

                <div className="flex-1 min-w-0">
                  <Link href={`/${locale}/profile/${sug.username}`} className="flex items-center gap-1 hover:text-bd-green-600 dark:hover:text-bd-green-400 transition-colors">
                    <p className="font-semibold text-slate-800 dark:text-white text-xs truncate font-bangla">
                      {sug.name}
                    </p>
                    {sug.isVerified && (
                      <span className="w-3.5 h-3.5 bg-bd-green-500 text-white rounded-full flex items-center justify-center text-[8px] font-bold shrink-0">✓</span>
                    )}
                  </Link>
                  <p className="text-slate-400 dark:text-white/40 text-[10px]">
                    {sug.bio ? sug.bio.slice(0, 25) + (sug.bio.length > 25 ? '…' : '') : `@${sug.username}`}
                  </p>
                </div>

                <button
                  onClick={() => followMutation.mutate(sug._id)}
                  disabled={followMutation.isPending}
                  className="p-2 rounded-full bg-bd-green-50 dark:bg-bd-green-500/10 text-bd-green-600 dark:text-bd-green-400 hover:bg-bd-green-100 dark:hover:bg-bd-green-500/20 border border-bd-green-200 dark:border-bd-green-500/20 transition-all active:scale-90 shrink-0"
                  title={isBn ? 'ফলো করুন' : 'Follow'}
                >
                  <UserPlus size={14} />
                </button>
              </div>
            ))}
          </div>
        )}

        {suggestions && suggestions.length > 5 && (
          <Link
            href={`/${locale}/explore`}
            className="mt-3 block text-center text-xs text-bd-green-600 dark:text-bd-green-400 hover:text-bd-green-700 font-semibold transition-colors"
          >
            {isBn ? 'সব দেখুন' : 'View All'}
          </Link>
        )}
      </div>

      {/* ── Profile Stats Widget ── */}
      <div className="card p-4">
        <div className="flex items-center gap-2 mb-3">
          <BarChart3 className="text-bd-green-500 w-4 h-4" />
          <h4 className="font-bold text-slate-800 dark:text-white text-xs font-bangla">
            {isBn ? 'আপনার প্রোফাইল' : 'Your Profile'}
          </h4>
        </div>
        <div className="flex items-center gap-3 py-2 border-b border-slate-100 dark:border-white/5 mb-2">
          <div className="flex -space-x-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className={`w-7 h-7 rounded-full border-2 border-white dark:border-surface-800 bg-gradient-to-br ${i === 1 ? 'from-bd-green-400 to-emerald-600' : i === 2 ? 'from-bd-red-400 to-rose-600' : 'from-amber-400 to-orange-500'} flex items-center justify-center text-white text-[10px] font-bold`}>
                {i}
              </div>
            ))}
          </div>
          <div>
            <p className="font-bold text-slate-800 dark:text-white text-xs">0 {isBn ? 'ফলোয়ার' : 'Followers'}</p>
            <p className="text-slate-400 dark:text-white/40 text-[10px] font-bangla">
              {isBn ? 'এখন আপনার প্রোফাইলে সক্রিয়' : 'Active now on your profile'}
            </p>
          </div>
        </div>

        <Link
          href={`/${locale}/profile/${user?.username}`}
          className="block text-center py-1.5 rounded-lg bg-bd-green-50 dark:bg-bd-green-500/10 text-bd-green-600 dark:text-bd-green-400 text-xs font-semibold hover:bg-bd-green-100 dark:hover:bg-bd-green-500/20 transition-colors font-bangla"
        >
          {isBn ? 'প্রোফাইল দেখুন' : 'View Profile'}
        </Link>
      </div>

      {/* ── Footer Links ── */}
      <div className="px-1 text-[10px] text-slate-400 dark:text-white/25 flex flex-wrap gap-x-2 gap-y-1 leading-relaxed">
        {['About', 'Accessibility', 'Help Center', 'Privacy', 'Terms', 'Advertising', 'Business Services'].map((link) => (
          <span key={link} className="hover:underline cursor-pointer hover:text-slate-500 dark:hover:text-white/40 transition-colors">{link}</span>
        ))}
      </div>
    </div>
  );
}
