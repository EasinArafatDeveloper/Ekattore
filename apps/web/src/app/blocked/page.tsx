'use client';

import { ShieldAlert, Globe, HelpCircle } from 'lucide-react';

export default function BlockedPage() {
  return (
    <div className="min-h-screen bg-surface-950 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background glow effects */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-bd-red-650/10 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-bd-green-650/10 rounded-full blur-3xl" />

      {/* Main card */}
      <div className="w-full max-w-md card p-8 text-center border-bd-red-500/20 bg-surface-900 shadow-card-lg relative z-10 flex flex-col items-center gap-6 animate-scale-up">
        {/* Large Bangladesh Flag Theme Shield icon */}
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-bd-green-500 to-bd-green-700 flex items-center justify-center relative shadow-glow-green">
          <div className="w-10 h-10 rounded-full bg-bd-red-500 flex items-center justify-center animate-pulse">
            <ShieldAlert className="text-white w-5 h-5" />
          </div>
        </div>

        {/* Title */}
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold font-bangla text-white flex items-center justify-center gap-2">
            <span>🇧🇩 একাত্তর শুধুমাত্র বাংলাদেশের জন্য</span>
          </h1>
          <h2 className="text-lg font-semibold text-white/80">
            Ekattore is only for Bangladesh
          </h2>
        </div>

        {/* Divider */}
        <div className="w-full h-px bg-white/5" />

        {/* Message */}
        <div className="flex flex-col gap-4 text-sm text-white/70 font-bangla leading-relaxed">
          <p>
            এই প্ল্যাটফর্মটি শুধুমাত্র বাংলাদেশের অভ্যন্তরীণ নাগরিক ও ব্যবহারকারীদের জন্য তৈরি করা হয়েছে।
          </p>
          <p className="text-white/60 font-sans text-xs">
            This social network is exclusively built and restricted for the citizens of Bangladesh. Your location appears to be outside Bangladesh.
          </p>
        </div>

        {/* Callout note */}
        <div className="w-full p-4 rounded-xl bg-bd-red-500/5 border border-bd-red-500/15 flex gap-3 text-left">
          <Globe className="w-5 h-5 text-bd-red-400 shrink-0 mt-0.5" />
          <div className="flex flex-col gap-1 text-xs">
            <span className="font-semibold text-white font-bangla">ভিপিএন (VPN) নোটিশ:</span>
            <span className="text-white/50 font-bangla">
              আপনি যদি কোনো প্রক্সি বা ভিপিএন ব্যবহার করে থাকেন, তবে অনুগ্রহ করে তা বন্ধ করে আবার চেষ্টা করুন।
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
