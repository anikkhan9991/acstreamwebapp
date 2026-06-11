import React, { useEffect, useState, useRef } from 'react';
import { 
  Search, 
  Tv, 
  Star, 
  History, 
  Moon, 
  Sun, 
  Sparkles, 
  HelpCircle, 
  AlertCircle, 
  ChevronRight, 
  Radio, 
  RefreshCw 
} from 'lucide-react';
import { Channel } from './types';
import VideoPlayer from './components/VideoPlayer';
import Banner from './components/Banner';
import SlimSlider from './components/SlimSlider';

export default function App() {
  // Theme & Layout state
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('iptv_dark_mode');
    return saved !== 'false'; // Default to true (dark theme) for TV-Box lounge vibe
  });

  // Client data states
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Selection States
  const [activeChannel, setActiveChannel] = useState<Channel | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  
  // Local persistence states (Favorites & Play History)
  const [favorites, setFavorites] = useState<string[]>(() => {
    const saved = localStorage.getItem('iptv_favorites');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [recentChannelIds, setRecentChannelIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('iptv_recents');
    return saved ? JSON.parse(saved) : [];
  });

  // Fetch channels on mount
  const fetchChannels = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/channels');
      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }
      const result = await res.json();
      
      if (result.data && Array.isArray(result.data)) {
        setChannels(result.data);
        // Persist offline copy of data
        localStorage.setItem('cached_iptv_channels', JSON.stringify(result.data));
      } else {
        throw new Error("Invalid channel list format received from backend");
      }
    } catch (err: any) {
      console.warn("[IPTV Client] Fetching failed, retrieving cached assets...");
      const offlineCache = localStorage.getItem('cached_iptv_channels');
      if (offlineCache) {
        try {
          const cachedChannels = JSON.parse(offlineCache);
          setChannels(cachedChannels);
          console.log("[IPTV Client] Restored channels from offline localStorage cache!");
        } catch {
          setError("চ্যানেল ডাউনলোড ব্যর্থ হয়েছে এবং অফলাইন মেমরি খালি।");
        }
      } else {
        setError(err.message || "Failed to download channel streams.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChannels();
  }, []);

  // Sync favorites to localStorage
  useEffect(() => {
    localStorage.setItem('iptv_favorites', JSON.stringify(favorites));
  }, [favorites]);

  // Sync recents to localStorage
  useEffect(() => {
    localStorage.setItem('iptv_recents', JSON.stringify(recentChannelIds));
  }, [recentChannelIds]);

  // Handle Theme switching
  const toggleTheme = () => {
    setDarkMode(prev => {
      const next = !prev;
      localStorage.setItem('iptv_dark_mode', String(next));
      return next;
    });
  };

  // Channel Selection helper & history updater
  const handleSelectChannel = (channel: Channel) => {
    setActiveChannel(channel);
    
    // Update Playback history list
    setRecentChannelIds(prev => {
      const filtered = prev.filter(id => id !== channel.id);
      const updated = [channel.id, ...filtered].slice(0, 12); // Keep last 12
      return updated;
    });

    // Smooth scroll page back to the top player dock
    const playerElement = document.getElementById('video-screen-container');
    if (playerElement) {
      playerElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  // Toggle favorite ID list
  const toggleFavorite = (channelId: string, event: React.MouseEvent) => {
    event.stopPropagation(); // Avoid selecting the channel card
    setFavorites(prev => {
      if (prev.includes(channelId)) {
        return prev.filter(id => id !== channelId);
      } else {
        return [...prev, channelId];
      }
    });
  };

  // Helper arrays
  const favoriteChannels = channels.filter(ch => favorites.includes(ch.id));
  const recentChannels = channels.filter(ch => recentChannelIds.includes(ch.id));

  // Compute Categories from channels
  const sortedRawCategories = Array.from(new Set(channels.map(ch => ch.category))).sort((a: string, b: string) => {
    const isASports = a.toLowerCase().includes('sports') || a.toLowerCase().includes('খেলা');
    const isBSports = b.toLowerCase().includes('sports') || b.toLowerCase().includes('খেলা');
    if (isASports && !isBSports) return -1;
    if (!isASports && isBSports) return 1;
    return a.localeCompare(b);
  });
  const categoriesList = ['All', 'Favorites', 'Recents', ...sortedRawCategories];

  // Filter channels based on chosen category & search queries
  const filteredChannels = channels.filter(ch => {
    // 1. Filter by category tab
    if (selectedCategory === 'Favorites') {
      if (!favorites.includes(ch.id)) return false;
    } else if (selectedCategory === 'Recents') {
      if (!recentChannelIds.includes(ch.id)) return false;
    } else if (selectedCategory !== 'All') {
      if (ch.category !== selectedCategory) return false;
    }

    // 2. Filter by Search Query
    if (searchQuery.trim() !== '') {
      const term = searchQuery.toLowerCase();
      const matchName = ch.name.toLowerCase().includes(term);
      const matchCat = ch.category.toLowerCase().includes(term);
      return matchName || matchCat;
    }

    return true;
  });

  // Group channels by category for grouped list views on the main grid
  const groupedCategories = (() => {
    const groups: { [key: string]: Channel[] } = {};
    
    // If user is searching or has specified a single category, we just treat that selection as a single list group
    if (selectedCategory !== 'All' || searchQuery.trim() !== '') {
      if (filteredChannels.length > 0) {
        groups[selectedCategory === 'All' ? 'সার্চ ফলাফল (Search Results)' : selectedCategory] = filteredChannels;
      }
      return groups;
    }

    // Grouping everything
    channels.forEach(ch => {
      // Apply search query filters if any (redundant here but safe)
      if (!groups[ch.category]) {
        groups[ch.category] = [];
      }
      groups[ch.category].push(ch);
    });

    return groups;
  })();

  // Ordered list of grouped category names
  const categoryGroupNames = Object.keys(groupedCategories).sort((a: string, b: string) => {
    const isASports = a.toLowerCase().includes('sports') || a.toLowerCase().includes('খেলা');
    const isBSports = b.toLowerCase().includes('sports') || b.toLowerCase().includes('খেলা');
    if (isASports && !isBSports) return -1;
    if (!isASports && isBSports) return 1;
    return a.localeCompare(b);
  });

  return (
    <div className={`min-h-screen transition-colors duration-300 font-sans ${
      darkMode 
        ? 'bg-slate-950 text-slate-100' 
        : 'bg-slate-50 text-slate-900'
    }`}>
      
      {/* Absolute background visual glows */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-blue-600/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-1/3 right-1/4 w-[400px] h-[400px] bg-cyan-700/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Main Navigation Header */}
      <header className={`sticky top-0 z-50 transition-colors backdrop-blur-md border-b ${
        darkMode 
          ? 'bg-slate-950/80 border-slate-900/80' 
          : 'bg-white/85 border-slate-200/80'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Logo Brand Brand */}
          <div className="flex items-center gap-2.5">
            <div className="p-2 md:p-3 rounded-xl bg-gradient-to-tr from-blue-700 to-cyan-500 text-white shadow-md shadow-blue-500/20">
              <Tv className="w-6 h-6" />
            </div>
            <div>
              <span className="font-black text-lg md:text-2xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-cyan-500 dark:from-blue-400 dark:to-cyan-400">
                AC Stream
              </span>
              <span className="hidden sm:inline-block ml-2 px-2 py-1 text-xs font-black rounded-md bg-blue-500/10 text-blue-400 uppercase tracking-wide">
                HLS V1.0
              </span>
            </div>
          </div>

          {/* Interactive Navigation Control Bar */}
          <div className="flex items-center gap-3">
            {/* Quick Refresh Channels Button */}
            <button
              onClick={fetchChannels}
              disabled={loading}
              className={`p-2 rounded-xl transition-all border ${
                darkMode
                  ? 'bg-slate-900 hover:bg-slate-800 border-slate-800/80 text-slate-400 hover:text-white'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-600'
              }`}
              title="Refresh IPTV Channel stream lists"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            {/* Smooth Theme Mode Switch Button */}
            <button
              onClick={toggleTheme}
              className={`px-4 py-3 rounded-xl text-sm font-bold flex items-center gap-2 transition-all outline-none cursor-pointer border ${
                darkMode
                  ? 'bg-slate-900 hover:bg-slate-800 border-slate-800/80 text-blue-400'
                  : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              {darkMode ? (
                <>
                  <Sun className="w-4.5 h-4.5 text-amber-400" />
                  <span className="hidden sm:inline text-slate-200">ডে লাইট</span>
                </>
              ) : (
                <>
                  <Moon className="w-4.5 h-4.5 text-indigo-600" />
                  <span className="hidden sm:inline text-slate-850">নাইট মোড</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Body */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        
        {/* Dynamic Dual Grid Column Layout: Left side Player, Right side Highlight details */}
        <div id="top-content-row" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* TOP SIDE: Big Prominent Video Player (takes 8 cols on large screens, or full width on small) */}
          <div className="lg:col-span-12 space-y-4">
            <VideoPlayer channel={activeChannel} darkMode={darkMode} />
            
            {activeChannel && (
              <div className="flex items-center justify-between px-1">
                <span className="text-xs sm:text-base text-slate-400 font-mono flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping inline-block" />
                  খেলছে (Streaming): <strong className="text-blue-400 text-sm sm:text-lg font-black">{activeChannel.name}</strong> ({activeChannel.category})
                </span>
                <button
                  onClick={(e) => toggleFavorite(activeChannel.id, e)}
                  className={`flex items-center gap-1.5 text-xs sm:text-sm font-bold px-3 py-1.5 rounded-lg border transition-all ${
                    favorites.includes(activeChannel.id)
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 shadow-xs shadow-amber-500/5'
                      : 'bg-transparent border-slate-700/20 text-slate-400 hover:text-white'
                  }`}
                >
                  <Star className={`w-4 h-4 ${favorites.includes(activeChannel.id) ? 'fill-amber-400' : ''}`} />
                  {favorites.includes(activeChannel.id) ? 'পছন্দের তালিকায় আছে' : 'পছন্দের তালিকায় রাখুন'}
                </button>
              </div>
            )}

            {/* Premium Bottom Feature Slide/Banner directly below player */}
            <div className="pt-2">
              <SlimSlider />
            </div>
          </div>

          {/* Right Side Info Panel / Welcome Intro Banner (takes 4 cols on large screens) 
          <div className="lg:col-span-4 h-24 lg:h-auto min-h-full">
            <Banner 
              onPlayFeatured={handleSelectChannel} 
              featuredChannel={channels[0] || null} 
              darkMode={darkMode} 
            />
          </div>  */}
        </div>

        {/* Live Search & Filter Bar Section */}
        <div 
          id="search-filter-hub"
          className={`p-5 rounded-2xl border transition-colors ${
            darkMode 
              ? 'bg-slate-900 border-slate-800' 
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex flex-col md:flex-row items-center gap-4 justify-between">
            {/* Search Channel Field Input */}
            <div className="relative w-full md:max-w-md">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-slate-400">
                <Search className="w-5 h-5" />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="চ্যানেলের নাম বা বিভাগ দিয়ে খুজুন... (Search Channel...)"
                className={`w-full py-3.5 pl-12 pr-12 text-sm sm:text-base font-semibold rounded-xl outline-none border transition-all focus:ring-2 focus:ring-blue-500/20 ${
                  darkMode
                    ? 'bg-slate-950 border-slate-850 text-slate-100 placeholder-slate-500 focus:border-blue-500'
                    : 'bg-slate-50 border-slate-250 text-slate-950 placeholder-slate-400 focus:border-blue-600'
                }`}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 right-0 flex items-center pr-4 text-xs sm:text-sm font-black text-blue-500 hover:text-blue-400"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Total Results Counter Badge */}
            <div className="text-xs sm:text-base font-black text-slate-400 font-mono select-none">
              মোট চ্যানেল: <span className="text-blue-500 text-sm sm:text-lg">{filteredChannels.length}</span> টি
            </div>
          </div>

          {/* Horizontal Swiping Category Tabs Panel */}
          <div id="categories-panel" className="mt-5 border-t border-slate-500/10 pt-5">
            <h4 id="categories-header-label" className="text-xs sm:text-sm font-extrabold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <Radio className="w-4 h-4 text-blue-500 animate-pulse" />
              চ্যানেল ক্যাটাগরি (Select Category)
            </h4>
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-800">
              {categoriesList.map((category) => {
                const count = category === 'All' 
                  ? channels.length 
                  : category === 'Favorites'
                  ? favoriteChannels.length
                  : category === 'Recents'
                  ? recentChannels.length
                  : channels.filter(c => c.category === category).length;

                // Render only valid tabs
                if (category === 'Favorites' && count === 0) return null;
                if (category === 'Recents' && count === 0) return null;

                const isSelected = selectedCategory === category;

                return (
                  <button
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    className={`px-4.5 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap rounded-lg flex items-center gap-2 transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-blue-600 border-blue-500 text-white shadow-md shadow-blue-600/10'
                        : darkMode
                        ? 'bg-slate-950/50 border-slate-850 hover:bg-slate-950 text-slate-300 hover:text-white'
                        : 'bg-slate-50 border-slate-250 hover:bg-slate-100 text-slate-700 hover:text-slate-950'
                    }`}
                  >
                    {category === 'Favorites' && <Star className={`w-3.5 h-3.5 ${isSelected ? 'fill-white' : 'text-amber-500'}`} />}
                    {category === 'Recents' && <History className="w-3.5 h-3.5 text-cyan-400" />}
                    <span>
                      {category === 'All' ? 'সব চ্যানেল' : category === 'Favorites' ? 'পছন্দের তালিকা' : category === 'Recents' ? 'সম্প্রতিক চালিত' : category}
                    </span>
                    <span className={`text-[10px] sm:text-xs px-2 py-0.5 ml-1 rounded-full font-black ${
                      isSelected 
                        ? 'bg-white/20 text-white' 
                        : 'bg-slate-500/10 text-slate-400'
                    }`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Global Loading Spinner */}
        {loading && (
          <div className="py-20 flex flex-col items-center justify-center gap-2">
            <RefreshCw className="w-10 h-10 text-blue-500 animate-spin" />
            <p className="text-xs text-slate-400">লোকাল সার্ভার থেকে চ্যানেল ডাটাবেস লোড হচ্ছে...</p>
          </div>
        )}

        {/* Errors Block */}
        {error && !loading && channels.length === 0 && (
          <div className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-center max-w-lg mx-auto">
            <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
            <h4 className="font-bold text-white mb-2">সংযোগ স্থাপন সাময়িকভাবে ব্যর্থ!</h4>
            <p className="text-xs text-slate-400 mb-4">{error}</p>
            <button
              onClick={fetchChannels}
              className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-500"
            >
              পুনরায় চেষ্টা করুন (Retry Sync)
            </button>
          </div>
        )}

        {/* Zero Matches Block */}
        {!loading && filteredChannels.length === 0 && channels.length > 0 && (
          <div className={`p-10 rounded-2xl border text-center ${
            darkMode ? 'bg-slate-900/40 border-slate-800/80' : 'bg-white border-slate-200'
          }`}>
            <AlertCircle className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h4 className="font-bold mb-1">কোনো চ্যানেল খুঁজে পাওয়া যায়নি!</h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              দয়া করে সঠিক চ্যানেলের নাম দিয়ে পুনরায় সার্চ করুন অথবা ক্যাটাগরি প্যানেল পরিবর্তন করুন।
            </p>
          </div>
        )}

        {/* Main Channel List Grid Segment with Integrated Slider */}
        {!loading && filteredChannels.length > 0 && (
          <div id="channel-listings-container" className="space-y-8">
            {categoryGroupNames.map((categoryName, index) => {
              const categoryChannels = groupedCategories[categoryName];

              return (
                <div key={categoryName} className="space-y-3.5">
                  
                  {/* Category Section Row Title Header */}
                  <div className="flex items-center justify-between border-b border-slate-500/5 pb-2.5">
                    <h3 className="text-base sm:text-2xl font-black tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-cyan-400 flex items-center gap-2 uppercase font-sans">
                      <ChevronRight className="w-5 h-5 text-cyan-400" />
                      {categoryName}
                    </h3>
                    <span id="label-num-channels" className="text-xs sm:text-sm font-black text-slate-400">
                      মোট: {categoryChannels.length} টি
                    </span>
                  </div>

                  {/* Channel Cards Scrollable Row */}
                  <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-blue-600/30 scrollbar-track-transparent snap-x">
                    {categoryChannels.map((ch) => {
                      const isFavorite = favorites.includes(ch.id);
                      const isPlayingNow = activeChannel?.id === ch.id;

                      return (
                        <div
                          key={ch.id}
                          onClick={() => handleSelectChannel(ch)}
                          id={`card-${ch.id}`}
                          className={`relative group rounded-xl p-3.5 border transition-all duration-300 cursor-pointer overflow-hidden flex-shrink-0 w-[155px] sm:w-[210px] snap-start ${
                            isPlayingNow
                              ? 'bg-blue-600/10 border-blue-500 shadow-md shadow-blue-500/10 scale-95'
                              : darkMode
                              ? 'bg-slate-900/60 border-slate-850 hover:bg-slate-900 hover:border-slate-700/80 hover:-translate-y-0.5'
                              : 'bg-white border-slate-200 hover:bg-white hover:border-slate-350 hover:shadow-md hover:-translate-y-0.5'
                          }`}
                        >
                          {/* Channel Logo Image block */}
                          <div id="channel-logo-wrapper" className="relative aspect-video w-full rounded-lg overflow-hidden bg-white flex items-center justify-center p-2.5 border border-slate-700/5 shadow-inner">
                            <img
                              src={ch.logo}
                              alt={ch.name}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                // Dynamic placeholder generator for broken links
                                (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${encodeURIComponent(ch.name)}/200/200`;
                              }}
                              className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                            />
                            
                            {/* Overlay Playing Icon */}
                            {isPlayingNow && (
                              <div className="absolute inset-0 bg-blue-600/80 backdrop-blur-xs flex items-center justify-center text-white text-xs sm:text-sm font-bold font-sans">
                                <span className="animate-pulse flex items-center gap-1 uppercase tracking-wider text-[11px] sm:text-xs">
                                  <Radio className="w-4 h-4" />
                                  চলছে
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Channel Metadata Row */}
                          <div id="channel-card-meta" className="mt-3.5 space-y-1.5">
                            <h4 className={`text-xs sm:text-sm font-extrabold leading-snug font-sans truncate ${
                              isPlayingNow ? 'text-blue-500' : 'text-slate-100'
                            } ${
                              !darkMode && !isPlayingNow ? 'text-slate-800' : ''
                            }`}>
                              {ch.name}
                            </h4>
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wide truncate max-w-[100px]">
                                {ch.category}
                              </span>

                              {/* Favorite Bookmark Rating Star Button */}
                              <button
                                onClick={(e) => toggleFavorite(ch.id, e)}
                                className={`p-1 rounded transition-colors ${
                                  isFavorite 
                                    ? 'text-amber-400' 
                                    : 'text-slate-500 hover:text-slate-300'
                                }`}
                                title={isFavorite ? "Remove from Favorites" : "Bookmark Channel"}
                              >
                                <Star className={`w-4 h-4 ${isFavorite ? 'fill-amber-400' : ''}`} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* CRITICAL BENGALI SPEC: Placement of thin slider of 3 images after exactly 2 categories */}
                  {index === 1 && categoryGroupNames.length >= 2 && (
                    <div id="inline-break-slider" className="py-2.5">
                      <SlimSlider />
                    </div>
                  )}

                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Humble Footer */}
      <footer className={`border-t mt-12 py-6 text-center select-none text-[11px] font-mono tracking-wide ${
        darkMode 
          ? 'bg-slate-950 border-slate-900 text-slate-500' 
          : 'bg-slate-100 border-slate-200 text-slate-500'
      }`}>
        <p>&copy;2026 AC Stream developed by <b> Athorv Cloud </b> using free channels api</p>
      </footer>

    </div>
  );
}
