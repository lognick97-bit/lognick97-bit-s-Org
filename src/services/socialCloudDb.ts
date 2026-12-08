import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { ASSETS } from '../data/seed';
import { OperationType, db, handleFirestoreError } from '../firebase';
import {
  ArcadeBadgeType,
  BoxPlanOption,
  CollectionBoard,
  DirectMessage,
  FandomGroup,
  FandomGroupPost,
  FandomGroupPostType,
  FeedComment,
  FeedPost,
  ItemCategory,
  LiveProduct,
  LiveShoppingStream,
  PlatformCoupon,
  SellerStore,
  UserProfile,
  WishlistItem,
  WishlistPriority,
} from '../types';

const PUBLIC_PROFILES_COL = 'public_profiles';
const FEED_POSTS_COL = 'feed_posts';
const FEED_COMMENTS_COL = 'feed_comments';
const DIRECT_MESSAGES_COL = 'direct_messages';
const FANDOM_GROUPS_COL = 'fandom_groups';
const FANDOM_GROUP_POSTS_COL = 'fandom_group_posts';
const FANDOM_GROUP_COMMENTS_COL = 'fandom_group_comments';
const LIVE_STREAMS_COL = 'live_streams';
const LIVE_CHAT_COL = 'live_chat_messages';
const USER_COLLECTIONS_COL = 'user_collections';
const USER_WISHLIST_COL = 'user_wishlist';
const STORE_CONFIG_COL = 'store_config';
const BOX_CONFIG_DOC_ID = 'box_fn42';
const SELLER_STORES_COL = 'seller_stores';
const STORE_COUPONS_COL = 'store_coupons';

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

const VALID_ITEM_CATEGORIES: ItemCategory[] = [
  'Figures',
  'Mangás & HQs',
  'Streetwear',
  'Games & Retro',
  'RPG de Mesa',
  'Humor',
];

const VALID_BOARD_CATEGORIES: (ItemCategory | 'Geral')[] = [
  ...VALID_ITEM_CATEGORIES,
  'Geral',
];

export interface CloudPublicProfile {
  userId: string;
  username: string;
  displayName: string;
  initials: string;
  badge: ArcadeBadgeType;
  level: number;
  xp: number;
  xpNext: number;
  coins: number;
  title: string;
  location: string;
  accountType: string;
  bio: string;
  coverImage: string;
  visibility: 'Público' | 'Amigos';
  boxNerdSlots: (string | null)[];
  unlockedCouponIds: string[];
  followedUsernames: string[];
  followedYoutuberIds: string[];
  joinedGroupIds: string[];
  claimedBoxMilestones: number[];
  followersCount: number;
}

export interface CloudFeedPost extends FeedPost {
  authorId: string;
  sortMs: number;
}

export interface CloudFeedComment extends FeedComment {
  postId: string;
  sortMs: number;
}

export interface CloudDirectMessage extends DirectMessage {
  senderId: string;
  recipientId: string;
  senderDisplayName: string;
  sortMs: number;
}

export interface CloudFandomGroup extends FandomGroup {
  ownerId: string;
  sortMs: number;
}

export interface CloudFandomGroupPost extends FandomGroupPost {
  authorId: string;
  sortMs: number;
}

export interface CloudFandomGroupComment extends FeedComment {
  postId: string;
  groupId: string;
  sortMs: number;
}

export interface CloudLiveStreamDoc {
  id: string;
  formatType: 'live' | 'reel';
  durationLabel?: string;
  hostId: string;
  hostUsername: string;
  hostDisplayName: string;
  hostInitials: string;
  hostBadge: ArcadeBadgeType;
  title: string;
  viewersCount: number;
  couponCode: string;
  coverImage: string;
  productIds: string[];
  featuredProduct?: LiveProduct;
  sortMs: number;
}

export interface CloudLiveChatMsg {
  id: string;
  streamId: string;
  authorId: string;
  user: string;
  text: string;
  sortMs: number;
}

export function cleanCloudId(raw: string, fallbackPrefix: string): string {
  const sanitized = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  if (!sanitized || !ID_PATTERN.test(sanitized)) {
    return `${fallbackPrefix}_${Date.now()}`;
  }
  return sanitized;
}

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function sanitizeCloudImageUrl(
  raw: string | undefined,
  fallback?: string
): string | undefined {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('data:')) return fallback;
  if (trimmed.length > 500) return fallback;
  return trimmed;
}

function normalizeCategory(raw: unknown): ItemCategory {
  if (
    typeof raw === 'string' &&
    VALID_ITEM_CATEGORIES.includes(raw as ItemCategory)
  ) {
    return raw as ItemCategory;
  }
  return 'Figures';
}

function normalizeBoardCategory(raw: unknown): ItemCategory | 'Geral' {
  if (
    typeof raw === 'string' &&
    VALID_BOARD_CATEGORIES.includes(raw as ItemCategory | 'Geral')
  ) {
    return raw as ItemCategory | 'Geral';
  }
  return 'Geral';
}

function normalizeBadge(raw: unknown): ArcadeBadgeType {
  if (
    raw === 'destaque' ||
    raw === 'patrocinado' ||
    raw === 'oficial' ||
    raw === 'equipe'
  ) {
    return raw;
  }
  return 'destaque';
}

function formatTs(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  if (typeof ts === 'string' && ts.trim()) return ts;
  return 'Agora';
}

function tsMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  return Date.now();
}

function parsePublicProfileDoc(
  id: string,
  data: Record<string, unknown>
): CloudPublicProfile {
  const rawSlots = Array.isArray(data.boxNerdSlots) ? data.boxNerdSlots : [];
  const boxNerdSlots = Array.from({ length: 16 }, (_, idx) => {
    const val = rawSlots[idx];
    return typeof val === 'string' && val.trim() ? val : null;
  });

  return {
    userId: String(data.userId || id),
    username: String(data.username || 'usuario1'),
    displayName: String(data.displayName || 'Colecionador'),
    initials: String(data.initials || 'C1').slice(0, 4),
    badge: normalizeBadge(data.badge),
    level: Math.max(1, Math.min(999, Math.round(Number(data.level || 1)))),
    xp: Math.max(0, Math.round(Number(data.xp || 0))),
    xpNext: Math.max(50, Math.round(Number(data.xpNext || 200))),
    coins: Math.max(0, Math.round(Number(data.coins || 0))),
    title: String(data.title || 'Colecionador'),
    location: String(data.location || 'Brasil'),
    accountType: String(data.accountType || 'Colecionador'),
    bio: String(data.bio || ''),
    coverImage: String(data.coverImage || ASSETS.cover),
    visibility: data.visibility === 'Amigos' ? 'Amigos' : 'Público',
    boxNerdSlots,
    unlockedCouponIds: Array.isArray(data.unlockedCouponIds)
      ? data.unlockedCouponIds.filter((v): v is string => typeof v === 'string')
      : [],
    followedUsernames: Array.isArray(data.followedUsernames)
      ? data.followedUsernames.filter((v): v is string => typeof v === 'string')
      : [],
    followedYoutuberIds: Array.isArray(data.followedYoutuberIds)
      ? data.followedYoutuberIds.filter((v): v is string => typeof v === 'string')
      : [],
    joinedGroupIds: Array.isArray(data.joinedGroupIds)
      ? data.joinedGroupIds.filter((v): v is string => typeof v === 'string')
      : [],
    claimedBoxMilestones: Array.isArray(data.claimedBoxMilestones)
      ? data.claimedBoxMilestones
          .map((n) => Math.round(Number(n)))
          .filter((n) => Number.isFinite(n))
      : [],
    followersCount: Math.max(
      0,
      Math.round(Number(data.followersCount || 0))
    ),
  };
}

// ============================================================================
// PUBLIC PROFILES
// ============================================================================

export async function fetchPublicProfile(
  uid: string
): Promise<CloudPublicProfile | null> {
  const safeUid = cleanCloudId(uid, 'user');
  const docPath = `${PUBLIC_PROFILES_COL}/${safeUid}`;
  try {
    const snap = await getDoc(doc(db, PUBLIC_PROFILES_COL, safeUid));
    if (!snap.exists()) return null;
    return parsePublicProfileDoc(
      snap.id,
      snap.data() as Record<string, unknown>
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function upsertPublicProfile(params: {
  uid: string;
  user: UserProfile;
  boxNerdSlots: (string | null)[];
  followedUsernames: string[];
  joinedGroupIds: string[];
  claimedBoxMilestones: number[];
  followersCount?: number;
  allowBadgeWrite?: boolean;
}): Promise<void> {
  const safeUid = cleanCloudId(params.uid, 'user');
  const docPath = `${PUBLIC_PROFILES_COL}/${safeUid}`;
  const ref = doc(db, PUBLIC_PROFILES_COL, safeUid);

  const normalizedSlots = Array.from({ length: 16 }, (_, idx) => {
    const val = params.boxNerdSlots[idx];
    return typeof val === 'string' && val.trim() ? val.slice(0, 120) : '';
  });

  const cleanUsername = clampString(params.user.username || 'usuario1', 60) || 'usuario1';
  const cleanDisplayName =
    clampString(params.user.displayName || 'Colecionador', 80) || 'Colecionador';
  const cleanInitials =
    clampString(params.user.initials || 'C1', 4) || 'C1';
  const cleanCover =
    sanitizeCloudImageUrl(params.user.coverImage, ASSETS.cover) || ASSETS.cover;
  const cleanTitle = clampString(params.user.title || 'Colecionador', 80) || 'Colecionador';
  const cleanLocation = clampString(params.user.location || 'Brasil', 80) || 'Brasil';
  const cleanAccountType =
    clampString(params.user.accountType || 'Colecionador', 60) || 'Colecionador';
  const cleanBio = clampString(params.user.bio || '', 320);

  const commonMutableFields = {
    username: cleanUsername,
    displayName: cleanDisplayName,
    initials: cleanInitials,
    level: Math.max(1, Math.min(999, Math.round(params.user.level || 1))),
    xp: Math.max(0, Math.min(1000000, Math.round(params.user.xp || 0))),
    xpNext: Math.max(50, Math.min(1000000, Math.round(params.user.xpNext || 200))),
    coins: Math.max(0, Math.min(1000000, Math.round(params.user.coins || 0))),
    title: cleanTitle,
    location: cleanLocation,
    accountType: cleanAccountType,
    bio: cleanBio,
    coverImage: cleanCover,
    visibility: params.user.visibility === 'Amigos' ? 'Amigos' : 'Público',
    boxNerdSlots: normalizedSlots,
    unlockedCouponIds: params.user.unlockedCouponIds.slice(0, 30),
    followedUsernames: params.followedUsernames.slice(0, 200),
    followedYoutuberIds: (params.user.followedYoutuberIds || []).slice(0, 50),
    joinedGroupIds: params.joinedGroupIds.slice(0, 80),
    claimedBoxMilestones: params.claimedBoxMilestones
      .map((n) => Math.round(n))
      .slice(0, 10),
    updatedAt: serverTimestamp(),
  };

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        userId: safeUid,
        badge: params.allowBadgeWrite ? params.user.badge : 'destaque',
        followersCount: Math.max(0, Math.round(params.followersCount || 0)),
        ...commonMutableFields,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(
        ref,
        params.allowBadgeWrite
          ? { ...commonMutableFields, badge: params.user.badge }
          : commonMutableFields
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export function subscribePublicProfiles(
  onData: (profiles: CloudPublicProfile[]) => void
): () => void {
  const q = query(
    collection(db, PUBLIC_PROFILES_COL),
    where('visibility', 'in', ['Público', 'Amigos']),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) =>
        parsePublicProfileDoc(d.id, d.data() as Record<string, unknown>)
      );
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, PUBLIC_PROFILES_COL);
    }
  );
}

export async function toggleProfileFollowersCount(
  targetUid: string,
  delta: 1 | -1,
  currentFollowersCount: number
): Promise<void> {
  const safeUid = cleanCloudId(targetUid, 'user');
  const docPath = `${PUBLIC_PROFILES_COL}/${safeUid}`;
  const nextCount = Math.max(0, currentFollowersCount + delta);
  try {
    await updateDoc(doc(db, PUBLIC_PROFILES_COL, safeUid), {
      followersCount: nextCount,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

// ============================================================================
// FEED POSTS & COMMENTS
// ============================================================================

export function subscribeFeedPostsAndComments(
  onPosts: (posts: CloudFeedPost[]) => void,
  onComments: (commentsByPost: Record<string, CloudFeedComment[]>) => void
): () => void {
  const postsQuery = query(
    collection(db, FEED_POSTS_COL),
    where('likesCount', '>=', 0),
    limit(60)
  );
  const commentsQuery = query(
    collection(db, FEED_COMMENTS_COL),
    where('authorBadge', 'in', ['destaque', 'patrocinado', 'oficial', 'equipe']),
    limit(120)
  );

  const unsubPosts = onSnapshot(
    postsQuery,
    (snap) => {
      const list: CloudFeedPost[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorId: String(data.authorId || ''),
          authorUsername: String(data.authorUsername || 'usuario'),
          authorDisplayName: String(data.authorDisplayName || 'Colecionador'),
          authorInitials: String(data.authorInitials || 'C1'),
          authorBadge: normalizeBadge(data.authorBadge),
          createdAt: formatTs(data.createdAt),
          content: String(data.content || ''),
          itemTitle:
            typeof data.itemTitle === 'string' && data.itemTitle
              ? data.itemTitle
              : undefined,
          itemPrice:
            typeof data.itemPrice === 'number' ? data.itemPrice : undefined,
          oldPrice: typeof data.oldPrice === 'number' ? data.oldPrice : undefined,
          storeName:
            typeof data.storeName === 'string' && data.storeName
              ? data.storeName
              : undefined,
          category: normalizeCategory(data.category),
          image:
            typeof data.image === 'string' && data.image
              ? data.image
              : undefined,
          hashtags: Array.isArray(data.hashtags)
            ? data.hashtags
                .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
                .slice(0, 12)
            : undefined,
          pinnedProductId:
            typeof data.pinnedProductId === 'string' && data.pinnedProductId
              ? data.pinnedProductId
              : undefined,
          pinnedExternalUrl:
            typeof data.pinnedExternalUrl === 'string' && data.pinnedExternalUrl
              ? data.pinnedExternalUrl
              : undefined,
          pinnedProductLabel:
            typeof data.pinnedProductLabel === 'string' && data.pinnedProductLabel
              ? data.pinnedProductLabel
              : undefined,
          likesCount: Math.max(0, Math.round(Number(data.likesCount || 0))),
          comments: [],
          sortMs: tsMillis(data.createdAt),
        };
      });
      list.sort((a, b) => b.sortMs - a.sortMs);
      onPosts(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, FEED_POSTS_COL);
    }
  );

  const unsubComments = onSnapshot(
    commentsQuery,
    (snap) => {
      const grouped: Record<string, CloudFeedComment[]> = {};
      for (const d of snap.docs) {
        const data = d.data();
        const postId = String(data.postId || '');
        if (!postId) continue;
        const item: CloudFeedComment = {
          id: d.id,
          postId,
          authorId: String(data.authorId || ''),
          authorUsername: String(data.authorUsername || 'usuario'),
          authorInitials: String(data.authorInitials || 'C1'),
          authorBadge: normalizeBadge(data.authorBadge),
          text: String(data.text || ''),
          createdAt: formatTs(data.createdAt),
          sortMs: tsMillis(data.createdAt),
        };
        if (!grouped[postId]) grouped[postId] = [];
        grouped[postId].push(item);
      }
      for (const arr of Object.values(grouped)) {
        arr.sort((a, b) => a.sortMs - b.sortMs);
      }
      onComments(grouped);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, FEED_COMMENTS_COL);
    }
  );

  return () => {
    unsubPosts();
    unsubComments();
  };
}

export async function createFeedPostDoc(params: {
  authorId: string;
  user: UserProfile;
  badge: ArcadeBadgeType;
  content: string;
  itemTitle?: string;
  itemPrice?: number;
  oldPrice?: number;
  storeName?: string;
  category: ItemCategory;
  image?: string;
  hashtags?: string[];
  pinnedProductId?: string;
  pinnedExternalUrl?: string;
  pinnedProductLabel?: string;
}): Promise<string> {
  const postId = cleanCloudId(`post_${Date.now()}`, 'post');
  const docPath = `${FEED_POSTS_COL}/${postId}`;
  const cleanCloudImage = sanitizeCloudImageUrl(params.image);
  const cleanHashtags = Array.isArray(params.hashtags)
    ? Array.from(
        new Set(
          params.hashtags
            .map((t) => clampString(t.replace(/^#+/, ''), 32).toLowerCase())
            .filter(Boolean)
        )
      ).slice(0, 12)
    : [];

  const payload: Record<string, unknown> = {
    authorId: cleanCloudId(params.authorId, 'user'),
    authorUsername: clampString(params.user.username || 'usuario1', 60),
    authorDisplayName: clampString(
      params.user.displayName || 'Colecionador',
      80
    ),
    authorInitials: clampString(params.user.initials || 'C1', 4),
    authorBadge: params.badge,
    content: clampString(params.content, 800) || 'Publicação',
    category: normalizeCategory(params.category),
    likesCount: 0,
    commentsCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (params.itemTitle?.trim()) {
    payload.itemTitle = clampString(params.itemTitle, 140);
  }
  if (typeof params.itemPrice === 'number' && params.itemPrice >= 0) {
    payload.itemPrice = Math.min(1000000, Number(params.itemPrice.toFixed(2)));
  }
  if (typeof params.oldPrice === 'number' && params.oldPrice >= 0) {
    payload.oldPrice = Math.min(1000000, Number(params.oldPrice.toFixed(2)));
  }
  if (params.storeName?.trim()) {
    payload.storeName = clampString(params.storeName, 80);
  }
  if (cleanCloudImage) {
    payload.image = cleanCloudImage;
  }
  if (cleanHashtags.length > 0) {
    payload.hashtags = cleanHashtags;
  }
  if (params.pinnedProductId?.trim()) {
    payload.pinnedProductId = clampString(params.pinnedProductId, 128);
  }
  if (params.pinnedExternalUrl?.trim()) {
    const cleanUrl = sanitizeCloudImageUrl(params.pinnedExternalUrl);
    if (cleanUrl) payload.pinnedExternalUrl = cleanUrl;
  }
  if (params.pinnedProductLabel?.trim()) {
    payload.pinnedProductLabel = clampString(params.pinnedProductLabel, 120);
  }

  try {
    await setDoc(doc(db, FEED_POSTS_COL, postId), payload);
    return postId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function toggleFeedPostLikeDoc(
  postId: string,
  nextLikesCount: number
): Promise<void> {
  const safeId = cleanCloudId(postId, 'post');
  const docPath = `${FEED_POSTS_COL}/${safeId}`;
  try {
    await updateDoc(doc(db, FEED_POSTS_COL, safeId), {
      likesCount: Math.max(0, Math.round(nextLikesCount)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function addFeedCommentAtomic(params: {
  postId: string;
  authorId: string;
  user: UserProfile;
  badge: ArcadeBadgeType;
  text: string;
}): Promise<void> {
  const safePostId = cleanCloudId(params.postId, 'post');
  const commentId = cleanCloudId(`fc_${Date.now()}`, 'fc');
  const postRef = doc(db, FEED_POSTS_COL, safePostId);
  const commentRef = doc(db, FEED_COMMENTS_COL, commentId);

  try {
    const batch = writeBatch(db);
    batch.set(commentRef, {
      postId: safePostId,
      authorId: cleanCloudId(params.authorId, 'user'),
      authorUsername: clampString(params.user.username || 'usuario1', 60),
      authorDisplayName: clampString(
        params.user.displayName || 'Colecionador',
        80
      ),
      authorInitials: clampString(params.user.initials || 'C1', 4),
      authorBadge: params.badge,
      text: clampString(params.text, 400) || '.',
      createdAt: serverTimestamp(),
    });
    batch.update(postRef, {
      commentsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `${FEED_COMMENTS_COL}/${commentId}`
    );
  }
}

export async function deleteFeedPostDoc(postId: string): Promise<void> {
  const safeId = cleanCloudId(postId, 'post');
  const docPath = `${FEED_POSTS_COL}/${safeId}`;
  try {
    await deleteDoc(doc(db, FEED_POSTS_COL, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

// ============================================================================
// DIRECT MESSAGES
// ============================================================================

export function subscribeDirectMessages(
  uid: string,
  onData: (messages: CloudDirectMessage[]) => void
): () => void {
  const safeUid = cleanCloudId(uid, 'user');
  const sentQuery = query(
    collection(db, DIRECT_MESSAGES_COL),
    where('senderId', '==', safeUid),
    limit(50)
  );
  const receivedQuery = query(
    collection(db, DIRECT_MESSAGES_COL),
    where('recipientId', '==', safeUid),
    limit(50)
  );

  let sentDocs: CloudDirectMessage[] = [];
  let receivedDocs: CloudDirectMessage[] = [];

  const emitMerged = () => {
    const map = new Map<string, CloudDirectMessage>();
    for (const m of [...sentDocs, ...receivedDocs]) {
      map.set(m.id, m);
    }
    const merged = Array.from(map.values()).sort((a, b) => b.sortMs - a.sortMs);
    onData(merged);
  };

  const toMessage = (d: { id: string; data: () => Record<string, unknown> }): CloudDirectMessage => {
    const data = d.data();
    return {
      id: d.id,
      senderId: String(data.senderId || ''),
      senderUsername: String(data.senderUsername || ''),
      senderDisplayName: String(data.senderDisplayName || ''),
      recipientId: String(data.recipientId || ''),
      recipientUsername: String(data.recipientUsername || ''),
      recipientDisplayName: String(data.recipientDisplayName || ''),
      text: String(data.text || ''),
      unread: !Boolean(data.read),
      createdAt: formatTs(data.createdAt),
      sortMs: tsMillis(data.createdAt),
    };
  };

  const unsubSent = onSnapshot(
    sentQuery,
    (snap) => {
      sentDocs = snap.docs.map((d) =>
        toMessage({ id: d.id, data: () => d.data() as Record<string, unknown> })
      );
      emitMerged();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, DIRECT_MESSAGES_COL);
    }
  );

  const unsubReceived = onSnapshot(
    receivedQuery,
    (snap) => {
      receivedDocs = snap.docs.map((d) =>
        toMessage({ id: d.id, data: () => d.data() as Record<string, unknown> })
      );
      emitMerged();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, DIRECT_MESSAGES_COL);
    }
  );

  return () => {
    unsubSent();
    unsubReceived();
  };
}

export async function sendDirectMessageDoc(params: {
  senderId: string;
  senderUsername: string;
  senderDisplayName: string;
  recipientId: string;
  recipientUsername: string;
  recipientDisplayName: string;
  text: string;
}): Promise<void> {
  const messageId = cleanCloudId(`dm_${Date.now()}`, 'dm');
  const docPath = `${DIRECT_MESSAGES_COL}/${messageId}`;
  try {
    await setDoc(doc(db, DIRECT_MESSAGES_COL, messageId), {
      senderId: cleanCloudId(params.senderId, 'user'),
      senderUsername: clampString(params.senderUsername, 60),
      senderDisplayName: clampString(params.senderDisplayName, 80),
      recipientId: cleanCloudId(params.recipientId, 'user'),
      recipientUsername: clampString(params.recipientUsername, 60),
      recipientDisplayName: clampString(params.recipientDisplayName, 80),
      text: clampString(params.text, 600),
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function markDirectMessageReadDoc(messageId: string): Promise<void> {
  const safeId = cleanCloudId(messageId, 'dm');
  const docPath = `${DIRECT_MESSAGES_COL}/${safeId}`;
  try {
    await updateDoc(doc(db, DIRECT_MESSAGES_COL, safeId), {
      read: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

// ============================================================================
// FANDOM GROUPS, POSTS & COMMENTS
// ============================================================================

export function subscribeFandomCloud(
  onGroups: (groups: CloudFandomGroup[]) => void,
  onPosts: (posts: CloudFandomGroupPost[]) => void,
  onComments: (commentsByPost: Record<string, CloudFandomGroupComment[]>) => void
): () => void {
  const groupsQuery = query(
    collection(db, FANDOM_GROUPS_COL),
    where('membersCount', '>=', 0),
    limit(40)
  );
  const postsQuery = query(
    collection(db, FANDOM_GROUP_POSTS_COL),
    where('likesCount', '>=', 0),
    limit(60)
  );
  const commentsQuery = query(
    collection(db, FANDOM_GROUP_COMMENTS_COL),
    where('authorBadge', 'in', ['destaque', 'patrocinado', 'oficial', 'equipe']),
    limit(120)
  );

  const unsubGroups = onSnapshot(
    groupsQuery,
    (snap) => {
      const list: CloudFandomGroup[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || ''),
          ownerUsername: String(data.ownerUsername || ''),
          title: String(data.title || 'Grupo de Fandom'),
          description: String(data.description || ''),
          category: normalizeBoardCategory(data.category),
          iconImage:
            typeof data.iconImage === 'string' && data.iconImage
              ? data.iconImage
              : undefined,
          membersCount: Math.max(0, Math.round(Number(data.membersCount || 1))),
          badge: normalizeBadge(data.badge),
          sortMs: tsMillis(data.createdAt),
        };
      });
      list.sort((a, b) => b.sortMs - a.sortMs);
      onGroups(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, FANDOM_GROUPS_COL);
    }
  );

  const unsubPosts = onSnapshot(
    postsQuery,
    (snap) => {
      const list: CloudFandomGroupPost[] = snap.docs.map((d) => {
        const data = d.data();
        const postType = (data.postType || 'texto') as FandomGroupPostType;
        const labels = Array.isArray(data.pollOptionLabels)
          ? data.pollOptionLabels.filter((x): x is string => typeof x === 'string')
          : [];
        const votes = Array.isArray(data.pollOptionVotes)
          ? data.pollOptionVotes.map((n) => Math.max(0, Math.round(Number(n || 0))))
          : [];

        return {
          id: d.id,
          groupId: String(data.groupId || ''),
          authorId: String(data.authorId || ''),
          authorUsername: String(data.authorUsername || ''),
          authorDisplayName: String(data.authorDisplayName || ''),
          authorInitials: String(data.authorInitials || 'C1'),
          authorBadge: normalizeBadge(data.authorBadge),
          createdAt: formatTs(data.createdAt),
          postType,
          content: String(data.content || ''),
          photoUrl:
            typeof data.photoUrl === 'string' && data.photoUrl
              ? data.photoUrl
              : undefined,
          videoUrl:
            typeof data.videoUrl === 'string' && data.videoUrl
              ? data.videoUrl
              : undefined,
          videoTitle:
            typeof data.videoTitle === 'string' && data.videoTitle
              ? data.videoTitle
              : undefined,
          poll:
            postType === 'enquete' &&
            typeof data.pollQuestion === 'string' &&
            labels.length > 0
              ? {
                  question: data.pollQuestion,
                  options: labels.map((label, idx) => ({
                    id: `${d.id}_opt_${idx}`,
                    label,
                    votes: votes[idx] ?? 0,
                  })),
                }
              : undefined,
          likesCount: Math.max(0, Math.round(Number(data.likesCount || 0))),
          comments: [],
          sortMs: tsMillis(data.createdAt),
        };
      });
      list.sort((a, b) => b.sortMs - a.sortMs);
      onPosts(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, FANDOM_GROUP_POSTS_COL);
    }
  );

  const unsubComments = onSnapshot(
    commentsQuery,
    (snap) => {
      const grouped: Record<string, CloudFandomGroupComment[]> = {};
      for (const d of snap.docs) {
        const data = d.data();
        const postId = String(data.postId || '');
        if (!postId) continue;
        const item: CloudFandomGroupComment = {
          id: d.id,
          postId,
          groupId: String(data.groupId || ''),
          authorId: String(data.authorId || ''),
          authorUsername: String(data.authorUsername || ''),
          authorInitials: String(data.authorInitials || 'C1'),
          authorBadge: normalizeBadge(data.authorBadge),
          text: String(data.text || ''),
          createdAt: formatTs(data.createdAt),
          sortMs: tsMillis(data.createdAt),
        };
        if (!grouped[postId]) grouped[postId] = [];
        grouped[postId].push(item);
      }
      for (const arr of Object.values(grouped)) {
        arr.sort((a, b) => a.sortMs - b.sortMs);
      }
      onComments(grouped);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, FANDOM_GROUP_COMMENTS_COL);
    }
  );

  return () => {
    unsubGroups();
    unsubPosts();
    unsubComments();
  };
}

export async function createFandomGroupDoc(params: {
  groupId?: string;
  ownerId: string;
  ownerUsername: string;
  title: string;
  description: string;
  category: ItemCategory | 'Geral';
  badge: ArcadeBadgeType;
  iconImage?: string;
}): Promise<string> {
  const groupId = cleanCloudId(params.groupId || `fg_${Date.now()}`, 'fg');
  const docPath = `${FANDOM_GROUPS_COL}/${groupId}`;
  const cleanIcon = sanitizeCloudImageUrl(params.iconImage);

  const payload: Record<string, unknown> = {
    title: clampString(params.title, 80) || 'Fandom',
    description: clampString(params.description, 320) || 'Grupo da comunidade FN42.',
    category: normalizeBoardCategory(params.category),
    membersCount: 1,
    ownerId: cleanCloudId(params.ownerId, 'user'),
    ownerUsername: clampString(params.ownerUsername, 60),
    badge: params.badge,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanIcon) {
    payload.iconImage = cleanIcon;
  }

  try {
    await setDoc(doc(db, FANDOM_GROUPS_COL, groupId), payload);
    return groupId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateFandomGroupMembersCountDoc(
  groupId: string,
  nextMembersCount: number
): Promise<void> {
  const safeId = cleanCloudId(groupId, 'fg');
  const docPath = `${FANDOM_GROUPS_COL}/${safeId}`;
  try {
    await updateDoc(doc(db, FANDOM_GROUPS_COL, safeId), {
      membersCount: Math.max(0, Math.round(nextMembersCount)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteFandomGroupDoc(groupId: string): Promise<void> {
  const safeId = cleanCloudId(groupId, 'fg');
  const docPath = `${FANDOM_GROUPS_COL}/${safeId}`;
  try {
    await deleteDoc(doc(db, FANDOM_GROUPS_COL, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function createFandomGroupPostDoc(params: {
  groupId: string;
  authorId: string;
  user: UserProfile;
  badge: ArcadeBadgeType;
  postType: FandomGroupPostType;
  content: string;
  photoUrl?: string;
  videoUrl?: string;
  videoTitle?: string;
  pollQuestion?: string;
  pollOptions?: string[];
}): Promise<string> {
  const postId = cleanCloudId(`fgp_${Date.now()}`, 'fgp');
  const docPath = `${FANDOM_GROUP_POSTS_COL}/${postId}`;
  const cleanPhoto = sanitizeCloudImageUrl(params.photoUrl);
  const cleanVideo = sanitizeCloudImageUrl(params.videoUrl);

  const payload: Record<string, unknown> = {
    groupId: cleanCloudId(params.groupId, 'fg'),
    authorId: cleanCloudId(params.authorId, 'user'),
    authorUsername: clampString(params.user.username, 60),
    authorDisplayName: clampString(params.user.displayName, 80),
    authorInitials: clampString(params.user.initials, 4),
    authorBadge: params.badge,
    postType: params.postType,
    content: clampString(params.content, 800) || 'Publicação no grupo',
    likesCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (cleanPhoto) payload.photoUrl = cleanPhoto;
  if (cleanVideo) payload.videoUrl = cleanVideo;
  if (params.videoTitle?.trim()) {
    payload.videoTitle = clampString(params.videoTitle, 120);
  }
  if (
    params.postType === 'enquete' &&
    params.pollQuestion?.trim() &&
    params.pollOptions &&
    params.pollOptions.length > 0
  ) {
    const cleanLabels = params.pollOptions
      .map((o) => clampString(o, 80))
      .filter(Boolean)
      .slice(0, 6);
    payload.pollQuestion = clampString(params.pollQuestion, 200);
    payload.pollOptionLabels = cleanLabels;
    payload.pollOptionVotes = cleanLabels.map(() => 0);
  }

  try {
    await setDoc(doc(db, FANDOM_GROUP_POSTS_COL, postId), payload);
    return postId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function toggleLikeGroupPostDoc(
  postId: string,
  nextLikesCount: number
): Promise<void> {
  const safeId = cleanCloudId(postId, 'fgp');
  const docPath = `${FANDOM_GROUP_POSTS_COL}/${safeId}`;
  try {
    await updateDoc(doc(db, FANDOM_GROUP_POSTS_COL, safeId), {
      likesCount: Math.max(0, Math.round(nextLikesCount)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function voteFandomGroupPollDoc(
  postId: string,
  nextVotes: number[]
): Promise<void> {
  const safeId = cleanCloudId(postId, 'fgp');
  const docPath = `${FANDOM_GROUP_POSTS_COL}/${safeId}`;
  try {
    await updateDoc(doc(db, FANDOM_GROUP_POSTS_COL, safeId), {
      pollOptionVotes: nextVotes.slice(0, 6).map((v) => Math.max(0, Math.round(v))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function addFandomGroupCommentDoc(params: {
  postId: string;
  groupId: string;
  authorId: string;
  user: UserProfile;
  badge: ArcadeBadgeType;
  text: string;
}): Promise<void> {
  const commentId = cleanCloudId(`fgc_${Date.now()}`, 'fgc');
  const docPath = `${FANDOM_GROUP_COMMENTS_COL}/${commentId}`;
  try {
    await setDoc(doc(db, FANDOM_GROUP_COMMENTS_COL, commentId), {
      postId: cleanCloudId(params.postId, 'fgp'),
      groupId: cleanCloudId(params.groupId, 'fg'),
      authorId: cleanCloudId(params.authorId, 'user'),
      authorUsername: clampString(params.user.username, 60),
      authorDisplayName: clampString(params.user.displayName, 80),
      authorInitials: clampString(params.user.initials, 4),
      authorBadge: params.badge,
      text: clampString(params.text, 400) || '.',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

// ============================================================================
// LIVE STREAMS & LIVE CHAT
// ============================================================================

export function subscribeLiveStreamsAndChat(
  onStreams: (streams: CloudLiveStreamDoc[]) => void,
  onChat: (chatByStream: Record<string, CloudLiveChatMsg[]>) => void
): () => void {
  const streamsQuery = query(
    collection(db, LIVE_STREAMS_COL),
    where('viewersCount', '>=', 0),
    limit(30)
  );
  const chatQuery = query(
    collection(db, LIVE_CHAT_COL),
    where('streamId', '!=', ''),
    limit(100)
  );

  const unsubStreams = onSnapshot(
    streamsQuery,
    (snap) => {
      const list: CloudLiveStreamDoc[] = snap.docs.map((d) => {
        const data = d.data();
        const featuredProduct: LiveProduct | undefined =
          typeof data.featuredTitle === 'string' && data.featuredTitle
            ? {
                id: `${d.id}_featured`,
                title: data.featuredTitle,
                price: Number(data.featuredPrice || 0),
                stockLeft: 10,
                category: normalizeCategory(data.featuredCategory),
                image:
                  typeof data.featuredImage === 'string' && data.featuredImage
                    ? data.featuredImage
                    : ASSETS.mecha,
              }
            : undefined;

        return {
          id: d.id,
          formatType: data.formatType === 'reel' ? 'reel' : 'live',
          durationLabel:
            typeof data.durationLabel === 'string' && data.durationLabel
              ? data.durationLabel
              : undefined,
          hostId: String(data.hostId || ''),
          hostUsername: String(data.hostUsername || ''),
          hostDisplayName: String(data.hostDisplayName || ''),
          hostInitials: String(data.hostInitials || 'C1'),
          hostBadge: normalizeBadge(data.hostBadge),
          title: String(data.title || 'Live FN42'),
          viewersCount: Math.max(0, Math.round(Number(data.viewersCount || 1))),
          couponCode: String(data.couponCode || 'BIG_BOX_FN42'),
          coverImage: String(data.coverImage || ASSETS.mecha),
          productIds: Array.isArray(data.productIds)
            ? data.productIds.filter((v): v is string => typeof v === 'string')
            : [],
          featuredProduct,
          sortMs: tsMillis(data.createdAt),
        };
      });
      list.sort((a, b) => b.sortMs - a.sortMs);
      onStreams(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, LIVE_STREAMS_COL);
    }
  );

  const unsubChat = onSnapshot(
    chatQuery,
    (snap) => {
      const grouped: Record<string, CloudLiveChatMsg[]> = {};
      for (const d of snap.docs) {
        const data = d.data();
        const streamId = String(data.streamId || '');
        if (!streamId) continue;
        const msg: CloudLiveChatMsg = {
          id: d.id,
          streamId,
          authorId: String(data.authorId || ''),
          user: String(data.authorUsername || 'usuario'),
          text: String(data.text || ''),
          sortMs: tsMillis(data.createdAt),
        };
        if (!grouped[streamId]) grouped[streamId] = [];
        grouped[streamId].push(msg);
      }
      for (const arr of Object.values(grouped)) {
        arr.sort((a, b) => a.sortMs - b.sortMs);
      }
      onChat(grouped);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, LIVE_CHAT_COL);
    }
  );

  return () => {
    unsubStreams();
    unsubChat();
  };
}

export async function createLiveStreamDoc(params: {
  hostId: string;
  user: UserProfile;
  badge: ArcadeBadgeType;
  formatType: 'live' | 'reel';
  title: string;
  durationLabel?: string;
  couponCode: string;
  coverImage: string;
  products: LiveProduct[];
}): Promise<string> {
  const streamId = cleanCloudId(`stream_${Date.now()}`, 'stream');
  const docPath = `${LIVE_STREAMS_COL}/${streamId}`;
  const cleanCover =
    sanitizeCloudImageUrl(params.coverImage, ASSETS.mecha) || ASSETS.mecha;
  const productIds = params.products
    .map((p) => p.id)
    .filter((id) => id && !id.startsWith('live-item-'))
    .slice(0, 20);
  const customProduct =
    params.products.find((p) => p.id.startsWith('live-item-')) ||
    params.products[0];

  const payload: Record<string, unknown> = {
    formatType: params.formatType,
    hostId: cleanCloudId(params.hostId, 'user'),
    hostUsername: clampString(params.user.username, 60),
    hostDisplayName: clampString(params.user.displayName, 80),
    hostInitials: clampString(params.user.initials, 4),
    hostBadge: params.badge,
    title: clampString(params.title, 140) || 'Live FN42',
    viewersCount: 1,
    couponCode: clampString(params.couponCode || 'BIG_BOX_FN42', 32),
    coverImage: cleanCover,
    productIds,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (params.durationLabel) {
    payload.durationLabel = clampString(params.durationLabel, 16);
  }
  if (customProduct) {
    payload.featuredTitle = clampString(customProduct.title, 120);
    payload.featuredPrice = Math.max(
      0,
      Math.min(1000000, Number(customProduct.price.toFixed(2)))
    );
    payload.featuredCategory = normalizeCategory(customProduct.category);
    payload.featuredImage =
      sanitizeCloudImageUrl(customProduct.image, ASSETS.mecha) || ASSETS.mecha;
  }

  try {
    await setDoc(doc(db, LIVE_STREAMS_COL, streamId), payload);
    return streamId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function deleteLiveStreamDoc(streamId: string): Promise<void> {
  const safeId = cleanCloudId(streamId, 'stream');
  const docPath = `${LIVE_STREAMS_COL}/${safeId}`;
  try {
    await deleteDoc(doc(db, LIVE_STREAMS_COL, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function sendLiveChatMessageDoc(params: {
  streamId: string;
  authorId: string;
  authorUsername: string;
  text: string;
}): Promise<void> {
  const msgId = cleanCloudId(`lcm_${Date.now()}`, 'lcm');
  const docPath = `${LIVE_CHAT_COL}/${msgId}`;
  try {
    await setDoc(doc(db, LIVE_CHAT_COL, msgId), {
      streamId: cleanCloudId(params.streamId, 'stream'),
      authorId: cleanCloudId(params.authorId, 'user'),
      authorUsername: clampString(params.authorUsername, 60),
      text: clampString(params.text, 300) || '.',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

// ============================================================================
// USER COLLECTIONS & WISHLIST
// ============================================================================

export async function fetchUserCollectionsAndWishlist(
  uid: string
): Promise<{ collections: CollectionBoard[]; wishlistItems: WishlistItem[] }> {
  const safeUid = cleanCloudId(uid, 'user');
  try {
    const [colSnap, wishSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, USER_COLLECTIONS_COL),
          where('ownerId', '==', safeUid),
          limit(60)
        )
      ),
      getDocs(
        query(
          collection(db, USER_WISHLIST_COL),
          where('ownerId', '==', safeUid),
          limit(120)
        )
      ),
    ]);

    const collections: CollectionBoard[] = colSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          sortMs: tsMillis(data.createdAt),
          board: {
            id: d.id,
            name: String(data.name || 'Coleção'),
            description: String(data.description || ''),
            category: normalizeBoardCategory(data.category),
            accentColor: String(data.accentColor || '#7C3AED'),
            isPublic: Boolean(data.isPublic),
            createdAt: formatTs(data.createdAt),
            fandomGroupId:
              typeof data.fandomGroupId === 'string' && data.fandomGroupId
                ? data.fandomGroupId
                : undefined,
            fandomName:
              typeof data.fandomName === 'string' && data.fandomName
                ? data.fandomName
                : undefined,
          } satisfies CollectionBoard,
        };
      })
      .sort((a, b) => b.sortMs - a.sortMs)
      .map((e) => e.board);

    const wishlistItems: WishlistItem[] = wishSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          sortMs: tsMillis(data.createdAt),
          item: {
            id: d.id,
            sourcePostId:
              typeof data.sourcePostId === 'string' && data.sourcePostId
                ? data.sourcePostId
                : undefined,
            sourceStoreId:
              typeof data.sourceStoreId === 'string' && data.sourceStoreId
                ? data.sourceStoreId
                : undefined,
            collectionId: String(data.collectionId || ''),
            title: String(data.title || 'Item'),
            authorOrStore: String(data.authorOrStore || 'FN42'),
            category: normalizeCategory(data.category),
            price: Number(data.price || 0),
            oldPrice:
              typeof data.oldPrice === 'number' ? data.oldPrice : undefined,
            priority: (data.priority === 'media' || data.priority === 'adquirido'
              ? data.priority
              : 'alta') as WishlistPriority,
            notes: String(data.notes || ''),
            image:
              typeof data.image === 'string' && data.image
                ? data.image
                : undefined,
            likedAt: formatTs(data.createdAt),
            fandomGroupId:
              typeof data.fandomGroupId === 'string' && data.fandomGroupId
                ? data.fandomGroupId
                : undefined,
            fandomGroupName:
              typeof data.fandomGroupName === 'string' && data.fandomGroupName
                ? data.fandomGroupName
                : undefined,
          } satisfies WishlistItem,
        };
      })
      .sort((a, b) => b.sortMs - a.sortMs)
      .map((e) => e.item);

    return { collections, wishlistItems };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, USER_COLLECTIONS_COL);
  }
}

export async function createUserCollectionDoc(
  uid: string,
  board: CollectionBoard
): Promise<void> {
  const safeId = cleanCloudId(board.id, 'col');
  const docPath = `${USER_COLLECTIONS_COL}/${safeId}`;
  const payload: Record<string, unknown> = {
    ownerId: cleanCloudId(uid, 'user'),
    name: clampString(board.name, 80) || 'Coleção',
    description: clampString(board.description || '', 240),
    category: normalizeBoardCategory(board.category),
    accentColor: clampString(board.accentColor || '#7C3AED', 20),
    isPublic: Boolean(board.isPublic),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (board.fandomGroupId) {
    payload.fandomGroupId = clampString(board.fandomGroupId, 128);
  }
  if (board.fandomName) {
    payload.fandomName = clampString(board.fandomName, 80);
  }

  try {
    await setDoc(doc(db, USER_COLLECTIONS_COL, safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateUserCollectionDoc(
  collectionId: string,
  updates: { fandomGroupId?: string; fandomName?: string }
): Promise<void> {
  const safeId = cleanCloudId(collectionId, 'col');
  const docPath = `${USER_COLLECTIONS_COL}/${safeId}`;
  try {
    await updateDoc(doc(db, USER_COLLECTIONS_COL, safeId), {
      fandomGroupId: updates.fandomGroupId
        ? clampString(updates.fandomGroupId, 128)
        : '',
      fandomName: updates.fandomName ? clampString(updates.fandomName, 80) : '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteUserCollectionDoc(collectionId: string): Promise<void> {
  const safeId = cleanCloudId(collectionId, 'col');
  const docPath = `${USER_COLLECTIONS_COL}/${safeId}`;
  try {
    await deleteDoc(doc(db, USER_COLLECTIONS_COL, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function createUserWishlistDoc(
  uid: string,
  item: WishlistItem
): Promise<void> {
  const safeId = cleanCloudId(item.id, 'wish');
  const docPath = `${USER_WISHLIST_COL}/${safeId}`;
  const cleanImg = sanitizeCloudImageUrl(item.image);

  const payload: Record<string, unknown> = {
    ownerId: cleanCloudId(uid, 'user'),
    collectionId: clampString(item.collectionId || 'col-default', 128),
    title: clampString(item.title, 140) || 'Item',
    authorOrStore: clampString(item.authorOrStore || 'FN42', 80) || 'FN42',
    category: normalizeCategory(item.category),
    price: Math.max(0, Math.min(1000000, Number((item.price || 0).toFixed(2)))),
    priority: item.priority,
    notes: clampString(item.notes || '', 300),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (item.sourcePostId) payload.sourcePostId = clampString(item.sourcePostId, 128);
  if (item.sourceStoreId) payload.sourceStoreId = clampString(item.sourceStoreId, 128);
  if (typeof item.oldPrice === 'number' && item.oldPrice >= 0) {
    payload.oldPrice = Math.min(1000000, Number(item.oldPrice.toFixed(2)));
  }
  if (cleanImg) payload.image = cleanImg;
  if (item.fandomGroupId) payload.fandomGroupId = clampString(item.fandomGroupId, 128);
  if (item.fandomGroupName) payload.fandomGroupName = clampString(item.fandomGroupName, 80);

  try {
    await setDoc(doc(db, USER_WISHLIST_COL, safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateUserWishlistDoc(
  itemId: string,
  updates: Partial<Pick<WishlistItem, 'collectionId' | 'priority' | 'notes'>>
): Promise<void> {
  const safeId = cleanCloudId(itemId, 'wish');
  const docPath = `${USER_WISHLIST_COL}/${safeId}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.collectionId !== undefined) {
    payload.collectionId = clampString(updates.collectionId, 128);
  }
  if (updates.priority !== undefined) {
    payload.priority = updates.priority;
  }
  if (updates.notes !== undefined) {
    payload.notes = clampString(updates.notes, 300);
  }

  try {
    await updateDoc(doc(db, USER_WISHLIST_COL, safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteUserWishlistDoc(itemId: string): Promise<void> {
  const safeId = cleanCloudId(itemId, 'wish');
  const docPath = `${USER_WISHLIST_COL}/${safeId}`;
  try {
    await deleteDoc(doc(db, USER_WISHLIST_COL, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

// ============================================================================
// OFFICIAL BOX STORE CONFIG (ADMIN WRITE, PUBLIC READ)
// ============================================================================

export async function fetchBoxStoreConfig(
  basePlans: BoxPlanOption[]
): Promise<BoxPlanOption[] | null> {
  const docPath = `${STORE_CONFIG_COL}/${BOX_CONFIG_DOC_ID}`;
  try {
    const snap = await getDoc(doc(db, STORE_CONFIG_COL, BOX_CONFIG_DOC_ID));
    if (!snap.exists()) return null;
    const data = snap.data();
    const baseLeve = basePlans.find((p) => p.weight === 'leve') || basePlans[0];
    const basePesada = basePlans.find((p) => p.weight === 'pesada') || basePlans[1];
    return [
      {
        ...baseLeve,
        title: String(data.leveTitle || baseLeve.title),
        tagline: String(data.leveTagline || baseLeve.tagline),
        monthlyPrice: Number(data.levePrice || baseLeve.monthlyPrice),
        weightLabel: String(data.leveWeightLabel || baseLeve.weightLabel),
        image: String(data.leveImage || baseLeve.image),
      },
      {
        ...basePesada,
        title: String(data.pesadaTitle || basePesada.title),
        tagline: String(data.pesadaTagline || basePesada.tagline),
        monthlyPrice: Number(data.pesadaPrice || basePesada.monthlyPrice),
        weightLabel: String(data.pesadaWeightLabel || basePesada.weightLabel),
        image: String(data.pesadaImage || basePesada.image),
      },
    ];
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function saveBoxStoreConfig(
  adminUid: string,
  plans: BoxPlanOption[]
): Promise<void> {
  const docPath = `${STORE_CONFIG_COL}/${BOX_CONFIG_DOC_ID}`;
  const leve = plans.find((p) => p.weight === 'leve') || plans[0];
  const pesada = plans.find((p) => p.weight === 'pesada') || plans[1];
  try {
    await setDoc(doc(db, STORE_CONFIG_COL, BOX_CONFIG_DOC_ID), {
      leveTitle: clampString(leve.title, 60) || 'BOX_FN42',
      leveTagline: clampString(leve.tagline, 180) || 'Curadoria compacta.',
      levePrice: Math.max(0.01, Math.min(100000, Number(leve.monthlyPrice.toFixed(2)))),
      leveWeightLabel: clampString(leve.weightLabel, 60) || 'BOX_FN42',
      leveImage: sanitizeCloudImageUrl(leve.image, ASSETS.manga) || ASSETS.manga,
      pesadaTitle: clampString(pesada.title, 60) || 'BIG_BOX_FN42',
      pesadaTagline: clampString(pesada.tagline, 180) || 'Edição colecionador.',
      pesadaPrice: Math.max(0.01, Math.min(100000, Number(pesada.monthlyPrice.toFixed(2)))),
      pesadaWeightLabel: clampString(pesada.weightLabel, 60) || 'BIG_BOX_FN42',
      pesadaImage: sanitizeCloudImageUrl(pesada.image, ASSETS.mecha) || ASSETS.mecha,
      updatedBy: cleanCloudId(adminUid, 'admin'),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

// ============================================================================
// FIXED SELLER STORE IDENTITY (1 IMMUTABLE STORE PER VERIFIED SELLER)
// ============================================================================

export async function fetchSellerStore(uid: string): Promise<SellerStore | null> {
  const safeUid = cleanCloudId(uid, 'seller');
  const docPath = `${SELLER_STORES_COL}/${safeUid}`;
  try {
    const snap = await getDoc(doc(db, SELLER_STORES_COL, safeUid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      sellerId: String(data.sellerId || safeUid),
      storeName: String(data.storeName || ''),
      storeBadge: normalizeBadge(data.storeBadge),
      locked: Boolean(data.locked ?? true),
      createdAt: formatTs(data.createdAt),
      updatedAt: formatTs(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function createSellerStore(params: {
  uid: string;
  storeName: string;
  storeBadge: ArcadeBadgeType;
  isAdmin: boolean;
}): Promise<SellerStore> {
  const safeUid = cleanCloudId(params.uid, 'seller');
  const docPath = `${SELLER_STORES_COL}/${safeUid}`;
  const cleanName = clampString(params.storeName, 80);
  if (cleanName.length < 2) {
    throw new Error('Informe um nome de loja com pelo menos 2 caracteres.');
  }
  const safeBadge: ArcadeBadgeType =
    params.isAdmin
      ? params.storeBadge
      : params.storeBadge === 'patrocinado'
      ? 'patrocinado'
      : 'destaque';

  try {
    await setDoc(doc(db, SELLER_STORES_COL, safeUid), {
      sellerId: safeUid,
      storeName: cleanName,
      storeBadge: safeBadge,
      locked: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      sellerId: safeUid,
      storeName: cleanName,
      storeBadge: safeBadge,
      locked: true,
      createdAt: 'Agora',
      updatedAt: 'Agora',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

// ============================================================================
// STORE COUPONS (PUBLIC READ, OWNER-ONLY WRITE)
// ============================================================================

export function subscribeStoreCoupons(
  onCoupons: (coupons: PlatformCoupon[]) => void
): () => void {
  const q = query(
    collection(db, STORE_COUPONS_COL),
    where('xpCost', '>=', 0),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: PlatformCoupon[] = snap.docs.map((d) => {
        const data = d.data();
        const kind =
          data.kind === 'shipping' || data.kind === 'box2x1'
            ? data.kind
            : 'percent';
        return {
          id: d.id,
          code: String(data.code || '').toUpperCase(),
          title: String(data.title || ''),
          subtitle: String(data.subtitle || ''),
          badgeText: String(data.badgeText || ''),
          accentColor: String(data.accentColor || '#0A0A0C'),
          kind,
          discountPercent:
            typeof data.discountPercent === 'number'
              ? data.discountPercent
              : undefined,
          xpCost: Math.max(0, Math.round(Number(data.xpCost || 0))),
          coinsCost: Math.max(0, Math.round(Number(data.coinsCost || 0))),
          requiredLevel:
            typeof data.requiredLevel === 'number'
              ? Math.max(1, Math.round(data.requiredLevel))
              : undefined,
          requiredXp:
            typeof data.requiredXp === 'number'
              ? Math.max(0, Math.round(data.requiredXp))
              : undefined,
          isHolidayDecember: Boolean(data.isHolidayDecember),
          sponsoredBy:
            typeof data.sponsoredBy === 'string' && data.sponsoredBy
              ? data.sponsoredBy
              : undefined,
          active: data.active === false ? false : true,
        };
      });
      onCoupons(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, STORE_COUPONS_COL);
    }
  );
}

export async function upsertStoreCoupon(
  adminUid: string,
  coupon: PlatformCoupon
): Promise<void> {
  const couponId = cleanCloudId(coupon.id || `cupom_${Date.now()}`, 'cupom');
  const docPath = `${STORE_COUPONS_COL}/${couponId}`;
  const ref = doc(db, STORE_COUPONS_COL, couponId);
  const cleanCode = clampString(coupon.code.toUpperCase(), 32) || 'CUPOM';

  const payload: Record<string, unknown> = {
    code: cleanCode,
    title: clampString(coupon.title, 120) || cleanCode,
    subtitle: clampString(coupon.subtitle, 240) || 'Cupom promocional FN42.',
    badgeText: clampString(coupon.badgeText, 32) || cleanCode,
    accentColor: clampString(coupon.accentColor || '#0A0A0C', 20) || '#0A0A0C',
    kind: coupon.kind,
    xpCost: Math.max(0, Math.min(100000, Math.round(coupon.xpCost || 0))),
    coinsCost: Math.max(0, Math.min(100000, Math.round(coupon.coinsCost || 0))),
    active: coupon.active === false ? false : true,
    updatedBy: cleanCloudId(adminUid, 'admin'),
    updatedAt: serverTimestamp(),
  };

  if (
    coupon.kind === 'percent' &&
    typeof coupon.discountPercent === 'number' &&
    Number.isFinite(coupon.discountPercent)
  ) {
    payload.discountPercent = Math.max(
      0,
      Math.min(100, Number(coupon.discountPercent))
    );
  }
  if (typeof coupon.requiredLevel === 'number' && coupon.requiredLevel >= 1) {
    payload.requiredLevel = Math.min(999, Math.round(coupon.requiredLevel));
  }
  if (typeof coupon.requiredXp === 'number' && coupon.requiredXp >= 0) {
    payload.requiredXp = Math.min(100000, Math.round(coupon.requiredXp));
  }
  if (coupon.isHolidayDecember) {
    payload.isHolidayDecember = true;
  }
  if (coupon.sponsoredBy?.trim()) {
    payload.sponsoredBy = clampString(coupon.sponsoredBy, 80);
  }

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: existingSnap.data().createdAt || serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function deleteStoreCoupon(couponId: string): Promise<void> {
  const safeId = cleanCloudId(couponId, 'cupom');
  const docPath = `${STORE_COUPONS_COL}/${safeId}`;
  try {
    await deleteDoc(doc(db, STORE_COUPONS_COL, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function seedDefaultStoreCoupons(
  adminUid: string,
  defaults: PlatformCoupon[]
): Promise<void> {
  for (const coupon of defaults) {
    await upsertStoreCoupon(adminUid, { ...coupon, active: true });
  }
}
