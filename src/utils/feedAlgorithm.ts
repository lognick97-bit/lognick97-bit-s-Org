import {
  EntertainmentItem,
  FandomGroup,
  FeedPost,
  ItemCategory,
  MarketplaceOrder,
  WishlistItem,
} from '../types';

export type FeedSortMode = 'para_voce' | 'seguindo' | 'recentes';

export interface RankedFeedPost {
  post: FeedPost;
  score: number;
  reasonBadge?: string;
}

export interface RankFeedPostsParams {
  posts: FeedPost[];
  catalog: EntertainmentItem[];
  boxNerdSlots: (string | null)[];
  wishlistItems: WishlistItem[];
  followedUsernames: string[];
  joinedGroups: FandomGroup[];
  orders: MarketplaceOrder[];
  currentUsername: string;
}

export function rankFeedPosts({
  posts,
  catalog,
  boxNerdSlots,
  wishlistItems,
  followedUsernames,
  joinedGroups,
  orders,
  currentUsername,
}: RankFeedPostsParams): RankedFeedPost[] {
  const boxCategories = new Set<ItemCategory>();
  const boxFandomKeywords: string[] = [];

  for (const slotId of boxNerdSlots) {
    if (!slotId) continue;
    const item = catalog.find((c) => c.id === slotId);
    if (!item) continue;
    boxCategories.add(item.wishlistCategory);
    if (item.fandom) {
      boxFandomKeywords.push(item.fandom.toLowerCase());
    }
  }

  const wishlistCategories = new Set<ItemCategory>();
  const wishlistKeywords: string[] = [];
  for (const w of wishlistItems) {
    wishlistCategories.add(w.category);
    if (w.title) wishlistKeywords.push(w.title.toLowerCase());
  }

  const fandomCategories = new Set<ItemCategory>();
  const fandomTitles: string[] = [];
  for (const g of joinedGroups) {
    if (!g.joined) continue;
    if (g.category !== 'Geral') {
      fandomCategories.add(g.category);
    }
    if (g.title) {
      fandomTitles.push(g.title.toLowerCase());
    }
  }

  const purchasedKeywords = orders
    .map((o) => `${o.itemsSummary} ${o.storeName}`.toLowerCase())
    .filter(Boolean);

  // Track trending hashtags across current posts
  const tagCounts = new Map<string, number>();
  for (const p of posts) {
    for (const rawTag of p.hashtags || []) {
      const t = rawTag.replace(/^#+/, '').toLowerCase();
      if (t) tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
    }
  }

  return posts
    .map((post, index) => {
      let score = 0;
      const reasons: { weight: number; label: string }[] = [];

      const postHashtags = (post.hashtags || []).map((t) =>
        t.replace(/^#+/, '').toLowerCase()
      );
      const textLower = `${post.content} ${post.itemTitle || ''} ${
        post.pinnedProductLabel || ''
      } ${post.storeName || ''} ${postHashtags.join(' ')}`.toLowerCase();

      // 1. Affinity with equipped BoxNerd interests
      if (boxCategories.has(post.category)) {
        score += 40;
        reasons.push({ weight: 40, label: 'Combina com sua BoxNerd' });
      } else if (boxFandomKeywords.some((kw) => kw && textLower.includes(kw))) {
        score += 36;
        reasons.push({ weight: 36, label: 'Do seu universo BoxNerd' });
      }

      // 2. Social graph (following author)
      if (
        post.authorUsername !== currentUsername &&
        followedUsernames.includes(post.authorUsername)
      ) {
        score += 35;
        reasons.push({ weight: 35, label: 'Você segue' });
      }

      // 3. Wishlist category & hashtag affinity
      if (wishlistCategories.has(post.category)) {
        score += 30;
        reasons.push({ weight: 30, label: 'Da sua Wishlist' });
      } else if (
        postHashtags.some((tag) =>
          wishlistKeywords.some((wk) => wk.includes(tag) || tag.includes(wk))
        )
      ) {
        score += 28;
        reasons.push({ weight: 28, label: '#Tag da sua Wishlist' });
      }

      // 4. Joined Fandom groups affinity
      if (
        (post.category && fandomCategories.has(post.category)) ||
        fandomTitles.some((t) => t && textLower.includes(t))
      ) {
        score += 25;
        reasons.push({ weight: 25, label: 'Do seu Fandom' });
      }

      // 5. Past purchases & hashtag affinity
      const pinTitleLower = (post.pinnedProductLabel || post.itemTitle || '').toLowerCase();
      if (
        (pinTitleLower &&
          purchasedKeywords.some((pk) => pk.includes(pinTitleLower.slice(0, 12)))) ||
        postHashtags.some((tag) => purchasedKeywords.some((pk) => pk.includes(tag)))
      ) {
        score += 25;
        reasons.push({ weight: 25, label: 'Baseado nas suas compras' });
      }

      // 6. Marketplace / Brechó deal or YouTube-style Product Pin signal
      if (typeof post.itemPrice === 'number' && post.itemPrice > 0) {
        score += 18;
        if (post.oldPrice && post.oldPrice > post.itemPrice) {
          score += 12;
          reasons.push({ weight: 30, label: 'Achado com desconto' });
        } else {
          reasons.push({ weight: 18, label: 'Oferta do Brechó' });
        }
      } else if (post.pinnedProductId || post.pinnedExternalUrl) {
        score += 16;
        reasons.push({ weight: 16, label: 'Produto fixado' });
      }

      // 7. Hashtag relevance boost
      if (postHashtags.length > 0) {
        const hasTrendingTag = postHashtags.some((t) => (tagCounts.get(t) || 0) >= 2);
        score += hasTrendingTag ? 12 : 6;
      }

      // 8. Community engagement (capped so new posts still surface)
      const engagementScore = Math.min(
        36,
        post.likesCount * 3 + post.comments.length * 4
      );
      score += engagementScore;
      if (engagementScore >= 12) {
        reasons.push({ weight: engagementScore, label: 'Em alta na rede' });
      }

      // 9. Recency curve based on newest-first list order
      const recencyBonus = Math.max(0, 24 - index * 1.5);
      score += recencyBonus;

      reasons.sort((a, b) => b.weight - a.weight);

      return {
        post,
        score,
        reasonBadge: reasons[0]?.label,
      };
    })
    .sort((a, b) => b.score - a.score);
}
