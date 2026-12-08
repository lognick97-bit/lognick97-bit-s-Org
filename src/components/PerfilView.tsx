import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookmarkPlus,
  Camera,
  Check,
  Coins,
  ExternalLink,
  Flag,
  Globe,
  History,
  Lock,
  Pencil,
  Puzzle,
  Radio,
  RotateCcw,
  Settings,
  Sparkles,
  ThumbsUp,
  Ticket,
  Trash2,
  Tv,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  ASSETS,
  COMMUNITY_BOXNERDS,
  PARTNER_YOUTUBERS,
} from '../data/seed';
import {
  ArcadeBadgeType,
  BoxInterestLikeEntry,
  BoxInterestLikeMap,
  CollectionBoard,
  CreatorProfile,
  EntertainmentItem,
  FeedPost,
  NavSection,
  SocialHistoryEntry,
  TrashedFeedPost,
  TrashedWishlistItem,
  UserProfile,
  WishlistItem,
  WishlistPriority,
} from '../types';
import type { CloudPublicProfile } from '../services/socialCloudDb';
import { ArcadeAvatar } from './ArcadeAvatar';
import { SafeImage } from './SafeImage';

export type ProfileTab = 'boxnerd' | 'curtidas' | 'publicacoes' | 'historico';

interface PerfilViewProps {
  user: UserProfile;
  visitedUsername?: string | null;
  cloudProfiles?: CloudPublicProfile[];
  initialTab?: ProfileTab;
  collections: CollectionBoard[];
  wishlistItems: WishlistItem[];
  posts: FeedPost[];
  historyEntries: SocialHistoryEntry[];
  trashedWishlistItems: TrashedWishlistItem[];
  trashedFeedPosts: TrashedFeedPost[];
  creators: CreatorProfile[];
  followedYoutuberIds: string[];
  catalog: EntertainmentItem[];
  boxNerdSlots: (string | null)[];
  boxInterestLikes: BoxInterestLikeMap;
  showcaseLikes: BoxInterestLikeEntry;
  joinedFandomGroupsCount?: number;
  myGroupPostsCount?: number;
  myOrdersCount?: number;
  myReviewsCount?: number;
  onToggleBoxInterestLike: (itemId: string, itemTitle: string) => void;
  onToggleShowcaseLike: () => void;
  onSaveEntertainmentToWishlist: (
    item: EntertainmentItem,
    collectionId: string
  ) => void;
  onUpdateWishlistItem: (id: string, updates: Partial<WishlistItem>) => void;
  onDeleteWishlistItem: (id: string) => void;
  onRestoreTrashedItem: (itemId: string) => void;
  onPermanentDeleteTrashedItem: (itemId: string) => void;
  onRestoreTrashedPost: (postId: string) => void;
  onPermanentDeleteTrashedPost: (postId: string) => void;
  onEmptySocialTrash: () => void;
  onOpenFandomPartner: (fandomLabel: string) => void;
  onToggleFollowCreator: (creatorId: string) => void;
  onToggleFollowYoutuber: (ytId: string) => void;
  onToggleVisibility: () => void;
  onChangeCover: (coverUrl: string) => void;
  onOpenEditProfile: () => void;
  onOpenAccountSettings: () => void;
  onOpenReportProfile: (username: string, displayName: string) => void;
  onOpenCouponWallet: () => void;
  onReturnToOwnProfile: () => void;
  onOpenUserProfile: (username: string) => void;
  onNavigate: (section: NavSection) => void;
  onStartLiveReels?: () => void;
}

const COVER_OPTIONS = [
  { label: 'Estúdio Colecionador', url: ASSETS.cover },
  { label: 'Vitrine Mecha', url: ASSETS.mecha },
  { label: 'Mesa RPG', url: ASSETS.rpg },
];

const DEFAULT_CREATOR_BOX_ITEMS: Record<string, string[]> = {
  marca_verificada: [
    'ent-chapeu-palha',
    'ent-camisa-esports',
    'ent-bandana-konoha',
  ],
};

const BADGE_LABEL_MAP: Record<ArcadeBadgeType, { label: string; bg: string; text: string }> = {
  oficial: { label: 'Oficial', bg: '#EF4444', text: '#FFFFFF' },
  destaque: { label: 'Destaque', bg: '#F59E0B', text: '#0A0A0C' },
  patrocinado: { label: 'Patrocinado', bg: '#7C3AED', text: '#FFFFFF' },
  equipe: { label: 'Ficha', bg: '#10B981', text: '#0A0A0C' },
};

export function PerfilView({
  user,
  visitedUsername,
  cloudProfiles = [],
  initialTab,
  collections,
  wishlistItems,
  posts,
  historyEntries,
  trashedWishlistItems,
  trashedFeedPosts,
  creators,
  followedYoutuberIds,
  catalog,
  boxNerdSlots,
  boxInterestLikes,
  showcaseLikes,
  joinedFandomGroupsCount = 0,
  myGroupPostsCount = 0,
  myOrdersCount = 0,
  myReviewsCount = 0,
  onToggleBoxInterestLike,
  onToggleShowcaseLike,
  onSaveEntertainmentToWishlist,
  onUpdateWishlistItem,
  onDeleteWishlistItem,
  onRestoreTrashedItem,
  onPermanentDeleteTrashedItem,
  onRestoreTrashedPost,
  onPermanentDeleteTrashedPost,
  onEmptySocialTrash,
  onOpenFandomPartner,
  onToggleFollowCreator,
  onToggleFollowYoutuber,
  onToggleVisibility,
  onChangeCover,
  onOpenEditProfile,
  onOpenAccountSettings,
  onOpenReportProfile,
  onOpenCouponWallet,
  onReturnToOwnProfile,
  onOpenUserProfile,
  onNavigate,
  onStartLiveReels,
}: PerfilViewProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>(
    initialTab || 'boxnerd'
  );
  const [showCoverPicker, setShowCoverPicker] = useState(false);

  const isVisitingOther = Boolean(
    visitedUsername && visitedUsername !== user.username
  );
  const visitedCloudProfile = isVisitingOther
    ? cloudProfiles.find((p) => p.username === visitedUsername)
    : undefined;
  const visitedCreator = isVisitingOther
    ? creators.find((c) => c.username === visitedUsername)
    : undefined;
  const visitedBox = isVisitingOther
    ? COMMUNITY_BOXNERDS.find((b) => b.username === visitedUsername)
    : undefined;

  const visitedItemIds =
    visitedCloudProfile?.boxNerdSlots ||
    visitedBox?.itemIds ||
    (visitedUsername ? DEFAULT_CREATOR_BOX_ITEMS[visitedUsername] || [] : []);

  const activeSlots: (string | null)[] = isVisitingOther
    ? Array.from({ length: 16 }, (_, idx) => visitedItemIds[idx] || null)
    : boxNerdSlots;

  const firstFilledIdx = activeSlots.findIndex(Boolean);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number>(
    firstFilledIdx >= 0 ? firstFilledIdx : 0
  );

  useEffect(() => {
    const idx = activeSlots.findIndex(Boolean);
    setSelectedSlotIdx(idx >= 0 ? idx : 0);
    setActiveTab(visitedUsername ? 'boxnerd' : initialTab || 'boxnerd');
    setShowCoverPicker(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visitedUsername, initialTab]);

  const filledCount = activeSlots.filter(Boolean).length;
  const selectedSlotItemId = activeSlots[selectedSlotIdx] || null;
  const selectedInterest = selectedSlotItemId
    ? catalog.find((c) => c.id === selectedSlotItemId) || null
    : null;
  const selectedInterestLikes = selectedInterest
    ? boxInterestLikes[selectedInterest.id] || { count: 0, liked: false }
    : { count: 0, liked: false };
  const isSelectedInterestInWishlist = selectedInterest
    ? wishlistItems.some((w) => w.title === selectedInterest.title)
    : false;
  const totalInterestLikes = activeSlots.reduce((sum, itemId) => {
    if (!itemId) return sum;
    return sum + (boxInterestLikes[itemId]?.count || 0);
  }, 0);

  const profileDisplayName = isVisitingOther
    ? visitedCloudProfile?.displayName ||
      visitedCreator?.displayName ||
      visitedBox?.displayName ||
      visitedUsername ||
      'Colecionador'
    : user.displayName;
  const profileUsername = isVisitingOther
    ? visitedCloudProfile?.username ||
      visitedCreator?.username ||
      visitedBox?.username ||
      visitedUsername ||
      ''
    : user.username;
  const profileInitials = isVisitingOther
    ? visitedCloudProfile?.initials ||
      visitedCreator?.initials ||
      visitedBox?.initials ||
      profileDisplayName.slice(0, 2).toUpperCase()
    : user.initials;
  const profileBadge: ArcadeBadgeType = isVisitingOther
    ? visitedCloudProfile?.badge ||
      visitedCreator?.badge ||
      visitedBox?.badge ||
      'destaque'
    : user.badge;
  const profileBadgeMeta = BADGE_LABEL_MAP[profileBadge];
  const profileLevel = isVisitingOther
    ? visitedCloudProfile?.level ||
      visitedBox?.level ||
      (visitedCreator ? 12 : 10)
    : user.level;
  const profileTitle = isVisitingOther
    ? visitedCloudProfile?.title ||
      visitedBox?.title ||
      visitedCreator?.roleLabel ||
      'Colecionador Verificado'
    : user.title;
  const profileLocation = isVisitingOther
    ? visitedCloudProfile?.location || 'Brasil · Rede FN42'
    : user.location;
  const profileAccountType = isVisitingOther
    ? visitedCloudProfile?.accountType ||
      visitedCreator?.roleLabel ||
      'Colecionador'
    : user.accountType;
  const profileBio = isVisitingOther
    ? visitedCloudProfile?.bio ||
      visitedCreator?.bio ||
      'Vitrine pública de interesses e coleções na rede Ficha Nerd 42.'
    : user.bio;
  const profileCover = isVisitingOther
    ? visitedCloudProfile?.coverImage ||
      (profileUsername === 'marca_verificada'
        ? ASSETS.streetwear
        : profileUsername === 'ana_otaku'
        ? ASSETS.manga
        : profileUsername === 'moderador_01'
        ? ASSETS.rpg
        : ASSETS.mecha)
    : user.coverImage;

  const xpMissing = Math.max(0, user.xpNext - user.xp);
  const xpPercent = Math.min(100, Math.round((user.xp / user.xpNext) * 100));

  const profilePosts = posts.filter((p) => p.authorUsername === profileUsername);
  const profileWishlistItems = isVisitingOther
    ? wishlistItems.filter(
        (w) =>
          w.authorOrStore.includes(profileUsername) ||
          w.authorOrStore === profileDisplayName
      )
    : wishlistItems;

  const followedCreators = creators.filter((c) => c.following);
  const followedYoutubers = PARTNER_YOUTUBERS.filter((yt) =>
    followedYoutuberIds.includes(yt.id)
  );
  const followingTotal = followedCreators.length + followedYoutubers.length;
  const followersTotal = isVisitingOther
    ? visitedCloudProfile?.followersCount ?? visitedCreator?.followersCount ?? 0
    : cloudProfiles.find((p) => p.username === user.username)?.followersCount ?? 0;

  const fandomCommunityPoints = Math.min(
    200,
    joinedFandomGroupsCount * 35 +
      followingTotal * 20 +
      (profilePosts.length + myGroupPostsCount) * 25
  );
  const nextBoxMilestone = [4, 8, 12, 16].find((m) => filledCount < m);
  const coinsToDiscount = Math.max(0, 100 - user.coins);
  const vipPoints = myOrdersCount * 50 + myReviewsCount * 25;
  const vipTierLabel =
    vipPoints >= 200
      ? 'VIP Ouro'
      : vipPoints >= 100
      ? 'Prata'
      : vipPoints >= 50
      ? 'Bronze'
      : 'Iniciante';

  const progressBars: {
    label: string;
    valueText: string;
    hint: string;
    pct: number;
    color: string;
    onClick?: () => void;
  }[] = isVisitingOther
    ? [
        {
          label: 'EXP Geral',
          valueText: `${profileLevel * 120} / ${profileLevel * 150}`,
          hint: `Nível ${profileLevel}`,
          pct: 80,
          color: '#EF4444',
        },
        {
          label: 'BoxNerd & Interesses',
          valueText: `${filledCount} / 16`,
          hint: `${totalInterestLikes} curtidas`,
          pct: Math.min(100, Math.round((filledCount / 16) * 100)),
          color: '#10B981',
        },
        {
          label: 'Fandoms & Comunidade',
          valueText: `${Math.min(200, filledCount * 36)} / 200`,
          hint: 'Fandoms & Guias',
          pct: Math.min(100, Math.round(((filledCount * 36) / 200) * 100)),
          color: '#F59E0B',
        },
        {
          label: 'Moedas FN42 & Cupons',
          valueText: `${profileLevel * 25} Moedas FN42`,
          hint: 'XP ↔ Moedas & Cupons',
          pct: Math.min(100, Math.round(((profileLevel * 25) / 100) * 100)),
          color: '#7C3AED',
        },
        {
          label: 'Compras, Reviews & VIP',
          valueText: `Colecionador Nv.${profileLevel}`,
          hint: 'Loja Oficial & Avaliações',
          pct: Math.min(100, profileLevel * 10),
          color: '#06B6D4',
        },
      ]
    : [
        {
          label: `EXP Geral · Nível ${user.level}`,
          valueText: `${user.xp} / ${user.xpNext} XP`,
          hint:
            user.level < 2 && user.xp < 180
              ? `Faltam ${180 - user.xp} XP p/ liberar Novos Cupons`
              : `Faltam ${xpMissing} XP p/ Nv.${user.level + 1}`,
          pct: xpPercent,
          color: '#EF4444',
          onClick: () => onNavigate('feed'),
        },
        {
          label: 'BoxNerd & Curadoria',
          valueText: `${filledCount} / ${user.boxSlotsMax}`,
          hint: nextBoxMilestone
            ? `Meta ${nextBoxMilestone}/16 → +20 XP e +25 Moedas`
            : `Completa · ${wishlistItems.length} curtidas`,
          pct: Math.min(
            100,
            Math.round((filledCount / user.boxSlotsMax) * 100)
          ),
          color: '#10B981',
          onClick: () => onNavigate('entretenimento'),
        },
        {
          label: 'Fandoms & Comunidade',
          valueText: `${fandomCommunityPoints} / 200 pts`,
          hint: `${joinedFandomGroupsCount} grupos · ${followingTotal} seguindo · ${profilePosts.length + myGroupPostsCount} posts`,
          pct: Math.min(100, Math.round((fandomCommunityPoints / 200) * 100)),
          color: '#F59E0B',
          onClick: () => onNavigate('fandoms'),
        },
        {
          label: 'Moedas FN42 & Descontos',
          valueText: `${user.coins} / 100 Moedas`,
          hint:
            coinsToDiscount === 0
              ? 'Pronto! Vale -R$ 15,00 no Carrinho'
              : `Faltam ${coinsToDiscount} Moedas p/ -R$ 15,00 (40 = Frete)`,
          pct: Math.min(100, Math.round((user.coins / 100) * 100)),
          color: '#7C3AED',
          onClick: onOpenCouponWallet,
        },
        {
          label: 'Compras, Reviews & VIP',
          valueText: `${vipTierLabel} · ${vipPoints} / 200 pts`,
          hint: `${myOrdersCount} pedidos · ${myReviewsCount} avaliações (+15 Moedas/review)`,
          pct: Math.min(100, Math.round((vipPoints / 200) * 100)),
          color: '#06B6D4',
          onClick: () => onNavigate('lojas'),
        },
      ];

  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      {isVisitingOther && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-neutral-200 rounded-xl px-4 py-3">
          <div className="flex items-center gap-2 text-xs text-neutral-600">
            <span className="font-semibold text-neutral-950">
              Visitando perfil:
            </span>
            <span className="font-mono text-neutral-700">@{profileUsername}</span>
          </div>
          <button
            type="button"
            onClick={onReturnToOwnProfile}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold hover:bg-neutral-800 transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar ao meu perfil</span>
          </button>
        </div>
      )}

      {/* Main Profile Card */}
      <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        {/* Cover Banner */}
        <div className="relative h-48 sm:h-56 bg-gradient-to-b from-neutral-300 to-neutral-500 overflow-hidden">
          {profileCover && (
            <SafeImage
              src={profileCover}
              alt={`Capa do perfil de ${profileDisplayName}`}
              className="w-full h-full object-cover"
              fallbackLabel={`Capa de ${profileDisplayName}`}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

          {!isVisitingOther && (
            <>
              <button
                onClick={() => setShowCoverPicker((v) => !v)}
                className="absolute top-4 right-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A0A0C]/85 text-white text-xs font-semibold hover:bg-[#0A0A0C] transition-colors backdrop-blur-sm"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Enviar capa</span>
              </button>

              {showCoverPicker && (
                <div className="absolute top-14 right-4 z-20 bg-white border border-neutral-200 rounded-xl p-2 shadow-lg space-y-1 min-w-[190px]">
                  {COVER_OPTIONS.map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => {
                        onChangeCover(opt.url);
                        setShowCoverPicker(false);
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Avatar + Identity */}
        <div className="px-5 sm:px-6 pb-6">
          <div className="-mt-12 relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
            <div className="w-24 h-24 rounded-xl overflow-hidden border-4 border-white shadow-md bg-[#0A0A0C] flex flex-col justify-between shrink-0">
              <div className="flex-1 flex items-center justify-center font-display text-2xl font-extrabold text-white">
                {profileInitials}
              </div>
              <div
                className="text-[11px] font-semibold py-1 text-center leading-none"
                style={{
                  backgroundColor: profileBadgeMeta.bg,
                  color: profileBadgeMeta.text,
                }}
              >
                {profileBadgeMeta.label}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isVisitingOther ? (
                <>
                  {visitedCreator && (
                    <button
                      type="button"
                      onClick={() => onToggleFollowCreator(visitedCreator.id)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        visitedCreator.following
                          ? 'bg-[#65FF00] text-[#0A0A0C]'
                          : 'bg-[#0A0A0C] text-white hover:bg-neutral-800'
                      }`}
                    >
                      {visitedCreator.following ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Seguindo</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Seguir perfil</span>
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onNavigate('entretenimento')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-neutral-200 text-xs font-semibold text-neutral-800 hover:border-neutral-400 transition-colors whitespace-nowrap"
                  >
                    <Puzzle className="w-3.5 h-3.5" />
                    <span>Ver BoxNerd Geral</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onOpenReportProfile(profileUsername, profileDisplayName)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors whitespace-nowrap"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Denunciar / Bloquear</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={onToggleVisibility}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-neutral-200 text-xs font-semibold text-neutral-800 hover:border-neutral-400 transition-colors whitespace-nowrap"
                  >
                    {user.visibility === 'Público' ? (
                      <Globe className="w-3.5 h-3.5 text-[#10B981]" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-neutral-600" />
                    )}
                    <span>{user.visibility}</span>
                  </button>

                  <button
                    onClick={onOpenEditProfile}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-neutral-200 text-xs font-semibold text-neutral-800 hover:border-neutral-400 transition-colors whitespace-nowrap"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Editar perfil</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenAccountSettings}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-neutral-200 text-xs font-semibold text-neutral-800 hover:border-neutral-400 transition-colors whitespace-nowrap"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Conta & Privacidade</span>
                  </button>

                  <button
                    onClick={() => onNavigate('entretenimento')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold hover:bg-neutral-800 transition-colors whitespace-nowrap"
                  >
                    <Puzzle className="w-3.5 h-3.5" />
                    <span>Ficha de Interesses</span>
                  </button>

                  {onStartLiveReels && (
                    <button
                      type="button"
                      onClick={onStartLiveReels}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#65FF00] text-[#0A0A0C] text-xs font-bold hover:bg-[#5CE600] transition-colors whitespace-nowrap"
                    >
                      <Radio className="w-3.5 h-3.5" />
                      <span>Iniciar Live / Reel</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          <h1 className="font-display text-2xl font-extrabold text-neutral-950 tracking-tight">
            {profileDisplayName}
          </h1>

          {/* Unboxed Metadata per zero-pill discipline */}
          <p className="text-xs sm:text-sm text-neutral-500 mt-1">
            @{profileUsername}
            <span aria-hidden="true"> · </span>
            Nível {profileLevel}
            <span aria-hidden="true"> · </span>
            {profileTitle}
            <span aria-hidden="true"> · </span>
            {profileLocation}
            <span aria-hidden="true"> · </span>
            {profileAccountType}
          </p>

          <p className="text-sm text-neutral-700 mt-3 max-w-2xl leading-relaxed">
            {profileBio}
          </p>

          {/* Seguir / Seguidores Card */}
          <div className="mt-5 p-4 rounded-xl bg-white border border-neutral-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
                {!isVisitingOther && (
                  <>
                    <span className="inline-flex items-center gap-1.5 font-bold text-neutral-950">
                      <Users className="w-3.5 h-3.5 text-[#10B981]" />
                      Seguindo: {followingTotal}
                    </span>
                    <span className="text-neutral-300">|</span>
                  </>
                )}
                <span className="inline-flex items-center gap-1.5 font-bold text-neutral-950">
                  {isVisitingOther && (
                    <Users className="w-3.5 h-3.5 text-[#10B981]" />
                  )}
                  Seguidores: {followersTotal.toLocaleString('pt-BR')}
                </span>
                {isVisitingOther && (
                  <>
                    <span className="text-neutral-300">|</span>
                    <span className="font-bold text-neutral-950">
                      {filledCount}/16 na BoxNerd
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => onNavigate('fandoms')}
                className="text-xs font-semibold text-neutral-900 underline underline-offset-2 hover:text-neutral-600"
              >
                {isVisitingOther ? 'Explorar Fandoms' : 'Gerenciar em Fandoms'}
              </button>
            </div>

            {!isVisitingOther ? (
              followingTotal === 0 ? (
                <p className="text-xs text-neutral-500">
                  Você ainda não segue contas ou fandoms. Explore a aba Fandoms para seguir criadores e canais.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {followedCreators.map((creator) => (
                    <div
                      key={creator.id}
                      className="inline-flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-lg bg-neutral-50 border border-neutral-200 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenUserProfile(creator.username)}
                        className="inline-flex items-center gap-2 hover:underline text-left"
                        title={`Visitar perfil de ${creator.displayName}`}
                      >
                        <ArcadeAvatar
                          initials={creator.initials}
                          badge={creator.badge}
                          size="mini"
                        />
                        <span className="font-semibold text-neutral-900">
                          @{creator.username}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFollowCreator(creator.id)}
                        className="text-[11px] font-semibold text-neutral-500 hover:text-red-600 ml-1"
                      >
                        Seguindo
                      </button>
                    </div>
                  ))}

                  {followedYoutubers.map((yt) => (
                    <div
                      key={yt.id}
                      className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-emerald-50/60 border border-emerald-200 text-xs"
                    >
                      <Tv className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                      <span className="font-semibold text-neutral-900">
                        {yt.fandom}
                      </span>
                      <span className="text-[11px] text-neutral-500 font-mono">
                        ({yt.handle})
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleFollowYoutuber(yt.id)}
                        className="text-[11px] font-semibold text-neutral-600 hover:text-red-600 ml-1"
                      >
                        Seguindo
                      </button>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <p className="text-xs text-neutral-500">
                Clique nos círculos da BoxNerd abaixo para inspecionar os interesses de {profileDisplayName} e enviar likes positivos.
              </p>
            )}
          </div>

          {/* 5 Colored Game-Economy Progress Bars */}
          <div className="mt-4 p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-3">
            {!isVisitingOther && (
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-neutral-200/70">
                <span className="text-[11px] font-mono uppercase tracking-wider font-bold text-neutral-700">
                  Progressão & Economia Gamer FN42
                </span>
                <span className="text-[11px] text-neutral-500">
                  Clique em qualquer barra para ganhar XP, Moedas e Descontos
                </span>
              </div>
            )}

            {progressBars.map((bar) => (
              <div
                key={bar.label}
                onClick={bar.onClick}
                role={bar.onClick ? 'button' : undefined}
                tabIndex={bar.onClick ? 0 : undefined}
                onKeyDown={
                  bar.onClick
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          bar.onClick?.();
                        }
                      }
                    : undefined
                }
                className={`space-y-1 rounded-lg transition-colors ${
                  bar.onClick
                    ? 'cursor-pointer hover:bg-white p-1.5 -mx-1.5'
                    : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
                  <span className="inline-flex items-center gap-1.5 font-bold text-neutral-950">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: bar.color }}
                    />
                    {bar.label}: {bar.valueText}
                  </span>
                  <span className="text-neutral-600">{bar.hint}</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-neutral-200 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${bar.pct}%`, backgroundColor: bar.color }}
                  />
                </div>
              </div>
            ))}

            {!isVisitingOther && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-200/70">
                <p className="text-xs text-neutral-600 inline-flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                  <span>
                    {user.coins} Moedas FN42 · {user.unlockedCouponIds.length} cupons pagos liberados · {myOrdersCount} pedidos · {myReviewsCount} reviews
                  </span>
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={onOpenCouponWallet}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-950 underline underline-offset-2 hover:text-neutral-600 whitespace-nowrap"
                  >
                    <Ticket className="w-3.5 h-3.5" />
                    <span>Cupons & Moedas</span>
                  </button>
                  <button
                    onClick={() => onNavigate('lojas')}
                    className="text-xs font-semibold text-neutral-950 underline underline-offset-2 hover:text-neutral-600 whitespace-nowrap"
                  >
                    Ir às Lojas
                  </button>
                  <button
                    onClick={() => onNavigate('entretenimento')}
                    className="text-xs font-semibold text-neutral-950 underline underline-offset-2 hover:text-neutral-600 whitespace-nowrap"
                  >
                    Abrir BoxNerd
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Profile Content Tabs */}
      <div
        className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-neutral-200 rounded-xl"
        role="tablist"
      >
        {(
          [
            {
              id: 'boxnerd',
              label: `BoxNerd (${filledCount}/16)`,
            },
            {
              id: 'curtidas',
              label: `Curtidas (${profileWishlistItems.length})`,
            },
            {
              id: 'publicacoes',
              label: `Publicações (${profilePosts.length})`,
            },
            ...(!isVisitingOther
              ? [
                  {
                    id: 'historico' as const,
                    label: `Histórico & Lixeira (${
                      historyEntries.length +
                      trashedWishlistItems.length +
                      trashedFeedPosts.length
                    })`,
                  },
                ]
              : []),
          ] as { id: ProfileTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-[#0A0A0C] text-[#65FF00]'
                : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'boxnerd' && (
        <section
          aria-label="Ficha de Interesses na BoxNerd"
          className="bg-white border border-neutral-200 rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#10B981] shrink-0" />
                <h2 className="font-display text-base sm:text-lg font-extrabold text-neutral-950">
                  {isVisitingOther
                    ? `BoxNerd de Interesses de ${profileDisplayName}`
                    : 'Sua BoxNerd de Interesses'}
                </h2>
                <span className="font-mono text-xs text-neutral-500 tabular-nums">
                  · {filledCount} / 16
                </span>
              </div>
              <p className="text-xs text-neutral-500 mt-0.5">
                {isVisitingOther
                  ? `Explore a ficha de interesses de @${profileUsername} e deixe um like positivo.`
                  : 'Vitrine pública para visitantes conhecerem sua ficha de interesses e deixarem um like positivo.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onToggleShowcaseLike}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap ${
                  showcaseLikes.liked
                    ? 'bg-[#10B981] text-white border-[#10B981]'
                    : 'bg-neutral-50 text-neutral-900 border-neutral-200 hover:border-neutral-400'
                }`}
              >
                <ThumbsUp className="w-3.5 h-3.5" />
                <span className="font-mono tabular-nums">
                  {showcaseLikes.liked ? 'Like Positivo' : 'Curtir BoxNerd'} ({showcaseLikes.count})
                </span>
              </button>

              {!isVisitingOther && (
                <button
                  type="button"
                  onClick={() => onNavigate('entretenimento')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-neutral-200 text-xs font-semibold text-neutral-800 hover:border-neutral-400 transition-colors whitespace-nowrap"
                >
                  <Puzzle className="w-3.5 h-3.5" />
                  <span>Editar na Ficha</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start">
            {/* 16 Circular Slots (White Palette) */}
            <div className="space-y-4">
              <div className="grid grid-cols-8 gap-2.5 sm:gap-3 max-w-xl">
                {activeSlots.map((itemId, idx) => {
                  const slotItem = itemId
                    ? catalog.find((c) => c.id === itemId)
                    : undefined;
                  const isSlotSelected = selectedSlotIdx === idx;
                  const itemLike = slotItem ? boxInterestLikes[slotItem.id] : undefined;

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedSlotIdx(idx)}
                      aria-label={
                        slotItem
                          ? `Interesse ${idx + 1}: ${slotItem.title}`
                          : `Espaço ${idx + 1} vazio`
                      }
                      className={`relative aspect-square w-full rounded-full flex items-center justify-center transition-transform focus:outline-none ${
                        slotItem
                          ? 'text-white font-display font-extrabold text-sm sm:text-base shadow-sm hover:scale-105 border-2'
                          : 'border border-dashed border-neutral-300 bg-neutral-50 hover:border-neutral-400'
                      } ${
                        isSlotSelected
                          ? 'border-[#0A0A0C] ring-2 ring-[#0A0A0C]/20'
                          : slotItem
                          ? 'border-white'
                          : ''
                      }`}
                      style={
                        slotItem
                          ? {
                              background: `linear-gradient(145deg, ${slotItem.gradientFrom}, ${slotItem.gradientTo})`,
                            }
                          : undefined
                      }
                    >
                      {slotItem ? (
                        slotItem.image ? (
                          <SafeImage
                            src={slotItem.image}
                            alt={slotItem.title}
                            className="w-full h-full object-cover rounded-full"
                            fallbackLabel={slotItem.monogram}
                          />
                        ) : (
                          slotItem.monogram
                        )
                      ) : (
                        ''
                      )}
                      {slotItem && itemLike?.liked && (
                        <span
                          className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#10B981] text-white border border-white flex items-center justify-center"
                          title="Like positivo enviado"
                        >
                          <ThumbsUp className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-100 text-xs text-neutral-500">
                <span className="font-mono tabular-nums">
                  {totalInterestLikes} likes positivos nos interesses equipados
                </span>
                <span>Clique em um círculo para inspecionar e curtir</span>
              </div>
            </div>

            {/* Right White Inspector Panel (DESCRIÇÃO) */}
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 font-semibold">
                  Descrição do Interesse
                </span>
                <span className="text-[11px] font-mono text-neutral-700 font-bold tabular-nums">
                  Espaço #{selectedSlotIdx + 1}
                </span>
              </div>

              {selectedInterest ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-lg flex items-center justify-center font-display text-lg font-extrabold text-white shrink-0 border border-neutral-200 overflow-hidden"
                      style={{
                        background: `linear-gradient(145deg, ${selectedInterest.gradientFrom}, ${selectedInterest.gradientTo})`,
                      }}
                    >
                      {selectedInterest.image ? (
                        <SafeImage
                          src={selectedInterest.image}
                          alt={selectedInterest.title}
                          className="w-full h-full object-cover"
                          fallbackLabel={selectedInterest.monogram}
                        />
                      ) : (
                        selectedInterest.monogram
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold text-neutral-950 truncate">
                        {selectedInterest.title}
                      </h3>
                      <p className="text-[11px] text-neutral-500 truncate">
                        {selectedInterest.fandom} · {selectedInterest.edition}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-neutral-600 leading-relaxed">
                    {selectedInterest.description}
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-neutral-200/80 text-xs">
                    <span className="text-neutral-500">{selectedInterest.genre}</span>
                    <span className="font-mono font-semibold text-neutral-700 truncate">
                      {selectedInterest.edition}
                    </span>
                  </div>

                  {selectedInterest.fandomChannel && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenFandomPartner(
                          selectedInterest.fandomChannel!.fandomLabel
                        )
                      }
                      className="w-full p-2.5 rounded-lg bg-white border border-neutral-200 hover:border-neutral-400 transition-colors flex items-center justify-between gap-2 text-left group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-7 h-7 rounded-md bg-emerald-50 text-[#10B981] flex items-center justify-center shrink-0">
                          <Tv className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-neutral-950 truncate">
                            {selectedInterest.fandomChannel.fandomLabel}
                          </p>
                          <p className="text-[10px] text-neutral-500 truncate">
                            Canal de Fandom: {selectedInterest.fandomChannel.youtuberName} ({selectedInterest.fandomChannel.youtuberHandle})
                          </p>
                        </div>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-neutral-400 group-hover:text-neutral-900 shrink-0" />
                    </button>
                  )}

                  <div className="pt-1">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onToggleBoxInterestLike(
                            selectedInterest.id,
                            selectedInterest.title
                          )
                        }
                        className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                          selectedInterestLikes.liked
                            ? 'bg-[#10B981] text-white'
                            : 'bg-[#0A0A0C] text-[#65FF00] hover:bg-neutral-800'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span className="font-mono tabular-nums">
                          {selectedInterestLikes.liked ? 'Positivo' : 'Like'} ({selectedInterestLikes.count})
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onSaveEntertainmentToWishlist(
                            selectedInterest,
                            collections[0]?.id || ''
                          )
                        }
                        className={`py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                          isSelectedInterestInWishlist
                            ? 'bg-[#65FF00] text-[#0A0A0C]'
                            : 'bg-white border border-neutral-200 text-neutral-800 hover:border-neutral-400'
                        }`}
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>
                          {isSelectedInterestInWishlist ? 'Na Wishlist' : 'Wishlist'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 py-2">
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    {isVisitingOther
                      ? `Espaço #${selectedSlotIdx + 1} está vazio na vitrine de @${profileUsername}.`
                      : `Espaço #${selectedSlotIdx + 1} está vazio. Equipe novos itens na Ficha de Interesses para mostrar aos visitantes.`}
                  </p>
                  {!isVisitingOther && (
                    <button
                      type="button"
                      onClick={() => onNavigate('entretenimento')}
                      className="px-3.5 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold hover:bg-neutral-800 transition-colors"
                    >
                      Abrir Ficha de Interesses
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {activeTab === 'curtidas' && (
        <div className="bg-white border border-neutral-200 rounded-xl divide-y divide-neutral-100">
          {profileWishlistItems.length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-500">
              {isVisitingOther
                ? `@${profileUsername} ainda não tem curtidas públicas listadas.`
                : 'Você ainda não curtiu nenhum item no feed ou nas lojas.'}
            </div>
          ) : (
            profileWishlistItems.map((item) => (
              <div
                key={item.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-14 h-12 rounded-lg overflow-hidden bg-neutral-100 shrink-0">
                    <SafeImage
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover"
                      fallbackLabel={item.title}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-neutral-950 truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-neutral-500 truncate">
                      {item.authorOrStore} · {item.category} · {item.likedAt}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {!isVisitingOther ? (
                    <>
                      {(
                        [
                          { id: 'alta', label: 'Urgente' },
                          { id: 'media', label: 'Na Mira' },
                          { id: 'adquirido', label: 'Adquirido' },
                        ] as { id: WishlistPriority; label: string }[]
                      ).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            onUpdateWishlistItem(item.id, { priority: p.id })
                          }
                          className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap ${
                            item.priority === p.id
                              ? 'bg-[#0A0A0C] text-[#65FF00]'
                              : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => onDeleteWishlistItem(item.id)}
                        title="Mover item para a Lixeira"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 bg-red-50 text-red-700 text-[11px] font-semibold hover:bg-red-100 transition-colors whitespace-nowrap"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Lixeira</span>
                      </button>
                    </>
                  ) : (
                    <span className="px-2.5 py-1 rounded bg-neutral-100 text-neutral-800 text-[11px] font-semibold shrink-0">
                      {item.priority === 'alta'
                        ? 'Desejo Urgente'
                        : item.priority === 'adquirido'
                          ? 'Adquirido'
                          : 'Na Mira'}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'publicacoes' && (
        <div className="space-y-4">
          {profilePosts.length === 0 ? (
            <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-neutral-900">
                {isVisitingOther
                  ? `@${profileUsername} ainda não tem publicações.`
                  : 'Nenhuma publicação sua ainda'}
              </p>
              {!isVisitingOther && (
                <button
                  onClick={() => onNavigate('feed')}
                  className="px-4 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold"
                >
                  Criar primeira publicação no Feed
                </button>
              )}
            </div>
          ) : (
            profilePosts.map((post) => (
              <div
                key={post.id}
                className="bg-white border border-neutral-200 rounded-xl p-5 space-y-2"
              >
                <div className="flex items-center gap-3">
                  <ArcadeAvatar
                    initials={profileInitials}
                    badge={profileBadge}
                    size="mini"
                  />
                  <div>
                    <p className="text-xs font-bold text-neutral-950">
                      {profileDisplayName}
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      {post.createdAt} · {post.category}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-neutral-800">{post.content}</p>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'historico' && !isVisitingOther && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Histórico Social */}
          <section className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div>
                <h2 className="font-display text-base font-extrabold text-neutral-950 flex items-center gap-2">
                  <History className="w-4 h-4 text-[#10B981]" />
                  <span>Histórico de Atividades ({historyEntries.length})</span>
                </h2>
                <p className="text-xs text-neutral-500">
                  Registro recente de curtidas, publicações e alterações.
                </p>
              </div>
            </div>

            {historyEntries.length === 0 ? (
              <p className="text-xs text-neutral-500 py-6 text-center">
                Nenhuma movimentação registrada ainda nesta sessão.
              </p>
            ) : (
              <div className="divide-y divide-neutral-100 max-h-[420px] overflow-y-auto">
                {historyEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-neutral-900 truncate">
                        {entry.actionLabel}
                      </p>
                      <p className="text-neutral-500 truncate">
                        {entry.targetTitle}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-neutral-400 shrink-0">
                      {entry.createdAt}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Lixeira Social (Wishlist + Publicações) */}
          <section className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
              <div>
                <h2 className="font-display text-base font-extrabold text-neutral-950 flex items-center gap-2">
                  <Trash2 className="w-4 h-4 text-red-600" />
                  <span>
                    Lixeira Social (
                    {trashedWishlistItems.length + trashedFeedPosts.length})
                  </span>
                </h2>
                <p className="text-xs text-neutral-500">
                  Restaure itens curtidos ou publicações removidas, ou apague definitivamente.
                </p>
              </div>
              {trashedWishlistItems.length + trashedFeedPosts.length > 0 && (
                <button
                  type="button"
                  onClick={onEmptySocialTrash}
                  className="px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 transition-colors"
                >
                  Esvaziar lixeira
                </button>
              )}
            </div>

            {trashedWishlistItems.length === 0 &&
            trashedFeedPosts.length === 0 ? (
              <p className="text-xs text-neutral-500 py-6 text-center">
                A lixeira social está vazia.
              </p>
            ) : (
              <div className="space-y-3 max-h-[420px] overflow-y-auto">
                {trashedWishlistItems.map(({ item, deletedAt }) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-lg bg-neutral-50 border border-neutral-200 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-neutral-950 truncate">
                        Desejo: {item.title}
                      </p>
                      <p className="text-[11px] text-neutral-500 truncate">
                        {item.category} · Apagado em {deletedAt}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onRestoreTrashedItem(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0A0A0C] text-[#65FF00] text-[11px] font-semibold"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Restaurar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onPermanentDeleteTrashedItem(item.id)}
                        className="px-2 py-1 rounded bg-white border border-red-200 text-red-700 text-[11px] font-semibold hover:bg-red-50"
                      >
                        Excluir
                      </button>
                    </div>
                  </div>
                ))}

                {trashedFeedPosts.map(({ post, deletedAt }) => (
                  <div
                    key={post.id}
                    className="p-3 rounded-lg bg-neutral-50 border border-neutral-200 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-neutral-950 truncate">
                        Publicação: {post.itemTitle || post.content.slice(0, 60)}
                      </p>
                      <p className="text-[11px] text-neutral-500 truncate">
                        {post.category} · Apagada em {deletedAt}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onRestoreTrashedPost(post.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0A0A0C] text-[#65FF00] text-[11px] font-semibold"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Restaurar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onPermanentDeleteTrashedPost(post.id)}
                        className="px-2 py-1 rounded bg-white border border-red-200 text-red-700 text-[11px] font-semibold hover:bg-red-50"
                      >
                        Excluir
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
