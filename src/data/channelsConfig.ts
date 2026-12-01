export interface LiveChannelConfig {
  id: 'makkah-quran' | 'madinah-sunnah';
  titleAr: string;
  titleEn: string;
  titleKu: string;
  subtitleAr: string;
  subtitleEn: string;
  subtitleKu: string;
  locationBadgeAr: string;
  locationBadgeEn: string;
  locationBadgeKu: string;
  /** Primary official YouTube Live embed URL (or watch URL which gets normalized) */
  youtubeEmbedUrl: string;
  /** Secondary / backup YouTube Live embed URL */
  backupYoutubeEmbedUrl: string;
  /** Direct official HLS (.m3u8) live stream URL */
  hlsStreamUrl: string;
  /** Whether an independent audio-only radio stream is genuinely available */
  hasIndependentAudio: boolean;
  /** Verified independent audio stream URL (used ONLY when hasIndependentAudio is true) */
  audioStreamUrl: string;
  /** Label for the independent audio source */
  audioSourceNameAr: string;
  /** Official external channel page URL (SBA / YouTube Live) */
  officialExternalUrl: string;
  /** Whether the channel card is enabled */
  enabled: boolean;
}

export const CHANNELS_CONFIG_STORAGE_KEY = 'nur_channels_live_config_v1';

/**
 * Converts any YouTube watch/live/short/embed URL into a clean, official embed URL
 * with autoplay=0 (never autoplaying).
 */
export function normalizeYoutubeEmbedUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';

  try {
    // Extract 11-char video ID if present
    let videoId = '';
    const watchMatch = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
    const embedMatch = trimmed.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
    const shortMatch = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
    const liveMatch = trimmed.match(/youtube\.com\/live\/([a-zA-Z0-9_-]{11})/);

    if (watchMatch) videoId = watchMatch[1];
    else if (embedMatch) videoId = embedMatch[1];
    else if (shortMatch) videoId = shortMatch[1];
    else if (liveMatch) videoId = liveMatch[1];
    else if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) videoId = trimmed;

    if (videoId) {
      return `https://www.youtube.com/embed/${videoId}?autoplay=0&rel=0&modestbranding=1&playsinline=1`;
    }

    // Support channel live_stream embed URLs if provided
    if (trimmed.includes('youtube.com/embed/live_stream')) {
      const urlObj = new URL(trimmed);
      urlObj.searchParams.set('autoplay', '0');
      urlObj.searchParams.set('rel', '0');
      urlObj.searchParams.set('playsinline', '1');
      return urlObj.toString();
    }

    return trimmed;
  } catch {
    return trimmed;
  }
}

export const DEFAULT_LIVE_CHANNELS: LiveChannelConfig[] = [
  {
    id: 'makkah-quran',
    titleAr: 'قناة القرآن الكريم من مكة المكرمة',
    titleEn: 'Holy Quran Channel — Makkah Live',
    titleKu: 'کەناڵی قورئانی پیرۆز — مەککەی پیرۆز',
    subtitleAr:
      'بث مرئي وصوتي مباشر على مدار الساعة من المسجد الحرام بمكة المكرمة مع تلاوات أئمة الحرم المكي الشريف.',
    subtitleEn:
      '24/7 official live broadcast from Masjid al-Haram in Makkah with continuous Quran recitations.',
    subtitleKu:
      'پەخشی ڕاستەوخۆی ٢٤ کاتژمێری لە مزگەوتی حەرام لە مەککەی پیرۆز بە خوێندنەوەی قورئانی پیرۆز.',
    locationBadgeAr: 'المسجد الحرام — مكة المكرمة',
    locationBadgeEn: 'Masjid al-Haram — Makkah',
    locationBadgeKu: 'مزگەوتی حەرام — مەککە',
    youtubeEmbedUrl:
      'https://www.youtube.com/embed/IsJTAdC3-Jw?autoplay=0&rel=0&modestbranding=1&playsinline=1',
    backupYoutubeEmbedUrl:
      'https://www.youtube.com/embed/2QL2RUHKRmA?autoplay=0&rel=0&modestbranding=1&playsinline=1',
    hlsStreamUrl: 'https://win.holol.com/live/quran/playlist.m3u8',
    hasIndependentAudio: true,
    audioStreamUrl: 'https://stream.radiojar.com/4wqre23fytzuv',
    audioSourceNameAr: 'إذاعة القرآن الكريم من المملكة العربية السعودية (بث صوتي مستقل)',
    officialExternalUrl: 'https://www.youtube.com/@SaudiQuranTv/live',
    enabled: true
  },
  {
    id: 'madinah-sunnah',
    titleAr: 'قناة السنة النبوية من المدينة المنورة',
    titleEn: 'Prophetic Sunnah Channel — Madinah Live',
    titleKu: 'کەناڵی سوننەتی پێغەمبەر ﷺ — مەدینەی منەوەرە',
    subtitleAr:
      'بث مباشر على مدار الساعة من المسجد النبوي الشريف بالمدينة المنورة مع الأحاديث النبوية والصلوات.',
    subtitleEn:
      '24/7 official live broadcast from Al-Masjid an-Nabawi in Madinah with Prophetic Hadith and prayers.',
    subtitleKu:
      'پەخشی ڕاستەوخۆی ٢٤ کاتژمێری لە مزگەوتی پێغەمبەر ﷺ لە مەدینەی منەوەرە.',
    locationBadgeAr: 'المسجد النبوي الشريف — المدينة المنورة',
    locationBadgeEn: 'Al-Masjid an-Nabawi — Madinah',
    locationBadgeKu: 'مزگەوتی پێغەمبەر ﷺ — مەدینە',
    youtubeEmbedUrl:
      'https://www.youtube.com/embed/27cln-IxOGo?autoplay=0&rel=0&modestbranding=1&playsinline=1',
    backupYoutubeEmbedUrl:
      'https://www.youtube.com/embed/27cln-IxOGo?autoplay=0&rel=0&modestbranding=1&playsinline=1',
    hlsStreamUrl: 'https://win.holol.com/live/sunnah/playlist.m3u8',
    hasIndependentAudio: true,
    audioStreamUrl: 'https://stream.radiojar.com/0tpy1h0kxtzuv',
    audioSourceNameAr: 'إذاعة السنة النبوية والحرم النبوي الشريف (بث صوتي مستقل)',
    officialExternalUrl: 'https://www.youtube.com/@SaudiSunnahTv/live',
    enabled: true
  }
];

export function loadChannelsConfig(): LiveChannelConfig[] {
  try {
    const raw = localStorage.getItem(CHANNELS_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_LIVE_CHANNELS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_LIVE_CHANNELS;

    return DEFAULT_LIVE_CHANNELS.map((def) => {
      const found = parsed.find((item: LiveChannelConfig) => item && item.id === def.id);
      if (!found) return def;
      return {
        ...def,
        ...found,
        youtubeEmbedUrl: normalizeYoutubeEmbedUrl(found.youtubeEmbedUrl || def.youtubeEmbedUrl),
        backupYoutubeEmbedUrl: normalizeYoutubeEmbedUrl(
          found.backupYoutubeEmbedUrl || def.backupYoutubeEmbedUrl
        ),
        hlsStreamUrl: (found.hlsStreamUrl ?? def.hlsStreamUrl).trim(),
        hasIndependentAudio:
          typeof found.hasIndependentAudio === 'boolean'
            ? found.hasIndependentAudio
            : def.hasIndependentAudio,
        audioStreamUrl: (found.audioStreamUrl ?? def.audioStreamUrl).trim(),
        officialExternalUrl: (found.officialExternalUrl ?? def.officialExternalUrl).trim(),
        enabled: typeof found.enabled === 'boolean' ? found.enabled : true
      };
    });
  } catch {
    return DEFAULT_LIVE_CHANNELS;
  }
}

export function saveChannelsConfig(channels: LiveChannelConfig[]): void {
  try {
    const normalized = channels.map((ch) => ({
      ...ch,
      youtubeEmbedUrl: normalizeYoutubeEmbedUrl(ch.youtubeEmbedUrl),
      backupYoutubeEmbedUrl: normalizeYoutubeEmbedUrl(ch.backupYoutubeEmbedUrl),
      hlsStreamUrl: (ch.hlsStreamUrl || '').trim(),
      audioStreamUrl: (ch.audioStreamUrl || '').trim(),
      officialExternalUrl: (ch.officialExternalUrl || '').trim()
    }));
    localStorage.setItem(CHANNELS_CONFIG_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // ignore storage quota errors
  }
}

export function resetChannelsConfig(): LiveChannelConfig[] {
  try {
    localStorage.removeItem(CHANNELS_CONFIG_STORAGE_KEY);
  } catch {
    // ignore
  }
  return DEFAULT_LIVE_CHANNELS;
}
