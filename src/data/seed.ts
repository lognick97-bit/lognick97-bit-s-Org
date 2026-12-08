import {
  BoxPlanOption,
  CartItem,
  CollectionBoard,
  CommunityBoxNerd,
  CreatorProfile,
  DirectMessage,
  EntertainmentItem,
  FandomGroup,
  FandomGroupPost,
  FeedPost,
  LiveShoppingStream,
  PartnerYoutuber,
  PlatformCoupon,
  ProductReview,
  SocialNotification,
  StoreOffer,
  UserProfile,
  WishlistItem,
} from '../types';

export const ASSETS = {
  mecha: '/src/assets/images/figure_mecha_collectible_1796400179236.jpg',
  manga: '/src/assets/images/manga_box_set_1796400178797.jpg',
  streetwear: '/src/assets/images/streetwear_tee_drop_1796400178591.jpg',
  handheld: '/src/assets/images/retro_handheld_console_1796400179157.jpg',
  rpg: '/src/assets/images/rpg_dice_kit_1796400179530.jpg',
  cover: '/src/assets/images/profile_cover_geek_1796400180012.jpg',
};

export const INITIAL_USER: UserProfile = {
  displayName: 'Colecionador #1',
  username: 'usuario1',
  initials: 'C1',
  badge: 'oficial',
  level: 1,
  title: 'Primeiro Colecionador',
  location: 'Brasil',
  accountType: 'Colecionador',
  xp: 0,
  xpNext: 200,
  coins: 0,
  unlockedCouponIds: [],
  followedYoutuberIds: [],
  boxSlotsUsed: 0,
  boxSlotsMax: 16,
  coverImage: ASSETS.cover,
  bio: 'Primeiro usuário da plataforma Ficha Nerd 42.',
  visibility: 'Público',
};

export const INITIAL_CREATORS: CreatorProfile[] = [];

export const INITIAL_COLLECTIONS: CollectionBoard[] = [];

export const INITIAL_FANDOM_GROUPS: FandomGroup[] = [];

export const INITIAL_POSTS: FeedPost[] = [];

export const INITIAL_WISHLIST_ITEMS: WishlistItem[] = [];

export const STORE_OFFERS: StoreOffer[] = [
  {
    id: 'offer-box-natal',
    storeName: 'Box Ficha Nerd 42 Oficial',
    storeBadge: 'oficial',
    title: 'BOX_FN42 & BIG_BOX_FN42 (Oficial)',
    category: 'Figures',
    price: 199.9,
    oldPrice: 249.9,
    freeShippingEligible: true,
    image: ASSETS.mecha,
    tag: 'Loja Oficial FN42',
    description:
      'Assinatura e compra mensal oficial do Ficha Nerd 42. Escolha entre BOX_FN42 ou BIG_BOX_FN42 (com cupom) e alterne entre compra mensal para avaliar ou plano anual com 4% OFF.',
  },
];

export const ENTERTAINMENT_CATALOG: EntertainmentItem[] = [];

// 0 / 16 initial slots filled — fresh start for User #1
export const INITIAL_BOXNERD_SLOTS: (string | null)[] = Array<string | null>(16).fill(null);

export const COMMUNITY_BOXNERDS: CommunityBoxNerd[] = [];

export const INITIAL_CART_ITEMS: CartItem[] = [];

export const PARTNER_YOUTUBERS: PartnerYoutuber[] = [];

export const PLATFORM_COUPONS: PlatformCoupon[] = [
  {
    id: 'cupom-big-box-fn42',
    code: 'BIG_BOX_FN42',
    title: '12% OFF · Cupom Oficial BIG_BOX_FN42',
    subtitle:
      'Desconto oficial aplicável na BIG_BOX_FN42, BOX_FN42 e itens do carrinho.',
    badgeText: '12% BIG BOX',
    accentColor: '#0A0A0C',
    kind: 'percent',
    discountPercent: 12,
    xpCost: 0,
    coinsCost: 0,
  },
  {
    id: 'cupom-natal-box',
    code: 'NATALBOX2X1',
    title: 'Natal Mês 12 · Compre 1 Caixa Box e Leve 2',
    subtitle:
      '1 Caixa Box comprada ganha outra grátis (custeado pelos anúncios parceiros). Exclusivo para usuários com Nível 2+ ou 180 XP.',
    badgeText: '2x1 BOX',
    accentColor: '#DC2626',
    kind: 'box2x1',
    xpCost: 0,
    coinsCost: 0,
    requiredLevel: 2,
    requiredXp: 180,
    isHolidayDecember: true,
    sponsoredBy: 'Anúncios Parceiros · Mês 12',
  },
  {
    id: 'cupom-fichanerd',
    code: 'FICHANERD',
    title: '10% OFF no Bazar & Lojas',
    subtitle: 'Desconto direto no subtotal do carrinho ou sacola da live.',
    badgeText: '10% OFF',
    accentColor: '#0A0A0C',
    kind: 'percent',
    discountPercent: 10,
    xpCost: 0,
    coinsCost: 0,
  },
  {
    id: 'cupom-live15',
    code: 'LIVE15',
    title: '15% OFF · Cupom de Live & Bazar',
    subtitle: 'Troque XP ou Moedas FN42 para liberar 15% de desconto.',
    badgeText: '15% OFF',
    accentColor: '#7C3AED',
    kind: 'percent',
    discountPercent: 15,
    xpCost: 35,
    coinsCost: 60,
  },
  {
    id: 'cupom-frete42',
    code: 'FRETE42',
    title: 'Frete Grátis Sem Valor Mínimo',
    subtitle: 'Zera o frete de qualquer pedido usando seus pontos do Bazar.',
    badgeText: 'FRETE R$0',
    accentColor: '#10B981',
    kind: 'shipping',
    xpCost: 25,
    coinsCost: 40,
  },
];

export const LIVE_SHOPPING_STREAMS: LiveShoppingStream[] = [];

export const INITIAL_FANDOM_GROUP_POSTS: FandomGroupPost[] = [];

export const INITIAL_NOTIFICATIONS: SocialNotification[] = [];

export const INITIAL_DIRECT_MESSAGES: DirectMessage[] = [];

export const ANNUAL_BOX_DISCOUNT_RATE = 0.04;

export const BOX_FN42_PLANS: BoxPlanOption[] = [
  {
    weight: 'leve',
    title: 'BOX_FN42',
    tagline: 'Curadoria compacta para testar e avaliar todo mês.',
    monthlyPrice: 129.9,
    weightLabel: 'BOX_FN42 · Caixa Compacta até 800g',
    includedItems: [
      '1 mangá ou HQ de destaque da edição',
      '1 keycap artisan ou pin esmaltado oficial FN42',
      'Cartela de adesivos + card numerado da temporada',
    ],
    image: ASSETS.manga,
  },
  {
    weight: 'pesada',
    title: 'BIG_BOX_FN42',
    tagline: 'Edição robusta (com cupom) para colecionadores de estante e bancada.',
    monthlyPrice: 199.9,
    weightLabel: 'BIG_BOX_FN42 · Caixa Colecionador 1,6kg+ (Elegível a Cupom)',
    includedItems: [
      '1 figure colecionável ou camiseta heavyweight 280g',
      '1 item de mesa/RPG ou acessório de console retrô',
      'Elegível ao cupom BIG_BOX_FN42 / NATALBOX2X1 + brinde surpresa',
    ],
    image: ASSETS.mecha,
  },
];

export const INITIAL_PRODUCT_REVIEWS: ProductReview[] = [];

export function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}



