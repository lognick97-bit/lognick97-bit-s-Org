import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Box,
  Check,
  Coins,
  CreditCard,
  Database,
  Dices,
  Gamepad2,
  Heart,
  Lock,
  LogIn,
  LogOut,
  Package,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smile,
  Sparkles,
  Star,
  Store,
  Ticket,
  Trash2,
  Truck,
  Upload,
  X,
} from 'lucide-react';
import {
  ANNUAL_BOX_DISCOUNT_RATE,
  ASSETS,
  BOX_FN42_PLANS,
  formatBRL,
} from '../data/seed';
import {
  ArcadeBadgeType,
  BoxPlanCycle,
  BoxPlanOption,
  BoxWeightTier,
  CartItem,
  CollectionBoard,
  FirebaseAuthUserSummary,
  ItemCategory,
  MarketplaceOrder,
  MarketplaceProduct,
  OrderShippingStatus,
  PaymentTransaction,
  PlatformCoupon,
  ProductReview,
  SellerStore,
  StoreOffer,
  UserProfile,
  WishlistItem,
} from '../types';
import {
  NewStoreProductInput,
  UpdateStoreProductInput,
} from '../services/marketplaceDb';
import { compressImageFileToDataUrl } from '../utils/imageUpload';
import { ArcadeBadgeText } from './ArcadeAvatar';
import { AdSenseSlot } from './AdSenseSlot';
import {
  ProductDetailModal,
  ProductDetailOffer,
} from './ProductDetailModal';
import { SafeImage } from './SafeImage';

export type { FirebaseAuthUserSummary };

interface LojasViewProps {
  offers: StoreOffer[];
  boxPlans: BoxPlanOption[];
  coupons: PlatformCoupon[];
  activeCouponCode: string | null;
  marketplaceProducts: MarketplaceProduct[];
  orders: MarketplaceOrder[];
  transactions: PaymentTransaction[];
  reviews: ProductReview[];
  collections: CollectionBoard[];
  wishlistItems: WishlistItem[];
  cartItems: CartItem[];
  user: UserProfile;
  authUser: FirebaseAuthUserSummary | null;
  sellerStore: SellerStore | null;
  requestedProductId?: string | null;
  onClearRequestedProduct?: () => void;
  requestedStoreTab?: StoreTab | null;
  onClearRequestedStoreTab?: () => void;
  isSyncingDb: boolean;
  searchQuery: string;
  onSaveOfferToWishlist: (offer: StoreOffer, collectionId: string) => void;
  onAddToCart: (offer: StoreOffer) => void;
  onAddConfiguredBoxToCart: (item: CartItem) => void;
  onUpdateBoxPlan: (weight: BoxWeightTier, updates: Partial<BoxPlanOption>) => void;
  onResetBoxPlans: () => void;
  onCreateSellerStore: (input: {
    storeName: string;
    storeBadge: ArcadeBadgeType;
  }) => Promise<void>;
  onSaveCoupon: (coupon: PlatformCoupon) => Promise<void>;
  onDeleteCoupon: (couponId: string) => Promise<void>;
  onSeedDefaultCoupons: () => Promise<void>;
  onOpenCouponWallet: () => void;
  onGoToColecoes: () => void;
  onGoToCarrinho: () => void;
  onSignInGoogle: () => void | Promise<void>;
  onSignOutGoogle: () => Promise<void>;
  onRefreshDb: () => Promise<void>;
  onRegisterProduct: (input: NewStoreProductInput) => Promise<void>;
  onUpdateProduct: (
    productId: string,
    input: UpdateStoreProductInput
  ) => Promise<void>;
  onUpdateProductStock: (productId: string, nextStock: number) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onAdvanceOrder: (
    order: MarketplaceOrder,
    trackingCode?: string
  ) => Promise<void>;
  onCancelOrRefundOrder: (
    order: MarketplaceOrder,
    action: 'cancelar' | 'reembolsar'
  ) => Promise<void>;
  onSubmitReview: (payload: {
    productId: string;
    rating: number;
    comment: string;
    variantLabel?: string;
    verifiedPurchase: boolean;
  }) => Promise<void>;
  onDeleteReview: (reviewId: string) => Promise<void>;
  onReportProduct: (offer: ProductDetailOffer) => void;
}

type StoreTab = 'vitrine' | 'box_oficial' | 'cupons' | 'cadastro' | 'banco';
type StoreSort = 'destaques' | 'menor_preco' | 'maior_preco' | 'frete_gratis';
type OrderHistoryFilter =
  | 'todos'
  | 'andamento'
  | 'entregues'
  | 'reembolsos'
  | 'cancelados';

const STORE_CATEGORIES: {
  id: 'Todos' | ItemCategory;
  label: string;
  Icon: typeof Sparkles;
}[] = [
  { id: 'Todos', label: 'Todos', Icon: Sparkles },
  { id: 'Figures', label: 'Figures', Icon: Box },
  { id: 'Mangás & HQs', label: 'Mangás', Icon: BookOpen },
  { id: 'Streetwear', label: 'Streetwear', Icon: Shirt },
  { id: 'Games & Retro', label: 'Games', Icon: Gamepad2 },
  { id: 'RPG de Mesa', label: 'RPG', Icon: Dices },
  { id: 'Humor', label: 'Humor', Icon: Smile },
];

const IMAGE_PRESETS = [
  { label: 'Mecha 1/100', url: ASSETS.mecha },
  { label: 'Box Mangá', url: ASSETS.manga },
  { label: 'Streetwear', url: ASSETS.streetwear },
  { label: 'Console Retrô', url: ASSETS.handheld },
  { label: 'Kit RPG', url: ASSETS.rpg },
];

const SHIPPING_STATUS_LABELS: Record<
  OrderShippingStatus,
  { label: string; color: string }
> = {
  aguardando_pagamento: {
    label: 'Aguardando Pagamento',
    color: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  pago: {
    label: 'Pago',
    color: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  em_separacao: {
    label: 'Em Separação',
    color: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  em_transito: {
    label: 'Em Trânsito',
    color: 'bg-purple-50 text-purple-800 border-purple-200',
  },
  entregue: {
    label: 'Entregue',
    color: 'bg-[#65FF00]/25 text-neutral-950 border-[#65FF00]',
  },
  cancelado: {
    label: 'Cancelado',
    color: 'bg-red-50 text-red-700 border-red-200',
  },
  reembolsado: {
    label: 'Reembolsado',
    color: 'bg-amber-50 text-amber-900 border-amber-300',
  },
};

const NEXT_ACTION_LABEL: Partial<Record<OrderShippingStatus, string>> = {
  aguardando_pagamento: 'Confirmar Pagamento',
  pago: 'Separar Estoque',
  em_separacao: 'Despachar (Frete)',
  em_transito: 'Marcar Entregue',
};

const EVENT_TYPE_LABELS: Record<PaymentTransaction['eventType'], string> = {
  criacao_pedido: 'Pedido Criado',
  pagamento_confirmado: 'Pagamento Confirmado',
  separacao_estoque: 'Separação na Loja',
  despacho_frete: 'Despacho & Rastreio',
  entrega_concluida: 'Entrega Concluída',
  pedido_cancelado: 'Pedido Cancelado',
  reembolso_solicitado: 'Reembolso & Estorno',
};

export function LojasView({
  offers,
  boxPlans,
  coupons,
  activeCouponCode,
  marketplaceProducts,
  orders,
  transactions,
  reviews,
  collections,
  wishlistItems,
  cartItems,
  user,
  authUser,
  sellerStore,
  requestedProductId,
  onClearRequestedProduct,
  requestedStoreTab,
  onClearRequestedStoreTab,
  isSyncingDb,
  searchQuery,
  onSaveOfferToWishlist,
  onAddToCart,
  onAddConfiguredBoxToCart,
  onUpdateBoxPlan,
  onResetBoxPlans,
  onCreateSellerStore,
  onSaveCoupon,
  onDeleteCoupon,
  onSeedDefaultCoupons,
  onOpenCouponWallet,
  onGoToColecoes,
  onGoToCarrinho,
  onSignInGoogle,
  onSignOutGoogle,
  onRefreshDb,
  onRegisterProduct,
  onUpdateProduct,
  onUpdateProductStock,
  onDeleteProduct,
  onAdvanceOrder,
  onCancelOrRefundOrder,
  onSubmitReview,
  onDeleteReview,
  onReportProduct,
}: LojasViewProps) {
  const effectiveBoxPlans =
    boxPlans.length >= 2 ? boxPlans : BOX_FN42_PLANS;

  const isOfficialOwner = Boolean(
    authUser?.emailVerified && authUser.email === 'lognick97@gmail.com'
  );

  const [activeTab, setActiveTab] = useState<StoreTab>('vitrine');
  const [selectedCategory, setSelectedCategory] = useState<'Todos' | ItemCategory>('Todos');
  const [storeSearch, setStoreSearch] = useState('');
  const [sortBy, setSortBy] = useState<StoreSort>('destaques');
  const [orderHistoryFilter, setOrderHistoryFilter] =
    useState<OrderHistoryFilter>('todos');
  const [showShippingBanner, setShowShippingBanner] = useState(true);
  const [selectedCollectionMap] = useState<
    Record<string, string>
  >({});
  const [selectedProductOffer, setSelectedProductOffer] =
    useState<ProductDetailOffer | null>(null);

  const effectiveTab: StoreTab =
    !isOfficialOwner && (activeTab === 'box_oficial' || activeTab === 'cupons')
      ? 'vitrine'
      : activeTab;

  useEffect(() => {
    if (!isOfficialOwner && (activeTab === 'box_oficial' || activeTab === 'cupons')) {
      setActiveTab('vitrine');
    }
  }, [isOfficialOwner, activeTab]);

  useEffect(() => {
    if (!requestedStoreTab) return;
    if (
      isOfficialOwner ||
      (requestedStoreTab !== 'box_oficial' && requestedStoreTab !== 'cupons')
    ) {
      setActiveTab(requestedStoreTab);
    }
    onClearRequestedStoreTab?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedStoreTab, isOfficialOwner]);

  // Box Ficha Nerd 42 Oficial state
  const [boxWeight, setBoxWeight] = useState<BoxWeightTier>('pesada');
  const [boxCycle, setBoxCycle] = useState<BoxPlanCycle>('mensal');
  const [boxEvalTarget, setBoxEvalTarget] = useState<BoxWeightTier>('pesada');
  const [boxEvalRating, setBoxEvalRating] = useState<number>(5);
  const [boxEvalComment, setBoxEvalComment] = useState('');
  const [boxEvalBusy, setBoxEvalBusy] = useState(false);
  const [boxEvalError, setBoxEvalError] = useState('');

  // Box inline editor state (fotos & preços)
  const [isEditingBox, setIsEditingBox] = useState(false);
  const [editBoxTitle, setEditBoxTitle] = useState('');
  const [editBoxPrice, setEditBoxPrice] = useState('');
  const [editBoxWeightLabel, setEditBoxWeightLabel] = useState('');
  const [editBoxTagline, setEditBoxTagline] = useState('');
  const [editBoxImage, setEditBoxImage] = useState('');
  const [boxEditorError, setBoxEditorError] = useState('');
  const [uploadingBoxPhoto, setUploadingBoxPhoto] = useState(false);

  // Exclusive Owner Coupons Editor State
  const [editingCouponId, setEditingCouponId] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [couponTitle, setCouponTitle] = useState('');
  const [couponSubtitle, setCouponSubtitle] = useState('');
  const [couponBadgeText, setCouponBadgeText] = useState('15% OFF');
  const [couponAccentColor, setCouponAccentColor] = useState('#0A0A0C');
  const [couponKind, setCouponKind] = useState<PlatformCoupon['kind']>('percent');
  const [couponDiscountPercent, setCouponDiscountPercent] = useState('15');
  const [couponXpCost, setCouponXpCost] = useState('0');
  const [couponCoinsCost, setCouponCoinsCost] = useState('0');
  const [couponRequiredLevel, setCouponRequiredLevel] = useState('');
  const [couponRequiredXp, setCouponRequiredXp] = useState('');
  const [couponSponsoredBy, setCouponSponsoredBy] = useState('');
  const [couponIsHoliday, setCouponIsHoliday] = useState(false);
  const [couponActive, setCouponActive] = useState(true);
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponError, setCouponError] = useState('');

  // Fixed 1-Store Identity & Product Registration Form State
  const [storeName, setStoreName] = useState('');
  const [storeBadge, setStoreBadge] = useState<ArcadeBadgeType>('destaque');
  const [creatingStoreBusy, setCreatingStoreBusy] = useState(false);
  const [storeSetupError, setStoreSetupError] = useState('');
  const [title, setTitle] = useState('');
  const [sku, setSku] = useState('FN42-NEW-01');
  const [category, setCategory] = useState<ItemCategory>('Figures');
  const [price, setPrice] = useState('199.90');
  const [oldPrice, setOldPrice] = useState('');
  const [stock, setStock] = useState('15');
  const [shippingOrigin, setShippingOrigin] = useState('São Paulo, SP');
  const [tag, setTag] = useState('Lançamento');
  const [image, setImage] = useState(ASSETS.mecha);
  const [freeShippingEligible, setFreeShippingEligible] = useState(true);
  const [submittingProduct, setSubmittingProduct] = useState(false);
  const [uploadingNewProdPhoto, setUploadingNewProdPhoto] = useState(false);
  const [formError, setFormError] = useState('');

  // Registered Product Edit State (preço, título, foto)
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editProdTitle, setEditProdTitle] = useState('');
  const [editProdPrice, setEditProdPrice] = useState('');
  const [editProdOldPrice, setEditProdOldPrice] = useState('');
  const [editProdStock, setEditProdStock] = useState('0');
  const [editProdOrigin, setEditProdOrigin] = useState('');
  const [editProdTag, setEditProdTag] = useState('');
  const [editProdImage, setEditProdImage] = useState('');
  const [editProdFreeShipping, setEditProdFreeShipping] = useState(true);
  const [editProdBusy, setEditProdBusy] = useState(false);
  const [uploadingEditProdPhoto, setUploadingEditProdPhoto] = useState(false);
  const [editProdError, setEditProdError] = useState('');

  // Tracking input per order
  const [trackingInputs, setTrackingInputs] = useState<Record<string, string>>(
    {}
  );
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const openBoxEditor = (plan: BoxPlanOption) => {
    setEditBoxTitle(plan.title);
    setEditBoxPrice(String(plan.monthlyPrice.toFixed(2)));
    setEditBoxWeightLabel(plan.weightLabel);
    setEditBoxTagline(plan.tagline);
    setEditBoxImage(plan.image);
    setBoxEditorError('');
    setIsEditingBox(true);
  };

  const handleBoxPhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingBoxPhoto(true);
    setBoxEditorError('');
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      setEditBoxImage(dataUrl);
    } catch (err) {
      setBoxEditorError(
        err instanceof Error ? err.message : 'Erro ao carregar foto.'
      );
    } finally {
      setUploadingBoxPhoto(false);
    }
  };

  const handleNewProductPhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingNewProdPhoto(true);
    setFormError('');
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      setImage(dataUrl);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Erro ao carregar foto.'
      );
    } finally {
      setUploadingNewProdPhoto(false);
    }
  };

  const handleEditProductPhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingEditProdPhoto(true);
    setEditProdError('');
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      setEditProdImage(dataUrl);
    } catch (err) {
      setEditProdError(
        err instanceof Error ? err.message : 'Erro ao carregar foto.'
      );
    } finally {
      setUploadingEditProdPhoto(false);
    }
  };

  const startEditingProduct = (prod: MarketplaceProduct) => {
    setEditingProductId(prod.id);
    setEditProdTitle(prod.title);
    setEditProdPrice(String(prod.price.toFixed(2)));
    setEditProdOldPrice(prod.oldPrice ? String(prod.oldPrice.toFixed(2)) : '');
    setEditProdStock(String(prod.stock));
    setEditProdOrigin(prod.shippingOrigin);
    setEditProdTag(prod.tag);
    setEditProdImage(prod.image);
    setEditProdFreeShipping(prod.freeShippingEligible);
    setEditProdError('');
  };

  const handleSaveProductEdit = async (e: React.FormEvent, prodId: string) => {
    e.preventDefault();
    setEditProdError('');
    const parsedPrice = Number(editProdPrice.replace(',', '.'));
    const parsedOldPrice = editProdOldPrice
      ? Number(editProdOldPrice.replace(',', '.'))
      : undefined;
    const parsedStock = Math.floor(Number(editProdStock));

    if (!editProdTitle.trim() || editProdTitle.trim().length < 2) {
      setEditProdError('Informe um título válido.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setEditProdError('Informe um preço válido maior que zero.');
      return;
    }
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      setEditProdError('Informe um estoque válido.');
      return;
    }

    setEditProdBusy(true);
    try {
      await onUpdateProduct(prodId, {
        title: editProdTitle.trim(),
        price: Number(parsedPrice.toFixed(2)),
        oldPrice:
          parsedOldPrice && parsedOldPrice > parsedPrice
            ? Number(parsedOldPrice.toFixed(2))
            : undefined,
        stock: parsedStock,
        freeShippingEligible: editProdFreeShipping,
        shippingOrigin: editProdOrigin.trim() || 'São Paulo, SP',
        image: editProdImage.trim() || ASSETS.mecha,
        tag: editProdTag.trim() || 'Atualizado',
      });
      setEditingProductId(null);
    } catch (err) {
      setEditProdError(
        err instanceof Error ? err.message : 'Erro ao atualizar produto.'
      );
    } finally {
      setEditProdBusy(false);
    }
  };

  const mappedFirestoreOffers: (StoreOffer & {
    stock?: number;
    shippingOrigin?: string;
    sku?: string;
    isDbProduct?: boolean;
  })[] = marketplaceProducts.map((p) => ({
    id: p.id,
    storeName: p.storeName,
    storeBadge: p.storeBadge,
    title: p.title,
    category: p.category,
    price: p.price,
    oldPrice: p.oldPrice,
    freeShippingEligible: p.freeShippingEligible,
    image: p.image,
    tag: p.tag,
    stock: p.stock,
    shippingOrigin: p.shippingOrigin,
    sku: p.sku,
    isDbProduct: true,
  }));

  const combinedOffers: (StoreOffer & {
    stock?: number;
    shippingOrigin?: string;
    sku?: string;
    isDbProduct?: boolean;
  })[] = [...mappedFirestoreOffers, ...offers];

  useEffect(() => {
    if (!requestedProductId) return;
    const match = combinedOffers.find((o) => o.id === requestedProductId);
    if (match) {
      setActiveTab('vitrine');
      setSelectedProductOffer(match);
    }
    onClearRequestedProduct?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedProductId]);

  const q = (storeSearch.trim() || searchQuery.trim()).toLowerCase();
  const visibleOffers = combinedOffers
    .filter((offer) => {
      const matchesCat =
        selectedCategory === 'Todos' || offer.category === selectedCategory;
      const matchesSearch =
        !q ||
        offer.title.toLowerCase().includes(q) ||
        offer.storeName.toLowerCase().includes(q) ||
        offer.category.toLowerCase().includes(q) ||
        offer.tag.toLowerCase().includes(q);
      const matchesFree =
        sortBy !== 'frete_gratis' || offer.freeShippingEligible;
      return matchesCat && matchesSearch && matchesFree;
    })
    .sort((a, b) => {
      if (sortBy === 'menor_preco') return a.price - b.price;
      if (sortBy === 'maior_preco') return b.price - a.price;
      return 0;
    });

  const resetCouponForm = () => {
    setEditingCouponId(null);
    setCouponCode('');
    setCouponTitle('');
    setCouponSubtitle('');
    setCouponBadgeText('15% OFF');
    setCouponAccentColor('#0A0A0C');
    setCouponKind('percent');
    setCouponDiscountPercent('15');
    setCouponXpCost('0');
    setCouponCoinsCost('0');
    setCouponRequiredLevel('');
    setCouponRequiredXp('');
    setCouponSponsoredBy('');
    setCouponIsHoliday(false);
    setCouponActive(true);
    setCouponError('');
  };

  const applyCampaignPreset = (
    preset: 'flash' | 'frete' | 'live' | 'natal'
  ) => {
    setEditingCouponId(null);
    setCouponError('');
    setCouponActive(true);
    if (preset === 'flash') {
      setCouponCode('FLASH20');
      setCouponTitle('Oferta Relâmpago 20% OFF');
      setCouponSubtitle('Campanha estilo Shopee para itens selecionados do brechó.');
      setCouponBadgeText('20% OFF');
      setCouponAccentColor('#E11D48');
      setCouponKind('percent');
      setCouponDiscountPercent('20');
      setCouponXpCost('0');
      setCouponCoinsCost('0');
      setCouponRequiredLevel('');
      setCouponRequiredXp('');
      setCouponSponsoredBy('Campanha Relâmpago');
      setCouponIsHoliday(false);
    } else if (preset === 'frete') {
      setCouponCode('FRETEVIP');
      setCouponTitle('Campanha Frete Grátis');
      setCouponSubtitle('Zera o frete padrão no Carrinho durante a campanha.');
      setCouponBadgeText('FRETE GRÁTIS');
      setCouponAccentColor('#059669');
      setCouponKind('shipping');
      setCouponXpCost('0');
      setCouponCoinsCost('50');
      setCouponRequiredLevel('');
      setCouponRequiredXp('');
      setCouponSponsoredBy('Campanha Frete');
      setCouponIsHoliday(false);
    } else if (preset === 'live') {
      setCouponCode('LIVE15FN42');
      setCouponTitle('Cupom Exclusivo Live Shop 15% OFF');
      setCouponSubtitle('Para usar nas Lives & Reels e no Carrinho da loja.');
      setCouponBadgeText('LIVE 15%');
      setCouponAccentColor('#0070F3');
      setCouponKind('percent');
      setCouponDiscountPercent('15');
      setCouponXpCost('0');
      setCouponCoinsCost('0');
      setCouponRequiredLevel('');
      setCouponRequiredXp('');
      setCouponSponsoredBy('TikTok/Live Shop');
      setCouponIsHoliday(false);
    } else {
      setCouponCode('CAMPANHA2X1');
      setCouponTitle('Campanha Especial 2x1 Caixa Box');
      setCouponSubtitle('Compre 1 Caixa Box FN42 e leve outra grátis cumprindo a meta.');
      setCouponBadgeText('2x1 BOX');
      setCouponAccentColor('#DC2626');
      setCouponKind('box2x1');
      setCouponXpCost('0');
      setCouponCoinsCost('0');
      setCouponRequiredLevel('2');
      setCouponRequiredXp('180');
      setCouponSponsoredBy('Campanha Sazonal');
      setCouponIsHoliday(true);
    }
  };

  const startEditingCoupon = (coupon: PlatformCoupon) => {
    setEditingCouponId(coupon.id);
    setCouponCode(coupon.code);
    setCouponTitle(coupon.title);
    setCouponSubtitle(coupon.subtitle);
    setCouponBadgeText(coupon.badgeText);
    setCouponAccentColor(coupon.accentColor || '#0A0A0C');
    setCouponKind(coupon.kind);
    setCouponDiscountPercent(
      coupon.discountPercent !== undefined ? String(coupon.discountPercent) : '15'
    );
    setCouponXpCost(String(coupon.xpCost));
    setCouponCoinsCost(String(coupon.coinsCost));
    setCouponRequiredLevel(
      coupon.requiredLevel !== undefined ? String(coupon.requiredLevel) : ''
    );
    setCouponRequiredXp(
      coupon.requiredXp !== undefined ? String(coupon.requiredXp) : ''
    );
    setCouponSponsoredBy(coupon.sponsoredBy || '');
    setCouponIsHoliday(Boolean(coupon.isHolidayDecember));
    setCouponActive(coupon.active !== false);
    setCouponError('');
  };

  const handleSubmitCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    const cleanCode = couponCode.trim().toUpperCase().replace(/\s+/g, '_');
    if (!cleanCode || cleanCode.length < 3) {
      setCouponError('Informe um código de cupom com pelo menos 3 caracteres.');
      return;
    }
    if (!couponTitle.trim() || couponTitle.trim().length < 2) {
      setCouponError('Informe o título do cupom.');
      return;
    }
    const parsedDiscount = Number(couponDiscountPercent.replace(',', '.'));
    if (
      couponKind === 'percent' &&
      (!Number.isFinite(parsedDiscount) || parsedDiscount <= 0 || parsedDiscount > 100)
    ) {
      setCouponError('Informe um percentual de desconto entre 1 e 100.');
      return;
    }

    const parsedXp = Math.max(0, Math.floor(Number(couponXpCost) || 0));
    const parsedCoins = Math.max(0, Math.floor(Number(couponCoinsCost) || 0));
    const parsedLevel = couponRequiredLevel.trim()
      ? Math.max(1, Math.floor(Number(couponRequiredLevel) || 1))
      : undefined;
    const parsedRequiredXp = couponRequiredXp.trim()
      ? Math.max(0, Math.floor(Number(couponRequiredXp) || 0))
      : undefined;

    setCouponBusy(true);
    try {
      const targetId =
        editingCouponId ||
        `cupom_${cleanCode.toLowerCase().replace(/[^a-z0-9_-]/g, '')}_${Date.now()}`;
      await onSaveCoupon({
        id: targetId,
        code: cleanCode,
        title: couponTitle.trim(),
        subtitle: couponSubtitle.trim() || 'Cupom promocional Ficha Nerd 42.',
        badgeText: couponBadgeText.trim() || cleanCode,
        accentColor: couponAccentColor.trim() || '#0A0A0C',
        kind: couponKind,
        discountPercent:
          couponKind === 'percent' ? Math.round(parsedDiscount) : undefined,
        xpCost: parsedXp,
        coinsCost: parsedCoins,
        requiredLevel: parsedLevel,
        requiredXp: parsedRequiredXp,
        isHolidayDecember: couponIsHoliday,
        sponsoredBy: couponSponsoredBy.trim() || undefined,
        active: couponActive,
      });
      resetCouponForm();
    } catch (err) {
      setCouponError(
        err instanceof Error ? err.message : 'Erro ao salvar cupom.'
      );
    } finally {
      setCouponBusy(false);
    }
  };

  const handleSubmitCreateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    setStoreSetupError('');
    if (!authUser?.emailVerified) {
      void onSignInGoogle();
      return;
    }
    if (storeName.trim().length < 2) {
      setStoreSetupError('Informe o nome da sua loja (mínimo 2 caracteres).');
      return;
    }
    const safeBadge: ArcadeBadgeType = isOfficialOwner
      ? storeBadge
      : storeBadge === 'patrocinado'
      ? 'patrocinado'
      : 'destaque';

    setCreatingStoreBusy(true);
    try {
      await onCreateSellerStore({
        storeName: storeName.trim(),
        storeBadge: safeBadge,
      });
    } catch (err) {
      setStoreSetupError(
        err instanceof Error ? err.message : 'Erro ao criar sua loja fixa.'
      );
    } finally {
      setCreatingStoreBusy(false);
    }
  };

  const handleSubmitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!sellerStore) {
      setFormError('Crie primeiro a sua loja fixa antes de cadastrar produtos.');
      return;
    }

    const parsedPrice = Number(price.replace(',', '.'));
    const parsedOldPrice = oldPrice
      ? Number(oldPrice.replace(',', '.'))
      : undefined;
    const parsedStock = Math.floor(Number(stock));

    if (!title.trim() || title.trim().length < 2) {
      setFormError('Informe o nome do produto (mínimo 2 caracteres).');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError('Informe um preço válido maior que zero.');
      return;
    }
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      setFormError('Informe um estoque inicial válido (0 ou mais).');
      return;
    }

    setSubmittingProduct(true);
    try {
      await onRegisterProduct({
        storeName: sellerStore.storeName,
        storeBadge: sellerStore.storeBadge,
        title: title.trim(),
        sku: sku.trim() || `FN42_${Date.now()}`,
        category,
        price: Number(parsedPrice.toFixed(2)),
        oldPrice:
          parsedOldPrice && parsedOldPrice > parsedPrice
            ? Number(parsedOldPrice.toFixed(2))
            : undefined,
        stock: parsedStock,
        freeShippingEligible,
        shippingOrigin: shippingOrigin.trim() || 'São Paulo, SP',
        image: image.trim() || ASSETS.mecha,
        tag: tag.trim() || 'Cadastro Loja',
      });
      setTitle('');
      setOldPrice('');
      setSku(`FN42-${String(Date.now()).slice(-4)}`);
      setActiveTab('vitrine');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Erro ao cadastrar produto.'
      );
    } finally {
      setSubmittingProduct(false);
    }
  };

  const totalCartItems = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="max-w-[1200px] mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4">
      {/* Slim promotional banner */}
      {showShippingBanner && (
        <div className="bg-[#0A0A0C] text-white rounded-xl px-3.5 h-9 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold tracking-wide truncate">
            <Truck className="w-3.5 h-3.5 text-[#65FF00] shrink-0" />
            <span className="truncate">
              FRETE GRÁTIS acima de R$ 199 · Lojas & Brechó Ficha Nerd 42
            </span>
          </div>
          <button
            onClick={() => setShowShippingBanner(false)}
            aria-label="Fechar aviso de frete grátis"
            className="p-1 text-neutral-400 hover:text-white shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Compact Shopee-Inspired Store Header */}
      <div className="bg-white border border-neutral-200 rounded-2xl p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-neutral-950">
              Lojas & Brechó Geek
            </h1>
            <p className="text-[11px] sm:text-xs text-neutral-500 truncate">
              Achados de colecionador, drops oficiais e brechó da comunidade
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenCouponWallet}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#65FF00] text-[#0A0A0C] text-[11px] font-bold hover:bg-[#5CE600] transition-colors whitespace-nowrap"
            >
              <Ticket className="w-3.5 h-3.5" />
              <span className="font-mono tabular-nums">{user.coins}</span>
            </button>
            <button
              type="button"
              onClick={onGoToColecoes}
              aria-label="Curtidas e Wishlist"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-[11px] font-semibold text-neutral-900 transition-colors whitespace-nowrap"
            >
              <Heart className="w-3.5 h-3.5" />
              <span className="font-mono tabular-nums">{wishlistItems.length}</span>
            </button>
            <button
              type="button"
              onClick={onGoToCarrinho}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-[11px] font-bold hover:bg-neutral-800 transition-colors whitespace-nowrap"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Carrinho ({totalCartItems})</span>
            </button>
          </div>
        </div>

        {/* Single-Line Navigation Tabs + Compact Cloud Auth Status */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-100">
          <div
            className="inline-flex items-center gap-1 p-1 bg-neutral-100 rounded-xl overflow-x-auto max-w-full"
            role="tablist"
            aria-label="Seções do Marketplace"
          >
            <button
              role="tab"
              aria-selected={effectiveTab === 'vitrine'}
              onClick={() => setActiveTab('vitrine')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                effectiveTab === 'vitrine'
                  ? 'bg-[#0A0A0C] text-[#65FF00]'
                  : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>Vitrine ({visibleOffers.length})</span>
            </button>

            {isOfficialOwner && (
              <button
                role="tab"
                aria-selected={effectiveTab === 'box_oficial'}
                onClick={() => setActiveTab('box_oficial')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  effectiveTab === 'box_oficial'
                    ? 'bg-[#0A0A0C] text-[#65FF00]'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                <span>Box FN42 Oficial</span>
              </button>
            )}

            {isOfficialOwner && (
              <button
                role="tab"
                aria-selected={effectiveTab === 'cupons'}
                onClick={() => setActiveTab('cupons')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  effectiveTab === 'cupons'
                    ? 'bg-[#0A0A0C] text-[#65FF00]'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                <Ticket className="w-3.5 h-3.5" />
                <span>Cupons ({coupons.length})</span>
              </button>
            )}

            <button
              role="tab"
              aria-selected={effectiveTab === 'cadastro'}
              onClick={() => setActiveTab('cadastro')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                effectiveTab === 'cadastro'
                  ? 'bg-[#0A0A0C] text-[#65FF00]'
                  : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Vender</span>
            </button>

            <button
              role="tab"
              aria-selected={effectiveTab === 'banco'}
              onClick={() => setActiveTab('banco')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                effectiveTab === 'banco'
                  ? 'bg-[#0A0A0C] text-[#65FF00]'
                  : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Pedidos ({orders.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {authUser ? (
              <>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold truncate max-w-[170px]">
                  {authUser.displayName || authUser.email}
                </span>
                <button
                  type="button"
                  onClick={() => void onRefreshDb()}
                  disabled={isSyncingDb}
                  aria-label="Sincronizar catálogo"
                  className="p-1.5 rounded-lg bg-white border border-neutral-200 text-neutral-700 hover:border-neutral-400"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isSyncingDb ? 'animate-spin' : ''}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => void onSignOutGoogle()}
                  aria-label="Sair da conta"
                  className="p-1.5 rounded-lg bg-white border border-neutral-200 text-neutral-600 hover:text-red-600"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void onSignInGoogle()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 text-white text-[11px] font-semibold hover:bg-neutral-800 transition-colors whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5 text-[#65FF00]" />
                <span>Entrar p/ Sincronizar</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* TAB 1: VITRINE DE PRODUTOS (SHOPEE-INSPIRED DISCOVERY) */}
      {effectiveTab === 'vitrine' && (
        <>
          {/* Search + Sort Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={storeSearch}
                onChange={(e) => setStoreSearch(e.target.value)}
                placeholder="Buscar produto, figura, mangá ou loja no bazar..."
                aria-label="Buscar no marketplace"
                className="w-full h-10 pl-9 pr-3 text-xs bg-white border border-neutral-200 rounded-xl text-neutral-900 placeholder:text-neutral-500 focus:outline-none focus:border-neutral-900"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {(
                [
                  { id: 'destaques', label: 'Relevância' },
                  { id: 'menor_preco', label: 'Menor preço' },
                  { id: 'maior_preco', label: 'Maior preço' },
                  { id: 'frete_gratis', label: 'Frete grátis' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSortBy(opt.id)}
                  className={`px-3 py-2 rounded-xl text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                    sortBy === opt.id
                      ? 'bg-[#0A0A0C] border-[#0A0A0C] text-[#65FF00]'
                      : 'bg-white border-neutral-200 text-neutral-700 hover:border-neutral-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Compre por Categoria (Shopee-style clean icon strip) */}
          <section
            aria-label="Compre por categoria"
            className="bg-white border border-neutral-200 rounded-2xl p-3.5 sm:p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xs sm:text-sm font-extrabold uppercase tracking-wider text-neutral-900">
                Compre por Categoria
              </h2>
              {selectedCategory !== 'Todos' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('Todos')}
                  className="text-[11px] font-semibold text-neutral-600 hover:text-neutral-950 underline"
                >
                  Limpar filtro
                </button>
              )}
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {STORE_CATEGORIES.map(({ id, label, Icon }) => {
                const active = selectedCategory === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedCategory(id)}
                    className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all ${
                      active
                        ? 'bg-[#0A0A0C] border-[#0A0A0C] text-[#65FF00] shadow-xs'
                        : 'bg-neutral-50 border-neutral-200 text-neutral-700 hover:border-neutral-400 hover:bg-white'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        active ? 'bg-[#65FF00]/15' : 'bg-white border border-neutral-200'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-semibold truncate max-w-full">
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Official Box Ficha Nerd 42 Entry Strip + Simplified Coupon Bar */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-white border border-neutral-200 rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-[#0A0A0C] text-[#65FF00] flex items-center justify-center shrink-0">
                  <Package className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-neutral-950 truncate">
                    Minha Loja Oficial · BOX_FN42 & BIG_BOX_FN42
                  </p>
                  <p className="text-[11px] text-neutral-500 truncate">
                    BOX_FN42 ou BIG_BOX_FN42 (com cupom) · Mensal ou Anual (-4% OFF)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (isOfficialOwner) {
                    setActiveTab('box_oficial');
                    return;
                  }
                  const officialBoxOffer =
                    combinedOffers.find((o) => o.id === 'offer-box-natal') ||
                    combinedOffers[0];
                  if (officialBoxOffer) {
                    setSelectedProductOffer(officialBoxOffer);
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 whitespace-nowrap shrink-0"
              >
                {isOfficialOwner ? 'Gerenciar Box' : 'Comprar Box'}
              </button>
            </div>

            <div className="bg-neutral-950 text-white rounded-2xl px-4 py-3 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-[#65FF00] text-[#0A0A0C] flex items-center justify-center shrink-0">
                  <Ticket className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">
                    Cupons de Desconto FN42
                  </p>
                  <p className="text-[11px] text-neutral-400 truncate">
                    {coupons.filter((c) => c.active !== false).length} cupons ativos para aplicar no Carrinho
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenCouponWallet}
                className="px-3 py-1.5 rounded-lg bg-[#65FF00] text-[#0A0A0C] text-xs font-bold hover:bg-[#5CE600] whitespace-nowrap shrink-0"
              >
                Resgatar Cupons
              </button>
            </div>
          </div>

          {/* Dense Scannable Product Grid (2-col on mobile like Shopee, 3-4 on desktop) */}
          {visibleOffers.length === 0 ? (
            <div className="bg-white border border-neutral-200 rounded-2xl p-10 text-center space-y-2">
              <ShoppingBag className="w-8 h-8 text-neutral-400 mx-auto" />
              <p className="text-sm font-bold text-neutral-950">
                Nenhum item encontrado para essa busca
              </p>
              <button
                type="button"
                onClick={() => {
                  setStoreSearch('');
                  setSelectedCategory('Todos');
                  setSortBy('destaques');
                }}
                className="px-4 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold"
              >
                Ver todos os produtos
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {visibleOffers.map((offer) => {
                const alreadySaved = wishlistItems.find(
                  (w) => w.sourceStoreId === offer.id || w.title === offer.title
                );
                const targetColId =
                  selectedCollectionMap[offer.id] ||
                  alreadySaved?.collectionId ||
                  collections[0]?.id ||
                  '';
                const discountPct =
                  offer.oldPrice && offer.oldPrice > offer.price
                    ? Math.round(
                        ((offer.oldPrice - offer.price) / offer.oldPrice) * 100
                      )
                    : 0;
                const offerReviews = reviews.filter((r) =>
                  offer.id === 'offer-box-natal'
                    ? ['offer-box-natal', 'box-fn42-leve', 'box-fn42-pesada'].includes(
                        r.productId
                      )
                    : r.productId === offer.id
                );
                const avgStars =
                  offerReviews.length > 0
                    ? (
                        offerReviews.reduce((acc, r) => acc + r.rating, 0) /
                        offerReviews.length
                      ).toFixed(1)
                    : null;

                return (
                  <article
                    key={offer.id}
                    className="bg-white border border-neutral-200 rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-150 hover:border-neutral-400 hover:-translate-y-0.5 hover:shadow-sm"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => setSelectedProductOffer(offer)}
                        aria-label={`Ver detalhes e avaliações de ${offer.title}`}
                        className="w-full text-left block focus:outline-none"
                      >
                        <div className="aspect-square bg-neutral-100 overflow-hidden border-b border-neutral-100 relative">
                          <SafeImage
                            src={offer.image}
                            alt={offer.title}
                            className="w-full h-full object-cover"
                            fallbackLabel={offer.title}
                          />
                          {discountPct > 0 && (
                            <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-mono font-extrabold">
                              -{discountPct}%
                            </span>
                          )}
                          {offer.isDbProduct ? (
                            <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-[#0A0A0C]/85 text-[#65FF00] text-[9px] font-mono font-bold">
                              {offer.stock ?? 0} un.
                            </span>
                          ) : offer.freeShippingEligible ? (
                            <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-[#0A0A0C]/85 text-[#65FF00] text-[9px] font-bold inline-flex items-center gap-1">
                              <Truck className="w-2.5 h-2.5" />
                              Frete grátis
                            </span>
                          ) : null}
                        </div>
                      </button>

                      <div className="p-2.5 sm:p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] sm:text-[11px] text-neutral-500 font-medium truncate">
                            {offer.storeName}
                          </span>
                          <ArcadeBadgeText badge={offer.storeBadge} />
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedProductOffer(offer)}
                          className="w-full text-left focus:outline-none"
                        >
                          <h2 className="font-display text-xs sm:text-sm font-bold text-neutral-950 hover:underline leading-snug line-clamp-2 min-h-[2.25rem]">
                            {offer.title}
                          </h2>
                        </button>

                        <div className="flex items-baseline gap-1.5 flex-wrap pt-0.5">
                          <span className="font-mono text-sm sm:text-base font-extrabold text-neutral-950 tabular-nums">
                            {formatBRL(offer.price)}
                          </span>
                          {offer.oldPrice && (
                            <span className="font-mono text-[10px] sm:text-[11px] text-neutral-400 line-through tabular-nums">
                              {formatBRL(offer.oldPrice)}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedProductOffer(offer)}
                          className="flex items-center gap-1.5 text-[10px] text-neutral-600 hover:text-neutral-950 truncate w-full text-left"
                        >
                          <Star className="w-3 h-3 fill-amber-400 text-amber-500 shrink-0" />
                          <span className="font-mono font-bold text-neutral-900 tabular-nums">
                            {avgStars || 'Novo'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">
                            {offerReviews.length > 0
                              ? `${offerReviews.length} ${
                                  offerReviews.length === 1
                                    ? 'avaliação'
                                    : 'avaliações'
                                }`
                              : 'Ver detalhes e comentar'}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="px-2.5 sm:px-3.5 pb-2.5 sm:pb-3.5 pt-1 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSaveOfferToWishlist(offer, targetColId)}
                        aria-label={
                          alreadySaved
                            ? `Remover ${offer.title} da Wishlist`
                            : `Salvar ${offer.title} na Wishlist`
                        }
                        title={alreadySaved ? 'Na Wishlist' : 'Salvar na Wishlist'}
                        className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                          alreadySaved
                            ? 'bg-[#65FF00] text-[#0A0A0C]'
                            : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                        }`}
                      >
                        {alreadySaved ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Heart className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onAddToCart(offer)}
                        className="flex-1 h-8 px-2.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] hover:bg-neutral-800 text-[11px] font-bold transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap"
                      >
                        <ShoppingCart className="w-3 h-3 shrink-0" />
                        <span>+ Carrinho</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Google AdSense storefront banner space */}
          <AdSenseSlot variant="banner" />
        </>
      )}

      {/* TAB 2: MINHA LOJA OFICIAL — BOX_FN42 & BIG_BOX_FN42 (OWNER ONLY) */}
      {isOfficialOwner && effectiveTab === 'box_oficial' && (() => {
        const currentPlan =
          effectiveBoxPlans.find((p) => p.weight === boxWeight) ||
          effectiveBoxPlans[1];
        const annualFull = Number((currentPlan.monthlyPrice * 12).toFixed(2));
        const annualDiscounted = Number(
          (annualFull * (1 - ANNUAL_BOX_DISCOUNT_RATE)).toFixed(2)
        );
        const annualSavings = Number((annualFull - annualDiscounted).toFixed(2));
        const annualMonthlyEq = Number((annualDiscounted / 12).toFixed(2));
        const finalBoxPrice =
          boxCycle === 'anual' ? annualDiscounted : currentPlan.monthlyPrice;

        const leveReviews = reviews.filter(
          (r) => r.productId === 'box-fn42-leve'
        );
        const pesadaReviews = reviews.filter(
          (r) =>
            r.productId === 'box-fn42-pesada' || r.productId === 'offer-box-natal'
        );
        const calcAvg = (list: ProductReview[]) =>
          list.length > 0
            ? (
                list.reduce((sum, item) => sum + item.rating, 0) / list.length
              ).toFixed(1)
            : '—';

        const boxAllReviews = [...leveReviews, ...pesadaReviews];

        const handleSaveBoxEditor = (e: React.FormEvent) => {
          e.preventDefault();
          setBoxEditorError('');
          const parsedPrice = Number(editBoxPrice.replace(',', '.'));
          if (!editBoxTitle.trim() || editBoxTitle.trim().length < 2) {
            setBoxEditorError('Informe o nome da Box (mínimo 2 caracteres).');
            return;
          }
          if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
            setBoxEditorError('Informe um preço mensal válido maior que zero.');
            return;
          }
          onUpdateBoxPlan(currentPlan.weight, {
            title: editBoxTitle.trim(),
            monthlyPrice: Number(parsedPrice.toFixed(2)),
            weightLabel: editBoxWeightLabel.trim() || currentPlan.weightLabel,
            tagline: editBoxTagline.trim() || currentPlan.tagline,
            image: editBoxImage.trim() || currentPlan.image,
          });
          setIsEditingBox(false);
        };

        const handleAddOfficialBox = () => {
          const weightLabel = currentPlan.title;
          const cycleLabel =
            boxCycle === 'anual'
              ? 'Assinatura Anual (4% OFF ao ano)'
              : 'Compra Mensal (Avaliação)';
          onAddConfiguredBoxToCart({
            id: `box-fn42-${boxWeight}-${boxCycle}`,
            title: `${weightLabel} Oficial`,
            storeName: 'Box Ficha Nerd 42 Oficial',
            category: 'Figures',
            price: finalBoxPrice,
            quantity: 1,
            image: currentPlan.image,
            subtitle:
              boxWeight === 'pesada'
                ? `${cycleLabel} · Elegível a cupom (${activeCouponCode || 'BIG_BOX_FN42'}) · Modo Demonstrativo`
                : `${cycleLabel} · Modo Demonstrativo`,
          });
        };

        const handleSubmitMonthlyBoxEvaluation = async (
          e: React.FormEvent
        ) => {
          e.preventDefault();
          setBoxEvalError('');
          if (!authUser) {
            void onSignInGoogle();
            return;
          }
          if (boxEvalComment.trim().length < 4) {
            setBoxEvalError(
              'Descreva sua avaliação mensal com pelo menos 4 caracteres.'
            );
            return;
          }
          setBoxEvalBusy(true);
          try {
            const targetProductId =
              boxEvalTarget === 'leve' ? 'box-fn42-leve' : 'box-fn42-pesada';
            const targetPlanTitle =
              effectiveBoxPlans.find((p) => p.weight === boxEvalTarget)?.title ||
              (boxEvalTarget === 'leve' ? 'BOX_FN42' : 'BIG_BOX_FN42');
            const hasOrderedBox = orders.some(
              (o) =>
                o.buyerId === authUser.uid &&
                (o.primaryProductId.includes('box-fn42') ||
                  o.itemsSummary.toLowerCase().includes('box_fn42') ||
                  o.itemsSummary.toLowerCase().includes('box ficha nerd 42') ||
                  o.itemsSummary.toLowerCase().includes('caixa box'))
            );
            await onSubmitReview({
              productId: targetProductId,
              rating: boxEvalRating,
              comment: boxEvalComment.trim(),
              variantLabel: `${targetPlanTitle} · Avaliação Mensal Dez/2026`,
              verifiedPurchase: hasOrderedBox,
            });
            setBoxEvalComment('');
            setBoxEvalRating(5);
          } catch (err) {
            setBoxEvalError(
              err instanceof Error
                ? err.message
                : 'Erro ao registrar avaliação mensal.'
            );
          } finally {
            setBoxEvalBusy(false);
          }
        };

        const leveTitle =
          effectiveBoxPlans.find((p) => p.weight === 'leve')?.title || 'BOX_FN42';
        const pesadaTitle =
          effectiveBoxPlans.find((p) => p.weight === 'pesada')?.title ||
          'BIG_BOX_FN42';

        return (
          <div className="space-y-6">
            {/* Configurator Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6 items-start">
              <section className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                      Minha Loja Oficial · Curadoria Dezembro/2026
                    </p>
                    <h2 className="font-display text-xl font-extrabold text-neutral-950">
                      {leveTitle} & {pesadaTitle}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (isEditingBox) {
                          setIsEditingBox(false);
                        } else {
                          openBoxEditor(currentPlan);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-neutral-900 text-[11px] font-bold transition-colors"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>
                        {isEditingBox
                          ? 'Fechar Editor'
                          : 'Editar Preço e Fotos'}
                      </span>
                    </button>
                    <span className="px-2.5 py-1 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-[11px] font-mono font-bold">
                      4% OFF no Anual
                    </span>
                  </div>
                </div>

                {/* Inline Owner Editor for BOX_FN42 / BIG_BOX_FN42 */}
                {isEditingBox && (
                  <form
                    onSubmit={handleSaveBoxEditor}
                    className="p-4 rounded-xl bg-neutral-50 border border-neutral-300 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-neutral-950">
                        Editando: {currentPlan.title} (
                        {currentPlan.weight === 'leve' ? 'Compacta' : 'Com Cupom'})
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onResetBoxPlans();
                          setIsEditingBox(false);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-600 hover:text-neutral-950 underline"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Restaurar padrão</span>
                      </button>
                    </div>

                    {boxEditorError && (
                      <p className="text-xs text-red-600 font-medium">
                        {boxEditorError}
                      </p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                          Nome da Box
                        </label>
                        <input
                          type="text"
                          maxLength={60}
                          value={editBoxTitle}
                          onChange={(e) => setEditBoxTitle(e.target.value)}
                          className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-200 bg-white focus:outline-none focus:border-neutral-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                          Preço Mensal (R$)
                        </label>
                        <input
                          type="text"
                          value={editBoxPrice}
                          onChange={(e) => setEditBoxPrice(e.target.value)}
                          className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-neutral-200 bg-white focus:outline-none focus:border-neutral-900"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                          Etiqueta de Porte / Peso
                        </label>
                        <input
                          type="text"
                          maxLength={80}
                          value={editBoxWeightLabel}
                          onChange={(e) => setEditBoxWeightLabel(e.target.value)}
                          className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-200 bg-white focus:outline-none focus:border-neutral-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                          Descrição curta
                        </label>
                        <input
                          type="text"
                          maxLength={140}
                          value={editBoxTagline}
                          onChange={(e) => setEditBoxTagline(e.target.value)}
                          className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-200 bg-white focus:outline-none focus:border-neutral-900"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-[11px] font-semibold text-neutral-700">
                        Foto da Box / Figura (envie do aparelho ou informe URL)
                      </label>
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="w-14 h-14 rounded-lg overflow-hidden bg-white border border-neutral-200 shrink-0">
                          <SafeImage
                            src={editBoxImage}
                            alt="Prévia da Box"
                            className="w-full h-full object-cover"
                            fallbackLabel={editBoxTitle}
                          />
                        </div>
                        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-bold cursor-pointer hover:bg-neutral-800 transition-colors">
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {uploadingBoxPhoto
                              ? 'Carregando foto...'
                              : 'Enviar foto / figura'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => void handleBoxPhotoUpload(e)}
                            className="sr-only"
                          />
                        </label>
                        <div className="flex flex-wrap gap-1">
                          {IMAGE_PRESETS.map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => setEditBoxImage(preset.url)}
                              className="px-2 py-1 rounded text-[10px] font-semibold bg-white border border-neutral-200 hover:border-neutral-400"
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <input
                        type="text"
                        value={editBoxImage}
                        onChange={(e) => setEditBoxImage(e.target.value)}
                        placeholder="Ou cole o link da imagem..."
                        className="w-full h-8 px-3 text-[11px] font-mono rounded-lg border border-neutral-200 bg-white focus:outline-none focus:border-neutral-900"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsEditingBox(false)}
                        className="px-3 py-1.5 rounded-lg border border-neutral-300 text-xs font-semibold text-neutral-700 hover:bg-white"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={uploadingBoxPhoto}
                        className="px-4 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 disabled:opacity-50"
                      >
                        Salvar alterações da Box
                      </button>
                    </div>
                  </form>
                )}

                {/* Step 1: Choose Box Weight */}
                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-neutral-900">
                    1. Escolha sua Box na compra
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {effectiveBoxPlans.map((plan) => {
                      const active = boxWeight === plan.weight;
                      const isBigBox = plan.weight === 'pesada';
                      return (
                        <button
                          key={plan.weight}
                          type="button"
                          onClick={() => {
                            setBoxWeight(plan.weight);
                            if (isEditingBox) {
                              openBoxEditor(plan);
                            }
                          }}
                          className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between gap-3 ${
                            active
                              ? 'bg-[#0A0A0C] border-[#0A0A0C] text-white'
                              : 'bg-neutral-50 border-neutral-200 text-neutral-900 hover:border-neutral-400'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-display text-sm font-extrabold flex items-center gap-1.5">
                                <span>{plan.title}</span>
                                {isBigBox && (
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                                      active
                                        ? 'bg-[#65FF00] text-[#0A0A0C]'
                                        : 'bg-neutral-900 text-[#65FF00]'
                                    }`}
                                  >
                                    COM CUPOM
                                  </span>
                                )}
                              </span>
                              <span
                                className={`font-mono text-xs font-bold tabular-nums ${
                                  active ? 'text-[#65FF00]' : 'text-neutral-900'
                                }`}
                              >
                                {formatBRL(plan.monthlyPrice)}/mês
                              </span>
                            </div>
                            <p
                              className={`text-[11px] ${
                                active ? 'text-neutral-300' : 'text-neutral-600'
                              }`}
                            >
                              {plan.weightLabel}
                            </p>
                            <p
                              className={`text-xs leading-relaxed pt-1 ${
                                active ? 'text-neutral-200' : 'text-neutral-700'
                              }`}
                            >
                              {plan.tagline}
                            </p>
                          </div>

                          <ul
                            className={`space-y-1 text-[11px] pt-2 border-t ${
                              active
                                ? 'border-neutral-800 text-neutral-300'
                                : 'border-neutral-200 text-neutral-600'
                            }`}
                          >
                            {plan.includedItems.map((line) => (
                              <li key={line} className="flex items-start gap-1.5">
                                <Check
                                  className={`w-3 h-3 shrink-0 mt-0.5 ${
                                    active ? 'text-[#65FF00]' : 'text-neutral-700'
                                  }`}
                                />
                                <span>{line}</span>
                              </li>
                            ))}
                          </ul>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Step 2: Monthly Evaluation vs Annual 4% OFF */}
                <div className="space-y-2.5 pt-2 border-t border-neutral-100">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-neutral-900">
                      2. Escolha entre Mensal (para avaliar) ou Assinatura Anual (4% de desconto ao ano)
                    </p>
                    <button
                      type="button"
                      onClick={onOpenCouponWallet}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#65FF00]/25 border border-[#65FF00] text-neutral-950 text-[11px] font-bold hover:bg-[#65FF00]/40 transition-colors"
                    >
                      <Ticket className="w-3 h-3" />
                      <span>
                        {activeCouponCode
                          ? `Cupom ativo: ${activeCouponCode}`
                          : 'Escolher Cupom (BIG_BOX_FN42)'}
                      </span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setBoxCycle('mensal')}
                      className={`p-3.5 rounded-xl border text-left transition-colors ${
                        boxCycle === 'mensal'
                          ? 'bg-[#0A0A0C] border-[#0A0A0C] text-white'
                          : 'bg-neutral-50 border-neutral-200 text-neutral-900 hover:border-neutral-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold">
                          Compra Mensal (Avaliar)
                        </span>
                        <span
                          className={`font-mono text-sm font-extrabold tabular-nums ${
                            boxCycle === 'mensal'
                              ? 'text-[#65FF00]'
                              : 'text-neutral-950'
                          }`}
                        >
                          {formatBRL(currentPlan.monthlyPrice)}
                        </span>
                      </div>
                      <p
                        className={`text-[11px] mt-1 ${
                          boxCycle === 'mensal'
                            ? 'text-neutral-300'
                            : 'text-neutral-600'
                        }`}
                      >
                        1 edição mensal avulsa sem compromisso para testar e avaliar a curadoria.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setBoxCycle('anual')}
                      className={`p-3.5 rounded-xl border text-left transition-colors ${
                        boxCycle === 'anual'
                          ? 'bg-[#0A0A0C] border-[#0A0A0C] text-white'
                          : 'bg-neutral-50 border-neutral-200 text-neutral-900 hover:border-neutral-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold">
                          Assinatura Anual (-4% OFF)
                        </span>
                        <span
                          className={`font-mono text-sm font-extrabold tabular-nums ${
                            boxCycle === 'anual'
                              ? 'text-[#65FF00]'
                              : 'text-neutral-950'
                          }`}
                        >
                          {formatBRL(annualDiscounted)}
                        </span>
                      </div>
                      <p
                        className={`text-[11px] mt-1 font-mono tabular-nums ${
                          boxCycle === 'anual'
                            ? 'text-neutral-300'
                            : 'text-neutral-600'
                        }`}
                      >
                        Equivale a {formatBRL(annualMonthlyEq)}/mês · Economia de{' '}
                        {formatBRL(annualSavings)}/ano
                      </p>
                    </button>
                  </div>
                </div>
              </section>

              {/* Right Column: Official Box Summary & Demo Checkout */}
              <aside className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="aspect-[4/3] rounded-xl overflow-hidden bg-neutral-100 border border-neutral-200 relative">
                  <SafeImage
                    src={currentPlan.image}
                    alt={currentPlan.title}
                    className="w-full h-full object-cover"
                    fallbackLabel={currentPlan.title}
                  />
                  {boxWeight === 'pesada' && (
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#0A0A0C]/90 text-[#65FF00] text-[10px] font-mono font-bold">
                      COM CUPOM · {activeCouponCode || 'BIG_BOX_FN42'}
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <h3 className="font-display text-base font-extrabold text-neutral-950">
                    {currentPlan.title}
                  </h3>
                  <p className="text-xs text-neutral-600">
                    {boxCycle === 'anual'
                      ? 'Ciclo Anual (12 meses) com 4% de desconto aplicado'
                      : 'Edição Mensal avulsa para avaliação'}
                  </p>
                </div>

                <div className="space-y-1.5 pt-3 border-t border-neutral-100 text-xs">
                  <div className="flex items-center justify-between text-neutral-600">
                    <span>Valor base</span>
                    <span className="font-mono tabular-nums">
                      {formatBRL(
                        boxCycle === 'anual' ? annualFull : currentPlan.monthlyPrice
                      )}
                    </span>
                  </div>
                  {boxCycle === 'anual' && (
                    <div className="flex items-center justify-between text-emerald-700 font-semibold">
                      <span>Desconto assinatura anual (4%)</span>
                      <span className="font-mono tabular-nums">
                        -{formatBRL(annualSavings)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t border-neutral-200 text-sm font-bold text-neutral-950">
                    <span>Total no Carrinho</span>
                    <span className="font-mono text-lg tabular-nums">
                      {formatBRL(finalBoxPrice)}
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2 text-[11px] text-amber-900">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                  <span>
                    <strong>Modo demonstrativo:</strong> a escolha Mensal ou Anual (4% OFF) registra uma pré-reserva demonstrativa no carrinho sem cobrança automática em cartão.
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleAddOfficialBox}
                  className="w-full py-3 px-4 rounded-xl bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 transition-colors inline-flex items-center justify-center gap-2"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>Adicionar {currentPlan.title} ao Carrinho</span>
                </button>
              </aside>
            </div>

            {/* Monthly Evaluation & Buyer Feedback Panel */}
            <section className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-3">
                <div>
                  <h3 className="font-display text-base font-extrabold text-neutral-950">
                    Avaliação Mensal da Minha Loja Oficial (Dezembro/2026)
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Acompanhe as notas da {leveTitle} e {pesadaTitle} neste mês e registre sua avaliação.
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
                  <span>
                    {leveTitle}: <strong>{calcAvg(leveReviews)} ★</strong> ({leveReviews.length})
                  </span>
                  <span aria-hidden="true" className="text-neutral-300">
                    ·
                  </span>
                  <span>
                    {pesadaTitle}: <strong>{calcAvg(pesadaReviews)} ★</strong> ({pesadaReviews.length})
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-5 items-start">
                <form
                  onSubmit={(e) => void handleSubmitMonthlyBoxEvaluation(e)}
                  className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-neutral-950">
                      Avaliar edição mensal
                    </span>
                    <div className="inline-flex items-center gap-1 p-0.5 bg-white border border-neutral-200 rounded-lg">
                      {(['leve', 'pesada'] as const).map((tier) => (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => setBoxEvalTarget(tier)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                            boxEvalTarget === tier
                              ? 'bg-[#0A0A0C] text-[#65FF00]'
                              : 'text-neutral-600 hover:text-neutral-950'
                          }`}
                        >
                          {tier === 'leve' ? leveTitle : pesadaTitle}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setBoxEvalRating(n)}
                        aria-label={`${n} estrela${n > 1 ? 's' : ''}`}
                        className="p-1 rounded hover:bg-neutral-200"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            n <= boxEvalRating
                              ? 'fill-amber-400 text-amber-500'
                              : 'text-neutral-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>

                  {boxEvalError && (
                    <p className="text-xs text-red-600 font-medium">
                      {boxEvalError}
                    </p>
                  )}

                  <textarea
                    rows={3}
                    maxLength={400}
                    value={boxEvalComment}
                    onChange={(e) => setBoxEvalComment(e.target.value)}
                    placeholder="Como você avalia a curadoria, o custo-benefício mensal e o desconto anual de 4%?"
                    className="w-full p-3 text-xs rounded-xl border border-neutral-300 bg-white focus:outline-none focus:border-neutral-900 resize-none"
                  />

                  <button
                    type="submit"
                    disabled={boxEvalBusy}
                    className="px-4 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 disabled:opacity-50"
                  >
                    {authUser
                      ? boxEvalBusy
                        ? 'Salvando...'
                        : 'Enviar Avaliação Mensal'
                      : 'Entrar para Avaliar'}
                  </button>
                </form>

                <div className="divide-y divide-neutral-100 border border-neutral-200 rounded-xl bg-white max-h-80 overflow-y-auto">
                  {boxAllReviews.length === 0 ? (
                    <p className="p-6 text-center text-xs text-neutral-500">
                      Nenhuma avaliação mensal registrada ainda.
                    </p>
                  ) : (
                    boxAllReviews.map((rev) => (
                      <div key={rev.id} className="p-3.5 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-neutral-950">
                              {rev.authorName}
                            </span>
                            <span className="text-neutral-400">
                              @{rev.authorUsername}
                            </span>
                            <span className="inline-flex items-center gap-0.5">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={`w-3 h-3 ${
                                    i < rev.rating
                                      ? 'fill-amber-400 text-amber-500'
                                      : 'text-neutral-200'
                                  }`}
                                />
                              ))}
                            </span>
                          </div>
                          <span className="text-[11px] font-mono text-neutral-500">
                            {rev.createdAt}
                          </span>
                        </div>
                        {rev.variantLabel && (
                          <p className="text-[11px] font-semibold text-neutral-600">
                            {rev.variantLabel}
                          </p>
                        )}
                        <p className="text-xs text-neutral-800">{rev.comment}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>
          </div>
        );
      })()}

      {/* TAB 2B: CUPONS DA LOJA (OWNER ONLY) */}
      {isOfficialOwner && effectiveTab === 'cupons' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-6 items-start">
          <form
            onSubmit={(e) => void handleSubmitCoupon(e)}
            className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-neutral-950">
                  {editingCouponId
                    ? 'Editar Cupom ou Campanha'
                    : 'Painel de Cupons & Campanhas'}
                </h2>
                <p className="text-xs text-neutral-500">
                  Crie ou edite qualquer cupom e campanha promocional quando quiser.
                </p>
              </div>
              {editingCouponId && (
                <button
                  type="button"
                  onClick={resetCouponForm}
                  className="text-xs font-semibold text-neutral-600 hover:text-neutral-950 underline"
                >
                  + Nova campanha
                </button>
              )}
            </div>

            {!editingCouponId && (
              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold text-neutral-500">
                  Modelos rápidos de campanha:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'flash', label: '+ Relâmpago 20%' },
                      { id: 'frete', label: '+ Frete Grátis' },
                      { id: 'live', label: '+ Live Shop 15%' },
                      { id: 'natal', label: '+ Campanha Box 2x1' },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyCampaignPreset(p.id)}
                      className="px-2.5 py-1 rounded-lg bg-neutral-100 hover:bg-[#0A0A0C] hover:text-[#65FF00] text-[11px] font-bold text-neutral-800 transition-colors"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {couponError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {couponError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Código do Cupom *
                </label>
                <input
                  type="text"
                  maxLength={32}
                  required
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Ex.: FN42VIP"
                  className="w-full h-9 px-3 text-xs font-mono uppercase rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Etiqueta / Selo Curto
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={couponBadgeText}
                  onChange={(e) => setCouponBadgeText(e.target.value)}
                  placeholder="Ex.: 15% OFF"
                  className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Título do Cupom *
              </label>
              <input
                type="text"
                maxLength={120}
                required
                value={couponTitle}
                onChange={(e) => setCouponTitle(e.target.value)}
                placeholder="Ex.: 15% OFF em Action Figures da Semana"
                className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Regra / Descrição curta
              </label>
              <input
                type="text"
                maxLength={240}
                value={couponSubtitle}
                onChange={(e) => setCouponSubtitle(e.target.value)}
                placeholder="Ex.: Válido em compras acima de R$ 99 no Carrinho"
                className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Tipo de Benefício
                </label>
                <select
                  value={couponKind}
                  onChange={(e) =>
                    setCouponKind(e.target.value as PlatformCoupon['kind'])
                  }
                  className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
                >
                  <option value="percent">Desconto (%)</option>
                  <option value="shipping">Frete Grátis</option>
                  <option value="box2x1">Bônus Box 2x1</option>
                </select>
              </div>

              {couponKind === 'percent' && (
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Desconto (%) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={couponDiscountPercent}
                    onChange={(e) => setCouponDiscountPercent(e.target.value)}
                    className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Cor do Card
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={couponAccentColor}
                  onChange={(e) => setCouponAccentColor(e.target.value)}
                  className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Custo XP
                </label>
                <input
                  type="number"
                  min={0}
                  value={couponXpCost}
                  onChange={(e) => setCouponXpCost(e.target.value)}
                  className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Custo Moedas
                </label>
                <input
                  type="number"
                  min={0}
                  value={couponCoinsCost}
                  onChange={(e) => setCouponCoinsCost(e.target.value)}
                  className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Nível Mín.
                </label>
                <input
                  type="number"
                  min={1}
                  placeholder="Opcional"
                  value={couponRequiredLevel}
                  onChange={(e) => setCouponRequiredLevel(e.target.value)}
                  className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  XP Meta
                </label>
                <input
                  type="number"
                  min={0}
                  placeholder="Opcional"
                  value={couponRequiredXp}
                  onChange={(e) => setCouponRequiredXp(e.target.value)}
                  className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Campanha / Tag
                </label>
                <input
                  type="text"
                  maxLength={80}
                  placeholder="Ex.: Shopee/Natal"
                  value={couponSponsoredBy}
                  onChange={(e) => setCouponSponsoredBy(e.target.value)}
                  className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={couponActive}
                  onChange={(e) => setCouponActive(e.target.checked)}
                />
                <span>Cupom ativo para clientes</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={couponIsHoliday}
                  onChange={(e) => setCouponIsHoliday(e.target.checked)}
                />
                <span>Campanha especial Mês 12 (Natal)</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={couponBusy}
              className="w-full py-3 px-4 rounded-xl bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 transition-colors disabled:opacity-50"
            >
              {couponBusy
                ? 'Salvando cupom...'
                : editingCouponId
                ? 'Salvar Alterações do Cupom'
                : 'Publicar Cupom na Loja'}
            </button>
          </form>

          <div className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
              <div>
                <h2 className="font-display text-base font-extrabold text-neutral-950">
                  Cupons Cadastrados ({coupons.length})
                </h2>
                <p className="text-xs text-neutral-500">
                  Ative, pause, edite ou exclua cupons do Carrinho e das Lives.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void onSeedDefaultCoupons()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-900 text-[11px] font-bold"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Importar Padrão</span>
              </button>
            </div>

            {coupons.length === 0 ? (
              <p className="py-8 text-center text-xs text-neutral-500">
                Nenhum cupom salvo ainda. Crie um ao lado ou clique em &ldquo;Importar Padrão&rdquo;.
              </p>
            ) : (
              <div className="divide-y divide-neutral-100">
                {coupons.map((c) => {
                  const isActive = c.active !== false;
                  return (
                    <div
                      key={c.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded bg-[#0A0A0C] text-[#65FF00] font-mono text-[11px] font-bold">
                            {c.code}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-neutral-100 text-neutral-800 text-[10px] font-bold">
                            {c.badgeText}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              isActive
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-neutral-100 text-neutral-500 border border-neutral-200'
                            }`}
                          >
                            {isActive ? 'Ativo' : 'Pausado'}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-neutral-950 truncate">
                          {c.title}
                        </p>
                        <p className="text-[11px] text-neutral-500 flex flex-wrap items-center gap-2">
                          <span>{c.subtitle}</span>
                          {c.coinsCost > 0 && (
                            <span className="inline-flex items-center gap-1 font-mono text-amber-700">
                              <Coins className="w-3 h-3" />
                              {c.coinsCost} Moedas
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditingCoupon(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-[11px] font-bold"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void onSaveCoupon({ ...c, active: !isActive })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-[11px] font-bold"
                          title={isActive ? 'Pausar cupom' : 'Ativar cupom'}
                        >
                          {isActive ? (
                            <>
                              <Pause className="w-3 h-3" />
                              <span>Pausar</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3 h-3" />
                              <span>Ativar</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteCoupon(c.id)}
                          className="p-1.5 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50"
                          title="Excluir cupom"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: VENDER — 1 LOJA FIXA POR CONTA + CADASTRAR PRODUTO */}
      {effectiveTab === 'cadastro' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-6 items-start">
          <div className="space-y-5">
            {!sellerStore ? (
              <form
                onSubmit={(e) => void handleSubmitCreateStore(e)}
                className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-3 border-b border-neutral-100 pb-3">
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-neutral-950">
                      Criar Minha Loja Fixa no Brechó
                    </h2>
                    <p className="text-xs text-neutral-500">
                      Escolha o nome e o selo uma única vez: após criar sua loja fixa, não será possível alterá-los.
                    </p>
                  </div>
                  {!authUser?.emailVerified && (
                    <button
                      type="button"
                      onClick={() => void onSignInGoogle()}
                      className="px-3 py-1.5 rounded-lg bg-[#0070F3] text-white text-xs font-bold hover:bg-blue-600 shrink-0"
                    >
                      Entrar / Verificar
                    </button>
                  )}
                </div>

                {storeSetupError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                    {storeSetupError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Nome da Loja Fixa *
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      required
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      placeholder="Ex.: Brechó do Colecionador"
                      className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Selo da Loja (Definitivo) *
                    </label>
                    <select
                      value={
                        isOfficialOwner
                          ? storeBadge
                          : storeBadge === 'patrocinado'
                          ? 'patrocinado'
                          : 'destaque'
                      }
                      onChange={(e) =>
                        setStoreBadge(e.target.value as ArcadeBadgeType)
                      }
                      className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
                    >
                      {isOfficialOwner && <option value="oficial">Oficial</option>}
                      {isOfficialOwner && <option value="equipe">Ficha / Equipe</option>}
                      <option value="destaque">Destaque (Brechó / Criador)</option>
                      <option value="patrocinado">Patrocinado (Loja Parceira)</option>
                    </select>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2 text-[11px] text-amber-900">
                  <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                  <span>
                    Cada conta verificada cria apenas <strong>1 loja fixa</strong>. Todos os seus próximos anúncios no Marketplace usarão automaticamente esse nome e selo.
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={creatingStoreBusy}
                  className="w-full py-3 px-4 rounded-xl bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 transition-colors disabled:opacity-50"
                >
                  {!authUser?.emailVerified
                    ? 'Entrar com Conta Verificada para Criar Loja'
                    : creatingStoreBusy
                    ? 'Registrando loja fixa...'
                    : 'Criar Minha Loja Fixa'}
                </button>
              </form>
            ) : (
              <form
                onSubmit={(e) => void handleSubmitProduct(e)}
                className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-3">
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-neutral-950">
                      Cadastrar Produto na Minha Loja
                    </h2>
                    <p className="text-xs text-neutral-500">
                      Publica direto na vitrine da sua loja fixa.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-neutral-100 border border-neutral-200">
                    <Lock className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                    <span className="text-xs font-bold text-neutral-950">
                      {sellerStore.storeName}
                    </span>
                    <ArcadeBadgeText badge={sellerStore.storeBadge} />
                  </div>
                </div>

                {formError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                    {formError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Título do Produto *
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex.: Figure Eva-01 Metal Build Edição Colecionador"
                    className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
                  />
                </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  SKU *
                </label>
                <input
                  type="text"
                  maxLength={40}
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full h-9 px-3 text-xs font-mono uppercase rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Categoria
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ItemCategory)}
                  className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
                >
                  <option value="Figures">Figures</option>
                  <option value="Mangás & HQs">Mangás & HQs</option>
                  <option value="Streetwear">Streetwear</option>
                  <option value="Games & Retro">Games & Retro</option>
                  <option value="RPG de Mesa">RPG de Mesa</option>
                  <option value="Humor">Humor</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Etiqueta / Tag
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Preço (R$) *
                </label>
                <input
                  type="text"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Preço De (opcional)
                </label>
                <input
                  type="text"
                  value={oldPrice}
                  onChange={(e) => setOldPrice(e.target.value)}
                  placeholder="249.90"
                  className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Estoque (un.) *
                </label>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  required
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Origem do Frete
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={shippingOrigin}
                  onChange={(e) => setShippingOrigin(e.target.value)}
                  className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
                />
              </div>

              <div className="flex items-end pb-1">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={freeShippingEligible}
                    onChange={(e) => setFreeShippingEligible(e.target.checked)}
                    className="rounded border-neutral-300"
                  />
                  <span>Elegível para Frete Grátis FN42</span>
                </label>
              </div>
            </div>

            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-neutral-700">
                Foto da Figura / Produto (envie do aparelho, use preset ou cole URL)
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <div className="w-14 h-14 rounded-lg overflow-hidden bg-neutral-100 border border-neutral-200 shrink-0">
                  <SafeImage
                    src={image}
                    alt={title || 'Prévia do produto'}
                    className="w-full h-full object-cover"
                    fallbackLabel={title || 'Prévia'}
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-bold cursor-pointer hover:bg-neutral-800 transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {uploadingNewProdPhoto
                      ? 'Carregando...'
                      : 'Enviar foto / figura'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleNewProductPhotoUpload(e)}
                    className="sr-only"
                  />
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setImage(preset.url)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                        image === preset.url
                          ? 'bg-[#0A0A0C] text-[#65FF00] border-[#0A0A0C]'
                          : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:border-neutral-400'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                value={image.startsWith('data:image/') ? '' : image}
                onChange={(e) => setImage(e.target.value)}
                placeholder={
                  image.startsWith('data:image/')
                    ? 'Foto carregada do dispositivo (cole uma URL se preferir substituir)'
                    : 'Ou cole a URL da imagem (https://...)'
                }
                className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
              />
              {image.startsWith('data:image/') && (
                <p className="text-[11px] text-neutral-500">
                  Foto do aparelho selecionada! Para sincronizar fotos entre diferentes aparelhos de vendedores afiliados, recomendamos um portal dedicado de vendedores com Storage.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submittingProduct || uploadingNewProdPhoto}
              className="w-full py-3 px-4 rounded-xl bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 transition-colors disabled:opacity-50"
            >
              {submittingProduct
                ? 'Salvando produto no banco...'
                : 'Cadastrar Produto na Loja'}
            </button>
          </form>
            )}
          </div>

          {/* Registered Firestore Store Products Management */}
          {(() => {
            const sellerProducts = isOfficialOwner
              ? marketplaceProducts
              : authUser
              ? marketplaceProducts.filter((p) => p.sellerId === authUser.uid)
              : [];

            return (
          <div className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div>
                <h2 className="font-display text-base font-extrabold text-neutral-950">
                  {isOfficialOwner
                    ? `Catálogo Registrado no Banco (${sellerProducts.length})`
                    : `Produtos da Minha Loja (${sellerProducts.length})`}
                </h2>
                <p className="text-xs text-neutral-500">
                  Edite preço, estoque ou foto dos seus produtos salvos em `marketplace_products`.
                </p>
              </div>
              <Package className="w-5 h-5 text-neutral-400" />
            </div>

            {sellerProducts.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="text-xs font-semibold text-neutral-700">
                  Nenhum produto cadastrado na sua loja ainda.
                </p>
                <p className="text-[11px] text-neutral-500">
                  {sellerStore
                    ? 'Use o formulário ao lado para cadastrar o primeiro item da sua loja.'
                    : 'Crie primeiro sua loja fixa ao lado para começar a vender.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-neutral-100">
                {sellerProducts.map((prod) => {
                  const isOwner =
                    authUser?.uid === prod.sellerId || isOfficialOwner;
                  const isEditingThis = editingProductId === prod.id;
                  return (
                    <div key={prod.id} className="py-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-lg overflow-hidden bg-neutral-100 border border-neutral-200 shrink-0">
                            <SafeImage
                              src={prod.image}
                              alt={prod.title}
                              className="w-full h-full object-cover"
                              fallbackLabel={prod.title}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-neutral-950 truncate">
                              {prod.title}
                            </p>
                            <p className="text-[11px] text-neutral-500 truncate">
                              {prod.storeName} · SKU {prod.sku} ·{' '}
                              {prod.shippingOrigin}
                            </p>
                            <p className="font-mono text-xs font-bold text-neutral-900 mt-0.5 tabular-nums">
                              {formatBRL(prod.price)}
                              {prod.oldPrice && prod.oldPrice > prod.price && (
                                <span className="ml-1.5 text-[10px] text-neutral-400 line-through">
                                  {formatBRL(prod.oldPrice)}
                                </span>
                              )}{' '}
                              · Estoque: {prod.stock}
                            </p>
                          </div>
                        </div>

                        {isOwner && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                isEditingThis
                                  ? setEditingProductId(null)
                                  : startEditingProduct(prod)
                              }
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold transition-colors ${
                                isEditingThis
                                  ? 'bg-[#0A0A0C] text-[#65FF00]'
                                  : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-800'
                              }`}
                              title="Editar preço e foto"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>{isEditingThis ? 'Fechar' : 'Editar'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void onUpdateProductStock(
                                  prod.id,
                                  Math.max(0, prod.stock - 1)
                                )
                              }
                              className="px-2 py-1 rounded bg-neutral-100 hover:bg-neutral-200 text-xs font-mono font-bold"
                              title="Diminuir estoque"
                            >
                              -1
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void onUpdateProductStock(prod.id, prod.stock + 1)
                              }
                              className="px-2 py-1 rounded bg-neutral-100 hover:bg-neutral-200 text-xs font-mono font-bold"
                              title="Repor estoque"
                            >
                              +1
                            </button>
                            <button
                              type="button"
                              onClick={() => void onDeleteProduct(prod.id)}
                              className="p-1.5 rounded text-neutral-400 hover:text-red-600 hover:bg-red-50"
                              title="Excluir produto"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {isEditingThis && (
                        <form
                          onSubmit={(e) => void handleSaveProductEdit(e, prod.id)}
                          className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-3"
                        >
                          {editProdError && (
                            <p className="text-xs text-red-600 font-medium">
                              {editProdError}
                            </p>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                                Título
                              </label>
                              <input
                                type="text"
                                maxLength={140}
                                value={editProdTitle}
                                onChange={(e) => setEditProdTitle(e.target.value)}
                                className="w-full h-8 px-2.5 text-xs rounded-lg border border-neutral-200 bg-white"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                                  Preço (R$)
                                </label>
                                <input
                                  type="text"
                                  value={editProdPrice}
                                  onChange={(e) => setEditProdPrice(e.target.value)}
                                  className="w-full h-8 px-2.5 text-xs font-mono rounded-lg border border-neutral-200 bg-white"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                                  Preço De (opc.)
                                </label>
                                <input
                                  type="text"
                                  value={editProdOldPrice}
                                  onChange={(e) =>
                                    setEditProdOldPrice(e.target.value)
                                  }
                                  placeholder="0.00"
                                  className="w-full h-8 px-2.5 text-xs font-mono rounded-lg border border-neutral-200 bg-white"
                                />
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                                Estoque
                              </label>
                              <input
                                type="number"
                                min={0}
                                max={100000}
                                value={editProdStock}
                                onChange={(e) => setEditProdStock(e.target.value)}
                                className="w-full h-8 px-2.5 text-xs font-mono rounded-lg border border-neutral-200 bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                                Tag
                              </label>
                              <input
                                type="text"
                                maxLength={40}
                                value={editProdTag}
                                onChange={(e) => setEditProdTag(e.target.value)}
                                className="w-full h-8 px-2.5 text-xs rounded-lg border border-neutral-200 bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                                Origem Frete
                              </label>
                              <input
                                type="text"
                                maxLength={80}
                                value={editProdOrigin}
                                onChange={(e) => setEditProdOrigin(e.target.value)}
                                className="w-full h-8 px-2.5 text-xs rounded-lg border border-neutral-200 bg-white"
                              />
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <div className="w-11 h-11 rounded-lg overflow-hidden bg-white border border-neutral-200 shrink-0">
                                <SafeImage
                                  src={editProdImage}
                                  alt={editProdTitle}
                                  className="w-full h-full object-cover"
                                  fallbackLabel={editProdTitle}
                                />
                              </div>
                              <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-[11px] font-bold cursor-pointer hover:bg-neutral-800">
                                <Upload className="w-3 h-3" />
                                <span>
                                  {uploadingEditProdPhoto
                                    ? 'Carregando...'
                                    : 'Trocar foto / figura'}
                                </span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) =>
                                    void handleEditProductPhotoUpload(e)
                                  }
                                  className="sr-only"
                                />
                              </label>
                              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-neutral-700 cursor-pointer ml-auto">
                                <input
                                  type="checkbox"
                                  checked={editProdFreeShipping}
                                  onChange={(e) =>
                                    setEditProdFreeShipping(e.target.checked)
                                  }
                                />
                                <span>Frete grátis FN42</span>
                              </label>
                            </div>
                            <input
                              type="text"
                              value={
                                editProdImage.startsWith('data:image/')
                                  ? ''
                                  : editProdImage
                              }
                              onChange={(e) => setEditProdImage(e.target.value)}
                              placeholder="Ou cole uma nova URL de imagem..."
                              className="w-full h-8 px-2.5 text-[11px] font-mono rounded-lg border border-neutral-200 bg-white"
                            />
                          </div>

                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingProductId(null)}
                              className="px-3 py-1.5 rounded-lg border border-neutral-300 text-xs font-semibold text-neutral-700"
                            >
                              Cancelar
                            </button>
                            <button
                              type="submit"
                              disabled={editProdBusy || uploadingEditProdPhoto}
                              className="px-3.5 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 disabled:opacity-50"
                            >
                              {editProdBusy
                                ? 'Salvando...'
                                : 'Salvar Preço & Foto'}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
            );
          })()}
        </div>
      )}

      {/* TAB 3: BANCO DE PAGAMENTOS, TRANSAÇÕES & FRETES */}
      {effectiveTab === 'banco' && (
        <div className="space-y-6">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-950 space-y-0.5">
              <p className="font-bold">
                Ambiente demonstrativo de pedidos e estornos (sem gateway financeiro real)
              </p>
              <p className="text-amber-800">
                As transições de pagamento, envio e reembolso registradas aqui servem para demonstração do fluxo de pedidos. Nenhuma cobrança bancária, Pix real ou estorno financeiro externo é executado nesta versão.
              </p>
            </div>
          </div>

          {!authUser && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-blue-950">
                  Entre na sua conta para sincronizar o histórico de pedidos
                </p>
                <p className="text-xs text-blue-800">
                  Pedidos criados antes do login ficam salvos apenas localmente neste navegador.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void onSignInGoogle()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0070F3] text-white text-xs font-bold hover:bg-blue-600"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Entrar / Sincronizar</span>
              </button>
            </div>
          )}

          {/* Orders & Logistics History */}
          {(() => {
            const ongoingCount = orders.filter((o) =>
              [
                'aguardando_pagamento',
                'pago',
                'em_separacao',
                'em_transito',
              ].includes(o.shippingStatus)
            ).length;
            const deliveredCount = orders.filter(
              (o) => o.shippingStatus === 'entregue'
            ).length;
            const refundCount = orders.filter(
              (o) =>
                o.shippingStatus === 'reembolsado' ||
                o.paymentStatus === 'estornado'
            ).length;
            const canceledCount = orders.filter(
              (o) => o.shippingStatus === 'cancelado'
            ).length;

            const filteredOrders = orders.filter((o) => {
              if (orderHistoryFilter === 'andamento') {
                return [
                  'aguardando_pagamento',
                  'pago',
                  'em_separacao',
                  'em_transito',
                ].includes(o.shippingStatus);
              }
              if (orderHistoryFilter === 'entregues') {
                return o.shippingStatus === 'entregue';
              }
              if (orderHistoryFilter === 'reembolsos') {
                return (
                  o.shippingStatus === 'reembolsado' ||
                  o.paymentStatus === 'estornado'
                );
              }
              if (orderHistoryFilter === 'cancelados') {
                return o.shippingStatus === 'cancelado';
              }
              return true;
            });

            return (
              <section className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-neutral-950 flex items-center gap-2">
                      <Truck className="w-5 h-5 text-neutral-700" />
                      <span>
                        Histórico de Pedidos, Fretes & Reembolsos ({orders.length})
                      </span>
                    </h2>
                    <p className="text-xs text-neutral-500">
                      Acompanhe pedidos em andamento, entregas concluídas, cancelamentos e reembolsos/estornos.
                    </p>
                  </div>
                </div>

                {/* Order History Status Filters */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'todos', label: `Todos (${orders.length})` },
                      {
                        id: 'andamento',
                        label: `Em andamento (${ongoingCount})`,
                      },
                      {
                        id: 'entregues',
                        label: `Entregues (${deliveredCount})`,
                      },
                      {
                        id: 'reembolsos',
                        label: `Reembolsos (${refundCount})`,
                      },
                      {
                        id: 'cancelados',
                        label: `Cancelados (${canceledCount})`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setOrderHistoryFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        orderHistoryFilter === tab.id
                          ? 'bg-[#0A0A0C] text-[#65FF00]'
                          : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {filteredOrders.length === 0 ? (
                  <div className="py-10 text-center space-y-2">
                    <p className="text-sm font-bold text-neutral-900">
                      {orders.length === 0
                        ? 'Nenhum pedido registrado ainda'
                        : 'Nenhum pedido neste filtro'}
                    </p>
                    <p className="text-xs text-neutral-500 max-w-md mx-auto">
                      {orders.length === 0
                        ? 'Adicione itens da Vitrine ao Carrinho e finalize um pedido para gravar a transação e acompanhar frete, cancelamento ou reembolso aqui.'
                        : 'Altere o filtro acima para visualizar os demais pedidos do histórico da loja.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredOrders.map((order) => {
                      const statusMeta =
                        SHIPPING_STATUS_LABELS[order.shippingStatus];
                      const nextLabel =
                        NEXT_ACTION_LABEL[order.shippingStatus];
                      const isBusy = busyOrderId === order.id;
                      const canCancel =
                        order.shippingStatus === 'aguardando_pagamento' ||
                        order.shippingStatus === 'pago' ||
                        order.shippingStatus === 'em_separacao';
                      const canRefund =
                        order.paymentStatus === 'pago' &&
                        (order.shippingStatus === 'pago' ||
                          order.shippingStatus === 'em_separacao' ||
                          order.shippingStatus === 'em_transito' ||
                          order.shippingStatus === 'entregue');

                      return (
                        <article
                          key={order.id}
                          className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 space-y-3"
                        >
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-xs font-extrabold text-neutral-950">
                                  #{order.orderCode}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded border text-[11px] font-bold ${statusMeta.color}`}
                                >
                                  {statusMeta.label}
                                </span>
                                {order.paymentStatus === 'estornado' && (
                                  <span className="px-2 py-0.5 rounded border border-amber-300 bg-amber-50 text-amber-900 text-[11px] font-bold">
                                    Valor Estornado
                                  </span>
                                )}
                                <span className="text-[11px] text-neutral-500 font-medium">
                                  {order.paymentMethod} ·{' '}
                                  {order.shippingCarrier}
                                </span>
                              </div>
                              <p className="text-xs font-semibold text-neutral-900 truncate">
                                {order.itemsSummary}
                              </p>
                              <p className="text-[11px] text-neutral-500">
                                Loja: {order.storeName} · Comprador:{' '}
                                {order.buyerName}
                                {order.trackingCode
                                  ? ` · Rastreio: ${order.trackingCode}`
                                  : ''}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <div className="text-right mr-1">
                                <p className="font-mono text-sm font-extrabold text-neutral-950 tabular-nums">
                                  {formatBRL(order.totalAmount)}
                                </p>
                                <p className="text-[10px] font-mono text-neutral-500 tabular-nums">
                                  Frete: {formatBRL(order.shippingFee)}
                                </p>
                              </div>

                              {order.shippingStatus === 'em_separacao' && (
                                <input
                                  type="text"
                                  maxLength={40}
                                  placeholder="Cód. rastreio (opcional)"
                                  value={trackingInputs[order.id] || ''}
                                  onChange={(e) =>
                                    setTrackingInputs((prev) => ({
                                      ...prev,
                                      [order.id]: e.target.value,
                                    }))
                                  }
                                  className="h-8 px-2.5 w-40 text-xs font-mono uppercase rounded-lg border border-neutral-300 bg-white focus:outline-none focus:border-neutral-500"
                                />
                              )}

                              {nextLabel && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={async () => {
                                    setBusyOrderId(order.id);
                                    try {
                                      await onAdvanceOrder(
                                        order,
                                        trackingInputs[order.id]
                                      );
                                    } finally {
                                      setBusyOrderId(null);
                                    }
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 transition-colors disabled:opacity-50 whitespace-nowrap"
                                >
                                  <span>
                                    {isBusy ? 'Atualizando...' : nextLabel}
                                  </span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {canCancel && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={async () => {
                                    setBusyOrderId(order.id);
                                    try {
                                      await onCancelOrRefundOrder(
                                        order,
                                        'cancelar'
                                      );
                                    } finally {
                                      setBusyOrderId(null);
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 transition-colors disabled:opacity-50 whitespace-nowrap"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Cancelar pedido</span>
                                </button>
                              )}

                              {canRefund && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={async () => {
                                    setBusyOrderId(order.id);
                                    try {
                                      await onCancelOrRefundOrder(
                                        order,
                                        'reembolsar'
                                      );
                                    } finally {
                                      setBusyOrderId(null);
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-semibold hover:bg-amber-100 transition-colors disabled:opacity-50 whitespace-nowrap"
                                >
                                  <RefreshCw className="w-3.5 h-3.5" />
                                  <span>Solicitar reembolso</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })()}

          {/* Payment Transactions Ledger */}
          <section className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-neutral-950 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-neutral-700" />
                  <span>
                    Registro de Transações & Pagamentos ({transactions.length})
                  </span>
                </h2>
                <p className="text-xs text-neutral-500">
                  Histórico auditável de cada pagamento e mudança de etapa logística (`payment_transactions`).
                </p>
              </div>
            </div>

            {transactions.length === 0 ? (
              <p className="text-xs text-neutral-500 py-6 text-center">
                Nenhuma transação registrada ainda.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-neutral-200 text-neutral-500 font-semibold">
                      <th className="py-2.5 pr-4">Pedido</th>
                      <th className="py-2.5 pr-4">Evento / Transição</th>
                      <th className="py-2.5 pr-4">Pagamento</th>
                      <th className="py-2.5 pr-4">Valor</th>
                      <th className="py-2.5 pr-4">Detalhe / Rastreio</th>
                      <th className="py-2.5">Data</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {transactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-neutral-50/70">
                        <td className="py-2.5 pr-4 font-mono font-bold text-neutral-950 whitespace-nowrap">
                          #{tx.orderCode}
                        </td>
                        <td className="py-2.5 pr-4 font-semibold text-neutral-900 whitespace-nowrap">
                          {EVENT_TYPE_LABELS[tx.eventType]}
                        </td>
                        <td className="py-2.5 pr-4 text-neutral-700 whitespace-nowrap">
                          {tx.paymentMethod} ({tx.paymentStatus})
                        </td>
                        <td className="py-2.5 pr-4 font-mono font-bold text-neutral-950 tabular-nums whitespace-nowrap">
                          {formatBRL(tx.amount)}
                        </td>
                        <td className="py-2.5 pr-4 text-neutral-600 max-w-xs truncate">
                          {tx.note}
                        </td>
                        <td className="py-2.5 font-mono text-neutral-500 whitespace-nowrap">
                          {tx.createdAt || 'Agora'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Product Detail & Buyer Reviews Modal */}
      {selectedProductOffer && (() => {
        const saved = wishlistItems.find(
          (w) =>
            w.sourceStoreId === selectedProductOffer.id ||
            w.title === selectedProductOffer.title
        );
        const colId =
          selectedCollectionMap[selectedProductOffer.id] ||
          saved?.collectionId ||
          collections[0]?.id ||
          '';
        const hasPurchased = Boolean(
          authUser &&
            orders.some(
              (o) =>
                o.buyerId === authUser.uid &&
                (o.primaryProductId === selectedProductOffer.id ||
                  o.itemsSummary
                    .toLowerCase()
                    .includes(selectedProductOffer.title.toLowerCase()))
            )
        );
        return (
          <ProductDetailModal
            offer={selectedProductOffer}
            boxPlans={effectiveBoxPlans}
            reviews={reviews}
            authUser={authUser}
            alreadySavedToWishlist={Boolean(saved)}
            hasPurchasedProduct={hasPurchased}
            onClose={() => setSelectedProductOffer(null)}
            onAddToCart={onAddToCart}
            onAddConfiguredBoxToCart={onAddConfiguredBoxToCart}
            onToggleWishlist={() =>
              onSaveOfferToWishlist(selectedProductOffer, colId)
            }
            onOpenAuth={() => void onSignInGoogle()}
            onOpenBoxOfficialTab={
              isOfficialOwner ? () => setActiveTab('box_oficial') : undefined
            }
            onSubmitReview={onSubmitReview}
            onDeleteReview={onDeleteReview}
            onReportProduct={onReportProduct}
          />
        );
      })()}
    </div>
  );
}
