import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Feather,
  Heart,
  ImagePlus,
  Link2,
  MessageCircle,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import {
  Citizen,
  PhoneLanguage,
  PhoneThemeMode,
  SocialComment,
  SocialFollow,
  SocialLike,
  SocialProfile,
  Tweet,
  UserAccount,
} from '../../types/mdt';
import { getCitizenFullName } from '../../utils/mdtHelpers';
import { AVATAR_PRESETS, formatRelativeTimeAr } from '../../utils/phoneThemes';
import { AvatarBadge } from './AvatarBadge';
import { ImageCropperModal } from '../ImageCropperModal';

interface PhoneTaghreedaAppProps {
  isAdminSession: boolean;
  citizen: Citizen | null;
  adminAccount: UserAccount | null;
  profiles: SocialProfile[];
  tweets: Tweet[];
  likes: SocialLike[];
  comments: SocialComment[];
  follows: SocialFollow[];
  theme?: PhoneThemeMode;
  language?: PhoneLanguage;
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
  onCreateTweet: (authorProfileId: string, content: string, imageUrl?: string) => string | null;
  onDeleteTweet: (tweetId: string) => void;
  onToggleLike: (tweetId: string, profileId: string) => void;
  onCreateComment: (tweetId: string, authorProfileId: string, content: string) => string | null;
  onDeleteComment: (commentId: string) => void;
  onToggleFollow: (followerProfileId: string, targetProfileId: string) => void;
  onAdminToggleVerify: (profileId: string, verified: boolean) => void;
}

export const PhoneTaghreedaApp: React.FC<PhoneTaghreedaAppProps> = ({
  isAdminSession,
  citizen,
  adminAccount,
  profiles,
  tweets,
  likes,
  comments,
  follows,
  theme = 'dark',
  language = 'ar',
  onBack,
  onSaveProfile,
  onCreateTweet,
  onDeleteTweet,
  onToggleLike,
  onCreateComment,
  onDeleteComment,
  onToggleFollow,
  onAdminToggleVerify,
}) => {
  const isLight = theme === 'light';
  const isEn = language === 'en';
  const ownerId = isAdminSession ? adminAccount?.id ?? 'acc-admin' : citizen?.id ?? '';
  const defaultDisplayName = isAdminSession
    ? adminAccount?.fullName ?? (isEn ? 'System Admin' : 'المسؤول العام')
    : getCitizenFullName(citizen);
  const defaultAvatar = isAdminSession ? '' : citizen?.avatarUrl ?? '';

  const myProfile = useMemo(
    () => profiles.find((p) => p.ownerId === ownerId) ?? null,
    [profiles, ownerId]
  );

  // Setup / Edit Profile state
  const [editingProfile, setEditingProfile] = useState(false);
  const [setupName, setSetupName] = useState(defaultDisplayName);
  const [setupUsername, setSetupUsername] = useState(
    isAdminSession ? 'admin_official' : `user_${citizen?.nationalId ?? 'city'}`
  );
  const [setupBio, setSetupBio] = useState('');
  const [setupAvatar, setSetupAvatar] = useState(defaultAvatar);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [cropAvatarFile, setCropAvatarFile] = useState<File | null>(null);
  const avatarFileRef = useRef<HTMLInputElement>(null);

  // Feed & Navigation state
  const [feedTab, setFeedTab] = useState<'all' | 'following'>('all');
  const [viewingProfileId, setViewingProfileId] = useState<string | null>(null);
  const [expandedTweetId, setExpandedTweetId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  // Compose modal state
  const [showCompose, setShowCompose] = useState(false);
  const [tweetText, setTweetText] = useState('');
  const [tweetImageUrl, setTweetImageUrl] = useState('');
  const [composeErr, setComposeErr] = useState<string | null>(null);
  const [cropTweetImageFile, setCropTweetImageFile] = useState<File | null>(null);
  const tweetImageFileRef = useRef<HTMLInputElement>(null);

  const pageBg = isLight ? 'bg-white text-slate-900' : 'bg-[#000000] text-white';
  const headerBg = isLight
    ? 'bg-white/85 border-slate-200/90 backdrop-blur-xl'
    : 'bg-[#121316]/90 border-white/10 backdrop-blur-xl';
  const cardSurface = isLight
    ? 'bg-[#F8FAFC] border-slate-200/90'
    : 'bg-[#16181C] border-white/[0.08]';
  const inputSurface = isLight
    ? 'bg-slate-100 border-slate-200 text-slate-900 placeholder:text-slate-400'
    : 'bg-[#0B0D11] border-white/10 text-white placeholder:text-slate-500';
  const dividerClass = isLight ? 'border-slate-200/80' : 'border-white/[0.08]';

  const openEditProfile = () => {
    if (!myProfile) return;
    setSetupName(myProfile.displayName ?? '');
    setSetupUsername(myProfile.username ?? '');
    setSetupBio(myProfile.bio ?? '');
    setSetupAvatar(myProfile.avatarUrl ?? '');
    setProfileErr(null);
    setEditingProfile(true);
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

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProfileErr(null);
    setCropAvatarFile(file);
  };

  const handleTweetImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setComposeErr(null);
    setCropTweetImageFile(file);
  };

  const handlePublishTweet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!myProfile) return;
    setComposeErr(null);
    const err = onCreateTweet(myProfile.id, tweetText, tweetImageUrl || undefined);
    if (err) {
      setComposeErr(err);
      return;
    }
    setTweetText('');
    setTweetImageUrl('');
    setShowCompose(false);
  };

  const followingSet = useMemo(() => {
    if (!myProfile) return new Set<string>();
    return new Set(
      follows.filter((f) => f.followerId === myProfile.id).map((f) => f.targetId)
    );
  }, [follows, myProfile]);

  const viewingProfile = useMemo(
    () => (viewingProfileId ? profiles.find((p) => p.id === viewingProfileId) ?? null : null),
    [viewingProfileId, profiles]
  );

  const displayedTweets = useMemo(() => {
    const sorted = [...tweets].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (viewingProfile) {
      return sorted.filter((t) => t.authorId === viewingProfile.id);
    }
    if (feedTab === 'following' && myProfile) {
      return sorted.filter((t) => t.authorId === myProfile.id || followingSet.has(t.authorId));
    }
    return sorted;
  }, [tweets, viewingProfile, feedTab, myProfile, followingSet]);

  // First-time Onboarding or Edit Profile screen
  if (!myProfile || editingProfile) {
    return (
      <div className={`flex-1 flex flex-col overflow-hidden ${pageBg}`}>
        <div className={`px-4 py-3 border-b flex items-center justify-between shrink-0 ${headerBg}`}>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => (editingProfile ? setEditingProfile(false) : onBack())}
              className={`w-8 h-8 flex items-center justify-center rounded-full transition-colors ${
                isLight ? 'bg-slate-100 text-slate-700' : 'bg-white/10 text-slate-200'
              }`}
            >
              <ArrowRight className={`w-4 h-4 ${isEn ? 'rotate-180' : ''}`} />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 text-white flex items-center justify-center shadow-sm">
                <Feather className="w-4 h-4" />
              </div>
              <h2 className="text-[15px] font-black">
                {editingProfile
                  ? isEn
                    ? 'Edit Taghreeda Profile'
                    : 'تعديل حساب تغريدة'
                  : isEn
                    ? 'Create Taghreeda Profile'
                    : 'إنشاء حسابك في تغريدة'}
              </h2>
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveProfileSubmit} className="flex-1 overflow-y-auto p-4 space-y-4">
          {!editingProfile && (
            <div className="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/25 text-xs leading-relaxed">
              {isEn ? (
                <>
                  Welcome to <strong>Taghreeda</strong>! Create your public handle to start posting
                  and connecting with citizens.
                </>
              ) : (
                <>
                  أهلاً بك في منصة <strong>تغريدة</strong>! أنشئ ملفك الشخصي واسم المستخدم الخاص بك
                  للبدء في النشر والتفاعل مع سكان المدينة.
                </>
              )}
            </div>
          )}

          <div className={`p-4 rounded-2xl border space-y-4 ${cardSurface}`}>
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-500 hover:bg-sky-400 text-[11px] font-bold text-white"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Choose Photo' : 'اختيار صورة'}</span>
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
                      className={`w-5 h-5 rounded-full ${preset.bgClass} border ${
                        setupAvatar === preset.id ? 'border-sky-400 scale-110' : 'border-white/20'
                      }`}
                      title={preset.label}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold opacity-75 mb-1">
                {isEn ? 'Display Name' : 'الاسم الظاهر'}
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={setupName}
                onChange={(e) => setSetupName(e.target.value)}
                className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-sky-500 ${inputSurface}`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold opacity-75 mb-1">
                {isEn ? 'Username (@handle)' : 'اسم المستخدم (@username)'}
              </label>
              <input
                type="text"
                required
                maxLength={28}
                value={setupUsername}
                onChange={(e) => setSetupUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                dir="ltr"
                placeholder="example_rp"
                className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-xs font-mono-tabular focus:outline-none focus:border-sky-500 ${
                  isEn ? 'text-left' : 'text-right'
                } ${inputSurface}`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold opacity-75 mb-1">
                {isEn ? 'Bio' : 'النبذة التعريفية (Bio)'}
              </label>
              <textarea
                rows={2}
                maxLength={220}
                value={setupBio}
                onChange={(e) => setSetupBio(e.target.value)}
                placeholder={isEn ? 'Write a short bio...' : 'اكتب نبذة قصيرة عنك...'}
                className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-sky-500 ${inputSurface}`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold opacity-75 mb-1">
                {isEn ? 'Or Avatar URL (optional)' : 'أو رابط صورة شخصية (اختياري)'}
              </label>
              <input
                type="url"
                value={
                  setupAvatar.startsWith('data:') || setupAvatar.startsWith('preset:')
                    ? ''
                    : setupAvatar
                }
                onChange={(e) => setSetupAvatar(e.target.value)}
                placeholder="https://..."
                dir="ltr"
                className={`w-full min-h-[40px] px-3 py-2 rounded-xl border text-xs ${
                  isEn ? 'text-left' : 'text-right'
                } ${inputSurface}`}
              />
            </div>

            {profileErr && (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-500">
                {profileErr}
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[44px] rounded-full bg-sky-500 hover:bg-sky-400 text-xs font-extrabold text-white transition-colors shadow-sm"
            >
              {editingProfile
                ? isEn
                  ? 'Save Changes'
                  : 'حفظ التعديلات'
                : isEn
                  ? 'Enter Taghreeda'
                  : 'دخول إلى تغريدة'}
            </button>
          </div>
        </form>

        <ImageCropperModal
          file={cropAvatarFile}
          title={isEn ? 'Crop Profile Photo' : 'ضبط وقص الصورة الشخصية'}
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

  const renderTweetCard = (tweet: Tweet) => {
    const author = profiles.find((p) => p.id === tweet.authorId);
    if (!author) return null;
    const tweetLikes = likes.filter((l) => l.targetId === tweet.id);
    const isLiked = tweetLikes.some((l) => l.userId === myProfile.id);
    const tweetComments = comments.filter((c) => c.targetId === tweet.id);
    const isCommentsOpen = expandedTweetId === tweet.id;
    const draftText = commentDrafts[tweet.id] ?? '';
    const canDelete = isAdminSession || tweet.authorId === myProfile.id;

    return (
      <article
        key={tweet.id}
        className={`p-3.5 border-b transition-colors space-y-2.5 ${dividerClass} ${
          isLight ? 'hover:bg-slate-50/90' : 'hover:bg-white/[0.025]'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => setViewingProfileId(author.id)}
            className="flex items-center gap-2.5 min-w-0 text-start group"
          >
            <AvatarBadge
              avatarUrl={author.avatarUrl}
              name={author.displayName}
              sizeClass="w-10 h-10"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <span className="text-xs font-extrabold truncate group-hover:text-sky-500">
                  {author.displayName}
                </span>
                {author.verified && (
                  <BadgeCheck className="w-3.5 h-3.5 text-sky-500 shrink-0" aria-label="موثق" />
                )}
              </div>
              <p className="text-[11px] opacity-55 font-mono-tabular truncate" dir="ltr">
                @{author.username} · {formatRelativeTimeAr(tweet.createdAt)}
              </p>
            </div>
          </button>

          {canDelete && (
            <button
              type="button"
              onClick={() => onDeleteTweet(tweet.id)}
              className="p-1.5 rounded-full opacity-50 hover:opacity-100 hover:text-rose-500 hover:bg-rose-500/10 transition-colors shrink-0"
              title={isEn ? 'Delete Post' : 'حذف التغريدة'}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <p className="text-[12.5px] leading-relaxed whitespace-pre-wrap break-words px-0.5">
          {tweet.content}
        </p>

        {tweet.imageUrl && (
          <div className={`rounded-2xl overflow-hidden border ${dividerClass}`}>
            <img
              src={tweet.imageUrl}
              alt="مرفق تغريدة"
              referrerPolicy="no-referrer"
              className="w-full max-h-56 object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
        )}

        <div className="flex items-center gap-3 pt-0.5">
          <button
            type="button"
            onClick={() => onToggleLike(tweet.id, myProfile.id)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
              isLiked
                ? 'bg-rose-500/15 text-rose-500'
                : 'opacity-60 hover:opacity-100 hover:text-rose-500 hover:bg-rose-500/10'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-rose-500' : ''}`} />
            <span className="font-mono-tabular">{tweetLikes.length}</span>
          </button>

          <button
            type="button"
            onClick={() => setExpandedTweetId((prev) => (prev === tweet.id ? null : tweet.id))}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
              isCommentsOpen
                ? 'bg-sky-500/15 text-sky-500'
                : 'opacity-60 hover:opacity-100 hover:text-sky-500 hover:bg-sky-500/10'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span className="font-mono-tabular">{tweetComments.length}</span>
          </button>
        </div>

        {isCommentsOpen && (
          <div className={`mt-2 pt-2.5 border-t space-y-2.5 ${dividerClass}`}>
            {tweetComments.length === 0 ? (
              <p className="text-[11px] opacity-55 text-center py-1">
                {isEn ? 'No replies yet. Be the first!' : 'لا توجد تعليقات بعد. كن أول من يرد!'}
              </p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
                {tweetComments.map((comment) => {
                  const commentAuthor = profiles.find((p) => p.id === comment.authorProfileId);
                  const canDeleteComment =
                    isAdminSession ||
                    comment.authorProfileId === myProfile.id ||
                    tweet.authorId === myProfile.id;
                  return (
                    <div
                      key={comment.id}
                      className={`p-2.5 rounded-xl border flex items-start justify-between gap-2 ${cardSurface}`}
                    >
                      <div className="flex items-start gap-2 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => commentAuthor && setViewingProfileId(commentAuthor.id)}
                          className="shrink-0"
                        >
                          <AvatarBadge
                            avatarUrl={commentAuthor?.avatarUrl ?? ''}
                            name={commentAuthor?.displayName ?? 'مستخدم'}
                            sizeClass="w-7 h-7"
                            textClass="text-[10px]"
                          />
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1 flex-wrap">
                            <span className="text-[11px] font-bold truncate">
                              {commentAuthor?.displayName ?? (isEn ? 'Deleted' : 'مستخدم محذوف')}
                            </span>
                            {commentAuthor?.verified && (
                              <BadgeCheck className="w-3 h-3 text-sky-500 shrink-0" />
                            )}
                            {commentAuthor && (
                              <span
                                className="text-[10px] font-mono-tabular opacity-55"
                                dir="ltr"
                              >
                                @{commentAuthor.username}
                              </span>
                            )}
                            <span className="text-[10px] opacity-55">
                              · {formatRelativeTimeAr(comment.createdAt)}
                            </span>
                          </div>
                          <p className="text-[11px] opacity-85 leading-relaxed break-words mt-0.5">
                            {comment.content}
                          </p>
                        </div>
                      </div>

                      {canDeleteComment && (
                        <button
                          type="button"
                          onClick={() => onDeleteComment(comment.id)}
                          className="p-1 rounded-md opacity-50 hover:opacity-100 hover:text-rose-500 hover:bg-rose-500/10 shrink-0"
                          title={isEn ? 'Delete Reply' : 'حذف التعليق'}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const trimmed = draftText.trim();
                if (!trimmed) return;
                const err = onCreateComment(tweet.id, myProfile.id, trimmed);
                if (!err) {
                  setCommentDrafts((prev) => ({ ...prev, [tweet.id]: '' }));
                }
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                maxLength={280}
                value={draftText}
                onChange={(e) =>
                  setCommentDrafts((prev) => ({ ...prev, [tweet.id]: e.target.value }))
                }
                placeholder={isEn ? 'Post your reply...' : 'اكتب رداً على التغريدة...'}
                className={`flex-1 min-h-[36px] px-3 py-1.5 rounded-full border text-[11px] focus:outline-none focus:border-sky-500 ${inputSurface}`}
              />
              <button
                type="submit"
                disabled={!draftText.trim()}
                className="min-h-[36px] px-3.5 rounded-full bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-white inline-flex items-center justify-center shrink-0"
                aria-label={isEn ? 'Reply' : 'إرسال التعليق'}
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}
      </article>
    );
  };

  return (
    <div className={`flex-1 flex flex-col overflow-hidden relative ${pageBg}`}>
      {/* iOS Frosted Header */}
      <div className={`px-4 py-3 border-b flex items-center justify-between shrink-0 ${headerBg}`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              if (viewingProfile) {
                setViewingProfileId(null);
              } else {
                onBack();
              }
            }}
            className={`w-8 h-8 flex items-center justify-center rounded-full shrink-0 transition-colors ${
              isLight ? 'bg-slate-100 text-slate-700' : 'bg-white/10 text-slate-200'
            }`}
          >
            <ArrowRight className={`w-4 h-4 ${isEn ? 'rotate-180' : ''}`} />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Feather className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[15px] font-black truncate leading-tight">
                {viewingProfile
                  ? viewingProfile.displayName
                  : isEn
                    ? 'Taghreeda'
                    : 'تغريدة'}
              </h2>
              <p className="text-[10px] opacity-55 truncate" dir="ltr">
                {viewingProfile
                  ? `@${viewingProfile.username}`
                  : isEn
                    ? 'City Microblogging'
                    : 'منصة التدوين الرسمية'}
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setViewingProfileId(myProfile.id)}
          className={`flex items-center gap-1.5 px-2 py-1 rounded-full border shrink-0 transition-colors ${
            isLight
              ? 'bg-slate-100 border-slate-200 hover:bg-slate-200/70'
              : 'bg-white/[0.06] border-white/10 hover:bg-white/10'
          }`}
          title={isEn ? 'My Profile' : 'ملفي الشخصي'}
        >
          <AvatarBadge
            avatarUrl={myProfile.avatarUrl}
            name={myProfile.displayName}
            sizeClass="w-6 h-6"
            textClass="text-[9px]"
          />
          {myProfile.verified && <BadgeCheck className="w-3.5 h-3.5 text-sky-500" />}
        </button>
      </div>

      {/* Profile Header OR Timeline Tabs */}
      {viewingProfile ? (
        <div className={`p-4 border-b space-y-3 shrink-0 ${cardSurface}`}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <AvatarBadge
                avatarUrl={viewingProfile.avatarUrl}
                name={viewingProfile.displayName}
                sizeClass="w-14 h-14"
                textClass="text-base"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-black truncate">{viewingProfile.displayName}</h3>
                  {viewingProfile.verified && (
                    <BadgeCheck className="w-4 h-4 text-sky-500 shrink-0" />
                  )}
                </div>
                <p className="text-xs font-mono-tabular opacity-60" dir="ltr">
                  @{viewingProfile.username}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 shrink-0">
              {viewingProfile.id === myProfile.id ? (
                <button
                  type="button"
                  onClick={openEditProfile}
                  className={`px-3.5 py-1.5 rounded-full border text-[11px] font-bold transition-colors ${
                    isLight
                      ? 'bg-white border-slate-300 hover:bg-slate-100 text-slate-800'
                      : 'bg-black/60 border-white/15 hover:bg-white/10 text-white'
                  }`}
                >
                  {isEn ? 'Edit Profile' : 'تعديل الملف'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onToggleFollow(myProfile.id, viewingProfile.id)}
                  className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-colors ${
                    followingSet.has(viewingProfile.id)
                      ? isLight
                        ? 'bg-slate-200 text-slate-800'
                        : 'bg-white/10 text-white border border-white/15'
                      : 'bg-sky-500 hover:bg-sky-400 text-white'
                  }`}
                >
                  {followingSet.has(viewingProfile.id) ? (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Following' : 'متابَع'}</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Follow' : 'متابعة'}</span>
                    </>
                  )}
                </button>
              )}

              {isAdminSession && (
                <button
                  type="button"
                  onClick={() => onAdminToggleVerify(viewingProfile.id, !viewingProfile.verified)}
                  className={`inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                    viewingProfile.verified
                      ? 'border-rose-500/35 bg-rose-500/10 text-rose-500'
                      : 'border-sky-500/40 bg-sky-500/15 text-sky-500'
                  }`}
                >
                  <ShieldCheck className="w-3 h-3" />
                  <span>
                    {viewingProfile.verified
                      ? isEn
                        ? 'Unverify'
                        : 'إلغاء التوثيق'
                      : isEn
                        ? 'Verify'
                        : 'توثيق الحساب'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {viewingProfile.bio && (
            <p className="text-xs opacity-80 leading-relaxed">{viewingProfile.bio}</p>
          )}

          <div className="flex items-center gap-4 text-[11px] opacity-65 pt-1">
            <span>
              <strong className="font-mono-tabular opacity-100">
                {tweets.filter((t) => t.authorId === viewingProfile.id).length}
              </strong>{' '}
              {isEn ? 'Posts' : 'تغريدة'}
            </span>
            <span>
              <strong className="font-mono-tabular opacity-100">
                {follows.filter((f) => f.targetId === viewingProfile.id).length}
              </strong>{' '}
              {isEn ? 'Followers' : 'متابِع'}
            </span>
            <span>
              <strong className="font-mono-tabular opacity-100">
                {follows.filter((f) => f.followerId === viewingProfile.id).length}
              </strong>{' '}
              {isEn ? 'Following' : 'يتابع'}
            </span>
          </div>
        </div>
      ) : (
        <div
          className={`grid grid-cols-2 border-b shrink-0 ${
            isLight ? 'bg-white border-slate-200/80' : 'bg-[#0C0D10] border-white/[0.08]'
          }`}
        >
          <button
            type="button"
            onClick={() => setFeedTab('all')}
            className={`py-2.5 text-xs font-extrabold border-b-2 transition-colors ${
              feedTab === 'all'
                ? 'border-sky-500 text-sky-500'
                : 'border-transparent opacity-60 hover:opacity-100'
            }`}
          >
            {isEn ? 'For You' : 'أحدث التغريدات'}
          </button>
          <button
            type="button"
            onClick={() => setFeedTab('following')}
            className={`py-2.5 text-xs font-extrabold border-b-2 transition-colors ${
              feedTab === 'following'
                ? 'border-sky-500 text-sky-500'
                : 'border-transparent opacity-60 hover:opacity-100'
            }`}
          >
            {isEn ? `Following (${followingSet.size})` : `أتابعهم (${followingSet.size})`}
          </button>
        </div>
      )}

      {/* Feed List */}
      <div className="flex-1 overflow-y-auto pb-20">
        {displayedTweets.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Feather className="w-8 h-8 opacity-30 mx-auto" />
            <p className="text-xs opacity-60">
              {isEn ? 'No posts to show right now.' : 'لا توجد تغريدات لعرضها حالياً.'}
            </p>
          </div>
        ) : (
          displayedTweets.map(renderTweetCard)
        )}
      </div>

      {/* Floating Compose Button */}
      <button
        type="button"
        onClick={() => {
          setComposeErr(null);
          setShowCompose(true);
        }}
        className="absolute bottom-4 left-4 w-12 h-12 rounded-full bg-sky-500 hover:bg-sky-400 text-white shadow-xl shadow-sky-500/35 flex items-center justify-center transition-transform active:scale-95"
        title={isEn ? 'New Post' : 'تغريدة جديدة'}
        aria-label={isEn ? 'New Post' : 'تغريدة جديدة'}
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Compose Tweet Modal */}
      {showCompose && (
        <div className="absolute inset-0 z-30 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
          <form
            onSubmit={handlePublishTweet}
            className={`w-full rounded-3xl border p-4 space-y-3 shadow-2xl ${
              isLight
                ? 'bg-white border-slate-200 text-slate-900'
                : 'bg-[#1C1C1E] border-white/15 text-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AvatarBadge
                  avatarUrl={myProfile.avatarUrl}
                  name={myProfile.displayName}
                  sizeClass="w-8 h-8"
                />
                <span className="text-xs font-extrabold">
                  {isEn ? 'New Post' : 'تغريدة جديدة'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowCompose(false)}
                className="p-1.5 rounded-full opacity-60 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <textarea
              rows={4}
              required
              maxLength={450}
              autoFocus
              value={tweetText}
              onChange={(e) => setTweetText(e.target.value)}
              placeholder={isEn ? 'What is happening in the city?' : 'ماذا يحدث في المدينة؟'}
              className={`w-full p-3 rounded-2xl border text-xs focus:outline-none focus:border-sky-500 ${inputSurface}`}
            />

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => tweetImageFileRef.current?.click()}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-bold hover:border-sky-500 ${inputSurface}`}
                >
                  <ImagePlus className="w-3.5 h-3.5 text-sky-500" />
                  <span>{isEn ? 'Attach Photo' : 'إرفاق صورة'}</span>
                </button>
                <input
                  ref={tweetImageFileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleTweetImageUpload}
                  className="hidden"
                />
                {tweetImageUrl && (
                  <button
                    type="button"
                    onClick={() => setTweetImageUrl('')}
                    className="text-[11px] text-rose-500 hover:underline font-semibold"
                  >
                    {isEn ? 'Remove photo' : 'إزالة الصورة'}
                  </button>
                )}
              </div>

              <div className="relative">
                <Link2 className="w-3.5 h-3.5 opacity-45 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="url"
                  value={tweetImageUrl.startsWith('data:') ? '' : tweetImageUrl}
                  onChange={(e) => setTweetImageUrl(e.target.value)}
                  placeholder={
                    isEn ? 'Or paste image URL (optional)...' : 'أو رابط صورة مباشر (اختياري)...'
                  }
                  dir="ltr"
                  className={`w-full min-h-[38px] pr-8 pl-3 py-1.5 rounded-xl border text-[11px] ${
                    isEn ? 'text-left' : 'text-right'
                  } ${inputSurface}`}
                />
              </div>

              {tweetImageUrl && (
                <div className={`rounded-xl overflow-hidden border max-h-32 ${dividerClass}`}>
                  <img
                    src={tweetImageUrl}
                    alt="معاينة"
                    className="w-full h-28 object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}
            </div>

            {composeErr && <p className="text-[11px] text-rose-500">{composeErr}</p>}

            <div className="flex items-center justify-between pt-1">
              <span className="text-[10px] font-mono-tabular opacity-55">
                {tweetText.length}/450
              </span>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-sky-500 hover:bg-sky-400 text-xs font-extrabold text-white shadow-sm"
              >
                {isEn ? 'Post' : 'نشر التغريدة'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ImageCropperModal
        file={cropTweetImageFile}
        title={isEn ? 'Crop Image' : 'ضبط وقص مرفق التغريدة'}
        shape="landscape"
        maxDataUrlLength={115000}
        onCancel={() => setCropTweetImageFile(null)}
        onConfirm={(croppedUrl) => {
          setCropTweetImageFile(null);
          setTweetImageUrl(croppedUrl);
        }}
      />
    </div>
  );
};
