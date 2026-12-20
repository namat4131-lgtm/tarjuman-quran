import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ArrowRight,
  Plus,
  KeyRound,
  Globe,
  Users,
  Copy,
  Share2,
  ChevronLeft,
  Check,
  X
} from 'lucide-react';
import { sounds } from '../utils/audio';

export interface CampaignParticipant {
  id: string;
  name: string;
  count: number;
  isCurrentUser?: boolean;
}

export interface CampaignContributionLog {
  id: string;
  participantName: string;
  addedCount: number;
  timeLabel: string;
  timestamp: number;
}

export interface CollectiveCampaign {
  id: string;
  code: string;
  title: string;
  dhikrText: string;
  targetCount: number;
  totalCount: number;
  myCount: number;
  status: string;
  isJoined: boolean;
  participantsList: CampaignParticipant[];
  contributionLogs: CampaignContributionLog[];
  badge?: string;
  description?: string;
}

import { Theme } from '../types';

interface DhikrGroupViewProps {
  onBack?: () => void;
  theme?: Theme;
}

const STORAGE_KEY_CAMPAIGNS = 'nur_dhikr_group_campaigns_v4';
const STORAGE_KEY_USERNAME = 'nur_dhikr_group_username_v4';

function formatArabicTimeLabel(date: Date = new Date()): string {
  const hours24 = date.getHours();
  const minutes = date.getMinutes();
  const period = hours24 >= 12 ? 'م' : 'ص';
  const hours12 = hours24 % 12 || 12;
  const hStr = String(hours12).padStart(2, '0');
  const mStr = String(minutes).padStart(2, '0');
  const toEasternDigits = (s: string) =>
    s.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
  return `${toEasternDigits(hStr)}:${toEasternDigits(mStr)} ${period}`;
}

/**
 * Custom Tasbih Bead Ring Icon (matching the exact 8-bead ring with top tassel in reference screenshots)
 */
const TasbihBeadsIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    {/* Top Shahid / Tassel */}
    <path
      d="M16 3.5V7.5M14.5 4.5H17.5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    {/* Ring Path */}
    <circle
      cx="16"
      cy="17.5"
      r="8.2"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeOpacity="0.65"
    />
    {/* 8 Beads around the ring */}
    <circle cx="16" cy="9.3" r="1.7" fill="currentColor" />
    <circle cx="21.8" cy="11.7" r="1.7" fill="currentColor" />
    <circle cx="24.2" cy="17.5" r="1.7" fill="currentColor" />
    <circle cx="21.8" cy="23.3" r="1.7" fill="currentColor" />
    <circle cx="16" cy="25.7" r="1.7" fill="currentColor" />
    <circle cx="10.2" cy="23.3" r="1.7" fill="currentColor" />
    <circle cx="7.8" cy="17.5" r="1.7" fill="currentColor" />
    <circle cx="10.2" cy="11.7" r="1.7" fill="currentColor" />
  </svg>
);

/**
 * Concentric Target Icon (matching reference bottom bar & campaign cards)
 */
const TargetBullseyeIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.7" />
    <circle cx="12" cy="12" r="5" stroke="currentColor" strokeWidth="1.7" />
    <circle cx="12" cy="12" r="1.8" fill="currentColor" />
  </svg>
);

/**
 * Crescent Moon Log Icon (matching سجل المساهمات header icon in reference)
 */
const CrescentLogIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.45" />
    <path
      d="M13.5 5.5C10.2 6.2 8 9.1 8 12.5C8 15.9 10.2 18.8 13.5 19.5C11.8 18.1 10.8 15.5 10.8 12.5C10.8 9.5 11.8 6.9 13.5 5.5Z"
      fill="currentColor"
    />
  </svg>
);

const INITIAL_COLLECTIVE_CAMPAIGNS: CollectiveCampaign[] = [
  {
    id: 'milyon-istighfar',
    code: 'MILYON',
    title: 'مليون استغفار',
    dhikrText: 'أستغفر الله',
    targetCount: 1000000,
    totalCount: 631,
    myCount: 211,
    status: 'جارية',
    isJoined: true,
    badge: '🌧️ غيث المغفرة',
    description: '«فَقُلْتُ اسْتَغْفِرُوا رَبَّكُمْ إِنَّهُ كَانَ غَفَّارًا»',
    participantsList: [
      { id: 'p-1', name: 'نبا', count: 375, isCurrentUser: false },
      { id: 'p-me', name: 'مشارك', count: 211, isCurrentUser: true },
      { id: 'p-3', name: 'مشارك', count: 45, isCurrentUser: false },
      { id: 'p-4', name: 'مشارك', count: 0, isCurrentUser: false }
    ],
    contributionLogs: [
      { id: 'l-1', participantName: 'مشارك', addedCount: 1, timeLabel: '٠٧:٥٣ م', timestamp: 1700000006000 },
      { id: 'l-2', participantName: 'مشارك', addedCount: 3, timeLabel: '٠٧:٥٣ م', timestamp: 1700000005000 },
      { id: 'l-3', participantName: 'مشارك', addedCount: 3, timeLabel: '٠٧:٥٣ م', timestamp: 1700000004000 },
      { id: 'l-4', participantName: 'مشارك', addedCount: 2, timeLabel: '٠٧:٥٣ م', timestamp: 1700000003000 },
      { id: 'l-5', participantName: 'مشارك', addedCount: 2, timeLabel: '٠٧:٥٣ م', timestamp: 1700000002000 },
      { id: 'l-6', participantName: 'مشارك', addedCount: 3, timeLabel: '٠٧:٥٣ م', timestamp: 1700000001000 }
    ]
  },
  {
    id: 'salawat',
    code: 'SALAWAT',
    title: 'حملة مليون صلاة على النبي ﷺ',
    dhikrText: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',
    targetCount: 1000000,
    totalCount: 842190,
    myCount: 0,
    status: 'جارية',
    isJoined: true,
    badge: '💚 الحملة الكبرى',
    description: '«مَنْ صَلَّى عَلَيَّ صَلَاةً، صَلَّى اللَّهُ عَلَيْهِ بِهَا عَشْرًا»',
    participantsList: [
      { id: 's-1', name: 'أبو عبد الله', count: 420100, isCurrentUser: false },
      { id: 's-2', name: 'أم عبد الرحمن', count: 312090, isCurrentUser: false },
      { id: 's-3', name: 'مشارك', count: 110000, isCurrentUser: false },
      { id: 'p-me', name: 'مشارك', count: 0, isCurrentUser: true }
    ],
    contributionLogs: [
      { id: 'sl-1', participantName: 'أبو عبد الله', addedCount: 33, timeLabel: '٠٨:١٥ م', timestamp: 1700000010000 },
      { id: 'sl-2', participantName: 'أم عبد الرحمن', addedCount: 100, timeLabel: '٠٨:١٢ م', timestamp: 1700000009000 },
      { id: 'sl-3', participantName: 'مشارك', addedCount: 10, timeLabel: '٠٨:٠٥ م', timestamp: 1700000008000 }
    ]
  },
  {
    id: 'hawqala',
    code: 'HAWQALA',
    title: 'حملة كنز الجنة (الحوقلة)',
    dhikrText: 'لا حول ولا قوة إلا بالله',
    targetCount: 300000,
    totalCount: 214600,
    myCount: 0,
    status: 'جارية',
    isJoined: true,
    badge: '💎 كنز الجنة',
    description: '«لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ كَنْزٌ مِنْ كُنُوزِ الْجَنَّةِ»',
    participantsList: [
      { id: 'h-1', name: 'مشارك', count: 120400, isCurrentUser: false },
      { id: 'h-2', name: 'مشارك', count: 94200, isCurrentUser: false },
      { id: 'p-me', name: 'مشارك', count: 0, isCurrentUser: true }
    ],
    contributionLogs: [
      { id: 'hl-1', participantName: 'مشارك', addedCount: 5, timeLabel: '٠٦:٤٠ م', timestamp: 1700000007000 },
      { id: 'hl-2', participantName: 'مشارك', addedCount: 12, timeLabel: '٠٦:٣٨ م', timestamp: 1700000006500 }
    ]
  }
];

export const DhikrGroupView: React.FC<DhikrGroupViewProps> = ({ onBack, theme = 'light' }) => {
  const isLight = theme === 'light';
  // User Name in Campaigns
  const [userName, setUserName] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_USERNAME) || '';
    } catch {
      return '';
    }
  });

  // Campaigns List State (preserving previous data & user contributions)
  const [campaigns, setCampaigns] = useState<CollectiveCampaign[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CAMPAIGNS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return INITIAL_COLLECTIVE_CAMPAIGNS;
  });

  // Currently opened campaign ID (null = Lobby screen; string = Campaign Detail screen)
  const [activeCampaignId, setActiveCampaignId] = useState<string | null>(null);

  // Join by code input
  const [joinCodeInput, setJoinCodeInput] = useState<string>('');
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Create New Campaign Modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('');
  const [newDhikrText, setNewDhikrText] = useState<string>('أستغفر الله');
  const [newTargetCount, setNewTargetCount] = useState<string>('1000000');

  // Tap animation state for the central Tasbih sphere
  const [isTapActive, setIsTapActive] = useState<boolean>(false);
  const tapTimerRef = useRef<number | null>(null);
  const lastTapRef = useRef<number>(0);
  const pointerHandledRef = useRef<boolean>(false);

  // Persist campaigns
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CAMPAIGNS, JSON.stringify(campaigns));
    } catch {
      // ignore
    }
  }, [campaigns]);

  // Persist userName and sync current user's display name in joined campaigns
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_USERNAME, userName);
    } catch {
      // ignore
    }
    const cleanName = userName.trim() || 'مشارك';
    setCampaigns((prev) =>
      prev.map((camp) => ({
        ...camp,
        participantsList: camp.participantsList.map((p) =>
          p.isCurrentUser ? { ...p, name: cleanName } : p
        )
      }))
    );
  }, [userName]);

  const showToast = (msg: string) => {
    setFeedbackBanner(msg);
    window.setTimeout(() => {
      setFeedbackBanner((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const activeCampaign = useMemo(
    () => campaigns.find((c) => c.id === activeCampaignId) || null,
    [campaigns, activeCampaignId]
  );

  const myJoinedCampaigns = useMemo(
    () => campaigns.filter((c) => c.isJoined),
    [campaigns]
  );

  // Increment handler for active campaign
  const handleContribute = (campId: string, amount: number = 1) => {
    const now = performance.now();
    if (amount === 1 && now - lastTapRef.current < 140) {
      return;
    }
    lastTapRef.current = now;

    // Visual tap feedback
    setIsTapActive(true);
    if (tapTimerRef.current !== null) {
      window.clearTimeout(tapTimerRef.current);
    }
    tapTimerRef.current = window.setTimeout(() => {
      setIsTapActive(false);
    }, 140);

    const displayUser = userName.trim() || 'مشارك';
    const timeStr = formatArabicTimeLabel(new Date());

    setCampaigns((prev) =>
      prev.map((c) => {
        if (c.id !== campId) return c;

        const nextTotal = c.totalCount + amount;
        const nextMyCount = c.myCount + amount;

        // Update participant entry
        const hasMe = c.participantsList.some((p) => p.isCurrentUser);
        const updatedParticipants = hasMe
          ? c.participantsList.map((p) =>
              p.isCurrentUser
                ? { ...p, name: displayUser, count: nextMyCount }
                : p
            )
          : [
              ...c.participantsList,
              { id: 'p-me', name: displayUser, count: nextMyCount, isCurrentUser: true }
            ];

        // Sort participants descending by count while preserving stability
        const sortedParticipants = [...updatedParticipants].sort((a, b) => b.count - a.count);

        // Update or prepend contribution log
        const newLog: CampaignContributionLog = {
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          participantName: displayUser,
          addedCount: amount,
          timeLabel: timeStr,
          timestamp: Date.now()
        };

        return {
          ...c,
          isJoined: true,
          totalCount: nextTotal,
          myCount: nextMyCount,
          participantsList: sortedParticipants,
          contributionLogs: [newLog, ...c.contributionLogs.slice(0, 29)]
        };
      })
    );

    sounds.playBeadClick();
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(18);
      } catch {
        // ignore
      }
    }
  };

  const handleSpherePointerDown = (e: React.PointerEvent<HTMLButtonElement>, campId: string) => {
    if (!e.isPrimary) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointerHandledRef.current = true;
    handleContribute(campId, 1);
  };

  const handleSphereClick = (e: React.MouseEvent<HTMLButtonElement>, campId: string) => {
    if (pointerHandledRef.current) {
      pointerHandledRef.current = false;
      return;
    }
    if (e.detail === 0) {
      handleContribute(campId, 1);
    }
  };

  // Join campaign by code
  const handleJoinByCode = () => {
    const cleanCode = joinCodeInput.trim().toUpperCase();
    if (!cleanCode) {
      showToast('يرجى إدخال رمز الحملة أولاً');
      return;
    }

    const found = campaigns.find(
      (c) => c.code.toUpperCase() === cleanCode || c.title.includes(joinCodeInput.trim())
    );

    if (found) {
      setCampaigns((prev) =>
        prev.map((c) => (c.id === found.id ? { ...c, isJoined: true } : c))
      );
      setJoinCodeInput('');
      setActiveCampaignId(found.id);
    } else {
      // Create & join a campaign with this custom code so any friend code works seamlessly
      const displayUser = userName.trim() || 'مشارك';
      const customCamp: CollectiveCampaign = {
        id: `camp-${Date.now()}`,
        code: cleanCode.slice(0, 10),
        title: `ورد جماعي (${cleanCode})`,
        dhikrText: 'أستغفر الله',
        targetCount: 100000,
        totalCount: 0,
        myCount: 0,
        status: 'جارية',
        isJoined: true,
        participantsList: [
          { id: 'p-me', name: displayUser, count: 0, isCurrentUser: true }
        ],
        contributionLogs: []
      };
      setCampaigns((prev) => [customCamp, ...prev]);
      setJoinCodeInput('');
      setActiveCampaignId(customCamp.id);
    }
  };

  // Create new collective dhikr campaign
  const handleCreateCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = newTitle.trim() || 'مليون استغفار';
    const cleanDhikr = newDhikrText.trim() || 'أستغفر الله';
    const parsedTarget = Math.max(100, parseInt(newTargetCount, 10) || 1000000);
    const generatedCode =
      cleanTitle === 'مليون استغفار'
        ? 'MILYON'
        : Math.random().toString(36).substring(2, 8).toUpperCase();

    const displayUser = userName.trim() || 'مشارك';
    const created: CollectiveCampaign = {
      id: `camp-${Date.now()}`,
      code: generatedCode,
      title: cleanTitle,
      dhikrText: cleanDhikr,
      targetCount: parsedTarget,
      totalCount: 0,
      myCount: 0,
      status: 'جارية',
      isJoined: true,
      participantsList: [
        { id: 'p-me', name: displayUser, count: 0, isCurrentUser: true }
      ],
      contributionLogs: []
    };

    setCampaigns((prev) => [created, ...prev]);
    setIsCreateModalOpen(false);
    setNewTitle('');
    setActiveCampaignId(created.id);
  };

  const handleCopyText = async (text: string, keyName: string, toastMessage: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // fallback
    }
    setCopiedKey(keyName);
    showToast(toastMessage);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === keyName ? null : prev));
    }, 2000);
  };

  const handleShareCampaign = async (camp: CollectiveCampaign) => {
    const shareUrl = `${window.location.origin}/?campaign=${camp.code}`;
    const shareText = `شاركنا في حملة الذكر الجماعي «${camp.title}» (${camp.dhikrText}) — رمز الحملة: ${camp.code}\n${shareUrl}`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: camp.title,
          text: shareText,
          url: shareUrl
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    handleCopyText(shareText, 'share-link', 'تم نسخ رابط ورمز الدعوة للمشاركة');
  };

  // ============================================================================
  // VIEW 2: CAMPAIGN DETAILS & LIVE COUNTER SCREEN (Matches Reference 1, 2, 3)
  // ============================================================================
  if (activeCampaign) {
    const remainingCount = Math.max(0, activeCampaign.targetCount - activeCampaign.totalCount);
    const rawPercent =
      activeCampaign.targetCount > 0
        ? (activeCampaign.totalCount / activeCampaign.targetCount) * 100
        : 0;
    const formattedPercent = `${rawPercent.toFixed(2)}%`;
    const progressBarWidth = Math.min(100, Math.max(rawPercent > 0 ? 1.8 : 0, rawPercent));

    return (
      <div
        dir="rtl"
        className={`min-h-screen -mx-4 px-4 pt-1 pb-32 select-none transition-colors ${
          isLight ? 'bg-[#f7f3ea] text-stone-900' : 'bg-[#0a0c0a] text-[#f5f2ea]'
        }`}
      >
        <div className="max-w-xl mx-auto space-y-5">
          {/* Top Toast Notification */}
          {feedbackBanner && (
            <div className="fixed top-[calc(5rem+var(--tj-safe-top))] left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-2xl bg-[#1e5237] border border-[#6ca888]/60 text-[#fbf9f4] text-xs font-bold shadow-2xl">
              {feedbackBanner}
            </div>
          )}

          {/* Header Bar: Right Back Button & Campaign Title | Left Code Pill (MILYON) */}
          <div
            className={`pt-2 pb-4 border-b flex items-center justify-between gap-3 ${
              isLight ? 'border-stone-200' : 'border-[#2a382f]/60'
            }`}
          >
            {/* Right side in RTL: Back circle button + Campaign Title & Subtitle */}
            <div className="flex items-center gap-3.5">
              <button
                type="button"
                onClick={() => setActiveCampaignId(null)}
                className={`w-12 h-12 rounded-full border flex items-center justify-center active:scale-95 transition cursor-pointer shrink-0 ${
                  isLight
                    ? 'bg-white border-stone-300 hover:border-emerald-600/60 text-stone-700 shadow-xs'
                    : 'bg-[#141815] border-[#2d3b32] hover:border-[#6ca888]/60 text-[#d4cbb8]'
                }`}
                title="العودة إلى كل الحملات"
              >
                <ArrowRight className={`w-5 h-5 ${isLight ? 'text-stone-700' : 'text-[#c8bfa8]'}`} />
              </button>

              <div className="text-right">
                <h1
                  className={`font-quran text-2xl sm:text-3xl font-bold leading-tight ${
                    isLight ? 'text-stone-900' : 'text-[#f8f5ed]'
                  }`}
                >
                  {activeCampaign.title}
                </h1>
                <p
                  data-no-dom-translate="true"
                  className={`text-xs sm:text-sm font-medium mt-0.5 ${
                    isLight ? 'text-stone-600' : 'text-[#9e9a90]'
                  }`}
                >
                  {activeCampaign.dhikrText} · {activeCampaign.targetCount.toLocaleString('en-US')} هدف
                </p>
              </div>
            </div>

            {/* Left side in RTL: Code Pill Button (e.g. MILYON + Copy Icon) */}
            <button
              type="button"
              onClick={() =>
                handleCopyText(
                  activeCampaign.code,
                  'header-code',
                  `تم نسخ رمز الحملة: ${activeCampaign.code}`
                )
              }
              style={{
                background: isLight
                  ? 'linear-gradient(180deg, #e8f5ee 0%, #d4ecdf 100%)'
                  : 'linear-gradient(180deg, #21382b 0%, #15261c 100%)'
              }}
              className={`px-4 py-2 rounded-full border font-mono text-xs sm:text-sm font-bold tracking-wider flex items-center gap-2 active:scale-95 transition cursor-pointer shrink-0 shadow-sm ${
                isLight
                  ? 'border-emerald-400/70 hover:border-emerald-600 text-emerald-900'
                  : 'border-[#4d8464]/55 hover:border-[#6ca888] text-[#e8e2d5]'
              }`}
              title="نسخ رمز الحملة"
            >
              {copiedKey === 'header-code' ? (
                <Check className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-700' : 'text-[#6ca888]'}`} />
              ) : (
                <Copy className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-700' : 'text-[#b5c9bc]'}`} />
              )}
              <span data-no-dom-translate="true">{activeCampaign.code}</span>
            </button>
          </div>

          {/* Main Summary Card (الإجمالي المُسجَّل + Progress Bar + 3 Stat Boxes) */}
          <div
            style={{
              background: isLight
                ? 'radial-gradient(circle at 50% 0%, rgba(16, 185, 129, 0.14) 0%, rgba(255, 253, 249, 0.98) 60%, rgba(250, 246, 238, 1) 100%)'
                : 'radial-gradient(circle at 50% 0%, rgba(61, 125, 91, 0.24) 0%, rgba(22, 34, 27, 0.94) 55%, rgba(15, 19, 16, 0.98) 100%)'
            }}
            className={`rounded-[28px] border p-5 sm:p-6 shadow-2xl space-y-5 ${
              isLight ? 'border-emerald-300/80 shadow-stone-200/70' : 'border-[#3d7d5b]/35'
            }`}
          >
            {/* Top Center Total Counter */}
            <div className="text-center space-y-1.5 pt-1">
              <p className={`text-xs sm:text-sm font-medium ${isLight ? 'text-stone-600' : 'text-[#a6a298]'}`}>
                الإجمالي المُسجَّل
              </p>
              <div
                data-no-dom-translate="true"
                className={`font-serif text-5xl sm:text-6xl font-bold tabular-nums tracking-tight leading-none py-1 ${
                  isLight ? 'text-stone-900' : 'text-[#fbf9f4]'
                }`}
              >
                {activeCampaign.totalCount.toLocaleString('en-US')}
              </div>
              <p
                data-no-dom-translate="true"
                className={`text-xs sm:text-sm font-semibold ${isLight ? 'text-emerald-700' : 'text-[#8bc4a3]'}`}
              >
                من هدف {activeCampaign.targetCount.toLocaleString('en-US')}
              </p>
            </div>

            {/* Progress Track & Remaining / Percentage Row */}
            <div className="space-y-2">
              <div
                dir="rtl"
                data-preserve-dir="true"
                className={`w-full h-3 rounded-full border overflow-hidden flex justify-start p-0.5 ${
                  isLight ? 'bg-stone-200/80 border-stone-300' : 'bg-[#090c0a]/90 border-white/10'
                }`}
              >
                <div
                  style={{
                    width: `${progressBarWidth}%`,
                    background: 'linear-gradient(90deg, #6ca888 0%, #3d7d5b 100%)',
                    boxShadow: '0 0 10px rgba(108, 168, 136, 0.65)'
                  }}
                  className="h-full rounded-full transition-all duration-300"
                />
              </div>

              <div
                data-no-dom-translate="true"
                className={`flex items-center justify-between text-xs font-mono px-0.5 ${
                  isLight ? 'text-stone-600' : 'text-[#9e9a90]'
                }`}
              >
                <span>{formattedPercent}</span>
                <span>المتبقي {remainingCount.toLocaleString('en-US')}</span>
              </div>
            </div>

            {/* 3 Stat Mini-Cards Row: المشاركون (Right) | مساهمتي (Middle) | حالة الحملة (Left) */}
            <div className="grid grid-cols-3 gap-2.5 pt-1">
              {/* Right Box in RTL: المشاركون */}
              <div
                className={`rounded-2xl border py-3.5 px-2 text-center space-y-1 ${
                  isLight ? 'bg-white border-stone-200 shadow-2xs' : 'bg-[#141916]/90 border-white/10'
                }`}
              >
                <span className={`block text-[11px] sm:text-xs ${isLight ? 'text-stone-600' : 'text-[#9e9a90]'}`}>
                  المشاركون
                </span>
                <span
                  data-no-dom-translate="true"
                  className={`block font-serif text-lg sm:text-xl font-bold tabular-nums ${
                    isLight ? 'text-stone-900' : 'text-[#fbf9f4]'
                  }`}
                >
                  {activeCampaign.participantsList.length}
                </span>
              </div>

              {/* Middle Box: مساهمتي */}
              <div
                className={`rounded-2xl border py-3.5 px-2 text-center space-y-1 ${
                  isLight
                    ? 'bg-emerald-50/70 border-emerald-300 shadow-2xs'
                    : 'bg-[#141916]/90 border-[#3d7d5b]/30'
                }`}
              >
                <span className={`block text-[11px] sm:text-xs ${isLight ? 'text-stone-600' : 'text-[#9e9a90]'}`}>
                  مساهمتي
                </span>
                <span
                  data-no-dom-translate="true"
                  className={`block font-serif text-lg sm:text-xl font-bold tabular-nums ${
                    isLight ? 'text-emerald-800' : 'text-[#8bc4a3]'
                  }`}
                >
                  {activeCampaign.myCount.toLocaleString('en-US')}
                </span>
              </div>

              {/* Left Box in RTL: حالة الحملة */}
              <div
                className={`rounded-2xl border py-3.5 px-2 text-center space-y-1 ${
                  isLight ? 'bg-white border-stone-200 shadow-2xs' : 'bg-[#141916]/90 border-white/10'
                }`}
              >
                <span className={`block text-[11px] sm:text-xs ${isLight ? 'text-stone-600' : 'text-[#9e9a90]'}`}>
                  حالة الحملة
                </span>
                <span className={`block text-base sm:text-lg font-bold ${isLight ? 'text-stone-900' : 'text-[#fbf9f4]'}`}>
                  {activeCampaign.status}
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Central Circular Counter Button (Inspired by Ruh & Rayhan Tasbih Green) */}
          <div className="flex flex-col items-center justify-center py-4 relative">
            <div
              className="relative flex items-center justify-center rounded-full p-5"
              style={{
                background:
                  'radial-gradient(circle, rgba(61, 125, 91, 0.28) 0%, rgba(30, 82, 55, 0.14) 52%, rgba(0, 0, 0, 0) 74%)'
              }}
            >
              <button
                type="button"
                onPointerDown={(e) => handleSpherePointerDown(e, activeCampaign.id)}
                onClick={(e) => handleSphereClick(e, activeCampaign.id)}
                aria-label="اضغط للتسبيح والمساهمة في الحملة"
                style={{
                  touchAction: 'manipulation',
                  WebkitTapHighlightColor: 'transparent',
                  background:
                    'radial-gradient(circle at 50% 35%, #559472 0%, #336e4f 30%, #1b4730 60%, #0e291b 84%, #07160e 100%)',
                  boxShadow: isTapActive
                    ? '0 0 55px rgba(108, 168, 136, 0.42), inset 0 2px 18px rgba(250, 248, 242, 0.35), inset 0 -14px 28px rgba(4, 16, 10, 0.85)'
                    : '0 16px 48px rgba(8, 32, 20, 0.45), 0 0 36px rgba(61, 125, 91, 0.22), inset 0 2px 12px rgba(250, 247, 240, 0.22), inset 0 -14px 28px rgba(4, 16, 10, 0.82)'
                }}
                className={`relative w-72 h-72 sm:w-80 sm:h-80 rounded-full flex flex-col items-center justify-center select-none transition-transform duration-100 focus:outline-none border border-[#6ca888]/45 cursor-pointer ${
                  isTapActive ? 'scale-[0.97]' : 'hover:border-[#8bc4a3]/70'
                }`}
              >
                {/* Concentric subtle rings matching the reference sphere design */}
                <div className="pointer-events-none absolute inset-3.5 rounded-full border border-[#6ca888]/30" />
                <div className="pointer-events-none absolute inset-7 rounded-full border border-[#6ca888]/20" />

                {/* Top Tasbih Bead Icon inside sphere */}
                <TasbihBeadsIcon className="w-7 h-7 text-[#b8d8c5] mb-3 opacity-90" />

                {/* User's Contribution Number in Large Serif */}
                <span
                  data-no-dom-translate="true"
                  style={{
                    textShadow: '0 4px 16px rgba(0, 0, 0, 0.5)'
                  }}
                  className="pointer-events-none font-serif text-6xl sm:text-7xl font-bold tabular-nums text-[#fbf9f4] leading-none"
                >
                  {activeCampaign.myCount}
                </span>

                {/* Dhikr Text Below Number */}
                <span className="pointer-events-none mt-4 text-sm sm:text-base font-medium text-[#d4dfd8] px-6 text-center line-clamp-1">
                  {activeCampaign.dhikrText}
                </span>
              </button>
            </div>

            {/* Caption underneath the circular counter */}
            <p
              className={`text-xs sm:text-sm text-center max-w-md leading-relaxed mt-2 px-4 ${
                isLight ? 'text-stone-600' : 'text-[#8a867e]'
              }`}
            >
              كل ضغطة تُسجَّل كمساهمة واحدة وتُحفَظ على الخادم. العدد بلا حد؛ الهدف تحفيزي فقط.
            </p>
          </div>

          {/* Two Action Buttons Row: مشاركة الرابط (Right in RTL) | + حملة أخرى (Left in RTL) */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            {/* Right Button in RTL: مشاركة الرابط */}
            <button
              type="button"
              onClick={() => handleShareCampaign(activeCampaign)}
              style={{
                background: isLight
                  ? 'linear-gradient(180deg, #2f694b 0%, #1e4d34 100%)'
                  : 'linear-gradient(180deg, #1d3226 0%, #132219 100%)'
              }}
              className="min-h-[52px] rounded-2xl border border-[#4d8464]/50 hover:border-[#6ca888] text-[#f5f2ea] font-bold text-sm sm:text-base flex items-center justify-center gap-2.5 active:scale-95 transition cursor-pointer shadow-md"
            >
              <Share2 className="w-4 h-4 text-[#8bc4a3]" />
              <span>مشاركة الرابط</span>
            </button>

            {/* Left Button in RTL: + حملة أخرى */}
            <button
              type="button"
              onClick={() => setActiveCampaignId(null)}
              className={`min-h-[52px] rounded-2xl border font-bold text-sm sm:text-base flex items-center justify-center gap-2 active:scale-95 transition cursor-pointer ${
                isLight
                  ? 'bg-white border-stone-200 hover:border-emerald-500 text-stone-800 shadow-xs'
                  : 'bg-[#141715] border-white/10 hover:border-[#4d8464]/50 text-[#f5f2ea]'
              }`}
            >
              <Plus className={`w-4 h-4 ${isLight ? 'text-stone-600' : 'text-[#b5b0a6]'}`} />
              <span>حملة أخرى</span>
            </button>
          </div>

          {/* Participants Leaderboard Card: المشاركون (N) */}
          <div
            className={`rounded-[26px] border p-5 space-y-3.5 shadow-xl ${
              isLight ? 'bg-white border-stone-200 shadow-stone-200/50' : 'bg-[#121513] border-white/10'
            }`}
          >
            <div className="flex items-center justify-start gap-2.5 pb-1">
              <Users className={`w-5 h-5 ${isLight ? 'text-emerald-700' : 'text-[#8bc4a3]'}`} />
              <h2 className={`text-base sm:text-lg font-bold ${isLight ? 'text-stone-900' : 'text-[#f5f2ea]'}`}>
                المشاركون ({activeCampaign.participantsList.length})
              </h2>
            </div>

            <div className="space-y-2.5">
              {activeCampaign.participantsList.map((participant, idx) => {
                const isMe = Boolean(participant.isCurrentUser);
                return (
                  <div
                    key={participant.id}
                    style={
                      isMe
                        ? {
                            background: isLight
                              ? 'linear-gradient(90deg, rgba(16, 185, 129, 0.14) 0%, rgba(16, 185, 129, 0.06) 100%)'
                              : 'linear-gradient(90deg, rgba(30, 82, 55, 0.48) 0%, rgba(45, 106, 74, 0.35) 100%)'
                          }
                        : undefined
                    }
                    className={`min-h-[48px] px-4 py-2.5 rounded-2xl border flex items-center justify-between text-sm sm:text-base transition ${
                      isMe
                        ? isLight
                          ? 'border-emerald-400 text-emerald-950 font-bold shadow-2xs'
                          : 'border-[#559472]/55 text-[#fbf9f4] font-bold shadow-xs'
                        : isLight
                        ? 'bg-stone-50 border-stone-200 text-stone-800'
                        : 'bg-[#171b18] border-white/5 text-[#e6e1d6]'
                    }`}
                  >
                    {/* Right side in RTL: Rank & Name */}
                    <span className="font-medium">
                      {idx + 1}. {participant.name}
                    </span>

                    {/* Left side in RTL: Count */}
                    <span
                      data-no-dom-translate="true"
                      className={`font-mono font-bold tabular-nums ${isLight ? 'text-emerald-700' : 'text-[#8bc4a3]'}`}
                    >
                      {participant.count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Contribution Log Card: سجل المساهمات */}
          <div
            className={`rounded-[26px] border p-5 space-y-3.5 shadow-xl ${
              isLight ? 'bg-white border-stone-200 shadow-stone-200/50' : 'bg-[#121513] border-white/10'
            }`}
          >
            <div className="flex items-center justify-start gap-2.5 pb-1">
              <CrescentLogIcon className={`w-5 h-5 ${isLight ? 'text-emerald-700' : 'text-[#8bc4a3]'}`} />
              <h2 className={`text-base sm:text-lg font-bold ${isLight ? 'text-stone-900' : 'text-[#f5f2ea]'}`}>
                سجل المساهمات
              </h2>
            </div>

            <div className="space-y-2.5">
              {activeCampaign.contributionLogs.length === 0 ? (
                <div className={`py-6 text-center text-xs ${isLight ? 'text-stone-500' : 'text-[#8a867e]'}`}>
                  لا توجد مساهمات مسجّلة بعد — اضغط على السبحة للبدء
                </div>
              ) : (
                activeCampaign.contributionLogs.slice(0, 8).map((log) => (
                  <div
                    key={log.id}
                    className={`min-h-[46px] px-4 py-2.5 rounded-2xl border flex items-center justify-between text-xs sm:text-sm ${
                      isLight ? 'bg-stone-50 border-stone-200' : 'bg-[#171b18] border-white/5'
                    }`}
                  >
                    {/* Right side in RTL: مشارك · أضاف X */}
                    <span className={`font-medium ${isLight ? 'text-stone-800' : 'text-[#ded9ce]'}`}>
                      {log.participantName} · أضاف {log.addedCount}
                    </span>

                    {/* Left side in RTL: Time (e.g. ٠٧:٥٣ م) */}
                    <span
                      data-no-dom-translate="true"
                      className={`font-medium ${isLight ? 'text-stone-500' : 'text-[#8a867e]'}`}
                    >
                      {log.timeLabel}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Informational Note Card + نسخ رابط الدعوة Button */}
          <div
            className={`rounded-[26px] border p-5 space-y-4 shadow-xl ${
              isLight ? 'bg-white border-stone-200 shadow-stone-200/50' : 'bg-[#121513] border-white/10'
            }`}
          >
            <p className={`text-xs sm:text-sm leading-relaxed text-right ${isLight ? 'text-stone-600' : 'text-[#9e9a90]'}`}>
              تُحفَظ كل مساهمة باسم صاحبها ووقتها في قاعدة البيانات، والمجموع يُحسب من مجموع مساهمات الأعضاء على الخادم — لا يستطيع جهاز واحد تعديل الإجمالي مباشرة. الحملة أداة لتنظيم المشاركة والتشجيع على الذكر، ولا تُوصف بأنها عبادة جماعية ذات فضل مخصوص إلا بدليل صحيح.
            </p>

            <button
              type="button"
              onClick={() => handleShareCampaign(activeCampaign)}
              className={`w-full min-h-[48px] rounded-2xl border font-bold text-xs sm:text-sm flex items-center justify-center gap-2 active:scale-98 transition cursor-pointer ${
                isLight
                  ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-900'
                  : 'bg-[#181c19] hover:bg-[#1f2621] border-white/10 hover:border-[#4d8464]/50 text-[#e6e1d6]'
              }`}
            >
              <Copy className={`w-4 h-4 ${isLight ? 'text-emerald-700' : 'text-[#8bc4a3]'}`} />
              <span>نسخ رابط الدعوة</span>
            </button>
          </div>

          {/* All Campaigns Button: كل الحملات < */}
          <button
            type="button"
            onClick={() => setActiveCampaignId(null)}
            className={`w-full min-h-[54px] rounded-full border font-bold text-sm sm:text-base flex items-center justify-center gap-2 active:scale-98 transition cursor-pointer shadow-lg ${
              isLight
                ? 'bg-white hover:bg-stone-50 border-stone-200 hover:border-emerald-400 text-stone-800 shadow-stone-200/50'
                : 'bg-[#121513] hover:bg-[#181d1a] border-white/10 hover:border-[#4d8464]/50 text-[#e6e1d6]'
            }`}
          >
            <span>كل الحملات</span>
            <ChevronLeft className={`w-4 h-4 ${isLight ? 'text-stone-500' : 'text-[#9e9a90]'}`} />
          </button>

          {/* Bottom Summary Status Pill Bar */}
          <div
            className={`w-full min-h-[52px] px-5 rounded-full border flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm ${
              isLight
                ? 'bg-white border-stone-200 text-stone-600 shadow-xs'
                : 'bg-[#121513] border-white/10 text-[#a6a298]'
            }`}
          >
            <TargetBullseyeIcon className={`w-4 h-4 shrink-0 ${isLight ? 'text-emerald-700' : 'text-[#8bc4a3]'}`} />
            <span data-no-dom-translate="true">
              الهدف {activeCampaign.targetCount.toLocaleString('en-US')}
            </span>
            <span>·</span>
            <span data-no-dom-translate="true">
              المتبقي {remainingCount.toLocaleString('en-US')}
            </span>
            <span>·</span>
            <Check className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-emerald-700' : 'text-[#8bc4a3]'}`} />
            <span data-no-dom-translate="true" className={`font-semibold ${isLight ? 'text-stone-900' : 'text-[#d6d0c4]'}`}>
              {activeCampaign.totalCount.toLocaleString('en-US')} مُنجز
            </span>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // VIEW 1: COLLECTIVE DHIKR LOBBY SCREEN (Matches Reference 4 & 5)
  // ============================================================================
  return (
    <div
      dir="rtl"
      className={`min-h-screen -mx-4 px-4 pt-1 pb-32 transition-colors ${
        isLight ? 'bg-[#f7f3ea] text-stone-900' : 'bg-[#0a0c0a] text-[#f5f2ea]'
      }`}
    >
      <div className="max-w-xl mx-auto space-y-5">
        {/* Top Toast Notification */}
        {feedbackBanner && (
          <div className="fixed top-[calc(5rem+var(--tj-safe-top))] left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-2xl bg-[#1e5237] border border-[#6ca888]/60 text-[#fbf9f4] text-xs font-bold shadow-2xl">
            {feedbackBanner}
          </div>
        )}

        {/* Top Header Bar: Right Back Circle Button + Title "الذكر الجماعي" & Subtitle */}
        <div
          className={`pt-2 pb-4 border-b flex items-center justify-start gap-3.5 ${
            isLight ? 'border-stone-200' : 'border-[#2a382f]/60'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              if (onBack) onBack();
            }}
            className={`w-12 h-12 rounded-full border flex items-center justify-center active:scale-95 transition cursor-pointer shrink-0 ${
              isLight
                ? 'bg-white border-stone-300 hover:border-emerald-600/60 text-stone-700 shadow-xs'
                : 'bg-[#141815] border-[#2d3b32] hover:border-[#6ca888]/60 text-[#d4cbb8]'
            }`}
            title="رجوع"
          >
            <ArrowRight className={`w-5 h-5 ${isLight ? 'text-stone-700' : 'text-[#c8bfa8]'}`} />
          </button>

          <div className="text-right">
            <h1
              className={`font-quran text-2xl sm:text-3xl font-bold leading-tight ${
                isLight ? 'text-stone-900' : 'text-[#f8f5ed]'
              }`}
            >
              الذكر الجماعي
            </h1>
            <p className={`text-xs sm:text-sm font-medium mt-0.5 ${isLight ? 'text-stone-600' : 'text-[#9e9a90]'}`}>
              ورود جماعية يتشارك فيها الأصدقاء
            </p>
          </div>
        </div>

        {/* Hero Introduction Card: تشارك في الذكر */}
        <div
          style={{
            background: isLight
              ? 'radial-gradient(circle at 85% 20%, rgba(16, 185, 129, 0.14) 0%, rgba(255, 253, 249, 0.98) 55%, rgba(248, 243, 232, 1) 100%)'
              : 'radial-gradient(circle at 85% 20%, rgba(61, 125, 91, 0.28) 0%, rgba(20, 30, 24, 0.95) 55%, rgba(15, 19, 16, 0.99) 100%)'
          }}
          className={`rounded-[28px] border p-5 sm:p-6 shadow-2xl ${
            isLight ? 'border-emerald-300/80 shadow-stone-200/70' : 'border-[#3d7d5b]/35'
          }`}
        >
          <div className="flex items-start gap-4">
            {/* Right Icon Box in RTL: Luxury Tasbih Green Rounded Square */}
            <div
              style={{
                background:
                  'radial-gradient(circle at 50% 30%, #6ca888 0%, #3d7d5b 45%, #1e5237 100%)',
                boxShadow: '0 8px 24px rgba(30, 82, 55, 0.35)'
              }}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border border-[#8bc4a3]/45 flex items-center justify-center shrink-0 text-[#fbf9f4]"
            >
              <TasbihBeadsIcon className="w-8 h-8 text-[#e8f3ec]" />
            </div>

            {/* Text Content */}
            <div className="flex-1 text-right space-y-2.5">
              <h2 className={`font-quran text-2xl sm:text-3xl font-bold ${isLight ? 'text-stone-900' : 'text-[#fbf9f4]'}`}>
                تشارك في الذكر
              </h2>
              <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? 'text-stone-700' : 'text-[#b8b4aa]'}`}>
                أنشئ حملة (مثل «مليون استغفار»)، شارك رمزها، وكل ضغطة تُسجَّل باسمك وتُجمَع مع بقية المشاركين. الأرقام تُحفَظ على الخادم وتُجمَع من بيانات المشاركين لا من جهاز واحد.
              </p>
              <p className={`text-[11px] sm:text-xs leading-relaxed pt-0.5 ${isLight ? 'text-emerald-800 font-medium' : 'text-[#8bc4a3]/90'}`}>
                الهدف العددي تحفيزي لتنظيم المشاركة والتشجيع على الذكر — وليس عبادة جماعية ذات فضل مخصوص.
              </p>
            </div>
          </div>
        </div>

        {/* User Name Input Card: اسمك في الحملات */}
        <div
          className={`rounded-[26px] border p-5 space-y-2.5 shadow-xl ${
            isLight ? 'bg-white border-stone-200 shadow-stone-200/50' : 'bg-[#121513] border-white/10'
          }`}
        >
          <label className={`block text-xs sm:text-sm text-right font-medium ${isLight ? 'text-stone-700' : 'text-[#a6a298]'}`}>
            اسمك في الحملات
          </label>
          <input
            type="text"
            placeholder="مثال: أم عبد الرحمن"
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
            className={`w-full min-h-[52px] rounded-2xl border px-4 text-right text-sm sm:text-base focus:outline-none transition ${
              isLight
                ? 'bg-stone-50 border-stone-300 focus:border-emerald-600 text-stone-900 placeholder-stone-400'
                : 'bg-[#181c19] border-white/10 focus:border-[#559472] text-[#fbf9f4] placeholder-[#8a867e]'
            }`}
          />
        </div>

        {/* Full-Width Primary CTA Button: + إنشاء ورد جماعي جديد (Tasbih Emerald Green Gradient) */}
        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          style={{
            background: 'linear-gradient(180deg, #4b8f6b 0%, #2f694b 55%, #1e4d34 100%)',
            boxShadow: '0 10px 28px rgba(30, 82, 55, 0.35)'
          }}
          className="w-full min-h-[56px] rounded-2xl border border-[#7ab896]/45 hover:border-[#9ed4b6] text-[#fbf9f4] font-bold text-base sm:text-lg flex items-center justify-center gap-2.5 active:scale-98 transition cursor-pointer"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
          <span>إنشاء ورد جماعي جديد</span>
        </button>

        {/* Join by Campaign Code Row: رمز الحملة (Right in RTL) + انضمام Button (Left in RTL) */}
        <div className="grid grid-cols-[1fr_auto] gap-3">
          <input
            type="text"
            placeholder="رمز الحملة"
            value={joinCodeInput}
            onChange={(e) => setJoinCodeInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleJoinByCode();
            }}
            className={`min-h-[54px] rounded-2xl border px-4 text-center text-sm sm:text-base focus:outline-none transition ${
              isLight
                ? 'bg-white border-stone-300 focus:border-emerald-600 text-stone-900 placeholder-stone-400 shadow-xs'
                : 'bg-[#121513] border-white/10 focus:border-[#559472] text-[#fbf9f4] placeholder-[#8a867e]'
            }`}
          />

          <button
            type="button"
            onClick={handleJoinByCode}
            style={{
              background: isLight
                ? 'linear-gradient(180deg, #2f694b 0%, #1e4d34 100%)'
                : 'linear-gradient(180deg, #21382b 0%, #16261d 100%)'
            }}
            className="min-h-[54px] px-6 rounded-2xl border border-[#4d8464]/55 hover:border-[#6ca888] text-[#fbf9f4] font-bold text-sm sm:text-base flex items-center justify-center gap-2 active:scale-95 transition cursor-pointer"
          >
            <KeyRound className="w-4 h-4 text-[#8bc4a3]" />
            <span>انضمام</span>
          </button>
        </div>

        {/* Section 1: حملاتي (My Joined Campaigns) */}
        <div className="space-y-3 pt-2">
          <h2 className={`font-quran text-2xl font-bold text-right px-1 ${isLight ? 'text-stone-900' : 'text-[#fbf9f4]'}`}>
            حملاتي
          </h2>

          <div className="space-y-3">
            {myJoinedCampaigns.map((camp) => (
              <div
                key={`my-${camp.id}`}
                onClick={() => setActiveCampaignId(camp.id)}
                className={`rounded-[26px] border p-5 space-y-3.5 transition cursor-pointer shadow-lg ${
                  isLight
                    ? 'bg-white hover:bg-emerald-50/30 border-stone-200 hover:border-emerald-400 shadow-stone-200/50'
                    : 'bg-[#121513] hover:bg-[#161b18] border-white/10 hover:border-[#4d8464]/50'
                }`}
              >
                {/* Top Row: Right Title | Left Code Pill with Globe Icon */}
                <div className="flex items-start justify-between gap-3">
                  <div className="text-right space-y-1">
                    <h3 className={`font-quran text-xl sm:text-2xl font-bold ${isLight ? 'text-stone-900' : 'text-[#fbf9f4]'}`}>
                      {camp.title}
                    </h3>
                    <p className={`text-xs sm:text-sm font-semibold ${isLight ? 'text-emerald-700' : 'text-[#8bc4a3]'}`}>
                      {camp.dhikrText}
                    </p>
                  </div>

                  <span
                    data-no-dom-translate="true"
                    className={`px-3 py-1 rounded-full border font-mono text-xs flex items-center gap-1.5 shrink-0 ${
                      isLight
                        ? 'bg-stone-100 border-stone-200 text-stone-700'
                        : 'bg-[#181c19] border-white/10 text-[#9e9a90]'
                    }`}
                  >
                    <Globe className={`w-3.5 h-3.5 ${isLight ? 'text-stone-500' : 'text-[#8a867e]'}`} />
                    <span>{camp.code}</span>
                  </span>
                </div>

                {/* Bottom Row: Right Target Count with Bullseye Icon | Left منضم with Users Icon */}
                <div className="flex items-center justify-between pt-1 text-xs sm:text-sm">
                  <div
                    data-no-dom-translate="true"
                    className={`flex items-center gap-1.5 font-mono ${isLight ? 'text-stone-600' : 'text-[#9e9a90]'}`}
                  >
                    <TargetBullseyeIcon className={`w-4 h-4 ${isLight ? 'text-stone-500' : 'text-[#8a867e]'}`} />
                    <span>{camp.targetCount.toLocaleString('en-US')}</span>
                  </div>

                  <div className={`flex items-center gap-1.5 font-bold ${isLight ? 'text-emerald-700' : 'text-[#48b884]'}`}>
                    <Users className="w-4 h-4" />
                    <span>منضم</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 2: الحملات المتاحة (Available Campaigns) */}
        <div className="space-y-3 pt-2">
          <h2 className={`font-quran text-2xl font-bold text-right px-1 ${isLight ? 'text-stone-900' : 'text-[#fbf9f4]'}`}>
            الحملات المتاحة
          </h2>

          <div className="space-y-3">
            {campaigns.map((camp) => (
              <div
                key={`avail-${camp.id}`}
                onClick={() => setActiveCampaignId(camp.id)}
                className={`rounded-[26px] border p-5 space-y-3.5 transition cursor-pointer shadow-lg ${
                  isLight
                    ? 'bg-white hover:bg-emerald-50/30 border-stone-200 hover:border-emerald-400 shadow-stone-200/50'
                    : 'bg-[#121513] hover:bg-[#161b18] border-white/10 hover:border-[#4d8464]/50'
                }`}
              >
                {/* Top Row: Right Title | Left Code Pill with Globe Icon */}
                <div className="flex items-start justify-between gap-3">
                  <div className="text-right space-y-1">
                    <h3 className={`font-quran text-xl sm:text-2xl font-bold ${isLight ? 'text-stone-900' : 'text-[#fbf9f4]'}`}>
                      {camp.title}
                    </h3>
                    <p className={`text-xs sm:text-sm font-semibold ${isLight ? 'text-emerald-700' : 'text-[#8bc4a3]'}`}>
                      {camp.dhikrText}
                    </p>
                  </div>

                  <span
                    data-no-dom-translate="true"
                    className={`px-3 py-1 rounded-full border font-mono text-xs flex items-center gap-1.5 shrink-0 ${
                      isLight
                        ? 'bg-stone-100 border-stone-200 text-stone-700'
                        : 'bg-[#181c19] border-white/10 text-[#9e9a90]'
                    }`}
                  >
                    <Globe className={`w-3.5 h-3.5 ${isLight ? 'text-stone-500' : 'text-[#8a867e]'}`} />
                    <span>{camp.code}</span>
                  </span>
                </div>

                {/* Bottom Row: Right Target Count with Bullseye Icon | Left منضم */}
                <div className="flex items-center justify-between pt-1 text-xs sm:text-sm">
                  <div
                    data-no-dom-translate="true"
                    className={`flex items-center gap-1.5 font-mono ${isLight ? 'text-stone-600' : 'text-[#9e9a90]'}`}
                  >
                    <TargetBullseyeIcon className={`w-4 h-4 ${isLight ? 'text-stone-500' : 'text-[#8a867e]'}`} />
                    <span>{camp.targetCount.toLocaleString('en-US')}</span>
                  </div>

                  <div className={`flex items-center gap-1.5 font-bold ${isLight ? 'text-emerald-700' : 'text-[#48b884]'}`}>
                    <Users className="w-4 h-4" />
                    <span>{camp.isJoined ? 'منضم' : 'انضمام'}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Modal for Creating a New Collective Campaign */}
        {isCreateModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
            <div
              dir="rtl"
              className={`w-full max-w-md rounded-[28px] border p-6 space-y-4 shadow-2xl animate-fade-in ${
                isLight
                  ? 'bg-[#fffdf9] border-emerald-400/60 text-stone-900'
                  : 'bg-[#121613] border-[#3d7d5b]/45 text-[#fbf9f4]'
              }`}
            >
              <div
                className={`flex items-center justify-between border-b pb-3 ${
                  isLight ? 'border-stone-200' : 'border-white/10'
                }`}
              >
                <h3 className={`font-quran text-xl font-bold ${isLight ? 'text-stone-900' : 'text-[#fbf9f4]'}`}>
                  إنشاء ورد جماعي جديد
                </h3>
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer ${
                    isLight
                      ? 'bg-stone-100 hover:bg-stone-200 text-stone-600'
                      : 'bg-white/5 hover:bg-white/10 text-[#9e9a90]'
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateCampaign} className="space-y-4">
                <div>
                  <label className={`block text-xs mb-1.5 font-medium ${isLight ? 'text-stone-700' : 'text-[#a6a298]'}`}>
                    عنوان الحملة
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: مليون استغفار"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className={`w-full min-h-[48px] rounded-2xl border px-4 text-sm focus:outline-none ${
                      isLight
                        ? 'bg-white border-stone-300 focus:border-emerald-600 text-stone-900 placeholder-stone-400'
                        : 'bg-[#181c19] border-white/10 focus:border-[#559472] text-[#fbf9f4] placeholder-[#7a766e]'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-xs mb-1.5 font-medium ${isLight ? 'text-stone-700' : 'text-[#a6a298]'}`}>
                    صيغة الذكر
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: أستغفر الله"
                    value={newDhikrText}
                    onChange={(e) => setNewDhikrText(e.target.value)}
                    className={`w-full min-h-[48px] rounded-2xl border px-4 text-sm focus:outline-none ${
                      isLight
                        ? 'bg-white border-stone-300 focus:border-emerald-600 text-stone-900 placeholder-stone-400'
                        : 'bg-[#181c19] border-white/10 focus:border-[#559472] text-[#fbf9f4] placeholder-[#7a766e]'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-xs mb-1.5 font-medium ${isLight ? 'text-stone-700' : 'text-[#a6a298]'}`}>
                    الهدف العددي التحفيزي
                  </label>
                  <input
                    type="number"
                    min={100}
                    required
                    value={newTargetCount}
                    onChange={(e) => setNewTargetCount(e.target.value)}
                    className={`w-full min-h-[48px] rounded-2xl border px-4 text-sm font-mono focus:outline-none ${
                      isLight
                        ? 'bg-white border-stone-300 focus:border-emerald-600 text-stone-900'
                        : 'bg-[#181c19] border-white/10 focus:border-[#559472] text-[#fbf9f4]'
                    }`}
                  />
                </div>

                <div className="flex items-center gap-2.5 pt-2">
                  <button
                    type="submit"
                    style={{
                      background:
                        'linear-gradient(180deg, #4b8f6b 0%, #2f694b 55%, #1e4d34 100%)'
                    }}
                    className="flex-1 min-h-[48px] rounded-2xl border border-[#7ab896]/45 text-[#fbf9f4] font-bold text-sm cursor-pointer"
                  >
                    إنشاء وفتح الحملة
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(false)}
                    className={`px-5 min-h-[48px] rounded-2xl text-xs font-bold cursor-pointer ${
                      isLight
                        ? 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                        : 'bg-white/5 hover:bg-white/10 text-[#bdb8ae]'
                    }`}
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
