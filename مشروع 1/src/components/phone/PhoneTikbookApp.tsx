import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clapperboard,
  Copy,
  Film,
  Heart,
  Link2,
  Loader2,
  Maximize2,
  Minimize2,
  Music2,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  Citizen,
  SocialFollow,
  SocialLike,
  SocialProfile,
  TikbookVideo,
  UserAccount,
} from '../../types/mdt';
import { copyTextToClipboard, getCitizenFullName } from '../../utils/mdtHelpers';
import {
  AVATAR_PRESETS,
  formatRelativeTimeAr,
  parseEmbedVideoUrl,
  prepareVideoFileForCloud,
  PreparedTikbookVideo,
  validateDirectVideoUrl,
} from '../../utils/phoneThemes';
import {
  fsLoadChunkedTikbookVideoUrl,
  parseChunkedTikbookVideoRef,
} from '../../services/mdtFirestore';
import { AvatarBadge } from './AvatarBadge';
import { ImageCropperModal } from '../ImageCropperModal';

interface PhoneTikbookAppProps {
  isAdminSession: boolean;
  citizen: Citizen | null;
  adminAccount: UserAccount | null;
  citizens: Citizen[];
  profiles: SocialProfile[];
  videos: TikbookVideo[];
  likes: SocialLike[];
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
  onToggleFollow: (followerProfileId: string, targetProfileId: string) => void;
  onAdminToggleVerify: (profileId: string, verified: boolean) => void;
  onShareToChat: (receiverCitizenId: string, video: TikbookVideo, authorName: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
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
  isFollowing: boolean;
  isSelf: boolean;
  canDelete: boolean;
  onToggleMute: () => void;
  onToggleLike: () => void;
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
  isFollowing,
  isSelf,
  canDelete,
  onToggleMute,
  onToggleLike,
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
  follows,
  initialVideoId,
  onBack,
  onSaveProfile,
  onCreateVideo,
  onDeleteVideo,
  onToggleLike,
  onToggleFollow,
  onAdminToggleVerify,
  onShareToChat,
  onNotify,
}) => {
  const ownerId = isAdminSession ? adminAccount?.id ?? 'acc-admin' : citizen?.id ?? '';
  const defaultDisplayName = isAdminSession
    ? adminAccount?.fullName ?? 'المسؤول العام'
    : getCitizenFullName(citizen);
  const defaultAvatar = isAdminSession ? '' : citizen?.avatarUrl ?? '';

  const myProfile = useMemo(
    () => profiles.find((p) => p.ownerId === ownerId) ?? null,
    [profiles, ownerId]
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

  // Feed & Active index
  const sortedVideos = useMemo(
    () => [...videos].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [videos]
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

  // Clamp activeIndex if video count shrinks
  useEffect(() => {
    if (sortedVideos.length === 0) {
      if (activeIndex !== 0) setActiveIndex(0);
    } else if (activeIndex >= sortedVideos.length) {
      setActiveIndex(sortedVideos.length - 1);
    }
  }, [sortedVideos.length, activeIndex]);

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
    if (!root || sortedVideos.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idxAttr = entry.target.getAttribute('data-slide-index');
            const idx = idxAttr !== null ? Number(idxAttr) : -1;
            if (Number.isInteger(idx) && idx >= 0 && idx < sortedVideos.length) {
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
  }, [sortedVideos.length, viewingProfileId, editingProfile]);

  // Jump to initialVideoId when opened from chat
  useEffect(() => {
    if (!initialVideoId || sortedVideos.length === 0) return;
    const idx = sortedVideos.findIndex((v) => v.id === initialVideoId);
    if (idx >= 0) {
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
    const clamped = Math.max(0, Math.min(sortedVideos.length - 1, idx));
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
    if (nextIdx !== activeIndex && nextIdx >= 0 && nextIdx < sortedVideos.length) {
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
      <div className="flex-1 flex flex-col overflow-hidden bg-[#0B0F19]">
        <div className="px-3 py-2.5 bg-[#111827] border-b border-slate-800 flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => (editingProfile ? setEditingProfile(false) : onBack())}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#0B0F19] border border-slate-800 text-slate-300 hover:text-white"
            aria-label="رجوع"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-pink-500/15 text-pink-400">
              <Clapperboard className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-white">
              {editingProfile ? 'تعديل حساب التيك بوك' : 'إنشاء قناة التيك بوك'}
            </h2>
          </div>
        </div>

        <form onSubmit={handleSaveProfileSubmit} className="flex-1 overflow-y-auto p-4 space-y-4">
          {!editingProfile && (
            <div className="p-3.5 rounded-2xl bg-pink-500/10 border border-pink-500/25 text-xs text-pink-200 leading-relaxed">
              مرحباً بك في <strong className="text-white">التيك بوك</strong>! أنشئ ملفك كصانع محتوى لنشر المقاطع الطولية ومشاركتها مع أصدقائك.
            </div>
          )}

          <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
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
                        setupAvatar === preset.id ? 'border-white scale-110' : 'border-white/20'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">اسم القناة</label>
              <input
                type="text"
                required
                maxLength={60}
                value={setupName}
                onChange={(e) => setSetupName(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                اسم المستخدم (@username)
              </label>
              <input
                type="text"
                required
                maxLength={28}
                value={setupUsername}
                onChange={(e) => setSetupUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                dir="ltr"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs font-mono-tabular text-white text-right"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">الوصف</label>
              <textarea
                rows={2}
                maxLength={220}
                value={setupBio}
                onChange={(e) => setSetupBio(e.target.value)}
                placeholder="نبذة عن مقاطعك..."
                className="w-full px-3 py-2 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white"
              />
            </div>

            {profileErr && (
              <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-[11px] text-red-300">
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

  const followingSet = new Set(
    myProfile
      ? follows.filter((f) => f.followerId === myProfile.id).map((f) => f.targetId)
      : []
  );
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
      <div className="flex-1 flex flex-col overflow-hidden bg-[#0B0F19]">
        <div className="px-3 py-2.5 bg-[#111827] border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setViewingProfileId(null)}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#0B0F19] border border-slate-800 text-slate-300 hover:text-white shrink-0"
              aria-label="العودة للمشاهدة"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <h2 className="text-sm font-extrabold text-white truncate">
                  {viewingProfile.displayName}
                </h2>
                {viewingProfile.verified && <BadgeCheck className="w-4 h-4 text-sky-400 shrink-0" />}
              </div>
              <p className="text-[10px] font-mono-tabular text-slate-400 truncate" dir="ltr">
                @{viewingProfile.username}
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="flex flex-col items-center text-center space-y-2.5 p-4 rounded-2xl bg-[#111827] border border-slate-800">
            <AvatarBadge
              avatarUrl={viewingProfile.avatarUrl}
              name={viewingProfile.displayName}
              sizeClass="w-16 h-16"
              textClass="text-lg"
            />
            <div>
              <div className="flex items-center justify-center gap-1.5">
                <h3 className="text-base font-extrabold text-white">{viewingProfile.displayName}</h3>
                {viewingProfile.verified && <BadgeCheck className="w-4 h-4 text-sky-400" />}
              </div>
              <p className="text-xs font-mono-tabular text-slate-400" dir="ltr">
                @{viewingProfile.username}
              </p>
            </div>

            {viewingProfile.bio && (
              <p className="text-xs text-slate-300 leading-relaxed max-w-xs">{viewingProfile.bio}</p>
            )}

            <div className="grid grid-cols-3 gap-4 pt-2 w-full max-w-xs border-t border-slate-800/80">
              <div>
                <p className="text-sm font-mono-tabular font-extrabold text-white">
                  {creatorFollowingCount}
                </p>
                <p className="text-[10px] text-slate-400">يتابع</p>
              </div>
              <div>
                <p className="text-sm font-mono-tabular font-extrabold text-white">
                  {creatorFollowerCount}
                </p>
                <p className="text-[10px] text-slate-400">متابع</p>
              </div>
              <div>
                <p className="text-sm font-mono-tabular font-extrabold text-white">
                  {creatorLikesCount}
                </p>
                <p className="text-[10px] text-slate-400">إعجاب</p>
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
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white"
                >
                  تعديل الملف
                </button>
              ) : myProfile ? (
                <button
                  type="button"
                  onClick={() => onToggleFollow(myProfile.id, viewingProfile.id)}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold ${
                    followingSet.has(viewingProfile.id)
                      ? 'bg-slate-800 text-slate-200 border border-slate-700'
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
                      ? 'border-red-500/35 bg-red-500/10 text-red-300'
                      : 'border-sky-500/40 bg-sky-500/15 text-sky-300'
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
            <h4 className="text-xs font-bold text-slate-300">
              المقاطع المنشورة ({creatorVideos.length})
            </h4>
            {creatorVideos.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#111827] border border-slate-800 text-center text-xs text-slate-400">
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
                        setViewingProfileId(null);
                        setTimeout(() => scrollToVideoIndex(globalIdx), 40);
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setViewingProfileId(null);
                          setTimeout(() => scrollToVideoIndex(globalIdx), 40);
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

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-black relative">
      {/* Clean Minimal Top Bar (Back + Title + Publish Video only) */}
      <div className="pointer-events-none absolute top-0 inset-x-0 z-20 px-2.5 pt-2 pb-3 bg-gradient-to-b from-black/45 to-transparent flex items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-black/30 border border-white/10 backdrop-blur-md flex items-center justify-center text-white/90 hover:bg-black/50 active:scale-95 transition-all shrink-0"
            aria-label="رجوع"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <span className="text-[13px] font-bold text-white/95 drop-shadow truncate">التيك بوك</span>
        </div>

        <button
          type="button"
          onClick={openPublishModal}
          className="pointer-events-auto h-8 inline-flex items-center gap-1 px-3 rounded-full bg-rose-500/85 hover:bg-rose-500 backdrop-blur-md border border-white/15 text-[11px] font-bold text-white shadow-sm whitespace-nowrap active:scale-95 transition-all shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>نشر فيديو</span>
        </button>
      </div>

      {/* Vertical Snap Video Feed */}
      {sortedVideos.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4 bg-[#0B0F19]">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
            <Clapperboard className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-white">لا توجد مقاطع منشورة بعد</p>
            <p className="text-xs text-slate-400">كن أول من ينشر فيديو على التيك بوك!</p>
          </div>
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={openPublishModal}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white transition-colors"
            >
              نشر أول فيديو
            </button>
            {myProfile ? (
              <button
                type="button"
                onClick={() => setViewingProfileId(myProfile.id)}
                className="text-[11px] text-slate-400 hover:text-slate-200 underline underline-offset-4"
              >
                عرض ملفي الشخصي
              </button>
            ) : (
              !isAdminSession && (
                <button
                  type="button"
                  onClick={() => setEditingProfile(true)}
                  className="text-[11px] text-slate-400 hover:text-slate-200 underline underline-offset-4"
                >
                  إنشاء قناة التيك بوك
                </button>
              )
            )}
          </div>
        </div>
      ) : (
        <div
          ref={feedContainerRef}
          onScroll={handleFeedScroll}
          className="flex-1 min-h-0 overflow-y-auto snap-y snap-mandatory overscroll-y-contain scroll-smooth no-scrollbar"
        >
          {sortedVideos.map((vid, idx) => {
            const author = profiles.find((p) => p.id === vid.authorId);
            if (!author) return null;
            const vidLikes = likes.filter((l) => l.targetId === vid.id);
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
                  isActive={idx === activeIndex}
                  muted={muted}
                  isLiked={isLiked}
                  likeCount={vidLikes.length}
                  isFollowing={isFollowing}
                  isSelf={isSelf || !myProfile}
                  canDelete={isAdminSession || isSelf}
                  onToggleMute={() => setMuted((m) => !m)}
                  onToggleLike={() => onToggleLike(vid.id, actingProfileId)}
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

      {/* Confirm Delete Dialog (Mobile-friendly, avoids window.confirm) */}
      {confirmDeleteVideoId && (
        <div className="absolute inset-0 z-40 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-xs rounded-2xl bg-[#111827] border border-slate-700 p-4 space-y-3 shadow-2xl text-center">
            <div className="w-11 h-11 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 flex items-center justify-center mx-auto">
              <Trash2 className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-white">تأكيد حذف الفيديو</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              هل أنت متأكد من حذف هذا المقطع نهائياً من التيك بوك والسحابة؟
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmDeleteVideoId(null)}
                className="min-h-[42px] rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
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
            className="w-full max-h-[92%] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#111827] border-t sm:border border-slate-700 shadow-2xl overflow-hidden"
          >
            {/* Mobile drag handle */}
            <div className="sm:hidden pt-2.5 flex justify-center shrink-0">
              <span className="w-10 h-1 rounded-full bg-slate-700" />
            </div>

            {/* Sticky Modal Header */}
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Clapperboard className="w-4 h-4 text-pink-400 shrink-0" />
                <span className="text-xs font-bold text-white">نشر فيديو جديد على التيك بوك</span>
              </div>
              <button
                type="button"
                disabled={publishingVideo}
                onClick={() => {
                  resetPublishModalState();
                  setShowPublishModal(false);
                }}
                className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-slate-400 hover:text-white disabled:opacity-40"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
              {/* Source Mode Switcher */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0B0F19] border border-slate-800">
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
                      : 'text-slate-400 hover:text-white'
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
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>رابط فيديو</span>
                </button>
              </div>

              {publishMode === 'upload' ? (
                <div key="publish-mode-upload" className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <label className="font-semibold text-slate-300">
                      ملف الفيديو (MP4 / WebM / MOV)
                    </label>
                    <span className="text-slate-400">حتى 25 ميجابايت</span>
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
                    className="w-full min-h-[64px] px-3 py-3 rounded-xl bg-[#0B0F19] border border-dashed border-pink-500/45 hover:border-pink-400 disabled:opacity-60 text-xs font-semibold text-slate-200 flex flex-col items-center justify-center gap-1.5 transition-colors"
                  >
                    {preparingVideo ? (
                      <>
                        <Loader2 className="w-5 h-5 text-pink-400 animate-spin" />
                        <span>{uploadProgressStage || 'جاري تجهيز الفيديو...'}</span>
                      </>
                    ) : (
                      <>
                        <div className="inline-flex items-center gap-2 text-pink-300">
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
                  <label className="block text-[11px] font-semibold text-slate-300">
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
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white text-right"
                  />
                  <p className="text-[10px] text-slate-400">
                    سيتم التحقق من قابلية تشغيل الرابط مباشرة قبل النشر.
                  </p>
                </div>
              )}

              {/* Real Progress Bar (shown during file preparation or cloud publishing) */}
              {(preparingVideo || publishingVideo || uploadProgressPct > 0) && !publishErr && (
                <div className="p-3 rounded-xl bg-[#0B0F19] border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold truncate">
                      {uploadProgressStage || 'جاري التنفيذ...'}
                    </span>
                    <span className="font-mono-tabular font-bold text-pink-400 shrink-0">
                      {uploadProgressPct}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-l from-pink-500 to-rose-500 transition-[width] duration-200"
                      style={{ width: `${Math.max(4, uploadProgressPct)}%` }}
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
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
                  className="w-full p-3 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  اسم الصوت / الخلفية (اختياري)
                </label>
                <input
                  type="text"
                  disabled={publishingVideo}
                  maxLength={80}
                  value={audioInput}
                  onChange={(e) => setAudioInput(e.target.value)}
                  placeholder="صوت أصلي..."
                  className="w-full min-h-[42px] px-3 py-1.5 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white"
                />
              </div>

              {publishErr && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/35 flex items-start gap-2 text-[11px] text-red-300 leading-relaxed">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                  <span>{publishErr}</span>
                </div>
              )}

              {publishSuccessMsg && (
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center gap-2 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span>{publishSuccessMsg}</span>
                </div>
              )}
            </div>

            {/* Sticky Bottom Submit CTA */}
            <div className="p-3.5 border-t border-slate-800 bg-[#111827] shrink-0">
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
          <div className="w-full max-h-[78%] rounded-t-3xl bg-[#111827] border-t border-slate-700 p-4 flex flex-col space-y-3 shadow-2xl">
            <div className="sm:hidden flex justify-center -mt-1">
              <span className="w-10 h-1 rounded-full bg-slate-700" />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-pink-400" />
                <h3 className="text-xs font-bold text-white">مشاركة الفيديو</h3>
              </div>
              <button
                type="button"
                onClick={() => setSharingVideo(null)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white"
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
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0B0F19] border border-slate-800 hover:border-slate-700 flex items-center justify-between text-xs font-bold text-slate-200"
            >
              <span>نسخ رابط / مرجع الفيديو</span>
              <Copy className="w-4 h-4 text-sky-400" />
            </button>

            <div className="pt-1 border-t border-slate-800 flex-1 flex flex-col min-h-0 space-y-2">
              <p className="text-[11px] font-bold text-slate-300">
                أو أرسله مباشرة عبر المحادثات لمواطن:
              </p>

              {!citizen ? (
                <p className="text-[11px] text-slate-400 py-4 text-center">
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
                      className="w-full min-h-[40px] pr-8 pl-3 py-1.5 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white"
                    />
                  </div>

                  <div className="flex-1 overflow-y-auto divide-y divide-slate-800/70 max-h-48">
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
                                <p className="text-xs font-bold text-white truncate">
                                  {getCitizenFullName(c)}
                                </p>
                                <p className="text-[10px] font-mono-tabular text-slate-400">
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
    </div>
  );
};
