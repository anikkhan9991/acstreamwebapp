import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Tv, Activity, Flame } from 'lucide-react';

// Import the generated widescreen slide assets
import techBanner from '../assets/images/iptv_banner_tech_1781184308251.jpg';
import cinematicBanner from '../assets/images/iptv_banner_cinematic_1781184327655.jpg';
import sportsBanner from '../assets/images/iptv_banner_sports_1781184343708.jpg';

export default function SlimSlider() {
  const [currentIndex, setCurrentIndex] = useState(0);

  const slides = [
    {
      img: techBanner,
      title: "স্মার্ট টিভি ডেকোডার প্রযুক্তি",
      subtitle: "Ultra-low latency HLS feeds with smart cache buffering",
      badge: "LIVE PIPELINE",
      icon: <Tv className="w-3.5 h-3.5 text-blue-400" />
    },
    {
      img: cinematicBanner,
      title: "সিনেমাটিক অমবিয়েন্ট প্রিভিউ মোড",
      subtitle: "Immersive home theater lounge with high-dynamic backlighting",
      badge: "THEATER",
      icon: <Activity className="w-3.5 h-3.5 text-cyan-400" />
    },
    {
      img: sportsBanner,
      title: "লাইভ স্পোর্টস ও গ্লোবাল ব্রডকাস্টিং",
      subtitle: "Never miss high-octane sporting events and news updates",
      badge: "HIGH BANDWIDTH",
      icon: <Flame className="w-3.5 h-3.5 text-rose-500 animate-pulse" />
    }
  ];

  // Auto-slide effect every 5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex(prevIndex => (prevIndex + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const handlePrev = () => {
    setCurrentIndex(prev => (prev === 0 ? slides.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex(prev => (prev + 1) % slides.length);
  };

  return (
    <div id="thin-banner-slider" className="relative w-full rounded-xl overflow-hidden h-36 sm:h-44 md:h-52 border border-slate-800 shadow-md transition-all duration-300 select-none">
      {/* Active Slide Image */}
      <div className="absolute inset-0 w-full h-full">
        {slides.map((slide, idx) => (
          <div
            key={idx}
            className={`absolute inset-0 w-full h-full transition-opacity duration-1000 ease-in-out ${
              idx === currentIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'
            }`}
          >
            {/* The Background Widescreen Image */}
            <img
              src={slide.img}
              alt={slide.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover brightness-[0.45]"
            />
            
            {/* Soft Ambient Overlay (Black to Deep Blue Gradient) */}
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/50 to-transparent" />

            {/* Content Layer */}
            <div className="absolute inset-0 flex flex-col justify-center px-6 sm:px-12 md:px-16 text-white font-sans">
              <div className="flex items-center gap-1.5 mb-1.5">
                <span className="flex items-center gap-1 px-2 py-0.5 bg-blue-600/30 text-blue-300 text-[10px] font-bold rounded border border-blue-500/30 font-mono tracking-wider">
                  {slide.icon}
                  {slide.badge}
                </span>
              </div>
              <h3 className="text-base sm:text-lg md:text-xl font-bold tracking-tight text-white drop-shadow-md">
                {slide.title}
              </h3>
              <p className="text-xs sm:text-xs text-slate-300 mt-1 max-w-sm sm:max-w-md line-clamp-1 opacity-80 font-mono">
                {slide.subtitle}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Manual Left/Right Chevrons (z-index 20 to sit above slides) */}
      <button
        onClick={handlePrev}
        className="absolute left-2 top-1/2 -translate-y-1/2 z-20 p-1.5 rounded-full bg-black/40 hover:bg-black/80 text-white/70 hover:text-white transition-colors border border-white/5 cursor-pointer backdrop-blur-xs"
        aria-label="Previous Slide"
      >
        <ChevronLeft className="w-4 h-4 sm:w-5 h-5" />
      </button>

      <button
        onClick={handleNext}
        className="absolute right-2 top-1/2 -translate-y-1/2 z-20 p-1.5 rounded-full bg-black/40 hover:bg-black/80 text-white/70 hover:text-white transition-colors border border-white/5 cursor-pointer backdrop-blur-xs"
        aria-label="Next Slide"
      >
        <ChevronRight className="w-4 h-4 sm:w-5 h-5" />
      </button>

      {/* Slide Index Dot Indicators */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-25 flex items-center gap-1.5 bg-black/20 backdrop-blur-xs px-2 py-1 rounded-full">
        {slides.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setCurrentIndex(idx)}
            className={`w-1.5 h-1.5 rounded-full transition-all cursor-pointer ${
              idx === currentIndex 
                ? 'bg-blue-400 w-3' 
                : 'bg-white/40 hover:bg-white/70'
            }`}
            aria-label={`Go to slide ${idx + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
