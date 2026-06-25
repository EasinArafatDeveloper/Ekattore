'use client';

import { useState, useRef, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Image, Video, Globe, Users, Lock, Smile, Globe2, Sparkles, Loader2 } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { postsApi, api } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

interface CreatePostModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CreatePostModal({ isOpen, onClose }: CreatePostModalProps) {
  const t = useTranslations('feed');
  const tCommon = useTranslations('common');
  const params = useParams();
  const locale = params.locale as string;
  const isBn = locale === 'bn';
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const [content, setContent] = useState('');
  const [visibility, setVisibility] = useState('public');
  const [language, setLanguage] = useState(isBn ? 'bn' : 'en');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [showUploadZone, setShowUploadZone] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea dynamically to content or modal state
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [content, isOpen]);

  // Create post mutation
  const createPostMutation = useMutation({
    mutationFn: async (data: {
      content: string;
      visibility: string;
      language: string;
      media: Array<{ url: string; type: string; publicId: string }>;
    }) => {
      const res = await postsApi.createPost(data);
      return res.data;
    },
    onSuccess: () => {
      toast.success(isBn ? 'পোস্টটি সফলভাবে পাবলিশ করা হয়েছে!' : 'Post published successfully!');
      setContent('');
      setSelectedFiles([]);
      setPreviews([]);
      setShowUploadZone(false);
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      onClose();
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || err.message;
      toast.error(isBn ? `সমস্যা: ${msg}` : `Error: ${msg}`);
    },
  });

  const handleFiles = (files: File[]) => {
    if (selectedFiles.length + files.length > 4) {
      toast.error(isBn ? 'সর্বোচ্চ ৪টি ফাইল আপলোড করতে পারবেন।' : 'You can upload maximum 4 files.');
      return;
    }

    const validFiles = files.filter(file => {
      const isVideo = file.type.startsWith('video/');
      const sizeLimit = isVideo ? 100 * 1024 * 1024 : 15 * 1024 * 1024; // 100MB for videos, 15MB for images
      if (file.size > sizeLimit) {
        if (isVideo) {
          toast.error(isBn ? `${file.name} ভিডিওটি ১০০MB-এর বেশি বড়।` : `${file.name} video exceeds 100MB limit.`);
        } else {
          toast.error(isBn ? `${file.name} ছবিটি ১৫MB-এর বেশি বড়।` : `${file.name} image exceeds 15MB limit.`);
        }
        return false;
      }
      return true;
    });

    setSelectedFiles(prev => [...prev, ...validFiles]);

    const newPreviews = validFiles.map(file => URL.createObjectURL(file));
    setPreviews(prev => [...prev, ...newPreviews]);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    handleFiles(Array.from(e.target.files));
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setPreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(Array.from(e.dataTransfer.files));
    }
  };

  const toggleUploadZone = () => {
    if (!showUploadZone) {
      setShowUploadZone(true);
      // Automatically open browser file picker as well
      setTimeout(() => {
        fileInputRef.current?.click();
      }, 50);
    } else {
      setShowUploadZone(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && selectedFiles.length === 0) return;

    setUploading(true);
    let mediaData: Array<{ url: string; type: string; publicId: string }> = [];

    try {
      if (selectedFiles.length > 0) {
        const formData = new FormData();
        selectedFiles.forEach(file => {
          formData.append('files', file);
        });

        const uploadRes = await api.post('/api/media/upload', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        mediaData = uploadRes.data.data.media;
      }

      await createPostMutation.mutateAsync({
        content,
        visibility,
        language,
        media: mediaData,
      });
    } catch (err: any) {
      console.error(err);
      const msg = err.response?.data?.message || err.message;
      toast.error(isBn ? `সমস্যা: ${msg}` : `Error: ${msg}`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', duration: 0.5 }}
            className="w-full max-w-lg bg-white dark:bg-surface-900 border border-slate-200 dark:border-white/10 rounded-2xl shadow-xl relative overflow-hidden z-10 flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 dark:border-white/5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-bd-green-500" />
                <h3 className={`font-bold text-slate-800 dark:text-white text-base ${isBn ? 'font-bangla text-lg' : ''}`}>
                  {t('createPost')}
                </h3>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-full text-slate-400 dark:text-white/50 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-800 dark:hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Content Form */}
            <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-y-auto p-4 gap-4 scrollbar-none">
              {/* User Identity and settings */}
              <div className="flex items-center gap-3">
                {user?.avatar ? (
                  <img src={user.avatar} alt={user.name} className="w-10 h-10 rounded-full object-cover ring-2 ring-slate-100 dark:ring-white/10" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-bd-green-500 to-bd-green-700 flex items-center justify-center text-white text-sm font-bold ring-2 ring-slate-100 dark:ring-white/10">
                    {user?.name?.charAt(0)}
                  </div>
                )}
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-white text-sm font-bangla">{user?.name}</h4>
                  <div className="flex items-center gap-2 mt-1">
                    {/* Visibility Dropdown */}
                    <div className="relative">
                      <select
                        value={visibility}
                        onChange={(e) => setVisibility(e.target.value)}
                        className="bg-slate-100 dark:bg-surface-800 text-slate-600 dark:text-white/70 hover:text-slate-800 dark:hover:text-white text-[10px] font-semibold px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/5 focus:outline-none transition-colors appearance-none pr-6 font-bangla cursor-pointer"
                      >
                        <option value="public">🌍 {t('visibility.public')}</option>
                        <option value="friends">👥 {t('visibility.friends')}</option>
                        <option value="private">🔒 {t('visibility.private')}</option>
                      </select>
                      <Globe size={10} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 dark:text-white/40 pointer-events-none" />
                    </div>

                    {/* Language Dropdown */}
                    <div className="relative">
                      <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className="bg-slate-100 dark:bg-surface-800 text-slate-600 dark:text-white/70 hover:text-slate-800 dark:hover:text-white text-[10px] font-semibold px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/5 focus:outline-none transition-colors appearance-none pr-6 font-bangla cursor-pointer"
                      >
                        <option value="bn">🇧🇩 {t('language.bn')}</option>
                        <option value="en">🇬🇧 {t('language.en')}</option>
                      </select>
                      <Globe2 size={10} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 dark:text-white/40 pointer-events-none" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Text Input */}
              <div className="flex-1 min-h-[100px]">
                <textarea
                  ref={textareaRef}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={t('whatsOnMind')}
                  rows={3}
                  className={`w-full bg-transparent border-0 resize-none text-slate-800 dark:text-white placeholder:text-slate-400 dark:placeholder:text-white/30 text-sm focus:outline-none focus:ring-0 overflow-hidden ${isBn ? 'font-bangla' : ''}`}
                />
              </div>

              {/* Drag and Drop Zone */}
              {showUploadZone && previews.length === 0 && (
                <div className="relative">
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center gap-2.5 cursor-pointer transition-all select-none ${
                      isDragging
                        ? 'border-bd-green-500 bg-bd-green-50/10 dark:bg-bd-green-500/5 scale-[0.99]'
                        : 'border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 hover:border-bd-green-400 dark:hover:border-bd-green-500/30'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-green-50 dark:bg-bd-green-500/10 flex items-center justify-center text-bd-green-600 dark:text-bd-green-400">
                      <Image size={20} />
                    </div>
                    <div className="text-center">
                      <p className="text-xs font-semibold text-slate-700 dark:text-white/80 font-bangla">
                        {isBn ? 'ছবি বা ভিডিও যোগ করুন' : 'Add Photos/Videos'}
                      </p>
                      <p className="text-[10px] text-slate-400 dark:text-white/30 mt-0.5 font-bangla">
                        {isBn ? 'অথবা এখানে ড্র্যাগ করে ছেড়ে দিন' : 'or drag and drop here'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowUploadZone(false)}
                    className="absolute top-2 right-2 p-1 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-surface-800 dark:hover:bg-surface-700 text-slate-500 dark:text-white/60 hover:text-slate-800 dark:hover:text-white transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              {/* Media Preview Grid */}
              {previews.length > 0 && (
                <div className={`grid gap-2 ${previews.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  {previews.map((src, index) => {
                    const isVideo = selectedFiles[index]?.type.startsWith('video/');
                    return previews.length === 1 ? (
                      // Single Preview Layout (Uncropped aspect containment, with blurred background)
                      <div key={src} className="relative w-full max-h-[320px] bg-slate-100/30 dark:bg-black/25 flex items-center justify-center overflow-hidden rounded-xl border border-slate-200 dark:border-white/5 shadow-sm group">
                        {!isVideo && (
                          <img
                            src={src}
                            alt=""
                            className="absolute inset-0 w-full h-full object-cover filter blur-2xl opacity-40 dark:opacity-20 scale-110 pointer-events-none select-none"
                          />
                        )}
                        {isVideo ? (
                          <video src={src} className="relative max-h-[320px] max-w-full w-auto h-auto object-contain z-10" controls />
                        ) : (
                          <img src={src} alt="Upload preview" className="relative max-h-[320px] max-w-full w-auto h-auto object-contain z-10" />
                        )}
                        <button
                          type="button"
                          onClick={() => removeFile(index)}
                          className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors z-20"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      // Grid Layout for multiple previews
                      <div key={src} className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-white/5 group shadow-sm bg-slate-100 dark:bg-surface-800">
                        {isVideo ? (
                          <video src={src} className="w-full h-full object-cover" controls />
                        ) : (
                          <img src={src} alt="Upload preview" className="w-full h-full object-cover" />
                        )}
                        <button
                          type="button"
                          onClick={() => removeFile(index)}
                          className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors z-20"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Bottom Actions Row */}
              <div className="flex items-center justify-between border-t border-slate-100 dark:border-white/5 pt-3 mt-auto">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={toggleUploadZone}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold active:scale-95 transition-all ${
                      showUploadZone
                        ? 'bg-bd-green-50 dark:bg-bd-green-500/10 text-bd-green-600 dark:text-bd-green-400'
                        : 'text-bd-green-600 dark:text-bd-green-400 hover:bg-slate-50 dark:hover:bg-white/5'
                    }`}
                  >
                    <Image size={16} />
                    <span className={isBn ? 'font-bangla' : ''}>{t('photo')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleUploadZone}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold active:scale-95 transition-all ${
                      showUploadZone
                        ? 'bg-bd-red-50 dark:bg-bd-red-500/10 text-bd-red-600 dark:text-bd-red-400'
                        : 'text-bd-red-600 dark:text-bd-red-400 hover:bg-slate-50 dark:hover:bg-white/5'
                    }`}
                  >
                    <Video size={16} />
                    <span className={isBn ? 'font-bangla' : ''}>{t('video')}</span>
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    multiple
                    accept="image/*,video/*"
                    className="hidden"
                  />
                </div>

                <button
                  type="submit"
                  disabled={uploading || createPostMutation.isPending || (!content.trim() && selectedFiles.length === 0)}
                  className="btn-primary text-xs px-5 py-2.5 flex items-center gap-1.5"
                >
                  {(uploading || createPostMutation.isPending) && (
                    <Loader2 size={13} className="animate-spin" />
                  )}
                  <span className={isBn ? 'font-bangla' : ''}>
                    {uploading ? t('posting') : createPostMutation.isPending ? t('posting') : t('post')}
                  </span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
