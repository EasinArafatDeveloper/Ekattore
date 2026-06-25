'use client';

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';
import { useTranslations } from 'next-intl';
import { X } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
});

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const { user, token } = useAuthStore();
  const params = useParams();
  const router = useRouter();
  const locale = (params?.locale as string) || 'bn';
  
  const tNotif = useTranslations('notifications');
  const tPost = useTranslations('post');

  // Track translations in refs to avoid stale closures in socket callbacks
  const tNotifRef = useRef(tNotif);
  const tPostRef = useRef(tPost);

  useEffect(() => {
    tNotifRef.current = tNotif;
    tPostRef.current = tPost;
  }, [tNotif, tPost]);

  useEffect(() => {
    if (!user || !token) return;

    const socket = io(
      process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001',
      {
        auth: { token },
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      }
    );

    socket.on('connect', () => {
      setIsConnected(true);
      socket.emit('authenticate', { userId: user.id });
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('notification', (notif: any) => {
      // Show real-time Facebook-style custom toast in bottom-left corner
      toast.custom(
        (tId) => (
          <div
            onClick={() => {
              toast.dismiss(tId.id);
              if (notif.referenceModel === 'Post' && notif.referenceId) {
                router.push(`/${locale}/notifications?postId=${notif.referenceId}`);
              } else if (
                notif.type === 'follow' ||
                notif.type === 'friend_accepted' ||
                notif.type === 'friend_declined'
              ) {
                router.push(`/${locale}/profile/${notif.sender?.username}`);
              } else {
                router.push(`/${locale}/notifications`);
              }
            }}
            className={`${
              tId.visible ? 'animate-scale-up' : 'animate-fade-out'
            } max-w-sm w-full bg-slate-900/95 dark:bg-surface-850/95 backdrop-blur-md border border-white/10 text-white rounded-2xl p-4 shadow-2xl flex flex-col gap-2 relative pointer-events-auto cursor-pointer hover:bg-slate-905 dark:hover:bg-surface-800 transition-colors`}
            style={{ minWidth: '320px' }}
          >
            {/* Header info */}
            <div className="flex justify-between items-center text-[10px] text-white/40 uppercase tracking-wider font-semibold">
              <span className="font-bangla">{tNotifRef.current('title')}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toast.dismiss(tId.id);
                }}
                className="p-1 rounded-full hover:bg-white/5 text-white/50 hover:text-white transition-colors"
              >
                <X size={12} />
              </button>
            </div>

            {/* Notification content body */}
            <div className="flex gap-3 items-center">
              {/* Sender Avatar with type icon overlay */}
              <div className="relative shrink-0">
                {notif.sender?.avatar ? (
                  <img
                    src={notif.sender.avatar}
                    alt={notif.sender.name}
                    className="w-12 h-12 rounded-full object-cover ring-1 ring-white/15"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-bd-green-500 to-bd-green-700 flex items-center justify-center text-white font-bold ring-1 ring-white/15 text-sm">
                    {notif.sender?.name?.charAt(0) || '?'}
                  </div>
                )}
                
                {/* Overlay Badge icon */}
                <div className="absolute -bottom-1 -right-1 w-5.5 h-5.5 rounded-full border border-slate-900 dark:border-surface-850 flex items-center justify-center shadow bg-slate-900 text-xs">
                  {notif.type === 'like_post' || notif.type === 'like_comment' ? (
                    '👍'
                  ) : notif.type === 'comment' || notif.type === 'reply' ? (
                    '💬'
                  ) : notif.type === 'friend_request' || notif.type === 'friend_accepted' || notif.type === 'friend_declined' || notif.type === 'follow' ? (
                    '👤'
                  ) : (
                    '🔔'
                  )}
                </div>
              </div>

              {/* Text Area */}
              <div className="flex-1 flex flex-col gap-0.5 min-w-0 text-xs">
                <div className="text-white/90 leading-tight">
                  <span className="font-bold text-white mr-1 font-bangla">
                    {notif.sender?.name || 'Someone'}
                  </span>
                  <span className="font-bangla">{tNotifRef.current(notif.type) || 'sent an update'}</span>
                </div>
                <span className="text-[10px] text-bd-green-400 font-semibold mt-0.5 font-bangla">
                  {tPostRef.current('just_now')}
                </span>
              </div>

              {/* Blue dot indicator */}
              <div className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
            </div>
          </div>
        ),
        { position: 'bottom-left', duration: 6000 }
      );
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user, token]);

  return (
    <SocketContext.Provider
      value={{ socket: socketRef.current, isConnected }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
