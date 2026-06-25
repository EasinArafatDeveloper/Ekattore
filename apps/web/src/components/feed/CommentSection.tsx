'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { postsApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { Send, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { bn, enUS } from 'date-fns/locale';
import toast from 'react-hot-toast';

interface CommentAuthor {
  _id: string;
  name: string;
  username: string;
  avatar?: string;
  isVerified?: boolean;
}

interface CommentType {
  _id: string;
  author: CommentAuthor;
  content: string;
  createdAt: string;
}

interface CommentSectionProps {
  postId: string;
  initialCommentsCount: number;
}

export function CommentSection({ postId, initialCommentsCount }: CommentSectionProps) {
  const t = useTranslations('post');
  const params = useParams();
  const locale = params.locale as string;
  const isBn = locale === 'bn';
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [newComment, setNewComment] = useState('');

  // Fetch full post to get populated comments
  const { data: postData, isLoading } = useQuery({
    queryKey: ['post-comments', postId],
    queryFn: async () => {
      const res = await postsApi.getPost(postId);
      return res.data.data.post;
    },
  });

  // Post comment mutation
  const commentMutation = useMutation({
    mutationFn: async (content: string) => {
      const res = await postsApi.commentPost(postId, content);
      return res.data;
    },
    onSuccess: () => {
      setNewComment('');
      toast.success(isBn ? 'মন্তব্য সফলভাবে যোগ করা হয়েছে!' : 'Comment added successfully!');
      // Invalidate both post-comments and general feed queries
      queryClient.invalidateQueries({ queryKey: ['post-comments', postId] });
      queryClient.invalidateQueries({ queryKey: ['feed'] });
    },
    onError: () => {
      toast.error(isBn ? 'মন্তব্য যোগ করতে সমস্যা হয়েছে।' : 'Failed to add comment.');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    commentMutation.mutate(newComment);
  };

  const comments = postData?.comments || [];

  return (
    <div className="border-t border-slate-100 dark:border-white/5 pt-4 mt-2 flex flex-col gap-4">
      {/* Comment Form */}
      <form onSubmit={handleSubmit} className="flex gap-3">
        {user?.avatar ? (
          <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-slate-200 dark:ring-white/10" />
        ) : (
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-bd-green-500 to-bd-green-700 flex items-center justify-center text-white text-xs font-bold shrink-0">
            {user?.name?.charAt(0)}
          </div>
        )}
        <div className="flex-1 relative">
          <input
            type="text"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder={t('writeComment')}
            className={`w-full pl-4 pr-10 py-2 text-xs rounded-xl bg-slate-100 dark:bg-surface-700 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-white placeholder:text-slate-400 dark:placeholder:text-white/30 focus:outline-none focus:border-bd-green-500/40 focus:ring-1 focus:ring-bd-green-500/20 transition-all ${isBn ? 'font-bangla' : ''}`}
            disabled={commentMutation.isPending}
          />
          <button
            type="submit"
            disabled={!newComment.trim() || commentMutation.isPending}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-bd-green-500 disabled:text-slate-300 dark:disabled:text-white/20 hover:text-bd-green-600 transition-colors"
          >
            {commentMutation.isPending ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Send size={14} />
            )}
          </button>
        </div>
      </form>

      {/* Comments List */}
      {isLoading ? (
        <div className="flex flex-col gap-3 py-2">
          {[1, 2].map((n) => (
            <div key={n} className="flex gap-3">
              <div className="w-8 h-8 rounded-full skeleton shrink-0" />
              <div className="flex-1 flex flex-col gap-1.5">
                <div className="w-20 h-3 rounded skeleton" />
                <div className="w-48 h-2.5 rounded skeleton" />
              </div>
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <p className="text-slate-400 dark:text-white/30 text-xs text-center py-2 font-bangla">
          {isBn ? 'কোনো মন্তব্য নেই। প্রথম মন্তব্যটি করুন!' : 'No comments yet. Be the first to comment!'}
        </p>
      ) : (
        <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-1 scrollbar-none">
          {comments.map((comment: CommentType) => {
            const formattedTime = comment.createdAt
              ? formatDistanceToNow(new Date(comment.createdAt), {
                  addSuffix: true,
                  locale: isBn ? bn : enUS,
                })
              : '';

            return (
              <div key={comment._id} className="flex gap-3 text-xs group">
                <Link href={`/${locale}/profile/${comment.author.username}`} className="shrink-0">
                  {comment.author.avatar ? (
                    <img
                      src={comment.author.avatar}
                      alt={comment.author.name}
                      className="w-8 h-8 rounded-full object-cover border border-white/5"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-bd-green-500 to-bd-green-700 flex items-center justify-center text-white font-bold">
                      {comment.author.name.charAt(0)}
                    </div>
                  )}
                </Link>

                <div className="flex-1 min-w-0">
                  <div className="bg-slate-100 dark:bg-surface-700 rounded-xl px-3 py-2 border border-slate-200 dark:border-white/5 inline-block max-w-full">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <Link
                        href={`/${locale}/profile/${comment.author.username}`}
                        className="font-bold text-slate-900 dark:text-white hover:text-bd-green-600 dark:hover:text-bd-green-400 transition-colors truncate font-bangla"
                      >
                        {comment.author.name}
                      </Link>
                      {comment.author.isVerified && (
                        <span className="w-3.5 h-3.5 bg-bd-green-500 text-white rounded-full flex items-center justify-center text-[7px] font-bold">
                          ✓
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400 dark:text-white/30 select-none">·</span>
                      <span className="text-[9px] text-slate-400 dark:text-white/35 font-bangla whitespace-nowrap">{formattedTime}</span>
                    </div>
                    <p className={`text-slate-700 dark:text-white/80 leading-relaxed font-bangla whitespace-pre-wrap break-words`}>
                      {comment.content}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
