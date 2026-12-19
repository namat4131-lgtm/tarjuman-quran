import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Tv,
  Radio,
  Play,
  Square,
  RefreshCw,
  ArrowRight,
  ExternalLink,
  AlertTriangle,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Video,
  CheckCircle2,
  ShieldCheck,
  WifiOff,
  Scale,
  LayoutGrid,
  BookOpen,
  ShieldAlert,
  ScrollText
} from 'lucide-react';
import { AlBayanLogo } from '../components/AlBayanLogo';
import { Theme, Language } from '../types';
import { getLanguageDir, isRtlLanguage } from '../utils/i18n';
import {
  LiveChannelConfig,
  loadChannelsConfig
} from '../data/channelsConfig';
import { unifiedAudioEngine } from '../utils/unifiedAudioEngine';

// Lazy-load Zakat Calculator and Al-Bayan so each service only loads when opened
const ZakatCalculatorSection = React.lazy(() =>
  import('./ZakatCalculatorSection').then((m) => ({
    default: m.ZakatCalculatorSection
  }))
);

const AlBayanSection = React.lazy(() =>
  import('./AlBayanSection').then((m) => ({
    default: m.AlBayanSection
  }))
);

const Sunnah100Section = React.lazy(() =>
  import('./Sunnah100Section').then((m) => ({
    default: m.Sunnah100Section
  }))
);

const Bidah100Section = React.lazy(() =>
  import('./Bidah100Section').then((m) => ({
    default: m.Bidah100Section
  }))
);

const AsmaWaSifatSection = React.lazy(() =>
  import('./AsmaWaSifatSection').then((m) => ({
    default: m.AsmaWaSifatSection
  }))
);

interface ChannelsViewProps {
  theme: Theme;
  language?: Language;
  onBack: () => void;
  onOpenLibraryBook?: (bookId: string) => void;
}

type MunawaatServiceTab =
  | 'islamic-channels'
  | 'zakat-calculator'
  | 'al-bayan'
  | 'sunnah-100'
  | 'bidah-100'
  | 'asma-sifat';
type PlaybackMode =
  | 'idle'
  | 'youtube-primary'
  | 'youtube-backup'
  | 'hls-video'
  | 'audio-only';

export const ChannelsView: React.FC<ChannelsViewProps> = ({
  theme,
  language = 'ar',
  onBack,
  onOpenLibraryBook
}) => {
  const isDark = theme === 'dark';

  // Active service inside «منوعات»
  const [activeService, setActiveService] =
    useState<MunawaatServiceTab>('islamic-channels');

  // Strictly the 2 initial cards: قناة مكة (Masjid al-Haram) & قناة المدينة (Al-Masjid an-Nabawi)
  const [channels, setChannels] = useState<LiveChannelConfig[]>(() =>
    loadChannelsConfig()
      .filter((ch) => ch.enabled !== false)
      .slice(0, 2)
  );

  // Active channel & playback mode (Strictly 'idle' by default — NO autoplay or preload!)
  const [activeChannelId, setActiveChannelId] = useState<
    LiveChannelConfig['id'] | null
  >(null);
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>('idle');
  const [reloadKey, setReloadKey] = useState<number>(0);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [isLoadingStream, setIsLoadingStream] = useState<boolean>(false);
  const [isStreamPlaying, setIsStreamPlaying] = useState<boolean>(false);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  // Volume & Fullscreen state for the active player
  const [volumeLevel, setVolumeLevel] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const playerStageRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const youtubeIframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    const refreshed = loadChannelsConfig()
      .filter((ch) => ch.enabled !== false)
      .slice(0, 2);
    setChannels(refreshed);
  }, []);

  // Completely stop and destroy any active video/audio stream
  const stopAllPlayback = useCallback(() => {
    if (videoRef.current) {
      try {
        videoRef.current.pause();
        videoRef.current.removeAttribute('src');
        videoRef.current.load();
      } catch {
        // ignore
      }
    }
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
        audioRef.current.load();
      } catch {
        // ignore
      }
    }
    setPlaybackMode('idle');
    setActiveChannelId(null);
    setIsLoadingStream(false);
    setStreamError(null);
  }, []);

  // Unmount cleanup: completely stop player when leaving «منوعات»
  useEffect(() => {
    return () => {
      stopAllPlayback();
    };
  }, [stopAllPlayback]);

  // Also stop broadcast when switching from القنوات الإسلامية to حاسبة الزكاة or البيان
  const handleSelectServiceTab = (nextTab: MunawaatServiceTab) => {
    if (nextTab !== 'islamic-channels' && playbackMode !== 'idle') {
      stopAllPlayback();
    }
    setActiveService(nextTab);
  };

  // Sync volume & mute to HTML5 video/audio elements and YouTube iframe postMessage API
  const applyVolumeToPlayers = useCallback(
    (nextVol: number, nextMuted: boolean) => {
      if (videoRef.current) {
        videoRef.current.volume = nextVol;
        videoRef.current.muted = nextMuted;
      }
      if (audioRef.current) {
        audioRef.current.volume = nextVol;
        audioRef.current.muted = nextMuted;
      }
      if (youtubeIframeRef.current?.contentWindow) {
        try {
          const ytCmd = nextMuted ? 'mute' : 'unMute';
          youtubeIframeRef.current.contentWindow.postMessage(
            JSON.stringify({ event: 'command', func: ytCmd, args: [] }),
            '*'
          );
          youtubeIframeRef.current.contentWindow.postMessage(
            JSON.stringify({
              event: 'command',
              func: 'setVolume',
              args: [Math.round(nextVol * 100)]
            }),
            '*'
          );
        } catch {
          // ignore
        }
      }
    },
    []
  );

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    applyVolumeToPlayers(volumeLevel, next);
  };

  const handleChangeVolume = (val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    setVolumeLevel(clamped);
    const shouldMute = clamped === 0;
    setIsMuted(shouldMute);
    applyVolumeToPlayers(clamped, shouldMute);
  };

  // Fullscreen toggle for the player container
  const handleToggleFullscreen = async () => {
    const targetEl = playerStageRef.current;
    if (!targetEl) return;

    try {
      if (!document.fullscreenElement) {
        if (targetEl.requestFullscreen) {
          await targetEl.requestFullscreen();
          setIsFullscreen(true);
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Monitor network connection interruptions
  useEffect(() => {
    const handleOffline = () => {
      setIsOffline(true);
      if (playbackMode !== 'idle') {
        setStreamError(
          language === 'en'
            ? 'Network connection interrupted. Please check your internet and retry.'
            : language === 'tr'
            ? 'Ağ bağlantısı kesildi. Lütfen internetinizi kontrol edip tekrar deneyin.'
            : language === 'ku'
            ? 'پەیوەندی ئینتەرنێت پچڕا. تکایە هێڵەکەت بپشکنە و دووبارە هەوڵ بدەرەوە.'
            : 'انقطع الاتصال بالشبكة أثناء البث. يرجى التحقق من الإنترنت والضغط على «إعادة المحاولة».'
        );
      }
    };
    const handleOnline = () => {
      setIsOffline(false);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [playbackMode, language]);

  const startChannelPlayback = (
    channel: LiveChannelConfig,
    mode: Exclude<PlaybackMode, 'idle'>
  ) => {
    // Stop any previous channel first so two channels NEVER run simultaneously
    stopAllPlayback();

    try {
      unifiedAudioEngine.pause();
    } catch {
      // ignore
    }

    if (mode === 'audio-only') {
      const hasValidAudio =
        channel.hasIndependentAudio && Boolean(channel.audioStreamUrl?.trim());
      if (!hasValidAudio) {
        setStreamError(
          language === 'en'
            ? 'Audio-only mode is not available for this channel because its source is video-only.'
            : language === 'tr'
            ? 'Bu kanalın kaynağı yalnızca görüntülü olduğu için sadece ses modu şu anda kullanılamıyor.'
            : language === 'ku'
            ? 'دۆخی تەنها دەنگ بۆ ئەم کەناڵە بەردەست نییە چونکە سەرچاوەکەی تەنها ڤیدیۆیە.'
            : 'وضع الصوت المستقل غير متاح حالياً لهذه القناة لأن المصدر المعتمد مرئي (فيديو) فقط.'
        );
        return;
      }
    }

    setStreamError(null);
    setIsLoadingStream(true);
    setIsStreamPlaying(false);
    setActiveChannelId(channel.id);
    setPlaybackMode(mode);
    setReloadKey((k) => k + 1);

    // First-click play trigger directly inside user gesture
    if (mode === 'hls-video') {
      setTimeout(() => {
        videoRef.current?.play().catch(() => {});
      }, 50);
    } else if (mode === 'audio-only') {
      setTimeout(() => {
        audioRef.current?.play().catch(() => {});
      }, 50);
    }
  };

  const handleRetryStream = () => {
    if (!activeChannelId || playbackMode === 'idle') return;
    setStreamError(null);
    setIsLoadingStream(true);
    setIsStreamPlaying(false);
    setReloadKey((k) => k + 1);
    if (playbackMode === 'hls-video') {
      setTimeout(() => {
        videoRef.current?.play().catch(() => {});
      }, 50);
    } else if (playbackMode === 'audio-only') {
      setTimeout(() => {
        audioRef.current?.play().catch(() => {});
      }, 50);
    }
  };

  const handleSwitchBackupSource = (channel: LiveChannelConfig) => {
    setStreamError(null);
    setIsLoadingStream(true);
    if (playbackMode === 'youtube-primary') {
      if (channel.hlsStreamUrl) {
        setPlaybackMode('hls-video');
      } else {
        setPlaybackMode('youtube-backup');
      }
    } else if (playbackMode === 'hls-video') {
      setPlaybackMode('youtube-backup');
    } else {
      setPlaybackMode('youtube-primary');
    }
    setReloadKey((k) => k + 1);
  };

  const activeChannel =
    channels.find((ch) => ch.id === activeChannelId) || null;

  const isRtl = isRtlLanguage(language);

  const getChannelTitle = (ch: LiveChannelConfig) => {
    if (language === 'en') return ch.titleEn;
    if (language === 'tr') {
      return ch.id === 'makkah-quran'
        ? 'Mekke Kanalı — Mescid-i Haram Canlı Yayın'
        : 'Medine Kanalı — Mescid-i Nebevî Canlı Yayın';
    }
    if (language === 'ku') return ch.titleKu;
    return ch.id === 'makkah-quran'
      ? 'قناة مكة — بث مباشر صوت وصورة للمسجد الحرام'
      : 'قناة المدينة — بث مباشر صوت وصورة للمسجد النبوي';
  };

  const getChannelSubtitle = (ch: LiveChannelConfig) => {
    if (language === 'en') return ch.subtitleEn;
    if (language === 'tr') {
      return ch.id === 'makkah-quran'
        ? 'Kâbe-i Muazzama’dan 24 saat kesintisiz Kur’an-ı Kerim canlı yayını'
        : 'Mescid-i Nebevî’den 24 saat kesintisiz Sünnet-i Nebeviyye canlı yayını';
    }
    if (language === 'ku') return ch.subtitleKu;
    return ch.subtitleAr;
  };

  const getChannelBadge = (ch: LiveChannelConfig) => {
    if (language === 'en') return ch.locationBadgeEn;
    if (language === 'tr') {
      return ch.id === 'makkah-quran' ? 'Mekke-i Mükerreme' : 'Medine-i Münevvere';
    }
    if (language === 'ku') return ch.locationBadgeKu;
    return ch.locationBadgeAr;
  };

  const withJsApiEnabled = (embedUrl: string) => {
    if (!embedUrl) return '';
    let url = embedUrl.includes('enablejsapi=1')
      ? embedUrl
      : `${embedUrl}${embedUrl.includes('?') ? '&' : '?'}enablejsapi=1`;
    if (!url.includes('autoplay=1')) {
      url += '&autoplay=1&playsinline=1';
    }
    return url;
  };

  return (
    <div
      className="pb-28 pt-1 space-y-5 animate-fade-in"
      dir={getLanguageDir(language)}
    >
      {/* Top Header Bar for «منوعات» */}
      <div
        className={`rounded-3xl border p-5 sm:p-6 shadow-lg transition-colors ${
          isDark
            ? 'bg-[#1c1916] border-amber-500/20 text-neutral-100'
            : 'bg-[#fdfcf8] border-stone-300/80 text-stone-900'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                stopAllPlayback();
                onBack();
              }}
              className={`p-2.5 rounded-2xl border transition-all active:scale-95 cursor-pointer ${
                isDark
                  ? 'bg-white/5 border-white/10 text-amber-300 hover:bg-white/10'
                  : 'bg-stone-100 border-stone-300 text-amber-900 hover:bg-stone-200'
              }`}
              title="رجوع"
            >
              <ArrowRight
                className={`w-5 h-5 ${!isRtl ? 'rotate-180' : ''}`}
              />
            </button>

            <div>
              <div className="flex items-center gap-2">
                <LayoutGrid className="w-5 h-5 text-amber-500" />
                <h1 className="text-lg sm:text-xl font-extrabold tracking-tight">
                  {language === 'en'
                    ? 'Islamic Varieties (Channels, Zakat, Al-Bayan, Sunnah, Bidah & Asma wa Sifat)'
                    : language === 'tr'
                    ? 'Çeşitli Bölümler (Kanallar, Zekât, El-Beyan, 100 Sünnet, 100 Bid’at ve Esmâ-i Hüsnâ)'
                    : language === 'ku'
                    ? 'جۆراوجۆرەکان (کەناڵەکان، زەکات، بەیان، ١٠٠ سوننەت، ١٠٠ بیدعە و ناو و سیفەتەکانی خودا)'
                    : 'قسم منوعات — القنوات والزكاة والبيان والسُّنن والبدع والأسماء والصفات'}
                </h1>
              </div>
              <p
                className={`text-xs mt-1 leading-relaxed ${
                  isDark ? 'text-neutral-400' : 'text-stone-600'
                }`}
              >
                {language === 'en'
                  ? 'Live Haramain channels, 4-Madhhab Zakat calculator, Al-Bayan Q&A, 100 Sunnahs, 100 Bidahs & Encyclopedia of Allah’s Names and Attributes.'
                  : language === 'tr'
                  ? 'Haremeyn canlı yayınları, 4 mezhep Zekât hesaplayıcı, El-Beyan soru-cevap, 100 Sünnet, 100 Bid’at ve Esmâ-i Hüsnâ Ansiklopedisi.'
                  : language === 'ku'
                  ? 'پەخشی ڕاستەوخۆی حەرەمەین، حاسیبەی زەکات، بەیان، ١٠٠ سوننەت، ١٠٠ بیدعە و ئینسکلۆپیدیای ناوە جوانەکان و سیفەتەکانی خوا.'
                  : 'يضم بث الحرمين المباشر، وحاسبة الزكاة، وقسم البيان، وموسوعتَي ١٠٠ سُنّة و١٠٠ بدعة، وموسوعة أسماء الله الحسنى وصفاته العُلى.'}
              </p>
            </div>
          </div>

          {playbackMode !== 'idle' && (
            <button
              type="button"
              onClick={stopAllPlayback}
              className={`px-3.5 py-2 rounded-2xl border text-xs font-extrabold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer ${
                isDark
                  ? 'bg-rose-500/20 border-rose-500/40 text-rose-200 hover:bg-rose-500/30'
                  : 'bg-rose-100 border-rose-300 text-rose-900 hover:bg-rose-200'
              }`}
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>
                {language === 'en'
                  ? 'Stop Broadcast'
                  : language === 'tr'
                  ? 'Yayını Durdur'
                  : language === 'ku'
                  ? 'ڕاگرتنی پەخش'
                  : 'إيقاف البث نهائياً'}
              </span>
            </button>
          )}
        </div>

        {/* 3 Main Services Navigation Tabs inside «منوعات» */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-5 pt-4 border-t border-amber-500/20">
          <button
            type="button"
            onClick={() => handleSelectServiceTab('islamic-channels')}
            data-testid="munawaat-tab-channels"
            className={`p-3.5 rounded-2xl border ${language === 'en' || language === 'tr' ? 'text-left' : 'text-right'} flex items-center gap-3 transition-all cursor-pointer ${
              activeService === 'islamic-channels'
                ? 'bg-amber-600 text-white border-amber-500 shadow-md'
                : isDark
                ? 'bg-black/30 border-white/10 text-neutral-200 hover:border-amber-500/35'
                : 'bg-stone-100 border-stone-200 text-stone-800 hover:border-amber-400'
            }`}
          >
            <Tv className="w-5 h-5 shrink-0" />
            <div>
              <div className="text-xs sm:text-sm font-extrabold">
                {language === 'en'
                  ? '1. Islamic Channels'
                  : language === 'tr'
                  ? '1. İslami Kanallar'
                  : language === 'ku'
                  ? '١. کەناڵە ئیسلامییەکان'
                  : '١. القنوات الإسلامية'}
              </div>
              <div className="text-[11px] opacity-80">
                {language === 'en'
                  ? 'Makkah & Madinah Live Channels'
                  : language === 'tr'
                  ? 'Mekke ve Medine Canlı Yayınları'
                  : language === 'ku'
                  ? 'پەخشی ڕاستەوخۆی مەککە و مەدینە'
                  : 'قناة مكة وقناة المدينة مباشر'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectServiceTab('zakat-calculator')}
            data-testid="munawaat-tab-zakat"
            className={`p-3.5 rounded-2xl border ${language === 'en' || language === 'tr' ? 'text-left' : 'text-right'} flex items-center gap-3 transition-all cursor-pointer ${
              activeService === 'zakat-calculator'
                ? 'bg-amber-600 text-white border-amber-500 shadow-md'
                : isDark
                ? 'bg-black/30 border-white/10 text-neutral-200 hover:border-amber-500/35'
                : 'bg-stone-100 border-stone-200 text-stone-800 hover:border-amber-400'
            }`}
          >
            <Scale className="w-5 h-5 shrink-0" />
            <div>
              <div className="text-xs sm:text-sm font-extrabold">
                {language === 'en'
                  ? '2. Zakat Calculator'
                  : language === 'tr'
                  ? '2. Zekât Hesaplayıcı'
                  : language === 'ku'
                  ? '٢. حاسیبەی زەکات'
                  : '٢. حاسبة الزكاة'}
              </div>
              <div className="text-[11px] opacity-80">
                {language === 'en'
                  ? 'Across the 4 Jurisprudential Madhhabs'
                  : language === 'tr'
                  ? 'Dört Fıkıh Mezhebine Göre'
                  : language === 'ku'
                  ? 'لەسەر هەر چوار مەزهەبە فیقهییەکە'
                  : 'على المذاهب الفقهية الأربعة'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectServiceTab('al-bayan')}
            data-testid="munawaat-tab-bayan"
            className={`p-3 rounded-2xl border ${language === 'en' || language === 'tr' ? 'text-left' : 'text-right'} flex items-center gap-3 transition-all cursor-pointer ${
              activeService === 'al-bayan'
                ? 'bg-[#245A4B] text-white border-[#52A78F] shadow-md'
                : isDark
                ? 'bg-black/30 border-white/10 text-neutral-200 hover:border-[#52A78F]/45'
                : 'bg-stone-100 border-stone-200 text-stone-800 hover:border-[#2E6F5E]'
            }`}
          >
            <AlBayanLogo size="sm" />
            <div>
              <div className="text-xs sm:text-sm font-extrabold">
                {language === 'en'
                  ? '3. Al-Bayan'
                  : language === 'tr'
                  ? '3. El-Beyan'
                  : language === 'ku'
                  ? '٣. بەیان'
                  : '٣. البيان'}
              </div>
              <div className="text-[11px] opacity-80">
                {language === 'en'
                  ? 'Islamic verdicts with proof & citations'
                  : language === 'tr'
                  ? 'Delil ve kaynakla şer’i sorulara cevaplar'
                  : language === 'ku'
                  ? 'وەڵامدانەوەی پرسیارە شەرعییەکان بە بەڵگە و سەرچاوە'
                  : 'الإجابة عن الأسئلة الشرعية بالدليل والمصدر'}
              </div>
            </div>
          </button>
        </div>

        {/* Encyclopedias Row: «100 سُنّة نبوية مهجورة», «100 بدعة ومحذور شرعي» & «موسوعة أسماء الله الحسنى وصفاته العُلى» */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-2.5">
          <button
            type="button"
            onClick={() => handleSelectServiceTab('sunnah-100')}
            data-testid="munawaat-tab-sunnah-100"
            className={`p-3.5 rounded-2xl border ${language === 'en' || language === 'tr' ? 'text-left' : 'text-right'} flex items-center gap-3 transition-all cursor-pointer ${
              activeService === 'sunnah-100'
                ? 'bg-emerald-800 text-white border-emerald-600 shadow-md'
                : isDark
                ? 'bg-[#161c18] border-emerald-500/25 text-stone-100 hover:border-emerald-500/50'
                : 'bg-[#f4f8f5] border-emerald-200 text-stone-900 hover:border-emerald-600'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                activeService === 'sunnah-100'
                  ? 'bg-white/15 text-white'
                  : isDark
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold">
                {language === 'en'
                  ? '4. 100 Revived Sunnahs'
                  : language === 'tr'
                  ? '4. 100 İhya Edilen Sünnet'
                  : language === 'ku'
                  ? '٤. ١٠٠ سوننەتی پێغەمبەر'
                  : '٤. 100 سُنّة نبوية مهجورة'}
              </div>
              <div className="text-[11px] opacity-80 line-clamp-1">
                {language === 'en'
                  ? '100 authentic Sunnahs with practice tracker'
                  : language === 'tr'
                  ? 'Uygulama takipçisiyle 100 sahih sünnet'
                  : language === 'ku'
                  ? '١٠٠ سوننەتی بەڵگەدار لەگەڵ تۆماری جێبەجێکردن'
                  : '١٠٠ سُنّة موثقة بالأدلة الصحيحة مع سجل التطبيق'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectServiceTab('bidah-100')}
            data-testid="munawaat-tab-bidah-100"
            className={`p-3.5 rounded-2xl border ${language === 'en' || language === 'tr' ? 'text-left' : 'text-right'} flex items-center gap-3 transition-all cursor-pointer ${
              activeService === 'bidah-100'
                ? 'bg-rose-900 text-white border-rose-700 shadow-md'
                : isDark
                ? 'bg-[#1d1516] border-rose-500/25 text-stone-100 hover:border-rose-500/50'
                : 'bg-[#fbf4f4] border-rose-200 text-stone-900 hover:border-rose-700'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                activeService === 'bidah-100'
                  ? 'bg-white/15 text-white'
                  : isDark
                  ? 'bg-rose-500/15 text-rose-400'
                  : 'bg-rose-100 text-rose-900'
              }`}
            >
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold">
                {language === 'en'
                  ? '5. 100 Religious Innovations'
                  : language === 'tr'
                  ? '5. Sakınılması Gereken 100 Bid’at'
                  : language === 'ku'
                  ? '٥. ١٠٠ بیدعە و قەدەغەکراوی شەرعی'
                  : '٥. 100 بدعة ومحذور شرعي'}
              </div>
              <div className="text-[11px] opacity-80 line-clamp-1">
                {language === 'en'
                  ? '100 documented matters with lawful alternatives'
                  : language === 'tr'
                  ? 'Kitap ve Sünnetten delillerle meşru alternatifler'
                  : language === 'ku'
                  ? '١٠٠ بابەتی بەڵگەدار لەگەڵ جێگرەوەی شەرعی'
                  : '١٠٠ مسألة موثقة بالكتاب والسنة والبديل المشروع'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectServiceTab('asma-sifat')}
            data-testid="munawaat-tab-asma-sifat"
            className={`p-3.5 rounded-2xl border ${language === 'en' || language === 'tr' ? 'text-left' : 'text-right'} flex items-center gap-3 transition-all cursor-pointer ${
              activeService === 'asma-sifat'
                ? 'bg-[#06684E] text-white border-[#0a8766] shadow-md'
                : isDark
                ? 'bg-[#131d1b] border-emerald-500/30 text-stone-100 hover:border-emerald-400/60'
                : 'bg-[#f1f8f6] border-emerald-300/80 text-stone-900 hover:border-[#06684E]'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                activeService === 'asma-sifat'
                  ? 'bg-white/15 text-white'
                  : isDark
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'bg-emerald-100 text-[#06684E]'
              }`}
            >
              <ScrollText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold">
                {language === 'en'
                  ? '6. Names & Attributes of Allah'
                  : language === 'tr'
                  ? '6. Esmâ-i Hüsnâ ve Yüce Sıfatlar'
                  : language === 'ku'
                  ? '٦. ناوە جوانەکانی خودا و سیفەتە بەرزەکانی'
                  : '٦. أسماء الله الحسنى وصفاته العُلى'}
              </div>
              <div className="text-[11px] opacity-80 line-clamp-1">
                {language === 'en'
                  ? 'Scholarly cards encyclopedia following Ahlus Sunnah'
                  : language === 'tr'
                  ? 'Ehl-i Sünnet vel-Cemaat metoduna uygun kartlı ansiklopedi'
                  : language === 'ku'
                  ? 'ئینسایکڵۆپیدیای زانستی بە کارت لەسەر ڕێبازی ئەهلی سوننە'
                  : 'موسوعة علمية بالبطاقات على منهج أهل السنة والجماعة'}
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* SERVICE 1: القنوات الإسلامية (قناة مكة & قناة المدينة)                 */}
      {/* ===================================================================== */}
      {activeService === 'islamic-channels' && (
        <div className="space-y-5">
          {isOffline && (
            <div
              className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                isDark
                  ? 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                  : 'bg-rose-50 border-rose-300 text-rose-900'
              }`}
            >
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold">
                <WifiOff className="w-5 h-5 text-rose-500 shrink-0" />
                <span>
                  {language === 'en'
                    ? 'No internet connection. Live streaming requires network access.'
                    : language === 'tr'
                    ? 'Şu anda internet bağlantısı yok. Canlı yayın için ağ bağlantısı gereklidir.'
                    : language === 'ku'
                    ? 'هیچ پەیوەندییەکی ئینتەرنێت نییە. پەخشی ڕاستەوخۆ پێویستی بە تۆڕە.'
                    : 'لا يوجد اتصال بالإنترنت حالياً. يتطلب البث المباشر اتصالاً بالشبكة.'}
                </span>
              </div>
            </div>
          )}

          {/* Active Player Stage (Mounted ONLY when user explicitly starts playback) */}
          {activeChannel && playbackMode !== 'idle' && (
            <section
              ref={playerStageRef}
              data-testid="active-channel-player-stage"
              className={`rounded-3xl border overflow-hidden shadow-2xl transition-colors ${
                isDark
                  ? 'bg-[#181512] border-amber-500/30 text-neutral-100'
                  : 'bg-[#fdfcf8] border-amber-500/40 text-stone-900'
              }`}
            >
              {/* Player Top Status & Controls Bar (Volume, Mute, Fullscreen, Switch Source, Stop) */}
              <div
                className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-3 ${
                  isDark
                    ? 'bg-black/40 border-white/10'
                    : 'bg-stone-100/80 border-stone-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs sm:text-sm font-extrabold">
                    {getChannelTitle(activeChannel)}
                  </span>
                </div>

                {/* Audio Volume Controls + Fullscreen Button + Retry + Stop */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Volume & Mute Control */}
                  <div
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl border ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-neutral-200'
                        : 'bg-white border-stone-300 text-stone-800'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={handleToggleMute}
                      data-testid="channel-mute-btn"
                      title={isMuted ? (language === 'en' ? 'Unmute' : language === 'tr' ? 'Sesi Aç' : language === 'ku' ? 'لادانی بێدەنگی' : 'إلغاء كتم الصوت') : (language === 'en' ? 'Mute' : language === 'tr' ? 'Sesi Kapat' : language === 'ku' ? 'بێدەنگکردن' : 'كتم الصوت')}
                      className="cursor-pointer text-amber-500"
                    >
                      {isMuted ? (
                        <VolumeX className="w-4 h-4 text-rose-400" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={isMuted ? 0 : volumeLevel}
                      onChange={(e) =>
                        handleChangeVolume(parseFloat(e.target.value))
                      }
                      aria-label="التحكم بمستوى الصوت"
                      className="w-16 sm:w-20 accent-amber-500 cursor-pointer"
                    />
                  </div>

                  {/* Fullscreen Button (زر تكبير الشاشة) */}
                  <button
                    type="button"
                    onClick={handleToggleFullscreen}
                    data-testid="channel-fullscreen-btn"
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-amber-300 hover:bg-white/10'
                        : 'bg-white border-stone-300 text-amber-900 hover:bg-stone-100'
                    }`}
                    title={isFullscreen ? (language === 'en' ? 'Exit Fullscreen' : language === 'tr' ? 'Tam Ekrandan Çık' : language === 'ku' ? 'دەرچوون لە شاشەی تەواو' : 'تصغير الشاشة') : (language === 'en' ? 'Fullscreen' : language === 'tr' ? 'Tam Ekran' : language === 'ku' ? 'شاشەی تەواو' : 'تكبير الشاشة')}
                  >
                    {isFullscreen ? (
                      <Minimize2 className="w-3.5 h-3.5" />
                    ) : (
                      <Maximize2 className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {isFullscreen
                        ? language === 'en'
                          ? 'Exit Fullscreen'
                          : language === 'tr'
                          ? 'Tam Ekrandan Çık'
                          : language === 'ku'
                          ? 'دەرچوون لە شاشەی تەواو'
                          : 'تصغير الشاشة'
                        : language === 'en'
                        ? 'Fullscreen'
                        : language === 'tr'
                        ? 'Tam Ekran'
                        : language === 'ku'
                        ? 'شاشەی تەواو'
                        : 'تكبير الشاشة'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRetryStream}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-neutral-200 hover:bg-white/10'
                        : 'bg-white border-stone-300 text-stone-800 hover:bg-stone-100'
                    }`}
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${
                        isLoadingStream ? 'animate-spin' : ''
                      }`}
                    />
                    <span>
                      {language === 'en'
                        ? 'Retry'
                        : language === 'tr'
                        ? 'Tekrar Dene'
                        : language === 'ku'
                        ? 'دووبارە هەوڵبدەرەوە'
                        : 'إعادة المحاولة'}
                    </span>
                  </button>

                  {playbackMode !== 'audio-only' && (
                    <button
                      type="button"
                      onClick={() => handleSwitchBackupSource(activeChannel)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer ${
                        isDark
                          ? 'bg-amber-500/15 border-amber-500/30 text-amber-300 hover:bg-amber-500/25'
                          : 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                      }`}
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>
                        {language === 'en'
                          ? 'Switch Source'
                          : language === 'tr'
                          ? 'Kaynağı Değiştir'
                          : language === 'ku'
                          ? 'گۆڕینی سەرچاوە'
                          : 'تبديل مصدر البث'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={stopAllPlayback}
                    data-testid="channel-stop-btn"
                    className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer ${
                      isDark
                        ? 'bg-rose-500/20 border-rose-500/40 text-rose-200 hover:bg-rose-500/30'
                        : 'bg-rose-100 border-rose-300 text-rose-900 hover:bg-rose-200'
                    }`}
                  >
                    <Square className="w-3 h-3 fill-current" />
                    <span>
                      {language === 'en'
                        ? 'Stop'
                        : language === 'tr'
                        ? 'Durdur'
                        : language === 'ku'
                        ? 'ڕاگرتن'
                        : 'إيقاف'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Video or Audio Container */}
              {playbackMode === 'audio-only' ? (
                <div className="p-6 sm:p-8 flex flex-col items-center text-center space-y-4">
                  <div
                    className={`w-16 h-16 rounded-2xl border flex items-center justify-center ${
                      isDark
                        ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                        : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    }`}
                  >
                    <Volume2 className="w-8 h-8 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold">
                      {activeChannel.audioSourceNameAr}
                    </h3>
                    <p
                      className={`text-xs mt-1 ${
                        isDark ? 'text-neutral-400' : 'text-stone-600'
                      }`}
                    >
                      يعمل الآن البث الصوتي المستقل مباشرة دون تحميل مشغل الفيديو لتوفير البيانات والطاقة.
                    </p>
                  </div>

                  <audio
                    key={`audio-${activeChannel.id}-${reloadKey}`}
                    ref={audioRef}
                    src={activeChannel.audioStreamUrl}
                    controls
                    autoPlay
                    playsInline
                    preload="auto"
                    onLoadedData={() => {
                      applyVolumeToPlayers(volumeLevel, isMuted);
                      audioRef.current?.play().catch(() => {});
                    }}
                    onPlaying={() => {
                      setIsLoadingStream(false);
                      setIsStreamPlaying(true);
                      setStreamError(null);
                    }}
                    onPause={() => {
                      setIsStreamPlaying(false);
                    }}
                    onError={() => {
                      setIsLoadingStream(false);
                      setIsStreamPlaying(false);
                      setStreamError(
                        'تعذر الاتصال بمصدر الصوت المباشر أو انقطع البث. اضغط على «إعادة المحاولة» أو انتقل للبث المرئي.'
                      );
                    }}
                    className="w-full max-w-md"
                  />
                </div>
              ) : playbackMode === 'hls-video' ? (
                <div className="relative w-full aspect-video bg-black">
                  <video
                    key={`hls-${activeChannel.id}-${reloadKey}`}
                    ref={videoRef}
                    src={activeChannel.hlsStreamUrl}
                    controls
                    playsInline
                    autoPlay
                    preload="auto"
                    onLoadedData={() => {
                      applyVolumeToPlayers(volumeLevel, isMuted);
                      videoRef.current?.play().catch(() => {});
                    }}
                    onPlaying={() => {
                      setIsLoadingStream(false);
                      setIsStreamPlaying(true);
                      setStreamError(null);
                    }}
                    onPause={() => {
                      setIsStreamPlaying(false);
                    }}
                    onError={() => {
                      setIsLoadingStream(false);
                      setIsStreamPlaying(false);
                      setStreamError(
                        'انقطع البث المباشر (HLS) أو أن المتصفح الحالي يتطلب المشغل الرسمي المضمّن (YouTube Live). اضغط على «تبديل مصدر البث» أو «إعادة المحاولة».'
                      );
                    }}
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : (
                <div className="relative w-full aspect-video bg-black">
                  <iframe
                    key={`yt-${activeChannel.id}-${playbackMode}-${reloadKey}`}
                    ref={youtubeIframeRef}
                    src={withJsApiEnabled(
                      playbackMode === 'youtube-backup'
                        ? activeChannel.backupYoutubeEmbedUrl ||
                            activeChannel.youtubeEmbedUrl
                        : activeChannel.youtubeEmbedUrl
                    )}
                    title={getChannelTitle(activeChannel)}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    onLoad={() => {
                      setIsLoadingStream(false);
                      setIsStreamPlaying(true);
                      applyVolumeToPlayers(volumeLevel, isMuted);
                    }}
                  />
                </div>
              )}

              {/* Stream Error & Recovery Bar */}
              {streamError && (
                <div
                  className={`p-4 border-t flex flex-wrap items-center justify-between gap-3 ${
                    isDark
                      ? 'bg-rose-950/40 border-rose-500/35 text-rose-200'
                      : 'bg-rose-50 border-rose-300 text-rose-900'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                    <span>{streamError}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRetryStream}
                      className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-extrabold cursor-pointer"
                    >
                      إعادة المحاولة الآن
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* The Two Official Channel Cards: 1) قناة مكة 2) قناة المدينة */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {channels.map((ch) => {
              const isThisActive =
                activeChannelId === ch.id && playbackMode !== 'idle';
              const isThisPlaying = activeChannelId === ch.id && isStreamPlaying;
              const canPlayIndependentAudio =
                ch.hasIndependentAudio && Boolean(ch.audioStreamUrl?.trim());

              return (
                <div
                  key={ch.id}
                  data-testid={`channel-card-${ch.id}`}
                  className={`rounded-3xl border p-5 sm:p-6 flex flex-col justify-between transition-all shadow-lg ${
                    isThisActive
                      ? isDark
                        ? 'bg-gradient-to-br from-[#231f1a] via-[#1c1916] to-[#151311] border-amber-500/50 ring-1 ring-amber-500/30'
                        : 'bg-gradient-to-br from-[#fffdf7] to-[#f6efe0] border-amber-500 shadow-amber-900/5'
                      : isDark
                      ? 'bg-[#1c1916] border-amber-500/20 hover:border-amber-500/35'
                      : 'bg-[#fdfcf8] border-stone-300/80 hover:border-amber-500/40'
                  }`}
                >
                  <div className="space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold ${
                          ch.id === 'makkah-quran'
                            ? isDark
                              ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                              : 'bg-amber-100 border-amber-300 text-amber-900'
                            : isDark
                            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                            : 'bg-emerald-100 border-emerald-300 text-emerald-900'
                        }`}
                      >
                        <Tv className="w-3.5 h-3.5" />
                        <span>{getChannelBadge(ch)}</span>
                      </span>

                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          isThisPlaying
                            ? isDark
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                            : isDark
                            ? 'bg-white/5 text-neutral-400 border border-white/10'
                            : 'bg-stone-100 text-stone-600 border border-stone-200'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            isThisPlaying
                              ? 'bg-emerald-500 animate-ping'
                              : 'bg-amber-500'
                          }`}
                        />
                        <span>
                          {isThisPlaying
                            ? language === 'en'
                              ? 'Live Now'
                              : language === 'tr'
                              ? 'Canlı Yayında'
                              : language === 'ku'
                              ? 'ئێستا کاردەکات'
                              : 'يعمل الآن'
                            : language === 'en'
                            ? 'Official 24/7'
                            : language === 'tr'
                            ? 'Resmi 7/24'
                            : language === 'ku'
                            ? 'فەرمی ٢٤/٧'
                            : 'بث رسمي 24/7'}
                        </span>
                      </span>
                    </div>

                    <div>
                      <h2
                        className={`text-base sm:text-lg font-extrabold ${
                          isDark ? 'text-neutral-100' : 'text-stone-900'
                        }`}
                      >
                        {getChannelTitle(ch)}
                      </h2>
                      <p
                        className={`text-xs sm:text-sm mt-1.5 leading-relaxed ${
                          isDark ? 'text-neutral-400' : 'text-stone-600'
                        }`}
                      >
                        {getChannelSubtitle(ch)}
                      </p>
                    </div>

                    <div
                      className={`p-3 rounded-2xl border text-[11px] space-y-1.5 ${
                        isDark
                          ? 'bg-black/30 border-white/8 text-neutral-300'
                          : 'bg-stone-100/70 border-stone-200/90 text-stone-700'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span>
                          {language === 'en'
                            ? 'Licensed live video & audio stream with volume & fullscreen control'
                            : language === 'tr'
                            ? 'Ses ve tam ekran kontrollü lisanslı canlı video ve ses yayını'
                            : language === 'ku'
                            ? 'پەخشی ڕاستەوخۆی دەنگ و ڕەنگی مۆڵەتپێدراو بە کۆنترۆڵی دەنگ و شاشە'
                            : 'بث مباشر مرئي وصوتي مرخّص مع تحكم كامل بالصوت وتكبير الشاشة'}
                        </span>
                      </div>
                      {canPlayIndependentAudio && (
                        <div className="flex items-center gap-1.5 font-semibold">
                          <Radio className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span>
                            {language === 'en'
                              ? `Independent audio mode available (${ch.audioSourceNameAr})`
                              : language === 'tr'
                              ? `Bağımsız ses modu mevcut (${ch.audioSourceNameAr})`
                              : language === 'ku'
                              ? `دۆخی دەنگیی سەربەخۆ بەردەستە (${ch.audioSourceNameAr})`
                              : `وضع الصوت المستقل متاح (${ch.audioSourceNameAr})`}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons (Explicit user gesture required — never autoplays or preloads) */}
                  <div className="mt-5 pt-4 border-t border-black/10 dark:border-white/10 space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          startChannelPlayback(ch, ch.id === 'madinah-sunnah' ? 'hls-video' : 'youtube-primary')
                        }
                        data-testid={`play-video-${ch.id}`}
                        className={`py-3 px-4 rounded-2xl font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-sm ${
                          isThisActive &&
                          (playbackMode === 'youtube-primary' ||
                            playbackMode === 'youtube-backup')
                            ? 'bg-emerald-600 text-white border border-emerald-500'
                            : 'bg-amber-600 hover:bg-amber-500 text-white border border-amber-500'
                        }`}
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>
                          {language === 'en'
                            ? 'Play Live Stream (Video & Audio)'
                            : language === 'tr'
                            ? 'Canlı Yayını Başlat (Görüntü ve Ses)'
                            : language === 'ku'
                            ? 'دەستپێکردنی پەخش (دەنگ و ڕەنگ)'
                            : 'تشغيل البث (صوت وصورة)'}
                        </span>
                      </button>

                      {canPlayIndependentAudio && (
                        <button
                          type="button"
                          onClick={() => startChannelPlayback(ch, 'audio-only')}
                          data-testid={`play-audio-${ch.id}`}
                          className={`py-3 px-4 rounded-2xl border font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer ${
                            isThisActive && playbackMode === 'audio-only'
                              ? isDark
                                ? 'bg-emerald-500/25 border-emerald-500/50 text-emerald-200'
                                : 'bg-emerald-100 border-emerald-400 text-emerald-950'
                              : isDark
                              ? 'bg-white/5 border-amber-500/30 text-amber-200 hover:bg-white/10'
                              : 'bg-stone-100 border-stone-300 text-stone-800 hover:bg-stone-200'
                          }`}
                        >
                          <Volume2 className="w-4 h-4" />
                          <span>
                            {language === 'en'
                              ? 'Audio-Only Stream (Data Saver)'
                              : language === 'tr'
                              ? 'Yalnızca Ses Yayını (Düşük Veri)'
                              : language === 'ku'
                              ? 'پەخشی دەنگیی سەربەخۆ (داتای کەمتر)'
                              : 'وضع الصوت فقط'}
                          </span>
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      {ch.hlsStreamUrl && (
                        <button
                          type="button"
                          onClick={() => startChannelPlayback(ch, 'hls-video')}
                          className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                            isDark
                              ? 'bg-white/5 border-white/10 text-neutral-300 hover:bg-white/10'
                              : 'bg-stone-100 border-stone-200 text-stone-700 hover:bg-stone-200'
                          }`}
                        >
                          <Video className="w-3.5 h-3.5 text-amber-500" />
                          <span>
                            {language === 'en'
                              ? 'Alternative Direct Player (HLS)'
                              : language === 'tr'
                              ? 'Alternatif Doğrudan Oynatıcı (HLS)'
                              : language === 'ku'
                              ? 'پێدەری ڕاستەوخۆی جێگرەوە (HLS)'
                              : 'المشغل المباشر البديل (HLS)'}
                          </span>
                        </button>
                      )}

                      {ch.officialExternalUrl && (
                        <a
                          href={ch.officialExternalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 transition-all ${
                            isDark
                              ? 'bg-white/5 border-white/10 text-amber-300 hover:bg-white/10'
                              : 'bg-stone-100 border-stone-200 text-amber-900 hover:bg-stone-200'
                          }`}
                        >
                          <span>
                            {language === 'en'
                              ? 'Official Channel Page'
                              : language === 'tr'
                              ? 'Resmi Kanal Sayfası'
                              : language === 'ku'
                              ? 'پەڕەی فەرمیی کەناڵ'
                              : 'الصفحة الرسمية للقناة'}
                          </span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            className={`rounded-3xl border p-4 text-xs flex flex-wrap items-center justify-between gap-2 ${
              isDark
                ? 'bg-[#1c1916] border-white/10 text-neutral-400'
                : 'bg-[#fdfcf8] border-stone-300/80 text-stone-600'
            }`}
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0" />
              <span>
                {language === 'en'
                  ? 'Streaming via official licensed feeds without storing video files on device. Playback stops automatically when leaving.'
                  : language === 'tr'
                  ? 'Cihazda video dosyası depolanmadan resmi lisanslı bağlantılar üzerinden oynatılır. Bölümden çıkıldığında yayın otomatik olarak durur.'
                  : language === 'ku'
                  ? 'لەڕێگەی بەستەرە فەرمییە مۆڵەتپێدراوەکانەوە پەخش دەکرێت بەبێ هەڵگرتنی فایلی ڤیدیۆ لە ناو بەرنامە، و لە کاتی دەرچوون خۆکارانە دەوەستێت.'
                  : 'يتم التشغيل عبر الروابط الرسمية المرخصة دون تخزين أي ملفات فيديو داخل التطبيق، ويتوقف البث تلقائياً عند الخروج أو الانتقال لقسم آخر.'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SERVICE 2: حاسبة الزكاة حسب المذاهب الأربعة                            */}
      {/* ===================================================================== */}
      {activeService === 'zakat-calculator' && (
        <React.Suspense
          fallback={
            <div className="p-8 text-center text-xs font-bold opacity-75">
              جاري تحميل حاسبة الزكاة حسب المذاهب الأربعة...
            </div>
          }
        >
          <ZakatCalculatorSection theme={theme} />
        </React.Suspense>
      )}

      {/* ===================================================================== */}
      {/* SERVICE 3: البيان — مساعد الإجابة عن الأسئلة الشرعية                  */}
      {/* ===================================================================== */}
      {activeService === 'al-bayan' && (
        <React.Suspense
          fallback={
            <div className="p-8 text-center text-xs font-bold opacity-75">
              جاري تحميل قسم البيان للإجابة عن الأسئلة الشرعية...
            </div>
          }
        >
          <AlBayanSection theme={theme} language={language} onOpenLibraryBook={onOpenLibraryBook} />
        </React.Suspense>
      )}

      {/* ===================================================================== */}
      {/* SERVICE 4: 100 سُنّة نبوية مهجورة                                     */}
      {/* ===================================================================== */}
      {activeService === 'sunnah-100' && (
        <React.Suspense
          fallback={
            <div className="p-8 text-center text-xs font-bold opacity-75">
              جاري تحميل موسوعة ١٠٠ سُنّة نبوية مهجورة...
            </div>
          }
        >
          <Sunnah100Section
            theme={theme}
            onSwitchToBidah={() => handleSelectServiceTab('bidah-100')}
          />
        </React.Suspense>
      )}

      {/* ===================================================================== */}
      {/* SERVICE 5: 100 بدعة ومحذور شرعي                                      */}
      {/* ===================================================================== */}
      {activeService === 'bidah-100' && (
        <React.Suspense
          fallback={
            <div className="p-8 text-center text-xs font-bold opacity-75">
              جاري تحميل موسوعة ١٠٠ بدعة ومحذور شرعي...
            </div>
          }
        >
          <Bidah100Section
            theme={theme}
            onSwitchToSunnah={() => handleSelectServiceTab('sunnah-100')}
          />
        </React.Suspense>
      )}

      {/* ===================================================================== */}
      {/* SERVICE 6: موسوعة أسماء الله الحسنى وصفاته العُلى                       */}
      {/* ===================================================================== */}
      {activeService === 'asma-sifat' && (
        <React.Suspense
          fallback={
            <div className="p-8 text-center text-xs font-bold opacity-75">
              {language === 'en'
                ? 'Loading Encyclopedia of Allah’s Names & Attributes...'
                : language === 'tr'
                ? 'Esmâ-i Hüsnâ ve Yüce Sıfatlar Ansiklopedisi yükleniyor...'
                : language === 'ku'
                ? 'ئینسکلۆپیدیای ناوە جوانەکانی خودا و سیفەتە بەرزەکانی باردەکرێت...'
                : 'جاري تحميل موسوعة أسماء الله الحسنى وصفاته العُلى...'}
            </div>
          }
        >
          <AsmaWaSifatSection theme={theme} language={language} />
        </React.Suspense>
      )}
    </div>
  );
};

export default ChannelsView;
