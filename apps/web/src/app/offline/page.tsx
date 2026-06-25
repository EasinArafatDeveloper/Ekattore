'use client';

import { WifiOff, RotateCw, AlertTriangle } from 'lucide-react';

export default function OfflinePage() {
  const handleRetry = () => {
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-surface-950 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background glow effects */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-bd-green-500/10 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-bd-red-500/5 rounded-full blur-3xl" />

      {/* Main card */}
      <div className="w-full max-w-md card p-8 text-center border-white/5 bg-surface-900 shadow-card-lg relative z-10 flex flex-col items-center gap-6 animate-scale-up">
        {/* Offline Icon Container */}
        <div className="w-20 h-20 rounded-full bg-surface-800 border border-white/10 flex items-center justify-center relative">
          <WifiOff className="text-bd-green-400 w-8 h-8" />
          <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-bd-red-500 flex items-center justify-center border-2 border-surface-900">
            <AlertTriangle className="text-white w-2.5 h-2.5" />
          </div>
        </div>

        {/* Title */}
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold font-bangla text-white flex items-center justify-center gap-2">
            <span>সংযোগ বিচ্ছিন্ন রয়েছে</span>
          </h1>
          <h2 className="text-lg font-semibold text-white/80">
            You are Offline
          </h2>
        </div>

        {/* Divider */}
        <div className="w-full h-px bg-white/5" />

        {/* Message */}
        <div className="flex flex-col gap-3 text-sm text-white/70 font-bangla leading-relaxed">
          <p>
            অনুগ্রহ করে আপনার ইন্টারনেট সংযোগটি পরীক্ষা করে পুনরায় চেষ্টা করুন।
          </p>
          <p className="text-white/50 font-sans text-xs">
            Please check your internet connection or Wi-Fi network and try again.
          </p>
        </div>

        {/* CTA Button */}
        <button
          onClick={handleRetry}
          className="btn-primary text-xs w-full py-3.5 flex items-center justify-center gap-2"
        >
          <RotateCw size={14} className="hover:rotate-45 transition-transform" />
          <span className="font-bangla">পুনরায় চেষ্টা করুন (Retry)</span>
        </button>
      </div>
    </div>
  );
}
