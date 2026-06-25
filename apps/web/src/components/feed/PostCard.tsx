'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { postsApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import {
  Heart, MessageCircle, Share2, MoreHorizontal, Edit, Trash2,
  Globe, Users, Lock, Save, X, Loader2
} from 'lucide-react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { bn, enUS } from 'date-fns/locale';
import toast from 'react-hot-toast';
import { CommentSection } from './CommentSection';
import { VideoPlayer } from './VideoPlayer';

interface PostAuthor {
  _id: string;
  name: string;
  username: string;
  avatar?: string;
  isVerified?: boolean;
}

interface MediaItem {
  url: string;
  type: 'image' | 'video' | 'gif';
  publicId?: string;
}

export interface ReactionItem {
  userId: string;
  type: 'like' | 'love' | 'haha' | 'wow' | 'sad' | 'angry';
}

export interface PostType {
  _id: string;
  author: PostAuthor;
  content: string;
  language: 'bn' | 'en' | 'mixed';
  media?: MediaItem[];
  likes: string[];
  reactions?: ReactionItem[];
  comments: any[];
  shares: number;
  sharedFrom?: PostType | null;
  visibility: 'public' | 'friends' | 'private';
  isEdited: boolean;
  isAvatarUpdate?: boolean;
  createdAt: string;
}

interface PostCardProps {
  post: PostType;
}

export function PostCard({ post }: PostCardProps) {
  const t = useTranslations('post');
  const tFeed = useTranslations('feed');
  const tCommon = useTranslations('common');
  const params = useParams();
  const router = useRouter();
  const locale = params.locale as string;
  const isBn = locale === 'bn';
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const isOwner = user?.id === post.author._id;
  const hasLiked = post.likes.includes(user?.id || '');

  const [showComments, setShowComments] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareComment, setShareComment] = useState('');
  const [showFullContent, setShowFullContent] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Keyboard navigation for Lightbox
  useEffect(() => {
    if (lightboxIndex === null || !post.media) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowLeft' && post.media!.length > 1) {
        setLightboxIndex((prev) => (prev! === 0 ? post.media!.length - 1 : prev! - 1));
      } else if (e.key === 'ArrowRight' && post.media!.length > 1) {
        setLightboxIndex((prev) => (prev! === post.media!.length - 1 ? 0 : prev! + 1));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [lightboxIndex, post.media]);

  const [showReactionsSelector, setShowReactionsSelector] = useState(false);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const touchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
      if (touchTimeoutRef.current) clearTimeout(touchTimeoutRef.current);
    };
  }, []);

  const EMOJI_MAP: Record<string, string> = {
    like: '👍',
    love: '❤️',
    haha: '😂',
    wow: '😮',
    sad: '😢',
    angry: '😡',
  };

  const myReaction = post.reactions?.find(
    (r) => r.userId === user?.id || (typeof r.userId === 'object' && (r.userId as any)._id === user?.id)
  )?.type;

  const handleLikeClick = () => {
    if (myReaction) {
      likeMutation.mutate(myReaction);
    } else {
      likeMutation.mutate('like');
    }
  };

  const handleLikeMouseEnter = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = setTimeout(() => {
      setShowReactionsSelector(true);
    }, 450);
  };

  const handleLikeMouseLeave = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = setTimeout(() => {
      setShowReactionsSelector(false);
    }, 600);
  };

  const handleTouchStart = () => {
    if (touchTimeoutRef.current) clearTimeout(touchTimeoutRef.current);
    touchTimeoutRef.current = setTimeout(() => {
      setShowReactionsSelector(true);
    }, 500);
  };

  const handleTouchEnd = () => {
    if (touchTimeoutRef.current) clearTimeout(touchTimeoutRef.current);
  };

  const getLikeButtonContent = () => {
    if (myReaction === 'like') {
      return {
        icon: <span className="text-base select-none">👍</span>,
        text: isBn ? 'লাইক' : 'Like',
        className: 'text-blue-500 font-bold',
      };
    }
    if (myReaction === 'love') {
      return {
        icon: <span className="text-base select-none">❤️</span>,
        text: isBn ? 'লাভ' : 'Love',
        className: 'text-bd-red-500 font-bold',
      };
    }
    if (myReaction === 'haha') {
      return {
        icon: <span className="text-base select-none">😂</span>,
        text: isBn ? 'হাহা' : 'Haha',
        className: 'text-amber-500 font-bold',
      };
    }
    if (myReaction === 'wow') {
      return {
        icon: <span className="text-base select-none">😮</span>,
        text: isBn ? 'ওয়াও' : 'Wow',
        className: 'text-amber-500 font-bold',
      };
    }
    if (myReaction === 'sad') {
      return {
        icon: <span className="text-base select-none">😢</span>,
        text: isBn ? 'স্যাড' : 'Sad',
        className: 'text-blue-400 font-bold',
      };
    }
    if (myReaction === 'angry') {
      return {
        icon: <span className="text-base select-none">😡</span>,
        text: isBn ? 'এংগ্রি' : 'Angry',
        className: 'text-orange-600 font-bold',
      };
    }

    if (hasLiked) {
      return {
        icon: <Heart size={17} fill="currentColor" strokeWidth={0} className="text-bd-red-500" />,
        text: t('like'),
        className: 'text-bd-red-500 font-bold',
      };
    }

    return {
      icon: <Heart size={17} strokeWidth={1.8} />,
      text: t('like'),
      className: 'text-slate-500 dark:text-white/50',
    };
  };

  const likeBtn = getLikeButtonContent();

  const getReactionSummary = () => {
    if (!post.reactions || post.reactions.length === 0) {
      if (post.likes.length > 0) {
        return {
          emojis: ['❤️'],
          total: post.likes.length
        };
      }
      return null;
    }

    const counts: Record<string, number> = {};
    post.reactions.forEach((r) => {
      counts[r.type] = (counts[r.type] || 0) + 1;
    });

    const sortedReactions = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([type]) => EMOJI_MAP[type]);

    return {
      emojis: sortedReactions.slice(0, 3),
      total: post.reactions.length
    };
  };

  const reactionSummary = getReactionSummary();

  // Format creation time
  const formattedTime = post.createdAt
    ? formatDistanceToNow(new Date(post.createdAt), {
        addSuffix: true,
        locale: isBn ? bn : enUS,
      })
    : '';

  // Like Mutation
  const likeMutation = useMutation({
    mutationFn: async (type?: string) => {
      const res = await postsApi.likePost(post._id, type);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      queryClient.invalidateQueries({ queryKey: ['user-posts'] });
      queryClient.invalidateQueries({ queryKey: ['post-comments', post._id] });
    },
    onError: () => {
      toast.error(isBn ? 'লাইক করতে সমস্যা হয়েছে।' : 'Could not perform like.');
    },
  });

  // Edit Mutation
  const editMutation = useMutation({
    mutationFn: async (content: string) => {
      const res = await postsApi.updatePost(post._id, {
        content,
        language: post.language,
        visibility: post.visibility,
      });
      return res.data;
    },
    onSuccess: () => {
      setIsEditing(false);
      toast.success(isBn ? 'পোস্ট আপডেট হয়েছে।' : 'Post updated successfully.');
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      queryClient.invalidateQueries({ queryKey: ['user-posts'] });
    },
    onError: () => {
      toast.error(isBn ? 'আপডেট ব্যর্থ হয়েছে।' : 'Failed to update post.');
    },
  });

  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: async () => {
      const res = await postsApi.deletePost(post._id);
      return res.data;
    },
    onSuccess: () => {
      toast.success(t('deleteSuccess'));
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      queryClient.invalidateQueries({ queryKey: ['user-posts'] });
    },
    onError: () => {
      toast.error(isBn ? 'মুছে ফেলতে সমস্যা হয়েছে।' : 'Failed to delete post.');
    },
  });

  // Share Mutation
  const shareMutation = useMutation({
    mutationFn: async (comment?: string) => {
      const res = await postsApi.sharePost(post._id, comment);
      return res.data;
    },
    onSuccess: () => {
      setShowShareModal(false);
      setShareComment('');
      toast.success(t('shareSuccess'));
      queryClient.invalidateQueries({ queryKey: ['feed'] });
    },
    onError: () => {
      toast.error(isBn ? 'শেয়ার করতে সমস্যা হয়েছে।' : 'Failed to share post.');
    },
  });

  const handleDelete = () => {
    if (confirm(t('deleteConfirm'))) {
      deleteMutation.mutate();
    }
  };

  const handleShare = (e: React.FormEvent) => {
    e.preventDefault();
    shareMutation.mutate(shareComment);
  };

  return (
    <div className="card p-5 flex flex-col gap-3 relative">
      {/* Header Info */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href={`/${locale}/profile/${post.author.username}`} className="shrink-0">
            {post.author.avatar ? (
              <img
                src={post.author.avatar}
                alt={post.author.name}
                className="w-10 h-10 rounded-full object-cover ring-2 ring-slate-200 dark:ring-white/10"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-bd-green-500 to-bd-green-700 flex items-center justify-center text-white text-sm font-bold ring-2 ring-slate-200 dark:ring-white/10">
                {post.author.name.charAt(0)}
              </div>
            )}
          </Link>

          <div>
            <div className="flex flex-wrap items-center gap-x-1.5">
              <Link
                href={`/${locale}/profile/${post.author.username}`}
                className="font-bold text-slate-855 dark:text-white hover:text-bd-green-500 transition-colors text-sm font-bangla"
              >
                {post.author.name}
              </Link>
              {post.author.isVerified && (
                <span className="w-3.5 h-3.5 bg-bd-green-500 text-white rounded-full flex items-center justify-center text-[8px] font-bold shrink-0">
                  ✓
                </span>
              )}
              {post.isAvatarUpdate && (
                <span className="text-xs text-slate-500 dark:text-white/40 font-medium font-bangla">
                  {isBn ? 'তার প্রোফাইল ছবি পরিবর্তন করেছেন' : 'updated their profile picture'}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 mt-0.5 text-xs text-slate-500 dark:text-white/40 font-bangla">
              <span>{formattedTime}</span>
              <span>·</span>
              {post.visibility === 'public' && <Globe size={11} />}
              {post.visibility === 'friends' && <Users size={11} />}
              {post.visibility === 'private' && <Lock size={11} />}
              {post.isEdited && <span className="text-[10px] text-slate-450 dark:text-white/30">({t('edited')})</span>}
            </div>
          </div>
        </div>

        {/* Options Button */}
        {isOwner && (
          <div className="relative">
            <button
              onClick={() => setShowOptions(!showOptions)}
              className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-white/5 text-slate-500 dark:text-white/50 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <MoreHorizontal size={18} />
            </button>
            {showOptions && (
              <div className="absolute right-0 top-full mt-1 w-32 card border-slate-150 dark:border-white/10 shadow-card-lg py-1 z-10">
                <button
                  onClick={() => {
                    setIsEditing(true);
                    setShowOptions(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-650 hover:bg-slate-50 hover:text-slate-900 dark:text-white/70 dark:hover:bg-white/5 dark:hover:text-white transition-colors font-bangla"
                >
                  <Edit size={13} />
                  <span>{t('edit')}</span>
                </button>
                <button
                  onClick={() => {
                    handleDelete();
                    setShowOptions(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-bd-red-500 hover:bg-bd-red-500/10 transition-colors font-bangla"
                >
                  <Trash2 size={13} />
                  <span>{t('delete')}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Post Content */}
      <div className="text-sm text-slate-800 dark:text-white/90 leading-relaxed font-bangla">
        {isEditing ? (
          <div className="flex flex-col gap-2">
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full p-3 rounded-xl bg-slate-100 dark:bg-surface-700 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-white text-sm focus:outline-none focus:border-bd-green-500/40 focus:ring-1 focus:ring-bd-green-500/20 resize-y"
            />
            <div className="flex justify-end gap-2 text-xs">
              <button
                onClick={() => setIsEditing(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-slate-650 dark:text-white/70 hover:bg-slate-100 dark:hover:bg-white/5 transition-all"
              >
                {tCommon('cancel')}
              </button>
              <button
                onClick={() => editMutation.mutate(editContent)}
                disabled={editMutation.isPending}
                className="px-3 py-1.5 rounded-lg bg-bd-green-500 text-white font-semibold hover:bg-bd-green-600 active:scale-95 transition-all flex items-center gap-1"
              >
                {editMutation.isPending && <Loader2 size={12} className="animate-spin" />}
                <span>{tCommon('save')}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="whitespace-pre-wrap break-words">
            {post.content.length > 250 && !showFullContent ? (
              <>
                {post.content.slice(0, 250)}...{' '}
                <button
                  onClick={() => setShowFullContent(true)}
                  className="text-bd-red-500 hover:text-bd-red-600 font-bold hover:underline ml-1 font-bangla text-xs cursor-pointer select-none transition-colors"
                >
                  {isBn ? 'আরও দেখুন' : 'See More'}
                </button>
              </>
            ) : (
              <>
                {post.content}
                {post.content.length > 250 && showFullContent && (
                  <button
                    onClick={() => setShowFullContent(false)}
                    className="text-bd-red-500 hover:text-bd-red-600 font-bold hover:underline ml-2 font-bangla text-xs cursor-pointer select-none transition-colors"
                  >
                    {isBn ? 'কম দেখুন' : 'Show Less'}
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Media Attachments */}
      {post.media && post.media.length > 0 && (
        <div className="mt-2">
          {post.isAvatarUpdate ? (
            <div className="relative w-full h-[240px] bg-slate-50 dark:bg-surface-850 rounded-xl overflow-hidden flex items-center justify-center border border-slate-150 dark:border-white/5 shadow-sm select-none">
              {/* Abstract decorative banner background */}
              <div className="absolute top-0 left-0 w-full h-[120px] bg-gradient-to-r from-bd-green-700 via-bd-green-600 to-emerald-800 overflow-hidden">
                {post.author.avatar ? (
                  <img src={post.media[0].url} alt="" className="w-full h-full object-cover opacity-25 filter blur-md" />
                ) : null}
                <div className="absolute inset-0 bg-black/10" />
              </div>
              
              {/* Circular profile picture cropped frame */}
              <div 
                className="absolute top-[50px] w-32 h-32 rounded-full border-4 border-white dark:border-surface-800 bg-slate-100 dark:bg-surface-700 shadow-xl overflow-hidden group/avatar cursor-zoom-in"
                onClick={() => setLightboxIndex(0)}
              >
                <img
                  src={post.media[0].url}
                  alt="Updated avatar"
                  className="w-full h-full object-cover group-hover/avatar:scale-105 transition-transform duration-300"
                />
              </div>
            </div>
          ) : post.media.length === 1 ? (
            // Single Media Layout (Facebook-inspired aspect ratio preservation, custom uncropped player)
            (() => {
              const item = post.media[0];
              const isVid = item.type === 'video';
              return isVid ? (
                <VideoPlayer src={item.url} className="max-h-[580px]" />
              ) : (
                <div className="relative w-full max-h-[580px] bg-slate-100/30 dark:bg-black/20 flex items-center justify-center overflow-hidden rounded-xl border border-slate-150 dark:border-white/5 group/media cursor-zoom-in">
                  {/* Blurred glassmorphism backdrop for images */}
                  <img
                    src={item.url}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover filter blur-2xl opacity-40 dark:opacity-25 scale-110 pointer-events-none select-none transition-transform duration-500 group-hover/media:scale-125"
                  />
                  {/* Clean shadow gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/5 via-transparent to-black/5 pointer-events-none" />
                  <img
                    src={item.url}
                    alt="Post media"
                    onClick={() => setLightboxIndex(0)}
                    className="relative max-w-full max-h-[580px] w-auto h-auto object-contain z-10 transition-transform duration-300 group-hover/media:scale-[1.01] cursor-pointer"
                  />
                </div>
              );
            })()
          ) : (
            // Collage Grid for Multiple Media (Clicking any opens lightbox at index)
            <div className="overflow-hidden rounded-xl border border-slate-150 dark:border-white/5 grid grid-cols-2 gap-0.5">
              {post.media.slice(0, 4).map((item, idx) => {
                const isVid = item.type === 'video';
                const isLast = idx === 3 && post.media!.length > 4;
                return (
                  <div
                    key={item.url + idx}
                    onClick={() => setLightboxIndex(idx)}
                    className={`relative bg-slate-100 dark:bg-surface-700 overflow-hidden cursor-pointer group/collage ${
                      post.media!.length === 3 && idx === 0 ? 'row-span-2 aspect-square' : 'aspect-square'
                    }`}
                  >
                    {isVid ? (
                      <div className="w-full h-full relative">
                        <video src={item.url} className="w-full h-full object-cover pointer-events-none" />
                        <div className="absolute inset-0 bg-black/20 flex items-center justify-center group-hover/collage:bg-black/30 transition-colors">
                          <div className="w-10 h-10 rounded-full bg-white/80 dark:bg-black/60 flex items-center justify-center text-slate-800 dark:text-white backdrop-blur-sm shadow-md">
                            <span className="ml-0.5 text-xs">▶</span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <img
                        src={item.url}
                        alt="Post media"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover/collage:scale-105"
                      />
                    )}
                    {isLast && (
                      <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex items-center justify-center group-hover/collage:bg-black/70 transition-colors">
                        <span className="text-white font-bold text-2xl">+{post.media!.length - 4}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Shared Post Embedding */}
      {post.sharedFrom && (
        <div className="border border-slate-150 dark:border-white/10 rounded-xl p-3 bg-slate-50 dark:bg-white/3 flex flex-col gap-2 mt-1">
          {/* Shared Post Header */}
          <div className="flex items-center gap-2">
            {post.sharedFrom.author.avatar ? (
              <img
                src={post.sharedFrom.author.avatar}
                alt={post.sharedFrom.author.name}
                className="w-7 h-7 rounded-full object-cover"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-bd-green-500 to-bd-green-700 flex items-center justify-center text-white text-xs font-bold">
                {post.sharedFrom.author.name.charAt(0)}
              </div>
            )}
            <div>
              <div className="flex items-center gap-1">
                <Link
                  href={`/${locale}/profile/${post.sharedFrom.author.username}`}
                  className="font-bold text-slate-800 dark:text-white/90 hover:text-bd-green-500 text-xs transition-colors font-bangla"
                >
                  {post.sharedFrom.author.name}
                </Link>
                {post.sharedFrom.author.isVerified && (
                  <span className="w-3 h-3 bg-bd-green-500 text-white rounded-full flex items-center justify-center text-[7px] font-bold">
                    ✓
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-450 dark:text-white/30 font-bangla">
                {post.sharedFrom.createdAt
                  ? formatDistanceToNow(new Date(post.sharedFrom.createdAt), {
                      addSuffix: true,
                      locale: isBn ? bn : enUS,
                    })
                  : ''}
              </p>
            </div>
          </div>
          {/* Shared Post Content */}
          <p className="text-xs text-slate-650 dark:text-white/80 leading-relaxed font-bangla whitespace-pre-wrap break-words">
            {post.sharedFrom.content}
          </p>
          {/* Shared Post Media */}
          {post.sharedFrom.media && post.sharedFrom.media.length > 0 && (
            <div className="mt-1">
              {post.sharedFrom.media.length === 1 ? (
                (() => {
                  const item = post.sharedFrom.media[0];
                  const isVid = item.type === 'video';
                  return isVid ? (
                    <VideoPlayer src={item.url} className="max-h-[380px]" />
                  ) : (
                    <div className="relative w-full max-h-[380px] bg-slate-100/30 dark:bg-black/20 flex items-center justify-center overflow-hidden rounded-xl border border-slate-150 dark:border-white/5">
                      <img
                        src={item.url}
                        alt=""
                        className="absolute inset-0 w-full h-full object-cover filter blur-2xl opacity-40 dark:opacity-25 scale-110 pointer-events-none select-none"
                      />
                      <img
                        src={item.url}
                        alt="Shared media"
                        className="relative max-w-full max-h-[380px] w-auto h-auto object-contain z-10"
                      />
                    </div>
                  );
                })()
              ) : (
                <div className="overflow-hidden rounded-xl border border-slate-150 dark:border-white/5 grid grid-cols-2 gap-0.5">
                  {post.sharedFrom.media.slice(0, 4).map((item, idx) => {
                    const isVid = item.type === 'video';
                    return (
                      <div key={item.url + idx} className="relative aspect-square bg-slate-100 dark:bg-surface-700">
                        {isVid ? (
                          <video src={item.url} className="w-full h-full object-cover" controls />
                        ) : (
                          <img src={item.url} alt="Shared media" className="w-full h-full object-cover" />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Post Stats Row */}
      {(reactionSummary || post.comments.length > 0 || post.shares > 0) && (
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-white/40 font-bangla">
          <div className="flex items-center gap-1">
            {reactionSummary && (
              <div className="flex items-center gap-1.5">
                <div className="flex items-center -space-x-1 select-none">
                  {reactionSummary.emojis.map((emoji, index) => (
                    <span key={index} className="text-sm">{emoji}</span>
                  ))}
                </div>
                <span>{reactionSummary.total}</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-3">
            {post.comments.length > 0 && (
              <span>{post.comments.length} {isBn ? 'মন্তব্য' : 'Comments'}</span>
            )}
            {post.shares > 0 && (
              <span>{post.shares} {isBn ? 'শেয়ার' : 'Shares'}</span>
            )}
          </div>
        </div>
      )}

      {/* Divider */}
      <div className="border-t border-slate-100 dark:border-white/5" />

      {/* Action Buttons */}
      <div className="flex items-center select-none -mx-1">
        <div
          className="flex-1 relative"
          onMouseEnter={handleLikeMouseEnter}
          onMouseLeave={handleLikeMouseLeave}
        >
          {showReactionsSelector && (
            <div
              onMouseEnter={() => {
                if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
              }}
              onMouseLeave={handleLikeMouseLeave}
              className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 bg-white dark:bg-surface-800 border border-slate-150 dark:border-white/10 rounded-full py-1.5 px-3.5 shadow-card-lg flex gap-3 z-40 animate-in slide-in-from-bottom-2 duration-150"
            >
              {[
                { type: 'like', emoji: '👍', label: isBn ? 'লাইক' : 'Like' },
                { type: 'love', emoji: '❤️', label: isBn ? 'লাভ' : 'Love' },
                { type: 'haha', emoji: '😂', label: isBn ? 'হাহা' : 'Haha' },
                { type: 'wow', emoji: '😮', label: isBn ? 'ওয়াও' : 'Wow' },
                { type: 'sad', emoji: '😢', label: isBn ? 'স্যাড' : 'Sad' },
                { type: 'angry', emoji: '😡', label: isBn ? 'এংগ্রি' : 'Angry' },
              ].map((r) => (
                <button
                  key={r.type}
                  type="button"
                  title={r.label}
                  onClick={() => {
                    likeMutation.mutate(r.type);
                    setShowReactionsSelector(false);
                  }}
                  className="text-2xl hover:scale-135 active:scale-95 transition-transform duration-200 ease-out p-0.5"
                >
                  {r.emoji}
                </button>
              ))}
            </div>
          )}

          <button
            onClick={handleLikeClick}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            disabled={likeMutation.isPending}
            className={`w-full flex items-center justify-center gap-2 py-1.5 px-2 rounded-xl text-xs sm:text-sm font-medium transition-all hover:bg-slate-50 dark:hover:bg-white/5 active:scale-95 ${likeBtn.className}`}
          >
            {likeBtn.icon}
            <span className={`text-xs font-semibold ${isBn ? 'font-bangla' : ''}`}>{likeBtn.text}</span>
          </button>
        </div>

        <button
          onClick={() => setShowComments(!showComments)}
          className="flex-1 flex items-center justify-center gap-2 py-1.5 px-2 rounded-xl text-sm font-medium text-slate-500 dark:text-white/50 hover:bg-slate-50 dark:hover:bg-white/5 hover:text-slate-700 dark:hover:text-white transition-all active:scale-95"
        >
          <MessageCircle size={17} strokeWidth={1.8} />
          <span className={`text-xs font-semibold ${isBn ? 'font-bangla' : ''}`}>{t('comment')}</span>
        </button>

        <button
          onClick={() => setShowShareModal(true)}
          className="flex-1 flex items-center justify-center gap-2 py-1.5 px-2 rounded-xl text-sm font-medium text-slate-500 dark:text-white/50 hover:bg-slate-50 dark:hover:bg-white/5 hover:text-slate-700 dark:hover:text-white transition-all active:scale-95"
        >
          <Share2 size={17} strokeWidth={1.8} />
          <span className={`text-xs font-semibold ${isBn ? 'font-bangla' : ''}`}>{t('share')}</span>
        </button>

        <button
          className="p-2 rounded-xl text-slate-400 dark:text-white/30 hover:bg-slate-50 dark:hover:bg-white/5 hover:text-slate-600 dark:hover:text-white/60 transition-all"
          title={isBn ? 'সংরক্ষণ করুন' : 'Save'}
        >
          <Save size={16} strokeWidth={1.8} />
        </button>
      </div>

      {/* Share Confirmation Modal Overlay */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowShareModal(false)} />
          <div className="w-full max-w-md card border-slate-150 dark:border-white/10 shadow-card-lg relative z-10 p-4 flex flex-col gap-4">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-white/5 pb-2">
              <h3 className="font-bold text-slate-850 dark:text-white text-sm font-bangla">{isBn ? 'পোস্টটি শেয়ার করুন' : 'Share this post'}</h3>
              <button
                onClick={() => setShowShareModal(false)}
                className="p-1 rounded-full text-slate-500 hover:bg-slate-100 dark:text-white/50 dark:hover:bg-white/5 dark:hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleShare} className="flex flex-col gap-3">
              <textarea
                value={shareComment}
                onChange={(e) => setShareComment(e.target.value)}
                placeholder={isBn ? 'শেয়ার করার সময় কিছু লিখুন (ঐচ্ছিক)...' : 'Write something to say about this (optional)...'}
                className="w-full p-3 text-xs rounded-xl bg-slate-100 dark:bg-surface-700 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-white placeholder:text-slate-450 dark:placeholder:text-white/30 focus:outline-none focus:border-bd-green-500/40"
              />
              <div className="flex justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setShowShareModal(false)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-slate-650 dark:text-white/70 hover:bg-slate-100 dark:hover:bg-white/5"
                >
                  {tCommon('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={shareMutation.isPending}
                  className="px-4 py-2 rounded-lg bg-bd-green-500 hover:bg-bd-green-600 text-white font-semibold flex items-center gap-1.5"
                >
                  {shareMutation.isPending && <Loader2 size={12} className="animate-spin" />}
                  <span>{t('share')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Expanded Comment Section */}
      {showComments && (
        <CommentSection postId={post._id} initialCommentsCount={post.comments.length} />
      )}

      {/* Immersive Lightbox Modal */}
      {lightboxIndex !== null && post.media && (
        <div className="fixed inset-0 z-[100] flex flex-col justify-between bg-black/95 backdrop-blur-md select-none animate-in fade-in duration-200">
          {/* Top Bar */}
          <div className="flex items-center justify-between p-4 z-10 bg-gradient-to-b from-black/60 to-transparent">
            <div className="flex items-center gap-3">
              {post.author.avatar ? (
                <img
                  src={post.author.avatar}
                  alt={post.author.name}
                  className="w-9 h-9 rounded-full object-cover ring-2 ring-white/20"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-bd-green-500 to-bd-green-700 flex items-center justify-center text-white text-xs font-bold ring-2 ring-white/20">
                  {post.author.name.charAt(0)}
                </div>
              )}
              <div>
                <p className="font-bold text-white text-sm font-bangla">{post.author.name}</p>
                <p className="text-[10px] text-white/60 font-bangla">{formattedTime}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-white/70 bg-white/10 px-2.5 py-1 rounded-full font-bangla">
                {lightboxIndex + 1} / {post.media.length}
              </span>
              <button
                onClick={() => setLightboxIndex(null)}
                className="p-2 rounded-full bg-white/10 text-white hover:bg-white/25 active:scale-90 transition-all cursor-pointer"
                aria-label="Close lightbox"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Main Media Section */}
          <div className="flex-1 flex items-center justify-center p-4 relative group">
            {/* Previous Button */}
            {post.media.length > 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((prev) => (prev! === 0 ? post.media!.length - 1 : prev! - 1));
                }}
                className="absolute left-4 p-3 rounded-full bg-black/40 hover:bg-black/70 text-white border border-white/10 active:scale-90 transition-all z-20 cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
            )}

            {/* Main Content Display with blurred background fallback */}
            {(() => {
              const currentMedia = post.media[lightboxIndex];
              if (!currentMedia) return null;
              const isVid = currentMedia.type === 'video';
              return isVid ? (
                <VideoPlayer src={currentMedia.url} className="max-h-[80vh] border-0 bg-transparent rounded-none" />
              ) : (
                <div className="relative max-w-full max-h-[80vh] w-auto h-auto flex items-center justify-center animate-in zoom-in-95 duration-200">
                  <img
                    src={currentMedia.url}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover filter blur-3xl opacity-30 scale-110 pointer-events-none select-none"
                  />
                  <img
                    src={currentMedia.url}
                    alt="Lightbox media"
                    className="relative max-w-full max-h-[80vh] w-auto h-auto object-contain rounded-lg shadow-2xl z-10"
                  />
                </div>
              );
            })()}

            {/* Next Button */}
            {post.media.length > 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((prev) => (prev! === post.media!.length - 1 ? 0 : prev! + 1));
                }}
                className="absolute right-4 p-3 rounded-full bg-black/40 hover:bg-black/70 text-white border border-white/10 active:scale-90 transition-all z-20 cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            )}
          </div>

          {/* Bottom Bar: Help text */}
          <div className="p-4 bg-gradient-to-t from-black/60 to-transparent flex justify-center text-xs text-white/50 font-bangla gap-2">
            <span>{isBn ? 'ডানে/বামে স্লাইড বা কিবোর্ড তীর ব্যবহার করুন' : 'Use arrow keys or swipe to navigate'}</span>
          </div>
        </div>
      )}
    </div>
  );
}
