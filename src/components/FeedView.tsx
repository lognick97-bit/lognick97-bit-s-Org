import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Bookmark,
  Check,
  CheckCheck,
  Clapperboard,
  Copy,
  ExternalLink,
  Flag,
  Hash,
  Heart,
  Image as ImageIcon,
  Link2,
  Mail,
  Maximize2,
  MessageCircle,
  Pin,
  RotateCcw,
  Send,
  Share2,
  ShoppingBag,
  Sparkles,
  SquarePen,
  Ticket,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { formatBRL } from '../data/seed';
import {
  CollectionBoard,
  CreatorProfile,
  DirectMessage,
  FeedPinProductOption,
  FeedPost,
  ItemCategory,
  NavSection,
  PlatformCoupon,
  SocialNotification,
  TrashedFeedPost,
  UserProfile,
  WishlistItem,
  WishlistPriority,
} from '../types';
import { FeedSortMode } from '../utils/feedAlgorithm';
import { AdSenseSlot } from './AdSenseSlot';
import { ArcadeAvatar } from './ArcadeAvatar';
import { SafeImage } from './SafeImage';

interface FeedViewProps {
  user: UserProfile;
  posts: FeedPost[];
  feedSortMode: FeedSortMode;
  onChangeFeedSortMode: (mode: FeedSortMode) => void;
  recommendationReasons?: Record<string, string>;
  isCloudConnected?: boolean;
  trashedPosts: TrashedFeedPost[];
  creators: CreatorProfile[];
  collections: CollectionBoard[];
  wishlistItems: WishlistItem[];
  notifications: SocialNotification[];
  directMessages: DirectMessage[];
  coupons: PlatformCoupon[];
  availablePinProducts?: FeedPinProductOption[];
  searchQuery: string;
  onToggleLikeWishlist: (post: FeedPost, collectionId?: string) => void;
  onUpdateWishlistEntry: (
    postId: string,
    updates: Partial<Pick<WishlistItem, 'collectionId' | 'priority'>>
  ) => void;
  onAddComment: (postId: string, text: string) => void;
  onCreatePost: (payload: {
    content: string;
    category: ItemCategory;
    image?: string;
    hashtags?: string[];
    pinnedProductId?: string;
    pinnedExternalUrl?: string;
    pinnedProductLabel?: string;
  }) => void;
  onOpenPinnedProduct?: (productId: string) => void;
  onMovePostToTrash: (postId: string) => void;
  onRestoreTrashedPost: (postId: string) => void;
  onPermanentDeleteTrashedPost: (postId: string) => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onSendDirectMessage: (recipientUsername: string, text: string) => void;
  onOpenCouponWallet: () => void;
  onNavigate: (section: NavSection) => void;
  onOpenCurtidasPerfil: () => void;
  onOpenUserProfile: (username: string) => void;
  onOpenReportPost: (post: FeedPost) => void;
}

const CATEGORIES: ('Todos' | ItemCategory)[] = [
  'Todos',
  'Figures',
  'Mangás & HQs',
  'Streetwear',
  'Games & Retro',
  'RPG de Mesa',
  'Humor',
];

function parseHashtagsInput(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[\s,;]+/)
        .map((t) => t.trim().replace(/^#+/, '').toLowerCase())
        .filter((t) => t.length > 0 && t.length <= 32)
    )
  ).slice(0, 12);
}

function sanitizeSafeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
}

export function FeedView({
  user,
  posts,
  feedSortMode,
  onChangeFeedSortMode,
  recommendationReasons = {},
  isCloudConnected = false,
  trashedPosts,
  creators,
  collections,
  wishlistItems,
  notifications,
  directMessages,
  coupons,
  availablePinProducts = [],
  searchQuery,
  onToggleLikeWishlist,
  onUpdateWishlistEntry,
  onAddComment,
  onCreatePost,
  onOpenPinnedProduct,
  onMovePostToTrash,
  onRestoreTrashedPost,
  onPermanentDeleteTrashedPost,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onSendDirectMessage,
  onOpenCouponWallet,
  onNavigate,
  onOpenCurtidasPerfil,
  onOpenUserProfile,
  onOpenReportPost,
}: FeedViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'Todos' | ItemCategory>('Todos');
  const [selectedHashtagFilter, setSelectedHashtagFilter] = useState<string | null>(null);
  const [showFeedTrash, setShowFeedTrash] = useState(false);
  const [expandedPickerPostId, setExpandedPickerPostId] = useState<string | null>(null);
  const [sharePostId, setSharePostId] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState<{ postId: string; text: string } | null>(
    null
  );
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [lightboxPost, setLightboxPost] = useState<FeedPost | null>(null);
  const commentInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Right-bottom Social Hub state (Notificações / Mensagens / Cupons)
  const [socialTab, setSocialTab] = useState<'notificacoes' | 'mensagens' | 'cupons'>(
    'notificacoes'
  );
  const [showNewMessageComposer, setShowNewMessageComposer] = useState(false);
  const [messageRecipient, setMessageRecipient] = useState<string>(
    creators[0]?.username || ''
  );
  const [messageText, setMessageText] = useState('');

  useEffect(() => {
    if (!messageRecipient && creators[0]?.username) {
      setMessageRecipient(creators[0].username);
    }
  }, [creators, messageRecipient]);

  useEffect(() => {
    if (!lightboxPost) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxPost(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxPost]);

  // Composer state (simplified: texto + #hashtags + foto toggle + Pin de Produto estilo YouTube)
  const [composerText, setComposerText] = useState('');
  const [composerHashtags, setComposerHashtags] = useState('');
  const [showPhotoFields, setShowPhotoFields] = useState(false);
  const [composerImage, setComposerImage] = useState<string>('');
  const [composerCategory, setComposerCategory] = useState<ItemCategory>('Figures');
  const [showPinPicker, setShowPinPicker] = useState(false);
  const [pinMode, setPinMode] = useState<'store' | 'link'>('store');
  const [pinnedProductId, setPinnedProductId] = useState<string>('');
  const [pinnedExternalUrl, setPinnedExternalUrl] = useState<string>('');
  const [pinnedProductLabel, setPinnedProductLabel] = useState<string>('');

  const selectedPinProduct = availablePinProducts.find(
    (p) => p.id === pinnedProductId
  );

  const filteredPosts = posts.filter((post) => {
    const matchesCategory =
      selectedCategory === 'Todos' || post.category === selectedCategory;
    const matchesHashtag =
      !selectedHashtagFilter ||
      (post.hashtags || []).some(
        (t) => t.replace(/^#+/, '').toLowerCase() === selectedHashtagFilter
      );
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      post.content.toLowerCase().includes(q) ||
      post.authorUsername.toLowerCase().includes(q) ||
      (post.itemTitle && post.itemTitle.toLowerCase().includes(q)) ||
      (post.pinnedProductLabel &&
        post.pinnedProductLabel.toLowerCase().includes(q)) ||
      (post.hashtags &&
        post.hashtags.some((tag) => `#${tag}`.toLowerCase().includes(q)));
    return matchesCategory && matchesHashtag && matchesSearch;
  });

  const handleLikeClick = (post: FeedPost) => {
    const existing = wishlistItems.find((w) => w.sourcePostId === post.id);
    onToggleLikeWishlist(post);
    if (!existing) {
      setExpandedPickerPostId(post.id);
    } else if (expandedPickerPostId === post.id) {
      setExpandedPickerPostId(null);
    }
  };

  const isHumorMode = composerCategory === 'Humor';

  const handleComposerImageFileChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setComposerImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!composerText.trim()) return;
    const hashtags = parseHashtagsInput(composerHashtags);
    const safeExtUrl =
      pinMode === 'link' ? sanitizeSafeExternalUrl(pinnedExternalUrl) : null;

    onCreatePost({
      content: composerText.trim(),
      category: composerCategory,
      image: composerImage.trim() || undefined,
      hashtags: hashtags.length > 0 ? hashtags : undefined,
      pinnedProductId:
        pinMode === 'store' && selectedPinProduct
          ? selectedPinProduct.id
          : undefined,
      pinnedExternalUrl: safeExtUrl || undefined,
      pinnedProductLabel:
        pinMode === 'store' && selectedPinProduct
          ? selectedPinProduct.title
          : safeExtUrl
          ? pinnedProductLabel.trim() || safeExtUrl
          : undefined,
    });
    setComposerText('');
    setComposerHashtags('');
    setComposerImage('');
    setPinnedProductId('');
    setPinnedExternalUrl('');
    setPinnedProductLabel('');
    setShowPhotoFields(false);
    setShowPinPicker(false);
  };

  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;
  const earnedCoupons = coupons.filter((c) =>
    user.unlockedCouponIds.includes(c.id)
  );

  const buildShareText = (post: FeedPost) => {
    const titlePart = post.itemTitle ? ` (${post.itemTitle})` : '';
    return `${post.authorDisplayName}${titlePart}: "${post.content}" — via Ficha Nerd 42`;
  };

  const getShareUrl = () => {
    if (typeof window !== 'undefined' && window.location?.href) {
      return window.location.href;
    }
    return 'https://fichanerd42.app';
  };

  const handleCopyShare = (post: FeedPost, customMsg?: string) => {
    const shareText = `${buildShareText(post)} ${getShareUrl()}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareText).catch(() => {});
    }
    setShareFeedback({
      postId: post.id,
      text: customMsg || 'Texto e link copiados para compartilhar!',
    });
    setTimeout(() => {
      setShareFeedback((curr) => (curr?.postId === post.id ? null : curr));
    }, 2600);
  };

  const handleNativeShare = async (post: FeedPost) => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: post.itemTitle || `Post de ${post.authorDisplayName} · Ficha Nerd 42`,
          text: buildShareText(post),
          url: getShareUrl(),
        });
        return;
      } catch {
        // User dismissed native share or fallback to copy
      }
    }
    handleCopyShare(post);
  };

  const handleSendMessageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = messageText.trim();
    if (!clean || !messageRecipient.trim()) return;
    onSendDirectMessage(messageRecipient.trim(), clean);
    setMessageText('');
    setShowNewMessageComposer(false);
    setSocialTab('mensagens');
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-6 items-start">
      {/* Main Social Feed Column */}
      <div className="space-y-5 min-w-0">
        {/* Post Composer */}
        <section
          aria-label="Criar publicação"
          className="bg-white border border-neutral-200 rounded-xl p-4 sm:p-5"
        >
          <form onSubmit={handleSubmitPost} className="space-y-3">
            <div className="flex items-start gap-3">
              <ArcadeAvatar initials={user.initials} badge={user.badge} size="md" />
              <div className="flex-1 min-w-0">
                <textarea
                  value={composerText}
                  onChange={(e) => setComposerText(e.target.value)}
                  rows={2}
                  placeholder={
                    isHumorMode
                      ? `Conte uma piada, meme ou causo colecionável, @${user.username}...`
                      : `Compartilhe um achado ou desejo com a comunidade, @${user.username}...`
                  }
                  className="w-full resize-none rounded-lg bg-neutral-50 border border-neutral-200 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:outline-none focus:bg-white focus:border-neutral-400 transition-colors"
                />
              </div>
            </div>

            {/* Editable #hashtags field directly in composer */}
            <div className="flex items-center gap-2 rounded-lg bg-neutral-50 border border-neutral-200 px-3 py-1.5 focus-within:bg-white focus-within:border-neutral-400 transition-colors">
              <Hash className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
              <input
                type="text"
                value={composerHashtags}
                onChange={(e) => setComposerHashtags(e.target.value)}
                placeholder="Suas #hashtags (ex: #gunpla #onepiece #figures)"
                aria-label="Hashtags da publicação"
                className="flex-1 text-xs bg-transparent text-neutral-900 placeholder:text-neutral-500 focus:outline-none"
              />
              {composerHashtags && (
                <button
                  type="button"
                  onClick={() => setComposerHashtags('')}
                  aria-label="Limpar hashtags"
                  className="text-neutral-400 hover:text-neutral-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Active YouTube-style Product Pin Preview */}
            {(selectedPinProduct || sanitizeSafeExternalUrl(pinnedExternalUrl)) && (
              <div className="px-3 py-2 rounded-lg bg-[#0A0A0C] text-white flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Pin className="w-3.5 h-3.5 text-[#65FF00] shrink-0" />
                  <span className="truncate font-semibold">
                    {selectedPinProduct
                      ? `${selectedPinProduct.title} · ${formatBRL(
                          selectedPinProduct.price
                        )}`
                      : pinnedProductLabel.trim() || pinnedExternalUrl.trim()}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPinnedProductId('');
                    setPinnedExternalUrl('');
                    setPinnedProductLabel('');
                  }}
                  aria-label="Remover pin de produto"
                  className="text-neutral-400 hover:text-white shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Photo Upload / URL Panel */}
            {showPhotoFields && (
              <div className="p-3 rounded-lg bg-neutral-50 border border-neutral-200 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={composerImage.startsWith('data:image/') ? '' : composerImage}
                    onChange={(e) => setComposerImage(e.target.value)}
                    placeholder="Link HTTPS da imagem..."
                    className="flex-1 min-w-[180px] h-8 px-2.5 text-xs rounded-md border border-neutral-200 bg-white focus:outline-none focus:border-neutral-900"
                  />
                  <label className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-md bg-white border border-neutral-300 hover:border-neutral-900 text-[11px] font-semibold text-neutral-800 cursor-pointer shrink-0">
                    <Upload className="w-3 h-3" />
                    <span>Foto do aparelho</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleComposerImageFileChange}
                      className="sr-only"
                    />
                  </label>
                  {composerImage && (
                    <button
                      type="button"
                      onClick={() => setComposerImage('')}
                      className="px-2.5 h-8 rounded-md bg-white border border-neutral-200 text-[11px] font-semibold text-neutral-600 hover:text-red-600"
                    >
                      Limpar
                    </button>
                  )}
                </div>
                {composerImage && (
                  <div className="h-32 rounded-lg overflow-hidden bg-neutral-900 border border-neutral-200">
                    <SafeImage
                      src={composerImage}
                      alt="Prévia da foto"
                      className="w-full h-full object-contain"
                      fallbackLabel="Prévia"
                    />
                  </div>
                )}
              </div>
            )}

            {/* YouTube-style Product Pin Picker */}
            {showPinPicker && (
              <div className="p-3 rounded-lg bg-neutral-50 border border-neutral-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-neutral-900 inline-flex items-center gap-1.5">
                    <Pin className="w-3.5 h-3.5 text-neutral-700" />
                    <span>Pin de Produto (estilo YouTube)</span>
                  </span>
                  <div className="inline-flex items-center gap-1 p-0.5 rounded-md bg-white border border-neutral-200">
                    <button
                      type="button"
                      onClick={() => setPinMode('store')}
                      className={`px-2 py-1 rounded text-[11px] font-semibold transition-colors ${
                        pinMode === 'store'
                          ? 'bg-[#0A0A0C] text-[#65FF00]'
                          : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      Produto da Loja
                    </button>
                    <button
                      type="button"
                      onClick={() => setPinMode('link')}
                      className={`px-2 py-1 rounded text-[11px] font-semibold transition-colors ${
                        pinMode === 'link'
                          ? 'bg-[#0A0A0C] text-[#65FF00]'
                          : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      Link externo
                    </button>
                  </div>
                </div>

                {pinMode === 'store' ? (
                  <select
                    value={pinnedProductId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPinnedProductId(val);
                      const matched = availablePinProducts.find((p) => p.id === val);
                      if (matched) {
                        setComposerCategory(matched.category);
                      }
                    }}
                    aria-label="Selecionar produto da loja para fixar"
                    className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-200 bg-white text-neutral-900 focus:outline-none focus:border-neutral-900"
                  >
                    <option value="">Escolha um produto do catálogo / Box Oficial...</option>
                    {availablePinProducts.map((prod) => (
                      <option key={prod.id} value={prod.id}>
                        {prod.title} — {formatBRL(prod.price)} ({prod.storeName})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="url"
                      value={pinnedExternalUrl}
                      onChange={(e) => setPinnedExternalUrl(e.target.value)}
                      placeholder="https://loja-externa.com/produto"
                      className="h-9 px-3 text-xs rounded-lg border border-neutral-200 bg-white focus:outline-none focus:border-neutral-900"
                    />
                    <input
                      type="text"
                      maxLength={120}
                      value={pinnedProductLabel}
                      onChange={(e) => setPinnedProductLabel(e.target.value)}
                      placeholder="Nome curto do item (opcional)"
                      className="h-9 px-3 text-xs rounded-lg border border-neutral-200 bg-white focus:outline-none focus:border-neutral-900"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPhotoFields((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    showPhotoFields || composerImage
                      ? 'bg-[#0A0A0C] text-[#65FF00]'
                      : 'text-neutral-700 bg-neutral-100 hover:bg-neutral-200'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>{showPhotoFields ? 'Ocultar foto' : 'Anexar foto'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowPinPicker((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    showPinPicker ||
                    selectedPinProduct ||
                    sanitizeSafeExternalUrl(pinnedExternalUrl)
                      ? 'bg-[#0A0A0C] text-[#65FF00]'
                      : 'text-neutral-700 bg-neutral-100 hover:bg-neutral-200'
                  }`}
                >
                  <Pin className="w-3.5 h-3.5" />
                  <span>Pin de produto</span>
                </button>

                <select
                  value={composerCategory}
                  onChange={(e) => setComposerCategory(e.target.value as ItemCategory)}
                  aria-label="Categoria do post"
                  className="h-8 px-2.5 text-xs rounded-lg border border-neutral-200 bg-white text-neutral-700 focus:outline-none focus:border-neutral-400"
                >
                  {CATEGORIES.filter((c) => c !== 'Todos').map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={!composerText.trim()}
                aria-label="Publicar no Feed"
                title="Publicar no Feed"
                className="w-9 h-9 rounded-lg bg-[#0A0A0C] text-[#65FF00] inline-flex items-center justify-center hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </section>

        {/* Feed Ranking Tabs ("Para Você" | "Seguindo" | "Recentes") */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-neutral-200 rounded-xl px-3 py-2">
          <div
            className="inline-flex items-center gap-1"
            role="tablist"
            aria-label="Ordenação do Feed"
          >
            {(
              [
                { id: 'para_voce', label: 'Para Você' },
                { id: 'seguindo', label: 'Seguindo' },
                { id: 'recentes', label: 'Recentes' },
              ] as { id: FeedSortMode; label: string }[]
            ).map((mode) => {
              const active = !showFeedTrash && feedSortMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setShowFeedTrash(false);
                    onChangeFeedSortMode(mode.id);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#0A0A0C] text-[#65FF00]'
                      : 'text-neutral-600 hover:text-neutral-950 hover:bg-neutral-100'
                  }`}
                >
                  {mode.id === 'para_voce' && <Sparkles className="w-3 h-3" />}
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-neutral-500">
            {feedSortMode === 'para_voce'
              ? 'Ordenado por BoxNerd, Fandoms, Wishlist e Compras'
              : feedSortMode === 'seguindo'
              ? 'Contas seguidas e suas publicações'
              : 'Mais recentes primeiro'}
          </span>
        </div>

        {/* Category Filter Tabs + Lixeira */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className="flex items-center gap-1.5 overflow-x-auto pb-1 flex-1 min-w-0"
            role="tablist"
            aria-label="Filtrar feed por categoria"
          >
            {CATEGORIES.map((category) => {
              const active = !showFeedTrash && selectedCategory === category;
              return (
                <button
                  key={category}
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setShowFeedTrash(false);
                    setSelectedCategory(category);
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#0A0A0C] text-[#65FF00]'
                      : 'bg-white text-neutral-600 border border-neutral-200 hover:text-neutral-900 hover:border-neutral-300'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowFeedTrash((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              showFeedTrash
                ? 'bg-[#0A0A0C] text-[#65FF00]'
                : 'bg-white text-neutral-700 border border-neutral-200 hover:border-neutral-400'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Lixeira ({trashedPosts.length})</span>
          </button>
        </div>

        {selectedHashtagFilter && (
          <div className="flex items-center justify-between gap-2 bg-[#0A0A0C] text-white rounded-xl px-3.5 py-2 text-xs">
            <span>
              Filtrando por <strong className="text-[#65FF00]">#{selectedHashtagFilter}</strong>
            </span>
            <button
              type="button"
              onClick={() => setSelectedHashtagFilter(null)}
              className="text-neutral-300 hover:text-white underline text-[11px]"
            >
              Limpar #tag
            </button>
          </div>
        )}

        {/* Feed Trash Drawer / List or Feed Posts List */}
        {showFeedTrash ? (
          <section className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-neutral-100 pb-3">
              <div>
                <h2 className="font-display text-sm font-bold text-neutral-950">
                  Lixeira de Publicações
                </h2>
                <p className="text-xs text-neutral-500">
                  Restaure publicações removidas para o Feed ou exclua definitivamente.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFeedTrash(false)}
                className="text-xs font-semibold text-neutral-700 hover:underline"
              >
                Voltar ao Feed
              </button>
            </div>

            {trashedPosts.length === 0 ? (
              <p className="text-xs text-neutral-500 py-8 text-center">
                Nenhuma publicação na lixeira do Feed.
              </p>
            ) : (
              <div className="divide-y divide-neutral-100">
                {trashedPosts.map(({ post, deletedAt }) => (
                  <div
                    key={post.id}
                    className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-neutral-950 truncate">
                        {post.authorDisplayName} · {post.category}
                      </p>
                      <p className="text-xs text-neutral-600 line-clamp-1 mt-0.5">
                        {post.content}
                      </p>
                      <p className="text-[11px] text-neutral-400 mt-0.5">
                        Movida para lixeira em {deletedAt}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onRestoreTrashedPost(post.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold hover:bg-neutral-800"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Restaurar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onPermanentDeleteTrashedPost(post.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-neutral-200 text-xs font-semibold text-red-600 hover:border-red-300"
                      >
                        Excluir
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : filteredPosts.length === 0 ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-10 text-center">
            <p className="text-sm font-semibold text-neutral-900 mb-1">
              {posts.length === 0
                ? 'Feed zerado — você é o 1º usuário da rede'
                : 'Nenhuma publicação encontrada'}
            </p>
            <p className="text-xs text-neutral-500">
              {posts.length === 0
                ? 'Use o botão "+ Nova Publicação" acima para inaugurar o feed da comunidade.'
                : 'Ajuste o filtro ou a busca para ver outros itens da comunidade.'}
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {filteredPosts.map((post, postIdx) => {
              const savedEntry = wishlistItems.find((w) => w.sourcePostId === post.id);
              const isLiked = Boolean(savedEntry);
              const savedCollection = savedEntry
                ? collections.find((c) => c.id === savedEntry.collectionId)
                : undefined;
              const isPickerOpen = expandedPickerPostId === post.id;

              return (
                <div key={post.id} className="space-y-5">
                  <article
                    className="bg-white border border-neutral-200 rounded-xl overflow-hidden"
                  >
                  {/* Post Header */}
                  <div className="p-4 sm:p-5 pb-3 flex items-start gap-3.5">
                    <button
                      type="button"
                      onClick={() => onOpenUserProfile(post.authorUsername)}
                      title={`Ver perfil de ${post.authorDisplayName}`}
                      className="shrink-0 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0A0C] hover:scale-105 transition-transform"
                    >
                      <ArcadeAvatar
                        initials={post.authorInitials}
                        badge={post.authorBadge}
                        size="md"
                      />
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenUserProfile(post.authorUsername)}
                          className="font-display text-sm font-bold text-neutral-950 truncate hover:underline text-left"
                        >
                          {post.authorDisplayName}
                        </button>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {isLiked && savedCollection && (
                            <button
                              onClick={() =>
                                setExpandedPickerPostId(isPickerOpen ? null : post.id)
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-900 bg-[#65FF00]/25 border border-[#5CE600] px-2.5 py-0.5 rounded-md whitespace-nowrap shrink-0"
                            >
                              <Check className="w-3 h-3 text-neutral-900" />
                              <span>{savedCollection.name}</span>
                            </button>
                          )}
                          {post.authorUsername !== user.username && (
                            <button
                              type="button"
                              onClick={() => onOpenReportPost(post)}
                              title="Denunciar publicação ou bloquear usuário"
                              aria-label="Denunciar publicação"
                              className="p-1.5 rounded-lg text-neutral-400 hover:text-amber-700 hover:bg-amber-50 transition-colors"
                            >
                              <Flag className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onMovePostToTrash(post.id)}
                            title="Mover publicação para a Lixeira"
                            aria-label="Mover publicação para a Lixeira"
                            className="p-1.5 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-neutral-500 mt-0.5 flex flex-wrap items-center gap-1">
                        <span>@{post.authorUsername}</span>
                        <span aria-hidden="true">·</span>
                        <span>{post.createdAt}</span>
                        <span aria-hidden="true">·</span>
                        <span>{post.category}</span>
                        {post.storeName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{post.storeName}</span>
                          </>
                        )}
                        {feedSortMode === 'para_voce' &&
                          recommendationReasons[post.id] && (
                            <span className="ml-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-800">
                              <Sparkles className="w-2.5 h-2.5" />
                              {recommendationReasons[post.id]}
                            </span>
                          )}
                      </p>
                    </div>
                  </div>

                  {/* Post Text + Hashtags + YouTube-style Product Pin */}
                  <div className="px-4 sm:px-5 pb-3 space-y-2.5">
                    <p className="text-sm text-neutral-800 leading-relaxed">{post.content}</p>

                    {post.hashtags && post.hashtags.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {post.hashtags.map((rawTag) => {
                          const cleanTag = rawTag.replace(/^#+/, '').toLowerCase();
                          const activeTag = selectedHashtagFilter === cleanTag;
                          return (
                            <button
                              key={cleanTag}
                              type="button"
                              onClick={() =>
                                setSelectedHashtagFilter(activeTag ? null : cleanTag)
                              }
                              className={`text-xs font-semibold transition-colors ${
                                activeTag
                                  ? 'text-[#0A0A0C] bg-[#65FF00] px-2 py-0.5 rounded'
                                  : 'text-emerald-700 hover:text-emerald-900 hover:underline'
                              }`}
                            >
                              #{cleanTag}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* YouTube-style Pinned Product Card (Store product or external link) */}
                    {(() => {
                      const pinnedStoreProd = post.pinnedProductId
                        ? availablePinProducts.find((p) => p.id === post.pinnedProductId)
                        : undefined;
                      const safeExtUrl = sanitizeSafeExternalUrl(post.pinnedExternalUrl);
                      if (!pinnedStoreProd && !safeExtUrl) return null;

                      if (pinnedStoreProd) {
                        return (
                          <button
                            type="button"
                            onClick={() => onOpenPinnedProduct?.(pinnedStoreProd.id)}
                            className="w-full p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 hover:border-neutral-900 transition-colors flex items-center justify-between gap-3 text-left"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-10 h-10 rounded-lg overflow-hidden bg-white border border-neutral-200 shrink-0">
                                <SafeImage
                                  src={pinnedStoreProd.image}
                                  alt={pinnedStoreProd.title}
                                  className="w-full h-full object-cover"
                                  fallbackLabel={pinnedStoreProd.title}
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1">
                                  <Pin className="w-2.5 h-2.5 text-neutral-700" />
                                  <span>Produto fixado · {pinnedStoreProd.storeName}</span>
                                </p>
                                <p className="text-xs font-bold text-neutral-950 truncate">
                                  {pinnedStoreProd.title}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono text-xs font-extrabold text-neutral-950 tabular-nums">
                                {formatBRL(pinnedStoreProd.price)}
                              </span>
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-[11px] font-bold">
                                <ShoppingBag className="w-3 h-3" />
                                Ver
                              </span>
                            </div>
                          </button>
                        );
                      }

                      return (
                        <a
                          href={safeExtUrl!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 hover:border-neutral-900 transition-colors flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-9 h-9 rounded-lg bg-[#0A0A0C] text-[#65FF00] flex items-center justify-center shrink-0">
                              <Link2 className="w-4 h-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1">
                                <Pin className="w-2.5 h-2.5" />
                                <span>Produto fixado (link externo)</span>
                              </p>
                              <p className="text-xs font-bold text-neutral-950 truncate">
                                {post.pinnedProductLabel || safeExtUrl}
                              </p>
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-neutral-300 text-[11px] font-semibold text-neutral-800 shrink-0">
                            <span>Abrir</span>
                            <ExternalLink className="w-3 h-3" />
                          </span>
                        </a>
                      );
                    })()}
                  </div>

                  {/* Post Media & Legacy Linked Wishlist Item Strip */}
                  {post.image && (
                    <div className="border-y border-neutral-200 bg-neutral-100">
                      <button
                        type="button"
                        onClick={() => setLightboxPost(post)}
                        aria-label={`Visualizar foto completa de ${post.itemTitle || post.authorDisplayName}`}
                        className="relative group block w-full bg-[#0A0A0C] overflow-hidden cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#65FF00]"
                      >
                        <SafeImage
                          src={post.image}
                          alt={post.itemTitle || post.content}
                          className="w-full max-h-[460px] object-contain mx-auto block"
                          fallbackLabel={post.itemTitle}
                        />
                        <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/70 text-white text-[11px] font-medium opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm border border-white/15">
                          <Maximize2 className="w-3 h-3 text-[#65FF00]" />
                          Ver foto inteira
                        </span>
                      </button>
                      {(post.itemTitle || post.itemPrice) && (
                        <div className="px-4 sm:px-5 py-3 bg-neutral-50 border-t border-neutral-200 flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <p className="text-xs text-neutral-500 truncate">
                              {post.storeName || post.category}
                            </p>
                            <p className="text-sm font-semibold text-neutral-950 truncate">
                              {post.itemTitle}
                            </p>
                          </div>
                          {typeof post.itemPrice === 'number' && (
                            <div className="text-right shrink-0">
                              {post.oldPrice && (
                                <p className="text-[11px] text-neutral-400 line-through font-mono tabular-nums">
                                  {formatBRL(post.oldPrice)}
                                </p>
                              )}
                              <p className="text-sm font-bold text-neutral-950 font-mono tabular-nums">
                                {formatBRL(post.itemPrice)}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Social Action Bar: Curtir · Comentar · Compartilhar · Coleção */}
                  <div className="px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={() => handleLikeClick(post)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          isLiked
                            ? 'bg-[#65FF00] text-[#0A0A0C]'
                            : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 ${isLiked ? 'fill-[#0A0A0C]' : ''}`}
                        />
                        <span>{isLiked ? 'Curtido' : 'Curtir'}</span>
                        <span className="font-mono tabular-nums ml-0.5">
                          {isCloudConnected
                            ? post.likesCount
                            : post.likesCount + (isLiked ? 1 : 0)}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const inputEl = commentInputRefs.current[post.id];
                          if (inputEl) {
                            inputEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            inputEl.focus();
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-xs font-semibold text-neutral-700 transition-colors whitespace-nowrap shrink-0"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Comentar</span>
                        <span className="font-mono tabular-nums">
                          {post.comments.length}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setSharePostId((curr) => (curr === post.id ? null : post.id))
                        }
                        aria-expanded={sharePostId === post.id}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          sharePostId === post.id
                            ? 'bg-[#0A0A0C] text-[#65FF00]'
                            : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700'
                        }`}
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Compartilhar</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (!isLiked) {
                          onToggleLikeWishlist(post);
                        }
                        setExpandedPickerPostId(isPickerOpen ? null : post.id);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        isPickerOpen || isLiked
                          ? 'bg-[#0A0A0C] text-[#65FF00]'
                          : 'bg-white border border-neutral-200 text-neutral-700 hover:border-neutral-400'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>{isLiked ? 'Na Wishlist' : 'Wishlist'}</span>
                    </button>
                  </div>

                  {/* External Share Sheet (WhatsApp, Facebook, Instagram, Copiar) */}
                  {sharePostId === post.id && (
                    <div className="px-4 sm:px-5 py-3 bg-neutral-50 border-b border-neutral-200 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-neutral-900">
                          Compartilhar para fora da rede
                        </span>
                        <button
                          type="button"
                          onClick={() => setSharePostId(null)}
                          className="text-[11px] font-semibold text-neutral-500 hover:text-neutral-900"
                        >
                          Fechar
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(
                            `${buildShareText(post)} ${getShareUrl()}`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#10B981] text-white text-xs font-semibold hover:bg-emerald-600 transition-colors whitespace-nowrap"
                        >
                          <span>WhatsApp</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>

                        <a
                          href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                            getShareUrl()
                          )}&quote=${encodeURIComponent(buildShareText(post))}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1877F2] text-white text-xs font-semibold hover:bg-blue-600 transition-colors whitespace-nowrap"
                        >
                          <span>Facebook</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>

                        <a
                          href="https://www.instagram.com/"
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            handleCopyShare(
                              post,
                              'Legenda copiada! Cole nos Stories ou Direct do Instagram.'
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold hover:bg-neutral-800 transition-colors whitespace-nowrap"
                        >
                          <span>Instagram</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>

                        <button
                          type="button"
                          onClick={() => handleCopyShare(post)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-neutral-300 text-neutral-800 text-xs font-semibold hover:border-neutral-900 transition-colors whitespace-nowrap"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copiar link/texto</span>
                        </button>

                        {typeof navigator !== 'undefined' &&
                          typeof navigator.share === 'function' && (
                            <button
                              type="button"
                              onClick={() => void handleNativeShare(post)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-neutral-300 text-neutral-800 text-xs font-semibold hover:border-neutral-900 transition-colors whitespace-nowrap"
                            >
                              <Share2 className="w-3 h-3" />
                              <span>Mais apps</span>
                            </button>
                          )}
                      </div>
                      {shareFeedback?.postId === post.id && (
                        <p className="text-[11px] font-semibold text-emerald-700">
                          {shareFeedback.text}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Inline Wishlist Priority Picker (simple wishlist in Perfil) */}
                  {isPickerOpen && savedEntry && (
                    <div className="px-4 sm:px-5 py-3 bg-neutral-50 border-b border-neutral-200">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-neutral-700 mr-1">
                            Prioridade na Wishlist:
                          </span>
                          {(
                            [
                              { id: 'alta', label: 'Desejo Urgente' },
                              { id: 'media', label: 'Na Mira' },
                              { id: 'adquirido', label: 'Adquirido' },
                            ] as { id: WishlistPriority; label: string }[]
                          ).map((p) => (
                            <button
                              key={p.id}
                              onClick={() =>
                                onUpdateWishlistEntry(post.id, { priority: p.id })
                              }
                              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                                savedEntry.priority === p.id
                                  ? 'bg-[#65FF00] text-[#0A0A0C]'
                                  : 'bg-white border border-neutral-200 text-neutral-600 hover:text-neutral-900'
                              }`}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={onOpenCurtidasPerfil}
                          className="text-xs font-semibold text-neutral-900 underline underline-offset-2 hover:text-neutral-600 whitespace-nowrap"
                        >
                          Ver Curtidas no Perfil
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Feed Comments Section (Screenshot 1 inspired) */}
                  <div className="px-4 sm:px-5 py-3.5 space-y-3 bg-white">
                    {post.comments.length > 0 && (
                      <div className="space-y-2.5">
                        {post.comments.map((comment) => (
                          <div key={comment.id} className="flex items-start gap-2.5">
                            <ArcadeAvatar
                              initials={comment.authorInitials}
                              badge={comment.authorBadge}
                              size="mini"
                            />
                            <div className="flex-1 min-w-0 pt-0.5">
                              <div className="flex items-center gap-2 text-xs">
                                <span className="font-semibold text-neutral-900">
                                  @{comment.authorUsername}
                                </span>
                                <span className="text-neutral-400">{comment.createdAt}</span>
                              </div>
                              <p className="text-xs sm:text-sm text-neutral-700 mt-0.5 leading-snug">
                                {comment.text}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Add Comment Form */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const val = (commentDrafts[post.id] || '').trim();
                        if (!val) return;
                        onAddComment(post.id, val);
                        setCommentDrafts((prev) => ({ ...prev, [post.id]: '' }));
                      }}
                      className="flex items-center gap-2 pt-1"
                    >
                      <input
                        ref={(el) => {
                          commentInputRefs.current[post.id] = el;
                        }}
                        type="text"
                        value={commentDrafts[post.id] || ''}
                        onChange={(e) =>
                          setCommentDrafts((prev) => ({
                            ...prev,
                            [post.id]: e.target.value,
                          }))
                        }
                        placeholder="Escreva um comentário..."
                        aria-label={`Comentar na publicação de ${post.authorUsername}`}
                        className="flex-1 h-9 px-3 text-xs rounded-lg bg-neutral-50 border border-neutral-200 text-neutral-900 placeholder:text-neutral-500 focus:outline-none focus:bg-white focus:border-neutral-400"
                      />
                      <button
                        type="submit"
                        aria-label="Enviar comentário"
                        className="h-9 px-3 rounded-lg bg-neutral-900 text-white text-xs font-semibold hover:bg-neutral-800 transition-colors inline-flex items-center gap-1 shrink-0"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Comentar</span>
                      </button>
                    </form>
                  </div>
                </article>

                {(postIdx + 1) % 2 === 0 && (
                  <div className="xl:hidden">
                    <AdSenseSlot variant="feed" />
                  </div>
                )}
              </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Sidebar Column */}
      <aside className="space-y-5 xl:sticky xl:top-20">
        {/* Desktop Top-Right Google AdSense Slot + Quick Ficha de Interesses CTA */}
        <div className="hidden xl:block space-y-3">
          <AdSenseSlot variant="sidebar" />
          <button
            type="button"
            onClick={() => onNavigate('entretenimento')}
            className="w-full py-2.5 px-4 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold hover:bg-neutral-800 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Abrir Ficha de Interesses</span>
          </button>
        </div>

        {/* Shortcut to Separate Lives & Reels Feed */}
        <section className="bg-[#0A0A0C] text-white rounded-xl p-5 border border-neutral-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#65FF00]">
              <Clapperboard className="w-4 h-4" />
              <span>Feed de Lives & Reels</span>
            </span>
            <span className="px-2 py-0.5 rounded bg-[#EF4444] text-white text-[10px] font-bold">
              AO VIVO
            </span>
          </div>
          <p className="text-xs text-neutral-300 leading-relaxed">
            Assista vídeos verticais 9:16 do Bazar, ganhe Moedas FN42 e resgate o cupom 2x1 de Natal na Caixa Box.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('lives')}
            className="w-full py-2.5 px-4 rounded-lg bg-[#65FF00] text-[#0A0A0C] text-xs font-bold hover:bg-[#5CE600] transition-colors"
          >
            Abrir Lives & Reels
          </button>
        </section>

        {/* Social Hub: Notificações, Mensagens e Cupons Ganhos + Nova mensagem */}
        <section
          aria-label="Notificações, mensagens e cupons"
          className="bg-white border border-neutral-200 rounded-xl p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-neutral-950">
              Central Rápida
            </h2>
            <button
              type="button"
              onClick={() => {
                setSocialTab('mensagens');
                setShowNewMessageComposer(true);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-[11px] font-semibold hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
            >
              <SquarePen className="w-3 h-3" />
              <span>Nova mensagem</span>
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Alternar notificações, mensagens e cupons"
            className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-neutral-100"
          >
            <button
              type="button"
              role="tab"
              aria-selected={socialTab === 'notificacoes'}
              onClick={() => setSocialTab('notificacoes')}
              className={`px-2 py-1.5 rounded-md text-[11px] font-semibold transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
                socialTab === 'notificacoes'
                  ? 'bg-white text-neutral-950 shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              <Bell className="w-3 h-3 shrink-0" />
              <span>Alertas</span>
              {unreadNotificationsCount > 0 && (
                <span className="font-mono text-[10px] text-[#10B981] tabular-nums">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={socialTab === 'mensagens'}
              onClick={() => setSocialTab('mensagens')}
              className={`px-2 py-1.5 rounded-md text-[11px] font-semibold transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
                socialTab === 'mensagens'
                  ? 'bg-white text-neutral-950 shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              <Mail className="w-3 h-3 shrink-0" />
              <span>Mensagens</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={socialTab === 'cupons'}
              onClick={() => setSocialTab('cupons')}
              className={`px-2 py-1.5 rounded-md text-[11px] font-semibold transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
                socialTab === 'cupons'
                  ? 'bg-white text-neutral-950 shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              <Ticket className="w-3 h-3 shrink-0" />
              <span>Cupons</span>
              <span className="font-mono text-[10px] text-neutral-500 tabular-nums">
                {earnedCoupons.length}
              </span>
            </button>
          </div>

          {socialTab === 'notificacoes' && (
            <div className="space-y-2">
              {unreadNotificationsCount > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={onMarkAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-600 hover:text-neutral-950"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Marcar todas como lidas</span>
                  </button>
                </div>
              )}
              {notifications.length === 0 ? (
                <p className="text-xs text-neutral-500 py-3 text-center">
                  Nenhuma notificação recente.
                </p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                  {notifications.map((notif) => (
                    <div
                      key={notif.id}
                      onClick={() => {
                        onMarkNotificationRead(notif.id);
                        if (notif.actorUsername) {
                          onOpenUserProfile(notif.actorUsername);
                        }
                      }}
                      className={`p-2.5 rounded-lg border cursor-pointer transition-colors space-y-0.5 ${
                        notif.read
                          ? 'bg-white border-neutral-200 hover:border-neutral-300'
                          : 'bg-neutral-50 border-neutral-300 hover:border-neutral-900'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-neutral-950 leading-snug">
                          {notif.title}
                        </p>
                        <span className="text-[10px] text-neutral-400 whitespace-nowrap shrink-0">
                          {notif.createdAt}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-600 leading-snug">
                        {notif.description}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {socialTab === 'mensagens' && (
            <div className="space-y-2.5">
              {directMessages.length === 0 ? (
                <p className="text-xs text-neutral-500 py-3 text-center">
                  Nenhuma mensagem ainda. Clique em Nova mensagem para conversar.
                </p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                  {directMessages.map((msg) => {
                    const isOutgoing = msg.senderUsername === user.username;
                    return (
                      <div
                        key={msg.id}
                        className="p-2.5 rounded-lg border border-neutral-200 bg-neutral-50 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenUserProfile(
                                isOutgoing
                                  ? msg.recipientUsername
                                  : msg.senderUsername
                              )
                            }
                            className="font-bold text-neutral-950 hover:underline truncate"
                          >
                            {isOutgoing
                              ? `Para @${msg.recipientUsername}`
                              : `De @${msg.senderUsername}`}
                          </button>
                          <span className="text-neutral-400 shrink-0">
                            {msg.createdAt}
                          </span>
                        </div>
                        <p className="text-xs text-neutral-700 leading-snug">
                          {msg.text}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {socialTab === 'cupons' && (
            <div className="space-y-2.5">
              {earnedCoupons.length === 0 ? (
                <p className="text-xs text-neutral-500 py-3 text-center">
                  Nenhum cupom desbloqueado ainda. Participe do feed e das lives para ganhar.
                </p>
              ) : (
                <div className="space-y-2">
                  {earnedCoupons.map((coupon) => (
                    <div
                      key={coupon.id}
                      className="p-2.5 rounded-lg border border-neutral-200 bg-neutral-50 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-neutral-950">
                            {coupon.code}
                          </span>
                          <span className="text-[10px] font-mono text-[#10B981] font-bold">
                            · {coupon.badgeText}
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-600 truncate">
                          {coupon.title}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('carrinho')}
                        className="px-2.5 py-1 rounded-md bg-white border border-neutral-200 hover:border-neutral-900 text-[11px] font-semibold text-neutral-800 whitespace-nowrap shrink-0"
                      >
                        Usar
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={onOpenCouponWallet}
                className="w-full py-2 px-3 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-xs font-semibold text-neutral-900 transition-colors"
              >
                Abrir Carteira de Cupons
              </button>
            </div>
          )}
        </section>
      </aside>

      {/* Floating Desktop Bottom-Right Quick Button for Nova mensagem */}
      <button
        type="button"
        onClick={() => {
          setSocialTab('mensagens');
          setShowNewMessageComposer(true);
        }}
        className="hidden xl:inline-flex fixed bottom-5 right-6 z-40 items-center gap-2 px-4 py-2.5 rounded-full bg-[#0A0A0C] text-white border border-neutral-700 shadow-lg hover:bg-neutral-800 transition-colors text-xs font-semibold whitespace-nowrap"
      >
        <span>Nova mensagem</span>
        <SquarePen className="w-4 h-4 text-[#65FF00]" />
      </button>

      {/* Nova Mensagem Composer Modal */}
      {showNewMessageComposer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Enviar nova mensagem"
          onClick={() => setShowNewMessageComposer(false)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSendMessageSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-neutral-200 rounded-2xl p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-extrabold text-neutral-950">
                Nova mensagem
              </h3>
              <button
                type="button"
                onClick={() => setShowNewMessageComposer(false)}
                aria-label="Fechar nova mensagem"
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-neutral-800">
                Destinatário
              </label>
              {creators.length > 0 ? (
                <div className="space-y-2">
                  <select
                    value={
                      creators.some((c) => c.username === messageRecipient)
                        ? messageRecipient
                        : '__custom__'
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      setMessageRecipient(val === '__custom__' ? '' : val);
                    }}
                    className="w-full h-10 px-3 text-xs rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-neutral-900"
                  >
                    {creators.map((c) => (
                      <option key={c.id} value={c.username}>
                        {c.displayName} (@{c.username})
                      </option>
                    ))}
                    <option value="__custom__">Digitar outro @usuario...</option>
                  </select>
                  {!creators.some((c) => c.username === messageRecipient) && (
                    <input
                      type="text"
                      required
                      value={messageRecipient}
                      onChange={(e) =>
                        setMessageRecipient(e.target.value.replace(/^@/, ''))
                      }
                      placeholder="@usuario"
                      className="w-full h-10 px-3 text-xs rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-neutral-900"
                    />
                  )}
                </div>
              ) : (
                <input
                  type="text"
                  required
                  value={messageRecipient}
                  onChange={(e) =>
                    setMessageRecipient(e.target.value.replace(/^@/, ''))
                  }
                  placeholder="@usuario da rede FN42"
                  className="w-full h-10 px-3 text-xs rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-neutral-900"
                />
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-neutral-800">
                Mensagem
              </label>
              <textarea
                rows={3}
                required
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Escreva sua mensagem para o colecionador..."
                className="w-full p-3 text-sm rounded-lg border border-neutral-300 focus:outline-none focus:border-neutral-900 resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewMessageComposer(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-neutral-600 hover:bg-neutral-100"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold hover:bg-neutral-800"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Enviar mensagem</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Full Photo Lightbox Modal */}
      {lightboxPost && lightboxPost.image && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxPost.itemTitle || 'Visualizar foto'}
          onClick={() => setLightboxPost(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full flex flex-col items-center gap-3"
          >
            <div className="w-full flex items-center justify-between gap-4 text-white px-1">
              <div className="min-w-0">
                <p className="text-sm font-display font-bold truncate">
                  {lightboxPost.itemTitle || lightboxPost.authorDisplayName}
                </p>
                <p className="text-xs text-neutral-400 truncate">
                  @{lightboxPost.authorUsername}
                  {lightboxPost.storeName ? ` · ${lightboxPost.storeName}` : ''}
                  {typeof lightboxPost.itemPrice === 'number'
                    ? ` · ${formatBRL(lightboxPost.itemPrice)}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxPost(null)}
                aria-label="Fechar visualização da foto"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 border border-white/15"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="w-full bg-[#0A0A0C] border border-neutral-800 rounded-2xl overflow-hidden flex items-center justify-center p-2">
              <SafeImage
                src={lightboxPost.image}
                alt={lightboxPost.itemTitle || lightboxPost.content}
                className="max-w-full max-h-[80vh] object-contain"
                fallbackLabel={lightboxPost.itemTitle}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
