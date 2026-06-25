'use client';

import { useState, Suspense } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationsApi, usersApi, postsApi } from '@/lib/api';
import { Navbar } from '@/components/layout/Navbar';
import { LeftSidebar } from '@/components/layout/LeftSidebar';
import { RightSidebar } from '@/components/layout/RightSidebar';
import { formatDistanceToNow } from 'date-fns';
import { bn, enUS } from 'date-fns/locale';
import {
  Heart, MessageCircle, UserPlus, UserCheck, Share2,
  Bell, Trash2, CheckCheck, Loader2, X
} from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { PostCard, PostType } from '@/components/feed/PostCard';

interface NotifSender {
  _id: string;
  name: string;
  username: string;
  avatar?: string;
  isVerified?: boolean;
}

interface NotificationType {
  _id: string;
  sender: NotifSender;
  type: 'like_post' | 'comment' | 'friend_request' | 'friend_accepted' | 'friend_declined' | 'follow' | 'share';
  isRead: boolean;
  createdAt: string;
  referenceId?: string;
  referenceModel?: 'Post' | 'Comment' | 'User';
}

function NotificationsContent() {
  const t = useTranslations('notifications');
  const tCommon = useTranslations('common');
  const params = useParams();
  const searchParams = useSearchParams();
  const initialPostId = searchParams.get('postId');

  const locale = params.locale as string;
  const isBn = locale === 'bn';
  const queryClient = useQueryClient();

  const [selectedPostId, setSelectedPostId] = useState<string | null>(initialPostId);

  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await notificationsApi.getAll();
      return res.data.data;
    },
  });

  const { data: activePostData, isLoading: isLoadingActivePost } = useQuery({
    queryKey: ['active-post', selectedPostId],
    queryFn: async () => {
      if (!selectedPostId) return null;
      const res = await postsApi.getPost(selectedPostId);
      return res.data.data.post as PostType;
    },
    enabled: !!selectedPostId,
  });

  const notifications = (data?.notifications || []) as NotificationType[];

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      const res = await notificationsApi.markAllRead();
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-count'] });
      toast.success(isBn ? 'সব বিজ্ঞপ্তি পঠিত হিসেবে চিহ্নিত করা হয়েছে।' : 'All notifications marked as read.');
    },
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await notificationsApi.markRead(id);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-count'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await notificationsApi.delete(id);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-count'] });
      toast.success(isBn ? 'বিজ্ঞপ্তিটি মুছে ফেলা হয়েছে।' : 'Notification deleted.');
    },
  });

  const [actionPending, setActionPending] = useState<string | null>(null);

  const handleAcceptFriend = async (senderId: string, notifId: string) => {
    setActionPending(notifId);
    try {
      const res = await usersApi.sendFriendRequest(senderId);
      toast.success(isBn ? res.data.message : (res.data.messageEn || 'Friend request accepted!'));
      await markReadMutation.mutateAsync(notifId);
      queryClient.invalidateQueries({ queryKey: ['my-profile-sidebar'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to accept friend request.');
    } finally {
      setActionPending(null);
    }
  };

  const handleDeclineFriend = async (senderId: string, notifId: string) => {
    setActionPending(notifId);
    try {
      const res = await usersApi.declineFriendRequest(senderId);
      toast.success(isBn ? res.data.message : (res.data.messageEn || 'Friend request declined.'));
      await markReadMutation.mutateAsync(notifId);
      queryClient.invalidateQueries({ queryKey: ['my-profile-sidebar'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to decline friend request.');
    } finally {
      setActionPending(null);
    }
  };

  const getNotificationDetails = (type: string) => {
    switch (type) {
      case 'like_post':
        return { icon: Heart, color: 'from-rose-500 to-pink-600 text-white shadow-md shadow-pink-500/20', text: t('like_post') };
      case 'comment':
        return { icon: MessageCircle, color: 'from-green-500 to-emerald-600 text-white shadow-md shadow-green-500/20', text: t('comment') };
      case 'friend_request':
        return { icon: UserPlus, color: 'from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/20', text: t('friend_request') };
      case 'friend_accepted':
        return { icon: UserCheck, color: 'from-sky-500 to-blue-600 text-white shadow-md shadow-blue-500/20', text: t('friend_accepted') };
      case 'friend_declined':
        return { icon: UserCheck, color: 'from-red-500 to-rose-600 text-white shadow-md shadow-red-500/20', text: t('friend_declined') };
      case 'follow':
        return { icon: UserPlus, color: 'from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20', text: t('follow') };
      case 'share':
        return { icon: Share2, color: 'from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/20', text: t('share') };
      default:
        return { icon: Bell, color: 'from-slate-400 to-slate-500 text-white', text: '' };
    }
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

          {/* Center Content */}
          <main className="flex-1 min-w-0 max-w-[620px] flex flex-col gap-4">

            {/* Header */}
            <div className="card p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-bd-green-50 dark:bg-bd-green-500/10 flex items-center justify-center">
                  <Bell className="w-4 h-4 text-bd-green-600 dark:text-bd-green-400" />
                </div>
                <h1 className="text-base font-bold font-bangla text-slate-800 dark:text-white">{t('title')}</h1>
                {notifications.filter(n => !n.isRead).length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-bd-red-50 dark:bg-bd-red-500/10 text-bd-red-500 text-xs font-bold">
                    {notifications.filter(n => !n.isRead).length}
                  </span>
                )}
              </div>

              {notifications.length > 0 && (
                <button
                  onClick={() => markAllReadMutation.mutate()}
                  disabled={markAllReadMutation.isPending}
                  className="px-3 py-1.5 rounded-lg bg-bd-green-50 dark:bg-bd-green-500/10 text-bd-green-600 dark:text-bd-green-400 hover:bg-bd-green-100 dark:hover:bg-bd-green-500/20 border border-bd-green-100 dark:border-bd-green-500/20 active:scale-95 text-xs font-semibold font-bangla transition-all duration-200 inline-flex items-center gap-1.5"
                >
                  {markAllReadMutation.isPending ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <CheckCheck size={13} />
                  )}
                  <span>{t('markAllRead')}</span>
                </button>
              )}
            </div>

            {/* Notifications List */}
            {isLoading ? (
              <div className="flex flex-col gap-2">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="card p-4 flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full skeleton shrink-0" />
                    <div className="flex-1 flex flex-col gap-2">
                      <div className="w-2/3 h-3.5 rounded skeleton" />
                      <div className="w-1/3 h-2.5 rounded skeleton" />
                    </div>
                  </div>
                ))}
              </div>
            ) : notifications.length === 0 ? (
              <div className="card p-14 text-center flex flex-col items-center justify-center gap-3">
                <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-white/5 flex items-center justify-center border border-slate-200 dark:border-white/5">
                  <Bell className="w-6 h-6 text-slate-300 dark:text-white/20" />
                </div>
                <p className="text-slate-400 dark:text-white/40 text-sm font-bangla">{t('empty')}</p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {notifications.map((notif) => {
                  const details = getNotificationDetails(notif.type);
                  const Icon = details.icon;
                  const formattedTime = notif.createdAt
                    ? formatDistanceToNow(new Date(notif.createdAt), {
                        addSuffix: true,
                        locale: isBn ? bn : enUS,
                      })
                    : '';

                  return (
                    <div
                      key={notif._id}
                      onClick={() => {
                        if (!notif.isRead) {
                          markReadMutation.mutate(notif._id);
                        }
                        if (notif.referenceModel === 'Post' && notif.referenceId) {
                          setSelectedPostId(notif.referenceId);
                        }
                      }}
                      className={`card p-4 flex items-center justify-between gap-4 transition-all duration-300 group cursor-pointer border border-slate-100 dark:border-white/5 hover:scale-[1.01] hover:shadow-md hover:border-slate-200 dark:hover:border-white/10 ${
                        notif.isRead
                          ? 'bg-white dark:bg-surface-800'
                          : 'bg-gradient-to-r from-bd-green-500/5 to-transparent dark:from-bd-green-500/10 border-l-[3px] border-l-bd-green-500'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {/* Avatar & Icon Combo */}
                        <div className="relative shrink-0 select-none">
                          <Link href={`/${locale}/profile/${notif.sender.username}`} onClick={(e) => e.stopPropagation()}>
                            {notif.sender.avatar ? (
                              <img
                                src={notif.sender.avatar}
                                alt={notif.sender.name}
                                className="w-12 h-12 rounded-full object-cover ring-2 ring-slate-100 dark:ring-white/10 group-hover:ring-bd-green-400/55 transition-all duration-300"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-bd-green-500 to-bd-green-700 flex items-center justify-center text-white text-lg font-bold ring-2 ring-slate-100 dark:ring-white/10">
                                {notif.sender.name.charAt(0)}
                              </div>
                            )}
                          </Link>
                          <div className={`absolute -bottom-0.5 -right-0.5 w-5.5 h-5.5 rounded-full flex items-center justify-center bg-gradient-to-br border-2 border-white dark:border-surface-800 ${details.color}`}>
                            <Icon size={10} className="text-white" />
                          </div>
                        </div>

                        {/* Content */}
                        <div className="text-xs text-slate-700 dark:text-white/80 leading-relaxed font-bangla min-w-0">
                          <p className="line-clamp-2">
                            <Link
                              href={`/${locale}/profile/${notif.sender.username}`}
                              onClick={(e) => e.stopPropagation()}
                              className="font-bold text-slate-900 dark:text-white hover:text-bd-green-600 dark:hover:text-bd-green-400 transition-colors"
                            >
                              {notif.sender.name}
                            </Link>{' '}
                            <span className="text-slate-500 dark:text-white/60 font-medium">{details.text}</span>
                          </p>
                          <span className="text-[10px] text-slate-400 dark:text-white/30 mt-0.5 block">{formattedTime}</span>

                          {notif.type === 'friend_request' && !notif.isRead && (
                            <div className="flex gap-2 mt-2 select-none">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAcceptFriend(notif.sender._id, notif._id);
                                }}
                                disabled={actionPending === notif._id}
                                className="px-4 py-1.5 rounded-lg bg-bd-green-500 hover:bg-bd-green-600 text-white font-bold text-[10px] flex items-center gap-1 active:scale-95 transition-all shadow-sm shadow-bd-green-500/20 disabled:opacity-50"
                              >
                                {actionPending === notif._id ? (
                                  <Loader2 size={10} className="animate-spin" />
                                ) : null}
                                <span>{t('confirm')}</span>
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeclineFriend(notif.sender._id, notif._id);
                                }}
                                disabled={actionPending === notif._id}
                                className="px-4 py-1.5 rounded-lg bg-slate-100 dark:bg-surface-700 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-white/80 hover:bg-slate-200 dark:hover:bg-surface-600 font-semibold text-[10px] active:scale-95 transition-all disabled:opacity-50"
                              >
                                <span>{t('decline')}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Unread dot + Delete */}
                      <div className="flex items-center gap-2.5 shrink-0">
                        {!notif.isRead && (
                          <div className="w-2.5 h-2.5 rounded-full bg-bd-green-500 animate-pulse shadow-sm shadow-bd-green-500/50 shrink-0" />
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteMutation.mutate(notif._id);
                          }}
                          className="p-2 rounded-lg hover:bg-bd-red-50 dark:hover:bg-bd-red-500/10 text-slate-300 dark:text-white/30 hover:text-bd-red-500 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all duration-150"
                          title={isBn ? 'মুছুন' : 'Delete'}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </main>

          {/* Right Sidebar */}
          <aside className="w-[280px] shrink-0 hidden xl:block">
            <div className="sticky top-[72px]">
              <RightSidebar />
            </div>
          </aside>
        </div>
      </div>

      {/* Immersive Post Modal Overlay */}
      {selectedPostId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="relative w-full max-w-[620px] max-h-[90vh] overflow-y-auto bg-white dark:bg-surface-900 border border-slate-200 dark:border-white/10 rounded-2xl p-4 shadow-2xl flex flex-col gap-4">
            {/* Modal Header */}
            <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-white/5 select-none">
              <h3 className="font-bold text-slate-800 dark:text-white text-sm font-bangla">
                {isBn ? 'পোস্ট দেখুন' : 'View Post'}
              </h3>
              <button
                onClick={() => setSelectedPostId(null)}
                className="p-1.5 rounded-full text-slate-400 dark:text-white/50 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-800 dark:hover:text-white transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Content */}
            {isLoadingActivePost ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3">
                <Loader2 className="w-8 h-8 text-bd-green-500 animate-spin" />
                <p className="text-slate-400 text-xs font-bangla">{isBn ? 'লোড হচ্ছে...' : 'Loading...'}</p>
              </div>
            ) : activePostData ? (
              <div className="w-full">
                <PostCard post={activePostData} />
              </div>
            ) : (
              <p className="text-center text-slate-400 py-6 font-bangla">
                {isBn ? 'পোস্টটি পাওয়া যায়নি বা মুছে ফেলা হয়েছে।' : 'Post not found or deleted.'}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-100 dark:bg-surface-900 pb-10 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-bd-green-500 animate-spin" />
      </div>
    }>
      <NotificationsContent />
    </Suspense>
  );
}
