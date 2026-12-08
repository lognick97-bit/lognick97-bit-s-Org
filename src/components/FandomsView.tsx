import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Link2,
  Megaphone,
  Plus,
  Trash2,
  Tv,
  Unlink,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { PARTNER_YOUTUBERS } from '../data/seed';
import {
  ArcadeBadgeType,
  CollectionBoard,
  CreatorProfile,
  FandomGroup,
  FandomGroupPost,
  FandomGroupPostType,
  FeedPost,
  UserProfile,
  WishlistItem,
} from '../types';
import { ArcadeAvatar, ArcadeBadgeText } from './ArcadeAvatar';
import { FandomGroupRoom } from './FandomGroupRoom';
import { SafeImage } from './SafeImage';

interface FandomsViewProps {
  user: UserProfile;
  creators: CreatorProfile[];
  posts: FeedPost[];
  fandomGroups: FandomGroup[];
  groupPosts: FandomGroupPost[];
  collections: CollectionBoard[];
  wishlistItems: WishlistItem[];
  currentUsername: string;
  followedYoutuberIds: string[];
  highlightedFandom?: string | null;
  requestedGroupId?: string | null;
  onClearRequestedGroup?: () => void;
  fandomsFilter: 'todos' | 'meus_fandoms';
  onChangeFandomsFilter: (filter: 'todos' | 'meus_fandoms') => void;
  onToggleFollow: (creatorId: string) => void;
  onToggleFollowYoutuber: (ytId: string) => void;
  onToggleJoinFandomGroup: (groupId: string) => void;
  onCreateGroupPost: (payload: {
    groupId: string;
    postType: FandomGroupPostType;
    content: string;
    photoUrl?: string;
    videoUrl?: string;
    videoTitle?: string;
    pollQuestion?: string;
    pollOptions?: string[];
  }) => void;
  onToggleLikeGroupPost: (postId: string) => void;
  onVoteGroupPoll: (postId: string, optionId: string) => void;
  onAddGroupComment: (postId: string, text: string) => void;
  onOpenLinkedCollection: (collectionId: string) => void;
  onUnlinkCollectionFromFandom: (collectionId: string, groupId: string) => void;
  onDeleteCollection: (collectionId: string) => void;
  onDeleteFandomGroup: (groupId: string) => void;
  onLinkCollectionToFandom: (collectionId: string, groupId: string) => void;
  onOpenNewCollection: (groupId?: string) => void;
  onOpenCreateGroup: () => void;
  onInspectPosts: () => void;
  onOpenLojas: () => void;
  onOpenUserProfile: (username: string) => void;
  onOpenReportGroupPost: (post: FandomGroupPost) => void;
}

const MEMBER_BADGE_STRIP: Record<
  ArcadeBadgeType,
  { label: string; bg: string }
> = {
  destaque: { label: 'Destaque', bg: 'bg-[#7C3AED]' },
  patrocinado: { label: 'Patrocinado', bg: 'bg-[#F97316]' },
  oficial: { label: 'Oficial', bg: 'bg-[#EF4444]' },
  equipe: { label: 'Ficha', bg: 'bg-[#10B981]' },
};

export function FandomsView({
  user,
  creators,
  posts,
  fandomGroups,
  groupPosts,
  collections,
  wishlistItems,
  currentUsername,
  followedYoutuberIds,
  highlightedFandom,
  requestedGroupId,
  onClearRequestedGroup,
  fandomsFilter,
  onChangeFandomsFilter,
  onToggleFollow,
  onToggleFollowYoutuber,
  onToggleJoinFandomGroup,
  onCreateGroupPost,
  onToggleLikeGroupPost,
  onVoteGroupPoll,
  onAddGroupComment,
  onOpenLinkedCollection,
  onUnlinkCollectionFromFandom,
  onDeleteCollection,
  onDeleteFandomGroup,
  onLinkCollectionToFandom,
  onOpenNewCollection,
  onOpenCreateGroup,
  onInspectPosts,
  onOpenLojas,
  onOpenUserProfile,
  onOpenReportGroupPost,
}: FandomsViewProps) {
  const carouselRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const [selectedMemberId, setSelectedMemberId] = useState<string>(
    PARTNER_YOUTUBERS[0]?.id || ''
  );
  const [openedChannelId, setOpenedChannelId] = useState<string | null>(null);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [confirmDeleteGroupId, setConfirmDeleteGroupId] = useState<
    string | null
  >(null);
  const [myGroupsScope, setMyGroupsScope] = useState<
    'todos' | 'meus' | 'participo'
  >('todos');
  const [expandedPagesGroupIds, setExpandedPagesGroupIds] = useState<
    Record<string, boolean>
  >({});

  useEffect(() => {
    if (!requestedGroupId) return;
    setActiveGroupId(requestedGroupId);
    onClearRequestedGroup?.();
  }, [requestedGroupId, onClearRequestedGroup]);

  useEffect(() => {
    if (!highlightedFandom) return;
    const matched = PARTNER_YOUTUBERS.find((yt) =>
      yt.fandom.toLowerCase().includes(highlightedFandom.toLowerCase())
    );
    if (matched) {
      setSelectedMemberId(matched.id);
    }
  }, [highlightedFandom]);

  const updateCarouselScrollState = () => {
    const el = carouselRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  useEffect(() => {
    updateCarouselScrollState();
    window.addEventListener('resize', updateCarouselScrollState);
    return () => window.removeEventListener('resize', updateCarouselScrollState);
  }, [creators.length, activeGroupId]);

  const scrollCarousel = (direction: 'left' | 'right') => {
    const el = carouselRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction === 'right' ? 260 : -260,
      behavior: 'smooth',
    });
  };

  const activeGroup = activeGroupId
    ? fandomGroups.find((g) => g.id === activeGroupId) || null
    : null;

  if (activeGroup) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6">
        <FandomGroupRoom
          group={activeGroup}
          user={user}
          posts={groupPosts}
          collections={collections}
          wishlistItems={wishlistItems}
          onBack={() => setActiveGroupId(null)}
          onLeaveGroup={(gId) => {
            if (activeGroup.joined) {
              onToggleJoinFandomGroup(gId);
            }
          }}
          onDeleteGroup={(gId) => {
            onDeleteFandomGroup(gId);
            setActiveGroupId(null);
          }}
          onCreatePost={onCreateGroupPost}
          onToggleLikePost={onToggleLikeGroupPost}
          onVotePoll={onVoteGroupPoll}
          onAddComment={onAddGroupComment}
          onOpenNewCollection={(gId) => onOpenNewCollection(gId)}
          onLinkCollectionToFandom={onLinkCollectionToFandom}
          onOpenLinkedCollection={onOpenLinkedCollection}
          onUnlinkCollectionFromFandom={onUnlinkCollectionFromFandom}
          onDeleteCollection={onDeleteCollection}
          onOpenUserProfile={onOpenUserProfile}
          onOpenLojas={onOpenLojas}
          onOpenReportPost={onOpenReportGroupPost}
        />
      </div>
    );
  }

  const selectedIndex = Math.max(
    0,
    PARTNER_YOUTUBERS.findIndex((yt) => yt.id === selectedMemberId)
  );
  const selectedMember = PARTNER_YOUTUBERS[selectedIndex] || PARTNER_YOUTUBERS[0];

  const isMyCreatedGroup = (g: FandomGroup) =>
    g.ownerUsername === currentUsername;

  const myGroups = fandomGroups.filter(
    (g) =>
      g.joined ||
      isMyCreatedGroup(g) ||
      collections.some((c) => c.fandomGroupId === g.id)
  );
  const myCreatedGroups = myGroups.filter(isMyCreatedGroup);
  const joinedGroups = myGroups.filter((g) => !isMyCreatedGroup(g));

  const displayedGroups =
    fandomsFilter === 'meus_fandoms'
      ? myGroupsScope === 'meus'
        ? myCreatedGroups
        : myGroupsScope === 'participo'
          ? joinedGroups
          : myGroups
      : fandomGroups;

  const displayedCreators =
    fandomsFilter === 'meus_fandoms'
      ? creators.filter((c) => c.following)
      : creators;

  const displayedChannels =
    fandomsFilter === 'meus_fandoms'
      ? PARTNER_YOUTUBERS.filter((yt) => followedYoutuberIds.includes(yt.id))
      : PARTNER_YOUTUBERS;

  const handleEnterGroupRoom = (group: FandomGroup) => {
    if (!group.joined) {
      onToggleJoinFandomGroup(group.id);
    }
    setActiveGroupId(group.id);
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-neutral-200 pb-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-neutral-950">
            {fandomsFilter === 'meus_fandoms'
              ? 'Meus Fandoms & Grupos Curtidos'
              : 'Fandoms & Criadores Arcade'}
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            {fandomsFilter === 'meus_fandoms'
              ? 'Seus grupos, canais de fandom seguidos e coleções conectadas em um só lugar.'
              : 'Perfis verificados, canais de fandom e grupos comunitários da rede Ficha Nerd 42.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div
            className="inline-flex items-center gap-1 p-1 bg-white border border-neutral-200 rounded-lg"
            role="tablist"
            aria-label="Filtrar fandoms"
          >
            <button
              type="button"
              role="tab"
              aria-selected={fandomsFilter === 'todos'}
              onClick={() => onChangeFandomsFilter('todos')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                fandomsFilter === 'todos'
                  ? 'bg-[#0A0A0C] text-[#65FF00]'
                  : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              Todos os Fandoms
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={fandomsFilter === 'meus_fandoms'}
              onClick={() => onChangeFandomsFilter('meus_fandoms')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                fandomsFilter === 'meus_fandoms'
                  ? 'bg-[#0A0A0C] text-[#65FF00]'
                  : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              Meus Fandoms ({myGroups.length})
            </button>
          </div>

          <button
            type="button"
            onClick={onInspectPosts}
            className="px-3.5 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold hover:bg-neutral-800 transition-colors whitespace-nowrap"
          >
            Ver Feed
          </button>
        </div>
      </div>

      {/* 1. Sugestões para seguir enfileiradas (Single Horizontal Scroll Row + Arrow) */}
      <section
        aria-label="Sugestões para seguir"
        className="border-b border-neutral-300 pb-6 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold text-neutral-900">
            {fandomsFilter === 'meus_fandoms'
              ? 'Perfis que você segue'
              : 'Sugestões para seguir'}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollCarousel('left')}
              disabled={!canScrollLeft}
              aria-label="Rolar sugestões para a esquerda"
              className="w-8 h-8 rounded-lg border border-neutral-200 bg-white text-neutral-800 flex items-center justify-center hover:border-neutral-900 disabled:opacity-35 disabled:pointer-events-none transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollCarousel('right')}
              disabled={!canScrollRight}
              aria-label="Rolar sugestões para a direita"
              className="w-8 h-8 rounded-lg border border-neutral-200 bg-white text-neutral-800 flex items-center justify-center hover:border-neutral-900 disabled:opacity-35 disabled:pointer-events-none transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {displayedCreators.length === 0 ? (
          <div className="p-4 rounded-xl bg-white border border-neutral-200 text-xs text-neutral-500">
            {creators.length === 0
              ? 'Nenhum outro perfil na rede ainda — você é o 1º usuário cadastrado!'
              : 'Você ainda não segue nenhum criador. Clique em "Todos os Fandoms" para explorar.'}
          </div>
        ) : (
          <div className="relative flex items-center gap-2">
            <div
              ref={carouselRef}
              onScroll={updateCarouselScrollState}
              className="flex flex-nowrap items-stretch gap-4 overflow-x-auto scroll-smooth pb-1 flex-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {displayedCreators.map((creator) => {
                const creatorPostsCount = posts.filter(
                  (p) => p.authorUsername === creator.username
                ).length;

                return (
                  <div
                    key={creator.id}
                    className="w-[215px] sm:w-[235px] shrink-0 bg-white border border-neutral-200 rounded-xl p-4 flex flex-col justify-between gap-3.5"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => onOpenUserProfile(creator.username)}
                        title={`Visitar perfil de ${creator.displayName}`}
                        className="w-full flex flex-col items-center group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0A0C] rounded-lg p-1 -m-1"
                      >
                        <div className="w-full transition-transform duration-150 group-hover:scale-[1.02]">
                          <ArcadeAvatar
                            initials={creator.initials}
                            badge={creator.badge}
                            size="lg"
                          />
                        </div>

                        <div className="mt-3 text-center w-full">
                          <h3 className="font-display text-sm font-bold text-neutral-950 group-hover:underline truncate">
                            {creator.displayName}
                          </h3>
                          <p className="text-xs text-neutral-500 font-mono truncate">
                            @{creator.username}
                          </p>
                        </div>
                      </button>

                      <p className="text-xs text-neutral-600 text-center mt-2 leading-relaxed line-clamp-2">
                        {creator.bio}
                      </p>
                    </div>

                    <div className="space-y-2.5 pt-2.5 border-t border-neutral-100">
                      <div className="flex items-center justify-between text-[11px] text-neutral-500 font-mono tabular-nums">
                        <span>
                          {creator.followersCount.toLocaleString('pt-BR')} seguidores
                        </span>
                        <span>{creatorPostsCount} posts</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleFollow(creator.id)}
                        className={`w-full py-2 px-3 rounded-lg text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                          creator.following
                            ? 'bg-[#65FF00] text-[#0A0A0C]'
                            : 'bg-[#0A0A0C] text-white hover:bg-neutral-800'
                        }`}
                      >
                        {creator.following ? (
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
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => scrollCarousel('right')}
              aria-label="Avançar fileira de sugestões"
              className="hidden sm:flex w-10 h-10 shrink-0 rounded-full bg-white border border-neutral-300 text-neutral-900 items-center justify-center hover:border-neutral-950 transition-colors shadow-sm"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </section>

      {/* 2. Canais de Fandom & Membros Parceiros — PC ONLY (hidden on mobile per user annotation) */}
      <section
        aria-label="Canais de Fandom e Membros Parceiros"
        className="hidden md:block bg-white border border-neutral-200 rounded-xl p-5 sm:p-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_390px] gap-6 items-start">
          {/* Left: Compact Member Tiles Grid */}
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-base font-bold text-neutral-950 flex items-center gap-2">
                <Tv className="w-4 h-4 text-[#10B981]" />
                <span>Canais de Fandom & Membros Parceiros</span>
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Canais temáticos de fandom ligados às descrições da sua BoxNerd e Ficha de Interesses (não são perfis de usuário, mas seguem igual). Clique em um quadrado para ver a descrição.
              </p>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
              {/* Starter "+" Tile: Create Fandom Group */}
              <button
                type="button"
                onClick={onOpenCreateGroup}
                title="Criar novo grupo de Fandom"
                className="relative aspect-square w-full min-h-[44px] rounded-lg overflow-hidden border-2 border-dashed border-[#7C3AED]/45 hover:border-[#0A0A0C] bg-neutral-50 hover:bg-[#65FF00]/10 flex flex-col justify-between transition-all text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0A0C]"
              >
                <div className="flex-1 w-full flex items-center justify-center">
                  <span className="w-8 h-8 rounded-full border-2 border-[#7C3AED]/50 group-hover:border-[#0A0A0C] group-hover:bg-[#0A0A0C] group-hover:text-[#65FF00] text-[#7C3AED] flex items-center justify-center transition-colors">
                    <Plus className="w-4 h-4" />
                  </span>
                </div>
                <div className="bg-[#0A0A0C] w-full h-3.5 flex items-center justify-center">
                  <span className="text-[7px] font-bold text-[#65FF00] uppercase tracking-tight leading-none truncate px-0.5">
                    Criar Grupo
                  </span>
                </div>
              </button>

              {displayedChannels.map((yt) => {
                const isSelected = selectedMember?.id === yt.id;
                const isSub = followedYoutuberIds.includes(yt.id);
                const strip = MEMBER_BADGE_STRIP[yt.badge];
                const initials =
                  yt.initials || yt.name.slice(0, 2).toUpperCase();

                return (
                  <button
                    key={yt.id}
                    type="button"
                    onClick={() => {
                      if (selectedMember?.id === yt.id) {
                        setOpenedChannelId(yt.id);
                      } else {
                        setSelectedMemberId(yt.id);
                      }
                    }}
                    title={`${yt.name} · ${yt.fandom} (clique para selecionar ou abrir)`}
                    aria-pressed={isSelected}
                    className={`relative aspect-square w-full min-h-[44px] rounded-lg overflow-hidden border bg-white flex flex-col justify-between transition-all text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0A0C] ${
                      isSelected
                        ? 'border-[#0A0A0C] ring-2 ring-[#0A0A0C]/20 shadow-sm scale-[1.03]'
                        : 'border-neutral-200 hover:border-neutral-400'
                    }`}
                  >
                    <div className="flex-1 w-full flex items-center justify-center font-display text-xs sm:text-sm font-extrabold text-neutral-800 tracking-tight relative">
                      <span>{initials}</span>
                      {isSub && (
                        <span
                          className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-[#65FF00] text-[#0A0A0C] flex items-center justify-center"
                          title="Seguindo"
                        >
                          <Check className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>
                    <div
                      className={`${strip.bg} w-full h-3 flex items-center justify-center`}
                    >
                      <span className="text-[7px] font-bold text-white uppercase tracking-tight leading-none truncate px-0.5">
                        {isSelected ? strip.label : ''}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {displayedChannels.length === 0 && (
              <p className="text-xs text-neutral-500 pt-1">
                Você ainda não segue nenhum canal de fandom. Use o botão + acima para criar um grupo ou explore em "Todos os Fandoms".
              </p>
            )}
          </div>

          {/* Right: "Descrição" Inspector Panel (Separated by vertical border on desktop) */}
          <div className="lg:border-l lg:border-neutral-200 lg:pl-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-display font-bold text-neutral-950">
                Descrição
              </span>
              {selectedMember && (
                <span className="text-[11px] font-mono text-neutral-500 truncate">
                  {selectedMember.handle}
                </span>
              )}
            </div>

            {!selectedMember && (
              <div className="p-4 rounded-xl border border-dashed border-neutral-200 bg-neutral-50 text-xs text-neutral-500 leading-relaxed">
                Nenhum canal cadastrado ainda. Use <strong className="text-neutral-900">+ Criar Grupo</strong> ao lado para abrir o primeiro fandom da comunidade.
              </div>
            )}

            {selectedMember && (
              (() => {
                const yt = selectedMember;
                const isSub = followedYoutuberIds.includes(yt.id);
                const initials =
                  yt.initials || yt.name.slice(0, 2).toUpperCase();

                return (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setOpenedChannelId(yt.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setOpenedChannelId(yt.id);
                      }
                    }}
                    title={`Abrir canal ${yt.name}`}
                    className="p-4 rounded-xl border bg-neutral-50 border-[#0A0A0C] hover:bg-neutral-100/80 transition-colors space-y-3 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0A0C]"
                  >
                    <div className="flex items-start gap-3">
                      <div className="shrink-0">
                        <ArcadeAvatar
                          initials={initials}
                          badge={yt.badge}
                          size="md"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold text-neutral-950 truncate hover:underline text-left">
                            {yt.name}
                          </span>
                          <ArcadeBadgeText badge={yt.badge} />
                        </div>
                        <p className="text-[11px] text-neutral-500 font-mono mt-0.5 truncate tabular-nums">
                          {yt.handle} · {yt.subscribers}
                        </p>
                        <p className="text-xs font-semibold text-neutral-800 mt-1 truncate">
                          {yt.fandom}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-neutral-600 leading-relaxed">
                      {yt.topic}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-neutral-200/70">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenedChannelId(yt.id);
                        }}
                        className="text-xs font-semibold text-neutral-900 underline underline-offset-2 hover:text-neutral-600 whitespace-nowrap"
                      >
                        Abrir canal
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFollowYoutuber(yt.id);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          isSub
                            ? 'bg-[#65FF00] text-[#0A0A0C]'
                            : 'bg-[#0A0A0C] text-white hover:bg-neutral-800'
                        }`}
                      >
                        {isSub ? 'Seguindo' : 'Seguir +'}
                      </button>
                    </div>
                  </div>
                );
              })()
            )}

            {/* Espaço para Anúncios */}
            <aside
              aria-label="Espaço para anúncios"
              className="p-4 rounded-xl border border-dashed border-neutral-300 bg-neutral-50/80 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                  <Megaphone className="w-3.5 h-3.5 text-[#F97316]" />
                  <span>Espaço para Anúncios</span>
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F97316]/10 text-[#F97316]">
                  Patrocinado
                </span>
              </div>
              <p className="text-xs font-bold text-neutral-900">
                Vitrine Geek & Lojas Parceiras do Fandom
              </p>
              <p className="text-[11px] text-neutral-600 leading-relaxed">
                Área reservada para campanhas de lojas oficiais, lançamentos e edições especiais ligadas a este universo.
              </p>
              <button
                type="button"
                onClick={onOpenLojas}
                className="w-full py-2 px-3 rounded-lg bg-white border border-neutral-200 hover:border-neutral-900 text-xs font-semibold text-neutral-900 transition-colors"
              >
                Explorar Lojas Parceiras
              </button>
            </aside>
          </div>
        </div>
      </section>

      {/* 3. Grupos de Fandom & Coleções Conectadas (Compact on BOTH Mobile and PC) */}
      <section className="bg-white border border-neutral-200 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-neutral-950 flex items-center gap-2">
              <Users className="w-4 h-4 text-[#10B981]" />
              <span>Grupos de Fandom & Coleções Conectadas</span>
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Clique em Entrar no Grupo para postar fotos, vídeos, enquetes e ver os membros (sem vendas).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {fandomsFilter === 'meus_fandoms' && (
              <div
                className="inline-flex items-center gap-1 p-1 rounded-lg bg-neutral-100 border border-neutral-200"
                role="tablist"
                aria-label="Filtrar seus grupos"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={myGroupsScope === 'todos'}
                  onClick={() => setMyGroupsScope('todos')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    myGroupsScope === 'todos'
                      ? 'bg-[#0A0A0C] text-[#65FF00]'
                      : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  Todos ({myGroups.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={myGroupsScope === 'meus'}
                  onClick={() => setMyGroupsScope('meus')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    myGroupsScope === 'meus'
                      ? 'bg-[#0A0A0C] text-[#65FF00]'
                      : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  Os meus ({myCreatedGroups.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={myGroupsScope === 'participo'}
                  onClick={() => setMyGroupsScope('participo')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    myGroupsScope === 'participo'
                      ? 'bg-[#0A0A0C] text-[#65FF00]'
                      : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  Os que faço parte ({joinedGroups.length})
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onOpenCreateGroup}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold hover:bg-neutral-800 transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Criar Grupo</span>
            </button>
          </div>
        </div>

        {displayedGroups.length === 0 ? (
          <div className="p-6 rounded-xl bg-neutral-50 border border-dashed border-neutral-300 text-center space-y-2.5">
            <p className="text-xs font-semibold text-neutral-800">
              {fandomsFilter === 'meus_fandoms' && myGroupsScope === 'meus'
                ? 'Você ainda não criou nenhum grupo de Fandom próprio.'
                : 'Você ainda não entrou em nenhum grupo de Fandom.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={onOpenCreateGroup}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Criar novo grupo</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeFandomsFilter('todos')}
                className="px-3 py-1.5 rounded-lg bg-white border border-neutral-200 text-neutral-800 text-xs font-semibold hover:border-neutral-900"
              >
                Explorar Todos os Fandoms
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {displayedGroups.map((group) => {
              const isHighlighted =
                highlightedFandom &&
                group.title.toLowerCase().includes(highlightedFandom.toLowerCase());

              const connectedCollections = collections.filter(
                (c) => c.fandomGroupId === group.id
              );
              const communityPages = group.communityPages || [];
              const totalPagesCount =
                connectedCollections.length + communityPages.length;
              const isPagesExpanded = Boolean(expandedPagesGroupIds[group.id]);

              return (
                <div
                  key={group.id}
                  className={`p-3 rounded-xl border space-y-2.5 transition-colors ${
                    isHighlighted
                      ? 'bg-[#65FF00]/10 border-[#0A0A0C]'
                      : 'bg-neutral-50 border-neutral-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleEnterGroupRoom(group)}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-left group"
                    >
                      {group.iconImage && (
                        <div className="w-10 h-10 rounded-lg bg-neutral-950 border border-neutral-200 overflow-hidden shrink-0">
                          <SafeImage
                            src={group.iconImage}
                            alt={group.title}
                            className="w-full h-full object-contain"
                            fallbackLabel={group.title}
                          />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                          <h3 className="font-display text-sm font-bold text-neutral-950 group-hover:underline truncate">
                            {group.title}
                          </h3>
                          {group.badge && <ArcadeBadgeText badge={group.badge} />}
                          {isMyCreatedGroup(group) ? (
                            <span className="px-1.5 py-0.5 rounded bg-[#0A0A0C] text-[#65FF00] text-[9px] font-bold shrink-0">
                              Meu grupo
                            </span>
                          ) : group.joined ? (
                            <span className="px-1.5 py-0.5 rounded bg-neutral-200 text-neutral-700 text-[9px] font-semibold shrink-0">
                              Faço parte
                            </span>
                          ) : null}
                        </div>
                        <p className="text-[11px] text-neutral-500 font-mono tabular-nums truncate">
                          {group.membersCount.toLocaleString('pt-BR')} membros ·{' '}
                          {totalPagesCount}{' '}
                          {totalPagesCount === 1 ? 'coleção' : 'coleções'}
                        </p>
                      </div>
                    </button>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEnterGroupRoom(group)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                          group.joined
                            ? 'bg-[#65FF00] text-[#0A0A0C] hover:bg-[#5be600]'
                            : 'bg-[#0A0A0C] text-white hover:bg-neutral-800'
                        }`}
                      >
                        {group.joined ? 'No Grupo' : 'Entrar no Grupo'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenNewCollection(group.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-neutral-200 hover:border-neutral-900 text-[11px] font-semibold text-neutral-900 transition-colors whitespace-nowrap"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Criar coleção aqui</span>
                      </button>

                      {isMyCreatedGroup(group) && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDeleteGroupId((prev) =>
                              prev === group.id ? null : group.id
                            )
                          }
                          title="Apagar seu grupo"
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-red-50 border border-red-200 hover:bg-red-100 text-[11px] font-semibold text-red-700 whitespace-nowrap"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Apagar</span>
                        </button>
                      )}

                      {totalPagesCount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedPagesGroupIds((prev) => ({
                              ...prev,
                              [group.id]: !prev[group.id],
                            }))
                          }
                          aria-expanded={isPagesExpanded}
                          title="Mostrar ou ocultar coleções conectadas"
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-white border border-neutral-200 hover:border-neutral-400 text-[11px] font-semibold text-neutral-700 whitespace-nowrap"
                        >
                          <span>{totalPagesCount}</span>
                          {isPagesExpanded ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {isMyCreatedGroup(group) && confirmDeleteGroupId === group.id && (
                    <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-red-800">
                        Apagar o grupo "{group.title}"? (Coleções serão mantidas.)
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteGroupId(null)}
                          className="px-2 py-1 rounded bg-white border border-neutral-200 text-[11px] font-semibold text-neutral-700"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteFandomGroup(group.id);
                            setConfirmDeleteGroupId(null);
                          }}
                          className="px-2.5 py-1 rounded bg-red-600 text-white text-[11px] font-semibold hover:bg-red-700"
                        >
                          Apagar
                        </button>
                      </div>
                    </div>
                  )}

                  {isPagesExpanded && totalPagesCount > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-neutral-200/80">
                      {connectedCollections.map((col) => {
                        const owner = col.ownerUsername || currentUsername;
                        const isOwner = owner === currentUsername;
                        const itemsCount = wishlistItems.filter(
                          (w) => w.collectionId === col.id
                        ).length;

                        return (
                          <div
                            key={col.id}
                            className="p-2 rounded-lg bg-white border border-neutral-200 flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => onOpenLinkedCollection(col.id)}
                                  className="text-xs font-bold text-neutral-950 hover:underline truncate text-left block"
                                >
                                  {col.name}
                                </button>
                                <p className="text-[10px] text-neutral-500 font-mono truncate tabular-nums">
                                  @{owner} · {itemsCount}{' '}
                                  {itemsCount === 1 ? 'item' : 'itens'}
                                  {isOwner ? ' · Sua coleção' : ''}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => onOpenLinkedCollection(col.id)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-neutral-100 hover:bg-neutral-200 text-[10px] font-semibold text-neutral-800 whitespace-nowrap"
                              >
                                <Link2 className="w-3 h-3" />
                                <span>Abrir</span>
                              </button>

                              {isOwner && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUnlinkCollectionFromFandom(
                                        col.id,
                                        group.id
                                      )
                                    }
                                    title="Desvincular do Fandom mantendo a coleção"
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-neutral-200 hover:border-neutral-400 text-[10px] font-semibold text-neutral-700 whitespace-nowrap"
                                  >
                                    <Unlink className="w-3 h-3" />
                                    <span>Desvincular</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => onDeleteCollection(col.id)}
                                    title="Excluir coleção conectada"
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-red-50 border border-red-200 hover:bg-red-100 text-[10px] font-semibold text-red-700 whitespace-nowrap"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Excluir</span>
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {communityPages.map((page) => (
                        <div
                          key={page.id}
                          className="p-2 rounded-lg bg-white border border-neutral-200 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-neutral-950 truncate">
                              {page.name}
                            </p>
                            <p className="text-[10px] text-neutral-500 truncate">
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenUserProfile(page.ownerUsername)
                                }
                                className="font-mono hover:underline text-neutral-700"
                              >
                                @{page.ownerUsername}
                              </button>{' '}
                              · {page.itemsCount} itens
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onOpenUserProfile(page.ownerUsername)
                            }
                            className="px-2 py-1 rounded bg-neutral-100 hover:bg-neutral-200 text-[10px] font-semibold text-neutral-800 whitespace-nowrap"
                          >
                            Ver perfil
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Channel Detail Modal (opened when clicking Canais de Fandom / Descrição card) */}
      {openedChannelId &&
        (() => {
          const ch = PARTNER_YOUTUBERS.find((yt) => yt.id === openedChannelId);
          if (!ch) return null;
          const isSub = followedYoutuberIds.includes(ch.id);
          const initials = ch.initials || ch.name.slice(0, 2).toUpperCase();
          const matchingGroups = fandomGroups.filter(
            (g) =>
              g.title.toLowerCase().includes(ch.fandom.toLowerCase().split(' ')[0] || '') ||
              g.description.toLowerCase().includes(ch.fandom.toLowerCase().split(' ')[0] || '')
          );
          const relatedGroups =
            matchingGroups.length > 0 ? matchingGroups : fandomGroups.slice(0, 2);

          return (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
              role="dialog"
              aria-modal="true"
              aria-label={`Canal ${ch.name}`}
              onClick={() => setOpenedChannelId(null)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-lg bg-white border border-neutral-200 rounded-2xl shadow-2xl overflow-hidden"
              >
                <div className="bg-[#0A0A0C] text-white p-5 flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <ArcadeAvatar initials={initials} badge={ch.badge} size="md" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-display text-lg font-extrabold text-white truncate">
                          {ch.name}
                        </h3>
                        <ArcadeBadgeText badge={ch.badge} />
                      </div>
                      <p className="text-xs font-mono text-neutral-400 truncate">
                        {ch.handle} · {ch.subscribers}
                      </p>
                      <p className="text-xs font-semibold text-[#65FF00] mt-0.5 truncate">
                        {ch.fandom}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenedChannelId(null)}
                    aria-label="Fechar canal"
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-4">
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                      Sobre o Canal & Curadoria
                    </h4>
                    <p className="text-sm text-neutral-700 leading-relaxed">
                      {ch.topic}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                      Grupos de Fandom Relacionados
                    </h4>
                    <div className="space-y-2">
                      {relatedGroups.map((g) => (
                        <div
                          key={g.id}
                          className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-neutral-950 truncate">
                              {g.title}
                            </p>
                            <p className="text-[11px] text-neutral-500 font-mono truncate tabular-nums">
                              {g.membersCount.toLocaleString('pt-BR')} membros · {g.category}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenedChannelId(null);
                              handleEnterGroupRoom(g);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold hover:bg-neutral-800 whitespace-nowrap shrink-0"
                          >
                            {g.joined ? 'Abrir Grupo' : 'Entrar no Grupo'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-neutral-100">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenedChannelId(null);
                        onInspectPosts();
                      }}
                      className="px-3.5 py-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-xs font-semibold text-neutral-900"
                    >
                      Ver itens no Feed
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleFollowYoutuber(ch.id)}
                      className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                        isSub
                          ? 'bg-[#65FF00] text-[#0A0A0C]'
                          : 'bg-[#0A0A0C] text-white hover:bg-neutral-800'
                      }`}
                    >
                      {isSub ? 'Seguindo canal' : 'Seguir canal +'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
    </div>
  );
}
