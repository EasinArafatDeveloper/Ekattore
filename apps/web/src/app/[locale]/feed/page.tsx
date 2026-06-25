'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { postsApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { PostCard, PostType } from '@/components/feed/PostCard';
import { CreatePostModal } from '@/components/feed/CreatePostModal';
import { Image, Video, Smile, Plus, Sparkles, AlertCircle, Mic, TrendingUp, Clock } from 'lucide-react';

interface PaginatedData {
  posts: PostType[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
}

const MOCK_STORIES = [
  { id: 1, name: 'সাকিব আল', avatar: 'https://i.pravatar.cc/150?img=1', gradient: 'from-violet-500 to-purple-700' },
  { id: 2, name: 'ফারিয়া রহমান', avatar: 'https://i.pravatar.cc/150?img=5', gradient: 'from-rose-500 to-pink-700' },
  { id: 3, name: 'আরিফ আহমেদ', avatar: 'https://i.pravatar.cc/150?img=8', gradient: 'from-amber-500 to-orange-700' },
  { id: 4, name: 'তামিম ইকবাল', avatar: 'https://i.pravatar.cc/150?img=12', gradient: 'from-sky-500 to-blue-700' },
  { id: 5, name: 'নাদিয়া ইসলাম', avatar: 'https://i.pravatar.cc/150?img=9', gradient: 'from-emerald-500 to-teal-700' },
];

export default function FeedPage() {
  const t = useTranslations('feed');
  const params = useParams();
  const locale = params.locale as string;
  const isBn = locale === 'bn';
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [allPosts, setAllPosts] = useState<PostType[]>([]);
  const [activeTab, setActiveTab] = useState<'popular' | 'latest'>('popular');

  const { data, isLoading, isError, isFetching } = useQuery({
    queryKey: ['feed', currentPage],
    queryFn: async () => {
      const res = await postsApi.getFeed(currentPage);
      return res.data.data as PaginatedData;
    },
  });

  useEffect(() => {
    if (data?.posts) {
      if (currentPage === 1) {
        setAllPosts(data.posts);
      } else {
        setAllPosts((prev) => {
          const ids = new Set(prev.map((p) => p._id));
          const newPosts = data.posts.filter((p) => !ids.has(p._id));
          return [...prev, ...newPosts];
        });
      }
    }
  }, [data, currentPage]);

  const pagination = data?.pagination;
  const hasMore = pagination?.hasMore || false;

  return (
    <div className="flex flex-col gap-4">

      {/* ── Search Bar (mobile/tablet) ── */}
      <div className="flex items-center gap-3 xl:hidden">
        <div className="relative flex-1">
          <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="search"
            placeholder={isBn ? 'একাত্তরে খুঁজুন...' : 'Search in Ekattore...'}
            className={`w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-surface-800 border border-slate-200 dark:border-white/8 text-slate-800 dark:text-white placeholder:text-slate-400 dark:placeholder:text-white/30 focus:outline-none focus:border-bd-green-400 text-sm transition-all shadow-sm ${isBn ? 'font-bangla' : ''}`}
          />
        </div>
        <button className="p-2.5 rounded-xl bg-white dark:bg-surface-800 border border-slate-200 dark:border-white/8 text-slate-500 dark:text-white/50 hover:text-bd-green-500 transition-colors shadow-sm">
          <Mic size={16} />
        </button>
      </div>

      {/* ── Stories Row ── */}
      <div className="card p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-slate-800 dark:text-white text-sm font-bangla">
            {isBn ? 'স্টোরিজ' : 'Stories'}
          </h3>
          <button className="text-xs text-bd-green-600 dark:text-bd-green-400 font-semibold hover:text-bd-green-700 transition-colors font-bangla">
            {isBn ? 'সব দেখুন' : 'Watch all'}
          </button>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-3 scrollbar-none">
          {/* Add Story */}
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex flex-col items-center gap-2 shrink-0 group"
          >
            <div className="w-14 h-14 rounded-full border-2 border-dashed border-slate-300 dark:border-white/20 bg-slate-50 dark:bg-surface-700 flex items-center justify-center group-hover:border-bd-green-400 group-hover:bg-bd-green-50 dark:group-hover:bg-bd-green-500/10 transition-all relative overflow-hidden">
              {user?.avatar ? (
                <img src={user.avatar} alt="" className="w-full h-full object-cover opacity-60" />
              ) : null}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-6 h-6 rounded-full bg-bd-green-500 flex items-center justify-center shadow-md">
                  <Plus size={14} className="text-white" />
                </div>
              </div>
            </div>
            <span className={`text-[11px] text-slate-600 dark:text-white/60 font-medium w-14 text-center leading-tight truncate ${isBn ? 'font-bangla' : ''}`}>
              {isBn ? 'স্টোরি যোগ' : 'Add story'}
            </span>
          </button>

          {/* Mock Stories */}
          {MOCK_STORIES.map((story) => (
            <button key={story.id} className="flex flex-col items-center gap-2 shrink-0 group">
              <div className={`w-14 h-14 rounded-full bg-gradient-to-br ${story.gradient} p-0.5 ring-2 ring-offset-2 ring-bd-green-400 dark:ring-offset-surface-900 group-hover:scale-105 transition-transform`}>
                <img
                  src={story.avatar}
                  alt={story.name}
                  className="w-full h-full rounded-full object-cover border-2 border-white dark:border-surface-900"
                />
              </div>
              <span className="text-[11px] text-slate-600 dark:text-white/60 font-medium w-14 text-center leading-tight truncate font-bangla">
                {story.name}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Create Post Box ── */}
      <div className="card p-4">
        <div className="flex gap-3 items-center mb-3">
          {user?.avatar ? (
            <img src={user.avatar} alt={user.name} className="w-10 h-10 rounded-full object-cover ring-2 ring-slate-200 dark:ring-white/10 shrink-0" />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-bd-green-500 to-bd-green-700 flex items-center justify-center text-white text-sm font-bold shrink-0">
              {user?.name?.charAt(0) || '?'}
            </div>
          )}
          <button
            onClick={() => setIsModalOpen(true)}
            className={`flex-1 text-left px-4 py-2.5 rounded-full bg-slate-100 dark:bg-surface-700 border border-slate-200 dark:border-white/8 text-slate-400 dark:text-white/40 hover:bg-slate-200 dark:hover:bg-surface-600 hover:border-slate-300 active:scale-99 transition-all text-sm ${isBn ? 'font-bangla' : ''}`}
          >
            {isBn ? `${user?.name || 'আপনি'}, কী মনে করছেন?` : `What's on your mind, ${user?.name || 'there'}?`}
          </button>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-white/5">
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-white/5 transition-colors text-sm font-medium text-slate-600 dark:text-white/60"
          >
            <div className="w-7 h-7 rounded-lg bg-green-100 dark:bg-green-500/15 flex items-center justify-center">
              <Image size={14} className="text-green-600 dark:text-green-400" />
            </div>
            <span className={`text-xs ${isBn ? 'font-bangla' : ''}`}>{t('photo')}</span>
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
          >
            <div className="w-7 h-7 rounded-lg bg-red-100 dark:bg-red-500/15 flex items-center justify-center">
              <Video size={14} className="text-red-600 dark:text-red-400" />
            </div>
            <span className={`text-xs font-medium text-slate-600 dark:text-white/60 ${isBn ? 'font-bangla' : ''}`}>{t('video')}</span>
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
          >
            <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-500/15 flex items-center justify-center">
              <Smile size={14} className="text-amber-600 dark:text-amber-400" />
            </div>
            <span className={`text-xs font-medium text-slate-600 dark:text-white/60 ${isBn ? 'font-bangla' : ''}`}>{t('feeling')}</span>
          </button>
        </div>
      </div>

      {/* ── Feeds Header with Tabs ── */}
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-slate-800 dark:text-white text-base font-bangla">
          {isBn ? 'ফিডস' : 'Feeds'}
        </h2>
        <div className="flex bg-white dark:bg-surface-800 border border-slate-200 dark:border-white/8 rounded-xl p-0.5 gap-0.5 shadow-sm">
          <button
            onClick={() => setActiveTab('popular')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'popular'
                ? 'bg-bd-green-500 text-white shadow-sm'
                : 'text-slate-500 dark:text-white/50 hover:text-slate-700 dark:hover:text-white/70'
            }`}
          >
            <TrendingUp size={12} />
            <span className={isBn ? 'font-bangla' : ''}>{isBn ? 'জনপ্রিয়' : 'Popular'}</span>
          </button>
          <button
            onClick={() => setActiveTab('latest')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'latest'
                ? 'bg-bd-green-500 text-white shadow-sm'
                : 'text-slate-500 dark:text-white/50 hover:text-slate-700 dark:hover:text-white/70'
            }`}
          >
            <Clock size={12} />
            <span className={isBn ? 'font-bangla' : ''}>{isBn ? 'সর্বশেষ' : 'Latest'}</span>
          </button>
        </div>
      </div>

      {/* ── Post Feed ── */}
      {isLoading && currentPage === 1 ? (
        <div className="flex flex-col gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="card p-4 flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full skeleton shrink-0" />
                <div className="flex flex-col gap-2 flex-1">
                  <div className="w-36 h-3.5 rounded skeleton" />
                  <div className="w-24 h-2.5 rounded skeleton" />
                </div>
              </div>
              <div className="w-full h-4 rounded skeleton" />
              <div className="w-3/4 h-4 rounded skeleton" />
              <div className="w-full h-48 rounded-xl skeleton" />
              <div className="flex gap-4 pt-1 border-t border-slate-100 dark:border-white/5">
                <div className="w-16 h-6 rounded skeleton" />
                <div className="w-16 h-6 rounded skeleton" />
                <div className="w-16 h-6 rounded skeleton" />
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="card p-10 flex flex-col items-center justify-center text-center gap-4">
          <div className="w-14 h-14 rounded-full bg-red-50 dark:bg-bd-red-500/10 flex items-center justify-center">
            <AlertCircle className="text-bd-red-500 w-7 h-7" />
          </div>
          <div>
            <p className="font-semibold text-slate-700 dark:text-white/70 text-sm font-bangla mb-1">
              {isBn ? 'ফিড লোড করতে ব্যর্থ হয়েছে।' : 'Failed to load news feed.'}
            </p>
            <p className="text-slate-400 dark:text-white/40 text-xs font-bangla">
              {isBn ? 'ইন্টারনেট সংযোগ চেক করুন' : 'Check your internet connection'}
            </p>
          </div>
          <button
            onClick={() => queryClient.invalidateQueries({ queryKey: ['feed'] })}
            className="px-5 py-2 rounded-xl bg-bd-green-500 hover:bg-bd-green-600 text-white text-sm font-semibold transition-colors font-bangla"
          >
            {isBn ? 'পুনরায় চেষ্টা করুন' : 'Retry'}
          </button>
        </div>
      ) : allPosts.length === 0 ? (
        <div className="card p-12 flex flex-col items-center justify-center text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-bd-green-50 dark:bg-bd-green-500/10 flex items-center justify-center border-2 border-bd-green-100 dark:border-bd-green-500/20">
            <Sparkles className="w-7 h-7 text-bd-green-500" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 dark:text-white text-base font-bangla mb-1">{t('title')}</h3>
            <p className="text-slate-400 dark:text-white/40 text-sm max-w-xs font-bangla">{t('emptyFeed')}</p>
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-6 py-2.5 rounded-xl bg-bd-green-500 hover:bg-bd-green-600 text-white text-sm font-semibold transition-colors shadow-md font-bangla"
          >
            {isBn ? '✨ প্রথম পোস্ট করুন' : '✨ Create First Post'}
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {allPosts.map((post) => (
            <PostCard key={post._id} post={post} />
          ))}

          {hasMore && (
            <button
              onClick={() => setCurrentPage((prev) => prev + 1)}
              disabled={isFetching}
              className="w-full py-3 rounded-xl border border-slate-200 dark:border-white/8 bg-white dark:bg-surface-800 text-sm font-semibold text-slate-600 dark:text-white/60 hover:bg-slate-50 dark:hover:bg-surface-700 active:scale-99 transition-all flex items-center justify-center gap-2 shadow-sm"
            >
              {isFetching ? (
                <div className="w-4 h-4 border-2 border-slate-300 dark:border-white/20 border-t-bd-green-500 rounded-full animate-spin" />
              ) : null}
              <span className={isBn ? 'font-bangla' : ''}>{isFetching ? t('posting') : t('loadMore')}</span>
            </button>
          )}

          {!hasMore && allPosts.length > 0 && (
            <div className="flex items-center gap-4 py-4">
              <div className="flex-1 h-px bg-slate-200 dark:bg-white/5" />
              <p className="text-slate-400 dark:text-white/30 text-xs font-bangla whitespace-nowrap">
                {isBn ? '✓ সব পোস্ট দেখা হয়েছে' : '✓ You\'re all caught up'}
              </p>
              <div className="flex-1 h-px bg-slate-200 dark:bg-white/5" />
            </div>
          )}
        </div>
      )}

      {/* ── Create Post Modal ── */}
      <CreatePostModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
}
