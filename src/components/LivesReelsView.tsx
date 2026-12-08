import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Coins,
  Eye,
  Heart,
  MessageCircle,
  Play,
  Plus,
  Radio,
  Send,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Ticket,
  Trash2,
  Upload,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ASSETS, formatBRL } from '../data/seed';
import {
  CollectionBoard,
  ItemCategory,
  LiveProduct,
  LiveShoppingStream,
  NavSection,
  PlatformCoupon,
  UserProfile,
  WishlistItem,
} from '../types';
import { compressImageFileToDataUrl } from '../utils/imageUpload';
import { ArcadeAvatar } from './ArcadeAvatar';
import { SafeImage } from './SafeImage';

export interface AvailableLiveProductOption {
  id: string;
  title: string;
  price: number;
  oldPrice?: number;
  category: ItemCategory;
  image: string;
}

export interface CreateLiveStreamInput {
  formatType: 'live' | 'reel';
  title: string;
  durationLabel?: string;
  couponCode: string;
  coverImage: string;
  products: LiveProduct[];
}

interface LivesReelsViewProps {
  streams: LiveShoppingStream[];
  availableProducts?: AvailableLiveProductOption[];
  coupons?: PlatformCoupon[];
  collections: CollectionBoard[];
  wishlistItems: WishlistItem[];
  user: UserProfile;
  selectedCouponCode: string | null;
  searchQuery: string;
  openComposerInitially?: boolean;
  onComposerOpened?: () => void;
  onCreateStream?: (input: CreateLiveStreamInput) => void;
  onDeleteStream?: (streamId: string) => void;
  onSendLiveChat?: (streamId: string, text: string) => void;
  onAddLiveProductToCart: (product: LiveProduct, storeName: string) => void;
  onSaveLiveProductToWishlist: (
    product: LiveProduct,
    storeName: string,
    collectionId: string
  ) => void;
  onLiveHeartBoost: () => void;
  onOpenCouponWallet: () => void;
  onNavigate: (section: NavSection) => void;
  onOpenUserProfile?: (username: string) => void;
}

type FormatFilter = 'all' | 'live' | 'reel';

const AUTO_LIVE_COMMENTS: { user: string; text: string }[] = [
  { user: 'ana_otaku', text: 'Esse cupom NATALBOX2X1 tá absurdo demais!' },
  { user: 'GrandLineCast', text: 'Acabei de curtir e peguei +10 Moedas FN42!' },
  { user: 'NoturnoReviews', text: 'Mostra o detalhe da caixa de perto!' },
  { user: 'rafael_gunpla', text: 'Frete grátis já ativado aqui no carrinho!' },
  { user: 'moderador_01', text: 'Quem bater 180 XP libera Compre 1 e Leve 2 na Box.' },
  { user: 'EstanteOtakuBR', text: 'Qualidade absurda, já garanti o meu na sacola!' },
  { user: 'taverna_player', text: 'Troquei 40 XP por +80 Moedas FN42 agora mesmo!' },
  { user: 'pixel_retro', text: 'Anúncio patrocinado pagando os cupons salvou hoje.' },
];

export function LivesReelsView({
  streams,
  availableProducts = [],
  coupons = [],
  collections,
  wishlistItems,
  user,
  selectedCouponCode,
  searchQuery,
  openComposerInitially,
  onComposerOpened,
  onCreateStream,
  onDeleteStream,
  onSendLiveChat,
  onAddLiveProductToCart,
  onSaveLiveProductToWishlist,
  onLiveHeartBoost,
  onOpenCouponWallet,
  onNavigate,
  onOpenUserProfile,
}: LivesReelsViewProps) {
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [progressTick, setProgressTick] = useState(22);
  const [heartCounts, setHeartCounts] = useState<Record<string, number>>({});
  const [likedStreams, setLikedStreams] = useState<Record<string, boolean>>({});
  const [followedHosts, setFollowedHosts] = useState<Record<string, boolean>>({});
  const [chatExtras, setChatExtras] = useState<
    Record<string, { id: string; user: string; text: string }[]>
  >({});
  const [chatInput, setChatInput] = useState('');
  const [showOverlayComments, setShowOverlayComments] = useState(true);
  const [showBagDrawer, setShowBagDrawer] = useState(false);
  const [selectedBagCollectionId, setSelectedBagCollectionId] = useState(
    collections[0]?.id || ''
  );

  // Seller Live / Reel Creator Modal State
  const [showCreatorModal, setShowCreatorModal] = useState(false);
  const [newFormatType, setNewFormatType] = useState<'live' | 'reel'>('live');
  const [newTitle, setNewTitle] = useState('');
  const [newDuration, setNewDuration] = useState('0:35');
  const [newCouponCode, setNewCouponCode] = useState(
    selectedCouponCode || coupons[0]?.code || 'BIG_BOX_FN42'
  );
  const [newCoverImage, setNewCoverImage] = useState<string>(ASSETS.mecha);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [customBagProducts, setCustomBagProducts] = useState<LiveProduct[]>([]);
  const [customProdTitle, setCustomProdTitle] = useState('');
  const [customProdPrice, setCustomProdPrice] = useState('');
  const [customProdCategory, setCustomProdCategory] =
    useState<ItemCategory>('Figures');
  const [customProdImage, setCustomProdImage] = useState<string>(ASSETS.mecha);
  const [creatorError, setCreatorError] = useState<string | null>(null);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);

  const videoCommentsRef = useRef<HTMLDivElement>(null);
  const autoCommentCursorRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);
  const wheelCooldownRef = useRef<number>(0);

  useEffect(() => {
    if (openComposerInitially) {
      setShowCreatorModal(true);
      onComposerOpened?.();
    }
  }, [openComposerInitially, onComposerOpened]);

  const q = searchQuery.trim().toLowerCase();
  const filteredStreams = streams.filter((stream) => {
    const matchesFormat =
      formatFilter === 'all' ||
      (stream.formatType || 'live') === formatFilter;
    const matchesSearch =
      !q ||
      stream.title.toLowerCase().includes(q) ||
      stream.hostDisplayName.toLowerCase().includes(q) ||
      stream.products.some((p) => p.title.toLowerCase().includes(q));
    return matchesFormat && matchesSearch;
  });

  const safeIndex =
    filteredStreams.length > 0
      ? Math.min(activeIndex, filteredStreams.length - 1)
      : 0;
  const activeStream = filteredStreams[safeIndex];

  const activeComments = activeStream
    ? [...activeStream.chatMessages, ...(chatExtras[activeStream.id] || [])]
    : [];

  useEffect(() => {
    if (!isPlaying || !activeStream) return;
    const timer = setInterval(() => {
      setProgressTick((prev) => (prev >= 100 ? 0 : prev + 2));
    }, 450);
    return () => clearInterval(timer);
  }, [isPlaying, activeStream?.id]);

  // Rolling live comments simulation directly on top of the active video
  useEffect(() => {
    if (!isPlaying || !activeStream) return;
    const streamId = activeStream.id;
    const commentTimer = setInterval(() => {
      const sample =
        AUTO_LIVE_COMMENTS[
          autoCommentCursorRef.current % AUTO_LIVE_COMMENTS.length
        ];
      autoCommentCursorRef.current += 1;
      setChatExtras((prev) => {
        const current = prev[streamId] || [];
        const nextList = [
          ...current,
          {
            id: `live-msg-${Date.now()}-${autoCommentCursorRef.current}`,
            user: sample.user,
            text: sample.text,
          },
        ].slice(-18);
        return { ...prev, [streamId]: nextList };
      });
    }, 2400);
    return () => clearInterval(commentTimer);
  }, [isPlaying, activeStream?.id]);

  // Keep rolling comments anchored to the newest message at the bottom
  useEffect(() => {
    if (videoCommentsRef.current) {
      videoCommentsRef.current.scrollTop =
        videoCommentsRef.current.scrollHeight;
    }
  }, [activeComments.length, activeStream?.id]);

  const handleStep = (delta: number) => {
    if (filteredStreams.length === 0) return;
    setActiveIndex(
      (prev) => (prev + delta + filteredStreams.length) % filteredStreams.length
    );
    setProgressTick(10);
    setIsPlaying(true);
    setShowBagDrawer(false);
  };

  const handleHeartReaction = () => {
    if (!activeStream) return;
    setLikedStreams((prev) => ({ ...prev, [activeStream.id]: true }));
    setHeartCounts((prev) => ({
      ...prev,
      [activeStream.id]: (prev[activeStream.id] || 0) + 1,
    }));
    onLiveHeartBoost();
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStream) return;
    const text = chatInput.trim();
    if (!text) return;
    if (onSendLiveChat) {
      onSendLiveChat(activeStream.id, text);
    } else {
      setChatExtras((prev) => ({
        ...prev,
        [activeStream.id]: [
          ...(prev[activeStream.id] || []),
          { id: `chat-${Date.now()}`, user: user.username, text },
        ].slice(-18),
      }));
    }
    setChatInput('');
  };

  const handleOpenCreator = () => {
    setCreatorError(null);
    setNewCouponCode(selectedCouponCode || coupons[0]?.code || 'BIG_BOX_FN42');
    setShowCreatorModal(true);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingMedia(true);
    setCreatorError(null);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 720, 0.84);
      setNewCoverImage(dataUrl);
    } catch (err) {
      setCreatorError(
        err instanceof Error ? err.message : 'Falha ao carregar imagem.'
      );
    } finally {
      setIsUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleCustomProdUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingMedia(true);
    setCreatorError(null);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 720, 0.84);
      setCustomProdImage(dataUrl);
    } catch (err) {
      setCreatorError(
        err instanceof Error ? err.message : 'Falha ao carregar foto do item.'
      );
    } finally {
      setIsUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleAddCustomBagProduct = () => {
    const cleanTitle = customProdTitle.trim();
    const parsedPrice = Number(customProdPrice.replace(',', '.'));
    if (!cleanTitle) {
      setCreatorError('Informe o nome do produto para colocar na sacolinha.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setCreatorError('Informe um preço válido maior que zero para o produto.');
      return;
    }
    const nextItem: LiveProduct = {
      id: `live-item-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: cleanTitle,
      price: Number(parsedPrice.toFixed(2)),
      stockLeft: 10,
      category: customProdCategory,
      image: customProdImage.trim() || ASSETS.mecha,
    };
    setCustomBagProducts((prev) => [...prev, nextItem]);
    setCustomProdTitle('');
    setCustomProdPrice('');
    setCreatorError(null);
  };

  const handleToggleCatalogProduct = (productId: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const handleSubmitStream = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateStream) return;
    const cleanTitle = newTitle.trim();
    if (cleanTitle.length < 3) {
      setCreatorError('Dê um título de pelo menos 3 caracteres para sua Live ou Reel.');
      return;
    }
    const chosenCatalogProducts: LiveProduct[] = availableProducts
      .filter((p) => selectedProductIds.includes(p.id))
      .map((p) => ({
        id: p.id,
        title: p.title,
        price: p.price,
        oldPrice: p.oldPrice,
        stockLeft: 12,
        category: p.category,
        image: p.image,
      }));
    const finalProducts = [...customBagProducts, ...chosenCatalogProducts];

    onCreateStream({
      formatType: newFormatType,
      title: cleanTitle,
      durationLabel:
        newFormatType === 'reel' ? newDuration.trim() || '0:35' : undefined,
      couponCode: newCouponCode.trim() || 'BIG_BOX_FN42',
      coverImage: newCoverImage.trim() || ASSETS.mecha,
      products: finalProducts,
    });

    setShowCreatorModal(false);
    setNewTitle('');
    setSelectedProductIds([]);
    setCustomBagProducts([]);
    setCreatorError(null);
    setFormatFilter('all');
    setActiveIndex(0);
    setIsPlaying(true);
  };

  const meetsHolidayGate = user.level >= 2 || user.xp >= 180;

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-5 space-y-4">
      {/* Compact Single-Row Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-200">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-xl font-extrabold tracking-tight text-neutral-950">
            Lives & Reels
          </h1>

          <div
            className="inline-flex items-center gap-1 p-1 bg-white border border-neutral-200 rounded-lg"
            role="tablist"
            aria-label="Filtrar Lives e Reels"
          >
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'live', label: 'Ao Vivo' },
                { id: 'reel', label: 'Reels' },
              ] as { id: FormatFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={formatFilter === tab.id}
                onClick={() => {
                  setFormatFilter(tab.id);
                  setActiveIndex(0);
                }}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  formatFilter === tab.id
                    ? 'bg-[#0A0A0C] text-[#65FF00]'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0A0A0C] text-white text-xs font-mono tabular-nums">
            <span className="text-[#65FF00] font-bold">Nv.{user.level}</span>
            <span className="text-neutral-600">·</span>
            <span>{user.xp} XP</span>
            <span className="text-neutral-600">·</span>
            <span className="inline-flex items-center gap-1 text-[#F59E0B] font-bold">
              <Coins className="w-3.5 h-3.5" />
              {user.coins}
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenCouponWallet}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#65FF00] text-[#0A0A0C] text-xs font-bold hover:bg-[#5CE600] transition-colors whitespace-nowrap"
          >
            <Ticket className="w-3.5 h-3.5" />
            <span>{selectedCouponCode ? selectedCouponCode : 'Cupons'}</span>
          </button>

          {onCreateStream && (
            <button
              type="button"
              onClick={handleOpenCreator}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 transition-colors whitespace-nowrap"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Iniciar Live / Reel</span>
            </button>
          )}
        </div>
      </div>

      {!activeStream ? (
        <div className="bg-white border border-neutral-200 rounded-xl p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-[#0A0A0C] text-[#65FF00] flex items-center justify-center mx-auto">
            <Video className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-bold text-neutral-950">
              {streams.length === 0
                ? 'Nenhuma Live ou Reel publicado ainda'
                : 'Nenhuma Live ou Reel encontrado neste filtro'}
            </p>
            <p className="text-xs text-neutral-500 mt-1 max-w-md mx-auto">
              {streams.length === 0
                ? 'Como vendedor ou criador, você pode abrir uma Live demonstrativa ou publicar um Reel com foto de capa, cupom e sacolinha de produtos.'
                : 'Limpe a busca ou altere o filtro para assistir aos vídeos do Bazar.'}
            </p>
          </div>
          {onCreateStream && (
            <button
              type="button"
              onClick={handleOpenCreator}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Iniciar Live ou Publicar Reel</span>
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-3">
          {/* Centered 9:16 Vertical Stage (swipe or scroll to switch, no floating ^v arrows) */}
          <div className="flex items-center justify-center w-full">
            <div
              onTouchStart={(e) => {
                touchStartYRef.current = e.touches[0]?.clientY ?? null;
              }}
              onTouchEnd={(e) => {
                if (touchStartYRef.current === null) return;
                const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
                const delta = touchStartYRef.current - endY;
                touchStartYRef.current = null;
                if (Math.abs(delta) > 45) {
                  handleStep(delta > 0 ? 1 : -1);
                }
              }}
              onWheel={(e) => {
                if (Math.abs(e.deltaY) < 28) return;
                const now = Date.now();
                if (now - wheelCooldownRef.current < 420) return;
                wheelCooldownRef.current = now;
                handleStep(e.deltaY > 0 ? 1 : -1);
              }}
              className="relative w-full max-w-[356px] h-[630px] rounded-2xl overflow-hidden bg-[#0A0A0C] border border-neutral-800 shadow-xl flex flex-col justify-between select-none"
            >
              {/* Clickable Video Canvas (tap to play/pause) */}
              <button
                type="button"
                onClick={() => setIsPlaying((v) => !v)}
                aria-label={isPlaying ? 'Pausar transmissão' : 'Continuar transmissão'}
                className="absolute inset-0 w-full h-full focus:outline-none cursor-pointer"
              >
                <SafeImage
                  src={activeStream.coverImage}
                  alt={activeStream.title}
                  className={`w-full h-full object-cover transition-transform duration-700 ${
                    isPlaying ? 'scale-[1.03]' : 'scale-100 opacity-80'
                  }`}
                  fallbackLabel={activeStream.title}
                />
                <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/70 block" />
                {!isPlaying && (
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="w-14 h-14 rounded-full bg-black/70 border border-white/25 text-white flex items-center justify-center backdrop-blur-sm">
                      <Play className="w-6 h-6 fill-white ml-0.5" />
                    </span>
                  </span>
                )}
              </button>

              {/* Top Progress Line + Clean Host & Live Pill */}
              <div className="relative z-10 pointer-events-none">
                <div className="h-0.5 w-full bg-white/20">
                  <div
                    className="h-full bg-[#65FF00] transition-all duration-300"
                    style={{ width: `${progressTick}%` }}
                  />
                </div>

                <div className="p-3.5 flex items-center justify-between gap-2 pointer-events-auto">
                  <div className="flex items-center gap-2 bg-black/55 backdrop-blur-sm pl-1.5 pr-2.5 py-1 rounded-full border border-white/10 min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenUserProfile?.(activeStream.hostUsername)}
                      title={`Visitar perfil de ${activeStream.hostDisplayName}`}
                      className="flex items-center gap-2 min-w-0 text-left group focus:outline-none"
                    >
                      <div className="transition-transform group-hover:scale-105 shrink-0">
                        <ArcadeAvatar
                          initials={activeStream.hostInitials}
                          badge={activeStream.hostBadge}
                          size="mini"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-white truncate leading-tight group-hover:underline">
                          {activeStream.hostDisplayName}
                        </p>
                        <p className="text-[10px] text-neutral-300 font-mono tabular-nums leading-tight flex items-center gap-1">
                          <Eye className="w-2.5 h-2.5 text-[#65FF00]" />
                          {activeStream.viewersCount +
                            (heartCounts[activeStream.id] || 0)}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setFollowedHosts((prev) => ({
                          ...prev,
                          [activeStream.hostUsername]:
                            !prev[activeStream.hostUsername],
                        }))
                      }
                      className={`ml-1 px-2 py-0.5 rounded-full text-[10px] font-bold transition-colors whitespace-nowrap ${
                        followedHosts[activeStream.hostUsername]
                          ? 'bg-white/20 text-white'
                          : 'bg-[#65FF00] text-[#0A0A0C]'
                      }`}
                    >
                      {followedHosts[activeStream.hostUsername]
                        ? 'Seguindo'
                        : 'Seguir'}
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {(activeStream.formatType || 'live') === 'live' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#EF4444] text-white text-[10px] font-bold uppercase tracking-wider">
                        <Radio className="w-3 h-3" />
                        LIVE
                      </span>
                    ) : (
                      <span className="px-2 py-1 rounded-full bg-[#7C3AED] text-white text-[10px] font-bold font-mono tabular-nums">
                        REEL {activeStream.durationLabel || '0:35'}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsMuted((v) => !v)}
                      aria-label={isMuted ? 'Ativar áudio' : 'Silenciar áudio'}
                      className="w-7 h-7 rounded-full bg-black/55 text-white hover:bg-black/80 border border-white/15 flex items-center justify-center"
                    >
                      {isMuted ? (
                        <VolumeX className="w-3.5 h-3.5" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                    {onDeleteStream && activeStream.hostUsername === user.username && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteStream(activeStream.id);
                          setActiveIndex(0);
                          setShowBagDrawer(false);
                        }}
                        aria-label="Encerrar ou excluir transmissão"
                        title="Encerrar / excluir sua transmissão"
                        className="w-7 h-7 rounded-full bg-red-600/85 text-white hover:bg-red-700 border border-white/15 flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Bottom: Rolling Live Comments Overlay + #1 Product Card + Action Rail + Video Comment Bar */}
              <div className="relative z-10 p-3.5 space-y-2.5 pointer-events-none">
                <div className="flex items-end justify-between gap-2.5">
                  <div className="flex-1 min-w-0 space-y-2 pointer-events-auto">
                    {/* Live Rolling Comments Stream Directly Over the Video */}
                    {showOverlayComments && (
                      <div
                        ref={videoCommentsRef}
                        aria-live="polite"
                        aria-label="Comentários ao vivo rolando sobre o vídeo"
                        className="max-h-[120px] overflow-y-auto space-y-1.5 pr-1 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                        style={{
                          maskImage:
                            'linear-gradient(to bottom, transparent 0%, black 26%, black 100%)',
                          WebkitMaskImage:
                            'linear-gradient(to bottom, transparent 0%, black 26%, black 100%)',
                        }}
                      >
                        {activeComments.map((msg) => {
                          const isOwn = msg.user === user.username;
                          const isMod =
                            msg.user === 'moderador_01' ||
                            msg.user === activeStream.hostUsername;
                          return (
                            <div
                              key={msg.id}
                              className="inline-block max-w-full rounded-lg bg-black/50 backdrop-blur-[2px] px-2.5 py-1 text-[11px] leading-snug text-white shadow-sm"
                            >
                              <span
                                className={`font-bold mr-1.5 ${
                                  isOwn
                                    ? 'text-[#65FF00]'
                                    : isMod
                                    ? 'text-[#F59E0B]'
                                    : 'text-[#65FF00]'
                                }`}
                              >
                                @{msg.user}
                              </span>
                              <span className="text-white/95 break-words">
                                {msg.text}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <p className="text-xs font-semibold text-white leading-snug line-clamp-1 drop-shadow">
                      {activeStream.title}
                    </p>

                    {activeStream.products[0] && (
                      <div className="bg-white rounded-xl p-2 shadow-lg flex items-center gap-2.5">
                        <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-neutral-100 shrink-0">
                          <SafeImage
                            src={activeStream.products[0].image}
                            alt={activeStream.products[0].title}
                            className="w-full h-full object-cover"
                            fallbackLabel={activeStream.products[0].title}
                          />
                          <span className="absolute top-0 left-0 px-1 py-0.5 bg-[#0A0A0C] text-[#65FF00] text-[9px] font-mono font-bold rounded-br">
                            #1
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[11px] font-bold text-neutral-950 truncate">
                            {activeStream.products[0].title}
                          </p>
                          <p className="font-mono text-xs font-extrabold text-[#10B981] tabular-nums">
                            {formatBRL(activeStream.products[0].price)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onAddLiveProductToCart(
                              activeStream.products[0],
                              activeStream.hostDisplayName
                            )
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-[11px] font-bold hover:bg-neutral-800 shrink-0"
                        >
                          Comprar
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Action Rail (Sacolinha on top of +5XP Heart) */}
                  <div className="flex flex-col items-center gap-2 shrink-0 pb-0.5 pointer-events-auto">
                    <button
                      type="button"
                      onClick={() => setShowBagDrawer((v) => !v)}
                      aria-label="Abrir sacolinha de produtos da live"
                      aria-expanded={showBagDrawer}
                      className="flex flex-col items-center gap-0.5 text-white"
                    >
                      <span
                        className={`relative w-9 h-9 rounded-full flex items-center justify-center border transition-all active:scale-90 ${
                          showBagDrawer
                            ? 'bg-[#65FF00] border-[#65FF00] text-[#0A0A0C]'
                            : 'bg-black/65 border-[#65FF00]/70 text-[#65FF00] hover:bg-black/85'
                        }`}
                      >
                        <ShoppingBag className="w-4 h-4" />
                        <span
                          className={`absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-mono font-extrabold flex items-center justify-center tabular-nums ${
                            showBagDrawer
                              ? 'bg-[#0A0A0C] text-[#65FF00]'
                              : 'bg-[#65FF00] text-[#0A0A0C]'
                          }`}
                        >
                          {activeStream.products.length}
                        </span>
                      </span>
                      <span className="text-[10px] font-mono font-bold text-[#65FF00] inline-flex items-center gap-0.5">
                        <Sparkles className="w-2.5 h-2.5" />
                        Sacola
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleHeartReaction}
                      aria-label="Curtir vídeo e ganhar +5 XP e +10 Moedas"
                      className="flex flex-col items-center gap-0.5 text-white"
                    >
                      <span
                        className={`w-9 h-9 rounded-full flex items-center justify-center border transition-transform active:scale-90 ${
                          likedStreams[activeStream.id]
                            ? 'bg-[#EF4444] border-[#EF4444]'
                            : 'bg-black/60 border-white/20 hover:bg-black/80'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            likedStreams[activeStream.id] ? 'fill-white' : ''
                          }`}
                        />
                      </span>
                      <span className="text-[10px] font-mono font-bold tabular-nums">
                        +5XP
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowOverlayComments((v) => !v)}
                      aria-label={
                        showOverlayComments
                          ? 'Ocultar comentários no vídeo'
                          : 'Mostrar comentários no vídeo'
                      }
                      className="flex flex-col items-center gap-0.5 text-white"
                    >
                      <span
                        className={`w-9 h-9 rounded-full flex items-center justify-center border transition-colors ${
                          showOverlayComments
                            ? 'bg-[#65FF00] border-[#65FF00] text-[#0A0A0C]'
                            : 'bg-black/60 border-white/20 text-white'
                        }`}
                      >
                        <MessageCircle className="w-4 h-4" />
                      </span>
                      <span className="text-[10px] font-mono font-bold tabular-nums">
                        {activeComments.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={onOpenCouponWallet}
                      aria-label="Escolher cupons"
                      className="flex flex-col items-center gap-0.5 text-white"
                    >
                      <span className="w-9 h-9 rounded-full bg-black/60 border border-white/20 hover:bg-black/80 flex items-center justify-center">
                        <Ticket className="w-4 h-4 text-[#65FF00]" />
                      </span>
                      <span className="text-[10px] font-mono font-bold">
                        Cupons
                      </span>
                    </button>

                    {activeStream.products[0] && (
                      <button
                        type="button"
                        onClick={() =>
                          onSaveLiveProductToWishlist(
                            activeStream.products[0],
                            activeStream.hostDisplayName,
                            selectedBagCollectionId
                          )
                        }
                        aria-label="Salvar item destaque na Wishlist"
                        className="flex flex-col items-center gap-0.5 text-white"
                      >
                        <span className="w-9 h-9 rounded-full bg-black/60 border border-white/20 hover:bg-black/80 flex items-center justify-center">
                          <Bookmark className="w-4 h-4" />
                        </span>
                        <span className="text-[10px] font-mono font-bold">
                          Salvar
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Live Comment Input directly on the bottom of the Video */}
                <form
                  onSubmit={handleSendChat}
                  className="pointer-events-auto flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Comentar na live ao vivo..."
                    aria-label="Comentar na live ao vivo"
                    className="flex-1 h-8 px-3 text-[11px] rounded-full bg-black/60 border border-white/20 text-white placeholder:text-neutral-300 backdrop-blur-sm focus:outline-none focus:border-[#65FF00]"
                  />
                  <button
                    type="submit"
                    aria-label="Enviar comentário na live"
                    className="h-8 w-8 rounded-full bg-[#65FF00] text-[#0A0A0C] hover:bg-[#5CE600] flex items-center justify-center shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>

              {/* In-Video Sacolinha Drawer */}
              {showBagDrawer && (
                <div className="absolute inset-x-0 bottom-0 z-20 bg-[#0A0A0C]/95 backdrop-blur-md border-t border-neutral-800 rounded-t-2xl p-3.5 space-y-2.5 max-h-[74%] flex flex-col">
                  <div className="flex items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-2">
                      <ShoppingBag className="w-4 h-4 text-[#65FF00]" />
                      <span className="text-xs font-display font-bold text-white">
                        Sacolinha da Live ({activeStream.products.length})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onNavigate('carrinho')}
                        className="text-[10px] font-bold text-[#65FF00] hover:underline"
                      >
                        Ver Carrinho
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowBagDrawer(false)}
                        aria-label="Fechar sacolinha da live"
                        className="w-6 h-6 rounded-full bg-white/10 text-white hover:bg-white/20 flex items-center justify-center"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Coupon & Folder Controls inside Drawer */}
                  <div className="flex items-center justify-between gap-2 text-[10px] shrink-0">
                    <button
                      type="button"
                      onClick={onOpenCouponWallet}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/10 text-[#65FF00] font-mono font-bold hover:bg-white/15 truncate"
                    >
                      <Ticket className="w-3 h-3 shrink-0" />
                      <span className="truncate">
                        {activeStream.couponCode === 'NATALBOX2X1' && !meetsHolidayGate
                          ? `Natal 2x1: ${user.xp}/180 XP`
                          : activeStream.couponCode}
                      </span>
                    </button>
                    <select
                      value={selectedBagCollectionId}
                      onChange={(e) => setSelectedBagCollectionId(e.target.value)}
                      aria-label="Pasta para salvar itens da live"
                      className="h-6 px-1.5 text-[10px] rounded-md border border-white/15 bg-neutral-900 text-neutral-200 focus:outline-none max-w-[140px]"
                    >
                      {collections.map((c) => (
                        <option key={c.id} value={c.id}>
                          Pasta: {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="overflow-y-auto space-y-2 pr-0.5">
                    {activeStream.products.map((product, index) => {
                      const isSaved = wishlistItems.some(
                        (w) =>
                          w.sourceStoreId === product.id ||
                          w.title === product.title
                      );
                      return (
                        <div
                          key={product.id}
                          className="flex items-center gap-2.5 p-2 rounded-xl bg-white/5 border border-white/10"
                        >
                          <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-neutral-800 shrink-0">
                            <SafeImage
                              src={product.image}
                              alt={product.title}
                              className="w-full h-full object-cover"
                              fallbackLabel={product.title}
                            />
                            <span className="absolute top-0 left-0 px-1 py-0.5 bg-[#65FF00] text-[#0A0A0C] text-[9px] font-mono font-bold rounded-br">
                              #{index + 1}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[11px] font-bold text-white truncate">
                              {product.title}
                            </p>
                            <p className="text-[11px] font-mono font-bold text-[#65FF00] tabular-nums">
                              {formatBRL(product.price)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                onSaveLiveProductToWishlist(
                                  product,
                                  activeStream.hostDisplayName,
                                  selectedBagCollectionId
                                )
                              }
                              aria-label="Salvar na Wishlist"
                              className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-colors ${
                                isSaved
                                  ? 'bg-[#65FF00] border-[#65FF00] text-[#0A0A0C]'
                                  : 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                              }`}
                            >
                              {isSaved ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Heart className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onAddLiveProductToCart(
                                  product,
                                  activeStream.hostDisplayName
                                )
                              }
                              className="px-2.5 h-7 rounded-lg bg-[#65FF00] text-[#0A0A0C] text-[10px] font-extrabold hover:bg-[#5CE600] inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <ShoppingCart className="w-3 h-3" />
                              <span>+ Carrinho</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {filteredStreams.length > 1 && (
            <div
              className="flex items-center justify-center gap-1.5 pt-1"
              role="tablist"
              aria-label="Selecionar transmissão ou reel"
            >
              {filteredStreams.map((stream, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={stream.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Abrir ${stream.title}`}
                    onClick={() => {
                      setActiveIndex(idx);
                      setProgressTick(10);
                      setIsPlaying(true);
                      setShowBagDrawer(false);
                    }}
                    className={`h-2 rounded-full transition-all ${
                      isActive
                        ? 'w-6 bg-[#0A0A0C]'
                        : 'w-2 bg-neutral-300 hover:bg-neutral-500'
                    }`}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Seller Live / Reel Creator Modal */}
      {showCreatorModal && onCreateStream && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Iniciar Live ou Publicar Reel"
        >
          <div className="bg-white border border-neutral-200 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-neutral-200 sticky top-0 bg-white z-10">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-[#0A0A0C] text-[#65FF00] flex items-center justify-center">
                  <Radio className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="font-display text-base font-extrabold text-neutral-950">
                    Estúdio do Vendedor · Live & Reel
                  </h2>
                  <p className="text-[11px] text-neutral-500">
                    Configure capa, cupom e produtos da sacolinha antes de ir ao ar
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreatorModal(false)}
                aria-label="Fechar estúdio"
                className="w-8 h-8 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitStream} className="p-5 space-y-5">
              {/* Format Toggle */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewFormatType('live')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors ${
                    newFormatType === 'live'
                      ? 'bg-[#0A0A0C] text-[#65FF00] border-[#0A0A0C]'
                      : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:border-neutral-400'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>Transmissão Ao Vivo (Live)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNewFormatType('reel')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors ${
                    newFormatType === 'reel'
                      ? 'bg-[#0A0A0C] text-[#65FF00] border-[#0A0A0C]'
                      : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:border-neutral-400'
                  }`}
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Publicar Reel (Curto)</span>
                </button>
              </div>

              {/* Title & Coupon */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                    Título da Live ou Reel
                  </label>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Ex: Unboxing BIG_BOX_FN42 + Figures exclusivas"
                    className="w-full h-9 px-3 rounded-lg border border-neutral-200 text-xs focus:outline-none focus:border-neutral-950"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                    Cupom em destaque
                  </label>
                  <select
                    value={newCouponCode}
                    onChange={(e) => setNewCouponCode(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg border border-neutral-200 text-xs bg-white focus:outline-none focus:border-neutral-950"
                  >
                    {coupons.map((c) => (
                      <option key={c.id} value={c.code}>
                        {c.code} ({c.badgeText})
                      </option>
                    ))}
                    {coupons.length === 0 && (
                      <option value="BIG_BOX_FN42">BIG_BOX_FN42</option>
                    )}
                  </select>
                </div>
              </div>

              {newFormatType === 'reel' && (
                <div className="max-w-[180px]">
                  <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                    Duração exibida no Reel
                  </label>
                  <input
                    type="text"
                    value={newDuration}
                    onChange={(e) => setNewDuration(e.target.value)}
                    placeholder="0:35"
                    className="w-full h-9 px-3 rounded-lg border border-neutral-200 text-xs font-mono focus:outline-none focus:border-neutral-950"
                  />
                </div>
              )}

              {/* Cover Upload & Presets */}
              <div className="space-y-2">
                <label className="block text-[11px] font-semibold text-neutral-700">
                  Foto de capa / vitrine vertical
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="w-16 h-24 rounded-lg overflow-hidden bg-neutral-100 border border-neutral-200 shrink-0">
                    <SafeImage
                      src={newCoverImage}
                      alt="Prévia da capa"
                      className="w-full h-full object-cover"
                      fallbackLabel="Capa"
                    />
                  </div>
                  <div className="flex-1 min-w-[210px] space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-bold cursor-pointer hover:bg-neutral-800">
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {isUploadingMedia ? 'Processando...' : 'Enviar foto do aparelho'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleCoverUpload}
                          className="hidden"
                        />
                      </label>
                      {[
                        { label: 'Mecha', url: ASSETS.mecha },
                        { label: 'Streetwear', url: ASSETS.streetwear },
                        { label: 'RPG', url: ASSETS.rpg },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setNewCoverImage(preset.url)}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                            newCoverImage === preset.url
                              ? 'border-neutral-950 bg-neutral-950 text-white'
                              : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-400'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                    <input
                      type="url"
                      value={newCoverImage.startsWith('data:') ? '' : newCoverImage}
                      onChange={(e) => setNewCoverImage(e.target.value)}
                      placeholder="Ou cole uma URL pública de imagem..."
                      className="w-full h-8 px-2.5 rounded-lg border border-neutral-200 text-xs focus:outline-none focus:border-neutral-950"
                    />
                  </div>
                </div>
              </div>

              {/* Sacolinha Product Selection */}
              <div className="space-y-3 pt-2 border-t border-neutral-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-950">
                    Produtos na Sacolinha ({selectedProductIds.length + customBagProducts.length})
                  </span>
                  <span className="text-[11px] text-neutral-500">
                    Selecione da loja ou adicione um item rápido
                  </span>
                </div>

                {availableProducts.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                    {availableProducts.map((prod) => {
                      const checked = selectedProductIds.includes(prod.id);
                      return (
                        <button
                          key={prod.id}
                          type="button"
                          onClick={() => handleToggleCatalogProduct(prod.id)}
                          className={`flex items-center gap-2.5 p-2 rounded-xl border text-left transition-colors ${
                            checked
                              ? 'border-[#0A0A0C] bg-emerald-50/70'
                              : 'border-neutral-200 bg-white hover:border-neutral-300'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-neutral-100 shrink-0">
                            <SafeImage
                              src={prod.image}
                              alt={prod.title}
                              className="w-full h-full object-cover"
                              fallbackLabel={prod.title}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[11px] font-bold text-neutral-950 truncate">
                              {prod.title}
                            </p>
                            <p className="text-[11px] font-mono font-bold text-[#10B981]">
                              {formatBRL(prod.price)}
                            </p>
                          </div>
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                              checked
                                ? 'bg-[#0A0A0C] text-[#65FF00]'
                                : 'border border-neutral-300 text-transparent'
                            }`}
                          >
                            <Check className="w-3 h-3" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Custom Bag Item Quick Builder */}
                <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2.5">
                  <p className="text-[11px] font-bold text-neutral-800">
                    + Adicionar produto avulso na sacolinha desta Live
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      type="text"
                      value={customProdTitle}
                      onChange={(e) => setCustomProdTitle(e.target.value)}
                      placeholder="Nome da figure ou item"
                      className="sm:col-span-2 h-8 px-2.5 rounded-lg border border-neutral-200 bg-white text-xs focus:outline-none focus:border-neutral-950"
                    />
                    <input
                      type="text"
                      value={customProdPrice}
                      onChange={(e) => setCustomProdPrice(e.target.value)}
                      placeholder="Preço (ex: 149,90)"
                      className="h-8 px-2.5 rounded-lg border border-neutral-200 bg-white text-xs font-mono focus:outline-none focus:border-neutral-950"
                    />
                    <select
                      value={customProdCategory}
                      onChange={(e) =>
                        setCustomProdCategory(e.target.value as ItemCategory)
                      }
                      className="h-8 px-2 rounded-lg border border-neutral-200 bg-white text-xs focus:outline-none focus:border-neutral-950"
                    >
                      <option value="Figures">Figures</option>
                      <option value="Mangás & HQs">Mangás & HQs</option>
                      <option value="Streetwear">Streetwear</option>
                      <option value="Games & Retro">Games & Retro</option>
                      <option value="RPG de Mesa">RPG de Mesa</option>
                      <option value="Humor">Humor</option>
                    </select>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-neutral-200 text-[11px] font-semibold text-neutral-800 cursor-pointer hover:border-neutral-400">
                      <Upload className="w-3 h-3" />
                      <span>Foto do item avulso</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleCustomProdUpload}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={handleAddCustomBagProduct}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-[11px] font-bold hover:bg-neutral-800"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Incluir na Sacolinha</span>
                    </button>
                  </div>

                  {customBagProducts.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {customBagProducts.map((item) => (
                        <span
                          key={item.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-neutral-200 text-[11px]"
                        >
                          <span className="font-semibold text-neutral-900">
                            {item.title}
                          </span>
                          <span className="font-mono text-[#10B981] font-bold">
                            {formatBRL(item.price)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setCustomBagProducts((prev) =>
                                prev.filter((p) => p.id !== item.id)
                              )
                            }
                            aria-label={`Remover ${item.title}`}
                            className="text-neutral-400 hover:text-red-600"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                Modo demonstrativo: a sala publica a capa enviada, chat interativo e sacolinha no seu navegador, sem transmissão de câmera/streaming RTMP externo.
              </div>

              {creatorError && (
                <p className="text-xs font-semibold text-red-600">
                  {creatorError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setShowCreatorModal(false)}
                  className="px-4 py-2 rounded-lg border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isUploadingMedia}
                  className="px-4 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 disabled:opacity-50"
                >
                  {newFormatType === 'live'
                    ? 'Iniciar Live Agora'
                    : 'Publicar Reel Agora'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
