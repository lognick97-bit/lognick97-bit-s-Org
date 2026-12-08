export type ArcadeBadgeType = 'destaque' | 'patrocinado' | 'oficial' | 'equipe';

export type NavSection =
  | 'feed'
  | 'lives'
  | 'entretenimento'
  | 'fandoms'
  | 'lojas'
  | 'carrinho'
  | 'perfil';

export type WishlistPriority = 'alta' | 'media' | 'adquirido';

export type ItemCategory =
  | 'Figures'
  | 'Mangás & HQs'
  | 'Streetwear'
  | 'Games & Retro'
  | 'RPG de Mesa'
  | 'Humor';

export interface CreatorProfile {
  id: string;
  username: string;
  displayName: string;
  initials: string;
  badge: ArcadeBadgeType;
  roleLabel: string;
  bio: string;
  followersCount: number;
  following: boolean;
  publicItemsCount: number;
}

export interface UserProfile {
  displayName: string;
  username: string;
  initials: string;
  badge: ArcadeBadgeType;
  level: number;
  title: string;
  location: string;
  accountType: string;
  xp: number;
  xpNext: number;
  coins: number;
  unlockedCouponIds: string[];
  followedYoutuberIds?: string[];
  boxSlotsUsed: number;
  boxSlotsMax: number;
  coverImage: string;
  bio: string;
  visibility: 'Público' | 'Amigos';
}

export interface FeedComment {
  id: string;
  authorId: string;
  authorUsername: string;
  authorInitials: string;
  authorBadge: ArcadeBadgeType;
  text: string;
  createdAt: string;
}

export interface FeedPost {
  id: string;
  authorUsername: string;
  authorDisplayName: string;
  authorInitials: string;
  authorBadge: ArcadeBadgeType;
  createdAt: string;
  content: string;
  itemTitle?: string;
  itemPrice?: number;
  oldPrice?: number;
  storeName?: string;
  category: ItemCategory;
  image?: string;
  likesCount: number;
  comments: FeedComment[];
  isSponsored?: boolean;
  hashtags?: string[];
  pinnedProductId?: string;
  pinnedExternalUrl?: string;
  pinnedProductLabel?: string;
}

export interface FeedPinProductOption {
  id: string;
  title: string;
  price: number;
  storeName: string;
  category: ItemCategory;
  image: string;
}

export interface CollectionBoard {
  id: string;
  name: string;
  description: string;
  category: ItemCategory | 'Geral';
  accentColor: string;
  budgetLimit?: number;
  isPublic: boolean;
  createdAt: string;
  ownerUsername?: string;
  iconImage?: string;
  iconLabel?: string;
  fandomGroupId?: string;
  fandomName?: string;
  wishlistRefUrl?: string;
}

export interface CommunityFandomPage {
  id: string;
  name: string;
  ownerUsername: string;
  ownerDisplayName: string;
  description: string;
  itemsCount: number;
}

export interface FandomGroupPollOption {
  id: string;
  label: string;
  votes: number;
}

export interface FandomGroupPoll {
  question: string;
  options: FandomGroupPollOption[];
  votedOptionId?: string;
}

export type FandomGroupPostType = 'texto' | 'foto' | 'video' | 'enquete';

export interface FandomGroupPost {
  id: string;
  groupId: string;
  authorUsername: string;
  authorDisplayName: string;
  authorInitials: string;
  authorBadge: ArcadeBadgeType;
  createdAt: string;
  postType: FandomGroupPostType;
  content: string;
  photoUrl?: string;
  videoUrl?: string;
  videoTitle?: string;
  poll?: FandomGroupPoll;
  likesCount: number;
  liked?: boolean;
  comments: FeedComment[];
}

export interface FandomGroupMember {
  username: string;
  displayName: string;
  initials: string;
  badge: ArcadeBadgeType;
  role: string;
}

export interface FandomGroup {
  id: string;
  title: string;
  membersCount: number;
  description: string;
  category: ItemCategory | 'Geral';
  iconImage?: string;
  linkedCollectionId?: string;
  linkedCollectionName?: string;
  wishlistRefLabel?: string;
  joined?: boolean;
  ownerUsername?: string;
  badge?: ArcadeBadgeType;
  communityPages?: CommunityFandomPage[];
  members?: FandomGroupMember[];
}

export interface WishlistItem {
  id: string;
  sourcePostId?: string;
  sourceStoreId?: string;
  collectionId: string;
  title: string;
  authorOrStore: string;
  category: ItemCategory;
  price: number;
  oldPrice?: number;
  priority: WishlistPriority;
  notes: string;
  image?: string;
  likedAt: string;
  referenceUrl?: string;
  fandomGroupId?: string;
  fandomGroupName?: string;
}

export interface StoreOffer {
  id: string;
  storeName: string;
  storeBadge: ArcadeBadgeType;
  title: string;
  category: ItemCategory;
  price: number;
  oldPrice?: number;
  freeShippingEligible: boolean;
  image: string;
  tag: string;
  description?: string;
}

export type EntertainmentGenre =
  | 'Anime & Mangá'
  | 'Games & eSports'
  | 'Cinema & Séries'
  | 'RPG & Fantasia';

export interface EntertainmentItem {
  id: string;
  monogram: string;
  title: string;
  genre: EntertainmentGenre;
  wishlistCategory: ItemCategory;
  fandom: string;
  edition: string;
  description: string;
  price: number;
  gradientFrom: string;
  gradientTo: string;
  labelBg: string;
  image?: string;
  fandomChannel?: {
    fandomLabel: string;
    youtuberName: string;
    youtuberHandle: string;
  };
}

export interface PartnerYoutuber {
  id: string;
  name: string;
  handle: string;
  initials?: string;
  fandom: string;
  subscribers: string;
  topic: string;
  badge: ArcadeBadgeType;
}

export interface LiveProduct {
  id: string;
  title: string;
  price: number;
  oldPrice?: number;
  stockLeft: number;
  category: ItemCategory;
  image: string;
}

export interface LiveShoppingStream {
  id: string;
  formatType?: 'live' | 'reel';
  durationLabel?: string;
  hostUsername: string;
  hostDisplayName: string;
  hostInitials: string;
  hostBadge: ArcadeBadgeType;
  title: string;
  viewersCount: number;
  couponCode: string;
  coverImage: string;
  products: LiveProduct[];
  chatMessages: { id: string; user: string; text: string }[];
}

export interface CommunityBoxNerd {
  id: string;
  username: string;
  displayName: string;
  initials: string;
  badge: ArcadeBadgeType;
  level: number;
  title: string;
  itemIds: string[];
}

export interface CartItem {
  id: string;
  title: string;
  storeName: string;
  category: ItemCategory;
  price: number;
  quantity: number;
  image?: string;
  subtitle?: string;
}

export interface PlatformCoupon {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  badgeText: string;
  accentColor: string;
  kind: 'percent' | 'shipping' | 'box2x1';
  discountPercent?: number;
  xpCost: number;
  coinsCost: number;
  requiredLevel?: number;
  requiredXp?: number;
  isHolidayDecember?: boolean;
  sponsoredBy?: string;
  active?: boolean;
}

export interface SellerStore {
  sellerId: string;
  storeName: string;
  storeBadge: ArcadeBadgeType;
  locked: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type PaymentMethod = 'Pix' | 'Cartão de Crédito' | 'Boleto';
export type PaymentStatus = 'aguardando_pagamento' | 'pago' | 'estornado';
export type ShippingCarrier = 'Frete Grátis FN42' | 'Correios PAC' | 'Expresso SEDEX';
export type OrderShippingStatus =
  | 'aguardando_pagamento'
  | 'pago'
  | 'em_separacao'
  | 'em_transito'
  | 'entregue'
  | 'cancelado'
  | 'reembolsado';

export interface MarketplaceProduct {
  id: string;
  sellerId: string;
  storeName: string;
  storeBadge: ArcadeBadgeType;
  title: string;
  sku: string;
  category: ItemCategory;
  price: number;
  oldPrice?: number;
  stock: number;
  freeShippingEligible: boolean;
  shippingOrigin: string;
  image: string;
  tag: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface MarketplaceOrderItem {
  productId: string;
  title: string;
  storeName: string;
  quantity: number;
  unitPrice: number;
}

export interface MarketplaceOrder {
  id: string;
  orderCode: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  storeName: string;
  itemCount: number;
  itemsSummary: string;
  primaryProductId: string;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  couponCode: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  shippingCarrier: ShippingCarrier;
  shippingStatus: OrderShippingStatus;
  trackingCode: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaymentTransaction {
  id: string;
  orderId: string;
  orderCode: string;
  buyerId: string;
  sellerId: string;
  storeName: string;
  eventType:
    | 'criacao_pedido'
    | 'pagamento_confirmado'
    | 'separacao_estoque'
    | 'despacho_frete'
    | 'entrega_concluida'
    | 'pedido_cancelado'
    | 'reembolso_solicitado';
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  shippingStatus: OrderShippingStatus;
  amount: number;
  shippingFee: number;
  trackingCode: string;
  note: string;
  createdAt?: string;
}

export interface CheckoutPayload {
  paymentMethod: PaymentMethod;
  shippingCarrier: ShippingCarrier;
  shippingFee: number;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  couponCode: string;
}

export interface BoxInterestLikeEntry {
  count: number;
  liked: boolean;
}

export type BoxInterestLikeMap = Record<string, BoxInterestLikeEntry>;

export interface SocialNotification {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  read: boolean;
  kind: 'curtida' | 'comentario' | 'grupo' | 'cupom';
  actorUsername?: string;
}

export interface DirectMessage {
  id: string;
  recipientUsername: string;
  recipientDisplayName: string;
  senderUsername: string;
  text: string;
  createdAt: string;
  unread?: boolean;
}

export interface SocialHistoryEntry {
  id: string;
  scope: 'colecao' | 'item' | 'post';
  actionLabel: string;
  targetTitle: string;
  createdAt: string;
}

export interface TrashedWishlistItem {
  item: WishlistItem;
  deletedAt: string;
}

export interface TrashedCollectionBoard {
  collection: CollectionBoard;
  deletedAt: string;
}

export interface TrashedFeedPost {
  post: FeedPost;
  deletedAt: string;
}

export interface FirebaseAuthUserSummary {
  uid: string;
  displayName: string | null;
  email: string | null;
  emailVerified: boolean;
  providerIds?: string[];
}

export type LegalDocumentId =
  | 'termos_uso'
  | 'politica_privacidade'
  | 'politica_cookies'
  | 'politica_compras'
  | 'regras_comunidade';

export type LegalAcceptanceAction =
  | 'aceitou'
  | 'confirmou_ciencia'
  | 'recusou'
  | 'retirou_consentimento';

export type LegalAcceptanceOrigin =
  | 'cadastro'
  | 'login'
  | 'atualizacao_versao'
  | 'configuracoes';

export interface LegalAcceptanceRecord {
  id: string;
  userId: string;
  documentId: LegalDocumentId;
  documentTitle: string;
  version: string;
  action: LegalAcceptanceAction;
  origin: LegalAcceptanceOrigin;
  requiresNewConsent?: boolean;
  createdAt: string;
}

export interface UserAccountRecord {
  userId: string;
  email: string;
  displayName: string;
  username: string;
  marketingOptIn: boolean;
  termsAcceptedVersion: string;
  privacyAckVersion: string;
  accountStatus: 'ativo' | 'exclusao_solicitada';
  deletionRequestedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type PrivacyRequestType =
  | 'acesso'
  | 'correcao'
  | 'exclusao'
  | 'oposicao_marketing'
  | 'informacao_tratamento';

export type PrivacyRequestStatus =
  | 'recebida'
  | 'em_analise'
  | 'concluida'
  | 'retencao_legal_aplicada';

export interface PrivacyRequestRecord {
  id: string;
  protocol: string;
  userId: string;
  requestType: PrivacyRequestType;
  details: string;
  status: PrivacyRequestStatus;
  retentionNote?: string;
  createdAt: string;
  updatedAt: string;
}

export type ModerationTargetType =
  | 'post_feed'
  | 'post_grupo'
  | 'perfil'
  | 'produto_loja';

export type ModerationReason =
  | 'conteudo_improprio'
  | 'protecao_menor'
  | 'fraude_golpe'
  | 'propriedade_intelectual'
  | 'assedio_spam';

export interface ModerationReportRecord {
  id: string;
  reporterId: string;
  targetType: ModerationTargetType;
  targetId: string;
  targetAuthorUsername: string;
  reason: ModerationReason;
  details: string;
  status: 'recebida' | 'em_analise' | 'resolvida';
  createdAt: string;
}

export interface PendingComplianceSync {
  email: string;
  displayName: string;
  username: string;
  marketingOptIn: boolean;
  termsVersion: string;
  privacyVersion: string;
  origin: LegalAcceptanceOrigin;
  recordedAtIso: string;
}

export type BoxWeightTier = 'leve' | 'pesada';
export type BoxPlanCycle = 'mensal' | 'anual';

export interface BoxPlanOption {
  weight: BoxWeightTier;
  title: string;
  tagline: string;
  monthlyPrice: number;
  weightLabel: string;
  includedItems: string[];
  image: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  rating: number;
  comment: string;
  variantLabel?: string;
  verifiedPurchase: boolean;
  isDemoSeed?: boolean;
  createdAt: string;
}

