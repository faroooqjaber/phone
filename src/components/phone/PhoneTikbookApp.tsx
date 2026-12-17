import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Ban,
  Bell,
  CheckCircle2,
  Clapperboard,
  Coins,
  Compass,
  Copy,
  Eye,
  Film,
  Gift,
  Heart,
  Home,
  Link2,
  Loader2,
  Maximize2,
  MessageCircle,
  Minimize2,
  Music2,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  StopCircle,
  Swords,
  Trash2,
  Trophy,
  Upload,
  User,
  UserCheck,
  UserPlus,
  Video,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  Citizen,
  PhoneLanguage,
  PhoneThemeMode,
  SocialComment,
  SocialFollow,
  SocialLike,
  SocialProfile,
  TikbookLiveBackdropId,
  TikbookLiveBan,
  TikbookLiveCharacterId,
  TikbookLiveGiftId,
  TikbookLiveMessage,
  TikbookLiveStream,
  TikbookLiveViewer,
  TikbookVideo,
  UserAccount,
} from '../../types/mdt';
import { copyTextToClipboard, formatCurrency, getCitizenFullName } from '../../utils/mdtHelpers';
import {
  AVATAR_PRESETS,
  formatRelativeTimeAr,
  parseEmbedVideoUrl,
  prepareVideoFileForCloud,
  PreparedTikbookVideo,
  validateDirectVideoUrl,
} from '../../utils/phoneThemes';
import { getPhoneCopy } from '../../utils/phoneI18n';
import {
  fsLoadChunkedTikbookVideoUrl,
  parseChunkedTikbookVideoRef,
} from '../../services/mdtFirestore';
import { AvatarBadge } from './AvatarBadge';
import { ImageCropperModal } from '../ImageCropperModal';
import {
  filterActiveTikbookStreams,
  LIVE_STREAM_TTL_MS,
  normalizeTikbookStreamWithTtl,
} from '../../services/liveSyncOptimizer';
import {
  Backdrop2DSvg,
  Character2DSvg,
  TIKBOOK_LIVE_BACKDROPS,
  TIKBOOK_LIVE_CHARACTERS,
  TIKBOOK_LIVE_GIFTS,
  TikbookLiveStage,
} from './TikbookLiveStage';

interface PhoneTikbookAppProps {
  isAdminSession: boolean;
  citizen: Citizen | null;
  adminAccount: UserAccount | null;
  citizens: Citizen[];
  profiles: SocialProfile[];
  videos: TikbookVideo[];
  likes: SocialLike[];
  comments: SocialComment[];
  commentLikes: SocialLike[];
  follows: SocialFollow[];
  initialVideoId?: string | null;
  onBack: () => void;
  onSaveProfile: (
    payload: {
      id?: string;
      displayName: string;
      username: string;
      bio: string;
      avatarUrl: string;
    },
    isNew: boolean
  ) => string | null;
  onCreateVideo: (
    authorProfileId: string,
    payload: {
      videoUrl?: string;
      chunks?: string[];
      mimeType?: string;
      caption: string;
      audioLabel?: string;
      onUploadProgress?: (pct: number, stage: string) => void;
    }
  ) => Promise<string | null>;
  onDeleteVideo: (videoId: string) => void;
  onToggleLike: (videoId: string, profileId: string) => void;
  onCreateComment: (videoId: string, authorProfileId: string, content: string) => string | null;
  onDeleteComment: (commentId: string) => void;
  onToggleCommentLike: (commentId: string, profileId: string) => void;
  onToggleFollow: (followerProfileId: string, targetProfileId: string) => void;
  onAdminToggleVerify: (profileId: string, verified: boolean) => void;
  onShareToChat: (receiverCitizenId: string, video: TikbookVideo, authorName: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
  liveStreams: TikbookLiveStream[];
  liveMessages: TikbookLiveMessage[];
  liveBans: TikbookLiveBan[];
  liveViewers?: TikbookLiveViewer[];
  onStartLiveStream: (payload: {
    profile: SocialProfile;
    title: string;
    characterId: TikbookLiveCharacterId;
    backdropId: TikbookLiveBackdropId;
  }) => Promise<{ stream?: TikbookLiveStream; error?: string }>;
  onEndLiveStream: (streamId: string) => void;
  onSendLiveSpeech: (streamId: string, text: string) => Promise<string | null>;
  onSendLiveChatMessage: (streamId: string, text: string) => Promise<string | null>;
  onTapLiveLike: (streamId: string, delta: number, pkTargetSide?: 'host' | 'opponent') => void;
  onSendLiveGift: (
    streamId: string,
    giftId: TikbookLiveGiftId,
    pkTargetSide?: 'host' | 'opponent'
  ) => Promise<string | null>;
  onSendLivePkInvite?: (
    streamId: string,
    payload: {
      targetOwnerId: string;
      targetName: string;
      targetCharacterId: TikbookLiveCharacterId;
      targetStreamId?: string;
      durationSec: 60 | 180 | 300 | 600;
    }
  ) => Promise<string | null>;
  onCancelLivePkInvite?: (streamId: string) => Promise<void>;
  onRespondLivePkInvite?: (
    streamId: string,
    accept: boolean,
    setupOptions?: {
      characterId?: TikbookLiveCharacterId;
      backdropId?: TikbookLiveBackdropId;
    }
  ) => Promise<{ error?: string; hostStreamId?: string }>;
  onSetLivePkMultiplier?: (streamId: string, multiplier: 1 | 2 | 3 | 5) => Promise<void>;
  onEndLivePkBattle?: (streamId: string, winner: 'host' | 'opponent' | 'draw') => Promise<void>;
  onClearLivePkResult?: (streamId: string) => Promise<void>;
  onJoinLiveStream?: (streamId: string) => void;
  onLeaveLiveStream?: (streamId: string) => void;
  onActiveLiveStreamChange?: (streamId: string | null) => void;
  onRefreshLiveStreams?: () => void;
  theme?: PhoneThemeMode;
  language?: PhoneLanguage;
}

function formatBytesAr(bytes: number): string {
  if (bytes < 1024) return `${bytes} بايت`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} كيلوبايت`;
  return `${(kb / 1024).toFixed(1)} ميجابايت`;
}

interface VideoSlideProps {
  video: TikbookVideo;
  author: SocialProfile;
  isActive: boolean;
  muted: boolean;
  isLiked: boolean;
  likeCount: number;
  commentCount: number;
  isFollowing: boolean;
  isSelf: boolean;
  canDelete: boolean;
  onToggleMute: () => void;
  onToggleLike: () => void;
  onOpenComments: () => void;
  onToggleFollow: () => void;
  onOpenAuthor: () => void;
  onOpenShare: () => void;
  onRequestDelete: () => void;
}

const TikbookVideoSlide: React.FC<VideoSlideProps> = ({
  video,
  author,
  isActive,
  muted,
  isLiked,
  likeCount,
  commentCount,
  isFollowing,
  isSelf,
  canDelete,
  onToggleMute,
  onToggleLike,
  onOpenComments,
  onToggleFollow,
  onOpenAuthor,
  onOpenShare,
  onRequestDelete,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [fitMode, setFitMode] = useState<'cover' | 'contain'>('cover');
  const [captionExpanded, setCaptionExpanded] = useState(false);
  const [playbackProgress, setPlaybackProgress] = useState(0);

  const isChunked = useMemo(() => Boolean(parseChunkedTikbookVideoRef(video.videoUrl)), [video.videoUrl]);
  const embedUrl = useMemo(() => parseEmbedVideoUrl(video.videoUrl), [video.videoUrl]);

  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() =>
    isChunked || embedUrl ? null : video.videoUrl
  );
  const [loadingChunked, setLoadingChunked] = useState<boolean>(isChunked);
  const [chunkError, setChunkError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  // Load chunked cloud video blob URL on demand
  useEffect(() => {
    if (embedUrl) {
      setResolvedSrc(null);
      setLoadingChunked(false);
      setChunkError(null);
      return;
    }
    if (!isChunked) {
      setResolvedSrc(video.videoUrl);
      setLoadingChunked(false);
      setChunkError(null);
      setVideoFailed(false);
      return;
    }
    let cancelled = false;
    setLoadingChunked(true);
    setChunkError(null);
    setVideoFailed(false);
    fsLoadChunkedTikbookVideoUrl(video.videoUrl)
      .then((blobUrl) => {
        if (!cancelled) {
          setResolvedSrc(blobUrl);
          setLoadingChunked(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setChunkError(err instanceof Error ? err.message : 'تعذر تحميل الفيديو من السحابة.');
          setLoadingChunked(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [video.videoUrl, isChunked, embedUrl, retryToken]);

  // Auto-play active slide & auto-pause inactive slides
  useEffect(() => {
    const el = videoRef.current;
    if (!el || embedUrl || videoFailed || !resolvedSrc) return;
    if (isActive) {
      if (!paused) {
        el.play().catch(() => {
          // If unmuted autoplay is blocked by mobile browser, fall back gracefully
          if (!el.muted) {
            el.muted = true;
            el.play().catch(() => setPaused(true));
          } else {
            setPaused(true);
          }
        });
      }
    } else {
      el.pause();
      setPaused(false);
    }
  }, [isActive, paused, embedUrl, videoFailed, resolvedSrc]);

  const handleTogglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play()
        .then(() => setPaused(false))
        .catch(() => {});
    } else {
      el.pause();
      setPaused(true);
    }
  };

  const handleLoadedMetadata = () => {
    const el = videoRef.current;
    if (!el) return;
    const w = el.videoWidth || 0;
    const h = el.videoHeight || 0;
    if (w > 0 && h > 0) {
      // Landscape videos default to object-contain so edges aren't cropped; portrait/square fill screen nicely
      setFitMode(w > h * 1.18 ? 'contain' : 'cover');
    }
  };

  const handleTimeUpdate = () => {
    const el = videoRef.current;
    if (!el || !Number.isFinite(el.duration) || el.duration <= 0) return;
    setPlaybackProgress(Math.min(100, (el.currentTime / el.duration) * 100));
  };

  return (
    <div className="relative h-full w-full snap-start snap-always shrink-0 bg-black flex items-center justify-center overflow-hidden select-none">
      {/* Media Surface */}
      {embedUrl ? (
        <iframe
          src={isActive ? embedUrl : 'about:blank'}
          title={video.caption}
          className="w-full h-full border-0 bg-black"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : loadingChunked ? (
        <div className="w-full h-full bg-[#090D16] flex flex-col items-center justify-center p-6 text-center space-y-3">
          <Loader2 className="w-9 h-9 text-pink-500 animate-spin" />
          <p className="text-xs font-bold text-white">جاري تجهيز المقطع للمشاهدة...</p>
          <p className="text-[11px] text-slate-400">يتم جلب الفيديو من السحابة بأعلى وضوح</p>
        </div>
      ) : chunkError || videoFailed || !resolvedSrc ? (
        <div className="w-full h-full bg-gradient-to-br from-slate-900 via-[#140c22] to-black flex flex-col items-center justify-center p-6 text-center space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-pink-500/15 border border-pink-500/30 flex items-center justify-center text-pink-400">
            <Film className="w-8 h-8" />
          </div>
          <p className="text-xs font-bold text-white">تعذر تشغيل هذا الفيديو</p>
          <p className="text-[11px] text-slate-400 max-w-[260px] leading-relaxed">
            {chunkError ||
              'تعذر تشغيل مصدر الفيديو مباشرة في المتصفح. تأكد من الاتصال أو من أن الرابط يشير لملف MP4/WebM صالح.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setVideoFailed(false);
              setChunkError(null);
              setRetryToken((n) => n + 1);
            }}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white border border-slate-700"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>إعادة المحاولة</span>
          </button>
        </div>
      ) : (
        <video
          ref={videoRef}
          src={resolvedSrc}
          playsInline
          loop
          preload="auto"
          muted={muted}
          onClick={handleTogglePlay}
          onLoadedMetadata={handleLoadedMetadata}
          onTimeUpdate={handleTimeUpdate}
          onError={() => setVideoFailed(true)}
          className={`w-full h-full cursor-pointer transition-all duration-200 ${
            fitMode === 'cover' ? 'object-cover' : 'object-contain bg-black'
          }`}
        />
      )}

      {/* Subtle Play/Pause center tap overlay */}
      {!embedUrl && !loadingChunked && !chunkError && !videoFailed && paused && (
        <button
          type="button"
          onClick={handleTogglePlay}
          className="absolute inset-0 flex items-center justify-center bg-black/15 z-10"
          aria-label="تشغيل الفيديو"
        >
          <span className="w-12 h-12 rounded-full bg-black/35 border border-white/20 flex items-center justify-center text-white/95 shadow-lg backdrop-blur-md">
            <Play className="w-5 h-5 fill-white translate-x-0.5" />
          </span>
        </button>
      )}

      {/* Light Bottom-Only Scrim (Protects center video & in-video text) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/70 via-black/25 to-transparent z-[5]" />

      {/* Compact Semi-Transparent Video Controls (Mute + Aspect Fit) */}
      {!embedUrl && !loadingChunked && !chunkError && !videoFailed && (
        <div className="absolute top-12 left-2.5 z-20 flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleMute}
            className="w-8 h-8 rounded-full bg-black/30 border border-white/10 flex items-center justify-center text-white/90 hover:bg-black/50 backdrop-blur-md active:scale-95 transition-all"
            title={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
            aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setFitMode((m) => (m === 'cover' ? 'contain' : 'cover'))}
            className="w-8 h-8 rounded-full bg-black/30 border border-white/10 flex items-center justify-center text-white/90 hover:bg-black/50 backdrop-blur-md active:scale-95 transition-all"
            title={fitMode === 'cover' ? 'إظهار كامل الإطار' : 'ملء الشاشة'}
            aria-label={fitMode === 'cover' ? 'إظهار كامل الإطار' : 'ملء الشاشة'}
          >
            {fitMode === 'cover' ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      )}

      {/* Compact Side Action Rail (Avatar, Like, Share, calm Delete for owner/admin) */}
      <div className="absolute left-2.5 bottom-4 z-20 flex flex-col items-center gap-2.5">
        {/* Author Avatar + Quick Follow */}
        <div className="relative mb-0.5">
          <button
            type="button"
            onClick={onOpenAuthor}
            className="w-9 h-9 rounded-full ring-1 ring-white/75 flex items-center justify-center overflow-hidden shadow-md active:scale-95 transition-transform"
            aria-label={`زيارة حساب ${author.displayName}`}
          >
            <AvatarBadge
              avatarUrl={author.avatarUrl}
              name={author.displayName}
              sizeClass="w-9 h-9"
              textClass="text-[11px]"
            />
          </button>
          {!isSelf && !isFollowing && (
            <button
              type="button"
              onClick={onToggleFollow}
              className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-rose-500 text-white flex items-center justify-center shadow border border-black/40 active:scale-90 transition-transform"
              aria-label="متابعة الناشر"
            >
              <Plus className="w-2.5 h-2.5" />
            </button>
          )}
        </div>

        {/* Like Button + Count */}
        <button
          type="button"
          onClick={onToggleLike}
          className="flex flex-col items-center justify-center gap-0.5 text-white"
          aria-label="إعجاب"
        >
          <span
            className={`w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md border transition-all active:scale-90 ${
              isLiked
                ? 'bg-rose-500/25 border-rose-400/45 text-rose-400'
                : 'bg-black/30 border-white/10 text-white/90 hover:bg-black/50'
            }`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-rose-400 text-rose-400' : ''}`} />
          </span>
          <span className="text-[10px] font-mono-tabular font-semibold text-white/90 drop-shadow">
            {likeCount}
          </span>
        </button>

        {/* Comments Button + Count */}
        <button
          type="button"
          onClick={onOpenComments}
          className="flex flex-col items-center justify-center gap-0.5 text-white"
          aria-label="التعليقات"
        >
          <span className="w-9 h-9 rounded-full bg-black/30 border border-white/10 backdrop-blur-md flex items-center justify-center text-white/90 hover:bg-black/50 active:scale-90 transition-all">
            <MessageCircle className="w-4 h-4" />
          </span>
          <span className="text-[10px] font-mono-tabular font-semibold text-white/90 drop-shadow">
            {commentCount}
          </span>
        </button>

        {/* Share Button */}
        <button
          type="button"
          onClick={onOpenShare}
          className="w-9 h-9 rounded-full bg-black/30 border border-white/10 backdrop-blur-md flex items-center justify-center text-white/90 hover:bg-black/50 active:scale-90 transition-all"
          title="مشاركة الفيديو"
          aria-label="مشاركة الفيديو"
        >
          <Share2 className="w-4 h-4" />
        </button>

        {/* Calm Delete Button (Owner or Farooq004@land Admin only) */}
        {canDelete && (
          <button
            type="button"
            onClick={onRequestDelete}
            className="w-8 h-8 rounded-full bg-black/25 border border-white/10 backdrop-blur-md flex items-center justify-center text-white/60 hover:bg-red-500/25 hover:border-red-400/35 hover:text-red-200 active:scale-90 transition-all"
            title="حذف الفيديو"
            aria-label="حذف الفيديو"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Bottom-Right Author & Caption Metadata (Safe clearance from rail & center video) */}
      <div className="absolute right-3 left-14 bottom-4 z-20 space-y-1 text-right">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={onOpenAuthor}
            className="inline-flex items-center gap-1 text-white hover:text-rose-200 transition-colors"
          >
            <span className="text-[13px] font-bold drop-shadow">{author.displayName}</span>
            {author.verified && <BadgeCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
          </button>
          <span className="text-[10px] font-mono-tabular text-white/75 drop-shadow" dir="ltr">
            @{author.username} · {formatRelativeTimeAr(video.createdAt)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setCaptionExpanded((v) => !v)}
          className="block w-full text-right text-xs text-white/90 leading-snug drop-shadow"
        >
          <span className={captionExpanded ? '' : 'line-clamp-2'}>{video.caption}</span>
        </button>

        <div className="flex items-center gap-1.5 text-[10px] text-white/75 drop-shadow">
          <Music2 className="w-3 h-3 text-rose-300/90 shrink-0" />
          <span className="truncate max-w-[200px]">
            {video.audioLabel || `صوت أصلي — ${author.displayName}`}
          </span>
        </div>
      </div>

      {/* Ultra-Thin Bottom Progress Bar */}
      {!embedUrl && !loadingChunked && !videoFailed && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-white/15 z-30">
          <div
            className="h-full bg-rose-400/90 transition-[width] duration-150"
            style={{ width: `${playbackProgress}%` }}
          />
        </div>
      )}
    </div>
  );
};

export const PhoneTikbookApp: React.FC<PhoneTikbookAppProps> = ({
  isAdminSession,
  citizen,
  adminAccount,
  citizens,
  profiles,
  videos,
  likes,
  comments,
  commentLikes,
  follows,
  initialVideoId,
  onBack,
  onSaveProfile,
  onCreateVideo,
  onDeleteVideo,
  onToggleLike,
  onCreateComment,
  onDeleteComment,
  onToggleCommentLike,
  onToggleFollow,
  onAdminToggleVerify,
  onShareToChat,
  onNotify,
  liveStreams,
  liveMessages,
  liveBans,
  liveViewers = [],
  onStartLiveStream,
  onEndLiveStream,
  onSendLiveSpeech,
  onSendLiveChatMessage,
  onTapLiveLike,
  onSendLiveGift,
  onSendLivePkInvite,
  onCancelLivePkInvite,
  onRespondLivePkInvite,
  onSetLivePkMultiplier,
  onEndLivePkBattle,
  onClearLivePkResult,
  onJoinLiveStream,
  onLeaveLiveStream,
  onActiveLiveStreamChange,
  onRefreshLiveStreams,
  language = 'ar',
}) => {
  const isLight = false;
  const copy = getPhoneCopy(language);
  const ownerId = isAdminSession ? adminAccount?.id ?? 'acc-admin' : citizen?.id ?? '';
  const defaultDisplayName = isAdminSession
    ? adminAccount?.fullName ?? 'المسؤول العام'
    : getCitizenFullName(citizen);
  const defaultAvatar = isAdminSession ? '' : citizen?.avatarUrl ?? '';

  const myProfile = useMemo(
    () => profiles.find((p) => p.ownerId === ownerId) ?? null,
    [profiles, ownerId]
  );

  const followingSet = useMemo(
    () =>
      new Set(
        myProfile
          ? follows.filter((f) => f.followerId === myProfile.id).map((f) => f.targetId)
          : []
      ),
    [myProfile, follows]
  );

  // Onboarding / Edit profile state
  const [editingProfile, setEditingProfile] = useState(false);
  const [setupName, setSetupName] = useState(defaultDisplayName);
  const [setupUsername, setSetupUsername] = useState(
    isAdminSession ? 'admin_tikbook' : `tik_${citizen?.nationalId ?? 'rp'}`
  );
  const [setupBio, setSetupBio] = useState('');
  const [setupAvatar, setSetupAvatar] = useState(defaultAvatar);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [cropAvatarFile, setCropAvatarFile] = useState<File | null>(null);
  const avatarFileRef = useRef<HTMLInputElement>(null);

  // Feed, Navigation & Active index
  const [feedFilter, setFeedFilter] = useState<'for_you' | 'following'>('for_you');
  const [bottomNav, setBottomNav] = useState<'home' | 'discover' | 'inbox'>('home');
  const [showCreateSheet, setShowCreateSheet] = useState(false);
  const [showSearchOverlay, setShowSearchOverlay] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const sortedVideos = useMemo(
    () => [...videos].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [videos]
  );
  const activeVideos = useMemo(
    () =>
      feedFilter === 'following'
        ? sortedVideos.filter((v) => followingSet.has(v.authorId))
        : sortedVideos,
    [feedFilter, sortedVideos, followingSet]
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(false);
  const feedContainerRef = useRef<HTMLDivElement>(null);

  // Views & Overlays
  const [viewingProfileId, setViewingProfileId] = useState<string | null>(null);
  const [confirmDeleteVideoId, setConfirmDeleteVideoId] = useState<string | null>(null);

  // Publish Video Modal state
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [publishMode, setPublishMode] = useState<'upload' | 'url'>('upload');
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [preparedVideo, setPreparedVideo] = useState<PreparedTikbookVideo | null>(null);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [preparingVideo, setPreparingVideo] = useState(false);
  const [publishingVideo, setPublishingVideo] = useState(false);
  const [uploadProgressPct, setUploadProgressPct] = useState(0);
  const [uploadProgressStage, setUploadProgressStage] = useState('');
  const [publishSuccessMsg, setPublishSuccessMsg] = useState<string | null>(null);
  const [captionInput, setCaptionInput] = useState('');
  const [audioInput, setAudioInput] = useState('');
  const [publishErr, setPublishErr] = useState<string | null>(null);
  const videoFileRef = useRef<HTMLInputElement>(null);

  // Share bottom sheet
  const [sharingVideo, setSharingVideo] = useState<TikbookVideo | null>(null);
  const [shareSearch, setShareSearch] = useState('');

  // Comments bottom sheet
  const [commentingVideoId, setCommentingVideoId] = useState<string | null>(null);
  const [videoCommentText, setVideoCommentText] = useState('');

  // TikBook Live State
  const [feedTab, setFeedTab] = useState<'videos' | 'live'>('videos');
  const [activeLiveStreamId, setActiveLiveStreamId] = useState<string | null>(null);
  const [showStartLiveModal, setShowStartLiveModal] = useState(false);
  const [liveTitleInput, setLiveTitleInput] = useState('');
  const [liveCharInput, setLiveCharInput] = useState<TikbookLiveCharacterId>('broadcaster');
  const [liveBackdropInput, setLiveBackdropInput] = useState<TikbookLiveBackdropId>('studio');
  const [startingLive, setStartingLive] = useState(false);
  const [startLiveErr, setStartLiveErr] = useState<string | null>(null);
  const [speechInput, setSpeechInput] = useState('');
  const [sendingSpeech, setSendingSpeech] = useState(false);
  const [speechCooldownUntil, setSpeechCooldownUntil] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [liveChatInput, setLiveChatInput] = useState('');
  const [sendingLiveChat, setSendingLiveChat] = useState(false);
  const [showGiftDrawer, setShowGiftDrawer] = useState(false);
  const [sendingGiftId, setSendingGiftId] = useState<TikbookLiveGiftId | null>(null);
  const [confirmEndLive, setConfirmEndLive] = useState(false);
  const [pendingLikesCount, setPendingLikesCount] = useState(0);
  const pendingLikesRef = useRef(0);
  const pendingLikesSideRef = useRef<'host' | 'opponent' | undefined>(undefined);
  const [pkTargetSide, setPkTargetSide] = useState<'host' | 'opponent'>('host');
  const [pkOpponentInputMode, setPkOpponentInputMode] = useState<'speech' | 'chat'>('speech');
  const [showPkSetupModal, setShowPkSetupModal] = useState(false);
  const [pkSourceTab, setPkSourceTab] = useState<'streams' | 'chat'>('streams');
  const [selectedPkCandidate, setSelectedPkCandidate] = useState<{
    targetOwnerId: string;
    targetName: string;
    targetCharacterId: TikbookLiveCharacterId;
    targetStreamId?: string;
  } | null>(null);
  const [pkDurationSecInput, setPkDurationSecInput] = useState<60 | 180 | 300 | 600>(180);
  const [startingPk, setStartingPk] = useState(false);
  const [respondingPkInvite, setRespondingPkInvite] = useState(false);
  const [pkJoinModalStream, setPkJoinModalStream] = useState<TikbookLiveStream | null>(null);
  const [pkJoinCharInput, setPkJoinCharInput] = useState<TikbookLiveCharacterId>('suit');
  const [pkJoinBackdropInput, setPkJoinBackdropInput] = useState<TikbookLiveBackdropId>('arena');
  const [pkJoinErr, setPkJoinErr] = useState<string | null>(null);
  const startingPkRef = useRef(false);
  const respondingPkInviteRef = useRef(false);
  const autoEndedPkRef = useRef<string | null>(null);
  const autoClearedPkRef = useRef<string | null>(null);
  const activeStreamIdRef = useRef<string | null>(null);
  const onTapLiveLikeRef = useRef(onTapLiveLike);
  onTapLiveLikeRef.current = onTapLiveLike;
  const onNotifyRef = useRef(onNotify);
  onNotifyRef.current = onNotify;
  const liveChatEndRef = useRef<HTMLDivElement>(null);

  const myLiveBan = useMemo(
    () => liveBans.find((b) => b.ownerId === ownerId) ?? null,
    [liveBans, ownerId]
  );

  const activeLiveStreams = useMemo(
    () =>
      filterActiveTikbookStreams(liveStreams).sort((a, b) =>
        b.startedAt.localeCompare(a.startedAt)
      ),
    [liveStreams]
  );

  const activeLiveStream = useMemo(() => {
    if (!activeLiveStreamId) return null;
    const found = liveStreams.find((s) => s.id === activeLiveStreamId) ?? null;
    return found ? normalizeTikbookStreamWithTtl(found) : null;
  }, [liveStreams, activeLiveStreamId]);

  const pkInviteEligibleStreams = useMemo(() => {
    if (!activeLiveStream) return [];
    return activeLiveStreams.filter(
      (s) =>
        s.id !== activeLiveStream.id &&
        s.broadcasterOwnerId !== ownerId &&
        !s.pkActive &&
        s.pkInviteStatus !== 'received' &&
        s.pkInviteStatus !== 'sent'
    );
  }, [activeLiveStreams, activeLiveStream, ownerId]);

  const activeStreamMessages = useMemo(() => {
    if (!activeLiveStreamId) return [];
    return liveMessages
      .filter((m) => m.streamId === activeLiveStreamId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }, [liveMessages, activeLiveStreamId]);

  const pkChatParticipants = useMemo(() => {
    if (!activeLiveStream) return [];
    const byOwner = new Map<
      string,
      {
        targetOwnerId: string;
        targetName: string;
        targetCharacterId: TikbookLiveCharacterId;
        targetStreamId?: string;
        isCurrentlyLive: boolean;
      }
    >();

    const cutoff = Date.now() - LIVE_STREAM_TTL_MS;
    const pickCharacter = (uid: string, idxSeed: number): TikbookLiveCharacterId => {
      const liveOwned = activeLiveStreams.find((s) => s.broadcasterOwnerId === uid);
      if (liveOwned) return liveOwned.characterId;
      const chars = TIKBOOK_LIVE_CHARACTERS;
      return chars[Math.abs(idxSeed) % chars.length].id;
    };

    const addParticipant = (uid: string, fallbackName: string, idxSeed: number) => {
      if (!uid || uid === ownerId || uid === activeLiveStream.broadcasterOwnerId) return;
      if (uid === 'system' || uid === 'ADMIN') return;
      const ownedLive = activeLiveStreams.find((s) => s.broadcasterOwnerId === uid);
      if (
        ownedLive &&
        (ownedLive.pkActive ||
          ownedLive.pkInviteStatus === 'sent' ||
          ownedLive.pkInviteStatus === 'received')
      ) {
        return;
      }
      if (byOwner.has(uid)) return;
      const prof = profiles.find((p) => p.ownerId === uid);
      byOwner.set(uid, {
        targetOwnerId: uid,
        targetName: prof?.displayName || fallbackName || 'مستخدم',
        targetCharacterId: pickCharacter(uid, idxSeed),
        targetStreamId:
          ownedLive?.id ||
          `pk-chat-${activeLiveStream.id}-${uid}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64),
        isCurrentlyLive: Boolean(ownedLive),
      });
    };

    let seedIdx = 0;
    for (const v of liveViewers) {
      if (v.streamId !== activeLiveStream.id) continue;
      const ts = Date.parse(v.lastSeenAt);
      if (Number.isNaN(ts) || ts < cutoff) continue;
      addParticipant(v.viewerOwnerId, v.viewerName, seedIdx++);
    }
    for (const msg of [...activeStreamMessages].reverse()) {
      if (msg.kind === 'chat' || msg.kind === 'gift') {
        addParticipant(msg.senderOwnerId, msg.senderName, seedIdx++);
      }
    }
    return Array.from(byOwner.values());
  }, [activeLiveStream, activeLiveStreams, liveViewers, activeStreamMessages, ownerId, profiles]);

  const pendingIncomingPkStream = useMemo(() => {
    return (
      activeLiveStreams.find(
        (s) =>
          !s.pkActive &&
          ((s.pkInviteStatus === 'received' &&
            s.broadcasterOwnerId === ownerId &&
            Boolean(s.pkInviteFromStreamId)) ||
            (s.pkInviteStatus === 'sent' && s.pkInviteTargetOwnerId === ownerId))
      ) ?? null
    );
  }, [activeLiveStreams, ownerId]);

  const myActiveLiveStream = useMemo(
    () => activeLiveStreams.find((s) => s.broadcasterOwnerId === ownerId) ?? null,
    [activeLiveStreams, ownerId]
  );

  const getActiveViewersCount = (streamId: string): number => {
    const cutoff = Date.now() - LIVE_STREAM_TTL_MS;
    const stream = liveStreams.find((s) => s.id === streamId);
    const hostOwnerId = stream?.broadcasterOwnerId ?? '';
    return liveViewers.filter((v) => {
      if (v.streamId !== streamId) return false;
      if (hostOwnerId && v.viewerOwnerId === hostOwnerId) return false;
      const ts = Date.parse(v.lastSeenAt);
      return !Number.isNaN(ts) && ts >= cutoff;
    }).length;
  };

  const onActiveLiveStreamChangeRef = useRef(onActiveLiveStreamChange);
  onActiveLiveStreamChangeRef.current = onActiveLiveStreamChange;
  const onRefreshLiveStreamsRef = useRef(onRefreshLiveStreams);
  onRefreshLiveStreamsRef.current = onRefreshLiveStreams;

  useEffect(() => {
    activeStreamIdRef.current = activeLiveStreamId;
    onActiveLiveStreamChangeRef.current?.(activeLiveStreamId);
  }, [activeLiveStreamId]);

  useEffect(() => {
    return () => {
      onActiveLiveStreamChangeRef.current?.(null);
    };
  }, []);

  useEffect(() => {
    if (feedTab === 'live' && !activeLiveStreamId) {
      onRefreshLiveStreamsRef.current?.();
    }
  }, [feedTab, activeLiveStreamId]);

  // 4-second cooldown ticker for broadcaster speech
  useEffect(() => {
    if (speechCooldownUntil <= Date.now()) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= speechCooldownUntil) {
        window.clearInterval(timer);
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [speechCooldownUntil]);

  // Batch flush tap likes every 5 seconds and on exit
  useEffect(() => {
    if (!activeLiveStreamId) return;
    const interval = window.setInterval(() => {
      if (pendingLikesRef.current > 0) {
        const delta = pendingLikesRef.current;
        const side = pendingLikesSideRef.current;
        pendingLikesRef.current = 0;
        pendingLikesSideRef.current = undefined;
        setPendingLikesCount(0);
        onTapLiveLikeRef.current(activeLiveStreamId, delta, side);
      }
    }, 5000);
    return () => {
      window.clearInterval(interval);
      if (pendingLikesRef.current > 0) {
        const delta = pendingLikesRef.current;
        const side = pendingLikesSideRef.current;
        pendingLikesRef.current = 0;
        pendingLikesSideRef.current = undefined;
        setPendingLikesCount(0);
        onTapLiveLikeRef.current(activeLiveStreamId, delta, side);
      }
    };
  }, [activeLiveStreamId]);

  const onEndPkRef = useRef(onEndLivePkBattle);
  onEndPkRef.current = onEndLivePkBattle;
  const onClearPkRef = useRef(onClearLivePkResult);
  onClearPkRef.current = onClearLivePkResult;

  useEffect(() => {
    if (!activeLiveStream?.pkActive) return;
    setPkTargetSide(
      activeLiveStream.pkOpponentStreamId === activeLiveStream.id ||
        activeLiveStream.pkOpponentOwnerId === ownerId
        ? 'opponent'
        : 'host'
    );
  }, [
    activeLiveStream?.id,
    activeLiveStream?.pkActive,
    activeLiveStream?.pkOpponentStreamId,
    activeLiveStream?.pkOpponentOwnerId,
    ownerId,
  ]);

  // Auto-finish PK Battle when countdown reaches 0 (host primary, guest fallback if host disconnects)
  useEffect(() => {
    if (
      !activeLiveStream ||
      activeLiveStream.status !== 'live' ||
      !activeLiveStream.pkActive ||
      !activeLiveStream.pkEndsAt
    ) {
      return;
    }
    const isHostParticipant = activeLiveStream.broadcasterOwnerId === ownerId;
    const isOpponentParticipant = activeLiveStream.pkOpponentOwnerId === ownerId;
    if (!isHostParticipant && !isOpponentParticipant) return;

    const endMs = Date.parse(activeLiveStream.pkEndsAt);
    if (Number.isNaN(endMs)) return;
    const roundKey = `${activeLiveStream.pkMatchId ?? activeLiveStream.id}_${activeLiveStream.pkStartedAt ?? activeLiveStream.pkEndsAt}`;
    const finishIfExpired = () => {
      const triggerAt = isHostParticipant ? endMs : endMs + 2800;
      if (Date.now() < triggerAt || autoEndedPkRef.current === roundKey) return;
      autoEndedPkRef.current = roundKey;
      const h = activeLiveStream.pkHostScore ?? 0;
      const o = activeLiveStream.pkOpponentScore ?? 0;
      const winner: 'host' | 'opponent' | 'draw' = h > o ? 'host' : o > h ? 'opponent' : 'draw';
      onEndPkRef.current?.(activeLiveStream.id, winner);
    };
    finishIfExpired();
    const timer = window.setInterval(finishIfExpired, 1000);
    return () => window.clearInterval(timer);
  }, [activeLiveStream, ownerId]);

  // Auto-clear PK Winner banner back to normal live broadcast after ~6 seconds
  useEffect(() => {
    if (
      !activeLiveStream ||
      activeLiveStream.status !== 'live' ||
      activeLiveStream.pkActive ||
      !activeLiveStream.pkWinner
    ) {
      return;
    }
    const isHostParticipant = activeLiveStream.broadcasterOwnerId === ownerId;
    const isOpponentParticipant = activeLiveStream.pkOpponentOwnerId === ownerId;
    if (!isHostParticipant && !isOpponentParticipant) return;

    const clearKey = `${activeLiveStream.pkMatchId ?? activeLiveStream.id}_${activeLiveStream.pkWinner}_${activeLiveStream.pkEndsAt ?? ''}`;
    if (autoClearedPkRef.current === clearKey) return;

    const delayMs = isHostParticipant ? 6000 : 7500;
    const timer = window.setTimeout(() => {
      if (autoClearedPkRef.current === clearKey) return;
      autoClearedPkRef.current = clearKey;
      onClearPkRef.current?.(activeLiveStream.id);
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [activeLiveStream, ownerId]);

  useEffect(() => {
    if (activeLiveStreamId) {
      liveChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeLiveStreamId, activeStreamMessages.length]);

  const onJoinLiveRef = useRef(onJoinLiveStream);
  const onLeaveLiveRef = useRef(onLeaveLiveStream);
  useEffect(() => {
    onJoinLiveRef.current = onJoinLiveStream;
    onLeaveLiveRef.current = onLeaveLiveStream;
  }, [onJoinLiveStream, onLeaveLiveStream]);

  // Automatically move guest broadcaster & all viewers to Host stream when PK streams merge
  useEffect(() => {
    if (
      activeLiveStream &&
      activeLiveStream.status === 'ended' &&
      activeLiveStream.endedReason === 'pk_merged' &&
      activeLiveStream.pkRedirectStreamId &&
      activeLiveStream.pkRedirectStreamId !== activeLiveStream.id
    ) {
      const targetHostId = activeLiveStream.pkRedirectStreamId;
      setShowPkSetupModal(false);
      setShowGiftDrawer(false);
      setConfirmEndLive(false);
      setFeedTab('live');
      setActiveLiveStreamId(targetHostId);
      onNotifyRef.current('info', copy.tikbook.pkRedirectedToast);
    }
  }, [
    activeLiveStream,
    copy.tikbook.pkRedirectedToast,
  ]);

  // Update viewer presence ONLY on stream join and stream exit (no periodic heartbeat)
  const activeStreamIsHost = Boolean(
    activeLiveStreamId &&
      liveStreams.some(
        (s) => s.id === activeLiveStreamId && s.broadcasterOwnerId === ownerId
      )
  );
  useEffect(() => {
    if (!activeLiveStreamId || activeStreamIsHost) return;
    onJoinLiveRef.current?.(activeLiveStreamId);
    return () => {
      onLeaveLiveRef.current?.(activeLiveStreamId);
    };
  }, [activeLiveStreamId, activeStreamIsHost]);

  // Inbox Activity Feed derived from likes, comments, and followers on my profile/videos
  const inboxItems = useMemo(() => {
    if (!myProfile) return [];
    const myVideoIds = new Set(videos.filter((v) => v.authorId === myProfile.id).map((v) => v.id));
    const entries: {
      id: string;
      kind: 'like' | 'comment' | 'follow';
      actorName: string;
      actorAvatar: string;
      actorProfileId?: string;
      text: string;
      videoId?: string;
      createdAt: string;
    }[] = [];

    for (const c of comments) {
      if (!myVideoIds.has(c.targetId) || c.authorProfileId === myProfile.id) continue;
      const actor = profiles.find((p) => p.id === c.authorProfileId);
      entries.push({
        id: `c_${c.id}`,
        kind: 'comment',
        actorName: actor?.displayName ?? 'مستخدم',
        actorAvatar: actor?.avatarUrl ?? '',
        actorProfileId: actor?.id,
        text: `علّق على مقطعك: "${c.content}"`,
        videoId: c.targetId,
        createdAt: c.createdAt,
      });
    }

    for (const l of likes) {
      if (!myVideoIds.has(l.targetId) || l.userId === myProfile.id) continue;
      const actor = profiles.find((p) => p.id === l.userId);
      entries.push({
        id: `l_${l.id}`,
        kind: 'like',
        actorName: actor?.displayName ?? 'مستخدم',
        actorAvatar: actor?.avatarUrl ?? '',
        actorProfileId: actor?.id,
        text: 'أعجب بمقطع الفيديو الخاص بك',
        videoId: l.targetId,
        createdAt: l.createdAt,
      });
    }

    for (const f of follows) {
      if (f.targetId !== myProfile.id) continue;
      const actor = profiles.find((p) => p.id === f.followerId);
      entries.push({
        id: `f_${f.id}`,
        kind: 'follow',
        actorName: actor?.displayName ?? 'مستخدم',
        actorAvatar: actor?.avatarUrl ?? '',
        actorProfileId: actor?.id,
        text: 'بدأ في متابعة حسابك',
        createdAt: f.createdAt,
      });
    }

    return entries.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 35);
  }, [myProfile, videos, comments, likes, follows, profiles]);

  // Clamp activeIndex if video count shrinks
  useEffect(() => {
    if (activeVideos.length === 0) {
      if (activeIndex !== 0) setActiveIndex(0);
    } else if (activeIndex >= activeVideos.length) {
      setActiveIndex(activeVideos.length - 1);
    }
  }, [activeVideos.length, activeIndex]);

  // Revoke temporary preview object URL on change/unmount
  useEffect(() => {
    return () => {
      if (preparedVideo?.previewUrl) {
        URL.revokeObjectURL(preparedVideo.previewUrl);
      }
    };
  }, [preparedVideo]);

  // Observe visible slide reliably via IntersectionObserver for auto-play/pause
  useEffect(() => {
    const root = feedContainerRef.current;
    if (!root || activeVideos.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idxAttr = entry.target.getAttribute('data-slide-index');
            const idx = idxAttr !== null ? Number(idxAttr) : -1;
            if (Number.isInteger(idx) && idx >= 0 && idx < activeVideos.length) {
              setActiveIndex(idx);
            }
          }
        }
      },
      { root, threshold: [0.6, 0.85] }
    );

    const children = root.querySelectorAll('[data-slide-index]');
    children.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [activeVideos.length, viewingProfileId, editingProfile, feedFilter, bottomNav, feedTab]);

  // Jump to initialVideoId when opened from chat
  useEffect(() => {
    if (!initialVideoId || sortedVideos.length === 0) return;
    const idx = sortedVideos.findIndex((v) => v.id === initialVideoId);
    if (idx >= 0) {
      setFeedFilter('for_you');
      setFeedTab('videos');
      setBottomNav('home');
      setActiveIndex(idx);
      setViewingProfileId(null);
      setTimeout(() => {
        const container = feedContainerRef.current;
        if (container) {
          container.scrollTo({ top: idx * container.clientHeight, behavior: 'smooth' });
        }
      }, 60);
    }
  }, [initialVideoId, sortedVideos]);

  const scrollToVideoIndex = (idx: number) => {
    const clamped = Math.max(0, Math.min(activeVideos.length - 1, idx));
    setActiveIndex(clamped);
    const container = feedContainerRef.current;
    if (container) {
      container.scrollTo({ top: clamped * container.clientHeight, behavior: 'smooth' });
    }
  };

  const handleFeedScroll = () => {
    const el = feedContainerRef.current;
    if (!el || el.clientHeight === 0) return;
    const nextIdx = Math.round(el.scrollTop / el.clientHeight);
    if (nextIdx !== activeIndex && nextIdx >= 0 && nextIdx < activeVideos.length) {
      setActiveIndex(nextIdx);
    }
  };

  const clearPreparedVideo = () => {
    if (preparedVideo?.previewUrl) {
      URL.revokeObjectURL(preparedVideo.previewUrl);
    }
    setPreparedVideo(null);
    setSelectedFileName('');
    setUploadProgressPct(0);
    setUploadProgressStage('');
  };

  const resetPublishModalState = () => {
    clearPreparedVideo();
    setVideoUrlInput('');
    setCaptionInput('');
    setAudioInput('');
    setPublishErr(null);
    setPublishSuccessMsg(null);
    setPreparingVideo(false);
    setPublishingVideo(false);
  };

  const openPublishModal = () => {
    if (!myProfile) {
      setProfileErr(null);
      setEditingProfile(true);
      return;
    }
    resetPublishModalState();
    setShowPublishModal(true);
  };

  const openStartLiveModal = () => {
    if (!myProfile) {
      setProfileErr(null);
      setEditingProfile(true);
      return;
    }
    if (myLiveBan) {
      onNotify('error', `حسابك محظور من البث المباشر: ${myLiveBan.reason}`);
      return;
    }
    if (myActiveLiveStream) {
      onNotify(
        'error',
        language === 'en'
          ? 'You already have an active live stream! Redirected you to your active broadcast.'
          : 'لديك بث مباشر نشط بالفعل، لا يمكنك فتح أكثر من بث في نفس الوقت. تم فتح بثك القائم.'
      );
      setFeedTab('live');
      setConfirmEndLive(false);
      setShowGiftDrawer(false);
      setActiveLiveStreamId(myActiveLiveStream.id);
      return;
    }
    setLiveTitleInput('');
    setLiveCharInput('broadcaster');
    setLiveBackdropInput('studio');
    setStartLiveErr(null);
    setShowStartLiveModal(true);
  };

  const handleStartLiveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myProfile || startingLive) return;
    setStartLiveErr(null);
    if (myActiveLiveStream) {
      setShowStartLiveModal(false);
      setFeedTab('live');
      setActiveLiveStreamId(myActiveLiveStream.id);
      onNotify(
        'error',
        language === 'en'
          ? 'You already have an active live stream! Redirected to your active broadcast.'
          : 'لديك بث مباشر نشط بالفعل، لا يمكنك فتح أكثر من بث في نفس الوقت.'
      );
      return;
    }
    const cleanTitle = liveTitleInput.trim();
    if (!cleanTitle) {
      setStartLiveErr('أدخل عنواناً للبث المباشر.');
      return;
    }
    setStartingLive(true);
    try {
      const res = await onStartLiveStream({
        profile: myProfile,
        title: cleanTitle,
        characterId: liveCharInput,
        backdropId: liveBackdropInput,
      });
      if (res.error) {
        if (res.stream) {
          setShowStartLiveModal(false);
          setFeedTab('live');
          setActiveLiveStreamId(res.stream.id);
          onNotify('error', res.error);
          return;
        }
        setStartLiveErr(res.error);
        return;
      }
      if (!res.stream) {
        setStartLiveErr('تعذر بدء البث المباشر.');
        return;
      }
      setShowStartLiveModal(false);
      setFeedTab('live');
      setConfirmEndLive(false);
      setShowGiftDrawer(false);
      setSpeechCooldownUntil(0);
      setActiveLiveStreamId(res.stream.id);
    } finally {
      setStartingLive(false);
    }
  };

  const handleSendSpeechSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLiveStream || sendingSpeech) return;
    if (Date.now() < speechCooldownUntil) return;
    const trimmed = speechInput.trim();
    if (!trimmed) return;
    setSendingSpeech(true);
    try {
      const err = await onSendLiveSpeech(activeLiveStream.id, trimmed);
      if (err) {
        onNotify('error', err);
      } else {
        setSpeechInput('');
        setSpeechCooldownUntil(Date.now() + 4000);
        setNowMs(Date.now());
      }
    } finally {
      setSendingSpeech(false);
    }
  };

  const handleSendLiveChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLiveStream || sendingLiveChat) return;
    const trimmed = liveChatInput.trim();
    if (!trimmed) return;
    setSendingLiveChat(true);
    try {
      const err = await onSendLiveChatMessage(activeLiveStream.id, trimmed);
      if (err) {
        onNotify('error', err);
      } else {
        setLiveChatInput('');
      }
    } finally {
      setSendingLiveChat(false);
    }
  };

  const handleTapLikeButton = () => {
    if (!activeLiveStream || activeLiveStream.status !== 'live') return;
    pendingLikesRef.current += 1;
    pendingLikesSideRef.current = activeLiveStream.pkActive ? pkTargetSide : undefined;
    setPendingLikesCount((prev) => prev + 1);
  };

  const handleSendGiftClick = async (giftId: TikbookLiveGiftId) => {
    if (!activeLiveStream || sendingGiftId) return;
    setSendingGiftId(giftId);
    try {
      const targetSide = activeLiveStream.pkActive ? pkTargetSide : undefined;
      const err = await onSendLiveGift(activeLiveStream.id, giftId, targetSide);
      if (err) {
        onNotify('error', err);
      } else {
        setShowGiftDrawer(false);
      }
    } finally {
      setSendingGiftId(null);
    }
  };

  const handleSendPkInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !activeLiveStream?.id?.trim() ||
      !onSendLivePkInvite ||
      startingPk ||
      startingPkRef.current ||
      !selectedPkCandidate?.targetOwnerId?.trim()
    ) {
      return;
    }
    startingPkRef.current = true;
    setStartingPk(true);
    try {
      const resolvedTargetStreamId = (
        selectedPkCandidate.targetStreamId?.trim() ||
        `pk-chat-${activeLiveStream.id.trim()}-${selectedPkCandidate.targetOwnerId.trim()}`
      )
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 64);
      const err = await onSendLivePkInvite(activeLiveStream.id.trim(), {
        targetOwnerId: selectedPkCandidate.targetOwnerId.trim(),
        targetName: selectedPkCandidate.targetName,
        targetCharacterId: selectedPkCandidate.targetCharacterId,
        targetStreamId: resolvedTargetStreamId,
        durationSec: pkDurationSecInput,
      });
      if (err) {
        onNotify('error', err);
      } else {
        setShowPkSetupModal(false);
        setSelectedPkCandidate(null);
      }
    } finally {
      startingPkRef.current = false;
      setStartingPk(false);
    }
  };

  const handleRespondPkInviteAction = async (accept: boolean, inviteStreamId?: string) => {
    const targetInviteStreamId = (
      inviteStreamId ??
      pendingIncomingPkStream?.id ??
      activeLiveStream?.id ??
      ''
    ).trim();
    if (
      !targetInviteStreamId ||
      !onRespondLivePkInvite ||
      respondingPkInvite ||
      respondingPkInviteRef.current
    ) {
      if (!targetInviteStreamId) {
        onNotify('error', 'معرّف دعوة البث غير صالح أو غير متوفر حالياً.');
      }
      return;
    }

    const targetStream =
      liveStreams.find((s) => s.id === targetInviteStreamId) ??
      pendingIncomingPkStream ??
      activeLiveStream ??
      null;
    const isDirectStreamInvite = Boolean(
      targetStream &&
        targetStream.pkInviteStatus === 'received' &&
        targetStream.broadcasterOwnerId === ownerId
    );
    const myActiveOwnedLive = activeLiveStreams.find(
      (s) =>
        s.status === 'live' &&
        s.broadcasterOwnerId === ownerId &&
        s.id !== targetInviteStreamId
    );

    if (accept && targetStream && !isDirectStreamInvite && !myActiveOwnedLive) {
      setPkJoinCharInput(targetStream.pkInviteTargetCharacterId || 'suit');
      setPkJoinBackdropInput(targetStream.backdropId || 'arena');
      setPkJoinErr(null);
      setPkJoinModalStream(targetStream);
      return;
    }

    respondingPkInviteRef.current = true;
    setRespondingPkInvite(true);
    try {
      const res = await onRespondLivePkInvite(targetInviteStreamId, accept);
      if (res?.error) {
        onNotify('error', res.error);
      } else if (accept && res?.hostStreamId) {
        setPkJoinModalStream(null);
        setShowPkSetupModal(false);
        setShowGiftDrawer(false);
        setConfirmEndLive(false);
        setFeedTab('live');
        setActiveLiveStreamId(res.hostStreamId);
      }
    } finally {
      respondingPkInviteRef.current = false;
      setRespondingPkInvite(false);
    }
  };

  const handleConfirmPkJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !pkJoinModalStream?.id ||
      !onRespondLivePkInvite ||
      respondingPkInvite ||
      respondingPkInviteRef.current
    ) {
      return;
    }
    setPkJoinErr(null);
    respondingPkInviteRef.current = true;
    setRespondingPkInvite(true);
    try {
      const res = await onRespondLivePkInvite(pkJoinModalStream.id, true, {
        characterId: pkJoinCharInput,
        backdropId: pkJoinBackdropInput,
      });
      if (res?.error) {
        setPkJoinErr(res.error);
        onNotify('error', res.error);
        return;
      }
      const nextStreamId = res?.hostStreamId || pkJoinModalStream.id;
      setPkJoinModalStream(null);
      setShowPkSetupModal(false);
      setShowGiftDrawer(false);
      setConfirmEndLive(false);
      setFeedTab('live');
      setActiveLiveStreamId(nextStreamId);
    } finally {
      respondingPkInviteRef.current = false;
      setRespondingPkInvite(false);
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProfileErr(null);
    setCropAvatarFile(file);
  };

  const handleVideoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    clearPreparedVideo();
    setPublishErr(null);
    setPublishSuccessMsg(null);
    setPreparingVideo(true);
    setSelectedFileName(file.name);
    setUploadProgressPct(4);
    setUploadProgressStage('جاري التحقق من ملف الفيديو...');

    try {
      const prepared = await prepareVideoFileForCloud(file, (pct, stage) => {
        setUploadProgressPct(pct);
        setUploadProgressStage(stage);
      });
      setPreparedVideo(prepared);
      setUploadProgressPct(100);
      setUploadProgressStage('تم تجهيز الفيديو بنجاح — جاهز للنشر الآن');
    } catch (err) {
      setSelectedFileName('');
      setUploadProgressPct(0);
      setUploadProgressStage('');
      setPublishErr(
        err instanceof Error ? err.message : 'تعذر قراءة أو معالجة ملف الفيديو المرفوع.'
      );
    } finally {
      setPreparingVideo(false);
    }
  };

  const handleSaveProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileErr(null);
    const err = onSaveProfile(
      {
        id: myProfile?.id,
        displayName: setupName.trim(),
        username: setupUsername.trim().replace(/^@+/, '').toLowerCase(),
        bio: setupBio.trim(),
        avatarUrl: setupAvatar.trim(),
      },
      !myProfile
    );
    if (err) {
      setProfileErr(err);
      return;
    }
    setEditingProfile(false);
  };

  const handlePublishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myProfile || preparingVideo || publishingVideo) return;
    setPublishErr(null);
    setPublishSuccessMsg(null);

    if (!captionInput.trim()) {
      setPublishErr('يرجى كتابة وصف أو تعليق للفيديو.');
      return;
    }

    setPublishingVideo(true);
    try {
      if (publishMode === 'upload') {
        if (!preparedVideo) {
          setPublishErr('يرجى اختيار ملف فيديو صالح من جهازك أولاً.');
          setPublishingVideo(false);
          return;
        }

        setUploadProgressPct(5);
        setUploadProgressStage('بدء نشر الفيديو إلى السحابة...');

        const err = await onCreateVideo(myProfile.id, {
          videoUrl: preparedVideo.inlineDataUrl,
          chunks: preparedVideo.chunks,
          mimeType: preparedVideo.mimeType,
          caption: captionInput.trim(),
          audioLabel: audioInput.trim() || undefined,
          onUploadProgress: (pct, stage) => {
            setUploadProgressPct(pct);
            setUploadProgressStage(stage);
          },
        });

        if (err) {
          setPublishErr(err);
          setPublishingVideo(false);
          return;
        }
      } else {
        const rawUrl = videoUrlInput.trim();
        if (!rawUrl) {
          setPublishErr('يرجى إدخال رابط الفيديو.');
          setPublishingVideo(false);
          return;
        }
        setUploadProgressPct(25);
        setUploadProgressStage('جاري التحقق من صلاحية رابط الفيديو...');

        let validatedUrl: string;
        try {
          validatedUrl = await validateDirectVideoUrl(rawUrl);
        } catch (urlErr) {
          setPublishErr(
            urlErr instanceof Error
              ? urlErr.message
              : 'الرابط المدخل غير قابل للتشغيل كفيديو.'
          );
          setUploadProgressPct(0);
          setUploadProgressStage('');
          setPublishingVideo(false);
          return;
        }

        const err = await onCreateVideo(myProfile.id, {
          videoUrl: validatedUrl,
          caption: captionInput.trim(),
          audioLabel: audioInput.trim() || undefined,
          onUploadProgress: (pct, stage) => {
            setUploadProgressPct(pct);
            setUploadProgressStage(stage);
          },
        });

        if (err) {
          setPublishErr(err);
          setPublishingVideo(false);
          return;
        }
      }

      setUploadProgressPct(100);
      setPublishSuccessMsg('تم رفع ونشر الفيديو بنجاح!');
      setTimeout(() => {
        resetPublishModalState();
        setShowPublishModal(false);
        setActiveIndex(0);
        setViewingProfileId(null);
        const container = feedContainerRef.current;
        if (container) {
          container.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 700);
    } finally {
      setPublishingVideo(false);
    }
  };

  // First-time Onboarding / Edit Profile View
  if ((!myProfile && !isAdminSession) || editingProfile) {
    return (
      <div className={`flex-1 flex flex-col overflow-hidden ${isLight ? 'bg-[#F2F2F7] text-slate-900' : 'bg-[#0B0F19]'}`}>
        <div className={`px-3 py-2.5 border-b flex items-center gap-2.5 shrink-0 ${isLight ? 'bg-white border-slate-200' : 'bg-[#111827] border-slate-800'}`}>
          <button
            type="button"
            onClick={() => (editingProfile ? setEditingProfile(false) : onBack())}
            className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border ${isLight ? 'bg-slate-100 border-slate-200 text-slate-700 hover:text-slate-900' : 'bg-[#0B0F19] border-slate-800 text-slate-300 hover:text-white'}`}
            aria-label="رجوع"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-pink-500/15 text-pink-500">
              <Clapperboard className="w-4 h-4" />
            </div>
            <h2 className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
              {editingProfile ? 'تعديل حساب التيك بوك' : 'إنشاء قناة التيك بوك'}
            </h2>
          </div>
        </div>

        <form onSubmit={handleSaveProfileSubmit} className="flex-1 overflow-y-auto p-4 space-y-4">
          {!editingProfile && (
            <div className={`p-3.5 rounded-2xl border text-xs leading-relaxed ${isLight ? 'bg-pink-50 border-pink-200 text-pink-900' : 'bg-pink-500/10 border-pink-500/25 text-pink-200'}`}>
              مرحباً بك في <strong className={isLight ? 'text-pink-950' : 'text-white'}>التيك بوك</strong>! أنشئ ملفك كصانع محتوى لنشر المقاطع الطولية ومشاركتها مع أصدقائك.
            </div>
          )}

          <div className={`p-4 rounded-2xl border space-y-4 ${isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111827] border-slate-800'}`}>
            <div className="flex items-center gap-3">
              <AvatarBadge
                avatarUrl={setupAvatar}
                name={setupName}
                sizeClass="w-14 h-14"
                textClass="text-base"
              />
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => avatarFileRef.current?.click()}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-500 text-[11px] font-bold text-white"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>رفع صورة</span>
                </button>
                <input
                  ref={avatarFileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
                <div className="flex items-center gap-1.5">
                  {AVATAR_PRESETS.slice(0, 5).map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSetupAvatar(preset.id)}
                      className={`w-6 h-6 rounded-full ${preset.bgClass} border ${
                        setupAvatar === preset.id
                          ? isLight ? 'border-slate-900 scale-110' : 'border-white scale-110'
                          : isLight ? 'border-slate-300' : 'border-white/20'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className={`block text-xs font-semibold mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>اسم القناة</label>
              <input
                type="text"
                required
                maxLength={60}
                value={setupName}
                onChange={(e) => setSetupName(e.target.value)}
                className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-xs ${isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-[#0B0F19] border-slate-800 text-white'}`}
              />
            </div>

            <div>
              <label className={`block text-xs font-semibold mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                اسم المستخدم (@username)
              </label>
              <input
                type="text"
                required
                maxLength={28}
                value={setupUsername}
                onChange={(e) => setSetupUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                dir="ltr"
                className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-xs font-mono-tabular text-right ${isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-[#0B0F19] border-slate-800 text-white'}`}
              />
            </div>

            <div>
              <label className={`block text-xs font-semibold mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>الوصف</label>
              <textarea
                rows={2}
                maxLength={220}
                value={setupBio}
                onChange={(e) => setSetupBio(e.target.value)}
                placeholder="نبذة عن مقاطعك..."
                className={`w-full px-3 py-2 rounded-xl border text-xs ${isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-[#0B0F19] border-slate-800 text-white'}`}
              />
            </div>

            {profileErr && (
              <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-[11px] text-red-500">
                {profileErr}
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-xs font-extrabold text-white"
            >
              {editingProfile && myProfile ? 'حفظ التعديلات' : 'دخول إلى التيك بوك'}
            </button>
          </div>
        </form>

        <ImageCropperModal
          file={cropAvatarFile}
          title="ضبط وقص صورة القناة"
          shape="circle"
          maxDataUrlLength={63000}
          onCancel={() => setCropAvatarFile(null)}
          onConfirm={(croppedUrl) => {
            setCropAvatarFile(null);
            setSetupAvatar(croppedUrl);
          }}
        />
      </div>
    );
  }

  const viewingProfile = viewingProfileId
    ? profiles.find((p) => p.id === viewingProfileId) ?? null
    : null;

  // Publisher Profile View
  if (viewingProfile) {
    const creatorVideos = sortedVideos.filter((v) => v.authorId === viewingProfile.id);
    const creatorFollowerCount = follows.filter((f) => f.targetId === viewingProfile.id).length;
    const creatorFollowingCount = follows.filter((f) => f.followerId === viewingProfile.id).length;
    const creatorLikesCount = likes.filter((l) =>
      creatorVideos.some((v) => v.id === l.targetId)
    ).length;

    return (
      <div className={`flex-1 flex flex-col overflow-hidden ${isLight ? 'bg-[#F2F2F7] text-slate-900' : 'bg-[#0B0F19]'}`}>
        <div className={`px-3 py-2.5 border-b flex items-center justify-between shrink-0 ${isLight ? 'bg-white border-slate-200' : 'bg-[#111827] border-slate-800'}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setViewingProfileId(null)}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border shrink-0 ${isLight ? 'bg-slate-100 border-slate-200 text-slate-700 hover:text-slate-900' : 'bg-[#0B0F19] border-slate-800 text-slate-300 hover:text-white'}`}
              aria-label="العودة للمشاهدة"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <h2 className={`text-sm font-extrabold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  {viewingProfile.displayName}
                </h2>
                {viewingProfile.verified && <BadgeCheck className="w-4 h-4 text-sky-400 shrink-0" />}
              </div>
              <p className={`text-[10px] font-mono-tabular truncate ${isLight ? 'text-slate-500' : 'text-slate-400'}`} dir="ltr">
                @{viewingProfile.username}
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className={`flex flex-col items-center text-center space-y-2.5 p-4 rounded-2xl border ${isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111827] border-slate-800'}`}>
            <AvatarBadge
              avatarUrl={viewingProfile.avatarUrl}
              name={viewingProfile.displayName}
              sizeClass="w-16 h-16"
              textClass="text-lg"
            />
            <div>
              <div className="flex items-center justify-center gap-1.5">
                <h3 className={`text-base font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>{viewingProfile.displayName}</h3>
                {viewingProfile.verified && <BadgeCheck className="w-4 h-4 text-sky-400" />}
              </div>
              <p className={`text-xs font-mono-tabular ${isLight ? 'text-slate-500' : 'text-slate-400'}`} dir="ltr">
                @{viewingProfile.username}
              </p>
            </div>

            {viewingProfile.bio && (
              <p className={`text-xs leading-relaxed max-w-xs ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>{viewingProfile.bio}</p>
            )}

            <div className={`grid grid-cols-3 gap-4 pt-2 w-full max-w-xs border-t ${isLight ? 'border-slate-200' : 'border-slate-800/80'}`}>
              <div>
                <p className={`text-sm font-mono-tabular font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  {creatorFollowingCount}
                </p>
                <p className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>يتابع</p>
              </div>
              <div>
                <p className={`text-sm font-mono-tabular font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  {creatorFollowerCount}
                </p>
                <p className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>متابع</p>
              </div>
              <div>
                <p className={`text-sm font-mono-tabular font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  {creatorLikesCount}
                </p>
                <p className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>إعجاب</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {myProfile && viewingProfile.id === myProfile.id ? (
                <button
                  type="button"
                  onClick={() => {
                    setSetupName(myProfile.displayName ?? '');
                    setSetupUsername(myProfile.username ?? '');
                    setSetupBio(myProfile.bio ?? '');
                    setSetupAvatar(myProfile.avatarUrl ?? '');
                    setEditingProfile(true);
                  }}
                  className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold ${isLight ? 'bg-slate-200 hover:bg-slate-300 text-slate-900' : 'bg-slate-800 hover:bg-slate-700 text-white'}`}
                >
                  تعديل الملف
                </button>
              ) : myProfile ? (
                <button
                  type="button"
                  onClick={() => onToggleFollow(myProfile.id, viewingProfile.id)}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold ${
                    followingSet.has(viewingProfile.id)
                      ? isLight ? 'bg-slate-200 text-slate-800 border border-slate-300' : 'bg-slate-800 text-slate-200 border border-slate-700'
                      : 'bg-rose-600 hover:bg-rose-500 text-white'
                  }`}
                >
                  {followingSet.has(viewingProfile.id) ? (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>متابَع</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>متابعة</span>
                    </>
                  )}
                </button>
              ) : null}

              {isAdminSession && (
                <button
                  type="button"
                  onClick={() => onAdminToggleVerify(viewingProfile.id, !viewingProfile.verified)}
                  className={`min-h-[40px] inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold border ${
                    viewingProfile.verified
                      ? 'border-red-500/35 bg-red-500/10 text-red-500'
                      : 'border-sky-500/40 bg-sky-500/15 text-sky-500'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{viewingProfile.verified ? 'إلغاء التوثيق' : 'توثيق'}</span>
                </button>
              )}
            </div>
          </div>

          {/* 3-Column Vertical Video Grid */}
          <div className="space-y-2">
            <h4 className={`text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
              المقاطع المنشورة ({creatorVideos.length})
            </h4>
            {creatorVideos.length === 0 ? (
              <div className={`p-8 rounded-2xl border text-center text-xs ${isLight ? 'bg-white border-slate-200 text-slate-500' : 'bg-[#111827] border-slate-800 text-slate-400'}`}>
                لم ينشر هذا الحساب أي مقاطع بعد.
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {creatorVideos.map((vid) => {
                  const vidLikes = likes.filter((l) => l.targetId === vid.id).length;
                  const globalIdx = sortedVideos.findIndex((sv) => sv.id === vid.id);
                  const canDeleteCard =
                    isAdminSession || (myProfile ? vid.authorId === myProfile.id : false);
                  return (
                    <div
                      key={vid.id}
                      onClick={() => {
                        setFeedFilter('for_you');
                        setFeedTab('videos');
                        setBottomNav('home');
                        setViewingProfileId(null);
                        setTimeout(() => {
                          setActiveIndex(Math.max(0, globalIdx));
                          const c = feedContainerRef.current;
                          if (c && globalIdx >= 0) {
                            c.scrollTo({ top: globalIdx * c.clientHeight, behavior: 'smooth' });
                          }
                        }, 50);
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setFeedFilter('for_you');
                          setFeedTab('videos');
                          setBottomNav('home');
                          setViewingProfileId(null);
                          setTimeout(() => {
                            setActiveIndex(Math.max(0, globalIdx));
                            const c = feedContainerRef.current;
                            if (c && globalIdx >= 0) {
                              c.scrollTo({ top: globalIdx * c.clientHeight, behavior: 'smooth' });
                            }
                          }, 50);
                        }
                      }}
                      className="aspect-[9/16] rounded-xl bg-gradient-to-b from-slate-800 to-slate-950 border border-slate-800 relative overflow-hidden flex flex-col justify-between p-2 text-right group hover:border-pink-500/50 cursor-pointer"
                    >
                      {canDeleteCard && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteVideoId(vid.id);
                          }}
                          className="absolute top-1.5 left-1.5 z-10 w-7 h-7 rounded-full bg-red-600/85 hover:bg-red-500 text-white flex items-center justify-center shadow"
                          title="حذف الفيديو"
                          aria-label="حذف الفيديو"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <Film className="w-5 h-5 text-pink-400/70 self-center my-auto group-hover:scale-110 transition-transform" />
                      <div className="space-y-0.5">
                        <p className="text-[10px] text-white line-clamp-2 font-semibold">
                          {vid.caption}
                        </p>
                        <p className="text-[9px] font-mono-tabular text-pink-300 inline-flex items-center gap-0.5">
                          <Heart className="w-2.5 h-2.5 fill-pink-400" />
                          <span>{vidLikes}</span>
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const shareDirectory = citizens.filter((c) => {
    if (citizen && c.id === citizen.id) return false;
    const q = shareSearch.trim().toLowerCase();
    if (!q) return true;
    return getCitizenFullName(c).toLowerCase().includes(q) || c.nationalId.includes(q);
  });

  const pkJoinModalElement = pkJoinModalStream ? (
    <div
      className="absolute inset-0 z-40 bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-3"
      onClick={() => !respondingPkInvite && setPkJoinModalStream(null)}
    >
      <form
        onSubmit={handleConfirmPkJoinSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-h-[94%] flex flex-col rounded-t-3xl sm:rounded-2xl border-t sm:border shadow-2xl overflow-hidden bg-[#111827] border-slate-700 text-white"
      >
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Swords className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-white truncate">
                {language === 'en' ? 'Join PK Challenge' : 'الانضمام إلى جولة التحدي'}
              </p>
              <p className="text-[10px] text-amber-300/90 truncate">
                {language === 'en'
                  ? `Against ${pkJoinModalStream.broadcasterName}`
                  : `ضد ${pkJoinModalStream.broadcasterName} (${Math.max(
                      1,
                      Math.round((pkJoinModalStream.pkDurationSec ?? 180) / 60)
                    )} دقائق)`}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={respondingPkInvite}
            onClick={() => setPkJoinModalStream(null)}
            className="w-9 h-9 flex items-center justify-center rounded-xl text-slate-400 hover:text-white shrink-0"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
          {/* Dual PK Split Preview */}
          <div
            dir="ltr"
            className="relative h-32 rounded-2xl overflow-hidden border border-slate-700 grid grid-cols-2"
          >
            <div className="relative h-full overflow-hidden">
              <Backdrop2DSvg backdropId={pkJoinModalStream.backdropId} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20 flex flex-col items-center justify-end pb-1.5">
                <Character2DSvg characterId={pkJoinModalStream.characterId} size={68} />
                <span className="mt-0.5 px-2 py-0.5 rounded-full bg-rose-600/90 text-white text-[9px] font-black truncate max-w-[92%]">
                  {pkJoinModalStream.broadcasterName}
                </span>
              </div>
            </div>
            <div className="relative h-full overflow-hidden border-l border-white/25">
              <Backdrop2DSvg backdropId={pkJoinBackdropInput} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20 flex flex-col items-center justify-end pb-1.5">
                <Character2DSvg characterId={pkJoinCharInput} size={68} />
                <span className="mt-0.5 px-2 py-0.5 rounded-full bg-sky-600/90 text-white text-[9px] font-black truncate max-w-[92%]">
                  {language === 'en' ? 'You' : 'أنت'}
                </span>
              </div>
            </div>
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-gradient-to-br from-amber-400 via-orange-500 to-rose-600 border-2 border-white shadow-xl flex items-center justify-center text-slate-950 font-black text-[10px] pointer-events-none">
              VS
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
              {language === 'en' ? 'Choose Your Character' : 'اختر شخصيتك للجولة'}
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {TIKBOOK_LIVE_CHARACTERS.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setPkJoinCharInput(ch.id)}
                  className={`p-1.5 min-h-[44px] rounded-xl border bg-gradient-to-b flex flex-col items-center gap-0.5 transition-all ${
                    ch.accentClass
                  } ${
                    pkJoinCharInput === ch.id
                      ? 'ring-2 ring-amber-400 scale-[1.02]'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  <Character2DSvg characterId={ch.id} size={40} />
                  <span className="text-[9px] font-bold text-white truncate w-full text-center">
                    {ch.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
              {language === 'en' ? 'Choose Your Backdrop' : 'اختر خلفيتك للجولة'}
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {TIKBOOK_LIVE_BACKDROPS.map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => setPkJoinBackdropInput(bg.id)}
                  className={`min-h-[44px] rounded-xl border overflow-hidden text-center transition-all ${
                    pkJoinBackdropInput === bg.id
                      ? 'border-amber-400 ring-2 ring-amber-400/50'
                      : 'border-slate-800 opacity-80 hover:opacity-100'
                  }`}
                >
                  <div className="h-10 w-full overflow-hidden">
                    <Backdrop2DSvg backdropId={bg.id} />
                  </div>
                  <p className="py-1 px-1 text-[9px] font-bold truncate text-white bg-[#0B0F19]">
                    {bg.name}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {pkJoinErr && (
            <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/35 text-[11px] text-red-300">
              {pkJoinErr}
            </div>
          )}
        </div>

        <div className="p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] border-t border-slate-800 bg-[#111827] shrink-0">
          <button
            type="submit"
            disabled={respondingPkInvite}
            className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-600 hover:from-emerald-400 hover:to-sky-500 disabled:opacity-50 text-xs font-black text-white inline-flex items-center justify-center gap-2 shadow-lg"
          >
            {respondingPkInvite ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Swords className="w-4 h-4" />
            )}
            <span>
              {respondingPkInvite
                ? language === 'en'
                  ? 'Joining PK Battle...'
                  : 'جاري الانضمام إلى الجولة...'
                : language === 'en'
                  ? 'Confirm & Enter PK Battle Now'
                  : 'تأكيد والانضمام للجولة فوراً'}
            </span>
          </button>
        </div>
      </form>
    </div>
  ) : null;

  // Active Live Stream Room View
  if (activeLiveStream) {
    const isBroadcaster = activeLiveStream.broadcasterOwnerId === ownerId;
    const broadcasterAvatarUrl =
      profiles.find((p) => p.id === activeLiveStream.broadcasterProfileId)?.avatarUrl ?? '';
    const cooldownRemainingSec = Math.max(0, Math.ceil((speechCooldownUntil - nowMs) / 1000));
    const latestGiftMsg = [...activeStreamMessages]
      .reverse()
      .find(
        (m) =>
          m.kind === 'gift' &&
          Date.now() - new Date(m.createdAt).getTime() < 7000
      ) ?? null;
    const viewerMessagesCount = activeStreamMessages.filter((m) => m.kind === 'chat').length;

    if (activeLiveStream.status === 'ended') {
      return (
        <div className={`flex-1 min-h-0 flex flex-col overflow-hidden ${isLight ? 'bg-[#F2F2F7] text-slate-900' : 'bg-[#0B0F19]'}`}>
          <div className={`px-3 py-2.5 border-b flex items-center justify-between shrink-0 ${isLight ? 'bg-white border-slate-200' : 'bg-[#111827] border-slate-800'}`}>
            <button
              type="button"
              onClick={() => {
                setActiveLiveStreamId(null);
                setConfirmEndLive(false);
              }}
              className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border ${isLight ? 'bg-slate-100 border-slate-200 text-slate-700 hover:text-slate-900' : 'bg-[#0B0F19] border-slate-800 text-slate-300 hover:text-white'}`}
              aria-label="رجوع"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <span className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>انتهى البث المباشر</span>
            <div className="w-10" />
          </div>

          <div className="flex-1 overflow-y-auto p-4 flex flex-col items-center justify-center space-y-4 text-center">
            <div
              className={`w-16 h-16 rounded-2xl flex items-center justify-center border ${
                activeLiveStream.endedReason === 'admin_stopped'
                  ? 'bg-red-500/15 border-red-500/35 text-red-500'
                  : 'bg-amber-500/15 border-amber-500/35 text-amber-500'
              }`}
            >
              {activeLiveStream.endedReason === 'admin_stopped' ? (
                <Ban className="w-8 h-8" />
              ) : (
                <Trophy className="w-8 h-8" />
              )}
            </div>

            <div className="space-y-1 max-w-xs">
              <h2 className={`text-base font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {activeLiveStream.endedReason === 'admin_stopped'
                  ? 'تم إيقاف البث من قبل الإدارة'
                  : isBroadcaster
                    ? 'ملخص البث المباشر'
                    : 'أنهى المذيع البث المباشر'}
              </h2>
              <p className={`text-xs truncate ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>{activeLiveStream.title}</p>
            </div>

            <div className="w-full max-w-xs grid grid-cols-2 gap-2.5">
              <div className={`p-3 rounded-xl border ${isLight ? 'bg-white border-slate-200' : 'bg-[#111827] border-slate-800'}`}>
                <p className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>إجمالي الدعم</p>
                <p className="text-sm font-extrabold font-mono-tabular text-amber-500 mt-0.5">
                  {formatCurrency(activeLiveStream.totalGiftsValue)}
                </p>
              </div>
              <div className={`p-3 rounded-xl border ${isLight ? 'bg-white border-slate-200' : 'bg-[#111827] border-slate-800'}`}>
                <p className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>عدد الهدايا</p>
                <p className="text-sm font-extrabold font-mono-tabular text-pink-500 mt-0.5">
                  {activeLiveStream.giftsCount}
                </p>
              </div>
              <div className={`p-3 rounded-xl border ${isLight ? 'bg-white border-slate-200' : 'bg-[#111827] border-slate-800'}`}>
                <p className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>التكبيس (الإعجابات)</p>
                <p className="text-sm font-extrabold font-mono-tabular text-rose-500 mt-0.5">
                  {activeLiveStream.likesCount.toLocaleString('en-US')}
                </p>
              </div>
              <div className={`p-3 rounded-xl border ${isLight ? 'bg-white border-slate-200' : 'bg-[#111827] border-slate-800'}`}>
                <p className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>تعليقات المشاهدين</p>
                <p className="text-sm font-extrabold font-mono-tabular text-sky-500 mt-0.5">
                  {viewerMessagesCount}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveLiveStreamId(null);
                setConfirmEndLive(false);
              }}
              className="w-full max-w-xs min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-extrabold text-white"
            >
              العودة إلى التيك بوك
            </button>
          </div>
        </div>
      );
    }

    const broadcasterProfile =
      profiles.find((p) => p.id === activeLiveStream.broadcasterProfileId) ?? null;
    const isFollowingBroadcaster = broadcasterProfile
      ? followingSet.has(broadcasterProfile.id)
      : false;
    const isPkOpponent = Boolean(
      activeLiveStream.pkActive &&
        activeLiveStream.pkOpponentOwnerId &&
        activeLiveStream.pkOpponentOwnerId === ownerId &&
        !isBroadcaster
    );

    return (
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-black relative">
        {/* Full-Screen Vertical 2D Animated Live Stage */}
        <div className="absolute inset-0">
          <TikbookLiveStage
            stream={activeLiveStream}
            broadcasterAvatarUrl={broadcasterAvatarUrl}
            displayLikesCount={activeLiveStream.likesCount + pendingLikesCount}
            viewersCount={getActiveViewersCount(activeLiveStream.id)}
            latestGiftMessage={latestGiftMsg}
            pkPendingHostBonus={
              activeLiveStream.pkActive && pkTargetSide === 'host'
                ? pendingLikesCount * (activeLiveStream.pkMultiplier ?? 1)
                : 0
            }
            pkPendingOpponentBonus={
              activeLiveStream.pkActive && pkTargetSide === 'opponent'
                ? pendingLikesCount * (activeLiveStream.pkMultiplier ?? 1)
                : 0
            }
            fullScreenVertical
          />
        </div>

        {/* Non-overlapping 9:16 Live HUD Layer: Top Bar | Open Character Stage | Docked Chat & Controls */}
        <div className="relative z-20 flex-1 min-h-0 flex flex-col justify-between pointer-events-none">
          {/* Top Translucent Live Stream Overlay Bar */}
          <div
            dir="ltr"
            className="shrink-0 pointer-events-auto px-2.5 pt-2 pb-1.5 flex items-start justify-between gap-2 bg-gradient-to-b from-black/80 via-black/40 to-transparent"
          >
            {/* Left: Broadcaster Info + Quick Follow */}
            <div className="flex items-center gap-1.5 min-w-0 max-w-[58%] bg-black/55 backdrop-blur-md border border-white/15 rounded-full p-1 pr-2">
              <AvatarBadge
                avatarUrl={broadcasterAvatarUrl}
                name={activeLiveStream.broadcasterName}
                sizeClass="w-7 h-7"
                textClass="text-[10px]"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-white truncate leading-tight">
                  {activeLiveStream.broadcasterName}
                </p>
                <p className="text-[9px] text-white/75 truncate leading-tight">
                  {activeLiveStream.title}
                </p>
              </div>
              {!isBroadcaster && myProfile && broadcasterProfile && (
                <button
                  type="button"
                  onClick={() => onToggleFollow(myProfile.id, broadcasterProfile.id)}
                  className={`px-2 py-0.5 rounded-full text-[9px] font-bold shrink-0 transition-colors ${
                    isFollowingBroadcaster
                      ? 'bg-white/15 text-white/85'
                      : 'bg-rose-500 hover:bg-rose-400 text-white'
                  }`}
                >
                  {isFollowingBroadcaster ? copy.tikbook.followingLabel : copy.tikbook.follow}
                </button>
              )}
            </div>

            {/* Right: Viewers, LIVE Tag, Likes/Coins & Exit/End */}
            <div className="flex flex-col items-end gap-1 shrink-0">
              <div className="flex items-center gap-1">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white text-[10px] font-mono-tabular font-bold">
                  <Eye className="w-2.5 h-2.5 text-sky-300" />
                  <span>{getActiveViewersCount(activeLiveStream.id)}</span>
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-600/95 text-white text-[10px] font-extrabold shadow">
                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                  <span>{copy.tikbook.live}</span>
                </span>

                {isBroadcaster ? (
                  !confirmEndLive ? (
                    <button
                      type="button"
                      onClick={() => setConfirmEndLive(true)}
                      className="h-8 inline-flex items-center gap-1 px-2.5 rounded-full bg-red-600/90 hover:bg-red-500 text-[10px] font-bold text-white shadow shrink-0"
                    >
                      <StopCircle className="w-3 h-3" />
                      <span>إنهاء</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmEndLive(false);
                          onEndLiveStream(activeLiveStream.id);
                        }}
                        className="h-8 px-2.5 rounded-full bg-red-600 text-[10px] font-bold text-white"
                      >
                        تأكيد
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmEndLive(false)}
                        className="h-8 px-2.5 rounded-full bg-black/75 text-[10px] text-slate-200"
                      >
                        تراجع
                      </button>
                    </div>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveLiveStreamId(null);
                      setShowGiftDrawer(false);
                      setConfirmEndLive(false);
                    }}
                    className="w-8 h-8 flex items-center justify-center rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white hover:bg-black/85"
                    aria-label="إغلاق البث"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 text-[10px] font-mono-tabular font-bold">
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-black/50 backdrop-blur-md border border-white/10 text-rose-300">
                  <Heart className="w-2.5 h-2.5 fill-rose-400 text-rose-400" />
                  <span>{(activeLiveStream.likesCount + pendingLikesCount).toLocaleString('en-US')}</span>
                </span>
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-black/50 backdrop-blur-md border border-amber-400/25 text-amber-300">
                  <Coins className="w-2.5 h-2.5 text-amber-400" />
                  <span>{formatCurrency(activeLiveStream.totalGiftsValue)}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Open Middle Viewport (keeps 2D fighters & speech bubbles unobstructed) */}
          <div className="flex-1 min-h-[120px]" />

          {/* Bottom Docked Chat Stream + PK Controls + Input Bar */}
          <div className="shrink-0 pointer-events-auto w-full max-w-full px-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] pt-3 bg-gradient-to-t from-black/95 via-black/80 to-transparent flex flex-col gap-1.5">
            {/* Compact Translucent Live Chat Feed (never collides with bottom bar) */}
            {activeStreamMessages.length > 0 && (
              <div
                className={`${
                  activeLiveStream.pkActive ? 'max-h-[104px]' : 'max-h-[138px]'
                } max-w-[90%] overflow-y-auto no-scrollbar space-y-1`}
              >
                {activeStreamMessages.slice(-20).map((msg) => {
                  if (msg.kind === 'system') {
                    return (
                      <div
                        key={msg.id}
                        className="inline-block px-2.5 py-0.5 rounded-full bg-black/45 backdrop-blur-md text-[10px] text-white/80"
                      >
                        {msg.text}
                      </div>
                    );
                  }
                  if (msg.kind === 'gift') {
                    return (
                      <div
                        key={msg.id}
                        className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-amber-500/80 to-rose-500/75 backdrop-blur-md border border-amber-200/40 flex items-center justify-between gap-2 text-[10.5px] shadow-md"
                      >
                        <div className="flex items-center gap-1 min-w-0">
                          <Sparkles className="w-3 h-3 text-yellow-200 shrink-0" />
                          <span className="font-bold text-white truncate">{msg.senderName}</span>
                          <span className="text-white/95 shrink-0">أرسل {msg.giftName}</span>
                        </div>
                        <span className="font-mono-tabular font-extrabold text-yellow-100 shrink-0">
                          {formatCurrency(msg.giftAmount ?? 0)}
                        </span>
                      </div>
                    );
                  }
                  return (
                    <div
                      key={msg.id}
                      className="w-fit max-w-full px-2.5 py-1 rounded-2xl bg-black/50 backdrop-blur-md border border-white/10 text-[11px] leading-snug"
                    >
                      <span className="font-bold text-sky-300 ml-1.5">{msg.senderName}:</span>
                      <span className="text-white/95 break-words">{msg.text}</span>
                    </div>
                  );
                })}
                <div ref={liveChatEndRef} />
              </div>
            )}

            {/* Incoming PK Challenge Invitation Card */}
            {!activeLiveStream.pkActive && pendingIncomingPkStream && (() => {
              const isDirectStreamInvite =
                pendingIncomingPkStream.pkInviteStatus === 'received' &&
                pendingIncomingPkStream.broadcasterOwnerId === ownerId;
              const inviterName = isDirectStreamInvite
                ? pendingIncomingPkStream.pkInviteFromName || ''
                : pendingIncomingPkStream.broadcasterName;
              const inviterChar = isDirectStreamInvite
                ? pendingIncomingPkStream.pkInviteFromCharacterId ?? 'broadcaster'
                : pendingIncomingPkStream.characterId;
              return (
                <div className="p-2.5 rounded-2xl bg-[#111827]/95 border border-amber-400/50 shadow-2xl space-y-2 backdrop-blur-md">
                  <div className="flex items-center gap-2.5">
                    <div className="shrink-0">
                      <Character2DSvg characterId={inviterChar} size={38} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-black text-amber-300 flex items-center gap-1">
                        <Swords className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {copy.tikbook.pkInviteReceived} {inviterName}
                        </span>
                      </p>
                      <p className="text-[10px] text-slate-300 mt-0.5">
                        {copy.tikbook.pkDurationLabel}:{' '}
                        {Math.max(1, Math.round((pendingIncomingPkStream.pkDurationSec ?? 180) / 60))}{' '}
                        {language === 'en' ? 'min' : 'دقائق'}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={respondingPkInvite}
                      onClick={() => handleRespondPkInviteAction(true, pendingIncomingPkStream.id)}
                      className="min-h-[40px] rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 disabled:opacity-50 text-white text-[11px] font-black shadow"
                    >
                      {copy.tikbook.pkAcceptInvite}
                    </button>
                    <button
                      type="button"
                      disabled={respondingPkInvite}
                      onClick={() => handleRespondPkInviteAction(false, pendingIncomingPkStream.id)}
                      className="min-h-[40px] rounded-xl bg-white/10 hover:bg-rose-600/80 disabled:opacity-50 text-white text-[11px] font-bold border border-white/15"
                    >
                      {copy.tikbook.pkDeclineInvite}
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Broadcaster PK Control Strip */}
            {isBroadcaster && (onSendLivePkInvite || activeLiveStream.pkActive || activeLiveStream.pkWinner) && (
              <div className="flex items-center justify-between gap-1.5 w-full overflow-x-auto no-scrollbar">
                {!activeLiveStream.pkActive ? (
                  activeLiveStream.pkWinner ? (
                    <div className="flex items-center justify-between gap-2 w-full px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[10px] font-bold">
                      <span className="truncate">
                        {language === 'en' ? 'PK finished — returning to live...' : 'انتهت الجولة — جاري العودة للبث العادي...'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onClearLivePkResult?.(activeLiveStream.id)}
                        className="min-h-[30px] px-2.5 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-black shrink-0"
                      >
                        {language === 'en' ? 'Solo Live' : 'عودة الآن'}
                      </button>
                    </div>
                  ) : activeLiveStream.pkInviteStatus === 'sent' ? (
                    <div className="flex items-center justify-between gap-2 w-full px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold">
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                        <span className="truncate">
                          {copy.tikbook.pkInviteSentWait} {activeLiveStream.pkInviteTargetName}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => onCancelLivePkInvite?.(activeLiveStream.id)}
                        className="min-h-[30px] px-2.5 rounded-lg bg-black/60 hover:bg-rose-600 text-white text-[10px] font-extrabold shrink-0"
                      >
                        {copy.tikbook.pkCancelInvite}
                      </button>
                    </div>
                  ) : activeLiveStream.pkInviteStatus !== 'received' && onSendLivePkInvite ? (
                    <button
                      type="button"
                      onClick={() => {
                        const defaultTab =
                          pkInviteEligibleStreams.length === 0 && pkChatParticipants.length > 0
                            ? 'chat'
                            : 'streams';
                        setPkSourceTab(defaultTab);
                        if (defaultTab === 'streams' && pkInviteEligibleStreams[0]) {
                          const s = pkInviteEligibleStreams[0];
                          setSelectedPkCandidate({
                            targetOwnerId: s.broadcasterOwnerId,
                            targetName: s.broadcasterName,
                            targetCharacterId: s.characterId,
                            targetStreamId: s.id,
                          });
                        } else if (pkChatParticipants[0]) {
                          const c = pkChatParticipants[0];
                          setSelectedPkCandidate({
                            targetOwnerId: c.targetOwnerId,
                            targetName: c.targetName,
                            targetCharacterId: c.targetCharacterId,
                            targetStreamId: c.targetStreamId,
                          });
                        } else {
                          setSelectedPkCandidate(null);
                        }
                        setPkDurationSecInput(180);
                        setShowPkSetupModal(true);
                      }}
                      className="min-h-[36px] px-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-rose-600 text-white text-[10.5px] font-black inline-flex items-center gap-1.5 shadow shrink-0"
                    >
                      <Swords className="w-3.5 h-3.5" />
                      <span>{copy.tikbook.pkBattle}</span>
                    </button>
                  ) : null
                ) : (
                  <div className="flex items-center gap-1.5 w-full justify-between">
                    <div className="flex items-center gap-1">
                      {([1, 2, 3, 5] as const).map((m) => {
                        const activeMult = (activeLiveStream.pkMultiplier ?? 1) === m;
                        return (
                          <button
                            key={m}
                            type="button"
                            onClick={() => onSetLivePkMultiplier?.(activeLiveStream.id, m)}
                            className={`min-h-[34px] px-2.5 rounded-xl text-[10px] font-black border transition-all ${
                              activeMult
                                ? 'bg-amber-400 border-amber-200 text-slate-950 shadow'
                                : 'bg-black/60 border-white/15 text-white/80 hover:text-white'
                            }`}
                          >
                            x{m}
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const h = activeLiveStream.pkHostScore ?? 0;
                        const o = activeLiveStream.pkOpponentScore ?? 0;
                        const winner: 'host' | 'opponent' | 'draw' =
                          h > o ? 'host' : o > h ? 'opponent' : 'draw';
                        onEndLivePkBattle?.(activeLiveStream.id, winner);
                      }}
                      className="min-h-[34px] px-3 rounded-xl bg-red-600/90 hover:bg-red-500 text-white text-[10px] font-bold shrink-0"
                    >
                      {copy.tikbook.pkEndNowBtn}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Spectator PK Target Selector */}
            {!isBroadcaster && !isPkOpponent && activeLiveStream.pkActive && activeLiveStream.pkOpponentName && (
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setPkTargetSide('host')}
                  className={`min-h-[36px] px-2.5 rounded-xl text-[10px] font-extrabold border truncate transition-all ${
                    pkTargetSide === 'host'
                      ? 'bg-rose-600 border-rose-300 text-white shadow'
                      : 'bg-black/60 border-white/15 text-white/75'
                  }`}
                >
                  {copy.tikbook.pkSupportHost}:{' '}
                  {activeLiveStream.pkHostName || activeLiveStream.broadcasterName}
                </button>
                <button
                  type="button"
                  onClick={() => setPkTargetSide('opponent')}
                  className={`min-h-[36px] px-2.5 rounded-xl text-[10px] font-extrabold border truncate transition-all ${
                    pkTargetSide === 'opponent'
                      ? 'bg-sky-600 border-sky-300 text-white shadow'
                      : 'bg-black/60 border-white/15 text-white/75'
                  }`}
                >
                  {copy.tikbook.pkSupportOpponent}: {activeLiveStream.pkOpponentName}
                </button>
              </div>
            )}

            {/* PK Guest/Opponent Speech Mode Switcher (Speech Bubble over Opponent Character vs Chat) */}
            {isPkOpponent && (
              <div className="flex items-center justify-between gap-1.5">
                <div className="grid grid-cols-2 gap-1 flex-1 p-1 rounded-xl bg-black/70 border border-sky-400/35">
                  <button
                    type="button"
                    onClick={() => setPkOpponentInputMode('speech')}
                    className={`min-h-[32px] px-2 rounded-lg text-[10px] font-extrabold transition-colors ${
                      pkOpponentInputMode === 'speech'
                        ? 'bg-sky-500 text-white shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {language === 'en' ? 'Bubble Above Me' : 'كلام فوق شخصيتي'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPkOpponentInputMode('chat')}
                    className={`min-h-[32px] px-2 rounded-lg text-[10px] font-extrabold transition-colors ${
                      pkOpponentInputMode === 'chat'
                        ? 'bg-white/20 text-white shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {language === 'en' ? 'Stream Chat' : 'تعليق بالشات'}
                  </button>
                </div>
                {cooldownRemainingSec > 0 && pkOpponentInputMode === 'speech' && (
                  <span className="text-[10px] font-mono-tabular font-bold text-amber-300 bg-black/70 px-2.5 py-1 rounded-xl shrink-0">
                    {cooldownRemainingSec}ث
                  </span>
                )}
              </div>
            )}

            {/* Bottom Primary Input Bar */}
            {isBroadcaster || (isPkOpponent && pkOpponentInputMode === 'speech') ? (
              <form onSubmit={handleSendSpeechSubmit} className="space-y-1 w-full min-w-0">
                {isBroadcaster && cooldownRemainingSec > 0 && (
                  <div className="flex justify-end px-1">
                    <span className="text-[10px] font-mono-tabular font-bold text-amber-300 bg-black/65 px-2.5 py-0.5 rounded-full">
                      انتظر {cooldownRemainingSec} ث...
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-1.5 w-full min-w-0">
                  <input
                    type="text"
                    maxLength={140}
                    value={speechInput}
                    onChange={(e) => setSpeechInput(e.target.value)}
                    placeholder={
                      isPkOpponent
                        ? language === 'en'
                          ? 'Speak over your PK character...'
                          : 'اكتب كلاماً يظهر فوق شخصيتك...'
                        : 'اكتب ما تقوله شخصيتك في البث...'
                    }
                    className={`min-w-0 flex-1 min-h-[44px] px-3.5 rounded-full bg-white/12 backdrop-blur-md border text-xs text-white placeholder:text-white/60 focus:outline-none ${
                      isPkOpponent
                        ? 'border-sky-400/50 focus:border-sky-400'
                        : 'border-white/20 focus:border-rose-400'
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={!speechInput.trim() || sendingSpeech || cooldownRemainingSec > 0}
                    className={`min-h-[44px] px-4 rounded-full disabled:opacity-45 text-xs font-extrabold text-white shrink-0 ${
                      isPkOpponent
                        ? 'bg-sky-600 hover:bg-sky-500'
                        : 'bg-rose-600 hover:bg-rose-500'
                    }`}
                  >
                    {cooldownRemainingSec > 0 ? `${cooldownRemainingSec}ث` : 'تحدّث'}
                  </button>
                </div>
              </form>
            ) : (
              <form
                onSubmit={handleSendLiveChatSubmit}
                className="w-full min-w-0 flex items-center gap-1.5"
              >
                <input
                  type="text"
                  maxLength={160}
                  value={liveChatInput}
                  onChange={(e) => setLiveChatInput(e.target.value)}
                  placeholder={copy.tikbook.addComment}
                  className="min-w-0 flex-1 min-h-[44px] px-3.5 rounded-full bg-white/12 backdrop-blur-md border border-white/20 text-xs text-white placeholder:text-white/60 focus:outline-none focus:border-rose-400"
                />
                <button
                  type="submit"
                  disabled={!liveChatInput.trim() || sendingLiveChat}
                  className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-40 text-white flex items-center justify-center shrink-0 backdrop-blur-md"
                  aria-label="إرسال"
                >
                  <Send className="w-4 h-4" />
                </button>
                {!isPkOpponent && (
                  <button
                    type="button"
                    onClick={handleTapLikeButton}
                    className="relative min-h-[44px] min-w-[44px] px-2.5 rounded-full bg-rose-500/25 hover:bg-rose-500/40 border border-rose-400/50 text-rose-200 flex items-center justify-center gap-1 active:scale-90 transition-transform shrink-0 backdrop-blur-md"
                    title="تكبيس / إعجاب"
                    aria-label="تكبيس"
                  >
                    <Heart className="w-4 h-4 fill-rose-500 text-rose-500 shrink-0" />
                    <span className="hidden min-[380px]:inline text-[10px] font-bold whitespace-nowrap">
                      تكبيس
                    </span>
                    {pendingLikesCount > 0 && (
                      <span className="absolute -top-2 -right-1 px-1.5 rounded-full bg-rose-500 text-[9px] font-mono-tabular font-extrabold text-white shadow">
                        +{pendingLikesCount}
                      </span>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowGiftDrawer(true)}
                  className="min-h-[44px] min-w-[44px] px-3 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 flex items-center justify-center gap-1 shadow-lg shrink-0 active:scale-95 transition-transform"
                  title="إرسال هدية دعم"
                  aria-label="إرسال هدية دعم"
                >
                  <Gift className="w-4 h-4 shrink-0" />
                  <span className="text-[10px] font-black whitespace-nowrap">
                    {language === 'en' ? 'Gift' : 'دعم'}
                  </span>
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Gift Drawer Sheet */}
        {showGiftDrawer && (
          <div
            className="absolute inset-0 z-30 bg-black/75 backdrop-blur-xs flex items-end justify-center"
            onClick={() => setShowGiftDrawer(false)}
          >
            <div
              className="w-full max-h-[82%] overflow-y-auto rounded-t-3xl bg-[#111827] border-t border-slate-700 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-3 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Gift className="w-4 h-4 text-amber-400 shrink-0" />
                  <h3 className="text-xs font-extrabold text-white truncate">
                    {activeLiveStream.pkActive
                      ? `${language === 'en' ? 'Gift for' : 'دعم لـ'} ${
                          pkTargetSide === 'opponent'
                            ? activeLiveStream.pkOpponentName || copy.tikbook.pkSupportOpponent
                            : activeLiveStream.pkHostName || activeLiveStream.broadcasterName
                        }`
                      : 'إرسال هدية دعم للمذيع'}
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {citizen && (
                    <span className="px-2 py-0.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-[10px] font-mono-tabular text-emerald-400 font-bold">
                      رصيدك: {formatCurrency(citizen.balance ?? 0)}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowGiftDrawer(false)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-white"
                    aria-label="إغلاق"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {isAdminSession || !citizen ? (
                <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-center">
                  إرسال الهدايا المدفوعة متاح عبر حسابات المواطنين المرتبطة بالبنك الوطني.
                </p>
              ) : (
                <div className="grid grid-cols-2 min-[340px]:grid-cols-3 gap-2">
                  {TIKBOOK_LIVE_GIFTS.map((gift) => {
                    const affordable = (citizen.balance ?? 0) >= gift.price;
                    const busy = sendingGiftId === gift.id;
                    return (
                      <button
                        key={gift.id}
                        type="button"
                        disabled={!affordable || Boolean(sendingGiftId)}
                        onClick={() => handleSendGiftClick(gift.id)}
                        className={`p-2.5 rounded-2xl border text-center flex flex-col items-center gap-1 transition-all active:scale-95 disabled:opacity-40 ${gift.badgeClass}`}
                      >
                        <span className="text-2xl leading-none">{gift.emoji}</span>
                        <span className="text-[11px] font-extrabold text-white">{gift.name}</span>
                        <span className="text-[10px] font-mono-tabular font-bold inline-flex items-center gap-0.5">
                          <Coins className="w-2.5 h-2.5" />
                          <span>{busy ? '...' : formatCurrency(gift.price)}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
        {/* Send Real PK Battle Invite Sheet (Active Live Streams OR Host Stream Chat + 4 Durations) */}
        {showPkSetupModal && (
          <div
            className="absolute inset-0 z-30 bg-black/75 backdrop-blur-xs flex items-end justify-center"
            onClick={() => !startingPk && setShowPkSetupModal(false)}
          >
            <form
              onSubmit={handleSendPkInviteSubmit}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[88%] overflow-y-auto rounded-t-3xl bg-[#111827] border-t border-slate-700 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-3.5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Swords className="w-4 h-4 text-amber-400" />
                  <h3 className="text-xs font-extrabold text-white">{copy.tikbook.pkStartTitle}</h3>
                </div>
                <button
                  type="button"
                  disabled={startingPk}
                  onClick={() => setShowPkSetupModal(false)}
                  className="w-8 h-8 rounded-full bg-white/5 text-slate-300 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Source Switcher: Live Streams vs Stream Chat */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0B0F19] border border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setPkSourceTab('streams');
                    if (pkInviteEligibleStreams[0]) {
                      const s = pkInviteEligibleStreams[0];
                      setSelectedPkCandidate({
                        targetOwnerId: s.broadcasterOwnerId,
                        targetName: s.broadcasterName,
                        targetCharacterId: s.characterId,
                        targetStreamId: s.id,
                      });
                    } else {
                      setSelectedPkCandidate(null);
                    }
                  }}
                  className={`py-2 px-2 rounded-lg text-[11px] font-extrabold transition-all flex items-center justify-center gap-1.5 ${
                    pkSourceTab === 'streams'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>
                    {copy.tikbook.pkStreamsTab} ({pkInviteEligibleStreams.length})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPkSourceTab('chat');
                    if (pkChatParticipants[0]) {
                      const c = pkChatParticipants[0];
                      setSelectedPkCandidate({
                        targetOwnerId: c.targetOwnerId,
                        targetName: c.targetName,
                        targetCharacterId: c.targetCharacterId,
                        targetStreamId: c.targetStreamId,
                      });
                    } else {
                      setSelectedPkCandidate(null);
                    }
                  }}
                  className={`py-2 px-2 rounded-lg text-[11px] font-extrabold transition-all flex items-center justify-center gap-1.5 ${
                    pkSourceTab === 'chat'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>
                    {copy.tikbook.pkChatTab} ({pkChatParticipants.length})
                  </span>
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
                  {copy.tikbook.pkOpponentLabel}
                </label>

                {pkSourceTab === 'streams' ? (
                  pkInviteEligibleStreams.length === 0 ? (
                    <div className="p-3.5 rounded-2xl bg-[#0B0F19] border border-slate-800 text-center space-y-1.5">
                      <Radio className="w-5 h-5 text-rose-400 mx-auto opacity-80" />
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        {copy.tikbook.pkNoActiveStreams}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-[190px] overflow-y-auto pr-0.5">
                      {pkInviteEligibleStreams.map((candidate) => {
                        const selected =
                          selectedPkCandidate?.targetOwnerId === candidate.broadcasterOwnerId;
                        const candViewers = getActiveViewersCount(candidate.id);
                        return (
                          <button
                            key={candidate.id}
                            type="button"
                            onClick={() =>
                              setSelectedPkCandidate({
                                targetOwnerId: candidate.broadcasterOwnerId,
                                targetName: candidate.broadcasterName,
                                targetCharacterId: candidate.characterId,
                                targetStreamId: candidate.id,
                              })
                            }
                            className={`w-full p-2.5 rounded-2xl border flex items-center gap-2.5 text-start transition-all ${
                              selected
                                ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/60'
                                : 'bg-[#0B0F19] border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            <div className="shrink-0">
                              <Character2DSvg characterId={candidate.characterId} size={42} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-extrabold text-white truncate">
                                {candidate.broadcasterName}
                              </p>
                              <p className="text-[10px] text-slate-400 truncate">{candidate.title}</p>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-rose-600/25 border border-rose-500/40 text-rose-300 text-[10px] font-mono-tabular font-bold inline-flex items-center gap-1 shrink-0">
                              <Eye className="w-2.5 h-2.5" />
                              <span>{candViewers}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )
                ) : pkChatParticipants.length === 0 ? (
                  <div className="p-3.5 rounded-2xl bg-[#0B0F19] border border-slate-800 text-center space-y-1.5">
                    <MessageCircle className="w-5 h-5 text-sky-400 mx-auto opacity-80" />
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      {copy.tikbook.pkNoChatUsers}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-[190px] overflow-y-auto pr-0.5">
                    {pkChatParticipants.map((participant) => {
                      const selected =
                        selectedPkCandidate?.targetOwnerId === participant.targetOwnerId;
                      return (
                        <button
                          key={participant.targetOwnerId}
                          type="button"
                          onClick={() =>
                            setSelectedPkCandidate({
                              targetOwnerId: participant.targetOwnerId,
                              targetName: participant.targetName,
                              targetCharacterId: participant.targetCharacterId,
                              targetStreamId: participant.targetStreamId,
                            })
                          }
                          className={`w-full p-2.5 rounded-2xl border flex items-center gap-2.5 text-start transition-all ${
                            selected
                              ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/60'
                              : 'bg-[#0B0F19] border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="shrink-0">
                            <Character2DSvg
                              characterId={participant.targetCharacterId}
                              size={40}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-extrabold text-white truncate">
                              {participant.targetName}
                            </p>
                            <p className="text-[10px] text-slate-400 truncate">
                              {participant.isCurrentlyLive
                                ? copy.tikbook.pkAlreadyLiveBadge
                                : copy.tikbook.pkInChatBadge}
                            </p>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold border shrink-0 ${
                              participant.isCurrentlyLive
                                ? 'bg-rose-600/20 border-rose-500/40 text-rose-300'
                                : 'bg-sky-600/20 border-sky-500/40 text-sky-300'
                            }`}
                          >
                            {participant.isCurrentlyLive
                              ? copy.tikbook.pkAlreadyLiveBadge
                              : copy.tikbook.pkInChatBadge}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  {copy.tikbook.pkDurationLabel}
                </label>
                <div className="grid grid-cols-2 min-[340px]:grid-cols-4 gap-1.5">
                  {([
                    { sec: 60, label: language === 'en' ? '1 Min' : 'دقيقة' },
                    { sec: 180, label: language === 'en' ? '3 Min' : '3 دقائق' },
                    { sec: 300, label: language === 'en' ? '5 Min' : '5 دقائق' },
                    { sec: 600, label: language === 'en' ? '10 Min' : '10 دقائق' },
                  ] as const).map((opt) => (
                    <button
                      key={opt.sec}
                      type="button"
                      onClick={() => setPkDurationSecInput(opt.sec)}
                      className={`py-2 px-1 rounded-xl border text-[11px] font-bold transition-all ${
                        pkDurationSecInput === opt.sec
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-[#0B0F19] border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={startingPk || !selectedPkCandidate}
                className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 disabled:opacity-40 text-white text-xs font-black inline-flex items-center justify-center gap-2 shadow-lg"
              >
                <Zap className="w-4 h-4 fill-current" />
                <span>{startingPk ? copy.tikbook.pkSendingBtn : copy.tikbook.pkStartBtn}</span>
              </button>
            </form>
          </div>
        )}
        {pkJoinModalElement}
      </div>
    );
  }

  const isVideoOverlayNav = bottomNav === 'home' && feedTab === 'videos' && activeVideos.length > 0;

  return (
    <div className={`flex-1 min-h-0 flex flex-col overflow-hidden relative ${isVideoOverlayNav ? 'bg-black' : isLight ? 'bg-[#F2F2F7]' : 'bg-black'}`}>
      {/* Authentic TikTok Top Navigation Bar: (LIVE) Left | (Following | For You) Center | (Search) Right */}
      <div
        dir="ltr"
        className={`z-20 px-2.5 pt-2 pb-2 flex items-center justify-between gap-2 shrink-0 ${
          isVideoOverlayNav
            ? 'absolute top-0 inset-x-0 bg-gradient-to-b from-black/75 via-black/30 to-transparent'
            : isLight
              ? 'bg-white/95 border-b border-slate-200 text-slate-900'
              : 'bg-[#090C14] border-b border-white/10'
        }`}
      >
        {/* Left: Compact Back + LIVE Button */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onBack}
            className={`w-8 h-8 rounded-full border backdrop-blur-md flex items-center justify-center active:scale-95 transition-all ${
              !isVideoOverlayNav && isLight
                ? 'bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200'
                : 'bg-black/40 border-white/15 text-white/90 hover:bg-black/60'
            }`}
            aria-label="رجوع"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setBottomNav('home');
              setFeedTab((prev) => (prev === 'live' ? 'videos' : 'live'));
            }}
            className={`h-7 px-2 rounded-md border inline-flex items-center gap-1 text-[10px] font-extrabold tracking-wider transition-all ${
              feedTab === 'live'
                ? 'bg-rose-600 border-rose-400 text-white shadow'
                : !isVideoOverlayNav && isLight
                  ? 'bg-slate-100 border-slate-200 text-slate-800 hover:bg-rose-50 hover:text-rose-600'
                  : 'bg-black/45 border-white/25 text-white hover:bg-rose-600/80'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                activeLiveStreams.length > 0 ? 'bg-rose-400' : !isVideoOverlayNav && isLight ? 'bg-rose-500' : 'bg-white/75'
              }`}
            />
            <span>{copy.tikbook.live}</span>
            {activeLiveStreams.length > 0 && (
              <span className={`px-1 rounded text-[9px] font-mono-tabular ${!isVideoOverlayNav && isLight && feedTab !== 'live' ? 'bg-rose-100 text-rose-700' : 'bg-white/20'}`}>
                {activeLiveStreams.length}
              </span>
            )}
          </button>
        </div>

        {/* Center: Following | For You Switcher */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              setFeedTab('videos');
              setBottomNav('home');
              setFeedFilter('following');
              setActiveIndex(0);
            }}
            className={`pb-1 text-[13px] font-bold transition-all border-b-2 ${
              feedTab === 'videos' && bottomNav === 'home' && feedFilter === 'following'
                ? !isVideoOverlayNav && isLight ? 'text-slate-950 border-slate-950' : 'text-white border-white'
                : !isVideoOverlayNav && isLight ? 'text-slate-500 border-transparent hover:text-slate-800' : 'text-white/60 border-transparent hover:text-white/85'
            }`}
          >
            {copy.tikbook.following}
          </button>
          <button
            type="button"
            onClick={() => {
              setFeedTab('videos');
              setBottomNav('home');
              setFeedFilter('for_you');
              setActiveIndex(0);
            }}
            className={`pb-1 text-[13px] font-bold transition-all border-b-2 ${
              feedTab === 'videos' && bottomNav === 'home' && feedFilter === 'for_you'
                ? !isVideoOverlayNav && isLight ? 'text-slate-950 border-slate-950' : 'text-white border-white'
                : !isVideoOverlayNav && isLight ? 'text-slate-500 border-transparent hover:text-slate-800' : 'text-white/60 border-transparent hover:text-white/85'
            }`}
          >
            {copy.tikbook.forYou}
          </button>
        </div>

        {/* Right: Search Icon */}
        <button
          type="button"
          onClick={() => setShowSearchOverlay(true)}
          className={`w-8 h-8 rounded-full border backdrop-blur-md flex items-center justify-center active:scale-95 transition-all shrink-0 ${
            !isVideoOverlayNav && isLight
              ? 'bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200'
              : 'bg-black/40 border-white/15 text-white/95 hover:bg-black/60'
          }`}
          aria-label="بحث"
        >
          <Search className="w-4 h-4" />
        </button>
      </div>

      {/* Global Incoming PK Invite Banner when outside a live stream room */}
      {pendingIncomingPkStream && (() => {
        const isDirect =
          pendingIncomingPkStream.pkInviteStatus === 'received' &&
          pendingIncomingPkStream.broadcasterOwnerId === ownerId;
        const inviterName = isDirect
          ? pendingIncomingPkStream.pkInviteFromName || ''
          : pendingIncomingPkStream.broadcasterName;
        const inviterChar = isDirect
          ? pendingIncomingPkStream.pkInviteFromCharacterId ?? 'broadcaster'
          : pendingIncomingPkStream.characterId;
        return (
          <div className="px-3 pt-2 shrink-0 z-20">
            <div className="p-2.5 rounded-2xl bg-[#111827] border border-amber-400/50 shadow-xl space-y-2">
              <div className="flex items-center gap-2.5">
                <Character2DSvg characterId={inviterChar} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-black text-amber-300 flex items-center gap-1">
                    <Swords className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {copy.tikbook.pkInviteReceived} {inviterName}
                    </span>
                  </p>
                  <p className="text-[10px] text-slate-300 mt-0.5">
                    {copy.tikbook.pkDurationLabel}:{' '}
                    {Math.max(1, Math.round((pendingIncomingPkStream.pkDurationSec ?? 180) / 60))}{' '}
                    {language === 'en' ? 'min' : 'دقائق'}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={respondingPkInvite}
                  onClick={() => handleRespondPkInviteAction(true, pendingIncomingPkStream.id)}
                  className="h-8 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 disabled:opacity-50 text-white text-[11px] font-black shadow"
                >
                  {copy.tikbook.pkAcceptInvite}
                </button>
                <button
                  type="button"
                  disabled={respondingPkInvite}
                  onClick={() => handleRespondPkInviteAction(false, pendingIncomingPkStream.id)}
                  className="h-8 rounded-xl bg-white/10 hover:bg-rose-600/80 disabled:opacity-50 text-white text-[11px] font-bold border border-white/15"
                >
                  {copy.tikbook.pkDeclineInvite}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Main Content Area: Live Lobby / Discover / Inbox / Vertical Video Feed */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {feedTab === 'live' ? (
          <div className={`flex-1 min-h-0 overflow-y-auto p-3 space-y-3 ${isLight ? 'bg-[#F2F2F7] text-slate-900' : 'bg-[#0B0F19]'}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-rose-500" />
                <h3 className={`text-xs font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>{copy.tikbook.liveNow}</h3>
              </div>
              <button
                type="button"
                onClick={openStartLiveModal}
                className="h-8 px-3 rounded-full bg-rose-600 hover:bg-rose-500 text-[11px] font-bold text-white inline-flex items-center gap-1"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>{copy.tikbook.goLive}</span>
              </button>
            </div>

            {myLiveBan && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/35 text-xs text-red-400 flex items-start gap-2">
                <Ban className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">حسابك محظور من بدء البث المباشر</p>
                  <p className="text-[11px] opacity-85 mt-0.5">السبب: {myLiveBan.reason}</p>
                </div>
              </div>
            )}

            {activeLiveStreams.length === 0 ? (
              <div className="py-14 flex flex-col items-center justify-center text-center space-y-3.5">
                <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-500">
                  <Radio className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <p className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{copy.tikbook.noLiveStreams}</p>
                  <p className="text-xs text-slate-500">
                    اختر شخصيتك وخلفيتك وابدأ بثاً تفاعلياً مع المواطنين الآن!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openStartLiveModal}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white inline-flex items-center gap-1.5"
                >
                  <Radio className="w-4 h-4" />
                  <span>{copy.tikbook.goLive}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {activeLiveStreams.map((st) => (
                  <div
                    key={st.id}
                    onClick={() => {
                      setConfirmEndLive(false);
                      setShowGiftDrawer(false);
                      setActiveLiveStreamId(st.id);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveLiveStreamId(st.id);
                      }
                    }}
                    className={`rounded-2xl border hover:border-rose-500/50 overflow-hidden cursor-pointer transition-all shadow-lg ${
                      isLight ? 'bg-white border-slate-200' : 'bg-[#111827] border-slate-800'
                    }`}
                  >
                    <TikbookLiveStage
                      stream={st}
                      broadcasterAvatarUrl={
                        profiles.find((p) => p.id === st.broadcasterProfileId)?.avatarUrl ?? ''
                      }
                      viewersCount={getActiveViewersCount(st.id)}
                      compact
                    />
                    <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className={`text-xs font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>{st.title}</p>
                        <p className="text-[10px] text-slate-500 truncate">
                          @{st.broadcasterUsername}
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-lg bg-rose-600 text-[11px] font-bold text-white shrink-0">
                        دخول البث
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : bottomNav === 'discover' ? (
          <div className={`flex-1 min-h-0 overflow-y-auto p-3 space-y-4 ${isLight ? 'bg-[#F2F2F7] text-slate-900' : 'bg-[#0B0F19]'}`}>
            {/* Active Live Highlights */}
            {activeLiveStreams.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-extrabold flex items-center gap-1.5 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    <Radio className="w-3.5 h-3.5 text-rose-500 animate-pulse" />
                    <span>{copy.tikbook.liveNow}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setFeedTab('live')}
                    className="text-[11px] font-bold text-rose-500 hover:underline"
                  >
                    عرض الكل ({activeLiveStreams.length})
                  </button>
                </div>
                <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                  {activeLiveStreams.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setActiveLiveStreamId(st.id)}
                      className={`w-40 shrink-0 rounded-2xl border overflow-hidden text-right ${isLight ? 'bg-white border-rose-300 shadow-xs' : 'bg-[#111827] border-rose-500/35'}`}
                    >
                      <TikbookLiveStage
                        stream={st}
                        broadcasterAvatarUrl={
                          profiles.find((p) => p.id === st.broadcasterProfileId)?.avatarUrl ?? ''
                        }
                        viewersCount={getActiveViewersCount(st.id)}
                        compact
                      />
                      <div className="p-2">
                        <p className={`text-[11px] font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>{st.title}</p>
                        <p className={`text-[10px] truncate ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>@{st.broadcasterUsername}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Creators Row */}
            <div className="space-y-2">
              <h4 className={`text-xs font-extrabold ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>صنّاع المحتوى</h4>
              <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1">
                {profiles.slice(0, 14).map((prof) => (
                  <button
                    key={prof.id}
                    type="button"
                    onClick={() => setViewingProfileId(prof.id)}
                    className="flex flex-col items-center gap-1 w-14 shrink-0"
                  >
                    <AvatarBadge
                      avatarUrl={prof.avatarUrl}
                      name={prof.displayName}
                      sizeClass="w-12 h-12 ring-2 ring-rose-500/40"
                      textClass="text-xs"
                    />
                    <span className={`text-[10px] truncate w-full text-center font-semibold ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                      {prof.displayName}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Trending Videos 2-Col Grid */}
            <div className="space-y-2">
              <h4 className={`text-xs font-extrabold ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                المقاطع الرائجة ({sortedVideos.length})
              </h4>
              {sortedVideos.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  لا توجد مقاطع منشورة بعد
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {sortedVideos.map((vid, idx) => {
                    const author = profiles.find((p) => p.id === vid.authorId);
                    const vidLikes = likes.filter((l) => l.targetId === vid.id).length;
                    return (
                      <button
                        key={vid.id}
                        type="button"
                        onClick={() => {
                          setFeedFilter('for_you');
                          setFeedTab('videos');
                          setBottomNav('home');
                          setTimeout(() => {
                            setActiveIndex(idx);
                            const c = feedContainerRef.current;
                            if (c) c.scrollTo({ top: idx * c.clientHeight, behavior: 'smooth' });
                          }, 50);
                        }}
                        className="aspect-[9/14] rounded-2xl bg-gradient-to-b from-slate-800 to-slate-950 border border-white/10 p-2.5 flex flex-col justify-between text-right hover:border-rose-500/50 transition-all"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-black/50 text-[9px] font-mono-tabular text-rose-300">
                            <Heart className="w-2.5 h-2.5 fill-rose-400" />
                            {vidLikes}
                          </span>
                          <Play className="w-4 h-4 text-white/75" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-[11px] font-bold text-white line-clamp-2">
                            {vid.caption}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate">
                            @{author?.username ?? 'creator'}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : bottomNav === 'inbox' ? (
          <div className={`flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5 ${isLight ? 'bg-[#F2F2F7] text-slate-900' : 'bg-[#0B0F19]'}`}>
            {activeLiveStreams.length > 0 && (
              <div className="space-y-1.5">
                {activeLiveStreams.slice(0, 3).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setActiveLiveStreamId(st.id)}
                    className={`w-full p-2.5 rounded-2xl border flex items-center justify-between gap-2 text-right ${isLight ? 'bg-rose-50 border-rose-200' : 'bg-rose-500/10 border-rose-500/30'}`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Radio className="w-4 h-4 text-rose-500 animate-pulse shrink-0" />
                      <div className="min-w-0">
                        <p className={`text-xs font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
                          {st.broadcasterName} يبث الآن
                        </p>
                        <p className={`text-[10px] truncate ${isLight ? 'text-rose-700' : 'text-rose-200/80'}`}>{st.title}</p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-rose-600 text-[10px] font-bold text-white shrink-0">
                      مشاهدة
                    </span>
                  </button>
                ))}
              </div>
            )}

            {inboxItems.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <Bell className="w-8 h-8 text-slate-400 mx-auto" />
                <p className={`text-xs font-semibold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  {copy.tikbook.noInboxActivity}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {inboxItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.videoId) {
                        const idx = sortedVideos.findIndex((v) => v.id === item.videoId);
                        if (idx >= 0) {
                          setFeedFilter('for_you');
                          setFeedTab('videos');
                          setBottomNav('home');
                          setTimeout(() => {
                            setActiveIndex(idx);
                            const c = feedContainerRef.current;
                            if (c) c.scrollTo({ top: idx * c.clientHeight, behavior: 'smooth' });
                          }, 50);
                          return;
                        }
                      }
                      if (item.actorProfileId) {
                        setViewingProfileId(item.actorProfileId);
                      }
                    }}
                    className={`w-full p-2.5 rounded-2xl border flex items-center gap-2.5 text-right ${isLight ? 'bg-white border-slate-200 hover:border-slate-300 shadow-xs' : 'bg-[#111827] border-slate-800 hover:border-slate-700'}`}
                  >
                    <AvatarBadge
                      avatarUrl={item.actorAvatar}
                      name={item.actorName}
                      sizeClass="w-9 h-9"
                      textClass="text-xs"
                    />
                    <div className="min-w-0 flex-1">
                      <p className={`text-xs font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>{item.actorName}</p>
                      <p className={`text-[11px] truncate ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>{item.text}</p>
                    </div>
                    <span className="text-[10px] text-slate-500 shrink-0">
                      {formatRelativeTimeAr(item.createdAt)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : activeVideos.length === 0 ? (
          <div className={`flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4 ${isLight ? 'bg-[#F2F2F7]' : 'bg-[#0B0F19]'}`}>
            <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-500">
              <Clapperboard className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <p className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {feedFilter === 'following'
                  ? copy.tikbook.noFollowingVideos
                  : 'لا توجد مقاطع منشورة بعد'}
              </p>
              <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                {feedFilter === 'following'
                  ? 'تابع صانعي المحتوى لتظهر مقاطعهم هنا'
                  : 'كن أول من ينشر فيديو على التيك بوك!'}
              </p>
            </div>
            <div className="flex flex-col items-center gap-2">
              {feedFilter === 'following' ? (
                <button
                  type="button"
                  onClick={() => setFeedFilter('for_you')}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white transition-colors"
                >
                  {copy.tikbook.switchToForYou}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openPublishModal}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white transition-colors"
                >
                  نشر أول فيديو
                </button>
              )}
            </div>
          </div>
        ) : (
          <div
            ref={feedContainerRef}
            onScroll={handleFeedScroll}
            className="flex-1 min-h-0 overflow-y-auto snap-y snap-mandatory overscroll-y-contain scroll-smooth no-scrollbar"
          >
            {activeVideos.map((vid, idx) => {
              const author = profiles.find((p) => p.id === vid.authorId);
              if (!author) return null;
              const vidLikes = likes.filter((l) => l.targetId === vid.id);
              const vidCommentCount = comments.filter((c) => c.targetId === vid.id).length;
              const actingProfileId = myProfile?.id ?? ownerId;
              const isLiked = vidLikes.some((l) => l.userId === actingProfileId);
              const isFollowing = followingSet.has(author.id);
              const isSelf = myProfile ? author.id === myProfile.id : false;
              return (
                <div
                  key={vid.id}
                  data-slide-index={idx}
                  className="h-full w-full snap-start snap-always shrink-0"
                >
                  <TikbookVideoSlide
                    video={vid}
                    author={author}
                    isActive={idx === activeIndex && !showSearchOverlay && !showCreateSheet}
                    muted={muted}
                    isLiked={isLiked}
                    likeCount={vidLikes.length}
                    commentCount={vidCommentCount}
                    isFollowing={isFollowing}
                    isSelf={isSelf || !myProfile}
                    canDelete={isAdminSession || isSelf}
                    onToggleMute={() => setMuted((m) => !m)}
                    onToggleLike={() => onToggleLike(vid.id, actingProfileId)}
                    onOpenComments={() => {
                      setVideoCommentText('');
                      setCommentingVideoId(vid.id);
                    }}
                    onToggleFollow={() => {
                      if (myProfile) onToggleFollow(myProfile.id, author.id);
                    }}
                    onOpenAuthor={() => setViewingProfileId(author.id)}
                    onOpenShare={() => {
                      setShareSearch('');
                      setSharingVideo(vid);
                    }}
                    onRequestDelete={() => setConfirmDeleteVideoId(vid.id)}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Authentic 5-Item Bottom Tab Bar (Home, Discover, +, Inbox, Profile) */}
      <div className={`h-14 px-1 border-t grid grid-cols-5 items-center shrink-0 z-20 ${
        !isVideoOverlayNav && isLight
          ? 'bg-white/95 border-slate-200'
          : 'bg-[#070709]/95 border-white/10'
      }`}>
        <button
          type="button"
          onClick={() => {
            setFeedTab('videos');
            setBottomNav('home');
          }}
          className={`flex flex-col items-center justify-center gap-0.5 transition-colors ${
            bottomNav === 'home' && feedTab === 'videos'
              ? !isVideoOverlayNav && isLight ? 'text-slate-950' : 'text-white'
              : !isVideoOverlayNav && isLight ? 'text-slate-500 hover:text-slate-900' : 'text-white/55 hover:text-white/85'
          }`}
        >
          <Home className="w-[18px] h-[18px]" />
          <span className="text-[9.5px] font-bold">{copy.tikbook.home}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setFeedTab('videos');
            setBottomNav('discover');
          }}
          className={`flex flex-col items-center justify-center gap-0.5 transition-colors ${
            bottomNav === 'discover'
              ? !isVideoOverlayNav && isLight ? 'text-slate-950' : 'text-white'
              : !isVideoOverlayNav && isLight ? 'text-slate-500 hover:text-slate-900' : 'text-white/55 hover:text-white/85'
          }`}
        >
          <Compass className="w-[18px] h-[18px]" />
          <span className="text-[9.5px] font-bold">{copy.tikbook.discover}</span>
        </button>

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => setShowCreateSheet(true)}
            className="w-11 h-7 rounded-lg bg-gradient-to-r from-cyan-400 via-white to-rose-500 p-[2px] shadow-md active:scale-95 transition-transform"
            aria-label={copy.tikbook.createTitle}
          >
            <span className={`w-full h-full rounded-[6px] flex items-center justify-center ${!isVideoOverlayNav && isLight ? 'bg-slate-950 text-white' : 'bg-white text-slate-950'}`}>
              <Plus className="w-4 h-4 stroke-[2.75]" />
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setFeedTab('videos');
            setBottomNav('inbox');
          }}
          className={`relative flex flex-col items-center justify-center gap-0.5 transition-colors ${
            bottomNav === 'inbox'
              ? !isVideoOverlayNav && isLight ? 'text-slate-950' : 'text-white'
              : !isVideoOverlayNav && isLight ? 'text-slate-500 hover:text-slate-900' : 'text-white/55 hover:text-white/85'
          }`}
        >
          <div className="relative">
            <Bell className="w-[18px] h-[18px]" />
            {(activeLiveStreams.length > 0 || inboxItems.length > 0) && (
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-rose-500" />
            )}
          </div>
          <span className="text-[9.5px] font-bold">{copy.tikbook.inbox}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (myProfile) {
              setViewingProfileId(myProfile.id);
            } else if (!isAdminSession) {
              setEditingProfile(true);
            }
          }}
          className={`flex flex-col items-center justify-center gap-0.5 transition-colors ${!isVideoOverlayNav && isLight ? 'text-slate-500 hover:text-slate-900' : 'text-white/55 hover:text-white/85'}`}
        >
          <User className="w-[18px] h-[18px]" />
          <span className="text-[9.5px] font-bold">{copy.tikbook.profile}</span>
        </button>
      </div>

      {/* Create Action Sheet (Post Video or Go Live) */}
      {showCreateSheet && (
        <div
          className="absolute inset-0 z-30 bg-black/70 backdrop-blur-xs flex items-end justify-center"
          onClick={() => setShowCreateSheet(false)}
        >
          <div
            className={`w-full rounded-t-3xl border-t p-4 space-y-3 shadow-2xl ${isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#111827] border-white/15'}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className={`text-xs font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>{copy.tikbook.createTitle}</h3>
              <button
                type="button"
                onClick={() => setShowCreateSheet(false)}
                className={`w-8 h-8 rounded-full flex items-center justify-center ${isLight ? 'bg-slate-100 text-slate-600' : 'bg-white/5 text-slate-300'}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowCreateSheet(false);
                  openPublishModal();
                }}
                className={`p-3.5 rounded-2xl border hover:border-pink-500/45 flex flex-col items-center gap-2 text-center transition-all ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0B0F19] border-white/10'}`}
              >
                <span className="w-10 h-10 rounded-full bg-pink-500/15 text-pink-500 flex items-center justify-center">
                  <Clapperboard className="w-5 h-5" />
                </span>
                <span className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{copy.tikbook.postVideo}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCreateSheet(false);
                  openStartLiveModal();
                }}
                className={`p-3.5 rounded-2xl border hover:border-rose-500/45 flex flex-col items-center gap-2 text-center transition-all ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0B0F19] border-white/10'}`}
              >
                <span className="w-10 h-10 rounded-full bg-rose-500/15 text-rose-500 flex items-center justify-center">
                  <Radio className="w-5 h-5" />
                </span>
                <span className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{copy.tikbook.goLive}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search Overlay (Videos & Creators) */}
      {showSearchOverlay && (
        <div className={`absolute inset-0 z-30 backdrop-blur-xl flex flex-col ${isLight ? 'bg-[#F2F2F7]/98 text-slate-900' : 'bg-[#090C14]/98'}`}>
          <div className={`p-3 border-b flex items-center gap-2 shrink-0 ${isLight ? 'bg-white border-slate-200' : 'border-white/10'}`}>
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={copy.tikbook.searchPlaceholder}
                className={`w-full h-10 pr-9 pl-3 rounded-full border text-xs focus:outline-none focus:border-rose-400 ${isLight ? 'bg-slate-100 border-slate-200 text-slate-900' : 'bg-[#141A26] border-white/10 text-white'}`}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setShowSearchOverlay(false);
                setSearchQuery('');
              }}
              className={`px-2.5 h-10 text-xs font-bold shrink-0 ${isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-300 hover:text-white'}`}
            >
              {copy.cancel}
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            {(() => {
              const q = searchQuery.trim().toLowerCase();
              const matchedProfiles = profiles.filter((p) =>
                !q
                  ? true
                  : p.displayName.toLowerCase().includes(q) ||
                    p.username.toLowerCase().includes(q)
              );
              const matchedVideos = sortedVideos.filter((v) => {
                if (!q) return true;
                const a = profiles.find((p) => p.id === v.authorId);
                return (
                  v.caption.toLowerCase().includes(q) ||
                  (a?.displayName.toLowerCase().includes(q) ?? false) ||
                  (a?.username.toLowerCase().includes(q) ?? false)
                );
              });

              return (
                <>
                  <div className="space-y-2">
                    <h4 className={`text-[11px] font-bold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>الحسابات</h4>
                    <div className="space-y-1.5">
                      {matchedProfiles.slice(0, 6).map((prof) => (
                        <button
                          key={prof.id}
                          type="button"
                          onClick={() => {
                            setShowSearchOverlay(false);
                            setViewingProfileId(prof.id);
                          }}
                          className={`w-full p-2 rounded-xl border flex items-center gap-2.5 text-right ${isLight ? 'bg-white border-slate-200' : 'bg-[#111827] border-white/10'}`}
                        >
                          <AvatarBadge
                            avatarUrl={prof.avatarUrl}
                            name={prof.displayName}
                            sizeClass="w-9 h-9"
                            textClass="text-xs"
                          />
                          <div className="min-w-0 flex-1">
                            <p className={`text-xs font-bold truncate flex items-center gap-1 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                              <span>{prof.displayName}</span>
                              {prof.verified && <BadgeCheck className="w-3.5 h-3.5 text-sky-400" />}
                            </p>
                            <p className="text-[10px] text-slate-500 font-mono-tabular truncate" dir="ltr">
                              @{prof.username}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className={`text-[11px] font-bold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>المقاطع</h4>
                    <div className="space-y-1.5">
                      {matchedVideos.slice(0, 10).map((vid) => {
                        const globalIdx = sortedVideos.findIndex((sv) => sv.id === vid.id);
                        const author = profiles.find((p) => p.id === vid.authorId);
                        return (
                          <button
                            key={vid.id}
                            type="button"
                            onClick={() => {
                              setShowSearchOverlay(false);
                              setFeedFilter('for_you');
                              setFeedTab('videos');
                              setBottomNav('home');
                              setTimeout(() => {
                                setActiveIndex(Math.max(0, globalIdx));
                                const c = feedContainerRef.current;
                                if (c && globalIdx >= 0) {
                                  c.scrollTo({
                                    top: globalIdx * c.clientHeight,
                                    behavior: 'smooth',
                                  });
                                }
                              }, 50);
                            }}
                            className={`w-full p-2.5 rounded-xl border flex items-center gap-2.5 text-right ${isLight ? 'bg-white border-slate-200' : 'bg-[#111827] border-white/10'}`}
                          >
                            <div className={`w-10 h-12 rounded-lg flex items-center justify-center text-rose-500 shrink-0 ${isLight ? 'bg-rose-50' : 'bg-slate-800'}`}>
                              <Play className="w-4 h-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className={`text-xs font-bold line-clamp-1 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                                {vid.caption}
                              </p>
                              <p className="text-[10px] text-slate-500 truncate">
                                @{author?.username ?? 'creator'}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Start Live Stream Setup Modal */}
      {showStartLiveModal && (
        <div className="absolute inset-0 z-30 bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-3">
          <form
            onSubmit={handleStartLiveSubmit}
            className={`w-full max-h-[94%] flex flex-col rounded-t-3xl sm:rounded-2xl border-t sm:border shadow-2xl overflow-hidden ${isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#111827] border-slate-700'}`}
          >
            <div className={`px-4 py-3 border-b flex items-center justify-between shrink-0 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-rose-500" />
                <span className={`text-xs font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>إعداد البث المباشر (2D Stage)</span>
              </div>
              <button
                type="button"
                disabled={startingLive}
                onClick={() => setShowStartLiveModal(false)}
                className={`w-9 h-9 flex items-center justify-center rounded-xl ${isLight ? 'text-slate-500 hover:text-slate-900' : 'text-slate-400 hover:text-white'}`}
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
              {/* Live Stage Preview */}
              <div className={`relative h-32 rounded-2xl overflow-hidden border ${isLight ? 'border-slate-300' : 'border-slate-700'}`}>
                <Backdrop2DSvg backdropId={liveBackdropInput} />
                <div className="absolute inset-0 flex items-end justify-center pb-1">
                  <Character2DSvg characterId={liveCharInput} size={82} />
                </div>
              </div>

              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  عنوان البث المباشر
                </label>
                <input
                  type="text"
                  required
                  maxLength={90}
                  value={liveTitleInput}
                  onChange={(e) => setLiveTitleInput(e.target.value)}
                  placeholder="مثال: سوالف ليلية من المدينة..."
                  className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-xs ${isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-[#0B0F19] border-slate-800 text-white'}`}
                />
              </div>

              <div>
                <label className={`block text-[11px] font-semibold mb-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  اختر الشخصية ({TIKBOOK_LIVE_CHARACTERS.length} شخصيات)
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {TIKBOOK_LIVE_CHARACTERS.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setLiveCharInput(ch.id)}
                      className={`p-1.5 rounded-xl border bg-gradient-to-b flex flex-col items-center gap-0.5 transition-all ${
                        ch.accentClass
                      } ${
                        liveCharInput === ch.id
                          ? 'ring-2 ring-rose-500 scale-[1.02]'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      <Character2DSvg characterId={ch.id} size={42} />
                      <span className="text-[9px] font-bold text-white truncate w-full text-center">
                        {ch.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={`block text-[11px] font-semibold mb-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  اختر الخلفية ({TIKBOOK_LIVE_BACKDROPS.length} خلفيات)
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {TIKBOOK_LIVE_BACKDROPS.map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => setLiveBackdropInput(bg.id)}
                      className={`rounded-xl border overflow-hidden text-center transition-all ${
                        liveBackdropInput === bg.id
                          ? 'border-rose-500 ring-2 ring-rose-500/50'
                          : isLight ? 'border-slate-300 opacity-85 hover:opacity-100' : 'border-slate-800 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <div className="h-10 w-full overflow-hidden">
                        <Backdrop2DSvg backdropId={bg.id} />
                      </div>
                      <p className={`py-1 px-1 text-[9px] font-bold truncate ${isLight ? 'text-slate-800 bg-slate-100' : 'text-white bg-[#0B0F19]'}`}>
                        {bg.name}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {startLiveErr && (
                <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/35 text-[11px] text-red-500">
                  {startLiveErr}
                </div>
              )}
            </div>

            <div className={`p-3 border-t shrink-0 ${isLight ? 'border-slate-200 bg-white' : 'border-slate-800 bg-[#111827]'}`}>
              <button
                type="submit"
                disabled={startingLive}
                className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 disabled:opacity-50 text-xs font-extrabold text-white inline-flex items-center justify-center gap-2"
              >
                {startingLive ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Radio className="w-4 h-4" />
                )}
                <span>{startingLive ? 'جاري تشغيل البث...' : 'انطلاق البث الآن'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {pkJoinModalElement}

      {/* Confirm Delete Dialog (Mobile-friendly, avoids window.confirm) */}
      {confirmDeleteVideoId && (
        <div className="absolute inset-0 z-40 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-xs rounded-2xl border p-4 space-y-3 shadow-2xl text-center ${isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#111827] border-slate-700'}`}>
            <div className="w-11 h-11 rounded-full bg-red-500/15 border border-red-500/30 text-red-500 flex items-center justify-center mx-auto">
              <Trash2 className="w-5 h-5" />
            </div>
            <h3 className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>تأكيد حذف الفيديو</h3>
            <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
              هل أنت متأكد من حذف هذا المقطع نهائياً من التيك بوك والسحابة؟
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmDeleteVideoId(null)}
                className={`min-h-[42px] rounded-xl text-xs font-bold ${isLight ? 'bg-slate-200 hover:bg-slate-300 text-slate-800' : 'bg-slate-800 hover:bg-slate-700 text-slate-200'}`}
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => {
                  const idToDelete = confirmDeleteVideoId;
                  setConfirmDeleteVideoId(null);
                  onDeleteVideo(idToDelete);
                }}
                className="min-h-[42px] rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white"
              >
                نعم، احذف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile-First Bottom Sheet: Publish Video (Device Upload or Direct URL) */}
      {showPublishModal && (
        <div className="absolute inset-0 z-30 bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-3">
          <form
            onSubmit={handlePublishSubmit}
            className={`w-full max-h-[92%] flex flex-col rounded-t-3xl sm:rounded-2xl border-t sm:border shadow-2xl overflow-hidden ${isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#111827] border-slate-700'}`}
          >
            {/* Mobile drag handle */}
            <div className="sm:hidden pt-2.5 flex justify-center shrink-0">
              <span className={`w-10 h-1 rounded-full ${isLight ? 'bg-slate-300' : 'bg-slate-700'}`} />
            </div>

            {/* Sticky Modal Header */}
            <div className={`px-4 py-3 border-b flex items-center justify-between shrink-0 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
              <div className="flex items-center gap-2">
                <Clapperboard className="w-4 h-4 text-pink-500 shrink-0" />
                <span className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>نشر فيديو جديد على التيك بوك</span>
              </div>
              <button
                type="button"
                disabled={publishingVideo}
                onClick={() => {
                  resetPublishModalState();
                  setShowPublishModal(false);
                }}
                className={`min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl disabled:opacity-40 ${isLight ? 'text-slate-500 hover:text-slate-900' : 'text-slate-400 hover:text-white'}`}
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
              {/* Source Mode Switcher */}
              <div className={`grid grid-cols-2 gap-1.5 p-1 rounded-xl border ${isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#0B0F19] border-slate-800'}`}>
                <button
                  type="button"
                  disabled={preparingVideo || publishingVideo}
                  onClick={() => {
                    setPublishMode('upload');
                    setPublishErr(null);
                  }}
                  className={`min-h-[40px] rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    publishMode === 'upload'
                      ? 'bg-pink-600 text-white shadow'
                      : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>رفع من الجهاز</span>
                </button>
                <button
                  type="button"
                  disabled={preparingVideo || publishingVideo}
                  onClick={() => {
                    setPublishMode('url');
                    setPublishErr(null);
                  }}
                  className={`min-h-[40px] rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    publishMode === 'url'
                      ? 'bg-pink-600 text-white shadow'
                      : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>رابط فيديو</span>
                </button>
              </div>

              {publishMode === 'upload' ? (
                <div key="publish-mode-upload" className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <label className={`font-semibold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                      ملف الفيديو (MP4 / WebM / MOV)
                    </label>
                    <span className="text-slate-500">حتى 25 ميجابايت</span>
                  </div>
                  <input
                    key="tikbook-video-file-input"
                    ref={videoFileRef}
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v"
                    onChange={handleVideoFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={preparingVideo || publishingVideo}
                    onClick={() => videoFileRef.current?.click()}
                    className={`w-full min-h-[64px] px-3 py-3 rounded-xl border border-dashed border-pink-500/45 hover:border-pink-400 disabled:opacity-60 text-xs font-semibold flex flex-col items-center justify-center gap-1.5 transition-colors ${isLight ? 'bg-pink-50/60 text-slate-800' : 'bg-[#0B0F19] text-slate-200'}`}
                  >
                    {preparingVideo ? (
                      <>
                        <Loader2 className="w-5 h-5 text-pink-500 animate-spin" />
                        <span>{uploadProgressStage || 'جاري تجهيز الفيديو...'}</span>
                      </>
                    ) : (
                      <>
                        <div className="inline-flex items-center gap-2 text-pink-500">
                          <Video className="w-4 h-4" />
                          <span>
                            {preparedVideo && selectedFileName
                              ? `تغيير الملف (${selectedFileName})`
                              : 'اضغط لاختيار فيديو من هاتفك أو جهازك'}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500">
                          يتم فحص الصيغة وجودة التشغيل تلقائياً قبل النشر
                        </span>
                      </>
                    )}
                  </button>

                  {preparedVideo && (
                    <div className="rounded-xl overflow-hidden border border-slate-800 bg-black space-y-2 pb-2">
                      <video
                        src={preparedVideo.previewUrl}
                        controls
                        muted
                        playsInline
                        className="w-full max-h-44 object-contain bg-black"
                      />
                      <div className="px-3 flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-emerald-400 font-semibold truncate">
                          {formatBytesAr(preparedVideo.finalSizeBytes)}
                          {preparedVideo.durationSeconds > 0
                            ? ` · ${Math.round(preparedVideo.durationSeconds)} ث`
                            : ''}
                        </span>
                        <button
                          type="button"
                          disabled={publishingVideo}
                          onClick={clearPreparedVideo}
                          className="text-red-400 hover:underline font-semibold shrink-0"
                        >
                          إزالة الملف
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div key="publish-mode-url" className="space-y-1.5">
                  <label className={`block text-[11px] font-semibold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    رابط الفيديو (MP4 / WebM / YouTube Shorts / Vimeo)
                  </label>
                  <input
                    key="tikbook-video-url-input"
                    type="url"
                    required
                    disabled={publishingVideo}
                    value={videoUrlInput}
                    onChange={(e) => setVideoUrlInput(e.target.value)}
                    placeholder="https://... (mp4 أو youtube.com/shorts/...)"
                    dir="ltr"
                    className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-xs text-right ${isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-[#0B0F19] border-slate-800 text-white'}`}
                  />
                  <p className="text-[10px] text-slate-500">
                    سيتم التحقق من قابلية تشغيل الرابط مباشرة قبل النشر.
                  </p>
                </div>
              )}

              {/* Real Progress Bar (shown during file preparation or cloud publishing) */}
              {(preparingVideo || publishingVideo || uploadProgressPct > 0) && !publishErr && (
                <div className={`p-3 rounded-xl border space-y-1.5 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0B0F19] border-slate-800'}`}>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={`font-semibold truncate ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                      {uploadProgressStage || 'جاري التنفيذ...'}
                    </span>
                    <span className="font-mono-tabular font-bold text-pink-500 shrink-0">
                      {uploadProgressPct}%
                    </span>
                  </div>
                  <div className={`w-full h-2 rounded-full overflow-hidden ${isLight ? 'bg-slate-200' : 'bg-slate-800'}`}>
                    <div
                      className="h-full bg-gradient-to-l from-pink-500 to-rose-500 transition-[width] duration-200"
                      style={{ width: `${Math.max(4, uploadProgressPct)}%` }}
                    />
                  </div>
                </div>
              )}

              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  الوصف / التعليق
                </label>
                <textarea
                  rows={2}
                  required
                  disabled={publishingVideo}
                  maxLength={220}
                  value={captionInput}
                  onChange={(e) => setCaptionInput(e.target.value)}
                  placeholder="اكتب وصفاً جذاباً للفيديو..."
                  className={`w-full p-3 rounded-xl border text-xs ${isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-[#0B0F19] border-slate-800 text-white'}`}
                />
              </div>

              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  اسم الصوت / الخلفية (اختياري)
                </label>
                <input
                  type="text"
                  disabled={publishingVideo}
                  maxLength={80}
                  value={audioInput}
                  onChange={(e) => setAudioInput(e.target.value)}
                  placeholder="صوت أصلي..."
                  className={`w-full min-h-[42px] px-3 py-1.5 rounded-xl border text-xs ${isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-[#0B0F19] border-slate-800 text-white'}`}
                />
              </div>

              {publishErr && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/35 flex items-start gap-2 text-[11px] text-red-500 leading-relaxed">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
                  <span>{publishErr}</span>
                </div>
              )}

              {publishSuccessMsg && (
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center gap-2 text-xs font-bold text-emerald-500">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                  <span>{publishSuccessMsg}</span>
                </div>
              )}
            </div>

            {/* Sticky Bottom Submit CTA */}
            <div className={`p-3.5 border-t shrink-0 ${isLight ? 'border-slate-200 bg-white' : 'border-slate-800 bg-[#111827]'}`}>
              <button
                type="submit"
                disabled={
                  preparingVideo ||
                  publishingVideo ||
                  (publishMode === 'upload' && !preparedVideo)
                }
                className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 disabled:opacity-50 text-xs font-extrabold text-white inline-flex items-center justify-center gap-2"
              >
                {publishingVideo ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري النشر إلى السحابة...</span>
                  </>
                ) : (
                  <span>نشر الفيديو الآن</span>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Share Bottom Sheet */}
      {sharingVideo && (
        <div className="absolute inset-0 z-30 bg-black/75 backdrop-blur-xs flex items-end justify-center">
          <div className={`w-full max-h-[78%] rounded-t-3xl border-t p-4 flex flex-col space-y-3 shadow-2xl ${isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#111827] border-slate-700'}`}>
            <div className="sm:hidden flex justify-center -mt-1">
              <span className={`w-10 h-1 rounded-full ${isLight ? 'bg-slate-300' : 'bg-slate-700'}`} />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-pink-500" />
                <h3 className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>مشاركة الفيديو</h3>
              </div>
              <button
                type="button"
                onClick={() => setSharingVideo(null)}
                className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl ${isLight ? 'text-slate-500 hover:text-slate-900' : 'text-slate-400 hover:text-white'}`}
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={async () => {
                const sharePayload =
                  sharingVideo.videoUrl.startsWith('data:') ||
                  sharingVideo.videoUrl.startsWith('chunked://')
                    ? `فيديو تيك بوك (${sharingVideo.id}) — ${sharingVideo.caption}`
                    : `فيديو تيك بوك (${sharingVideo.id}): ${sharingVideo.videoUrl}`;
                const ok = await copyTextToClipboard(sharePayload);
                onNotify(ok ? 'success' : 'error', ok ? 'تم نسخ رابط الفيديو.' : 'تعذر النسخ.');
              }}
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border flex items-center justify-between text-xs font-bold ${isLight ? 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-800' : 'bg-[#0B0F19] border-slate-800 hover:border-slate-700 text-slate-200'}`}
            >
              <span>نسخ رابط / مرجع الفيديو</span>
              <Copy className="w-4 h-4 text-sky-500" />
            </button>

            <div className={`pt-1 border-t flex-1 flex flex-col min-h-0 space-y-2 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
              <p className={`text-[11px] font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                أو أرسله مباشرة عبر المحادثات لمواطن:
              </p>

              {!citizen ? (
                <p className="text-[11px] text-slate-500 py-4 text-center">
                  المشاركة المباشرة في المحادثات متاحة لحسابات المواطنين.
                </p>
              ) : (
                <>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={shareSearch}
                      onChange={(e) => setShareSearch(e.target.value)}
                      placeholder="ابحث عن مواطن لإرسال الفيديو له..."
                      className={`w-full min-h-[40px] pr-8 pl-3 py-1.5 rounded-xl border text-xs ${isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-[#0B0F19] border-slate-800 text-white'}`}
                    />
                  </div>

                  <div className={`flex-1 overflow-y-auto divide-y max-h-48 ${isLight ? 'divide-slate-200' : 'divide-slate-800/70'}`}>
                    {shareDirectory.length === 0 ? (
                      <p className="text-[11px] text-slate-500 py-4 text-center">
                        لا يوجد مواطنون مطابقون.
                      </p>
                    ) : (
                      shareDirectory.map((c) => {
                        const vidAuthor = profiles.find((p) => p.id === sharingVideo.authorId);
                        return (
                          <div
                            key={c.id}
                            className="py-2.5 flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <AvatarBadge
                                avatarUrl={c.avatarUrl}
                                name={getCitizenFullName(c)}
                                sizeClass="w-8 h-8"
                                textClass="text-[10px]"
                              />
                              <div className="min-w-0">
                                <p className={`text-xs font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
                                  {getCitizenFullName(c)}
                                </p>
                                <p className="text-[10px] font-mono-tabular text-slate-500">
                                  #{c.nationalId}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                onShareToChat(
                                  c.id,
                                  sharingVideo,
                                  vidAuthor?.displayName ?? 'مستخدم تيك بوك'
                                );
                                setSharingVideo(null);
                              }}
                              className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-500 text-[11px] font-bold text-white shrink-0"
                            >
                              <Send className="w-3 h-3" />
                              <span>إرسال</span>
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
      {/* TikTok-style Comments Bottom Sheet */}
      {commentingVideoId && (() => {
        const targetVideo = sortedVideos.find((v) => v.id === commentingVideoId) ?? null;
        const activeComments = comments.filter((c) => c.targetId === commentingVideoId);
        const actingCommentUserId = myProfile?.id ?? ownerId;

        return (
          <div
            className="absolute inset-0 z-30 bg-black/75 backdrop-blur-xs flex items-end justify-center"
            onClick={() => setCommentingVideoId(null)}
          >
            <div
              className={`w-full h-[74%] rounded-t-3xl border-t flex flex-col shadow-2xl overflow-hidden ${isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#111827] border-slate-700'}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sm:hidden pt-2.5 flex justify-center shrink-0">
                <span className={`w-10 h-1 rounded-full ${isLight ? 'bg-slate-300' : 'bg-slate-700'}`} />
              </div>

              <div className={`px-4 py-3 border-b flex items-center justify-between shrink-0 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-rose-500" />
                  <h3 className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    التعليقات ({activeComments.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setCommentingVideoId(null)}
                  className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl ${isLight ? 'text-slate-500 hover:text-slate-900' : 'text-slate-400 hover:text-white'}`}
                  aria-label="إغلاق"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
                {activeComments.length === 0 ? (
                  <div className="py-12 text-center space-y-1.5">
                    <MessageCircle className="w-8 h-8 text-slate-400 mx-auto" />
                    <p className={`text-xs font-semibold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>لا توجد تعليقات بعد</p>
                    <p className="text-[11px] text-slate-500">كن أول من يعلق على هذا المقطع!</p>
                  </div>
                ) : (
                  activeComments.map((c) => {
                    const commentAuthor = profiles.find((p) => p.id === c.authorProfileId);
                    const isAdminFallback = !commentAuthor && c.authorProfileId.startsWith('acc-');
                    const displayName =
                      commentAuthor?.displayName ??
                      (isAdminFallback ? adminAccount?.fullName ?? 'المسؤول العام' : 'مستخدم محذوف');
                    const isVerified = commentAuthor?.verified ?? isAdminFallback;
                    const likesOnComment = commentLikes.filter((l) => l.targetId === c.id);
                    const isCommentLiked = likesOnComment.some(
                      (l) => l.userId === actingCommentUserId
                    );
                    const canDeleteComment =
                      isAdminSession ||
                      c.authorProfileId === actingCommentUserId ||
                      (myProfile && targetVideo?.authorId === myProfile.id);

                    return (
                      <div
                        key={c.id}
                        className={`p-2.5 rounded-xl border flex items-start justify-between gap-2.5 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0B0F19] border-slate-800/80'}`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => {
                              if (commentAuthor) {
                                setCommentingVideoId(null);
                                setViewingProfileId(commentAuthor.id);
                              }
                            }}
                            className="shrink-0"
                          >
                            <AvatarBadge
                              avatarUrl={commentAuthor?.avatarUrl ?? ''}
                              name={displayName}
                              sizeClass="w-8 h-8"
                              textClass="text-[10px]"
                            />
                          </button>

                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-1 flex-wrap">
                              <span className={`text-[11px] font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
                                {displayName}
                              </span>
                              {isVerified && (
                                <BadgeCheck className="w-3 h-3 text-sky-400 shrink-0" />
                              )}
                              <span className="text-[10px] text-slate-500">
                                · {formatRelativeTimeAr(c.createdAt)}
                              </span>
                            </div>
                            <p className={`text-xs leading-relaxed break-words ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
                              {c.content}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onToggleCommentLike(c.id, actingCommentUserId)}
                            className={`flex flex-col items-center gap-0.5 p-1 rounded-lg transition-colors ${
                              isCommentLiked
                                ? 'text-rose-500'
                                : 'text-slate-500 hover:text-rose-500'
                            }`}
                            aria-label="إعجاب بالتعليق"
                          >
                            <Heart
                              className={`w-3.5 h-3.5 ${isCommentLiked ? 'fill-rose-500' : ''}`}
                            />
                            {likesOnComment.length > 0 && (
                              <span className="text-[9px] font-mono-tabular">
                                {likesOnComment.length}
                              </span>
                            )}
                          </button>

                          {canDeleteComment && (
                            <button
                              type="button"
                              onClick={() => onDeleteComment(c.id)}
                              className="p-1 rounded-md text-slate-500 hover:text-red-500"
                              title="حذف التعليق"
                              aria-label="حذف التعليق"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className={`p-3 border-t shrink-0 ${isLight ? 'border-slate-200 bg-white' : 'border-slate-800 bg-[#111827]'}`}>
                {myProfile || isAdminSession ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const trimmed = videoCommentText.trim();
                      if (!trimmed) return;
                      const err = onCreateComment(commentingVideoId, actingCommentUserId, trimmed);
                      if (!err) {
                        setVideoCommentText('');
                      }
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      maxLength={280}
                      value={videoCommentText}
                      onChange={(e) => setVideoCommentText(e.target.value)}
                      placeholder="أضف تعليقاً..."
                      className={`flex-1 min-h-[40px] px-3.5 py-2 rounded-xl border text-xs placeholder:text-slate-500 focus:outline-none focus:border-rose-500 ${isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-[#0B0F19] border-slate-800 text-white'}`}
                    />
                    <button
                      type="submit"
                      disabled={!videoCommentText.trim()}
                      className="min-h-[40px] px-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white inline-flex items-center justify-center shrink-0"
                      aria-label="إرسال التعليق"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setCommentingVideoId(null);
                      setEditingProfile(true);
                    }}
                    className="w-full min-h-[42px] rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-xs font-bold text-rose-500"
                  >
                    أنشئ قناتك في التيك بوك لتتمكن من التعليق
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
