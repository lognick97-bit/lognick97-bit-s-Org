import { useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Check,
  Film,
  Flag,
  Heart,
  Image as ImageIcon,
  Link2,
  MessageCircle,
  Play,
  Plus,
  Send,
  Trash2,
  Unlink,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { ASSETS } from '../data/seed';
import {
  CollectionBoard,
  FandomGroup,
  FandomGroupMember,
  FandomGroupPost,
  FandomGroupPostType,
  UserProfile,
  WishlistItem,
} from '../types';
import { AdSenseSlot } from './AdSenseSlot';
import { ArcadeAvatar } from './ArcadeAvatar';
import { SafeImage } from './SafeImage';

interface FandomGroupRoomProps {
  group: FandomGroup;
  user: UserProfile;
  posts: FandomGroupPost[];
  collections: CollectionBoard[];
  wishlistItems: WishlistItem[];
  onBack: () => void;
  onLeaveGroup: (groupId: string) => void;
  onDeleteGroup: (groupId: string) => void;
  onCreatePost: (payload: {
    groupId: string;
    postType: FandomGroupPostType;
    content: string;
    photoUrl?: string;
    videoUrl?: string;
    videoTitle?: string;
    pollQuestion?: string;
    pollOptions?: string[];
  }) => void;
  onToggleLikePost: (postId: string) => void;
  onVotePoll: (postId: string, optionId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onOpenNewCollection: (groupId: string) => void;
  onLinkCollectionToFandom: (collectionId: string, groupId: string) => void;
  onOpenLinkedCollection: (collectionId: string) => void;
  onUnlinkCollectionFromFandom: (collectionId: string, groupId: string) => void;
  onDeleteCollection: (collectionId: string) => void;
  onOpenUserProfile: (username: string) => void;
  onOpenLojas: () => void;
  onOpenReportPost: (post: FandomGroupPost) => void;
}

const PHOTO_PRESETS = [
  { label: 'Mecha', url: ASSETS.mecha },
  { label: 'Mangá', url: ASSETS.manga },
  { label: 'RPG', url: ASSETS.rpg },
  { label: 'Portátil', url: ASSETS.handheld },
  { label: 'Street', url: ASSETS.streetwear },
];

export function FandomGroupRoom({
  group,
  user,
  posts,
  collections,
  wishlistItems,
  onBack,
  onLeaveGroup,
  onDeleteGroup,
  onCreatePost,
  onToggleLikePost,
  onVotePoll,
  onAddComment,
  onOpenNewCollection,
  onLinkCollectionToFandom,
  onOpenLinkedCollection,
  onUnlinkCollectionFromFandom,
  onDeleteCollection,
  onOpenUserProfile,
  onOpenLojas,
  onOpenReportPost,
}: FandomGroupRoomProps) {
  const [postType, setPostType] = useState<FandomGroupPostType>('texto');
  const [content, setContent] = useState('');
  const [photoUrl, setPhotoUrl] = useState(ASSETS.mecha);
  const [videoUrl, setVideoUrl] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);

  const [openCommentsIds, setOpenCommentsIds] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [playingClipIds, setPlayingClipIds] = useState<Record<string, boolean>>({});
  const [sidebarTab, setSidebarTab] = useState<'colecoes' | 'membros'>('colecoes');
  const [confirmDeleteGroup, setConfirmDeleteGroup] = useState(false);
  const [showLinkPicker, setShowLinkPicker] = useState(false);

  const isOwner = group.ownerUsername === user.username;

  const connectedCollections = collections.filter(
    (c) => c.fandomGroupId === group.id
  );
  const linkableCollections = collections.filter(
    (c) => c.fandomGroupId !== group.id
  );
  const communityCollections = group.communityPages || [];
  const totalCollectionsCount =
    connectedCollections.length + communityCollections.length;

  const baseMembers: FandomGroupMember[] = group.members || [];
  const displayedMembers: FandomGroupMember[] = [
    ...(group.joined
      ? [
          {
            username: user.username,
            displayName: user.displayName,
            initials: user.initials,
            badge: user.badge,
            role: 'Você · No grupo',
          },
        ]
      : []),
    ...baseMembers.filter((m) => m.username !== user.username),
  ];

  const groupPosts = posts.filter((p) => p.groupId === group.id);

  const handlePhotoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setVideoUrl(objectUrl);
    if (!videoTitle.trim()) {
      setVideoTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanContent = content.trim();
    const cleanOptions = pollOptions.map((o) => o.trim()).filter(Boolean);

    if (postType === 'enquete') {
      if (!pollQuestion.trim() || cleanOptions.length < 2) return;
    } else if (!cleanContent && postType === 'texto') {
      return;
    }

    onCreatePost({
      groupId: group.id,
      postType,
      content:
        cleanContent ||
        (postType === 'enquete'
          ? pollQuestion.trim()
          : postType === 'video'
          ? videoTitle.trim() || 'Novo vídeo no grupo'
          : 'Foto compartilhada no grupo'),
      photoUrl: postType === 'foto' ? photoUrl.trim() || ASSETS.mecha : postType === 'video' ? group.iconImage || ASSETS.cover : undefined,
      videoUrl: postType === 'video' ? videoUrl.trim() || undefined : undefined,
      videoTitle:
        postType === 'video'
          ? videoTitle.trim() || 'Clipe da comunidade'
          : undefined,
      pollQuestion:
        postType === 'enquete' ? pollQuestion.trim() : undefined,
      pollOptions: postType === 'enquete' ? cleanOptions : undefined,
    });

    setContent('');
    setVideoUrl('');
    setVideoTitle('');
    setPollQuestion('');
    setPollOptions(['', '']);
    setPostType('texto');
  };

  return (
    <div className="space-y-5">
      {/* Group Room Top Header */}
      <section className="bg-white border border-neutral-200 rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-xs font-semibold text-neutral-900 transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar aos Fandoms</span>
          </button>

          <div className="flex flex-wrap items-start gap-2">
            <div className="flex flex-col items-stretch gap-1.5">
              <button
                type="button"
                onClick={() => onOpenNewCollection(group.id)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold hover:bg-neutral-800 transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Criar coleção aqui</span>
              </button>
              <button
                type="button"
                onClick={() => setShowLinkPicker((v) => !v)}
                aria-expanded={showLinkPicker}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                  showLinkPicker
                    ? 'bg-[#65FF00] border-[#65FF00] text-[#0A0A0C]'
                    : 'bg-white border-neutral-300 text-neutral-900 hover:border-neutral-900'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Vincular</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                onLeaveGroup(group.id);
                onBack();
              }}
              className="px-3 py-1.5 rounded-lg bg-white border border-neutral-200 hover:border-red-300 hover:text-red-600 text-xs font-semibold text-neutral-700 transition-colors whitespace-nowrap"
            >
              Sair do Grupo
            </button>
            {isOwner && (
              <button
                type="button"
                onClick={() => setConfirmDeleteGroup((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 hover:bg-red-100 text-xs font-semibold text-red-700 transition-colors whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Apagar Grupo</span>
              </button>
            )}
          </div>
        </div>

        {showLinkPicker && (
          <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Link2 className="w-4 h-4 text-[#10B981]" />
                <span className="text-xs font-bold text-neutral-950">
                  Vincular uma coleção existente ao grupo "{group.title}"
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowLinkPicker(false)}
                aria-label="Fechar seletor de coleção"
                className="p-1 rounded-md text-neutral-500 hover:text-neutral-950"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {linkableCollections.length === 0 ? (
              <p className="text-xs text-neutral-600">
                Todas as suas coleções já estão vinculadas a este grupo ou você pode criar uma nova coleção acima.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {linkableCollections.map((col) => {
                  const itemsCount = wishlistItems.filter(
                    (w) => w.collectionId === col.id
                  ).length;
                  return (
                    <div
                      key={col.id}
                      className="p-2.5 rounded-lg bg-white border border-neutral-200 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-neutral-950 truncate">
                          {col.name}
                        </p>
                        <p className="text-[11px] text-neutral-500 font-mono truncate tabular-nums">
                          {col.category} · {itemsCount}{' '}
                          {itemsCount === 1 ? 'item' : 'itens'}
                          {col.fandomName ? ` · Atual: ${col.fandomName}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onLinkCollectionToFandom(col.id, group.id);
                          setShowLinkPicker(false);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-[11px] font-bold hover:bg-neutral-800 whitespace-nowrap shrink-0"
                      >
                        + Vincular
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {isOwner && confirmDeleteGroup && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-2.5">
            <p className="text-xs font-medium text-red-800">
              Tem certeza que deseja apagar o grupo <strong>{group.title}</strong>? As coleções conectadas serão mantidas na conta dos membros.
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmDeleteGroup(false)}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteGroup(group.id);
                  onBack();
                }}
                className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
              >
                Confirmar e Apagar
              </button>
            </div>
          </div>
        )}

        <div className="flex items-start gap-3.5 pt-2 border-t border-neutral-100">
          {group.iconImage && (
            <div className="w-12 h-12 rounded-xl bg-neutral-950 border border-neutral-200 overflow-hidden shrink-0">
              <SafeImage
                src={group.iconImage}
                alt={group.title}
                className="w-full h-full object-contain"
                fallbackLabel={group.title}
              />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-neutral-950">
                {group.title}
              </h2>
              <span className="text-[11px] font-mono font-bold text-[#10B981]">
                · No Grupo
              </span>
              {isOwner && (
                <span className="px-2 py-0.5 rounded bg-[#0A0A0C] text-[#65FF00] text-[10px] font-bold">
                  Criador do grupo
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-500 font-mono tabular-nums mt-0.5">
              {group.membersCount.toLocaleString('pt-BR')} membros · {totalCollectionsCount}{' '}
              {totalCollectionsCount === 1 ? 'coleção' : 'coleções'} · Espaço comunitário sem vendas
            </p>
            <p className="text-xs text-neutral-600 mt-1.5 leading-relaxed">
              {group.description}
            </p>
          </div>
        </div>
      </section>

      {/* Main Split: Community Posts/Photos/Videos/Polls (Left) + Pages & Corner Ad (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-5 items-start">
        <div className="space-y-4">
          {/* Group Post Composer (Texto, Foto, Vídeo, Enquete — NO Sales) */}
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-neutral-200 rounded-xl p-4 sm:p-5 space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <ArcadeAvatar
                  initials={user.initials}
                  badge={user.badge}
                  size="mini"
                />
                <span className="text-xs font-bold text-neutral-950">
                  Publicar em {group.title}
                </span>
              </div>

              <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-lg">
                {(
                  [
                    { id: 'texto', label: 'Texto', icon: MessageCircle },
                    { id: 'foto', label: 'Foto', icon: ImageIcon },
                    { id: 'video', label: 'Vídeo', icon: Film },
                    { id: 'enquete', label: 'Enquete', icon: BarChart3 },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = postType === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPostType(tab.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#0A0A0C] text-[#65FF00]'
                          : 'text-neutral-600 hover:text-neutral-950'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <textarea
              rows={2}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                postType === 'enquete'
                  ? 'Contexto opcional da sua enquete para o grupo...'
                  : 'Compartilhe ideias, fotos, vídeos ou discussões com o grupo (sem vendas)...'
              }
              className="w-full p-3 text-sm rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-900 resize-none"
            />

            {postType === 'foto' && (
              <div className="p-3 rounded-lg bg-neutral-50 border border-neutral-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-neutral-800">
                    Anexar Foto
                  </span>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-neutral-300 hover:border-neutral-900 text-[11px] font-semibold text-neutral-800 cursor-pointer">
                    <Upload className="w-3 h-3" />
                    <span>Enviar foto do aparelho</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoFileChange}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {PHOTO_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setPhotoUrl(p.url)}
                      className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors ${
                        photoUrl === p.url
                          ? 'bg-[#0A0A0C] text-[#65FF00] border-[#0A0A0C]'
                          : 'bg-white text-neutral-700 border-neutral-200'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="Ou cole o link da imagem..."
                  className="w-full h-8 px-2.5 text-xs rounded-md border border-neutral-200 bg-white focus:outline-none focus:border-neutral-900"
                />

                {photoUrl && (
                  <div className="h-36 rounded-lg overflow-hidden bg-neutral-900 border border-neutral-200">
                    <SafeImage
                      src={photoUrl}
                      alt="Prévia da foto"
                      className="w-full h-full object-contain"
                      fallbackLabel="Prévia"
                    />
                  </div>
                )}
              </div>
            )}

            {postType === 'video' && (
              <div className="p-3 rounded-lg bg-neutral-50 border border-neutral-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-neutral-800">
                    Anexar Vídeo
                  </span>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-neutral-300 hover:border-neutral-900 text-[11px] font-semibold text-neutral-800 cursor-pointer">
                    <Upload className="w-3 h-3" />
                    <span>Selecionar arquivo de vídeo</span>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleVideoFileChange}
                      className="sr-only"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={videoTitle}
                    onChange={(e) => setVideoTitle(e.target.value)}
                    placeholder="Título do vídeo (ex: Unboxing kit 1/100)"
                    className="h-8 px-2.5 text-xs rounded-md border border-neutral-200 bg-white focus:outline-none focus:border-neutral-900"
                  />
                  <input
                    type="text"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="URL MP4 opcional (ou envie arquivo acima)"
                    className="h-8 px-2.5 text-xs rounded-md border border-neutral-200 bg-white focus:outline-none focus:border-neutral-900"
                  />
                </div>
              </div>
            )}

            {postType === 'enquete' && (
              <div className="p-3 rounded-lg bg-neutral-50 border border-neutral-200 space-y-2.5">
                <input
                  type="text"
                  required
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  placeholder="Pergunta da enquete..."
                  className="w-full h-9 px-3 text-xs font-semibold rounded-md border border-neutral-300 bg-white focus:outline-none focus:border-neutral-900"
                />

                <div className="space-y-1.5">
                  {pollOptions.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        required
                        value={opt}
                        onChange={(e) =>
                          setPollOptions((prev) =>
                            prev.map((item, i) =>
                              i === idx ? e.target.value : item
                            )
                          )
                        }
                        placeholder={`Opção ${idx + 1}`}
                        className="flex-1 h-8 px-2.5 text-xs rounded-md border border-neutral-200 bg-white focus:outline-none focus:border-neutral-900"
                      />
                      {pollOptions.length > 2 && (
                        <button
                          type="button"
                          onClick={() =>
                            setPollOptions((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          aria-label={`Remover opção ${idx + 1}`}
                          className="p-1.5 text-neutral-400 hover:text-red-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {pollOptions.length < 4 && (
                  <button
                    type="button"
                    onClick={() => setPollOptions((prev) => [...prev, ''])}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-800 hover:underline"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Adicionar opção</span>
                  </button>
                )}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-neutral-500">
                Grupos são focados em comunidade · vendas ficam em Lojas
              </span>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold hover:bg-neutral-800 transition-colors whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Publicar no Grupo</span>
              </button>
            </div>
          </form>

          {/* Group Feed Posts */}
          {groupPosts.length === 0 ? (
            <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center space-y-2">
              <p className="text-sm font-bold text-neutral-950">
                Nenhuma publicação neste grupo ainda
              </p>
              <p className="text-xs text-neutral-500">
                Use o painel acima para postar uma foto, vídeo ou abrir a primeira enquete!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {groupPosts.map((post) => {
                const commentsOpen = Boolean(openCommentsIds[post.id]);
                const totalVotes = post.poll
                  ? post.poll.options.reduce((s, o) => s + o.votes, 0)
                  : 0;
                const isClipPlaying = Boolean(playingClipIds[post.id]);

                return (
                  <article
                    key={post.id}
                    className="bg-white border border-neutral-200 rounded-xl p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenUserProfile(post.authorUsername)}
                        className="flex items-center gap-2.5 text-left group min-w-0"
                      >
                        <ArcadeAvatar
                          initials={post.authorInitials}
                          badge={post.authorBadge}
                          size="mini"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-neutral-950 group-hover:underline truncate">
                            {post.authorDisplayName}
                          </p>
                          <p className="text-[11px] text-neutral-500 truncate">
                            @{post.authorUsername} · {post.createdAt}
                          </p>
                        </div>
                      </button>

                      <span className="text-[11px] font-mono text-neutral-500 capitalize shrink-0">
                        {post.postType === 'enquete'
                          ? 'Enquete'
                          : post.postType === 'video'
                          ? 'Vídeo'
                          : post.postType === 'foto'
                          ? 'Foto'
                          : 'Publicação'}
                      </span>
                    </div>

                    <p className="text-sm text-neutral-800 leading-relaxed">
                      {post.content}
                    </p>

                    {post.postType === 'foto' && post.photoUrl && (
                      <div className="rounded-xl overflow-hidden border border-neutral-200 bg-neutral-950 max-h-80">
                        <SafeImage
                          src={post.photoUrl}
                          alt={post.content}
                          className="w-full max-h-80 object-cover"
                          fallbackLabel="Foto do grupo"
                        />
                      </div>
                    )}

                    {post.postType === 'video' && (
                      <div className="rounded-xl overflow-hidden border border-neutral-200 bg-neutral-950 text-white">
                        {post.videoUrl ? (
                          <video
                            controls
                            poster={post.photoUrl}
                            src={post.videoUrl}
                            className="w-full max-h-80 bg-black"
                          />
                        ) : (
                          <div className="relative h-52 flex items-center justify-center overflow-hidden">
                            {post.photoUrl && (
                              <SafeImage
                                src={post.photoUrl}
                                alt={post.videoTitle || 'Vídeo do grupo'}
                                className="w-full h-full object-cover opacity-55"
                                fallbackLabel={post.videoTitle || 'Vídeo'}
                              />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col justify-between p-4">
                              <span className="text-[11px] font-mono text-[#65FF00] self-start">
                                Vídeo do Fandom
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setPlayingClipIds((prev) => ({
                                    ...prev,
                                    [post.id]: !prev[post.id],
                                  }))
                                }
                                className="self-center w-12 h-12 rounded-full bg-[#65FF00] text-[#0A0A0C] flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
                                aria-label="Reproduzir prévia do vídeo"
                              >
                                <Play className="w-5 h-5 fill-[#0A0A0C] ml-0.5" />
                              </button>
                              <div className="space-y-1.5">
                                <p className="text-xs font-bold text-white truncate">
                                  {post.videoTitle || 'Clipe da comunidade'}
                                </p>
                                <div className="w-full h-1 rounded-full bg-white/25 overflow-hidden">
                                  <div
                                    className={`h-full bg-[#65FF00] transition-all duration-700 ${
                                      isClipPlaying ? 'w-3/4' : 'w-1/6'
                                    }`}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {post.postType === 'enquete' && post.poll && (
                      <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-neutral-950">
                            {post.poll.question}
                          </p>
                          <span className="text-[11px] font-mono text-neutral-500 tabular-nums shrink-0">
                            {totalVotes} votos
                          </span>
                        </div>

                        <div className="space-y-2">
                          {post.poll.options.map((opt) => {
                            const pct =
                              totalVotes > 0
                                ? Math.round((opt.votes / totalVotes) * 100)
                                : 0;
                            const isVoted = post.poll?.votedOptionId === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => onVotePoll(post.id, opt.id)}
                                className={`relative w-full text-left rounded-lg border p-2.5 overflow-hidden transition-colors ${
                                  isVoted
                                    ? 'border-[#0A0A0C] bg-white'
                                    : 'border-neutral-200 bg-white hover:border-neutral-400'
                                }`}
                              >
                                <div
                                  className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                                    isVoted
                                      ? 'bg-[#65FF00]/30'
                                      : 'bg-neutral-200/60'
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                                <div className="relative z-10 flex items-center justify-between gap-2 text-xs">
                                  <span className="inline-flex items-center gap-1.5 font-semibold text-neutral-900">
                                    {isVoted && (
                                      <Check className="w-3.5 h-3.5 text-[#0A0A0C] shrink-0" />
                                    )}
                                    <span>{opt.label}</span>
                                  </span>
                                  <span className="font-mono font-bold text-neutral-700 tabular-nums shrink-0">
                                    {pct}% ({opt.votes})
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Actions Footer */}
                    <div className="flex items-center gap-4 pt-2 border-t border-neutral-100 text-xs">
                      <button
                        type="button"
                        onClick={() => onToggleLikePost(post.id)}
                        className={`inline-flex items-center gap-1.5 font-semibold transition-colors ${
                          post.liked
                            ? 'text-red-600'
                            : 'text-neutral-600 hover:text-neutral-950'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            post.liked ? 'fill-red-600' : ''
                          }`}
                        />
                        <span className="font-mono tabular-nums">
                          {post.likesCount}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setOpenCommentsIds((prev) => ({
                            ...prev,
                            [post.id]: !prev[post.id],
                          }))
                        }
                        className="inline-flex items-center gap-1.5 font-semibold text-neutral-600 hover:text-neutral-950 transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span className="font-mono tabular-nums">
                          {post.comments.length} comentários
                        </span>
                      </button>

                      {post.authorUsername !== user.username && (
                        <button
                          type="button"
                          onClick={() => onOpenReportPost(post)}
                          className="ml-auto inline-flex items-center gap-1 text-neutral-400 hover:text-amber-700 font-semibold transition-colors"
                          title="Denunciar publicação ou bloquear autor"
                        >
                          <Flag className="w-3.5 h-3.5" />
                          <span>Denunciar</span>
                        </button>
                      )}
                    </div>

                    {commentsOpen && (
                      <div className="pt-2 space-y-2 border-t border-neutral-100">
                        {post.comments.map((c) => (
                          <div
                            key={c.id}
                            className="p-2.5 rounded-lg bg-neutral-50 text-xs space-y-0.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenUserProfile(c.authorUsername)
                                }
                                className="font-bold text-neutral-900 hover:underline"
                              >
                                @{c.authorUsername}
                              </button>
                              <span className="text-[10px] text-neutral-400">
                                {c.createdAt}
                              </span>
                            </div>
                            <p className="text-neutral-700">{c.text}</p>
                          </div>
                        ))}

                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const draft = (commentDrafts[post.id] || '').trim();
                            if (!draft) return;
                            onAddComment(post.id, draft);
                            setCommentDrafts((prev) => ({
                              ...prev,
                              [post.id]: '',
                            }));
                          }}
                          className="flex items-center gap-2 pt-1"
                        >
                          <input
                            type="text"
                            value={commentDrafts[post.id] || ''}
                            onChange={(e) =>
                              setCommentDrafts((prev) => ({
                                ...prev,
                                [post.id]: e.target.value,
                              }))
                            }
                            placeholder="Escrever comentário..."
                            className="flex-1 h-8 px-2.5 text-xs rounded-lg border border-neutral-200 focus:outline-none focus:border-neutral-900"
                          />
                          <button
                            type="submit"
                            className="h-8 px-3 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold whitespace-nowrap"
                          >
                            Enviar
                          </button>
                        </form>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Sidebar: Coleções Conectadas + Membros Tabs & Discreet AdSense Corner Ad */}
        <aside className="space-y-4">
          <div className="bg-white border border-neutral-200 rounded-xl p-4 space-y-3">
            <div
              role="tablist"
              aria-label="Alternar coleções e membros do grupo"
              className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-neutral-100"
            >
              <button
                type="button"
                role="tab"
                aria-selected={sidebarTab === 'colecoes'}
                onClick={() => setSidebarTab('colecoes')}
                className={`px-2 py-1.5 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  sidebarTab === 'colecoes'
                    ? 'bg-white text-neutral-950 shadow-sm'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                Coleções ({totalCollectionsCount})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={sidebarTab === 'membros'}
                onClick={() => setSidebarTab('membros')}
                className={`px-2 py-1.5 rounded-md text-[11px] font-semibold transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
                  sidebarTab === 'membros'
                    ? 'bg-white text-neutral-950 shadow-sm'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                <Users className="w-3 h-3 text-[#10B981] shrink-0" />
                <span>Membros</span>
              </button>
            </div>

            {sidebarTab === 'colecoes' ? (
              totalCollectionsCount === 0 ? (
                <p className="text-xs text-neutral-500">
                  Nenhuma coleção conectada neste grupo ainda.
                </p>
              ) : (
                <div className="space-y-2">
                  {connectedCollections.map((col) => {
                    const owner = col.ownerUsername || user.username;
                    const isOwner = owner === user.username;
                    const itemsCount = wishlistItems.filter(
                      (w) => w.collectionId === col.id
                    ).length;

                    return (
                      <div
                        key={col.id}
                        className="p-2.5 rounded-lg bg-neutral-50 border border-neutral-200 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenLinkedCollection(col.id)}
                            className="text-xs font-bold text-neutral-950 hover:underline truncate text-left"
                          >
                            {col.name}
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenLinkedCollection(col.id)}
                            aria-label={`Abrir ${col.name}`}
                            className="text-neutral-500 hover:text-neutral-950 shrink-0"
                          >
                            <Link2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-[11px] text-neutral-500 font-mono tabular-nums truncate">
                          @{owner} · {itemsCount}{' '}
                          {itemsCount === 1 ? 'item' : 'itens'}
                        </p>
                        {isOwner && (
                          <div className="flex items-center gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                onUnlinkCollectionFromFandom(col.id, group.id)
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-neutral-200 hover:border-neutral-400 text-[10px] font-semibold text-neutral-700"
                            >
                              <Unlink className="w-3 h-3" />
                              <span>Desvincular</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteCollection(col.id)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-red-50 border border-red-200 hover:bg-red-100 text-[10px] font-semibold text-red-700"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Excluir</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {communityCollections.map((col) => (
                    <div
                      key={col.id}
                      className="p-2.5 rounded-lg bg-neutral-50 border border-neutral-200 space-y-1"
                    >
                      <p className="text-xs font-bold text-neutral-950 truncate">
                        {col.name}
                      </p>
                      <p className="text-[11px] text-neutral-500 truncate">
                        <button
                          type="button"
                          onClick={() => onOpenUserProfile(col.ownerUsername)}
                          className="font-mono hover:underline text-neutral-700"
                        >
                          @{col.ownerUsername}
                        </button>{' '}
                        · {col.itemsCount} itens
                      </p>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <div className="space-y-2">
                {displayedMembers.map((member) => (
                  <button
                    key={member.username}
                    type="button"
                    onClick={() => onOpenUserProfile(member.username)}
                    className="w-full p-2.5 rounded-lg bg-neutral-50 border border-neutral-200 hover:border-neutral-400 transition-colors flex items-center gap-2.5 text-left group"
                  >
                    <ArcadeAvatar
                      initials={member.initials}
                      badge={member.badge}
                      size="mini"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-neutral-950 truncate group-hover:underline">
                        {member.displayName}
                      </p>
                      <p className="text-[11px] text-neutral-500 truncate">
                        @{member.username} · {member.role}
                      </p>
                    </div>
                  </button>
                ))}
                <p className="text-[11px] text-neutral-500 font-mono tabular-nums pt-1">
                  +{Math.max(0, group.membersCount - displayedMembers.length).toLocaleString('pt-BR')} membros ativos no grupo
                </p>
              </div>
            )}
          </div>

          {/* Discreet Corner Ad ("Anúncio de cantinho") via Google AdSense */}
          <AdSenseSlot variant="corner" onOpenLojas={onOpenLojas} />
        </aside>
      </div>
    </div>
  );
}
