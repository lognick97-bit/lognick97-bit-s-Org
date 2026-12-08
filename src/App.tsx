import { useCallback, useEffect, useRef, useState } from 'react';
import { User as FirebaseUser, onAuthStateChanged } from 'firebase/auth';
import {
  ASSETS,
  BOX_FN42_PLANS,
  ENTERTAINMENT_CATALOG,
  INITIAL_BOXNERD_SLOTS,
  INITIAL_CART_ITEMS,
  INITIAL_COLLECTIONS,
  INITIAL_CREATORS,
  INITIAL_DIRECT_MESSAGES,
  INITIAL_FANDOM_GROUPS,
  INITIAL_FANDOM_GROUP_POSTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_POSTS,
  INITIAL_PRODUCT_REVIEWS,
  INITIAL_USER,
  INITIAL_WISHLIST_ITEMS,
  LIVE_SHOPPING_STREAMS,
  PLATFORM_COUPONS,
  STORE_OFFERS,
} from './data/seed';
import {
  CURRENT_PRIVACY_VERSION,
  CURRENT_TERMS_VERSION,
  getLegalDocument,
} from './data/legalDocs';
import {
  auth,
  ensureFreshVerifiedToken,
  mapFirebaseAuthError,
  reloadCurrentAuthUser,
  resendVerificationEmail,
  signOutFirebase,
} from './firebase';
import {
  createModerationReport,
  createPrivacyRequest,
  fetchUserAccountRecord,
  fetchUserLegalAcceptances,
  fetchUserPrivacyRequests,
  recordLegalAcceptance,
  upsertUserAccountRecord,
} from './services/accountComplianceDb';
import {
  NewStoreProductInput,
  UpdateStoreProductInput,
  advanceOrderTransition,
  cancelOrRefundOrderTransition,
  createOrderAndTransaction,
  createProductReview,
  deleteProductReview,
  deleteStoreProduct,
  fetchMarketplaceProducts,
  fetchProductReviews,
  fetchUserOrdersAndTransactions,
  registerStoreProduct,
  updateStoreProductDetails,
  updateStoreProductStock,
} from './services/marketplaceDb';
import {
  CloudDirectMessage,
  CloudFandomGroup,
  CloudFandomGroupComment,
  CloudFandomGroupPost,
  CloudFeedComment,
  CloudFeedPost,
  CloudLiveChatMsg,
  CloudLiveStreamDoc,
  CloudPublicProfile,
  addFandomGroupCommentDoc,
  addFeedCommentAtomic,
  cleanCloudId,
  createFandomGroupDoc,
  createFandomGroupPostDoc,
  createFeedPostDoc,
  createLiveStreamDoc,
  createSellerStore,
  createUserCollectionDoc,
  createUserWishlistDoc,
  deleteFandomGroupDoc,
  deleteFeedPostDoc,
  deleteLiveStreamDoc,
  deleteStoreCoupon,
  deleteUserCollectionDoc,
  deleteUserWishlistDoc,
  fetchBoxStoreConfig,
  fetchPublicProfile,
  fetchSellerStore,
  fetchUserCollectionsAndWishlist,
  saveBoxStoreConfig,
  seedDefaultStoreCoupons,
  sendDirectMessageDoc,
  sendLiveChatMessageDoc,
  subscribeDirectMessages,
  subscribeFandomCloud,
  subscribeFeedPostsAndComments,
  subscribeLiveStreamsAndChat,
  subscribePublicProfiles,
  subscribeStoreCoupons,
  toggleFeedPostLikeDoc,
  toggleLikeGroupPostDoc,
  toggleProfileFollowersCount,
  updateFandomGroupMembersCountDoc,
  updateUserCollectionDoc,
  updateUserWishlistDoc,
  upsertPublicProfile,
  upsertStoreCoupon,
  voteFandomGroupPollDoc,
} from './services/socialCloudDb';
import { FeedSortMode, rankFeedPosts } from './utils/feedAlgorithm';
import {
  AccountSectionTab,
  AccountSettingsModal,
} from './components/AccountSettingsModal';
import { AuthModal, AuthModalTab } from './components/AuthModal';
import { CarrinhoView } from './components/CarrinhoView';
import { CouponPickerModal } from './components/CouponPickerModal';
import { EntretenimentoView } from './components/EntretenimentoView';
import { FandomsView } from './components/FandomsView';
import { FeedView } from './components/FeedView';
import { LegalDocsModal } from './components/LegalDocsModal';
import {
  CreateLiveStreamInput,
  LivesReelsView,
} from './components/LivesReelsView';
import { LojasView } from './components/LojasView';
import {
  CreateFandomGroupModal,
  EditProfileModal,
  NewCollectionModal,
} from './components/Modals';
import { PerfilView, ProfileTab } from './components/PerfilView';
import { ProductDetailOffer } from './components/ProductDetailModal';
import { ReportModal, ReportTargetPayload } from './components/ReportModal';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import {
  ArcadeBadgeType,
  BoxInterestLikeEntry,
  BoxInterestLikeMap,
  BoxPlanOption,
  BoxWeightTier,
  CartItem,
  CheckoutPayload,
  CollectionBoard,
  CreatorProfile,
  DirectMessage,
  EntertainmentGenre,
  EntertainmentItem,
  FandomGroup,
  FandomGroupPost,
  FandomGroupPostType,
  FeedPinProductOption,
  FeedPost,
  FirebaseAuthUserSummary,
  ItemCategory,
  LegalAcceptanceRecord,
  LegalDocumentId,
  LiveProduct,
  LiveShoppingStream,
  MarketplaceOrder,
  MarketplaceProduct,
  ModerationReason,
  ModerationReportRecord,
  ModerationTargetType,
  NavSection,
  PaymentTransaction,
  PendingComplianceSync,
  PlatformCoupon,
  PrivacyRequestRecord,
  PrivacyRequestType,
  ProductReview,
  SellerStore,
  SocialHistoryEntry,
  SocialNotification,
  StoreOffer,
  TrashedFeedPost,
  TrashedWishlistItem,
  UserProfile,
  WishlistItem,
} from './types';
import type { ApiFigureRecord } from './components/FandomApiCatalog';

const STORAGE_KEY = 'ficha_nerd_colecoes_v2_fresh';
const LEGACY_STORAGE_KEY = 'ficha_nerd_colecoes_v1';

const INITIAL_BOX_INTEREST_LIKES: BoxInterestLikeMap = {};

const INITIAL_SHOWCASE_LIKES: BoxInterestLikeEntry = {
  count: 0,
  liked: false,
};

interface PersistedState {
  user: UserProfile;
  collections: CollectionBoard[];
  wishlistItems: WishlistItem[];
  posts: FeedPost[];
  creators: CreatorProfile[];
  fandomGroups?: FandomGroup[];
  fandomGroupPosts?: FandomGroupPost[];
  boxNerdSlots?: (string | null)[];
  cartItems?: CartItem[];
  customCatalogItems?: EntertainmentItem[];
  catalogEdits?: Record<string, Partial<EntertainmentItem>>;
  notifications?: SocialNotification[];
  directMessages?: DirectMessage[];
  boxInterestLikes?: BoxInterestLikeMap;
  showcaseLikes?: BoxInterestLikeEntry;
  socialHistory?: SocialHistoryEntry[];
  trashedWishlistItems?: TrashedWishlistItem[];
  trashedFeedPosts?: TrashedFeedPost[];
  localOrders?: MarketplaceOrder[];
  localTransactions?: PaymentTransaction[];
  deletedCatalogIds?: string[];
  blockedUsernames?: string[];
  localMarketingOptIn?: boolean;
  localLegalAcceptances?: LegalAcceptanceRecord[];
  localPrivacyRequests?: PrivacyRequestRecord[];
  localModerationReports?: ModerationReportRecord[];
  localProductReviews?: ProductReview[];
  deletedReviewIds?: string[];
  pendingComplianceSync?: PendingComplianceSync | null;
  boxPlans?: BoxPlanOption[];
  localProductImages?: Record<string, string>;
  localFeedImages?: Record<string, string>;
  liveStreams?: LiveShoppingStream[];
  claimedBoxMilestones?: number[];
  followedUsernames?: string[];
  joinedGroupIds?: string[];
  likedGroupPostIds?: string[];
  votedPollChoices?: Record<string, string>;
}

function loadInitialState(): PersistedState {
  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.user && parsed.collections && parsed.wishlistItems && parsed.posts) {
        return {
          user: {
            ...INITIAL_USER,
            ...parsed.user,
            coins: parsed.user.coins ?? INITIAL_USER.coins,
            unlockedCouponIds: Array.isArray(parsed.user.unlockedCouponIds)
              ? parsed.user.unlockedCouponIds
              : INITIAL_USER.unlockedCouponIds,
            followedYoutuberIds: Array.isArray(parsed.user.followedYoutuberIds)
              ? parsed.user.followedYoutuberIds
              : [],
          },
          collections: parsed.collections,
          wishlistItems: parsed.wishlistItems,
          posts: parsed.posts,
          creators: parsed.creators || INITIAL_CREATORS,
          fandomGroups: Array.isArray(parsed.fandomGroups)
            ? parsed.fandomGroups
            : INITIAL_FANDOM_GROUPS,
          fandomGroupPosts: Array.isArray(parsed.fandomGroupPosts)
            ? parsed.fandomGroupPosts
            : INITIAL_FANDOM_GROUP_POSTS,
          boxNerdSlots:
            Array.isArray(parsed.boxNerdSlots) &&
            parsed.boxNerdSlots.length === 16
              ? parsed.boxNerdSlots
              : INITIAL_BOXNERD_SLOTS,
          cartItems: Array.isArray(parsed.cartItems)
            ? parsed.cartItems
            : INITIAL_CART_ITEMS,
          customCatalogItems: Array.isArray(parsed.customCatalogItems)
            ? parsed.customCatalogItems
            : [],
          catalogEdits: parsed.catalogEdits || {},
          notifications: Array.isArray(parsed.notifications)
            ? parsed.notifications
            : INITIAL_NOTIFICATIONS,
          directMessages: Array.isArray(parsed.directMessages)
            ? parsed.directMessages
            : INITIAL_DIRECT_MESSAGES,
          boxInterestLikes: parsed.boxInterestLikes || INITIAL_BOX_INTEREST_LIKES,
          showcaseLikes: parsed.showcaseLikes || INITIAL_SHOWCASE_LIKES,
          socialHistory: Array.isArray(parsed.socialHistory)
            ? parsed.socialHistory
            : [],
          trashedWishlistItems: Array.isArray(parsed.trashedWishlistItems)
            ? parsed.trashedWishlistItems
            : [],
          trashedFeedPosts: Array.isArray(parsed.trashedFeedPosts)
            ? parsed.trashedFeedPosts
            : [],
          localOrders: Array.isArray(parsed.localOrders)
            ? parsed.localOrders
            : [],
          localTransactions: Array.isArray(parsed.localTransactions)
            ? parsed.localTransactions
            : [],
          deletedCatalogIds: Array.isArray(parsed.deletedCatalogIds)
            ? parsed.deletedCatalogIds
            : [],
          blockedUsernames: Array.isArray(parsed.blockedUsernames)
            ? parsed.blockedUsernames
            : [],
          localMarketingOptIn: Boolean(parsed.localMarketingOptIn),
          localLegalAcceptances: Array.isArray(parsed.localLegalAcceptances)
            ? parsed.localLegalAcceptances
            : [],
          localPrivacyRequests: Array.isArray(parsed.localPrivacyRequests)
            ? parsed.localPrivacyRequests
            : [],
          localModerationReports: Array.isArray(parsed.localModerationReports)
            ? parsed.localModerationReports
            : [],
          localProductReviews: Array.isArray(parsed.localProductReviews)
            ? parsed.localProductReviews
            : [],
          deletedReviewIds: Array.isArray(parsed.deletedReviewIds)
            ? parsed.deletedReviewIds
            : [],
          pendingComplianceSync: parsed.pendingComplianceSync || null,
          boxPlans:
            Array.isArray(parsed.boxPlans) && parsed.boxPlans.length >= 2
              ? parsed.boxPlans
              : BOX_FN42_PLANS,
          localProductImages: parsed.localProductImages || {},
          localFeedImages: parsed.localFeedImages || {},
          liveStreams: Array.isArray(parsed.liveStreams)
            ? parsed.liveStreams
            : LIVE_SHOPPING_STREAMS,
          claimedBoxMilestones: Array.isArray(parsed.claimedBoxMilestones)
            ? parsed.claimedBoxMilestones
            : [],
          followedUsernames: Array.isArray(parsed.followedUsernames)
            ? parsed.followedUsernames
            : [],
          joinedGroupIds: Array.isArray(parsed.joinedGroupIds)
            ? parsed.joinedGroupIds
            : [],
          likedGroupPostIds: Array.isArray(parsed.likedGroupPostIds)
            ? parsed.likedGroupPostIds
            : [],
          votedPollChoices: parsed.votedPollChoices || {},
        };
      }
    }
  } catch {
    // Fallback to seed state if storage is unavailable
  }
  return {
    user: {
      ...INITIAL_USER,
      boxSlotsUsed: INITIAL_BOXNERD_SLOTS.filter(Boolean).length,
      followedYoutuberIds: INITIAL_USER.followedYoutuberIds || [],
    },
    collections: INITIAL_COLLECTIONS,
    wishlistItems: INITIAL_WISHLIST_ITEMS,
    posts: INITIAL_POSTS,
    creators: INITIAL_CREATORS,
    fandomGroups: INITIAL_FANDOM_GROUPS,
    fandomGroupPosts: INITIAL_FANDOM_GROUP_POSTS,
    boxNerdSlots: INITIAL_BOXNERD_SLOTS,
    cartItems: INITIAL_CART_ITEMS,
    customCatalogItems: [],
    catalogEdits: {},
    notifications: INITIAL_NOTIFICATIONS,
    directMessages: INITIAL_DIRECT_MESSAGES,
    boxInterestLikes: INITIAL_BOX_INTEREST_LIKES,
    showcaseLikes: INITIAL_SHOWCASE_LIKES,
    socialHistory: [],
    trashedWishlistItems: [],
    trashedFeedPosts: [],
    localOrders: [],
    localTransactions: [],
    deletedCatalogIds: [],
    blockedUsernames: [],
    localMarketingOptIn: false,
    localLegalAcceptances: [],
    localPrivacyRequests: [],
    localModerationReports: [],
    localProductReviews: [],
    deletedReviewIds: [],
    pendingComplianceSync: null,
    boxPlans: BOX_FN42_PLANS,
    localProductImages: {},
    localFeedImages: {},
    liveStreams: LIVE_SHOPPING_STREAMS,
    claimedBoxMilestones: [],
    followedUsernames: [],
    joinedGroupIds: [],
    likedGroupPostIds: [],
    votedPollChoices: {},
  };
}

function buildInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || 'C1').slice(0, 2).toUpperCase();
}

function buildUsernameFromAuth(fbUser: FirebaseUser): string {
  const raw =
    fbUser.email?.split('@')[0] ||
    fbUser.displayName ||
    `usuario_${fbUser.uid.slice(0, 6)}`;
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 24);
  return cleaned || 'usuario1';
}

export default function App() {
  const initial = loadInitialState();

  const [activeSection, setActiveSection] = useState<NavSection>('feed');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [user, setUser] = useState<UserProfile>(initial.user);
  const [collections, setCollections] = useState<CollectionBoard[]>(
    initial.collections
  );
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>(
    initial.wishlistItems
  );
  const [posts, setPosts] = useState<FeedPost[]>(initial.posts);
  const [creators, setCreators] = useState<CreatorProfile[]>(initial.creators);
  const [fandomGroups, setFandomGroups] = useState<FandomGroup[]>(
    initial.fandomGroups || INITIAL_FANDOM_GROUPS
  );
  const [fandomGroupPosts, setFandomGroupPosts] = useState<FandomGroupPost[]>(
    initial.fandomGroupPosts || INITIAL_FANDOM_GROUP_POSTS
  );
  const [fandomsFilter, setFandomsFilter] = useState<'todos' | 'meus_fandoms'>(
    'todos'
  );
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(
    null
  );
  const [boxNerdSlots, setBoxNerdSlots] = useState<(string | null)[]>(
    initial.boxNerdSlots || INITIAL_BOXNERD_SLOTS
  );
  const [cartItems, setCartItems] = useState<CartItem[]>(
    initial.cartItems || INITIAL_CART_ITEMS
  );
  const [customCatalogItems, setCustomCatalogItems] = useState<
    EntertainmentItem[]
  >(initial.customCatalogItems || []);
  const [catalogEdits, setCatalogEdits] = useState<
    Record<string, Partial<EntertainmentItem>>
  >(initial.catalogEdits || {});
  const [notifications, setNotifications] = useState<SocialNotification[]>(
    initial.notifications || INITIAL_NOTIFICATIONS
  );
  const [directMessages, setDirectMessages] = useState<DirectMessage[]>(
    initial.directMessages || INITIAL_DIRECT_MESSAGES
  );
  const [boxInterestLikes, setBoxInterestLikes] = useState<BoxInterestLikeMap>(
    initial.boxInterestLikes || INITIAL_BOX_INTEREST_LIKES
  );
  const [showcaseLikes, setShowcaseLikes] = useState<BoxInterestLikeEntry>(
    initial.showcaseLikes || INITIAL_SHOWCASE_LIKES
  );
  const [socialHistory, setSocialHistory] = useState<SocialHistoryEntry[]>(
    initial.socialHistory || []
  );
  const [trashedWishlistItems, setTrashedWishlistItems] = useState<
    TrashedWishlistItem[]
  >(initial.trashedWishlistItems || []);
  const [trashedFeedPosts, setTrashedFeedPosts] = useState<TrashedFeedPost[]>(
    initial.trashedFeedPosts || []
  );
  const [localOrders, setLocalOrders] = useState<MarketplaceOrder[]>(
    initial.localOrders || []
  );
  const [localTransactions, setLocalTransactions] = useState<
    PaymentTransaction[]
  >(initial.localTransactions || []);
  const [deletedCatalogIds, setDeletedCatalogIds] = useState<string[]>(
    initial.deletedCatalogIds || []
  );
  const [blockedUsernames, setBlockedUsernames] = useState<string[]>(
    initial.blockedUsernames || []
  );
  const [marketingOptIn, setMarketingOptIn] = useState<boolean>(
    Boolean(initial.localMarketingOptIn)
  );
  const [legalAcceptances, setLegalAcceptances] = useState<
    LegalAcceptanceRecord[]
  >(initial.localLegalAcceptances || []);
  const [privacyRequests, setPrivacyRequests] = useState<
    PrivacyRequestRecord[]
  >(initial.localPrivacyRequests || []);
  const [moderationReports, setModerationReports] = useState<
    ModerationReportRecord[]
  >(initial.localModerationReports || []);
  const [localProductReviews, setLocalProductReviews] = useState<
    ProductReview[]
  >(initial.localProductReviews || []);
  const [deletedReviewIds, setDeletedReviewIds] = useState<string[]>(
    initial.deletedReviewIds || []
  );
  const [pendingComplianceSync, setPendingComplianceSync] =
    useState<PendingComplianceSync | null>(initial.pendingComplianceSync || null);
  const [boxPlans, setBoxPlans] = useState<BoxPlanOption[]>(
    initial.boxPlans && initial.boxPlans.length >= 2
      ? initial.boxPlans
      : BOX_FN42_PLANS
  );
  const [localProductImages, setLocalProductImages] = useState<
    Record<string, string>
  >(initial.localProductImages || {});
  const [localFeedImages, setLocalFeedImages] = useState<
    Record<string, string>
  >(initial.localFeedImages || {});
  const [liveStreams, setLiveStreams] = useState<LiveShoppingStream[]>(
    initial.liveStreams || LIVE_SHOPPING_STREAMS
  );
  const [openLiveCreatorOnEnter, setOpenLiveCreatorOnEnter] = useState(false);
  const [claimedBoxMilestones, setClaimedBoxMilestones] = useState<number[]>(
    initial.claimedBoxMilestones || []
  );
  const [followedUsernames, setFollowedUsernames] = useState<string[]>(
    initial.followedUsernames || []
  );
  const [joinedGroupIds, setJoinedGroupIds] = useState<string[]>(
    initial.joinedGroupIds || []
  );
  const [likedGroupPostIds, setLikedGroupPostIds] = useState<string[]>(
    initial.likedGroupPostIds || []
  );
  const [votedPollChoices, setVotedPollChoices] = useState<
    Record<string, string>
  >(initial.votedPollChoices || {});
  const [feedSortMode, setFeedSortMode] = useState<FeedSortMode>('para_voce');

  const [authUser, setAuthUser] = useState<FirebaseAuthUserSummary | null>(null);
  const [needsConsentForGoogleUser, setNeedsConsentForGoogleUser] =
    useState(false);
  const [marketplaceProducts, setMarketplaceProducts] = useState<
    MarketplaceProduct[]
  >([]);
  const [firestoreProductReviews, setFirestoreProductReviews] = useState<
    ProductReview[]
  >([]);
  const [marketplaceOrders, setMarketplaceOrders] = useState<
    MarketplaceOrder[]
  >([]);
  const [paymentTransactions, setPaymentTransactions] = useState<
    PaymentTransaction[]
  >([]);
  const [cloudProfiles, setCloudProfiles] = useState<CloudPublicProfile[]>([]);
  const [cloudFeedPosts, setCloudFeedPosts] = useState<CloudFeedPost[]>([]);
  const [cloudFeedComments, setCloudFeedComments] = useState<
    Record<string, CloudFeedComment[]>
  >({});
  const [cloudDirectMessages, setCloudDirectMessages] = useState<
    CloudDirectMessage[]
  >([]);
  const [cloudFandomGroups, setCloudFandomGroups] = useState<
    CloudFandomGroup[]
  >([]);
  const [cloudFandomGroupPosts, setCloudFandomGroupPosts] = useState<
    CloudFandomGroupPost[]
  >([]);
  const [cloudFandomGroupComments, setCloudFandomGroupComments] = useState<
    Record<string, CloudFandomGroupComment[]>
  >({});
  const [cloudLiveStreams, setCloudLiveStreams] = useState<
    CloudLiveStreamDoc[]
  >([]);
  const [cloudLiveChat, setCloudLiveChat] = useState<
    Record<string, CloudLiveChatMsg[]>
  >({});
  const [sellerStore, setSellerStore] = useState<SellerStore | null>(null);
  const [storeCoupons, setStoreCoupons] = useState<PlatformCoupon[]>([]);
  const [requestedStoreProductId, setRequestedStoreProductId] = useState<
    string | null
  >(null);
  const [requestedStoreTab, setRequestedStoreTab] = useState<
    'box_oficial' | 'cupons' | null
  >(null);
  const [isSyncingDb, setIsSyncingDb] = useState(false);

  const hydratedProfileUidRef = useRef<string | null>(null);
  const lastSyncedProfileSignatureRef = useRef<string>('');

  const fullCatalog = [...ENTERTAINMENT_CATALOG, ...customCatalogItems]
    .filter((item) => !deletedCatalogIds.includes(item.id))
    .map((item) =>
      catalogEdits[item.id] ? { ...item, ...catalogEdits[item.id] } : item
    );

  const [showNewCollectionModal, setShowNewCollectionModal] = useState(false);
  const [newCollectionFandomId, setNewCollectionFandomId] = useState<
    string | null
  >(null);
  const [newCollectionInitialCreateGroup, setNewCollectionInitialCreateGroup] =
    useState(false);
  const [showCreateFandomGroupModal, setShowCreateFandomGroupModal] =
    useState(false);
  const [requestedFandomGroupId, setRequestedFandomGroupId] = useState<
    string | null
  >(null);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showCouponWalletModal, setShowCouponWalletModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalInitialTab, setAuthModalInitialTab] =
    useState<AuthModalTab>('login');
  const [legalDocModalId, setLegalDocModalId] =
    useState<LegalDocumentId | null>(null);
  const [showAccountSettingsModal, setShowAccountSettingsModal] =
    useState(false);
  const [accountSettingsInitialSection, setAccountSettingsInitialSection] =
    useState<AccountSectionTab>('dados');
  const [reportTarget, setReportTarget] = useState<ReportTargetPayload | null>(
    null
  );
  const [selectedCouponCode, setSelectedCouponCode] = useState<string | null>(
    'FICHANERD'
  );
  const [useCoinsDiscount, setUseCoinsDiscount] = useState(false);
  const [highlightedFandom, setHighlightedFandom] = useState<string | null>(
    null
  );
  const [visitedUsername, setVisitedUsername] = useState<string | null>(null);
  const [profileInitialTab, setProfileInitialTab] =
    useState<ProfileTab>('boxnerd');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const isCloudConnected = Boolean(authUser?.uid && authUser?.emailVerified);
  const isOfficialAdmin = Boolean(
    authUser?.emailVerified && authUser.email === 'lognick97@gmail.com'
  );
  const effectiveBadge: ArcadeBadgeType = isOfficialAdmin
    ? 'oficial'
    : isCloudConnected && user.badge === 'oficial'
    ? 'destaque'
    : user.badge;

  const refreshMarketplaceDb = useCallback(async (uid?: string | null) => {
    setIsSyncingDb(true);
    try {
      const [products, reviews] = await Promise.all([
        fetchMarketplaceProducts(),
        fetchProductReviews().catch((err) => {
          console.error('Erro ao carregar avaliações:', err);
          return [] as ProductReview[];
        }),
      ]);
      setMarketplaceProducts(products);
      setFirestoreProductReviews(reviews);
      if (uid) {
        const { orders, transactions } =
          await fetchUserOrdersAndTransactions(uid);
        setMarketplaceOrders(orders);
        setPaymentTransactions(transactions);
      } else {
        setMarketplaceOrders([]);
        setPaymentTransactions([]);
      }
    } catch (err) {
      console.error('Erro ao carregar dados do Firestore:', err);
    } finally {
      setIsSyncingDb(false);
    }
  }, []);

  const syncComplianceToFirestore = useCallback(
    async (
      uid: string,
      payload: PendingComplianceSync
    ): Promise<LegalAcceptanceRecord[]> => {
      await upsertUserAccountRecord(uid, {
        email: payload.email,
        displayName: payload.displayName,
        username: payload.username,
        marketingOptIn: payload.marketingOptIn,
        termsAcceptedVersion: payload.termsVersion,
        privacyAckVersion: payload.privacyVersion,
        accountStatus: 'ativo',
      });

      const created: LegalAcceptanceRecord[] = [];
      created.push(
        await recordLegalAcceptance({
          userId: uid,
          documentId: 'termos_uso',
          documentTitle: getLegalDocument('termos_uso').title,
          version: payload.termsVersion,
          action: 'aceitou',
          origin: payload.origin,
        })
      );
      created.push(
        await recordLegalAcceptance({
          userId: uid,
          documentId: 'politica_privacidade',
          documentTitle: getLegalDocument('politica_privacidade').title,
          version: payload.privacyVersion,
          action: 'confirmou_ciencia',
          origin: payload.origin,
        })
      );
      if (payload.marketingOptIn) {
        created.push(
          await recordLegalAcceptance({
            userId: uid,
            documentId: 'politica_privacidade',
            documentTitle: 'Comunicações Promocionais Opcionais',
            version: payload.privacyVersion,
            action: 'aceitou',
            origin: payload.origin,
          })
        );
      }
      return created;
    },
    []
  );

  const loadComplianceForVerifiedUser = useCallback(
    async (fbUser: FirebaseUser) => {
      try {
        if (pendingComplianceSync) {
          await syncComplianceToFirestore(fbUser.uid, pendingComplianceSync);
          setPendingComplianceSync(null);
        }
        const [accountDoc, acceptances, requests] = await Promise.all([
          fetchUserAccountRecord(fbUser.uid),
          fetchUserLegalAcceptances(fbUser.uid),
          fetchUserPrivacyRequests(fbUser.uid),
        ]);
        if (accountDoc) {
          setMarketingOptIn(accountDoc.marketingOptIn);
          setNeedsConsentForGoogleUser(
            accountDoc.termsAcceptedVersion !== CURRENT_TERMS_VERSION
          );
          setUser((prev) => ({
            ...prev,
            displayName: accountDoc.displayName || prev.displayName,
            username: accountDoc.username || prev.username,
            initials: buildInitials(accountDoc.displayName || prev.displayName),
          }));
        } else {
          setNeedsConsentForGoogleUser(true);
        }
        if (acceptances.length > 0) {
          setLegalAcceptances(acceptances);
        }
        if (requests.length > 0) {
          setPrivacyRequests(requests);
        }
      } catch (err) {
        console.error('Erro ao sincronizar dados de conta/LGPD:', err);
      }
    },
    [pendingComplianceSync, syncComplianceToFirestore]
  );

  const loadSocialCloudForVerifiedUser = useCallback(
    async (fbUser: FirebaseUser) => {
      const isOfficialAdmin = fbUser.email === 'lognick97@gmail.com';
      try {
        const [
          remoteProfile,
          remoteCollectionsWishlist,
          remoteBoxPlans,
          remoteSellerStore,
        ] = await Promise.all([
          fetchPublicProfile(fbUser.uid).catch(() => null),
          fetchUserCollectionsAndWishlist(fbUser.uid).catch(() => ({
            collections: [],
            wishlistItems: [],
          })),
          fetchBoxStoreConfig(BOX_FN42_PLANS).catch(() => null),
          fetchSellerStore(fbUser.uid).catch(() => null),
        ]);

        if (remoteBoxPlans) {
          setBoxPlans(remoteBoxPlans);
        }
        setSellerStore(remoteSellerStore);

        if (remoteCollectionsWishlist.collections.length > 0) {
          setCollections(remoteCollectionsWishlist.collections);
        }
        if (remoteCollectionsWishlist.wishlistItems.length > 0) {
          setWishlistItems(remoteCollectionsWishlist.wishlistItems);
        }

        if (remoteProfile) {
          const resolvedBadge: ArcadeBadgeType = isOfficialAdmin
            ? 'oficial'
            : remoteProfile.badge;
          const hydratedUser: UserProfile = {
            ...user,
            displayName: remoteProfile.displayName,
            username: remoteProfile.username,
            initials: remoteProfile.initials,
            badge: resolvedBadge,
            level: remoteProfile.level,
            xp: remoteProfile.xp,
            xpNext: remoteProfile.xpNext,
            coins: remoteProfile.coins,
            title: remoteProfile.title,
            location: remoteProfile.location,
            accountType: remoteProfile.accountType,
            bio: remoteProfile.bio,
            coverImage: remoteProfile.coverImage,
            visibility: remoteProfile.visibility,
            unlockedCouponIds: remoteProfile.unlockedCouponIds,
            followedYoutuberIds: remoteProfile.followedYoutuberIds,
            boxSlotsUsed: remoteProfile.boxNerdSlots.filter(Boolean).length,
          };
          setUser(hydratedUser);
          setBoxNerdSlots(remoteProfile.boxNerdSlots);
          setFollowedUsernames(remoteProfile.followedUsernames);
          setJoinedGroupIds(remoteProfile.joinedGroupIds);
          setClaimedBoxMilestones(remoteProfile.claimedBoxMilestones);
          lastSyncedProfileSignatureRef.current = JSON.stringify({
            user: hydratedUser,
            boxNerdSlots: remoteProfile.boxNerdSlots,
            followedUsernames: remoteProfile.followedUsernames,
            joinedGroupIds: remoteProfile.joinedGroupIds,
            claimedBoxMilestones: remoteProfile.claimedBoxMilestones,
          });
        } else {
          const fallbackBadge: ArcadeBadgeType = isOfficialAdmin
            ? 'oficial'
            : user.badge === 'oficial'
            ? 'destaque'
            : user.badge;
          const nextUser = { ...user, badge: fallbackBadge };
          if (!isOfficialAdmin && user.badge === 'oficial') {
            setUser(nextUser);
          }
          await upsertPublicProfile({
            uid: fbUser.uid,
            user: nextUser,
            boxNerdSlots,
            followedUsernames,
            joinedGroupIds,
            claimedBoxMilestones,
            allowBadgeWrite: isOfficialAdmin,
          });
          lastSyncedProfileSignatureRef.current = JSON.stringify({
            user: nextUser,
            boxNerdSlots,
            followedUsernames,
            joinedGroupIds,
            claimedBoxMilestones,
          });
        }
        hydratedProfileUidRef.current = fbUser.uid;
      } catch (err) {
        console.error('Erro ao carregar perfil/rede na nuvem:', err);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    void fetchBoxStoreConfig(BOX_FN42_PLANS)
      .then((plans) => {
        if (plans) setBoxPlans(plans);
      })
      .catch(() => {});
    const unsubCoupons = subscribeStoreCoupons(setStoreCoupons);
    return () => {
      unsubCoupons();
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (fbUser: FirebaseUser | null) => {
        if (fbUser) {
          const summary: FirebaseAuthUserSummary = {
            uid: fbUser.uid,
            displayName: fbUser.displayName,
            email: fbUser.email,
            emailVerified: fbUser.emailVerified,
            providerIds: fbUser.providerData.map((p) => p.providerId),
          };
          setAuthUser(summary);
          setUser((prev) => {
            const isOfficialAdmin =
              fbUser.emailVerified && fbUser.email === 'lognick97@gmail.com';
            const nextBadge: ArcadeBadgeType =
              fbUser.emailVerified && !isOfficialAdmin && prev.badge === 'oficial'
                ? 'destaque'
                : prev.badge;
            if (prev.username !== 'usuario1' && prev.username !== 'madruga72') {
              return nextBadge === prev.badge ? prev : { ...prev, badge: nextBadge };
            }
            const resolvedName =
              fbUser.displayName ||
              fbUser.email?.split('@')[0] ||
              prev.displayName;
            return {
              ...prev,
              badge: nextBadge,
              displayName: resolvedName,
              username: buildUsernameFromAuth(fbUser),
              initials: buildInitials(resolvedName),
            };
          });
          if (fbUser.emailVerified) {
            void ensureFreshVerifiedToken().then((ok) => {
              if (!ok) return;
              void refreshMarketplaceDb(fbUser.uid);
              void loadComplianceForVerifiedUser(fbUser);
              void loadSocialCloudForVerifiedUser(fbUser);
            });
          } else {
            hydratedProfileUidRef.current = null;
            setSellerStore(null);
            void refreshMarketplaceDb(null);
            setNeedsConsentForGoogleUser(false);
          }
        } else {
          hydratedProfileUidRef.current = null;
          lastSyncedProfileSignatureRef.current = '';
          setAuthUser(null);
          setSellerStore(null);
          setNeedsConsentForGoogleUser(false);
          setCloudProfiles([]);
          setCloudFeedPosts([]);
          setCloudFeedComments({});
          setCloudDirectMessages([]);
          setCloudFandomGroups([]);
          setCloudFandomGroupPosts([]);
          setCloudFandomGroupComments({});
          setCloudLiveStreams([]);
          setCloudLiveChat({});
          void refreshMarketplaceDb(null);
        }
      }
    );
    return unsubscribe;
  }, [
    loadComplianceForVerifiedUser,
    loadSocialCloudForVerifiedUser,
    refreshMarketplaceDb,
  ]);

  useEffect(() => {
    const uid = authUser?.uid;
    const isVerified = Boolean(authUser?.emailVerified);
    if (!uid || !isVerified) return;

    const unsubProfiles = subscribePublicProfiles(setCloudProfiles);
    const unsubFeed = subscribeFeedPostsAndComments(
      setCloudFeedPosts,
      setCloudFeedComments
    );
    const unsubDms = subscribeDirectMessages(uid, setCloudDirectMessages);
    const unsubFandom = subscribeFandomCloud(
      setCloudFandomGroups,
      setCloudFandomGroupPosts,
      setCloudFandomGroupComments
    );
    const unsubLives = subscribeLiveStreamsAndChat(
      setCloudLiveStreams,
      setCloudLiveChat
    );

    return () => {
      unsubProfiles();
      unsubFeed();
      unsubDms();
      unsubFandom();
      unsubLives();
    };
  }, [authUser?.uid, authUser?.emailVerified]);

  useEffect(() => {
    const uid = authUser?.uid;
    if (!uid || !authUser?.emailVerified) return;
    if (hydratedProfileUidRef.current !== uid) return;

    const signature = JSON.stringify({
      user,
      boxNerdSlots,
      followedUsernames,
      joinedGroupIds,
      claimedBoxMilestones,
    });
    if (signature === lastSyncedProfileSignatureRef.current) return;

    const isOfficialAdmin = authUser.email === 'lognick97@gmail.com';
    const timer = window.setTimeout(() => {
      void upsertPublicProfile({
        uid,
        user,
        boxNerdSlots,
        followedUsernames,
        joinedGroupIds,
        claimedBoxMilestones,
        allowBadgeWrite: isOfficialAdmin,
      })
        .then(() => {
          lastSyncedProfileSignatureRef.current = signature;
        })
        .catch((err) => {
          console.error('Erro ao sincronizar perfil público:', err);
        });
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [
    authUser?.uid,
    authUser?.email,
    authUser?.emailVerified,
    user,
    boxNerdSlots,
    followedUsernames,
    joinedGroupIds,
    claimedBoxMilestones,
  ]);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        user,
        collections,
        wishlistItems,
        posts,
        creators,
        fandomGroups,
        fandomGroupPosts,
        boxNerdSlots,
        cartItems,
        customCatalogItems,
        catalogEdits,
        notifications,
        directMessages,
        boxInterestLikes,
        showcaseLikes,
        socialHistory,
        trashedWishlistItems,
        trashedFeedPosts,
        localOrders,
        localTransactions,
        deletedCatalogIds,
        blockedUsernames,
        localMarketingOptIn: marketingOptIn,
        localLegalAcceptances: legalAcceptances,
        localPrivacyRequests: privacyRequests,
        localModerationReports: moderationReports,
        localProductReviews,
        deletedReviewIds,
        pendingComplianceSync,
        boxPlans,
        localProductImages,
        localFeedImages,
        liveStreams,
        claimedBoxMilestones,
        followedUsernames,
        joinedGroupIds,
        likedGroupPostIds,
        votedPollChoices,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    user,
    collections,
    wishlistItems,
    posts,
    creators,
    fandomGroups,
    fandomGroupPosts,
    boxNerdSlots,
    cartItems,
    customCatalogItems,
    catalogEdits,
    notifications,
    directMessages,
    boxInterestLikes,
    showcaseLikes,
    socialHistory,
    trashedWishlistItems,
    trashedFeedPosts,
    localOrders,
    localTransactions,
    deletedCatalogIds,
    blockedUsernames,
    marketingOptIn,
    legalAcceptances,
    privacyRequests,
    moderationReports,
    localProductReviews,
    deletedReviewIds,
    pendingComplianceSync,
    boxPlans,
    localProductImages,
    localFeedImages,
    liveStreams,
    claimedBoxMilestones,
    followedUsernames,
    joinedGroupIds,
    likedGroupPostIds,
    votedPollChoices,
  ]);

  const notify = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  const formatNowLabel = () =>
    new Date().toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });

  const appendSocialHistory = (
    scope: SocialHistoryEntry['scope'],
    actionLabel: string,
    targetTitle: string
  ) => {
    const entry: SocialHistoryEntry = {
      id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      scope,
      actionLabel,
      targetTitle,
      createdAt: formatNowLabel(),
    };
    setSocialHistory((prev) => [entry, ...prev].slice(0, 80));
  };

  const openPerfilTab = (tab: ProfileTab) => {
    setVisitedUsername(null);
    setProfileInitialTab(tab);
    setActiveSection('perfil');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenUserProfile = (username: string) => {
    setVisitedUsername(username === user.username ? null : username);
    setProfileInitialTab('boxnerd');
    setActiveSection('perfil');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateSection = (section: NavSection) => {
    if (section === 'perfil') {
      setVisitedUsername(null);
      setProfileInitialTab('boxnerd');
    }
    if (section === 'fandoms') {
      setFandomsFilter('todos');
    }
    setActiveSection(section);
  };

  const handleOpenMyFandoms = () => {
    setFandomsFilter('meus_fandoms');
    setActiveSection('fandoms');
  };

  const grantXp = (amount: number) => {
    setUser((prev) => {
      let nextXp = prev.xp + amount;
      let nextLevel = prev.level;
      let nextCap = prev.xpNext;
      while (nextXp >= nextCap) {
        nextXp -= nextCap;
        nextLevel += 1;
        nextCap = Math.round(nextCap * 1.35);
      }
      return {
        ...prev,
        xp: nextXp,
        level: nextLevel,
        xpNext: nextCap,
      };
    });
  };

  const handleToggleBoxInterestLike = (itemId: string, itemTitle: string) => {
    const current = boxInterestLikes[itemId] || { count: 1, liked: false };
    const nextLiked = !current.liked;
    setBoxInterestLikes((prev) => ({
      ...prev,
      [itemId]: {
        liked: nextLiked,
        count: nextLiked ? current.count + 1 : Math.max(0, current.count - 1),
      },
    }));
    if (nextLiked) {
      grantXp(5);
      notify(`Like positivo enviado para "${itemTitle}" (+5 XP)!`);
    } else {
      notify(`Like positivo removido de "${itemTitle}".`);
    }
  };

  const handleToggleShowcaseLike = () => {
    const nextLiked = !showcaseLikes.liked;
    setShowcaseLikes((prev) => ({
      liked: nextLiked,
      count: nextLiked ? prev.count + 1 : Math.max(0, prev.count - 1),
    }));
    if (nextLiked) {
      grantXp(5);
      notify('Você curtiu positivamente a BoxNerd de Interesses (+5 XP)!');
    } else {
      notify('Like positivo removido da BoxNerd.');
    }
  };

  const syncSlotsCount = (nextSlots: (string | null)[]) => {
    const used = nextSlots.filter(Boolean).length;
    setUser((prev) => ({ ...prev, boxSlotsUsed: used }));
  };

  const handleEquipBoxNerdSlot = (itemId: string) => {
    const emptyIdx = boxNerdSlots.findIndex((s) => s === null);
    if (emptyIdx === -1) {
      notify('Todos os 16 espaços da sua BoxNerd estão ocupados.');
      return;
    }
    const next = [...boxNerdSlots];
    next[emptyIdx] = itemId;
    setBoxNerdSlots(next);
    syncSlotsCount(next);
    const usedCount = next.filter(Boolean).length;
    const hitMilestone = [4, 8, 12, 16].find(
      (m) => usedCount >= m && !claimedBoxMilestones.includes(m)
    );
    const item = fullCatalog.find((e) => e.id === itemId);
    if (hitMilestone) {
      setClaimedBoxMilestones((prev) => [...prev, hitMilestone]);
      grantXp(20);
      setUser((prev) => ({ ...prev, coins: prev.coins + 25 }));
      notify(
        `Marco BoxNerd ${hitMilestone}/16 atingido com "${item?.title || 'Item'}"! +20 XP e +25 Moedas FN42!`
      );
    } else {
      notify(`"${item?.title || 'Item'}" adicionado no espaço #${emptyIdx + 1}.`);
    }
  };

  const handleRemoveBoxNerdSlot = (slotIndex: number) => {
    const next = [...boxNerdSlots];
    next[slotIndex] = null;
    setBoxNerdSlots(next);
    syncSlotsCount(next);
    notify(`Espaço #${slotIndex + 1} liberado.`);
  };

  const handleClearBoxNerdSlots = () => {
    const empty = Array<string | null>(16).fill(null);
    setBoxNerdSlots(empty);
    syncSlotsCount(empty);
    notify('BoxNerd esvaziada.');
  };

  const handleSaveBoxNerd = () => {
    const used = boxNerdSlots.filter(Boolean).length;
    grantXp(15);
    notify(`BoxNerd salva com ${used}/16 itens (+15 XP)!`);
  };

  const ensureTargetCollection = (
    preferredCollectionId: string | undefined,
    category: ItemCategory
  ): CollectionBoard => {
    const existingCol =
      (preferredCollectionId &&
        collections.find((c) => c.id === preferredCollectionId)) ||
      collections.find((c) => c.category === category) ||
      collections[0];
    if (existingCol) return existingCol;

    const starterCol: CollectionBoard = {
      id: `col-${Date.now()}`,
      name: 'Minha Primeira Coleção',
      description: 'Pasta criada automaticamente para guardar seus achados.',
      category,
      accentColor: '#7C3AED',
      isPublic: true,
      createdAt: new Date().toISOString().slice(0, 10),
      ownerUsername: user.username,
    };
    setCollections((prev) => [starterCol, ...prev]);
    if (isCloudConnected && authUser) {
      void createUserCollectionDoc(authUser.uid, starterCol).catch((err) =>
        console.error('Erro ao criar coleção inicial na nuvem:', err)
      );
    }
    return starterCol;
  };

  const handleSaveEntertainmentToWishlist = (
    item: EntertainmentItem,
    collectionId: string
  ) => {
    const existing = wishlistItems.find((w) => w.title === item.title);
    if (existing) {
      setWishlistItems((prev) => prev.filter((w) => w.id !== existing.id));
      if (isCloudConnected) {
        void deleteUserWishlistDoc(existing.id).catch((err) =>
          console.error('Erro ao remover item da wishlist na nuvem:', err)
        );
      }
      notify(`"${item.title}" removido das Coleções.`);
      return;
    }
    const targetCol = ensureTargetCollection(collectionId, item.wishlistCategory);

    const wish: WishlistItem = {
      id: `wish-${Date.now()}`,
      collectionId: targetCol.id,
      title: item.title,
      authorOrStore: item.fandom,
      category: item.wishlistCategory,
      price: item.price,
      priority: 'alta',
      notes: `${item.genre} · ${item.edition}`,
      image: item.image,
      likedAt: 'Agora',
    };
    setWishlistItems((prev) => [wish, ...prev]);
    if (isCloudConnected && authUser) {
      void createUserWishlistDoc(authUser.uid, wish).catch((err) =>
        console.error('Erro ao salvar item na wishlist na nuvem:', err)
      );
    }
    grantXp(12);
    notify(`"${item.title}" salvo em "${targetCol.name}" (+12 XP)!`);
  };

  const handleUpdateCatalogItem = (
    itemId: string,
    updates: Partial<
      Pick<EntertainmentItem, 'title' | 'fandom' | 'genre' | 'edition' | 'description'>
    >
  ) => {
    setCatalogEdits((prev) => ({
      ...prev,
      [itemId]: { ...(prev[itemId] || {}), ...updates },
    }));
    notify('Item da Ficha de Interesses atualizado!');
  };

  const handleDeleteCatalogItem = (itemId: string) => {
    const target = fullCatalog.find((c) => c.id === itemId);
    setDeletedCatalogIds((prev) =>
      prev.includes(itemId) ? prev : [...prev, itemId]
    );
    setCustomCatalogItems((prev) => prev.filter((c) => c.id !== itemId));
    const nextSlots = boxNerdSlots.map((slotId) =>
      slotId === itemId ? null : slotId
    );
    setBoxNerdSlots(nextSlots);
    syncSlotsCount(nextSlots);
    if (target) {
      appendSocialHistory('item', 'Excluiu item da Ficha', target.title);
      notify(`"${target.title}" excluído da Ficha de Interesses.`);
    } else {
      notify('Item excluído da Ficha de Interesses.');
    }
  };

  const handleMarkNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const handleMarkAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    notify('Todas as notificações marcadas como lidas.');
  };

  const handleSendDirectMessage = (recipientUsername: string, text: string) => {
    const cleanRecipient = recipientUsername.replace(/^@/, '').trim();
    if (!cleanRecipient || !text.trim()) return;

    const recipientCloudProfile = cloudProfiles.find(
      (p) => p.username.toLowerCase() === cleanRecipient.toLowerCase()
    );
    const creator = resolvedCreators.find(
      (c) => c.username.toLowerCase() === cleanRecipient.toLowerCase()
    );

    if (isCloudConnected && authUser) {
      const recipientId =
        recipientCloudProfile?.userId ||
        creator?.id ||
        cleanCloudId(`user_${cleanRecipient}`, 'user');
      void sendDirectMessageDoc({
        senderId: authUser.uid,
        senderUsername: user.username,
        senderDisplayName: user.displayName,
        recipientId,
        recipientUsername: recipientCloudProfile?.username || cleanRecipient,
        recipientDisplayName:
          recipientCloudProfile?.displayName ||
          creator?.displayName ||
          cleanRecipient,
        text: text.trim(),
      }).catch((err) => {
        console.error('Erro ao enviar mensagem direta:', err);
        notify('Não foi possível enviar a mensagem na nuvem.');
      });
      notify(`Mensagem enviada para @${cleanRecipient}.`);
      return;
    }

    const newMessage: DirectMessage = {
      id: `dm-${Date.now()}`,
      recipientUsername: cleanRecipient,
      recipientDisplayName: creator?.displayName || cleanRecipient,
      senderUsername: user.username,
      text: text.trim(),
      createdAt: 'Agora',
      unread: false,
    };
    setDirectMessages((prev) => [newMessage, ...prev]);
    notify(`Mensagem enviada para @${cleanRecipient}.`);
  };

  const handleToggleLikeWishlist = (post: FeedPost, collectionId?: string) => {
    const existing = wishlistItems.find((w) => w.sourcePostId === post.id);
    if (existing) {
      setWishlistItems((prev) => prev.filter((w) => w.id !== existing.id));
      if (isCloudConnected) {
        void deleteUserWishlistDoc(existing.id).catch((err) =>
          console.error('Erro ao remover curtida da nuvem:', err)
        );
        const cloudPost = cloudFeedPosts.find((cp) => cp.id === post.id);
        if (cloudPost) {
          void toggleFeedPostLikeDoc(
            post.id,
            Math.max(0, cloudPost.likesCount - 1)
          ).catch((err) =>
            console.error('Erro ao atualizar likes do post:', err)
          );
        }
      }
      appendSocialHistory('item', 'Removeu curtida da coleção', existing.title);
      notify('Removido das suas Coleções.');
      return;
    }

    const targetCol = ensureTargetCollection(collectionId, post.category);
    const targetColId = targetCol.id;

    const newItem: WishlistItem = {
      id: `wish-${Date.now()}`,
      sourcePostId: post.id,
      collectionId: targetColId,
      title: post.itemTitle || post.content.slice(0, 60),
      authorOrStore: `@${post.authorUsername}`,
      category: post.category,
      price: post.itemPrice || 0,
      oldPrice: post.oldPrice,
      priority: 'alta',
      notes: '',
      image: post.image,
      likedAt: 'Agora',
    };

    setWishlistItems((prev) => [newItem, ...prev]);
    if (isCloudConnected && authUser) {
      void createUserWishlistDoc(authUser.uid, newItem).catch((err) =>
        console.error('Erro ao salvar curtida na nuvem:', err)
      );
      const cloudPost = cloudFeedPosts.find((cp) => cp.id === post.id);
      if (cloudPost) {
        void toggleFeedPostLikeDoc(post.id, cloudPost.likesCount + 1).catch(
          (err) => console.error('Erro ao atualizar likes do post:', err)
        );
      }
    }
    appendSocialHistory(
      'item',
      `Curtiu e salvou em "${targetCol?.name || 'Coleções'}"`,
      newItem.title
    );
    grantXp(12);
    notify(
      `Curtido e salvo em "${targetCol?.name || 'Coleções'}" (+12 XP)`
    );
  };

  const handleUpdateWishlistByPostId = (
    postId: string,
    updates: Partial<Pick<WishlistItem, 'collectionId' | 'priority'>>
  ) => {
    const target = wishlistItems.find((item) => item.sourcePostId === postId);
    setWishlistItems((prev) =>
      prev.map((item) =>
        item.sourcePostId === postId ? { ...item, ...updates } : item
      )
    );
    if (isCloudConnected && target) {
      void updateUserWishlistDoc(target.id, updates).catch((err) =>
        console.error('Erro ao atualizar item da wishlist na nuvem:', err)
      );
    }
    if (updates.collectionId) {
      const col = collections.find((c) => c.id === updates.collectionId);
      if (col) notify(`Movido para "${col.name}".`);
    }
  };

  const handleUpdateWishlistItem = (
    id: string,
    updates: Partial<WishlistItem>
  ) => {
    const previous = wishlistItems.find((w) => w.id === id);
    setWishlistItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
    if (isCloudConnected) {
      void updateUserWishlistDoc(id, {
        collectionId: updates.collectionId,
        priority: updates.priority,
        notes: updates.notes,
      }).catch((err) =>
        console.error('Erro ao atualizar item da wishlist:', err)
      );
    }
    if (
      updates.priority === 'adquirido' &&
      previous &&
      previous.priority !== 'adquirido'
    ) {
      appendSocialHistory('item', 'Marcou item como Adquirido', previous.title);
      grantXp(20);
      notify('Item marcado como adquirido (+20 XP)!');
    }
  };

  const handleDeleteWishlistItem = (id: string) => {
    const target = wishlistItems.find((item) => item.id === id);
    setWishlistItems((prev) => prev.filter((item) => item.id !== id));
    if (isCloudConnected) {
      void deleteUserWishlistDoc(id).catch((err) =>
        console.error('Erro ao remover item da wishlist na nuvem:', err)
      );
    }
    if (target) {
      setTrashedWishlistItems((prev) => [
        { item: target, deletedAt: formatNowLabel() },
        ...prev,
      ]);
      appendSocialHistory('item', 'Moveu item para a Lixeira', target.title);
    }
    notify('Item movido para a Lixeira.');
  };

  const handleRestoreTrashedItem = (itemId: string) => {
    const entry = trashedWishlistItems.find((t) => t.item.id === itemId);
    if (!entry) return;
    const validCol = collections.find((c) => c.id === entry.item.collectionId);
    const restoredItem: WishlistItem = {
      ...entry.item,
      collectionId: validCol ? validCol.id : collections[0]?.id || 'col-figures',
    };
    setTrashedWishlistItems((prev) => prev.filter((t) => t.item.id !== itemId));
    setWishlistItems((prev) => [restoredItem, ...prev]);
    if (isCloudConnected && authUser) {
      void createUserWishlistDoc(authUser.uid, restoredItem).catch((err) =>
        console.error('Erro ao restaurar item na wishlist:', err)
      );
    }
    appendSocialHistory(
      'item',
      'Restaurou item da Lixeira',
      restoredItem.title
    );
    notify(`"${restoredItem.title}" restaurado para a coleção.`);
  };

  const handlePermanentDeleteTrashedItem = (itemId: string) => {
    const entry = trashedWishlistItems.find((t) => t.item.id === itemId);
    setTrashedWishlistItems((prev) => prev.filter((t) => t.item.id !== itemId));
    if (entry) {
      appendSocialHistory(
        'item',
        'Excluiu permanentemente da Lixeira',
        entry.item.title
      );
    }
    notify('Item excluído permanentemente.');
  };

  const handleCreateCollection = (payload: {
    name: string;
    description: string;
    category: ItemCategory | 'Geral';
    accentColor: string;
    budgetLimit?: number;
    isPublic: boolean;
    iconImage?: string;
    iconLabel?: string;
    imageSourceType: 'personal' | 'catalog';
    fandomCharacter: string;
    addToFichaInteresses: boolean;
    wishlistRefUrl?: string;
    selectedApiFigure?: ApiFigureRecord;
    createFandomGroup: boolean;
    fandomGroupTitle?: string;
    fandomGroupDescription?: string;
    existingFandomGroupId?: string;
    selectAfterCreate: boolean;
  }) => {
    const colId = `col-${Date.now()}`;
    let resolvedFandomId: string | undefined;
    let resolvedFandomName: string | undefined = payload.fandomCharacter.trim() || undefined;

    if (payload.createFandomGroup && payload.fandomGroupTitle) {
      const newGroupId = `fg-${Date.now()}`;
      const newGroup: FandomGroup = {
        id: newGroupId,
        title: payload.fandomGroupTitle,
        membersCount: 1,
        description:
          payload.fandomGroupDescription ||
          `Grupo de Fandom para "${payload.name}". Referência da Wishlist disponível na descrição.`,
        category: payload.category,
        iconImage: payload.iconImage,
        linkedCollectionId: colId,
        linkedCollectionName: payload.name,
        wishlistRefLabel: `Wishlist: ${payload.name}`,
        joined: true,
        ownerUsername: user.username,
      };
      setFandomGroups((prev) => [newGroup, ...prev]);
      setJoinedGroupIds((prev) =>
        prev.includes(newGroupId) ? prev : [newGroupId, ...prev]
      );
      if (payload.iconImage?.startsWith('data:image/')) {
        setLocalFeedImages((prev) => ({
          ...prev,
          [newGroupId]: payload.iconImage!,
        }));
      }
      if (isCloudConnected && authUser) {
        void createFandomGroupDoc({
          groupId: newGroupId,
          ownerId: authUser.uid,
          ownerUsername: user.username,
          title: newGroup.title,
          description: newGroup.description,
          category: payload.category,
          badge: effectiveBadge,
          iconImage: payload.iconImage,
        }).catch((err) =>
          console.error('Erro ao criar grupo de Fandom na nuvem:', err)
        );
      }
      resolvedFandomId = newGroupId;
      resolvedFandomName = newGroup.title;
    } else if (payload.existingFandomGroupId) {
      const existingGroup = resolvedFandomGroups.find(
        (g) => g.id === payload.existingFandomGroupId
      );
      if (existingGroup) {
        resolvedFandomId = existingGroup.id;
        resolvedFandomName = payload.fandomCharacter.trim() || existingGroup.title;
        setFandomGroups((prev) =>
          prev.map((g) =>
            g.id === existingGroup.id
              ? {
                  ...g,
                  linkedCollectionId: colId,
                  linkedCollectionName: payload.name,
                  wishlistRefLabel: `Wishlist: ${payload.name}`,
                }
              : g
          )
        );
      }
    }

    const newCol: CollectionBoard = {
      id: colId,
      name: payload.name,
      description: payload.description,
      category: payload.category,
      accentColor: payload.accentColor,
      budgetLimit: payload.budgetLimit,
      isPublic: payload.isPublic,
      createdAt: new Date().toISOString().slice(0, 10),
      ownerUsername: user.username,
      iconImage: payload.iconImage,
      iconLabel: payload.iconLabel,
      fandomGroupId: resolvedFandomId,
      fandomName: resolvedFandomName,
      wishlistRefUrl: payload.wishlistRefUrl,
    };
    setCollections((prev) => [newCol, ...prev]);
    if (isCloudConnected && authUser) {
      void createUserCollectionDoc(authUser.uid, newCol).catch((err) =>
        console.error('Erro ao salvar coleção na nuvem:', err)
      );
    }

    if (payload.addToFichaInteresses) {
      const mapCategoryToGenre = (cat: ItemCategory | 'Geral'): EntertainmentGenre => {
        switch (cat) {
          case 'Mangás & HQs':
          case 'Figures':
            return 'Anime & Mangá';
          case 'Games & Retro':
            return 'Games & eSports';
          case 'RPG de Mesa':
            return 'RPG & Fantasia';
          default:
            return 'Cinema & Séries';
        }
      };
      const resolvedWishlistCategory: ItemCategory =
        payload.category === 'Geral' ? 'Figures' : payload.category;
      const cleanTitle = payload.name.trim();
      const monogram = (cleanTitle[0] || 'N').toUpperCase();
      const fandomLabel = resolvedFandomName || cleanTitle;

      const newCatalogItem: EntertainmentItem = {
        id: `ent-custom-${Date.now()}`,
        monogram,
        title: cleanTitle,
        genre: mapCategoryToGenre(payload.category),
        wishlistCategory: resolvedWishlistCategory,
        fandom: fandomLabel,
        edition:
          payload.imageSourceType === 'personal'
            ? 'Foto Pessoal'
            : payload.selectedApiFigure?.edition || 'Capa Oficial',
        description: payload.description,
        price: 0,
        gradientFrom: '#2F3640',
        gradientTo: '#161822',
        labelBg: '#27272A',
        image: payload.iconImage,
        fandomChannel: {
          fandomLabel,
          youtuberName: 'Curadoria de Fandom',
          youtuberHandle: '@fichanerd42',
        },
      };
      setCustomCatalogItems((prev) => [newCatalogItem, ...prev]);
    }

    if (payload.selectedApiFigure) {
      const fig = payload.selectedApiFigure;
      const refWish: WishlistItem = {
        id: `wish-${Date.now() + 1}`,
        collectionId: colId,
        title: fig.title,
        authorOrStore: fig.fandom,
        category: fig.wishlistCategory,
        price: fig.price,
        priority: 'alta',
        notes: `${fig.edition} · Referência inicial da coleção`,
        image: fig.image,
        likedAt: 'Agora',
        fandomGroupId: resolvedFandomId,
        fandomGroupName: resolvedFandomName,
      };
      setWishlistItems((prev) => [refWish, ...prev]);
      if (isCloudConnected && authUser) {
        void createUserWishlistDoc(authUser.uid, refWish).catch((err) =>
          console.error('Erro ao salvar referência da coleção:', err)
        );
      }
    }

    if (payload.selectAfterCreate) {
      setActiveCollectionId(colId);
      setActiveSection('entretenimento');
    }

    appendSocialHistory('colecao', 'Criou nova pasta de coleção', newCol.name);
    grantXp(payload.createFandomGroup ? 25 : 15);
    notify(
      payload.createFandomGroup
        ? `Coleção "${newCol.name}" e Grupo "${resolvedFandomName}" criados (+25 XP)!`
        : `Coleção "${newCol.name}" vinculada a "${resolvedFandomName || payload.name}" (+15 XP)!`
    );
  };

  const handleJoinAndOpenExistingGroup = (groupId: string) => {
    const target = resolvedFandomGroups.find((g) => g.id === groupId);
    if (!target) return;
    if (!target.joined) {
      setJoinedGroupIds((prev) =>
        prev.includes(groupId) ? prev : [...prev, groupId]
      );
      setFandomGroups((prev) =>
        prev.map((g) =>
          g.id === groupId
            ? { ...g, joined: true, membersCount: g.membersCount + 1 }
            : g
        )
      );
      if (isCloudConnected) {
        void updateFandomGroupMembersCountDoc(
          groupId,
          target.membersCount + 1
        ).catch((err) =>
          console.error('Erro ao entrar no grupo de Fandom:', err)
        );
      }
      grantXp(10);
      notify(`Você entrou no grupo "${target.title}" (+10 XP)!`);
    } else {
      notify(`Abrindo "${target.title}".`);
    }
    setActiveSection('fandoms');
    setRequestedFandomGroupId(groupId);
  };

  const handleCreateFandomGroupOnly = (payload: {
    title: string;
    description: string;
    category: ItemCategory | 'Geral';
    badge: ArcadeBadgeType;
    iconImage?: string;
    linkedCollectionIds: string[];
  }) => {
    const newGroupId = `fg-${Date.now()}`;
    const linkedCols = collections.filter((c) =>
      payload.linkedCollectionIds.includes(c.id)
    );
    const primaryLinked = linkedCols[0];
    const resolvedGroupBadge = isOfficialAdmin ? payload.badge : effectiveBadge;

    const newGroup: FandomGroup = {
      id: newGroupId,
      title: payload.title,
      membersCount: 1,
      description: payload.description,
      category: payload.category,
      iconImage: payload.iconImage,
      linkedCollectionId: primaryLinked?.id,
      linkedCollectionName: primaryLinked?.name,
      wishlistRefLabel: primaryLinked
        ? `Wishlist: ${primaryLinked.name}`
        : undefined,
      joined: true,
      ownerUsername: user.username,
      badge: resolvedGroupBadge,
    };

    setFandomGroups((prev) => [newGroup, ...prev]);
    setJoinedGroupIds((prev) =>
      prev.includes(newGroupId) ? prev : [newGroupId, ...prev]
    );
    if (payload.iconImage?.startsWith('data:image/')) {
      setLocalFeedImages((prev) => ({
        ...prev,
        [newGroupId]: payload.iconImage!,
      }));
    }
    if (isCloudConnected && authUser) {
      void createFandomGroupDoc({
        groupId: newGroupId,
        ownerId: authUser.uid,
        ownerUsername: user.username,
        title: payload.title,
        description: payload.description,
        category: payload.category,
        badge: resolvedGroupBadge,
        iconImage: payload.iconImage,
      }).catch((err) =>
        console.error('Erro ao criar grupo de Fandom na nuvem:', err)
      );
    }

    if (payload.linkedCollectionIds.length > 0) {
      setCollections((prev) =>
        prev.map((c) =>
          payload.linkedCollectionIds.includes(c.id)
            ? { ...c, fandomGroupId: newGroupId, fandomName: newGroup.title }
            : c
        )
      );
      if (isCloudConnected) {
        for (const colId of payload.linkedCollectionIds) {
          void updateUserCollectionDoc(colId, {
            fandomGroupId: newGroupId,
            fandomName: newGroup.title,
          }).catch((err) =>
            console.error('Erro ao vincular coleção ao novo grupo:', err)
          );
        }
      }
    }

    appendSocialHistory('colecao', 'Criou grupo de Fandom', newGroup.title);
    grantXp(20);
    setActiveSection('fandoms');
    setRequestedFandomGroupId(newGroupId);
    notify(`Grupo "${newGroup.title}" criado (+20 XP)!`);
  };

  const handleDeleteCollection = (id: string) => {
    const target = collections.find((c) => c.id === id);
    if (collections.length <= 1) {
      notify('Você precisa manter pelo menos 1 coleção principal na conta.');
      return;
    }
    const remaining = collections.filter((c) => c.id !== id);
    const fallback = remaining[0];
    const movedItems = wishlistItems.filter((item) => item.collectionId === id);
    setWishlistItems((prev) =>
      prev.map((item) =>
        item.collectionId === id ? { ...item, collectionId: fallback.id } : item
      )
    );
    setCollections(remaining);
    if (isCloudConnected) {
      void deleteUserCollectionDoc(id).catch((err) =>
        console.error('Erro ao excluir coleção na nuvem:', err)
      );
      for (const moved of movedItems) {
        void updateUserWishlistDoc(moved.id, {
          collectionId: fallback.id,
        }).catch((err) =>
          console.error('Erro ao mover item para coleção padrão:', err)
        );
      }
    }
    if (target) {
      appendSocialHistory('colecao', 'Removeu pasta do grupo', target.name);
    }
    setFandomGroups((prev) =>
      prev.map((g) => {
        if (g.linkedCollectionId !== id && target?.fandomGroupId !== g.id) {
          return g;
        }
        const nextLinked = remaining.find((c) => c.fandomGroupId === g.id);
        return {
          ...g,
          linkedCollectionId: nextLinked?.id,
          linkedCollectionName: nextLinked?.name,
          wishlistRefLabel: nextLinked ? `Wishlist: ${nextLinked.name}` : undefined,
        };
      })
    );
    if (activeCollectionId === id) {
      setActiveCollectionId(null);
    }
    notify(
      target
        ? `Pasta "${target.name}" removida. Itens mantidos nas Curtidas do Perfil.`
        : `Pasta removida. Itens movidos para "${fallback.name}".`
    );
  };

  const handleEmptySocialTrash = () => {
    setTrashedWishlistItems([]);
    setTrashedFeedPosts([]);
    appendSocialHistory('post', 'Esvaziou a Lixeira Social', 'Lixeira');
    notify('Lixeira Social esvaziada.');
  };

  const handleUnlinkCollectionFromFandom = (
    collectionId: string,
    groupId: string
  ) => {
    const targetCol = collections.find((c) => c.id === collectionId);
    const updatedCollections = collections.map((c) =>
      c.id === collectionId
        ? { ...c, fandomGroupId: undefined, fandomName: undefined }
        : c
    );
    setCollections(updatedCollections);
    if (isCloudConnected) {
      void updateUserCollectionDoc(collectionId, {
        fandomGroupId: '',
        fandomName: '',
      }).catch((err) =>
        console.error('Erro ao desvincular coleção na nuvem:', err)
      );
    }
    setFandomGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        const nextLinked = updatedCollections.find(
          (c) => c.fandomGroupId === groupId
        );
        return {
          ...g,
          linkedCollectionId: nextLinked?.id,
          linkedCollectionName: nextLinked?.name,
          wishlistRefLabel: nextLinked ? `Wishlist: ${nextLinked.name}` : undefined,
        };
      })
    );
    notify(
      targetCol
        ? `"${targetCol.name}" desvinculada do grupo Fandom (coleção mantida).`
        : 'Vínculo com o grupo Fandom removido.'
    );
  };

  const handleLinkCollectionToFandom = (
    collectionId: string,
    groupId: string
  ) => {
    const targetCol = collections.find((c) => c.id === collectionId);
    const targetGroup = resolvedFandomGroups.find((g) => g.id === groupId);
    if (!targetCol || !targetGroup) return;

    setCollections((prev) =>
      prev.map((c) =>
        c.id === collectionId
          ? {
              ...c,
              fandomGroupId: groupId,
              fandomName: targetGroup.title,
            }
          : c
      )
    );
    if (isCloudConnected) {
      void updateUserCollectionDoc(collectionId, {
        fandomGroupId: groupId,
        fandomName: targetGroup.title,
      }).catch((err) =>
        console.error('Erro ao vincular coleção na nuvem:', err)
      );
    }
    setFandomGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? {
              ...g,
              linkedCollectionId: g.linkedCollectionId || targetCol.id,
              linkedCollectionName: g.linkedCollectionName || targetCol.name,
              wishlistRefLabel:
                g.wishlistRefLabel || `Wishlist: ${targetCol.name}`,
            }
          : g
      )
    );
    appendSocialHistory(
      'colecao',
      `Vinculou "${targetCol.name}" ao grupo`,
      targetGroup.title
    );
    notify(`Coleção "${targetCol.name}" vinculada a "${targetGroup.title}"!`);
  };

  const handleDeleteFandomGroup = (groupId: string) => {
    const target = resolvedFandomGroups.find((g) => g.id === groupId);
    if (isCloudConnected && authUser) {
      const cloudGrp = cloudFandomGroups.find((g) => g.id === groupId);
      if (cloudGrp && cloudGrp.ownerId !== authUser.uid && !isOfficialAdmin) {
        notify('Apenas quem criou este grupo pode excluí-lo.');
        return;
      }
      void deleteFandomGroupDoc(groupId).catch((err) => {
        console.error('Erro ao excluir grupo de Fandom na nuvem:', err);
        notify('Não foi possível excluir o grupo.');
      });
    }
    setFandomGroups((prev) => prev.filter((g) => g.id !== groupId));
    setFandomGroupPosts((prev) => prev.filter((p) => p.groupId !== groupId));
    setJoinedGroupIds((prev) => prev.filter((id) => id !== groupId));
    collections
      .filter((c) => c.fandomGroupId === groupId)
      .forEach((c) => {
        if (isCloudConnected) {
          void updateUserCollectionDoc(c.id, {
            fandomGroupId: '',
            fandomName: '',
          }).catch(() => {});
        }
      });
    setCollections((prev) =>
      prev.map((c) =>
        c.fandomGroupId === groupId ? { ...c, fandomGroupId: undefined } : c
      )
    );
    if (target) {
      appendSocialHistory('colecao', 'Apagou grupo de Fandom', target.title);
      notify(`Grupo "${target.title}" apagado.`);
    }
  };

  const handleToggleJoinFandomGroup = (groupId: string) => {
    const target = resolvedFandomGroups.find((g) => g.id === groupId);
    const joining = target ? !target.joined : !joinedGroupIds.includes(groupId);

    if (isCloudConnected && authUser) {
      const cloudGrp = cloudFandomGroups.find((g) => g.id === groupId);
      const isGroupOwner = cloudGrp?.ownerId === authUser.uid || isOfficialAdmin;
      if (!joining && target && target.membersCount - 1 <= 0 && isGroupOwner) {
        void deleteFandomGroupDoc(groupId).catch((err) =>
          console.error('Erro ao excluir grupo vazio:', err)
        );
        setJoinedGroupIds((prev) => prev.filter((id) => id !== groupId));
        setCollections((prev) =>
          prev.map((c) =>
            c.fandomGroupId === groupId ? { ...c, fandomGroupId: undefined } : c
          )
        );
        appendSocialHistory(
          'colecao',
          'Saiu e removeu grupo vazio',
          target.title
        );
        notify(`Você saiu e o grupo "${target.title}" foi apagado por ficar vazio.`);
        return;
      }

      setJoinedGroupIds((prev) =>
        joining
          ? prev.includes(groupId)
            ? prev
            : [...prev, groupId]
          : prev.filter((id) => id !== groupId)
      );
      const nextCount = joining
        ? (target?.membersCount || 0) + 1
        : Math.max(0, (target?.membersCount || 1) - 1);
      void updateFandomGroupMembersCountDoc(groupId, nextCount).catch((err) =>
        console.error('Erro ao atualizar membros do grupo:', err)
      );
      if (joining) {
        grantXp(5);
        notify(`Você entrou no grupo "${target?.title || 'Fandom'}" (+5 XP)!`);
      } else {
        notify(`Você saiu do grupo "${target?.title || 'Fandom'}".`);
      }
      return;
    }

    if (!joining && target && target.membersCount - 1 <= 0) {
      setFandomGroups((prev) => prev.filter((g) => g.id !== groupId));
      setFandomGroupPosts((prev) => prev.filter((p) => p.groupId !== groupId));
      setCollections((prev) =>
        prev.map((c) =>
          c.fandomGroupId === groupId ? { ...c, fandomGroupId: undefined } : c
        )
      );
      appendSocialHistory(
        'colecao',
        'Saiu e removeu grupo vazio',
        target.title
      );
      notify(`Você saiu e o grupo "${target.title}" foi apagado por ficar vazio.`);
      return;
    }

    setFandomGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? {
              ...g,
              joined: !g.joined,
              membersCount: g.joined
                ? Math.max(0, g.membersCount - 1)
                : g.membersCount + 1,
            }
          : g
      )
    );
    if (joining) {
      grantXp(5);
      notify(`Você entrou no grupo "${target?.title || 'Fandom'}" (+5 XP)!`);
    } else {
      notify(`Você saiu do grupo "${target?.title || 'Fandom'}".`);
    }
  };

  const handleCreateGroupPost = (payload: {
    groupId: string;
    postType: FandomGroupPostType;
    content: string;
    photoUrl?: string;
    videoUrl?: string;
    videoTitle?: string;
    pollQuestion?: string;
    pollOptions?: string[];
  }) => {
    const isLocalPhoto = Boolean(payload.photoUrl?.startsWith('data:image/'));
    if (isCloudConnected && authUser) {
      void createFandomGroupPostDoc({
        groupId: payload.groupId,
        authorId: authUser.uid,
        user,
        badge: effectiveBadge,
        postType: payload.postType,
        content: payload.content,
        photoUrl: isLocalPhoto ? undefined : payload.photoUrl,
        videoUrl: payload.videoUrl,
        videoTitle: payload.videoTitle,
        pollQuestion: payload.pollQuestion,
        pollOptions: payload.pollOptions,
      })
        .then((postId) => {
          if (isLocalPhoto && payload.photoUrl) {
            setLocalFeedImages((prev) => ({
              ...prev,
              [postId]: payload.photoUrl!,
            }));
          }
          grantXp(12);
          notify('Publicação enviada no grupo de Fandom (+12 XP)!');
        })
        .catch((err) => {
          console.error('Erro ao publicar no grupo:', err);
          notify('Não foi possível publicar no grupo agora.');
        });
      return;
    }

    const newPost: FandomGroupPost = {
      id: `fgpost-${Date.now()}`,
      groupId: payload.groupId,
      authorUsername: user.username,
      authorDisplayName: user.displayName,
      authorInitials: user.initials,
      authorBadge: user.badge,
      createdAt: 'Agora',
      postType: payload.postType,
      content: payload.content,
      photoUrl: payload.photoUrl,
      videoUrl: payload.videoUrl,
      videoTitle: payload.videoTitle,
      poll:
        payload.postType === 'enquete' &&
        payload.pollQuestion &&
        payload.pollOptions
          ? {
              question: payload.pollQuestion,
              options: payload.pollOptions.map((label, idx) => ({
                id: `opt-${Date.now()}-${idx}`,
                label,
                votes: 0,
              })),
            }
          : undefined,
      likesCount: 0,
      liked: false,
      comments: [],
    };
    setFandomGroupPosts((prev) => [newPost, ...prev]);
    grantXp(12);
    notify('Publicação enviada no grupo de Fandom (+12 XP)!');
  };

  const handleToggleLikeGroupPost = (postId: string) => {
    if (isCloudConnected) {
      const target = resolvedFandomGroupPosts.find((p) => p.id === postId);
      const nextLiked = !likedGroupPostIds.includes(postId);
      setLikedGroupPostIds((prev) =>
        nextLiked
          ? prev.includes(postId)
            ? prev
            : [...prev, postId]
          : prev.filter((id) => id !== postId)
      );
      if (target) {
        const nextCount = nextLiked
          ? target.likesCount + 1
          : Math.max(0, target.likesCount - 1);
        void toggleLikeGroupPostDoc(postId, nextCount).catch((err) =>
          console.error('Erro ao curtir post no grupo:', err)
        );
      }
      return;
    }

    setFandomGroupPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const nextLiked = !post.liked;
        return {
          ...post,
          liked: nextLiked,
          likesCount: nextLiked
            ? post.likesCount + 1
            : Math.max(0, post.likesCount - 1),
        };
      })
    );
  };

  const handleVoteGroupPoll = (postId: string, optionId: string) => {
    if (isCloudConnected) {
      const target = resolvedFandomGroupPosts.find((p) => p.id === postId);
      if (!target || !target.poll) return;
      const prevChoice = votedPollChoices[postId];
      if (prevChoice === optionId) return;

      const nextVotes = target.poll.options.map((opt) => {
        if (opt.id === optionId) return opt.votes + 1;
        if (prevChoice && opt.id === prevChoice) {
          return Math.max(0, opt.votes - 1);
        }
        return opt.votes;
      });
      setVotedPollChoices((prev) => ({ ...prev, [postId]: optionId }));
      void voteFandomGroupPollDoc(postId, nextVotes).catch((err) =>
        console.error('Erro ao votar na enquete:', err)
      );
      if (!prevChoice) {
        grantXp(5);
        notify('Voto registrado na enquete (+5 XP)!');
      }
      return;
    }

    let awardedXp = false;
    setFandomGroupPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId || !post.poll) return post;
        const prevChoice = post.poll.votedOptionId;
        if (prevChoice === optionId) return post;
        if (!prevChoice) awardedXp = true;

        return {
          ...post,
          poll: {
            ...post.poll,
            votedOptionId: optionId,
            options: post.poll.options.map((opt) => {
              if (opt.id === optionId) {
                return { ...opt, votes: opt.votes + 1 };
              }
              if (prevChoice && opt.id === prevChoice) {
                return { ...opt, votes: Math.max(0, opt.votes - 1) };
              }
              return opt;
            }),
          },
        };
      })
    );
    if (awardedXp) {
      grantXp(5);
      notify('Voto registrado na enquete (+5 XP)!');
    }
  };

  const handleAddGroupComment = (postId: string, text: string) => {
    if (isCloudConnected && authUser) {
      const target = resolvedFandomGroupPosts.find((p) => p.id === postId);
      void addFandomGroupCommentDoc({
        postId,
        groupId: target?.groupId || 'fg',
        authorId: authUser.uid,
        user,
        badge: effectiveBadge,
        text,
      }).catch((err) =>
        console.error('Erro ao comentar no grupo:', err)
      );
      grantXp(5);
      return;
    }

    setFandomGroupPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? {
              ...post,
              comments: [
                ...post.comments,
                {
                  id: `fgc-${Date.now()}`,
                  authorId: 'user-self',
                  authorUsername: user.username,
                  authorInitials: user.initials,
                  authorBadge: user.badge,
                  text,
                  createdAt: 'Agora',
                },
              ],
            }
          : post
      )
    );
    grantXp(5);
  };

  const handleAddComment = (postId: string, text: string) => {
    if (isCloudConnected && authUser) {
      void addFeedCommentAtomic({
        postId,
        authorId: authUser.uid,
        user,
        badge: effectiveBadge,
        text,
      }).catch((err) => {
        console.error('Erro ao comentar no Feed:', err);
        notify('Não foi possível salvar o comentário.');
      });
      grantXp(5);
      return;
    }

    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? {
              ...post,
              comments: [
                ...post.comments,
                {
                  id: `c-${Date.now()}`,
                  authorId: 'user-self',
                  authorUsername: user.username,
                  authorInitials: user.initials,
                  authorBadge: user.badge,
                  text,
                  createdAt: 'Agora',
                },
              ],
            }
          : post
      )
    );
    grantXp(5);
  };

  const handleCreatePost = (payload: {
    content: string;
    category: ItemCategory;
    image?: string;
    hashtags?: string[];
    pinnedProductId?: string;
    pinnedExternalUrl?: string;
    pinnedProductLabel?: string;
  }) => {
    const isLocalImg = Boolean(payload.image?.startsWith('data:image/'));
    if (isCloudConnected && authUser) {
      void createFeedPostDoc({
        authorId: authUser.uid,
        user,
        badge: effectiveBadge,
        content: payload.content,
        category: payload.category,
        image: isLocalImg ? undefined : payload.image,
        hashtags: payload.hashtags,
        pinnedProductId: payload.pinnedProductId,
        pinnedExternalUrl: payload.pinnedExternalUrl,
        pinnedProductLabel: payload.pinnedProductLabel,
      })
        .then((postId) => {
          if (isLocalImg && payload.image) {
            setLocalFeedImages((prev) => ({
              ...prev,
              [postId]: payload.image!,
            }));
          }
          appendSocialHistory(
            'post',
            'Publicou no Feed',
            payload.pinnedProductLabel || payload.content.slice(0, 50)
          );
          grantXp(15);
          notify('Publicação enviada para o Feed na nuvem (+15 XP)!');
        })
        .catch((err) => {
          console.error('Erro ao publicar no Feed:', err);
          notify('Não foi possível publicar no banco agora.');
        });
      return;
    }

    const newPost: FeedPost = {
      id: `post-${Date.now()}`,
      authorUsername: user.username,
      authorDisplayName: user.displayName,
      authorInitials: user.initials,
      authorBadge: user.badge,
      createdAt: 'Agora',
      content: payload.content,
      category: payload.category,
      image: payload.image,
      hashtags: payload.hashtags,
      pinnedProductId: payload.pinnedProductId,
      pinnedExternalUrl: payload.pinnedExternalUrl,
      pinnedProductLabel: payload.pinnedProductLabel,
      likesCount: 0,
      comments: [],
    };
    setPosts((prev) => [newPost, ...prev]);
    appendSocialHistory(
      'post',
      'Publicou no Feed',
      payload.pinnedProductLabel || payload.content.slice(0, 50)
    );
    grantXp(15);
    notify('Publicação enviada para o Feed (+15 XP)!');
  };

  const handleMovePostToTrash = (postId: string) => {
    if (isCloudConnected && authUser) {
      const targetCloud = cloudFeedPosts.find((p) => p.id === postId);
      if (!targetCloud) return;
      if (targetCloud.authorId !== authUser.uid && !isOfficialAdmin) {
        notify('Você só pode excluir suas próprias publicações.');
        return;
      }
      void deleteFeedPostDoc(postId)
        .then(() => {
          appendSocialHistory(
            'post',
            'Excluiu publicação do Feed',
            targetCloud.itemTitle || targetCloud.content.slice(0, 50)
          );
          notify('Publicação removida do Feed na nuvem.');
        })
        .catch((err) => {
          console.error('Erro ao remover publicação:', err);
          notify('Não foi possível excluir a publicação.');
        });
      return;
    }

    const target = posts.find((p) => p.id === postId);
    if (!target) return;
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    setTrashedFeedPosts((prev) => [
      { post: target, deletedAt: formatNowLabel() },
      ...prev,
    ]);
    appendSocialHistory(
      'post',
      'Moveu publicação para a Lixeira',
      target.itemTitle || target.content.slice(0, 50)
    );
    notify('Publicação movida para a Lixeira do Feed.');
  };

  const handleRestoreTrashedPost = (postId: string) => {
    const entry = trashedFeedPosts.find((t) => t.post.id === postId);
    if (!entry) return;
    setTrashedFeedPosts((prev) => prev.filter((t) => t.post.id !== postId));
    setPosts((prev) => [entry.post, ...prev]);
    appendSocialHistory(
      'post',
      'Restaurou publicação da Lixeira',
      entry.post.itemTitle || entry.post.content.slice(0, 50)
    );
    notify('Publicação restaurada para o Feed!');
  };

  const handlePermanentDeleteTrashedPost = (postId: string) => {
    const entry = trashedFeedPosts.find((t) => t.post.id === postId);
    setTrashedFeedPosts((prev) => prev.filter((t) => t.post.id !== postId));
    if (entry) {
      appendSocialHistory(
        'post',
        'Excluiu publicação permanentemente',
        entry.post.itemTitle || entry.post.content.slice(0, 50)
      );
    }
    notify('Publicação excluída permanentemente.');
  };

  const handleToggleFollow = (creatorId: string) => {
    if (isCloudConnected) {
      const target = resolvedCreators.find((c) => c.id === creatorId);
      const profile = cloudProfiles.find((p) => p.userId === creatorId);
      if (!target) return;
      const isFollowing = followedUsernames.includes(target.username);
      setFollowedUsernames((prev) =>
        isFollowing
          ? prev.filter((u) => u !== target.username)
          : [...prev, target.username]
      );
      if (profile) {
        void toggleProfileFollowersCount(
          profile.userId,
          isFollowing ? -1 : 1,
          profile.followersCount
        ).catch((err) =>
          console.error('Erro ao atualizar seguidores na nuvem:', err)
        );
      }
      if (!isFollowing) {
        grantXp(5);
        notify(`Você começou a seguir @${target.username} (+5 XP)!`);
      } else {
        notify(`Você deixou de seguir @${target.username}.`);
      }
      return;
    }

    setCreators((prev) =>
      prev.map((c) =>
        c.id === creatorId
          ? {
              ...c,
              following: !c.following,
              followersCount: c.following
                ? c.followersCount - 1
                : c.followersCount + 1,
            }
          : c
      )
    );
  };

  const handleToggleFollowYoutuber = (ytId: string) => {
    const current = user.followedYoutuberIds || [];
    const alreadyFollowing = current.includes(ytId);
    setUser((prev) => {
      const list = prev.followedYoutuberIds || [];
      return {
        ...prev,
        followedYoutuberIds: alreadyFollowing
          ? list.filter((id) => id !== ytId)
          : [...list, ytId],
      };
    });
    if (!alreadyFollowing) {
      grantXp(5);
      notify('Canal/Fandom seguido (+5 XP)!');
    } else {
      notify('Você deixou de seguir este canal/fandom.');
    }
  };

  const handleSaveOfferToWishlist = (
    offer: StoreOffer,
    collectionId: string
  ) => {
    const existing = wishlistItems.find(
      (w) => w.sourceStoreId === offer.id || w.title === offer.title
    );
    if (existing) {
      setWishlistItems((prev) => prev.filter((w) => w.id !== existing.id));
      if (isCloudConnected) {
        void deleteUserWishlistDoc(existing.id).catch((err) =>
          console.error('Erro ao remover oferta da wishlist:', err)
        );
      }
      notify('Oferta removida da sua wishlist.');
      return;
    }

    const col = ensureTargetCollection(collectionId, offer.category);
    const newItem: WishlistItem = {
      id: `wish-${Date.now()}`,
      sourceStoreId: offer.id,
      collectionId: col.id,
      title: offer.title,
      authorOrStore: offer.storeName,
      category: offer.category,
      price: offer.price,
      oldPrice: offer.oldPrice,
      priority: 'alta',
      notes: offer.tag,
      image: offer.image,
      likedAt: 'Agora',
    };
    setWishlistItems((prev) => [newItem, ...prev]);
    if (isCloudConnected && authUser) {
      void createUserWishlistDoc(authUser.uid, newItem).catch((err) =>
        console.error('Erro ao salvar oferta na wishlist:', err)
      );
    }
    grantXp(12);
    notify(`Oferta salva em "${col.name}" (+12 XP)!`);
  };

  const handleAddToCart = (offer: StoreOffer) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.id === offer.id);
      if (existing) {
        return prev.map((item) =>
          item.id === offer.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [
        ...prev,
        {
          id: offer.id,
          title: offer.title,
          storeName: offer.storeName,
          category: offer.category,
          price: offer.price,
          quantity: 1,
          image: offer.image,
        },
      ];
    });
    notify(`"${offer.title}" adicionado ao carrinho.`);
  };

  const handleAddConfiguredBoxToCart = (cartItem: CartItem) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.id === cartItem.id);
      if (existing) {
        return prev.map((item) =>
          item.id === cartItem.id
            ? { ...item, quantity: item.quantity + cartItem.quantity }
            : item
        );
      }
      return [...prev, cartItem];
    });
    notify(`"${cartItem.title}" adicionado ao carrinho.`);
  };

  const handleSubmitProductReview = async (payload: {
    productId: string;
    rating: number;
    comment: string;
    variantLabel?: string;
    verifiedPurchase: boolean;
  }) => {
    if (!authUser) {
      openAuthModal('login');
      throw new Error('Entre na sua conta para publicar uma avaliação.');
    }

    const authorName = authUser.displayName || user.displayName;
    const authorUsername = user.username;

    if (auth.currentUser && auth.currentUser.emailVerified) {
      const created = await createProductReview({
        productId: payload.productId,
        authorId: auth.currentUser.uid,
        authorName,
        authorUsername,
        rating: payload.rating,
        comment: payload.comment,
        variantLabel: payload.variantLabel,
        verifiedPurchase: payload.verifiedPurchase,
      });
      setFirestoreProductReviews((prev) => [created, ...prev]);
      grantXp(20);
      setUser((prev) => ({ ...prev, coins: prev.coins + 15 }));
      notify('Avaliação publicada no produto (+20 XP e +15 Moedas FN42)!');
      return;
    }

    const localReview: ProductReview = {
      id: `rev_local_${Date.now()}`,
      productId: payload.productId,
      authorId: authUser.uid,
      authorName,
      authorUsername,
      rating: payload.rating,
      comment: payload.comment,
      variantLabel: payload.variantLabel,
      verifiedPurchase: payload.verifiedPurchase,
      createdAt: formatNowLabel(),
    };
    setLocalProductReviews((prev) => [localReview, ...prev]);
    grantXp(20);
    setUser((prev) => ({ ...prev, coins: prev.coins + 15 }));
    notify(
      'Avaliação salva (+20 XP e +15 Moedas FN42). Confirme seu e-mail para sincronizar.'
    );
  };

  const handleDeleteProductReview = async (reviewId: string) => {
    const isRemote = firestoreProductReviews.some((r) => r.id === reviewId);
    if (isRemote && auth.currentUser?.emailVerified) {
      await deleteProductReview(reviewId);
      setFirestoreProductReviews((prev) =>
        prev.filter((r) => r.id !== reviewId)
      );
    } else {
      setLocalProductReviews((prev) => prev.filter((r) => r.id !== reviewId));
      setDeletedReviewIds((prev) =>
        prev.includes(reviewId) ? prev : [...prev, reviewId]
      );
    }
    notify('Avaliação removida.');
  };

  const handleUpdateCartQuantity = (id: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (id: string) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
    notify('Item removido do carrinho.');
  };

  const openAuthModal = (tab: AuthModalTab = 'login') => {
    setAuthModalInitialTab(tab);
    setShowAuthModal(true);
  };

  const handleRegisterCompliance = async (payload: PendingComplianceSync) => {
    setMarketingOptIn(payload.marketingOptIn);
    const localEntries: LegalAcceptanceRecord[] = [
      {
        id: `acc-local-${Date.now()}-t`,
        userId: auth.currentUser?.uid || user.username,
        documentId: 'termos_uso',
        documentTitle: getLegalDocument('termos_uso').title,
        version: payload.termsVersion,
        action: 'aceitou',
        origin: payload.origin,
        createdAt: formatNowLabel(),
      },
      {
        id: `acc-local-${Date.now()}-p`,
        userId: auth.currentUser?.uid || user.username,
        documentId: 'politica_privacidade',
        documentTitle: getLegalDocument('politica_privacidade').title,
        version: payload.privacyVersion,
        action: 'confirmou_ciencia',
        origin: payload.origin,
        createdAt: formatNowLabel(),
      },
    ];
    if (payload.marketingOptIn) {
      localEntries.push({
        id: `acc-local-${Date.now()}-m`,
        userId: auth.currentUser?.uid || user.username,
        documentId: 'politica_privacidade',
        documentTitle: 'Comunicações Promocionais Opcionais',
        version: payload.privacyVersion,
        action: 'aceitou',
        origin: payload.origin,
        createdAt: formatNowLabel(),
      });
    }
    setLegalAcceptances((prev) => [...localEntries, ...prev]);

    if (auth.currentUser && auth.currentUser.emailVerified) {
      const synced = await syncComplianceToFirestore(
        auth.currentUser.uid,
        payload
      );
      setLegalAcceptances((prev) => [...synced, ...prev]);
      setPendingComplianceSync(null);
      setNeedsConsentForGoogleUser(false);
    } else {
      setPendingComplianceSync(payload);
    }
  };

  const handleResendVerification = async () => {
    try {
      await resendVerificationEmail();
      notify('E-mail de verificação reenviado! Confira sua caixa de entrada.');
    } catch (err) {
      notify(mapFirebaseAuthError(err));
    }
  };

  const handleCheckVerification = async (): Promise<boolean> => {
    try {
      const refreshed = await reloadCurrentAuthUser();
      if (refreshed?.emailVerified) {
        setAuthUser({
          uid: refreshed.uid,
          displayName: refreshed.displayName,
          email: refreshed.email,
          emailVerified: true,
          providerIds: refreshed.providerData.map((p) => p.providerId),
        });
        await refreshMarketplaceDb(refreshed.uid);
        await loadComplianceForVerifiedUser(refreshed);
        await loadSocialCloudForVerifiedUser(refreshed);
        notify('E-mail verificado! Sua conta está ativa e sincronizada.');
        return true;
      }
      notify('Seu e-mail ainda consta como não verificado.');
      return false;
    } catch (err) {
      notify(mapFirebaseAuthError(err));
      return false;
    }
  };

  const handleUpdateAccountPersonalData = async (updates: {
    displayName: string;
    location: string;
    bio: string;
    visibility: 'Público' | 'Amigos';
  }) => {
    setUser((prev) => ({
      ...prev,
      displayName: updates.displayName,
      location: updates.location,
      bio: updates.bio,
      visibility: updates.visibility,
    }));
    if (await ensureFreshVerifiedToken() && auth.currentUser) {
      await upsertUserAccountRecord(auth.currentUser.uid, {
        email: auth.currentUser.email || '',
        displayName: updates.displayName,
        username: user.username,
        marketingOptIn,
        termsAcceptedVersion: CURRENT_TERMS_VERSION,
        privacyAckVersion: CURRENT_PRIVACY_VERSION,
      });
    }
    notify('Dados pessoais atualizados.');
  };

  const handleToggleMarketingOptIn = async (nextValue: boolean) => {
    setMarketingOptIn(nextValue);
    const action = nextValue ? 'aceitou' : 'retirou_consentimento';
    const localRec: LegalAcceptanceRecord = {
      id: `acc-pref-${Date.now()}`,
      userId: authUser?.uid || user.username,
      documentId: 'politica_privacidade',
      documentTitle: 'Comunicações Promocionais Opcionais',
      version: CURRENT_PRIVACY_VERSION,
      action,
      origin: 'configuracoes',
      createdAt: formatNowLabel(),
    };
    setLegalAcceptances((prev) => [localRec, ...prev]);

    if (await ensureFreshVerifiedToken() && auth.currentUser) {
      await upsertUserAccountRecord(auth.currentUser.uid, {
        email: auth.currentUser.email || '',
        displayName: user.displayName,
        username: user.username,
        marketingOptIn: nextValue,
        termsAcceptedVersion: CURRENT_TERMS_VERSION,
        privacyAckVersion: CURRENT_PRIVACY_VERSION,
      });
      await recordLegalAcceptance({
        userId: auth.currentUser.uid,
        documentId: 'politica_privacidade',
        documentTitle: 'Comunicações Promocionais Opcionais',
        version: CURRENT_PRIVACY_VERSION,
        action,
        origin: 'configuracoes',
      });
    }
    notify(
      nextValue
        ? 'Preferência de novidades ativada e registrada.'
        : 'Consentimento de marketing revogado e registrado.'
    );
  };

  const handleSubmitPrivacyRequest = async (
    requestType: PrivacyRequestType,
    details: string
  ): Promise<PrivacyRequestRecord> => {
    if (await ensureFreshVerifiedToken() && auth.currentUser) {
      const created = await createPrivacyRequest({
        userId: auth.currentUser.uid,
        requestType,
        details,
      });
      setPrivacyRequests((prev) => [created, ...prev]);
      notify(`Solicitação LGPD registrada (${created.protocol}).`);
      return created;
    }

    const localReq: PrivacyRequestRecord = {
      id: `lgpd-local-${Date.now()}`,
      protocol: `LGPD-${String(Date.now()).slice(-6)}`,
      userId: user.username,
      requestType,
      details,
      status:
        requestType === 'exclusao' ? 'retencao_legal_aplicada' : 'recebida',
      retentionNote:
        requestType === 'exclusao'
          ? 'Como não há uma conta verificada conectada, a exclusão remove os dados salvos neste dispositivo; registros legais seguem prazos aplicáveis.'
          : 'Protocolo local salvo. Conecte sua conta verificada para sincronizar com o servidor.',
      createdAt: formatNowLabel(),
      updatedAt: formatNowLabel(),
    };
    setPrivacyRequests((prev) => [localReq, ...prev]);
    notify(`Protocolo LGPD gerado (${localReq.protocol}).`);
    return localReq;
  };

  const handleExportPersonalData = () => {
    const exportPayload = {
      exportedAt: new Date().toISOString(),
      nota: 'Exportação de dados do titular Ficha Nerd 42 (sem senhas ou tokens privados).',
      authSummary: authUser,
      profile: user,
      marketingOptIn,
      collections,
      wishlistItems,
      legalAcceptances,
      privacyRequests,
      localOrders,
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ficha-nerd-42-dados-${user.username}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Cópia dos seus dados exportada em JSON.');
  };

  const handleConfirmAccountDeletionCleanup = async (protocolNote: string) => {
    if (await ensureFreshVerifiedToken() && auth.currentUser) {
      await upsertUserAccountRecord(auth.currentUser.uid, {
        email: auth.currentUser.email || '',
        displayName: user.displayName,
        username: user.username,
        marketingOptIn: false,
        termsAcceptedVersion: CURRENT_TERMS_VERSION,
        privacyAckVersion: CURRENT_PRIVACY_VERSION,
        accountStatus: 'exclusao_solicitada',
      });
      await createPrivacyRequest({
        userId: auth.currentUser.uid,
        requestType: 'exclusao',
        details: protocolNote,
      });
    }
    localStorage.removeItem(STORAGE_KEY);
    notify('Conta encerrada e dados locais limpos com segurança.');
  };

  const handleSubmitModerationReport = async (payload: {
    targetType: ModerationTargetType;
    targetId: string;
    targetAuthorUsername: string;
    reason: ModerationReason;
    details: string;
    alsoBlockUser: boolean;
  }) => {
    if (payload.alsoBlockUser) {
      setBlockedUsernames((prev) =>
        prev.includes(payload.targetAuthorUsername)
          ? prev
          : [...prev, payload.targetAuthorUsername]
      );
    }
    if (auth.currentUser && auth.currentUser.emailVerified) {
      const saved = await createModerationReport({
        reporterId: auth.currentUser.uid,
        targetType: payload.targetType,
        targetId: payload.targetId,
        targetAuthorUsername: payload.targetAuthorUsername,
        reason: payload.reason,
        details: payload.details,
      });
      setModerationReports((prev) => [saved, ...prev]);
    } else {
      setModerationReports((prev) => [
        {
          id: `rep-local-${Date.now()}`,
          reporterId: user.username,
          targetType: payload.targetType,
          targetId: payload.targetId,
          targetAuthorUsername: payload.targetAuthorUsername,
          reason: payload.reason,
          details: payload.details,
          status: 'recebida',
          createdAt: formatNowLabel(),
        },
        ...prev,
      ]);
    }
    notify(
      payload.alsoBlockUser
        ? `Denúncia registrada e @${payload.targetAuthorUsername} bloqueado.`
        : 'Denúncia registrada para análise da moderação.'
    );
  };

  const handleSignOutGoogle = async () => {
    await signOutFirebase();
    notify('Sessão encerrada com segurança.');
  };

  const handleCreateSellerStore = async (input: {
    storeName: string;
    storeBadge: ArcadeBadgeType;
  }) => {
    if (!authUser || !authUser.emailVerified) {
      openAuthModal('login');
      throw new Error('Entre com uma conta verificada para criar sua loja fixa.');
    }
    if (sellerStore) {
      throw new Error('Sua conta já possui uma loja fixa cadastrada.');
    }
    const created = await createSellerStore({
      uid: authUser.uid,
      storeName: input.storeName,
      storeBadge: input.storeBadge,
      isAdmin: isOfficialAdmin,
    });
    setSellerStore(created);
    notify(`Loja fixa "${created.storeName}" criada com sucesso!`);
  };

  const handleSaveStoreCoupon = async (coupon: PlatformCoupon) => {
    if (!isOfficialAdmin || !authUser) {
      throw new Error('Apenas o dono da loja pode gerenciar cupons.');
    }
    if (storeCoupons.length === 0) {
      const missingDefaults = PLATFORM_COUPONS.filter((c) => c.id !== coupon.id);
      if (missingDefaults.length > 0) {
        await seedDefaultStoreCoupons(authUser.uid, missingDefaults);
      }
    }
    await upsertStoreCoupon(authUser.uid, coupon);
    notify(`Cupom ${coupon.code} salvo na loja!`);
  };

  const handleDeleteStoreCoupon = async (couponId: string) => {
    if (!isOfficialAdmin || !authUser) {
      throw new Error('Apenas o dono da loja pode excluir cupons.');
    }
    if (storeCoupons.length === 0) {
      const remainingDefaults = PLATFORM_COUPONS.filter((c) => c.id !== couponId);
      if (remainingDefaults.length > 0) {
        await seedDefaultStoreCoupons(authUser.uid, remainingDefaults);
      }
    }
    await deleteStoreCoupon(couponId);
    notify('Cupom removido da loja.');
  };

  const handleSeedDefaultCoupons = async () => {
    if (!isOfficialAdmin || !authUser) {
      throw new Error('Apenas o dono da loja pode importar cupons padrão.');
    }
    await seedDefaultStoreCoupons(authUser.uid, PLATFORM_COUPONS);
    notify('Cupons padrão importados para o banco da loja!');
  };

  const handleRegisterStoreProduct = async (input: NewStoreProductInput) => {
    if (!authUser || !authUser.emailVerified) {
      openAuthModal('login');
      throw new Error(
        'Entre com uma conta verificada antes de cadastrar produtos na loja.'
      );
    }
    if (!sellerStore) {
      throw new Error(
        'Crie primeiro a sua loja fixa na aba Vender antes de cadastrar produtos.'
      );
    }
    const lockedBadge: ArcadeBadgeType = isOfficialAdmin
      ? sellerStore.storeBadge
      : sellerStore.storeBadge === 'patrocinado'
      ? 'patrocinado'
      : 'destaque';
    const isLocalDataImage = input.image.startsWith('data:image/');
    const dbInput: NewStoreProductInput = {
      ...input,
      storeName: sellerStore.storeName,
      storeBadge: lockedBadge,
      image: isLocalDataImage ? ASSETS.mecha : input.image,
    };
    const created = await registerStoreProduct(authUser.uid, dbInput);
    if (isLocalDataImage) {
      setLocalProductImages((prev) => ({
        ...prev,
        [created.id]: input.image,
      }));
    }
    setMarketplaceProducts((prev) => [
      isLocalDataImage ? { ...created, image: input.image } : created,
      ...prev,
    ]);
    notify(`Produto "${created.title}" cadastrado na loja!`);
  };

  const handleUpdateStoreProductStock = async (
    productId: string,
    nextStock: number
  ) => {
    await updateStoreProductStock(productId, nextStock);
    setMarketplaceProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, stock: nextStock } : p))
    );
    notify(`Estoque atualizado para ${nextStock} un.`);
  };

  const handleUpdateStoreProductDetails = async (
    productId: string,
    input: UpdateStoreProductInput
  ) => {
    if (!authUser || !authUser.emailVerified) {
      openAuthModal('login');
      throw new Error(
        'Entre com uma conta verificada para editar produtos da loja.'
      );
    }
    const isLocalDataImage = input.image.startsWith('data:image/');
    const dbInput: UpdateStoreProductInput = {
      ...input,
      image: isLocalDataImage ? ASSETS.mecha : input.image,
    };
    const updated = await updateStoreProductDetails(productId, dbInput);
    if (isLocalDataImage) {
      setLocalProductImages((prev) => ({
        ...prev,
        [productId]: input.image,
      }));
    } else {
      setLocalProductImages((prev) => {
        if (!prev[productId]) return prev;
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      });
    }
    setMarketplaceProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? {
              ...p,
              ...updated,
              image: isLocalDataImage ? input.image : updated.image,
              updatedAt: 'Agora',
            }
          : p
      )
    );
    notify(`"${updated.title}" atualizado com sucesso!`);
  };

  const handleUpdateBoxPlan = (
    weight: BoxWeightTier,
    updates: Partial<BoxPlanOption>
  ) => {
    if (!isOfficialAdmin || !authUser) {
      notify('Apenas a conta oficial pode editar a Box FN42.');
      return;
    }
    const nextPlans = boxPlans.map((plan) =>
      plan.weight === weight ? { ...plan, ...updates } : plan
    );
    setBoxPlans(nextPlans);
    void saveBoxStoreConfig(authUser.uid, nextPlans).catch((err) => {
      console.error('Erro ao salvar BOX_FN42 na nuvem:', err);
    });
    notify('Configuração da Box atualizada!');
  };

  const handleResetBoxPlans = () => {
    if (!isOfficialAdmin || !authUser) {
      notify('Apenas a conta oficial pode restaurar a Box FN42.');
      return;
    }
    setBoxPlans(BOX_FN42_PLANS);
    void saveBoxStoreConfig(authUser.uid, BOX_FN42_PLANS).catch((err) => {
      console.error('Erro ao restaurar BOX_FN42 na nuvem:', err);
    });
    notify('BOX_FN42 e BIG_BOX_FN42 restauradas para o padrão.');
  };

  const handleDeleteStoreProduct = async (productId: string) => {
    await deleteStoreProduct(productId);
    setMarketplaceProducts((prev) => prev.filter((p) => p.id !== productId));
    setLocalProductImages((prev) => {
      if (!prev[productId]) return prev;
      const copy = { ...prev };
      delete copy[productId];
      return copy;
    });
    notify('Produto removido do banco da loja.');
  };

  const handleAdvanceOrderTransition = async (
    order: MarketplaceOrder,
    trackingCode?: string
  ) => {
    if (!authUser) {
      let nextShippingStatus = order.shippingStatus;
      let nextPaymentStatus = order.paymentStatus;
      let nextTrackingCode = order.trackingCode;
      let eventType: PaymentTransaction['eventType'] = 'pagamento_confirmado';
      let note = '';

      if (order.shippingStatus === 'aguardando_pagamento') {
        nextShippingStatus = 'pago';
        nextPaymentStatus = 'pago';
        eventType = 'pagamento_confirmado';
        note = `Pagamento confirmado via ${order.paymentMethod}`;
      } else if (order.shippingStatus === 'pago') {
        nextShippingStatus = 'em_separacao';
        eventType = 'separacao_estoque';
        note = `Pedido separado e embalado por ${order.storeName}`;
      } else if (order.shippingStatus === 'em_separacao') {
        nextShippingStatus = 'em_transito';
        nextTrackingCode =
          trackingCode?.trim() || `FN42BR${String(Date.now()).slice(-6)}`;
        eventType = 'despacho_frete';
        note = `Despachado via ${order.shippingCarrier} · Rastreio ${nextTrackingCode}`;
      } else if (order.shippingStatus === 'em_transito') {
        nextShippingStatus = 'entregue';
        eventType = 'entrega_concluida';
        note = `Entrega confirmada ao comprador (${order.buyerName})`;
      } else {
        return;
      }

      const updatedOrder: MarketplaceOrder = {
        ...order,
        paymentStatus: nextPaymentStatus,
        shippingStatus: nextShippingStatus,
        trackingCode: nextTrackingCode,
        updatedAt: formatNowLabel(),
      };
      const localTx: PaymentTransaction = {
        id: `tx-local-${Date.now()}`,
        orderId: order.id,
        orderCode: order.orderCode,
        buyerId: order.buyerId,
        sellerId: order.sellerId,
        storeName: order.storeName,
        eventType,
        paymentMethod: order.paymentMethod,
        paymentStatus: nextPaymentStatus,
        shippingStatus: nextShippingStatus,
        amount: order.totalAmount,
        shippingFee: order.shippingFee,
        trackingCode: nextTrackingCode,
        note,
        createdAt: formatNowLabel(),
      };
      setLocalOrders((prev) =>
        prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
      );
      setLocalTransactions((prev) => [localTx, ...prev]);
      notify(`Pedido #${updatedOrder.orderCode}: ${note}`);
      return;
    }

    const { updatedOrder, transaction } = await advanceOrderTransition(
      order,
      trackingCode
    );
    setMarketplaceOrders((prev) =>
      prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
    );
    setPaymentTransactions((prev) => [transaction, ...prev]);
    notify(`Pedido #${updatedOrder.orderCode}: ${transaction.note}`);
  };

  const handleCancelOrRefundOrder = async (
    order: MarketplaceOrder,
    action: 'cancelar' | 'reembolsar'
  ) => {
    if (!authUser) {
      const nextShippingStatus =
        action === 'cancelar' ? 'cancelado' : 'reembolsado';
      const nextPaymentStatus =
        action === 'reembolsar' || order.paymentStatus === 'pago'
          ? 'estornado'
          : order.paymentStatus;
      const eventType =
        action === 'cancelar' ? 'pedido_cancelado' : 'reembolso_solicitado';
      const note =
        action === 'cancelar'
          ? `Pedido cancelado${
              nextPaymentStatus === 'estornado'
                ? ' com estorno automático'
                : ''
            }`
          : `Reembolso aprovado e valor estornado via ${order.paymentMethod}`;

      const updatedOrder: MarketplaceOrder = {
        ...order,
        paymentStatus: nextPaymentStatus,
        shippingStatus: nextShippingStatus,
        updatedAt: formatNowLabel(),
      };
      const localTx: PaymentTransaction = {
        id: `tx-local-${Date.now()}`,
        orderId: order.id,
        orderCode: order.orderCode,
        buyerId: order.buyerId,
        sellerId: order.sellerId,
        storeName: order.storeName,
        eventType,
        paymentMethod: order.paymentMethod,
        paymentStatus: nextPaymentStatus,
        shippingStatus: nextShippingStatus,
        amount: order.totalAmount,
        shippingFee: order.shippingFee,
        trackingCode: order.trackingCode,
        note,
        createdAt: formatNowLabel(),
      };
      setLocalOrders((prev) =>
        prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
      );
      setLocalTransactions((prev) => [localTx, ...prev]);
      notify(`Pedido #${updatedOrder.orderCode}: ${note}`);
      return;
    }

    try {
      const { updatedOrder, transaction } =
        await cancelOrRefundOrderTransition(order, action);
      setMarketplaceOrders((prev) =>
        prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
      );
      setPaymentTransactions((prev) => [transaction, ...prev]);
      notify(`Pedido #${updatedOrder.orderCode}: ${transaction.note}`);
    } catch (err) {
      notify(
        err instanceof Error
          ? err.message
          : 'Não foi possível atualizar o pedido.'
      );
    }
  };

  const handleCheckoutCart = async (checkout: CheckoutPayload) => {
    const snapshotItems = [...cartItems];
    const coinsSpent = useCoinsDiscount && user.coins >= 100 ? 100 : 0;
    setCartItems([]);
    setUseCoinsDiscount(false);
    setSelectedCouponCode(null);
    setUser((prev) => ({
      ...prev,
      coins: Math.max(0, prev.coins - coinsSpent) + 25,
    }));
    grantXp(30);

    if (authUser && snapshotItems.length > 0) {
      try {
        const { order, transaction } = await createOrderAndTransaction({
          buyerId: authUser.uid,
          buyerName: authUser.displayName || user.displayName,
          items: snapshotItems,
          checkout,
          sellerIdResolver: (item) => {
            const matched = marketplaceProducts.find((p) => p.id === item.id);
            return matched ? matched.sellerId : 'loja_parceira_fn42';
          },
        });
        setMarketplaceOrders((prev) => [order, ...prev]);
        setPaymentTransactions((prev) => [transaction, ...prev]);
        notify(
          `Pedido #${order.orderCode} salvo no banco (+30 XP e +25 Moedas FN42)!`
        );
        return;
      } catch (err) {
        console.error('Erro ao salvar pedido no Firestore:', err);
      }
    }

    if (snapshotItems.length > 0) {
      const orderId = `ord_local_${Date.now()}`;
      const orderCode = `FN42-${String(Date.now()).slice(-6)}`;
      const primaryItem = snapshotItems[0];
      const localOrder: MarketplaceOrder = {
        id: orderId,
        orderCode,
        buyerId: user.username,
        buyerName: user.displayName,
        sellerId: 'loja_parceira_fn42',
        storeName: primaryItem?.storeName || 'Loja Parceira FN42',
        itemCount: snapshotItems.reduce((sum, i) => sum + i.quantity, 0),
        itemsSummary: snapshotItems
          .map((i) => `${i.quantity}x ${i.title}`)
          .join(', '),
        primaryProductId: primaryItem?.id || 'offer_default',
        subtotal: Number(checkout.subtotal.toFixed(2)),
        discountAmount: Number(checkout.discountAmount.toFixed(2)),
        shippingFee: Number(checkout.shippingFee.toFixed(2)),
        totalAmount: Number(checkout.totalAmount.toFixed(2)),
        couponCode: checkout.couponCode,
        paymentMethod: checkout.paymentMethod,
        paymentStatus: 'aguardando_pagamento',
        shippingCarrier: checkout.shippingCarrier,
        shippingStatus: 'aguardando_pagamento',
        trackingCode: '',
        createdAt: formatNowLabel(),
        updatedAt: formatNowLabel(),
      };
      const localTx: PaymentTransaction = {
        id: `${orderId}_criacao_pedido`,
        orderId,
        orderCode,
        buyerId: user.username,
        sellerId: 'loja_parceira_fn42',
        storeName: localOrder.storeName,
        eventType: 'criacao_pedido',
        paymentMethod: checkout.paymentMethod,
        paymentStatus: 'aguardando_pagamento',
        shippingStatus: 'aguardando_pagamento',
        amount: localOrder.totalAmount,
        shippingFee: localOrder.shippingFee,
        trackingCode: '',
        note: `Pedido criado via ${checkout.paymentMethod} · ${checkout.shippingCarrier}`,
        createdAt: formatNowLabel(),
      };
      setLocalOrders((prev) => [localOrder, ...prev]);
      setLocalTransactions((prev) => [localTx, ...prev]);
    }

    notify(
      'Pedido registrado no Histórico da Loja (+30 XP e +25 Moedas FN42)!'
    );
  };

  const handleExchangeXpForCoins = () => {
    if (user.xp < 40) {
      notify('Você precisa de pelo menos 40 XP para trocar por Moedas FN42.');
      return;
    }
    setUser((prev) => ({
      ...prev,
      xp: prev.xp - 40,
      coins: prev.coins + 80,
    }));
    notify('40 XP trocados por +80 Moedas FN42!');
  };

  const handleUnlockCouponWithXp = (coupon: PlatformCoupon) => {
    if (user.unlockedCouponIds.includes(coupon.id)) return;
    if (user.xp < coupon.xpCost) {
      notify(`Faltam ${coupon.xpCost - user.xp} XP para liberar ${coupon.code}.`);
      return;
    }
    setUser((prev) => ({
      ...prev,
      xp: prev.xp - coupon.xpCost,
      unlockedCouponIds: [...prev.unlockedCouponIds, coupon.id],
    }));
    setSelectedCouponCode(coupon.code);
    notify(`Cupom ${coupon.code} liberado e aplicado com XP!`);
  };

  const handleUnlockCouponWithCoins = (coupon: PlatformCoupon) => {
    if (user.unlockedCouponIds.includes(coupon.id)) return;
    if (user.coins < coupon.coinsCost) {
      notify(
        `Faltam ${coupon.coinsCost - user.coins} Moedas FN42 para liberar ${coupon.code}.`
      );
      return;
    }
    setUser((prev) => ({
      ...prev,
      coins: prev.coins - coupon.coinsCost,
      unlockedCouponIds: [...prev.unlockedCouponIds, coupon.id],
    }));
    setSelectedCouponCode(coupon.code);
    notify(`Cupom ${coupon.code} liberado com Moedas FN42!`);
  };

  const handleClaimHolidayCoupon = (coupon: PlatformCoupon) => {
    const reqLevel = coupon.requiredLevel ?? 2;
    const reqXp = coupon.requiredXp ?? 180;
    const meetsGate = user.level >= reqLevel || user.xp >= reqXp;
    if (!meetsGate) {
      notify(
        `Meta da campanha: alcance Nível ${reqLevel} ou ${reqXp} XP para resgatar.`
      );
      return;
    }
    if (!user.unlockedCouponIds.includes(coupon.id)) {
      setUser((prev) => ({
        ...prev,
        unlockedCouponIds: [...prev.unlockedCouponIds, coupon.id],
      }));
    }
    setSelectedCouponCode(coupon.code);
    notify(`Cupom ${coupon.code} (${coupon.title}) resgatado!`);
  };

  const handleQuickAddCaixaBox = () => {
    const natalBox =
      dynamicStoreOffers.find((o) => o.id === 'offer-box-natal') ||
      STORE_OFFERS.find((o) => o.id === 'offer-box-natal');
    if (natalBox) {
      handleAddToCart(natalBox);
    }
  };

  const handleLiveHeartBoost = () => {
    grantXp(5);
    setUser((prev) => ({ ...prev, coins: prev.coins + 10 }));
    notify('Reação na live: +5 XP e +10 Moedas FN42!');
  };

  const handleCreateLiveStream = (input: CreateLiveStreamInput) => {
    const isLocalCover = input.coverImage.startsWith('data:image/');
    if (isCloudConnected && authUser) {
      void createLiveStreamDoc({
        hostId: authUser.uid,
        user,
        badge: effectiveBadge,
        formatType: input.formatType,
        title: input.title,
        durationLabel: input.durationLabel,
        couponCode: input.couponCode,
        coverImage: isLocalCover ? ASSETS.mecha : input.coverImage,
        products: input.products,
      })
        .then((streamId) => {
          if (isLocalCover) {
            setLocalFeedImages((prev) => ({
              ...prev,
              [streamId]: input.coverImage,
            }));
          }
          grantXp(15);
          notify(
            input.formatType === 'live'
              ? `Live "${input.title}" iniciada na nuvem (+15 XP)!`
              : `Reel "${input.title}" publicado na nuvem (+15 XP)!`
          );
        })
        .catch((err) => {
          console.error('Erro ao criar Live/Reel na nuvem:', err);
          notify('Não foi possível iniciar a transmissão agora.');
        });
      return;
    }

    const newStream: LiveShoppingStream = {
      id: `stream-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      formatType: input.formatType,
      durationLabel: input.durationLabel,
      hostUsername: user.username,
      hostDisplayName: user.displayName,
      hostInitials: user.initials,
      hostBadge: user.badge,
      title: input.title,
      viewersCount: 1,
      couponCode: input.couponCode,
      coverImage: input.coverImage,
      products: input.products,
      chatMessages: [
        {
          id: `welcome-${Date.now()}`,
          user: user.username,
          text:
            input.formatType === 'live'
              ? `Live iniciada! Confira os itens na sacolinha e use o cupom ${input.couponCode}.`
              : `Reel publicado! Veja os produtos marcados na sacolinha.`,
        },
      ],
    };
    setLiveStreams((prev) => [newStream, ...prev]);
    grantXp(15);
    notify(
      input.formatType === 'live'
        ? `Live "${input.title}" iniciada (+15 XP)!`
        : `Reel "${input.title}" publicado (+15 XP)!`
    );
  };

  const handleDeleteLiveStream = (streamId: string) => {
    if (isCloudConnected && authUser) {
      const target = cloudLiveStreams.find((s) => s.id === streamId);
      if (target && target.hostId !== authUser.uid && !isOfficialAdmin) {
        notify('Apenas quem iniciou esta transmissão pode encerrá-la.');
        return;
      }
      void deleteLiveStreamDoc(streamId)
        .then(() => {
          notify('Transmissão / Reel encerrado na nuvem.');
        })
        .catch((err) => {
          console.error('Erro ao encerrar live na nuvem:', err);
          notify('Não foi possível encerrar a transmissão.');
        });
      return;
    }

    setLiveStreams((prev) => prev.filter((s) => s.id !== streamId));
    notify('Transmissão / Reel encerrado.');
  };

  const handleSendLiveChat = (streamId: string, text: string) => {
    const cleanText = text.trim();
    if (!cleanText) return;
    if (isCloudConnected && authUser) {
      void sendLiveChatMessageDoc({
        streamId,
        authorId: authUser.uid,
        authorUsername: user.username,
        text: cleanText,
      }).catch((err) =>
        console.error('Erro ao enviar mensagem no chat da live:', err)
      );
      return;
    }

    setLiveStreams((prev) =>
      prev.map((s) =>
        s.id === streamId
          ? {
              ...s,
              chatMessages: [
                ...s.chatMessages,
                {
                  id: `lcm-${Date.now()}`,
                  user: user.username,
                  text: cleanText,
                },
              ],
            }
          : s
      )
    );
  };

  const handleAddLiveProductToCart = (
    product: LiveProduct,
    storeName: string
  ) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          title: product.title,
          storeName,
          category: product.category,
          price: product.price,
          quantity: 1,
          image: product.image,
        },
      ];
    });
    notify(`"${product.title}" da Live adicionado ao carrinho!`);
  };

  const handleSaveLiveProductToWishlist = (
    product: LiveProduct,
    storeName: string,
    collectionId: string
  ) => {
    const existing = wishlistItems.find((w) => w.title === product.title);
    if (existing) {
      setWishlistItems((prev) => prev.filter((w) => w.id !== existing.id));
      if (isCloudConnected) {
        void deleteUserWishlistDoc(existing.id).catch((err) =>
          console.error('Erro ao remover item da Live da wishlist:', err)
        );
      }
      notify(`"${product.title}" removido da wishlist.`);
      return;
    }
    const targetCol = ensureTargetCollection(collectionId, product.category);
    const newItem: WishlistItem = {
      id: `wish-${Date.now()}`,
      sourceStoreId: product.id,
      collectionId: targetCol.id,
      title: product.title,
      authorOrStore: `Live · ${storeName}`,
      category: product.category,
      price: product.price,
      oldPrice: product.oldPrice,
      priority: 'alta',
      notes: 'Visto na Live do Bazar Ficha Nerd',
      image: product.image,
      likedAt: 'Ao vivo',
    };
    setWishlistItems((prev) => [newItem, ...prev]);
    if (isCloudConnected && authUser) {
      void createUserWishlistDoc(authUser.uid, newItem).catch((err) =>
        console.error('Erro ao salvar item da Live na wishlist:', err)
      );
    }
    grantXp(12);
    notify(`"${product.title}" salvo em "${targetCol.name}" (+12 XP)!`);
  };

  const totalCartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  const combinedProductReviews = (() => {
    const map = new Map<string, ProductReview>();
    for (const rev of [
      ...firestoreProductReviews,
      ...localProductReviews,
      ...INITIAL_PRODUCT_REVIEWS,
    ]) {
      if (!deletedReviewIds.includes(rev.id) && !map.has(rev.id)) {
        map.set(rev.id, rev);
      }
    }
    return Array.from(map.values());
  })();

  const boxLevePlan =
    boxPlans.find((p) => p.weight === 'leve') || boxPlans[0];
  const boxPesadaPlan =
    boxPlans.find((p) => p.weight === 'pesada') || boxPlans[1];
  const dynamicStoreOffers = STORE_OFFERS.map((offer) =>
    offer.id === 'offer-box-natal'
      ? {
          ...offer,
          title: `${boxLevePlan.title} & ${boxPesadaPlan.title} (Oficial)`,
          price: boxPesadaPlan.monthlyPrice,
          image: boxPesadaPlan.image,
        }
      : offer
  );
  const resolvedCoupons: PlatformCoupon[] =
    storeCoupons.length > 0 ? storeCoupons : PLATFORM_COUPONS;
  const activeCoupons: PlatformCoupon[] = resolvedCoupons.filter(
    (c) => c.active !== false
  );

  const resolvedMarketplaceProducts = marketplaceProducts.map((p) =>
    localProductImages[p.id] ? { ...p, image: localProductImages[p.id] } : p
  );
  const availablePinProducts: FeedPinProductOption[] = [
    ...dynamicStoreOffers.map((o) => ({
      id: o.id,
      title: o.title,
      price: o.price,
      storeName: o.storeName,
      category: o.category,
      image: o.image,
    })),
    ...resolvedMarketplaceProducts.map((p) => ({
      id: p.id,
      title: p.title,
      price: p.price,
      storeName: p.storeName,
      category: p.category,
      image: p.image,
    })),
  ];
  const availableLiveProducts = [
    ...dynamicStoreOffers.map((o) => ({
      id: o.id,
      title: o.title,
      price: o.price,
      oldPrice: o.oldPrice,
      category: o.category,
      image: o.image,
    })),
    ...resolvedMarketplaceProducts.map((p) => ({
      id: p.id,
      title: p.title,
      price: p.price,
      oldPrice: p.oldPrice,
      category: p.category,
      image: p.image,
    })),
  ];

  const resolvedCreators: CreatorProfile[] = isCloudConnected
    ? cloudProfiles
        .filter((p) => p.userId !== authUser?.uid)
        .map((p) => ({
          id: p.userId,
          username: p.username,
          displayName: p.displayName,
          initials: p.initials,
          badge: p.badge,
          roleLabel: p.title || p.accountType || 'Colecionador',
          bio: p.bio,
          followersCount: p.followersCount,
          following: followedUsernames.includes(p.username),
          publicItemsCount: p.boxNerdSlots.filter(Boolean).length,
        }))
    : creators;

  const resolvedFandomGroups: FandomGroup[] = isCloudConnected
    ? cloudFandomGroups.map((g) => {
        const linkedCol = collections.find((c) => c.fandomGroupId === g.id);
        return {
          id: g.id,
          title: g.title,
          membersCount: g.membersCount,
          description: g.description,
          category: g.category,
          iconImage: localFeedImages[g.id] || g.iconImage,
          linkedCollectionId: linkedCol?.id,
          linkedCollectionName: linkedCol?.name,
          wishlistRefLabel: linkedCol ? `Wishlist: ${linkedCol.name}` : undefined,
          joined: joinedGroupIds.includes(g.id),
          ownerUsername: g.ownerUsername,
          badge: g.badge,
        };
      })
    : fandomGroups;

  const resolvedFandomGroupPosts: FandomGroupPost[] = isCloudConnected
    ? cloudFandomGroupPosts.map((gp) => ({
        ...gp,
        photoUrl: localFeedImages[gp.id] || gp.photoUrl,
        liked: likedGroupPostIds.includes(gp.id),
        comments: cloudFandomGroupComments[gp.id] || [],
        poll: gp.poll
          ? {
              ...gp.poll,
              votedOptionId: votedPollChoices[gp.id],
            }
          : undefined,
      }))
    : fandomGroupPosts;

  const resolvedLiveStreams: LiveShoppingStream[] = isCloudConnected
    ? cloudLiveStreams.map((s) => {
        const matchedProducts: LiveProduct[] = s.productIds
          .map((pid): LiveProduct | null => {
            const found = availableLiveProducts.find((ap) => ap.id === pid);
            if (!found) return null;
            return {
              id: found.id,
              title: found.title,
              price: found.price,
              ...(found.oldPrice !== undefined ? { oldPrice: found.oldPrice } : {}),
              stockLeft: 10,
              category: found.category,
              image: found.image,
            };
          })
          .filter((x): x is LiveProduct => Boolean(x));
        const products =
          matchedProducts.length > 0
            ? matchedProducts
            : s.featuredProduct
            ? [s.featuredProduct]
            : [];
        const cloudChat = (cloudLiveChat[s.id] || []).map((m) => ({
          id: m.id,
          user: m.user,
          text: m.text,
        }));
        return {
          id: s.id,
          formatType: s.formatType,
          durationLabel: s.durationLabel,
          hostUsername: s.hostUsername,
          hostDisplayName: s.hostDisplayName,
          hostInitials: s.hostInitials,
          hostBadge: s.hostBadge,
          title: s.title,
          viewersCount: s.viewersCount,
          couponCode: s.couponCode,
          coverImage: localFeedImages[s.id] || s.coverImage,
          products,
          chatMessages:
            cloudChat.length > 0
              ? cloudChat
              : [
                  {
                    id: `welcome-${s.id}`,
                    user: s.hostUsername,
                    text:
                      s.formatType === 'live'
                        ? `Live iniciada! Confira os itens na sacolinha e use o cupom ${s.couponCode}.`
                        : `Reel publicado! Veja os produtos marcados na sacolinha.`,
                  },
                ],
        };
      })
    : liveStreams;

  const activeDirectMessages: DirectMessage[] = isCloudConnected
    ? cloudDirectMessages
    : directMessages;

  const baseFeedPosts: FeedPost[] = (isCloudConnected
    ? cloudFeedPosts.map((p) => ({
        ...p,
        image: localFeedImages[p.id] || p.image,
        comments: cloudFeedComments[p.id] || [],
      }))
    : posts
  ).filter((p) => !blockedUsernames.includes(p.authorUsername));

  const filteredBySortMode: FeedPost[] =
    feedSortMode === 'seguindo'
      ? baseFeedPosts.filter(
          (p) =>
            p.authorUsername === user.username ||
            followedUsernames.includes(p.authorUsername)
        )
      : baseFeedPosts;

  const rankedFeedEntries =
    feedSortMode === 'para_voce'
      ? rankFeedPosts({
          posts: filteredBySortMode,
          catalog: fullCatalog,
          boxNerdSlots,
          wishlistItems,
          followedUsernames,
          joinedGroups: resolvedFandomGroups,
          orders: isCloudConnected ? marketplaceOrders : localOrders,
          currentUsername: user.username,
        })
      : filteredBySortMode.map((post) => ({
          post,
          score: 0,
          reasonBadge: undefined,
        }));

  const visibleFeedPosts: FeedPost[] = rankedFeedEntries.map((r) => r.post);
  const recommendationReasons: Record<string, string> = {};
  for (const entry of rankedFeedEntries) {
    if (entry.reasonBadge) {
      recommendationReasons[entry.post.id] = entry.reasonBadge;
    }
  }

  const visibleGroupPosts = resolvedFandomGroupPosts.filter(
    (p) => !blockedUsernames.includes(p.authorUsername)
  );

  return (
    <div className="min-h-screen flex bg-[#F5F6F8] text-[#111215]">
      <Sidebar
        activeSection={activeSection}
        fandomsFilter={fandomsFilter}
        onNavigate={handleNavigateSection}
        onOpenMyFandoms={handleOpenMyFandoms}
        onOpenMyCoupons={() => setShowCouponWalletModal(true)}
        onOpenCouponsAdmin={() => {
          setRequestedStoreTab('cupons');
          setActiveSection('lojas');
        }}
        onOpenAccountSettings={() => {
          setAccountSettingsInitialSection('dados');
          setShowAccountSettingsModal(true);
        }}
        onOpenLegalDocs={() => setLegalDocModalId('termos_uso')}
        wishlistCount={wishlistItems.length}
        joinedFandomsCount={
          resolvedFandomGroups.filter(
            (g) => g.joined || collections.some((c) => c.fandomGroupId === g.id)
          ).length
        }
        activeCouponsCount={activeCoupons.length}
        isOfficialOwner={isOfficialAdmin}
        cartCount={totalCartCount}
        user={user}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          onNavigate={handleNavigateSection}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          isSidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
          authUser={authUser}
          user={user}
          onOpenAuthModal={() => openAuthModal('login')}
          onOpenAccountSettings={() => {
            setAccountSettingsInitialSection('dados');
            setShowAccountSettingsModal(true);
          }}
        />

        <main className="flex-1 pb-12">
          {activeSection === 'feed' && (
            <FeedView
              user={user}
              posts={visibleFeedPosts}
              feedSortMode={feedSortMode}
              onChangeFeedSortMode={setFeedSortMode}
              recommendationReasons={recommendationReasons}
              isCloudConnected={isCloudConnected}
              trashedPosts={trashedFeedPosts}
              creators={resolvedCreators}
              collections={collections}
              wishlistItems={wishlistItems}
              notifications={notifications}
              directMessages={activeDirectMessages}
              coupons={activeCoupons}
              availablePinProducts={availablePinProducts}
              searchQuery={searchQuery}
              onToggleLikeWishlist={handleToggleLikeWishlist}
              onUpdateWishlistEntry={handleUpdateWishlistByPostId}
              onAddComment={handleAddComment}
              onCreatePost={handleCreatePost}
              onOpenPinnedProduct={(productId) => {
                setRequestedStoreProductId(productId);
                setActiveSection('lojas');
              }}
              onMovePostToTrash={handleMovePostToTrash}
              onRestoreTrashedPost={handleRestoreTrashedPost}
              onPermanentDeleteTrashedPost={handlePermanentDeleteTrashedPost}
              onMarkNotificationRead={handleMarkNotificationRead}
              onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
              onSendDirectMessage={handleSendDirectMessage}
              onOpenCouponWallet={() => setShowCouponWalletModal(true)}
              onNavigate={handleNavigateSection}
              onOpenCurtidasPerfil={() => openPerfilTab('curtidas')}
              onOpenUserProfile={handleOpenUserProfile}
              onOpenReportPost={(post) =>
                setReportTarget({
                  targetType: 'post_feed',
                  targetId: post.id,
                  targetAuthorUsername: post.authorUsername,
                  targetPreview: post.itemTitle || post.content,
                })
              }
            />
          )}

          {activeSection === 'lives' && (
            <LivesReelsView
              streams={resolvedLiveStreams}
              availableProducts={availableLiveProducts}
              coupons={activeCoupons}
              collections={collections}
              wishlistItems={wishlistItems}
              user={user}
              selectedCouponCode={selectedCouponCode}
              searchQuery={searchQuery}
              openComposerInitially={openLiveCreatorOnEnter}
              onComposerOpened={() => setOpenLiveCreatorOnEnter(false)}
              onCreateStream={handleCreateLiveStream}
              onDeleteStream={handleDeleteLiveStream}
              onSendLiveChat={handleSendLiveChat}
              onAddLiveProductToCart={handleAddLiveProductToCart}
              onSaveLiveProductToWishlist={handleSaveLiveProductToWishlist}
              onLiveHeartBoost={handleLiveHeartBoost}
              onOpenCouponWallet={() => setShowCouponWalletModal(true)}
              onNavigate={handleNavigateSection}
              onOpenUserProfile={handleOpenUserProfile}
            />
          )}

          {activeSection === 'entretenimento' && (
            <EntretenimentoView
              catalog={fullCatalog}
              slots={boxNerdSlots}
              collections={collections}
              wishlistItems={wishlistItems}
              userLevel={user.level}
              searchQuery={searchQuery}
              onEquipSlot={handleEquipBoxNerdSlot}
              onRemoveSlot={handleRemoveBoxNerdSlot}
              onClearSlots={handleClearBoxNerdSlots}
              onSaveBoxNerd={handleSaveBoxNerd}
              onSaveToWishlist={handleSaveEntertainmentToWishlist}
              onUpdateCatalogItem={handleUpdateCatalogItem}
              onDeleteCatalogItem={handleDeleteCatalogItem}
              onOpenCreateModal={() => {
                setNewCollectionFandomId(null);
                setNewCollectionInitialCreateGroup(false);
                setShowNewCollectionModal(true);
              }}
              onOpenCurtidasPerfil={() => openPerfilTab('curtidas')}
              onOpenFandomPartner={(fandomLabel) => {
                setHighlightedFandom(fandomLabel);
                setActiveSection('fandoms');
              }}
              onOpenUserProfile={handleOpenUserProfile}
            />
          )}

          {activeSection === 'fandoms' && (
            <FandomsView
              user={user}
              creators={resolvedCreators}
              posts={baseFeedPosts}
              fandomGroups={resolvedFandomGroups}
              groupPosts={visibleGroupPosts}
              collections={collections}
              wishlistItems={wishlistItems}
              currentUsername={user.username}
              followedYoutuberIds={user.followedYoutuberIds || []}
              highlightedFandom={highlightedFandom}
              requestedGroupId={requestedFandomGroupId}
              onClearRequestedGroup={() => setRequestedFandomGroupId(null)}
              fandomsFilter={fandomsFilter}
              onChangeFandomsFilter={setFandomsFilter}
              onToggleFollow={handleToggleFollow}
              onToggleFollowYoutuber={handleToggleFollowYoutuber}
              onToggleJoinFandomGroup={handleToggleJoinFandomGroup}
              onCreateGroupPost={handleCreateGroupPost}
              onToggleLikeGroupPost={handleToggleLikeGroupPost}
              onVoteGroupPoll={handleVoteGroupPoll}
              onAddGroupComment={handleAddGroupComment}
              onOpenLinkedCollection={(colId) => {
                setActiveCollectionId(colId);
                setActiveSection('entretenimento');
              }}
              onUnlinkCollectionFromFandom={handleUnlinkCollectionFromFandom}
              onLinkCollectionToFandom={handleLinkCollectionToFandom}
              onDeleteCollection={handleDeleteCollection}
              onDeleteFandomGroup={handleDeleteFandomGroup}
              onOpenNewCollection={(groupId) => {
                setNewCollectionFandomId(groupId || null);
                setNewCollectionInitialCreateGroup(false);
                setShowNewCollectionModal(true);
              }}
              onOpenCreateGroup={() => setShowCreateFandomGroupModal(true)}
              onInspectPosts={() => setActiveSection('feed')}
              onOpenLojas={() => setActiveSection('lojas')}
              onOpenUserProfile={handleOpenUserProfile}
              onOpenReportGroupPost={(post) =>
                setReportTarget({
                  targetType: 'post_grupo',
                  targetId: post.id,
                  targetAuthorUsername: post.authorUsername,
                  targetPreview: post.content,
                })
              }
            />
          )}

          {activeSection === 'lojas' && (
              <LojasView
                offers={dynamicStoreOffers}
                boxPlans={boxPlans}
                coupons={resolvedCoupons}
                activeCouponCode={selectedCouponCode}
                marketplaceProducts={resolvedMarketplaceProducts}
                orders={authUser?.emailVerified ? marketplaceOrders : localOrders}
                transactions={
                  authUser?.emailVerified ? paymentTransactions : localTransactions
                }
                reviews={combinedProductReviews}
                collections={collections}
                wishlistItems={wishlistItems}
                cartItems={cartItems}
                user={user}
                authUser={authUser}
                sellerStore={sellerStore}
                requestedProductId={requestedStoreProductId}
                onClearRequestedProduct={() => setRequestedStoreProductId(null)}
                requestedStoreTab={requestedStoreTab}
                onClearRequestedStoreTab={() => setRequestedStoreTab(null)}
                isSyncingDb={isSyncingDb}
                searchQuery={searchQuery}
                onSaveOfferToWishlist={handleSaveOfferToWishlist}
                onAddToCart={handleAddToCart}
                onAddConfiguredBoxToCart={handleAddConfiguredBoxToCart}
                onUpdateBoxPlan={handleUpdateBoxPlan}
                onResetBoxPlans={handleResetBoxPlans}
                onCreateSellerStore={handleCreateSellerStore}
                onSaveCoupon={handleSaveStoreCoupon}
                onDeleteCoupon={handleDeleteStoreCoupon}
                onSeedDefaultCoupons={handleSeedDefaultCoupons}
                onOpenCouponWallet={() => setShowCouponWalletModal(true)}
                onGoToColecoes={() => openPerfilTab('curtidas')}
                onGoToCarrinho={() => setActiveSection('carrinho')}
                onSignInGoogle={() => openAuthModal('login')}
                onSignOutGoogle={handleSignOutGoogle}
                onRefreshDb={() => refreshMarketplaceDb(authUser?.uid)}
                onRegisterProduct={handleRegisterStoreProduct}
                onUpdateProduct={handleUpdateStoreProductDetails}
                onUpdateProductStock={handleUpdateStoreProductStock}
                onDeleteProduct={handleDeleteStoreProduct}
                onAdvanceOrder={handleAdvanceOrderTransition}
                onCancelOrRefundOrder={handleCancelOrRefundOrder}
                onSubmitReview={handleSubmitProductReview}
                onDeleteReview={handleDeleteProductReview}
                onReportProduct={(offer: ProductDetailOffer) =>
                  setReportTarget({
                    targetType: 'produto_loja',
                    targetId: offer.id,
                    targetAuthorUsername: offer.storeName,
                    targetPreview: offer.title,
                  })
                }
              />
          )}

          {activeSection === 'carrinho' && (
            <CarrinhoView
              items={cartItems}
              user={user}
              coupons={activeCoupons}
              selectedCouponCode={selectedCouponCode}
              onSelectCoupon={setSelectedCouponCode}
              useCoinsDiscount={useCoinsDiscount}
              onToggleCoinsDiscount={() => setUseCoinsDiscount((v) => !v)}
              onOpenCouponWallet={() => setShowCouponWalletModal(true)}
              onQuickAddCaixaBox={handleQuickAddCaixaBox}
              onUpdateQuantity={handleUpdateCartQuantity}
              onRemoveItem={handleRemoveCartItem}
              onCheckout={handleCheckoutCart}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'perfil' && (
            <PerfilView
              user={user}
              visitedUsername={visitedUsername}
              cloudProfiles={cloudProfiles}
              initialTab={profileInitialTab}
              collections={collections}
              wishlistItems={wishlistItems}
              posts={baseFeedPosts}
              historyEntries={socialHistory}
              trashedWishlistItems={trashedWishlistItems}
              trashedFeedPosts={trashedFeedPosts}
              creators={resolvedCreators}
              followedYoutuberIds={user.followedYoutuberIds || []}
              catalog={fullCatalog}
              boxNerdSlots={boxNerdSlots}
              boxInterestLikes={boxInterestLikes}
              showcaseLikes={showcaseLikes}
              joinedFandomGroupsCount={
                resolvedFandomGroups.filter((g) => g.joined).length
              }
              myGroupPostsCount={
                visibleGroupPosts.filter(
                  (gp) => gp.authorUsername === user.username
                ).length
              }
              myOrdersCount={
                (authUser?.emailVerified ? marketplaceOrders : localOrders)
                  .length
              }
              myReviewsCount={
                combinedProductReviews.filter(
                  (r) =>
                    r.authorUsername === user.username ||
                    (authUser && r.authorId === authUser.uid)
                ).length
              }
              onToggleBoxInterestLike={handleToggleBoxInterestLike}
              onToggleShowcaseLike={handleToggleShowcaseLike}
              onSaveEntertainmentToWishlist={handleSaveEntertainmentToWishlist}
              onUpdateWishlistItem={handleUpdateWishlistItem}
              onDeleteWishlistItem={handleDeleteWishlistItem}
              onRestoreTrashedItem={handleRestoreTrashedItem}
              onPermanentDeleteTrashedItem={handlePermanentDeleteTrashedItem}
              onRestoreTrashedPost={handleRestoreTrashedPost}
              onPermanentDeleteTrashedPost={handlePermanentDeleteTrashedPost}
              onEmptySocialTrash={handleEmptySocialTrash}
              onOpenFandomPartner={(fandomLabel) => {
                setHighlightedFandom(fandomLabel);
                setActiveSection('fandoms');
              }}
              onToggleFollowCreator={handleToggleFollow}
              onToggleFollowYoutuber={handleToggleFollowYoutuber}
              onToggleVisibility={() =>
                setUser((prev) => ({
                  ...prev,
                  visibility:
                    prev.visibility === 'Público' ? 'Amigos' : 'Público',
                }))
              }
              onChangeCover={(coverUrl) =>
                setUser((prev) => ({ ...prev, coverImage: coverUrl }))
              }
              onOpenEditProfile={() => setShowEditProfileModal(true)}
              onOpenAccountSettings={() => {
                setAccountSettingsInitialSection('dados');
                setShowAccountSettingsModal(true);
              }}
              onOpenReportProfile={(targetUsername, displayName) =>
                setReportTarget({
                  targetType: 'perfil',
                  targetId: targetUsername,
                  targetAuthorUsername: targetUsername,
                  targetPreview: `Perfil de ${displayName} (@${targetUsername})`,
                })
              }
              onOpenCouponWallet={() => setShowCouponWalletModal(true)}
              onReturnToOwnProfile={() => setVisitedUsername(null)}
              onOpenUserProfile={handleOpenUserProfile}
              onNavigate={handleNavigateSection}
              onStartLiveReels={() => {
                setOpenLiveCreatorOnEnter(true);
                setActiveSection('lives');
              }}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      {showNewCollectionModal && (
        <NewCollectionModal
          collections={collections}
          fandomGroups={resolvedFandomGroups}
          initialFandomGroupId={newCollectionFandomId}
          initialCreateGroup={newCollectionInitialCreateGroup}
          onClose={() => {
            setShowNewCollectionModal(false);
            setNewCollectionFandomId(null);
            setNewCollectionInitialCreateGroup(false);
          }}
          onSelectExistingCollection={(colId) => {
            setActiveCollectionId(colId);
            setActiveSection('entretenimento');
          }}
          onCreate={handleCreateCollection}
        />
      )}

      {showCreateFandomGroupModal && (
        <CreateFandomGroupModal
          fandomGroups={resolvedFandomGroups}
          collections={collections}
          currentUsername={user.username}
          onClose={() => setShowCreateFandomGroupModal(false)}
          onJoinExistingGroup={handleJoinAndOpenExistingGroup}
          onCreateGroup={handleCreateFandomGroupOnly}
        />
      )}

      {showEditProfileModal && (
        <EditProfileModal
          user={user}
          onClose={() => setShowEditProfileModal(false)}
          onSave={(updates) => {
            setUser((prev) => ({ ...prev, ...updates }));
            notify('Perfil atualizado.');
          }}
        />
      )}

      {showCouponWalletModal && (
        <CouponPickerModal
          user={user}
          coupons={activeCoupons}
          selectedCouponCode={selectedCouponCode}
          onSelectCoupon={(code) => {
            setSelectedCouponCode(code);
            if (code) notify(`Cupom ${code} selecionado!`);
          }}
          onExchangeXpForCoins={handleExchangeXpForCoins}
          onUnlockCouponWithXp={handleUnlockCouponWithXp}
          onUnlockCouponWithCoins={handleUnlockCouponWithCoins}
          onClaimHolidayCoupon={handleClaimHolidayCoupon}
          isOfficialOwner={isOfficialAdmin}
          onOpenCouponsAdmin={() => {
            setRequestedStoreTab('cupons');
            setActiveSection('lojas');
          }}
          onClose={() => setShowCouponWalletModal(false)}
        />
      )}

      {showAuthModal && (
        <AuthModal
          initialTab={authModalInitialTab}
          authUser={authUser}
          needsConsentForGoogleUser={needsConsentForGoogleUser}
          onOpenLegalDoc={(docId) => setLegalDocModalId(docId)}
          onRegisterCompliance={handleRegisterCompliance}
          onResendVerification={handleResendVerification}
          onCheckVerification={handleCheckVerification}
          onClose={() => setShowAuthModal(false)}
        />
      )}

      {showAccountSettingsModal && (
        <AccountSettingsModal
          initialSection={accountSettingsInitialSection}
          user={user}
          authUser={authUser}
          marketingOptIn={marketingOptIn}
          legalAcceptances={legalAcceptances}
          privacyRequests={privacyRequests}
          onUpdatePersonalData={handleUpdateAccountPersonalData}
          onToggleMarketingOptIn={handleToggleMarketingOptIn}
          onSubmitPrivacyRequest={handleSubmitPrivacyRequest}
          onExportPersonalData={handleExportPersonalData}
          onConfirmAccountDeletionCleanup={handleConfirmAccountDeletionCleanup}
          onOpenLegalDoc={(docId) => setLegalDocModalId(docId)}
          onOpenAuthModal={() => {
            setShowAccountSettingsModal(false);
            openAuthModal('login');
          }}
          onResendVerification={handleResendVerification}
          onCheckVerification={handleCheckVerification}
          onSignOut={handleSignOutGoogle}
          onClose={() => setShowAccountSettingsModal(false)}
        />
      )}

      {legalDocModalId && (
        <LegalDocsModal
          initialDocId={legalDocModalId}
          onClose={() => setLegalDocModalId(null)}
        />
      )}

      {reportTarget && (
        <ReportModal
          target={reportTarget}
          onSubmitReport={handleSubmitModerationReport}
          onClose={() => setReportTarget(null)}
        />
      )}

      {/* Non-intrusive Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold shadow-xl border border-neutral-800 whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
