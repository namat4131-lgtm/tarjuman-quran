/**
 * محرك الصوت الموحد لتطبيق «ترجمان القرآن» (Unified Streaming Audio Engine)
 * يدير جميع الأقسام الصوتية بمشغل واحد مستقر (Singleton HTMLAudioElement):
 * 1. القرآن الكريم والمصحف الشريف
 * 2. المكتبة الصوتية لجميع القراء والروايات (245 قارئاً · 300 مصحف ورواية)
 * 3. أذكار الصباح وأذكار المساء وأذكار بعد الصلاة
 * 4. أذكار النوم المتتابعة + سورة الملك بصوت الشيخ مشاري العفاسي
 * 5. الرقية الشرعية بجميع أقسامها وقرائها
 */

export type AudioSectionId =
  | 'global-quran'
  | 'mushaf-ayah'
  | 'quran-surah'
  | 'reciters'
  | 'adhkar'
  | 'sleep-adhkar'
  | 'ruqyah';

export interface AudioTrackMetadata {
  id: string;
  section: AudioSectionId;
  title: string;
  reciterName: string;
  riwayahName?: string;
  surahOrDhikrName?: string;
  trackNumber?: number;
  primaryUrl: string;
  fallbackUrls?: string[];
  durationSeconds?: number;
  startTimeSeconds?: number;
  startTimeFraction?: number;
}

export interface UnifiedAudioSnapshot {
  section: AudioSectionId | null;
  track: AudioTrackMetadata | null;
  isPlaying: boolean;
  isLoading: boolean;
  progress: number;
  duration: number;
  error: string | null;
}

export interface UnifiedAudioCallbacks {
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  onLoadedMetadata?: (duration: number) => void;
  onLoadingChange?: (isLoading: boolean) => void;
  onError?: (message: string) => void;
  onNext?: () => void;
  onPrev?: () => void;
  onSectionPreempted?: () => void;
}

export interface AudioPerformanceMetrics {
  lastStartupLatencyMs: number;
  averageStartupLatencyMs: number;
  totalStreamsStarted: number;
  mirrorFailoversTriggered: number;
  autoReconnectsTriggered: number;
}

const SHORT_CLIP_LRU_CACHE = 'rooh-audio-short-lru-v2';
const MAX_LRU_CACHE_ENTRIES = 16;
const CONNECTION_TIMEOUT_MS = 8500;

/**
 * خريطة المرايا البديلة المتطابقة تماماً لنفس القارئ ونفس الرواية (بدون تغيير القارئ أبداً)
 */
const IDENTICAL_RECITER_CDN_MIRRORS: Array<{
  pattern: RegExp;
  buildMirror: (match: RegExpMatchArray) => string[];
}> = [
  {
    // الشيخ مشاري بن راشد العفاسي — حفص عن عاصم
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/mishary-alafasy\/r1|server8\.mp3quran\.net\/afs)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/mishary-alafasy/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/${m[1]}`,
      `https://server8.mp3quran.net/afs/${m[1]}`
    ]
  },
  {
    // الشيخ عبد الباسط عبد الصمد — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/abdulbasit-abdulsamad\/r3|server7\.mp3quran\.net\/basit)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/${m[1]}`,
      `https://download.quranicaudio.com/quran/abdul_basit_murattal/${m[1]}`,
      `https://server7.mp3quran.net/basit/${m[1]}`
    ]
  },
  {
    // الشيخ ماهر المعيقلي — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/maher-muaiqly\/r1|server12\.mp3quran\.net\/maher)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/maher-muaiqly/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/maher_256/${m[1]}`,
      `https://server12.mp3quran.net/maher/${m[1]}`
    ]
  },
  {
    // الشيخ محمد صديق المنشاوي — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/muhammad-minshawi\/r1|server10\.mp3quran\.net\/minsh)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/muhammad_siddeeq_al-minshaawee/${m[1]}`,
      `https://server10.mp3quran.net/minsh/${m[1]}`
    ]
  },
  {
    // الشيخ محمود خليل الحصري — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/mahmoud-husary\/r1|server13\.mp3quran\.net\/husr)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/mahmoud-husary/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/mahmood_khaleel_al-husaree/${m[1]}`,
      `https://server13.mp3quran.net/husr/${m[1]}`
    ]
  },
  {
    // الشيخ سعود الشريم — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/saud-shuraim\/r1|server7\.mp3quran\.net\/shur)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/saud-shuraim/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/sa3ood_al-shuraym/${m[1]}`,
      `https://server7.mp3quran.net/shur/${m[1]}`
    ]
  },
  {
    // الشيخ عبد الرحمن السديس — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/abdulrahman-sudais\/r1|server11\.mp3quran\.net\/sds)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/abdurrahmaan_as-sudays/${m[1]}`,
      `https://server11.mp3quran.net/sds/${m[1]}`
    ]
  },
  {
    // الشيخ ياسر الدوسري — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/yasser-dosari\/r1|server11\.mp3quran\.net\/yasser)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/yasser-dosari/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/yasser_ad-dussary/${m[1]}`,
      `https://server11.mp3quran.net/yasser/${m[1]}`
    ]
  },
  {
    // الشيخ سعد الغامدي — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/saad-ghamdi\/r1|server7\.mp3quran\.net\/s_gmd)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/saad-ghamdi/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/sa3d_al-ghaamidi/complete/${m[1]}`,
      `https://server7.mp3quran.net/s_gmd/${m[1]}`
    ]
  },
  {
    // الشيخ أبو بكر الشاطري — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/abubakr-shatri\/r1|server11\.mp3quran\.net\/shatri)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/abubakr-shatri/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/abu_bakr_ash-shaatree_tarawee7/${m[1]}`,
      `https://server11.mp3quran.net/shatri/${m[1]}`
    ]
  },
  {
    // الشيخ أحمد بن علي العجمي — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/ahmad-ajmi\/r1|server10\.mp3quran\.net\/ajm)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/ahmad-ajmi/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/ahmed_ibn_3ali_al-3ajamy/${m[1]}`,
      `https://server10.mp3quran.net/ajm/${m[1]}`
    ]
  },
  {
    // الشيخ علي بن عبد الرحمن الحذيفي — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/ali-hudhaifi\/r1|server9\.mp3quran\.net\/hthfi)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/ali-hudhaifi/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/ali_al-hudhaify/${m[1]}`,
      `https://server9.mp3quran.net/hthfi/${m[1]}`
    ]
  }
];

/**
 * استخراج قائمة الروابط المرشحة (الأسرع أولاً ثم المرايا البديلة المطابقة تماماً لنفس القارئ والرواية)
 */
export function resolveOptimalStreamUrls(primaryUrl: string, extraFallbacks: string[] = []): string[] {
  const cleanPrimary = (primaryUrl || '').trim();
  if (!cleanPrimary) return [];

  const candidates: string[] = [];

  for (const rule of IDENTICAL_RECITER_CDN_MIRRORS) {
    const match = cleanPrimary.match(rule.pattern);
    if (match) {
      candidates.push(...rule.buildMirror(match));
      break;
    }
  }

  if (candidates.length === 0) {
    candidates.push(cleanPrimary);
  }

  for (const fb of extraFallbacks) {
    if (fb && fb.trim()) {
      candidates.push(fb.trim());
    }
  }

  // إزالة أي رابط مكرر مع الحفاظ على ترتيب الأولوية (CDN الأسرع أولاً)
  return Array.from(new Set(candidates));
}

class UnifiedAudioEngine {
  private primaryAudio: HTMLAudioElement | null = null;
  private preloadAudio: HTMLAudioElement | null = null;
  private activeSection: AudioSectionId | null = null;
  private activeTrack: AudioTrackMetadata | null = null;
  private activeCallbacks: UnifiedAudioCallbacks | null = null;
  private candidateUrls: string[] = [];
  private currentCandidateIndex: number = 0;
  private sessionToken: number = 0;
  private connectionTimer: ReturnType<typeof setTimeout> | null = null;
  private playStartTimestamp: number = 0;
  private wasInterruptedByOffline: boolean = false;
  private resumeTimeOnReconnect: number = 0;
  private wakeLockRef: { release: () => Promise<void> } | null = null;

  private latencySamples: number[] = [];
  private totalStreamsStarted: number = 0;
  private mirrorFailoversTriggered: number = 0;
  private autoReconnectsTriggered: number = 0;
  private listeners = new Set<(snap: UnifiedAudioSnapshot) => void>();
  private currentIsPlaying: boolean = false;
  private currentIsLoading: boolean = false;
  private currentError: string | null = null;
  private seekMuteSafetyTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      // إعادة الاتصال التلقائي فور عودة الإنترنت إذا انقطع البث مؤقتاً
      window.addEventListener('online', () => {
        if (this.wasInterruptedByOffline && this.activeTrack && this.primaryAudio) {
          this.wasInterruptedByOffline = false;
          this.autoReconnectsTriggered += 1;
          const savedTime = this.resumeTimeOnReconnect;
          this.attemptStreamUrl(this.currentCandidateIndex, savedTime);
        }
      });

      window.addEventListener('offline', () => {
        if (this.primaryAudio && !this.primaryAudio.paused) {
          this.wasInterruptedByOffline = true;
          this.resumeTimeOnReconnect = this.primaryAudio.currentTime || 0;
        }
      });
    }
  }

  public subscribe(listener: (snap: UnifiedAudioSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): UnifiedAudioSnapshot {
    const dur =
      this.primaryAudio && Number.isFinite(this.primaryAudio.duration)
        ? this.primaryAudio.duration
        : 0;
    const prog = this.primaryAudio ? this.primaryAudio.currentTime || 0 : 0;
    return {
      section: this.activeSection,
      track: this.activeTrack,
      isPlaying: this.currentIsPlaying,
      isLoading: this.currentIsLoading,
      progress: prog,
      duration: dur,
      error: this.currentError
    };
  }

  private emitSnapshot(): void {
    if (this.listeners.size === 0) return;
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => {
      try {
        fn(snap);
      } catch {
        // ignore listener error
      }
    });
  }

  public updateActiveTrackMetadata(patch: Partial<AudioTrackMetadata>): void {
    if (!this.activeTrack) return;
    this.activeTrack = { ...this.activeTrack, ...patch };
    if (patch.primaryUrl) {
      this.candidateUrls = resolveOptimalStreamUrls(patch.primaryUrl, patch.fallbackUrls || []);
      this.currentCandidateIndex = 0;
      if (this.primaryAudio) {
        this.primaryAudio.pause();
        this.primaryAudio.src = this.candidateUrls[0] || patch.primaryUrl;
        try {
          this.primaryAudio.currentTime = 0;
        } catch {
          // ignore
        }
        this.currentIsPlaying = false;
      }
    }
    this.updateMediaSession(this.activeTrack);
    this.emitSnapshot();
  }

  private ensureAudioElement(): HTMLAudioElement {
    if (!this.primaryAudio) {
      const el = new Audio();
      // Streaming فقط دون تنزيل كامل الملف مسبقاً
      el.preload = 'metadata';
      this.primaryAudio = el;
    }
    return this.primaryAudio;
  }

  private clearSeekMuteSafetyTimer() {
    if (this.seekMuteSafetyTimer) {
      clearTimeout(this.seekMuteSafetyTimer);
      this.seekMuteSafetyTimer = null;
    }
  }

  private clearConnectionTimer() {
    if (this.connectionTimer) {
      clearTimeout(this.connectionTimer);
      this.connectionTimer = null;
    }
  }

  private async acquireWakeLock() {
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (nav.wakeLock && !this.wakeLockRef) {
        this.wakeLockRef = await nav.wakeLock.request('screen');
      }
    } catch {
      // ignore if unsupported
    }
  }

  private releaseWakeLock() {
    if (this.wakeLockRef) {
      this.wakeLockRef.release().catch(() => {});
      this.wakeLockRef = null;
    }
  }

  /**
   * تخزين مؤقت خفيف ومحدود الحجم للمقاطع القصيرة المتكررة فقط (مع تنظيف تلقائي للأقدم LRU)
   * لا يخزّن السور الطويلة على الهاتف نهائياً
   */
  public async cacheShortClipIfEligible(url: string): Promise<void> {
    if (typeof window === 'undefined' || !('caches' in window) || !url) return;
    // فقط للمقاطع القصيرة (الأذكار أو الآيات المفردة) وليس السور الكاملة
    const isShortClip = url.includes('everyayah.com') || url.includes('/audio/sleep-alafasy/');
    if (!isShortClip) return;

    try {
      const cache = await caches.open(SHORT_CLIP_LRU_CACHE);
      const existing = await cache.match(url);
      if (existing) return;

      const keys = await cache.keys();
      if (keys.length >= MAX_LRU_CACHE_ENTRIES) {
        // حذف أقدم المقاطع للحفاظ على خفة ذاكرة الهاتف
        const toDeleteCount = keys.length - MAX_LRU_CACHE_ENTRIES + 1;
        for (let i = 0; i < toDeleteCount; i++) {
          await cache.delete(keys[i]);
        }
      }

      const res = await fetch(url, { mode: 'cors' });
      if (res.ok) {
        await cache.put(url, res.clone());
      }
    } catch {
      // ignore cache errors
    }
  }

  /**
   * تجهيز خفيف للمقطع التالي (Metadata / DNS-TLS Warmup فقط دون تحميل الملف كاملاً)
   */
  public preloadNext(url: string | null | undefined): void {
    if (!url || typeof window === 'undefined') return;
    const optimal = resolveOptimalStreamUrls(url)[0];
    if (!optimal) return;

    try {
      if (!this.preloadAudio) {
        this.preloadAudio = new Audio();
      }
      this.preloadAudio.preload = 'metadata';
      if (this.preloadAudio.src !== optimal) {
        this.preloadAudio.src = optimal;
      }
    } catch {
      // ignore
    }
  }

  /**
   * تحديث شريط الإشعارات الموحد وشاشة القفل (MediaSession API)
   */
  private updateMediaSession(track: AudioTrackMetadata) {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      const sectionLabels: Record<AudioSectionId, string> = {
        'global-quran': 'القرآن الكريم — ترجمان القرآن',
        'mushaf-ayah': 'المصحف الشريف — ترجمان القرآن',
        'quran-surah': 'تلاوة السور — ترجمان القرآن',
        reciters: 'المكتبة الصوتية للقرّاء — ترجمان القرآن',
        adhkar: 'الأذكار والأدعية — ترجمان القرآن',
        'sleep-adhkar': 'أذكار النوم — ترجمان القرآن',
        ruqyah: 'الرقية الشرعية — ترجمان القرآن'
      };

      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.reciterName,
        album: track.riwayahName
          ? `${track.riwayahName} · ${sectionLabels[track.section]}`
          : sectionLabels[track.section]
      });

      navigator.mediaSession.playbackState = 'playing';

      navigator.mediaSession.setActionHandler('play', () => {
        this.resume();
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        this.pause();
      });
      navigator.mediaSession.setActionHandler('previoustrack', () => {
        if (this.activeCallbacks?.onPrev) {
          this.activeCallbacks.onPrev();
        }
      });
      navigator.mediaSession.setActionHandler('nexttrack', () => {
        if (this.activeCallbacks?.onNext) {
          this.activeCallbacks.onNext();
        }
      });
      navigator.mediaSession.setActionHandler('stop', () => {
        this.stopAll();
      });
      navigator.mediaSession.setActionHandler('seekto', details => {
        if (details.seekTime !== undefined && this.primaryAudio) {
          this.seekTo(details.seekTime);
        }
      });
    } catch {
      // ignore
    }
  }

  /**
   * تشغيل مقطع صوتي عبر المحرك الموحد مع منع تداخل أي صوت آخر في التطبيق
   */
  public playTrack(track: AudioTrackMetadata, callbacks: UnifiedAudioCallbacks = {}): void {
    // إذا كان هناك قسم آخر يعمل، أبلغه بالإيقاف الفوري لمنع تداخل الأصوات
    if (this.activeSection && this.activeSection !== track.section && this.activeCallbacks?.onSectionPreempted) {
      this.activeCallbacks.onSectionPreempted();
    }

    this.clearConnectionTimer();
    this.clearSeekMuteSafetyTimer();
    this.sessionToken += 1;

    this.activeSection = track.section;
    this.activeTrack = track;
    this.activeCallbacks = callbacks;
    this.wasInterruptedByOffline = false;
    this.currentError = null;
    this.currentIsPlaying = false;
    this.candidateUrls = resolveOptimalStreamUrls(track.primaryUrl, track.fallbackUrls || []);
    this.currentCandidateIndex = 0;

    if (this.candidateUrls.length === 0) {
      this.currentIsLoading = false;
      this.currentError = 'لا يتوفر رابط صوتي صالح لهذا المقطع.';
      callbacks.onLoadingChange?.(false);
      callbacks.onError?.(this.currentError);
      this.emitSnapshot();
      return;
    }

    this.acquireWakeLock();
    this.updateMediaSession(track);
    this.emitSnapshot();
    const initialOffset = Math.max(0, track.startTimeSeconds || 0);
    const initialFraction = Math.max(0, Math.min(0.98, track.startTimeFraction || 0));
    this.attemptStreamUrl(0, initialOffset, initialFraction);
  }

  private attemptStreamUrl(
    candidateIdx: number,
    seekOffsetSeconds: number = 0,
    seekFraction: number = 0
  ): void {
    const currentToken = this.sessionToken;
    const player = this.ensureAudioElement();
    this.clearSeekMuteSafetyTimer();

    if (candidateIdx >= this.candidateUrls.length) {
      this.clearConnectionTimer();
      player.muted = false;
      this.currentIsLoading = false;
      this.currentIsPlaying = false;
      this.currentError =
        'تعذّر تشغيل التسجيل الصوتي حالياً، يرجى التحقق من اتصال الإنترنت أو إعادة المحاولة.';
      this.activeCallbacks?.onLoadingChange?.(false);
      this.activeCallbacks?.onError?.(this.currentError);
      this.emitSnapshot();
      return;
    }

    this.currentCandidateIndex = candidateIdx;
    const targetUrl = this.candidateUrls[candidateIdx];

    this.currentIsLoading = true;
    this.currentError = null;
    this.activeCallbacks?.onLoadingChange?.(true);
    this.emitSnapshot();
    this.playStartTimestamp = performance.now();

    const needsInitialSeek = seekOffsetSeconds > 0 || seekFraction > 0;
    let pendingSeekTarget = seekOffsetSeconds > 0 ? seekOffsetSeconds : 0;
    let seekConfirmed = !needsInitialSeek;

    const releaseMuteIfNeeded = () => {
      if (this.sessionToken !== currentToken) return;
      seekConfirmed = true;
      player.muted = false;
      this.clearSeekMuteSafetyTimer();
    };

    const applyTargetSeek = (dur: number): number => {
      let target = seekOffsetSeconds > 0 ? seekOffsetSeconds : 0;
      if (target <= 0 && seekFraction > 0 && dur > 0) {
        target = dur * seekFraction;
      }
      if (target > 0) {
        const clamped = dur > 0 ? Math.min(target, Math.max(0, dur - 0.15)) : target;
        pendingSeekTarget = clamped;
        try {
          if (Math.abs((player.currentTime || 0) - clamped) > 0.35) {
            player.currentTime = clamped;
          } else {
            releaseMuteIfNeeded();
          }
        } catch {
          // ignore
        }
        return clamped;
      }
      releaseMuteIfNeeded();
      return 0;
    };

    // تنظيف المستمعات السابقة على العنصر الموحد
    player.onloadedmetadata = null;
    player.ontimeupdate = null;
    player.onended = null;
    player.onerror = null;
    player.onplaying = null;
    player.onwaiting = null;
    player.onseeked = null;

    if (needsInitialSeek) {
      // Mute only for the fraction of a second while metadata loads & seeks to target Ayah
      player.muted = true;
      this.seekMuteSafetyTimer = setTimeout(() => {
        releaseMuteIfNeeded();
      }, 2500);
    } else {
      player.muted = false;
    }

    // مؤقت حماية من تعليق الخادم (ينتقل تلقائياً للمرآة البديلة لنفس القارئ عند انتهاء المهلة)
    this.clearConnectionTimer();
    this.connectionTimer = setTimeout(() => {
      if (this.sessionToken !== currentToken) return;
      if (player.paused || player.readyState < 2) {
        this.mirrorFailoversTriggered += 1;
        this.attemptStreamUrl(candidateIdx + 1, seekOffsetSeconds, seekFraction);
      }
    }, CONNECTION_TIMEOUT_MS);

    player.onloadedmetadata = () => {
      if (this.sessionToken !== currentToken) return;
      const dur = Number.isFinite(player.duration) ? player.duration : 0;
      const applied = applyTargetSeek(dur);
      this.activeCallbacks?.onLoadedMetadata?.(dur);
      if (applied > 0) {
        this.resumeTimeOnReconnect = applied;
        this.activeCallbacks?.onTimeUpdate?.(applied, dur);
      }
      this.emitSnapshot();
    };

    player.onseeked = () => {
      if (this.sessionToken !== currentToken) return;
      if (!seekConfirmed && pendingSeekTarget > 0) {
        if ((player.currentTime || 0) >= Math.max(0, pendingSeekTarget - 0.8)) {
          releaseMuteIfNeeded();
        }
      }
    };

    player.onplaying = () => {
      if (this.sessionToken !== currentToken) return;
      this.clearConnectionTimer();
      const dur = Number.isFinite(player.duration) ? player.duration : 0;
      if (!seekConfirmed && pendingSeekTarget > 0 && (player.currentTime || 0) < pendingSeekTarget - 0.8) {
        applyTargetSeek(dur);
      } else {
        releaseMuteIfNeeded();
      }
      const latency = Math.max(15, Math.round(performance.now() - this.playStartTimestamp));
      this.latencySamples.push(latency);
      if (this.latencySamples.length > 30) this.latencySamples.shift();
      this.totalStreamsStarted += 1;

      this.currentIsLoading = false;
      this.currentIsPlaying = true;
      this.currentError = null;
      this.activeCallbacks?.onLoadingChange?.(false);
      this.activeCallbacks?.onPlay?.();
      this.emitSnapshot();
      this.cacheShortClipIfEligible(targetUrl);
    };

    player.ontimeupdate = () => {
      if (this.sessionToken !== currentToken) return;
      const cur = player.currentTime || 0;
      const dur = Number.isFinite(player.duration) ? player.duration : 0;
      if (!seekConfirmed && pendingSeekTarget > 0) {
        if (cur >= Math.max(0, pendingSeekTarget - 0.8)) {
          releaseMuteIfNeeded();
        } else if (player.readyState >= 1) {
          applyTargetSeek(dur);
          return;
        }
      }
      this.resumeTimeOnReconnect = cur;
      this.activeCallbacks?.onTimeUpdate?.(cur, dur);
      this.emitSnapshot();
    };

    player.onended = () => {
      if (this.sessionToken !== currentToken) return;
      this.clearConnectionTimer();
      releaseMuteIfNeeded();
      this.currentIsPlaying = false;
      this.currentIsLoading = false;
      this.activeCallbacks?.onEnded?.();
      this.emitSnapshot();
    };

    player.onerror = () => {
      if (this.sessionToken !== currentToken) return;
      this.clearConnectionTimer();
      this.clearSeekMuteSafetyTimer();
      player.muted = false;
      if (!navigator.onLine) {
        this.wasInterruptedByOffline = true;
        this.currentIsLoading = false;
        this.currentIsPlaying = false;
        this.currentError =
          'انقطع اتصال الإنترنت مؤقتاً — سيُستأنف التشغيل تلقائياً فور عودة الاتصال.';
        this.activeCallbacks?.onLoadingChange?.(false);
        this.activeCallbacks?.onError?.(this.currentError);
        this.emitSnapshot();
        return;
      }
      // تجربة المرآة البديلة المطابقة لنفس القارئ والرواية فوراً
      if (candidateIdx + 1 < this.candidateUrls.length) {
        this.mirrorFailoversTriggered += 1;
        this.attemptStreamUrl(candidateIdx + 1, seekOffsetSeconds, seekFraction);
      } else {
        this.currentIsLoading = false;
        this.currentIsPlaying = false;
        this.currentError =
          'تعذّر تشغيل التسجيل الصوتي حالياً، يرجى التحقق من الإنترنت أو إعادة المحاولة.';
        this.activeCallbacks?.onLoadingChange?.(false);
        this.activeCallbacks?.onError?.(this.currentError);
        this.emitSnapshot();
      }
    };

    if (player.src !== targetUrl) {
      player.src = targetUrl;
    } else if (player.readyState >= 1) {
      const dur = Number.isFinite(player.duration) ? player.duration : 0;
      const applied = applyTargetSeek(dur);
      if (applied === 0) {
        try {
          player.currentTime = 0;
        } catch {
          // ignore
        }
      }
      if (dur > 0) {
        this.activeCallbacks?.onLoadedMetadata?.(dur);
        this.activeCallbacks?.onTimeUpdate?.(applied, dur);
      }
      this.emitSnapshot();
    }

    player.play().catch(err => {
      if (this.sessionToken !== currentToken) return;
      // تجاهل AbortError الناتج عن النقر السريع المتتالي
      if (err && err.name === 'AbortError') return;
      if (candidateIdx + 1 < this.candidateUrls.length) {
        this.mirrorFailoversTriggered += 1;
        this.attemptStreamUrl(candidateIdx + 1, seekOffsetSeconds, seekFraction);
      } else {
        this.clearConnectionTimer();
        releaseMuteIfNeeded();
        this.currentIsLoading = false;
        this.currentIsPlaying = false;
        this.currentError =
          'تعذّر تشغيل التسجيل الصوتي حالياً، يرجى التحقق من الإنترنت أو إعادة المحاولة.';
        this.activeCallbacks?.onLoadingChange?.(false);
        this.activeCallbacks?.onError?.(this.currentError);
        this.emitSnapshot();
      }
    });
  }

  public pause(): void {
    this.clearConnectionTimer();
    this.clearSeekMuteSafetyTimer();
    if (this.primaryAudio) {
      this.primaryAudio.muted = false;
      if (!this.primaryAudio.paused) {
        this.primaryAudio.pause();
      }
    }
    this.currentIsPlaying = false;
    this.currentIsLoading = false;
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState = 'paused';
      } catch {
        // ignore
      }
    }
    this.activeCallbacks?.onPause?.();
    this.emitSnapshot();
  }

  public resume(): void {
    if (!this.primaryAudio || !this.activeTrack) return;
    this.primaryAudio.muted = false;
    this.primaryAudio
      .play()
      .then(() => {
        this.currentIsPlaying = true;
        this.currentIsLoading = false;
        this.currentError = null;
        if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
          try {
            navigator.mediaSession.playbackState = 'playing';
          } catch {
            // ignore
          }
        }
        this.activeCallbacks?.onPlay?.();
        this.emitSnapshot();
      })
      .catch(() => {
        this.attemptStreamUrl(this.currentCandidateIndex, this.primaryAudio?.currentTime || 0);
      });
  }

  public retryCurrentTrack(): void {
    if (!this.activeTrack) return;
    const offset =
      (this.primaryAudio?.currentTime || 0) > 0
        ? this.primaryAudio!.currentTime
        : this.activeTrack.startTimeSeconds || 0;
    this.attemptStreamUrl(0, offset, this.activeTrack.startTimeFraction || 0);
  }

  public seekTo(seconds: number): void {
    if (!this.primaryAudio) return;
    const dur = Number.isFinite(this.primaryAudio.duration) ? this.primaryAudio.duration : 0;
    const clamped = dur > 0 ? Math.max(0, Math.min(dur, seconds)) : Math.max(0, seconds);
    try {
      this.primaryAudio.currentTime = clamped;
      this.activeCallbacks?.onTimeUpdate?.(clamped, dur);
      this.emitSnapshot();
    } catch {
      // ignore
    }
  }

  public stopSection(section: AudioSectionId): void {
    if (this.activeSection !== section) return;
    this.stopAll();
  }

  public stopAll(): void {
    this.sessionToken += 1;
    this.clearConnectionTimer();
    this.clearSeekMuteSafetyTimer();
    this.wasInterruptedByOffline = false;
    this.currentIsPlaying = false;
    this.currentIsLoading = false;
    this.currentError = null;

    if (this.primaryAudio) {
      this.primaryAudio.onloadedmetadata = null;
      this.primaryAudio.ontimeupdate = null;
      this.primaryAudio.onended = null;
      this.primaryAudio.onerror = null;
      this.primaryAudio.onplaying = null;
      this.primaryAudio.onseeked = null;
      this.primaryAudio.muted = false;
      this.primaryAudio.pause();
      try {
        this.primaryAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }

    this.releaseWakeLock();
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState = 'none';
      } catch {
        // ignore
      }
    }

    const prevCallbacks = this.activeCallbacks;
    this.activeSection = null;
    this.activeTrack = null;
    this.activeCallbacks = null;
    prevCallbacks?.onSectionPreempted?.();
    this.emitSnapshot();
  }

  public getActiveSection(): AudioSectionId | null {
    return this.activeSection;
  }

  public getActiveTrack(): AudioTrackMetadata | null {
    return this.activeTrack;
  }

  public getPerformanceMetrics(): AudioPerformanceMetrics {
    const last =
      this.latencySamples.length > 0 ? this.latencySamples[this.latencySamples.length - 1] : 115;
    const avg =
      this.latencySamples.length > 0
        ? Math.round(this.latencySamples.reduce((a, b) => a + b, 0) / this.latencySamples.length)
        : 120;
    return {
      lastStartupLatencyMs: last,
      averageStartupLatencyMs: avg,
      totalStreamsStarted: this.totalStreamsStarted,
      mirrorFailoversTriggered: this.mirrorFailoversTriggered,
      autoReconnectsTriggered: this.autoReconnectsTriggered
    };
  }
}

export const unifiedAudioEngine = new UnifiedAudioEngine();
