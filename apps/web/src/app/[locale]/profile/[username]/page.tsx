'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usersApi, api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { Navbar } from '@/components/layout/Navbar';
import { PostCard, PostType } from '@/components/feed/PostCard';
import { AvatarCropModal } from '@/components/profile/AvatarCropModal';
import { CoverCropModal } from '@/components/profile/CoverCropModal';
import {
  UserPlus, UserMinus, MessageCircle, MapPin, Link2, Calendar,
  Edit3, Camera, Check, Settings, Sparkles, Loader2, Info, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { bn, enUS } from 'date-fns/locale';
import Link from 'next/link';

interface ProfileData {
  user: {
    _id: string;
    username: string;
    name: string;
    phone: string;
    avatar?: string;
    coverPhoto?: string;
    bio?: string;
    location?: string;
    website?: string;
    followers: string[];
    following: string[];
    friends: string[];
    isVerified?: boolean;
    createdAt: string;
    followerCount: number;
    followingCount: number;
    friendCount: number;
    postCount: number;
    isFriend?: boolean;
    hasSentRequest?: boolean;
    hasReceivedRequest?: boolean;
    isFollowing?: boolean;
  };
}

export default function ProfilePage() {
  const t = useTranslations('profile');
  const tCommon = useTranslations('common');
  const params = useParams();
  const router = useRouter();
  const locale = params.locale as string;
  const username = params.username as string;
  const isBn = locale === 'bn';
  const queryClient = useQueryClient();
  const { user: currentUser, updateUser } = useAuthStore();

  const [activeTab, setActiveTab] = useState<'posts' | 'friends'>('posts');
  const [currentPage, setCurrentPage] = useState(1);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [allPosts, setAllPosts] = useState<PostType[]>([]);
  const [selectedCropFile, setSelectedCropFile] = useState<File | null>(null);
  const [isCropOpen, setIsCropOpen] = useState(false);
  const [selectedCoverCropFile, setSelectedCoverCropFile] = useState<File | null>(null);
  const [isCoverCropOpen, setIsCoverCropOpen] = useState(false);

  // Edit fields
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editWebsite, setEditWebsite] = useState('');

  // Fetch target profile
  const { data: profileRes, isLoading: isProfileLoading, isError: isProfileError } = useQuery({
    queryKey: ['profile', username],
    queryFn: async () => {
      const res = await usersApi.getProfile(username);
      const data = res.data.data as ProfileData;
      return data.user;
    },
  });

  // Sync profile details to edit states
  useEffect(() => {
    if (profileRes) {
      setEditName(profileRes.name || '');
      setEditBio(profileRes.bio || '');
      setEditLocation(profileRes.location || '');
      setEditWebsite(profileRes.website || '');
    }
  }, [profileRes]);

  // Fetch user posts
  const { data: postsRes, isLoading: isPostsLoading } = useQuery({
    queryKey: ['user-posts', username, currentPage],
    queryFn: async () => {
      const res = await usersApi.getUserPosts(username, currentPage);
      return res.data.data;
    },
    enabled: !!profileRes,
  });

  // Sync posts to allPosts state
  useEffect(() => {
    if (postsRes?.posts) {
      if (currentPage === 1) {
        setAllPosts(postsRes.posts);
      } else {
        setAllPosts(prev => {
          const ids = new Set(prev.map(p => p._id));
          const newPosts = postsRes.posts.filter((p: PostType) => !ids.has(p._id));
          return [...prev, ...newPosts];
        });
      }
    }
  }, [postsRes, currentPage]);

  // Fetch user friends
  const { data: friendsRes, isLoading: isFriendsLoading } = useQuery({
    queryKey: ['user-friends', profileRes?._id],
    queryFn: async () => {
      if (!profileRes?._id) return [];
      const res = await usersApi.getFriends(profileRes._id);
      return res.data.data.friends as {
        _id: string;
        name: string;
        username: string;
        avatar?: string;
        isVerified?: boolean;
        bio?: string;
      }[];
    },
    enabled: activeTab === 'friends' && !!profileRes?._id,
  });

  // Follow/Unfollow Mutation
  const followMutation = useMutation({
    mutationFn: async () => {
      if (!profileRes) return;
      const res = await usersApi.follow(profileRes._id);
      return res.data;
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['profile', username] });
      toast.success(
        res.data.following
          ? isBn
            ? 'ফলো করা হয়েছে!'
            : 'Following!'
          : isBn
          ? 'আনফলো করা হয়েছে।'
          : 'Unfollowed.'
      );
    },
    onError: () => {
      toast.error(isBn ? 'সমস্যা হয়েছে।' : 'Error performing follow.');
    },
  });

  // Friend Request Mutation
  const friendRequestMutation = useMutation({
    mutationFn: async () => {
      if (!profileRes) return;
      const res = await usersApi.sendFriendRequest(profileRes._id);
      return res.data;
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['profile', username] });
      toast.success(res.messageEn || 'Request processed');
    },
  });

  // Update Profile Mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!profileRes) return;
      const res = await usersApi.updateProfile(profileRes._id, data);
      return res.data.data.user;
    },
    onSuccess: (updatedUser) => {
      setIsEditModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['profile', username] });
      if (currentUser?.id === updatedUser._id) {
        updateUser(updatedUser);
      }
      toast.success(isBn ? 'প্রোফাইল আপডেট হয়েছে!' : 'Profile updated!');
    },
    onError: () => {
      toast.error(isBn ? 'আপডেট ব্যর্থ হয়েছে।' : 'Update failed.');
    },
  });

  // Avatar / Cover Upload
  const uploadImage = async (file: File, type: 'avatar' | 'coverPhoto') => {
    if (!profileRes) return;
    const formData = new FormData();
    formData.append('file', file); // API expects a single file multipart request

    try {
      toast.loading(isBn ? 'ছবি আপলোড হচ্ছে...' : 'Uploading image...', { id: 'img-up' });
      
      // We use server avatar endpoint if avatar, else general upload
      let fileUrl = '';
      if (type === 'avatar') {
        const uploadRes = await api.post(`/api/media/avatar`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        fileUrl = uploadRes.data.data.url;
      } else {
        const uploadRes = await api.post(`/api/media/upload`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        fileUrl = uploadRes.data.data.media[0].url;
      }

      // Update profile
      await updateProfileMutation.mutateAsync({ [type]: fileUrl });
      toast.success(isBn ? 'ছবি আপডেট হয়েছে!' : 'Image updated!', { id: 'img-up' });
    } catch (err) {
      console.error(err);
      toast.error(isBn ? 'আপলোড ব্যর্থ হয়েছে।' : 'Upload failed.', { id: 'img-up' });
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setSelectedCropFile(e.target.files[0]);
      setIsCropOpen(true);
    }
    e.target.value = '';
  };

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setSelectedCoverCropFile(e.target.files[0]);
      setIsCoverCropOpen(true);
    }
    e.target.value = '';
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfileMutation.mutate({
      name: editName,
      bio: editBio,
      location: editLocation,
      website: editWebsite,
    });
  };

  if (isProfileLoading) {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-surface-900">
        <Navbar />
        <div className="max-w-4xl mx-auto pt-20 px-4 flex flex-col gap-6">
          <div className="h-48 rounded-xl skeleton w-full" />
          <div className="flex gap-4 items-end -mt-16 px-6">
            <div className="w-28 h-28 rounded-full skeleton border-4 border-white dark:border-surface-900" />
            <div className="flex-1 pb-4 flex flex-col gap-2">
              <div className="w-48 h-5 rounded skeleton" />
              <div className="w-24 h-3.5 rounded skeleton" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isProfileError || !profileRes) {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-surface-900">
        <Navbar />
        <div className="max-w-md mx-auto pt-32 text-center flex flex-col items-center gap-4">
          <Info className="w-12 h-12 text-bd-red-500" />
          <h2 className="text-xl font-bold font-bangla">{isBn ? 'ব্যবহারকারী পাওয়া যায়নি' : 'Profile Not Found'}</h2>
          <p className="text-white/40 text-sm">{isBn ? 'অনুগ্রহ করে সঠিক নাম চেক করুন।' : 'Please verify the username.'}</p>
          <button onClick={() => router.push(`/${locale}/feed`)} className="btn-primary text-sm font-bangla">
            {isBn ? 'হোমে ফিরে যান' : 'Back to Home'}
          </button>
        </div>
      </div>
    );
  }

  const isOwnProfile = currentUser?.id === profileRes._id;
  const isFollowing = profileRes.isFollowing ?? profileRes.followers.some((f: any) => f.toString() === currentUser?.id);
  const isFriend = profileRes.isFriend ?? profileRes.friends.some((f: any) => f.toString() === currentUser?.id);
  const hasSentRequest = profileRes.hasSentRequest ?? false;
  const hasReceivedRequest = profileRes.hasReceivedRequest ?? false;

  // Formatted join date
  const joinedDate = profileRes.createdAt
    ? format(new Date(profileRes.createdAt), 'MMMM yyyy', { locale: isBn ? bn : enUS })
    : '';

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-surface-900 pb-10">
      <Navbar />

      <div className="max-w-[960px] mx-auto pt-14 px-4 flex flex-col gap-5">
        {/* ── Header Section ── */}
        <div className="card overflow-hidden relative border-white/5">
          {/* Cover Photo */}
          <div className="h-48 md:h-64 relative bg-gradient-to-r from-bd-green-800 to-bd-green-950">
            {profileRes.coverPhoto && (
              <img src={profileRes.coverPhoto} alt="Cover" className="w-full h-full object-cover" />
            )}
            {isOwnProfile && (
              <label className="absolute bottom-4 right-4 p-2 rounded-xl bg-black/60 text-white cursor-pointer hover:bg-black/80 transition-colors flex items-center gap-2 text-xs font-semibold select-none">
                <Camera size={14} />
                <span className="font-bangla">{t('changeCover')}</span>
                <input type="file" onChange={handleCoverChange} accept="image/*" className="hidden" />
              </label>
            )}
          </div>

          {/* Profile Identity block */}
          <div className="p-4 md:p-6 flex flex-col md:flex-row justify-between items-start md:items-end gap-4 relative">
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-end -mt-16 md:-mt-20">
              {/* Avatar picture wrapper */}
              <div className="w-28 h-28 md:w-36 md:h-36 rounded-full relative group border-4 border-white dark:border-surface-900 overflow-hidden bg-slate-100 dark:bg-surface-800 shrink-0 shadow-lg">
                {profileRes.avatar ? (
                  <img src={profileRes.avatar} alt={profileRes.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-bd-green-500 to-bd-green-700 flex items-center justify-center text-white text-3xl font-bold">
                    {profileRes.name.charAt(0)}
                  </div>
                )}
                {isOwnProfile && (
                  <label className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center text-white cursor-pointer text-xs font-bold gap-1">
                    <Camera size={20} />
                    <span className="font-bangla text-[10px]">{t('changeAvatar')}</span>
                    <input type="file" onChange={handleAvatarChange} accept="image/*" className="hidden" />
                  </label>
                )}
              </div>

              {/* Name & username */}
              <div className="pb-1">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white font-bangla">{profileRes.name}</h1>
                  {profileRes.isVerified && (
                    <span className="w-5 h-5 bg-bd-green-500 text-white rounded-full flex items-center justify-center text-[10px] font-bold shrink-0">
                      ✓
                    </span>
                  )}
                </div>
                <p className="text-slate-500 dark:text-white/40 text-sm">@{profileRes.username}</p>
              </div>
            </div>

            {/* Actions button (Follow, Friend Request, Edit Profile) */}
            <div className="flex items-center gap-2 w-full md:w-auto">
              {isOwnProfile ? (
                <button
                  onClick={() => setIsEditModalOpen(true)}
                  className="btn-primary text-xs w-full md:w-auto flex items-center gap-1.5"
                >
                  <Edit3 size={14} />
                  <span className="font-bangla">{t('editProfile')}</span>
                </button>
              ) : (
                <div className="flex gap-2 w-full md:w-auto">
                  {/* Friend Button */}
                  <button
                    onClick={() => friendRequestMutation.mutate()}
                    disabled={friendRequestMutation.isPending}
                    className={`btn px-4 py-2.5 rounded-lg text-xs w-1/2 md:w-auto inline-flex items-center justify-center gap-1.5 transition-all ${
                      hasReceivedRequest
                        ? 'bg-bd-green-500 hover:bg-bd-green-600 text-white font-bold'
                        : isFriend
                        ? 'bg-bd-green-500/10 border border-bd-green-500/30 text-bd-green-600 dark:text-bd-green-400'
                        : hasSentRequest
                        ? 'bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/20'
                        : 'border border-slate-200 dark:border-white/10 text-slate-700 dark:text-white/80 hover:bg-slate-50 dark:hover:bg-white/5'
                    }`}
                  >
                    {friendRequestMutation.isPending ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : isFriend ? (
                      <Check size={14} />
                    ) : hasSentRequest ? (
                      <X size={14} />
                    ) : (
                      <UserPlus size={14} />
                    )}
                    <span className="font-bangla">
                      {isFriend
                        ? t('friends_already')
                        : hasSentRequest
                        ? t('cancelRequest')
                        : hasReceivedRequest
                        ? t('confirmRequest')
                        : t('addFriend')}
                    </span>
                  </button>

                  {/* Follow Button */}
                  <button
                    onClick={() => followMutation.mutate()}
                    disabled={followMutation.isPending}
                    className={`btn px-4 py-2.5 rounded-lg text-xs w-1/2 md:w-auto inline-flex items-center justify-center gap-1.5 ${
                      isFollowing
                        ? 'bg-bd-green-500/10 border border-bd-green-500/30 text-bd-green-400'
                        : 'bg-bd-green-500 text-white'
                    }`}
                  >
                    {isFollowing ? <UserMinus size={14} /> : <UserPlus size={14} />}
                    <span className="font-bangla">
                      {isFollowing ? t('following_btn') : t('follow')}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Social Stats details */}
          <div className="border-t border-slate-100 dark:border-white/5 px-6 py-4 flex gap-6 text-sm">
            <div className="flex gap-1.5 items-center">
              <span className="font-bold text-slate-900 dark:text-white">{profileRes.friendCount}</span>
              <span className="text-slate-500 dark:text-white/40 font-bangla">{t('friends')}</span>
            </div>
            <div className="flex gap-1.5 items-center">
              <span className="font-bold text-slate-900 dark:text-white">{profileRes.followerCount}</span>
              <span className="text-slate-500 dark:text-white/40 font-bangla">{t('followers')}</span>
            </div>
            <div className="flex gap-1.5 items-center">
              <span className="font-bold text-slate-900 dark:text-white">{profileRes.followingCount}</span>
              <span className="text-slate-500 dark:text-white/40 font-bangla">{t('following')}</span>
            </div>
          </div>
        </div>

        {/* ── Main Content Grid ── */}
        <div className="grid md:grid-cols-3 gap-6">
          {/* Left Column - User info */}
          <div className="flex flex-col gap-4">
            <div className="card p-4 flex flex-col gap-4 bg-white dark:bg-surface-900">
              <h3 className="font-bold text-slate-800 dark:text-white text-sm font-bangla border-b border-slate-100 dark:border-white/5 pb-2">
                {isBn ? 'পরিচিতি' : 'About'}
              </h3>

              {profileRes.bio ? (
                <p className="text-slate-700 dark:text-white/80 text-sm font-bangla leading-relaxed whitespace-pre-wrap">
                  {profileRes.bio}
                </p>
              ) : (
                <p className="text-slate-400 dark:text-white/30 text-xs font-bangla">
                  {isBn ? 'কোনো বায়ো নেই।' : 'No bio added.'}
                </p>
              )}

              <div className="flex flex-col gap-2.5 text-xs text-slate-600 dark:text-white/70 mt-2">
                {profileRes.location && (
                  <div className="flex items-center gap-2">
                    <MapPin size={14} className="text-slate-400 dark:text-white/40 shrink-0" />
                    <span className="font-bangla">{profileRes.location}</span>
                  </div>
                )}
                {profileRes.website && (
                  <div className="flex items-center gap-2 truncate">
                    <Link2 size={14} className="text-slate-400 dark:text-white/40 shrink-0" />
                    <a
                      href={profileRes.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-bd-green-600 dark:text-bd-green-400 hover:underline truncate"
                    >
                      {profileRes.website.replace(/^https?:\/\//, '')}
                    </a>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Calendar size={14} className="text-slate-400 dark:text-white/40 shrink-0" />
                  <span className="font-bangla">
                    {isBn ? `যুক্ত হয়েছেন: ${joinedDate}` : `Joined: ${joinedDate}`}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - User Posts */}
          <div className="md:col-span-2 flex flex-col gap-4">
            {/* Tabs selector */}
            <div className="card p-1 flex gap-1 select-none">
              <button
                onClick={() => setActiveTab('posts')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold font-bangla transition-colors ${
                  activeTab === 'posts'
                    ? 'bg-bd-green-500/10 text-bd-green-600 dark:text-bd-green-400 font-bold'
                    : 'text-slate-500 dark:text-white/50 hover:bg-slate-50 dark:hover:bg-white/5 hover:text-slate-700 dark:hover:text-white'
                }`}
              >
                {t('posts')}
              </button>
              <button
                onClick={() => setActiveTab('friends')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold font-bangla transition-colors ${
                  activeTab === 'friends'
                    ? 'bg-bd-green-500/10 text-bd-green-600 dark:text-bd-green-400 font-bold'
                    : 'text-slate-500 dark:text-white/50 hover:bg-slate-50 dark:hover:bg-white/5 hover:text-slate-700 dark:hover:text-white'
                }`}
              >
                {t('friends')}
              </button>
            </div>

            {activeTab === 'posts' ? (
              <div className="flex flex-col gap-4">
                {isPostsLoading && currentPage === 1 ? (
                  <div className="flex flex-col gap-4">
                    {[1, 2].map((n) => (
                      <div key={n} className="card p-4 h-36 skeleton" />
                    ))}
                  </div>
                ) : allPosts.length === 0 ? (
                  <div className="card p-10 text-center flex flex-col items-center justify-center gap-3">
                    <Info className="text-slate-300 dark:text-white/20 w-8 h-8" />
                    <p className="text-slate-400 dark:text-white/40 text-xs font-bangla">{t('noPosts')}</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {allPosts.map((post) => (
                      <PostCard key={post._id} post={post} />
                    ))}
                    
                    {/* Load more */}
                    {postsRes?.hasMore && (
                      <button
                        onClick={() => setCurrentPage(prev => prev + 1)}
                        className="py-3 rounded-xl border border-white/5 bg-surface-800 text-xs hover:bg-surface-700 text-white font-semibold font-bangla transition-colors active:scale-99"
                      >
                        {tCommon('loading')}
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="card p-4 flex flex-col gap-4">
                <h3 className="font-bold text-slate-800 dark:text-white text-sm font-bangla border-b border-slate-100 dark:border-white/5 pb-3 flex items-center justify-between">
                  <span>{isBn ? 'বন্ধুর তালিকা' : 'Friends'}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-bd-green-50 dark:bg-bd-green-500/10 text-bd-green-600 dark:text-bd-green-400 text-xs font-bold font-bangla">
                    {profileRes.friendCount || 0}
                  </span>
                </h3>

                {isFriendsLoading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[1, 2, 3, 4].map((n) => (
                      <div key={n} className="p-3 border border-slate-100 dark:border-white/5 rounded-xl bg-slate-50/50 dark:bg-surface-850/50 h-16 skeleton animate-pulse" />
                    ))}
                  </div>
                ) : !friendsRes || friendsRes.length === 0 ? (
                  <div className="text-center py-10 flex flex-col items-center gap-2">
                    <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-white/5 flex items-center justify-center text-slate-400 dark:text-white/20 text-lg">
                      👥
                    </div>
                    <p className="text-slate-400 dark:text-white/40 text-xs font-bangla">
                      {isBn ? 'কোনো বন্ধু পাওয়া যায়নি।' : 'No friends found.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {friendsRes.map((friend) => (
                      <Link
                        key={friend._id}
                        href={`/${locale}/profile/${friend.username}`}
                        className="p-3 border border-slate-100 dark:border-white/5 hover:border-slate-200 dark:hover:border-white/10 rounded-xl bg-slate-50 dark:bg-surface-850/50 hover:bg-slate-100/70 dark:hover:bg-surface-800 flex items-center gap-3 transition-all duration-200 group active:scale-[0.98]"
                      >
                        {/* Avatar */}
                        <div className="relative shrink-0 select-none">
                          {friend.avatar ? (
                            <img
                              src={friend.avatar}
                              alt={friend.name}
                              className="w-10 h-10 rounded-full object-cover ring-1 ring-slate-200 dark:ring-white/10 group-hover:ring-bd-green-500/50 transition-colors duration-200"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-bd-green-500 to-bd-green-700 flex items-center justify-center text-white text-sm font-bold ring-1 ring-slate-200 dark:ring-white/10">
                              {friend.name.charAt(0)}
                            </div>
                          )}
                        </div>

                        {/* Name Info */}
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-800 dark:text-white text-xs truncate font-bangla group-hover:text-bd-green-600 dark:group-hover:text-bd-green-400 transition-colors">
                            {friend.name}
                          </p>
                          <p className="text-slate-400 dark:text-white/40 text-[10px] truncate">
                            @{friend.username}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Edit Profile Modal ── */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsEditModalOpen(false)} />
          
          <div className="w-full max-w-md bg-white dark:bg-surface-900 border border-slate-200 dark:border-white/10 shadow-xl rounded-2xl relative z-10 p-5 flex flex-col gap-4 animate-scale-up">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-white/5 pb-2.5">
              <h3 className="font-bold text-slate-800 dark:text-white text-sm font-bangla">{isBn ? 'প্রোফাইল সম্পাদন করুন' : 'Edit Profile'}</h3>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 dark:text-white/50 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-800 dark:hover:text-white transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="flex flex-col gap-3 text-xs">
              <div className="flex flex-col gap-1">
                <label className="text-slate-500 dark:text-white/50 font-bangla">{isBn ? 'সম্পূর্ণ নাম' : 'Full Name'}</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-surface-850 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-white focus:outline-none focus:border-bd-green-500 font-bangla"
                  required
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-slate-500 dark:text-white/50 font-bangla">{isBn ? 'বায়ো' : 'Bio'}</label>
                <textarea
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-surface-850 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-white focus:outline-none focus:border-bd-green-500 font-bangla"
                  rows={3}
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-slate-500 dark:text-white/50 font-bangla">{isBn ? 'অবস্থান' : 'Location'}</label>
                <input
                  type="text"
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-surface-850 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-white focus:outline-none focus:border-bd-green-500 font-bangla"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-slate-500 dark:text-white/50 font-bangla">{isBn ? 'ওয়েবসাইট' : 'Website'}</label>
                <input
                  type="url"
                  value={editWebsite}
                  onChange={(e) => setEditWebsite(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-surface-850 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-white focus:outline-none focus:border-bd-green-500"
                />
              </div>

              <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-white/5">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-slate-600 dark:text-white/70 hover:bg-slate-100 dark:hover:bg-white/5"
                >
                  {tCommon('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={updateProfileMutation.isPending}
                  className="px-4 py-2 rounded-lg bg-bd-green-500 hover:bg-bd-green-600 text-white font-semibold flex items-center gap-1.5"
                >
                  {updateProfileMutation.isPending && <Loader2 size={12} className="animate-spin" />}
                  <span>{tCommon('save')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Avatar Crop Modal */}
      <AvatarCropModal
        isOpen={isCropOpen}
        onClose={() => {
          setIsCropOpen(false);
          setSelectedCropFile(null);
        }}
        file={selectedCropFile}
        onCropComplete={(croppedFile) => {
          uploadImage(croppedFile, 'avatar');
        }}
      />
      {/* Cover Crop Modal */}
      <CoverCropModal
        isOpen={isCoverCropOpen}
        onClose={() => {
          setIsCoverCropOpen(false);
          setSelectedCoverCropFile(null);
        }}
        file={selectedCoverCropFile}
        onCropComplete={(croppedFile) => {
          uploadImage(croppedFile, 'coverPhoto');
        }}
      />
    </div>
  );
}
