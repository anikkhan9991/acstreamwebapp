import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { Play, Pause, Volume2, VolumeX, Maximize, PlayCircle, Radio, RotateCcw, Monitor, RefreshCw, Shield, Server } from 'lucide-react';
import { Channel, PlaybackState } from '../types';

interface VideoPlayerProps {
  channel: Channel | null;
  darkMode: boolean;
}

export default function VideoPlayer({ channel, darkMode }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [playbackState, setPlaybackState] = useState<PlaybackState>('idle');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(0.8);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [aspectRatio, setAspectRatio] = useState<'fill' | 'fit' | 'stretch' | 'classic'>('fit');
  const [ambientGlow, setAmbientGlow] = useState<boolean>(true);
  const [useProxy, setUseProxy] = useState<boolean>(false);
  const [retryCount, setRetryCount] = useState<number>(0);
  const [errorDetails, setErrorDetails] = useState<string>('');

  useEffect(() => {
    if (!channel) {
      setPlaybackState('idle');
      return;
    }

    setPlaybackState('loading');
    setErrorDetails('');
    setIsPlaying(false);

    const video = videoRef.current;
    if (!video) return;

    // Clean up existing HLS instance
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    // Custom headers or standard streaming config
    const hlsConfig = {
      enableWorker: true,
      maxMaxBufferLength: 30,
      lowLatencyMode: true,
      backBufferLength: 90
    };

    const streamUrl = useProxy 
      ? `/api/proxy?url=${encodeURIComponent(channel.url)}` 
      : channel.url;

    if (Hls.isSupported()) {
      const hls = new Hls(hlsConfig);
      hlsRef.current = hls;
      hls.loadSource(streamUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play()
          .then(() => {
            setIsPlaying(true);
            setPlaybackState('playing');
          })
          .catch((err) => {
            console.warn("Autoplay was blocked:", err);
            // Wait for user interaction
            setIsPlaying(false);
            setPlaybackState('playing'); // Loaded but paused
          });
      });

      hls.on(Hls.Events.ERROR, (event, data) => {
        const errorType = data.type;
        const errorDetailsStr = `Network Error details: ${data.details} (${data.fatal ? 'Fatal' : 'Non-Fatal'})`;
        console.error("[HLS.js Direct Error]", event, data);

        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls.startLoad();
              setErrorDetails("নেটওয়ার্ক ত্রুটি: স্ট্রিম লোড হতে পারছে না (Network Issue)");
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              setErrorDetails("মিডিয়া ডিকোড ত্রুটি: স্ট্রিম ডিকোড পুনরায় চেষ্টা করা হচ্ছে (Media Decode Issue)");
              break;
            default:
              setPlaybackState('error');
              setErrorDetails("অসমর্থিত চ্যানেলের লিংক বা CORS পলিসি ব্লক (Unsupported stream or CORS block)");
              break;
          }
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Native capability (Safari)
      video.src = streamUrl;
      video.addEventListener('loadedmetadata', () => {
        video.play()
          .then(() => {
            setIsPlaying(true);
            setPlaybackState('playing');
          })
          .catch(() => {
            setIsPlaying(false);
            setPlaybackState('playing');
          });
      });

      video.addEventListener('error', () => {
        setPlaybackState('error');
        setErrorDetails("অ্যাপল নেটিভ প্লেয়ার ত্রুটি: সরাসরি স্ট্রিম লোড করা যাচ্ছে না।");
      });
    } else {
      setPlaybackState('error');
      setErrorDetails("আপনার ব্রাউজারে HLS ডিকোডিং সাপোর্ট নেই। Please use Chrome/Edge/Firefox.");
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [channel, retryCount, useProxy]);

  // Handle Play/Pause
  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
    } else {
      video.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  // Volume Adjustment
  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = parseFloat(e.target.value);
    setVolume(vol);
    const video = videoRef.current;
    if (video) {
      video.volume = vol;
      video.muted = vol === 0;
      setIsMuted(vol === 0);
    }
  };

  // Toggle Mute
  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    video.muted = nextMute;
  };

  // Fullscreen support
  const toggleFullscreen = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.requestFullscreen) {
      video.requestFullscreen();
    } else if ((video as any).webkitRequestFullscreen) {
      (video as any).webkitRequestFullscreen();
    }
  };

  // Handle stream restart/retry
  const handleRetry = () => {
    setRetryCount(prev => prev + 1);
  };

  // Map aspect ratio class
  const getAspectRatioClass = () => {
    switch (aspectRatio) {
      case 'fill': return 'w-full h-full object-fill';
      case 'stretch': return 'w-full h-full object-cover scale-x-110';
      case 'classic': return 'max-w-2xl mx-auto aspect-4/3 w-auto h-full object-contain';
      case 'fit':
      default: return 'w-full h-full object-contain';
    }
  };

  return (
    <div id="video-wrapper" className="relative flex flex-col w-full">
      {/* Video Outer Ambient Container with Soft Blue Reflection */}
      <div 
        id="video-screen-container"
        className={`relative w-full rounded-2xl overflow-hidden transition-all duration-500 border overflow-hidden ${
          darkMode 
            ? 'bg-slate-950 border-slate-800' 
            : 'bg-black border-slate-300'
        } ${
          ambientGlow && playbackState === 'playing'
            ? 'shadow-[0_0_50px_-15px_rgba(37,99,235,0.4)]'
            : 'shadow-md'
        }`}
        style={{ aspectRatio: '16/9' }}
      >
        {!channel ? (
          /* Ready Screen Prompt */
          <div id="no-channel-prompt" className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center select-none bg-radial from-slate-900 to-black text-slate-200">
            <PlayCircle id="play-empty-icon" className="w-24 h-24 text-blue-500 animate-pulse mb-4 opacity-80" />
            <h3 id="app-title-bengali" className="text-3xl sm:text-4xl font-black tracking-tight text-white mb-2.5 leading-relaxed font-sans">
              AC Stream লাইভ প্লেয়ার
            </h3>
            <p id="app-welcome-english" className="text-lg sm:text-xl font-extrabold text-blue-400 max-w-md mx-auto mb-1.5">
              Select any live stream below to start playback!
            </p>
            <p id="app-welcome-bengali" className="text-sm sm:text-base text-slate-350 max-w-lg mx-auto leading-relaxed font-semibold">
              নিচের ক্যাটাগরি তালিকা থেকে যেকোনো চ্যানেলে ক্লিক করে সরাসরি সম্প্রচার উপভোগ করুন।
            </p>
          </div>
        ) : (
          /* Live Video Element */
          <div id="live-video-viewport" className="relative w-full h-full flex items-center justify-center bg-black">
            <video
              ref={videoRef}
              id="acstream-html5-video"
              className={`transition-all duration-300 ${getAspectRatioClass()}`}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
            />

            {/* Live Indicator Watermark at Top Right */}
            <div id="live-banner-overlay" className="absolute top-4 right-4 z-10 flex items-center gap-2 bg-rose-600 text-white font-mono text-[10px] font-bold px-2 py-1 rounded shadow-md tracking-wider uppercase animate-pulse select-none">
              <span className="w-1.5 h-1.5 rounded-full bg-white block" />
              Live
            </div>

            {/* Currently Playing Channel Floating Banner */}
            <div id="float-channel-info" className="absolute top-4 left-4 z-10 flex items-center gap-2 bg-black/70 backdrop-blur-md border border-white/10 text-white px-3 py-1.5 rounded-lg text-xs font-medium max-w-xs transition-opacity hover:opacity-10 opacity-90">
              <img 
                src={channel.logo} 
                alt={channel.name}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${encodeURIComponent(channel.name)}/100/100`;
                }}
                className="w-5 h-5 rounded object-contain bg-white/10" 
              />
              <span className="truncate max-w-[120px] font-sans">{channel.name}</span>
            </div>

            {/* Video State Overlay Cover (Loading, Muted, Errors) */}
            {playbackState === 'loading' && (
              <div id="loading-overlay" className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center text-white z-20">
                <RefreshCw className="w-12 h-12 text-blue-400 animate-spin mb-3" />
                <span className="text-sm font-sans tracking-wide">লাইভ স্ট্রিম সংযোগ করা হচ্ছে...</span>
                <span className="text-[11px] text-slate-400 font-mono tracking-wider mt-1">Establishing Secure HLS Connection...</span>
              </div>
            )}

            {playbackState === 'error' && (
              <div id="error-overlay" className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center text-center p-4 text-white z-20 overflow-y-auto">
                <div className="p-3 rounded-full bg-rose-900/40 border border-rose-500/20 mb-2 animate-bounce">
                  <Radio className="w-8 h-8 text-rose-500" />
                </div>
                <h4 className="text-lg font-extrabold text-rose-400 mb-1">দুঃখিত! স্ট্রিমটি প্লে করা যাচ্ছে না</h4>
                <p className="text-sm text-slate-300 max-w-lg mx-auto leading-relaxed mb-3">
                  {errorDetails || "চ্যানেল লিংকটি অস্থায়ী অফলাইন অথবা ব্রাউজারের CORS নিরাপত্তা বিধি দ্বারা অবরুদ্ধ করা হয়েছে।"}
                </p>
                
                {!useProxy ? (
                  <div className="my-2 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 max-w-md mx-auto shadow-inner animate-pulse">
                    <p className="text-xs text-emerald-400 font-bold mb-2">
                      💡 সমাধান: নিচের "CORS Bypass" বাটনটি দিয়ে প্রক্সি অন করুন!
                    </p>
                    <button
                      onClick={() => setUseProxy(true)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold rounded-lg shadow-md transition-all uppercase tracking-wider"
                    >
                      CORS Bypass অন করুন (Turn ON)
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-emerald-400 font-semibold mb-2">
                     CORS Bypass প্রক্সি দিয়ে পুনরায় চেষ্টা করুন বা অন্য প্লেয়ারে ক্লিক করুন।
                  </p>
                )}

                <div className="flex gap-2 justify-center mt-2 flex-wrap">
                  <button
                    onClick={handleRetry}
                    className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-xs text-white font-medium rounded-lg transition-colors shadow-lg cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    পুনরায় চেষ্টা করুন (Retry)
                  </button>
                  <div className="px-3 py-2 bg-slate-800 text-slate-400 text-xs font-mono rounded-lg border border-slate-700 select-all">
                    URL: {channel.url.length > 20 ? channel.url.slice(0, 20) + '...' : channel.url}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Video Control Bar & Aspect Ratio Switcher */}
      {channel && (
        <div 
          id="custom-playback-dock"
          className={`flex items-center justify-between gap-2.5 md:gap-4 mt-4 p-3.5 rounded-2xl border transition-colors overflow-x-auto scrollbar-none whitespace-nowrap min-w-0 ${
            darkMode 
              ? 'bg-slate-900 border-slate-800 text-slate-300' 
              : 'bg-white border-slate-200 text-slate-700'
          }`}
        >
          {/* Main Action Buttons */}
          <div id="player-main-actions" className="flex items-center gap-2 shrink-0">
            <button
              onClick={togglePlay}
              disabled={playbackState === 'error'}
              className={`p-3 rounded-xl transition-colors cursor-pointer ${
                isPlaying 
                  ? 'bg-rose-500/10 text-rose-500 hover:bg-rose-500/20' 
                  : 'bg-blue-600 text-white hover:bg-blue-700 shadow-md shadow-blue-500/10'
              }`}
              title={isPlaying ? "Pause Stream" : "Play Stream"}
            >
              {isPlaying ? <Pause className="w-4.5 h-4.5" /> : <Play className="w-4.5 h-4.5" />}
            </button>

            <button
              onClick={handleRetry}
              className="p-3 rounded-xl border border-slate-700/10 hover:bg-slate-805/10 transition-colors cursor-pointer"
              title="Refresh Stream Connection"
            >
              <RotateCcw className="w-4.5 h-4.5" />
            </button>
          </div>

          {/* Volume Control Sliders */}
          <div id="player-volume-panel" className="flex items-center gap-1.5 shrink-0 max-w-[80px] sm:max-w-[140px] select-none">
            <button
              onClick={toggleMute}
              className="p-1.5 rounded hover:bg-slate-500/10 transition-colors cursor-pointer"
            >
              {isMuted || volume === 0 ? <VolumeX className="w-4.5 h-4.5 text-rose-400" /> : <Volume2 className="w-4.5 h-4.5 text-blue-500" />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              className="w-full h-1.5 bg-slate-700/20 rounded-lg appearance-none cursor-pointer accent-blue-600 focus:outline-none"
            />
          </div>

          {/* TV Aspect & Ambient Layout Utilities */}
          <div id="player-screen-layout-utilities" className="flex items-center gap-2 md:gap-3 shrink-0 min-w-0">
            {/* CORS Bypass Server Proxy Toggle */}
            <button
              onClick={() => setUseProxy(!useProxy)}
              className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-black flex items-center gap-2 transition-all border shrink-0 cursor-pointer ${
                useProxy 
                  ? 'bg-emerald-600/15 border-emerald-550/45 text-emerald-400' 
                  : 'bg-slate-500/10 border-slate-700/15 text-slate-400 hover:text-slate-200'
              }`}
              title="Toggle CORS Bypass Proxy"
            >
              <Server className="w-4.5 h-4.5" />
              <span>CORS: {useProxy ? "ON" : "OFF"}</span>
            </button>

            {/* Aspect Ratio Sizers */}
            <div className="flex items-center border border-slate-700/10 rounded-xl overflow-hidden p-0.5 bg-slate-500/5 bg-[rgba(100,116,139,0.05)] shrink-0">
              {(['fit', 'fill', 'stretch', 'classic'] as const).map((ratio) => (
                <button
                  key={ratio}
                  onClick={() => setAspectRatio(ratio)}
                  className={`px-2.5 py-1 text-xs font-black font-mono tracking-wider capitalize rounded-lg transition-all cursor-pointer ${
                    aspectRatio === ratio
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-200'
                  }`}
                  title={`Change aspect ratio to ${ratio}`}
                >
                  {ratio}
                </button>
              ))}
            </div>

            {/* Ambient Backlight Glow Toggle */}
            <button
              onClick={() => setAmbientGlow(!ambientGlow)}
              className={`p-2 rounded-xl text-xs sm:text-sm font-black flex items-center gap-1.5 transition-all border shrink-0 cursor-pointer ${
                ambientGlow 
                  ? 'bg-blue-600/15 border-blue-500/30 text-blue-400 shadow-sm shadow-blue-500/5' 
                  : 'bg-transparent border-slate-700/20 text-slate-500 hover:text-slate-200'
              }`}
            >
              <Monitor className="w-4.5 h-4.5" />
              <span className="hidden sm:inline">Glow</span>
            </button>

            {/* System Fullscreen */}
            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-xl border border-slate-700/10 hover:bg-slate-500/10 transition-colors text-slate-400 hover:text-blue-400 shrink-0 cursor-pointer animate-none"
              title="Fullscreen Player View"
            >
              <Maximize className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
