'use client';

import { useParams } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { LeftSidebar } from '@/components/layout/LeftSidebar';
import { RightSidebar } from '@/components/layout/RightSidebar';
import { useAuthStore } from '@/store/authStore';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function FeedLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore();
  const params = useParams();
  const router = useRouter();
  const locale = params.locale as string;

  useEffect(() => {
    if (!isAuthenticated) {
      router.push(`/${locale}/login`);
    }
  }, [isAuthenticated, locale, router]);

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-surface-900">
      <Navbar />
      <div className="max-w-[1280px] mx-auto px-4 pt-14">
        <div className="flex gap-5 py-5 items-start">

          {/* Left Sidebar — fixed width */}
          <aside className="w-[260px] shrink-0 hidden lg:block">
            <div className="sticky top-[72px]">
              <LeftSidebar />
            </div>
          </aside>

          {/* Main Content — flexible */}
          <main className="flex-1 min-w-0 max-w-[620px]">
            {children}
          </main>

          {/* Right Sidebar — fixed width */}
          <aside className="w-[280px] shrink-0 hidden xl:block">
            <div className="sticky top-[72px]">
              <RightSidebar />
            </div>
          </aside>

        </div>
      </div>
    </div>
  );
}
