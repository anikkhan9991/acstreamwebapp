import React from 'react';
import { Play, Sparkles, Tv, HelpCircle, HardDrive } from 'lucide-react';
import { Channel } from '../types';

interface BannerProps {
  onPlayFeatured: (channel: Channel) => void;
  featuredChannel: Channel | null;
  darkMode: boolean;
}

export default function Banner({ onPlayFeatured, featuredChannel, darkMode }: BannerProps) {
  return (
    <div 
      id="hero-banner-section" 
      className={`relative w-full rounded-2xl p-6 md:p-8 overflow-hidden transition-all duration-300 ${
        darkMode 
          ? 'bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950/40 text-white border border-slate-800' 
          : 'bg-gradient-to-r from-slate-900 via-blue-900 to-slate-800 text-white shadow-lg border border-blue-800/10'
      }`}
    >
      {/* Decorative modern grid overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b12_1px,transparent_1px),linear-gradient(to_bottom,#1e293b12_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none" />
      
      {/* Absolute glow balls */}
      <div className="absolute right-0 top-0 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute left-1/3 bottom-0 w-48 h-48 bg-cyan-500/5 rounded-full blur-2xl pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        {/* Left text column */}
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-500/20 text-blue-300 text-xs font-semibold rounded-full border border-blue-500/30 mb-4 tracking-wide uppercase">
            <Sparkles className="w-3 h-3 text-cyan-400" />
            স্মার্ট অনলাইন টিভি বক্স (Smart IPTV Player)
          </div>
          
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight font-sans text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-blue-300 leading-tight">
            যেকোনো সময়, যেকোনো স্থান থেকে লাইভ স্ট্রিমিং!
          </h1>
          
          <p className="mt-2 text-sm text-slate-300 max-w-lg leading-relaxed font-sans">
            আপনার পছন্দের বাংলাদেশি ও আন্তর্জাতিক টিভি চ্যানেলগুলো লাইভ ওয়াচ করতে এই উন্নত অনলাইন স্মার্ট ভিডিও প্লেয়ার ব্যবহার করুন। কাস্টম সার্চ, ক্যাটাগরি ফিল্টার এবং ফেভারিট বুকমার্কিং সহ পান সেরা অভিজ্ঞতা।
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {featuredChannel && (
              <button
                onClick={() => onPlayFeatured(featuredChannel)}
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs rounded-xl shadow-lg shadow-blue-600/20 transition-all active:scale-95 border border-blue-400/20"
              >
                <Play className="fill-white w-3.5 h-3.5" />
                <span>ফিচারড চ্যানেল চালান ({featuredChannel.name})</span>
              </button>
            )}
            
            <a 
              href="#categories-panel" 
              className="inline-flex items-center gap-1.5 px-4.5 py-2.5 bg-slate-800/60 hover:bg-slate-800 border border-slate-700/50 text-xs font-medium text-slate-200 rounded-xl transition-all"
            >
              <Tv className="w-3.5 h-3.5 text-blue-400" />
              <span>চ্যানেল তালিকা দেখুন</span>
            </a>
          </div>
        </div>

        {/* Right TV-Box Stats Column */}
        <div className="hidden lg:flex flex-col gap-3 min-w-[240px] bg-black/40 backdrop-blur-md p-4.5 rounded-xl border border-white/5 shadow-inner">
          <span className="text-[10px] text-slate-400 uppercase tracking-widest font-mono font-bold border-b border-white/5 pb-1 select-none">
            TVBox Systems
          </span>
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-slate-300 font-sans flex items-center gap-1">
              <HardDrive className="w-3.5 h-3.5 text-blue-400" />
              লোকাল ক্যাশিং:
            </span>
            <span className="text-xs font-bold text-blue-400">সক্রিয় (Active)</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-slate-300 font-sans flex items-center gap-1">
              <Tv className="w-3.5 h-3.5 text-blue-400" />
              ডিকোডিং মোড:
            </span>
            <span className="text-xs font-mono font-semibold text-cyan-400">HLS.JS Engine</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-slate-300 font-sans flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5 text-blue-400" />
              নাইট ভিউইং:
            </span>
            <span className="text-xs font-bold text-blue-400">ইনস্ট্যান্ট</span>
          </div>
        </div>
      </div>
    </div>
  );
}
