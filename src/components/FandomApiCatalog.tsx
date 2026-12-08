import { useEffect, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  ExternalLink,
  Globe,
  Heart,
  Loader2,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import { ENTERTAINMENT_CATALOG, STORE_OFFERS, formatBRL } from '../data/seed';
import {
  CollectionBoard,
  EntertainmentGenre,
  EntertainmentItem,
  ItemCategory,
  WishlistItem,
} from '../types';
import { SafeImage } from './SafeImage';

export type ApiSourceId = 'amiibo' | 'jikan' | 'anilist' | 'scryfall';

export interface ApiFigureRecord {
  id: string;
  source: ApiSourceId;
  sourceLabel: string;
  title: string;
  fandom: string;
  fandomLinkLabel: string;
  edition: string;
  description: string;
  genre: EntertainmentGenre;
  wishlistCategory: ItemCategory;
  price: number;
  image: string;
  externalUrl?: string;
}

interface FandomApiCatalogProps {
  collections: CollectionBoard[];
  wishlistItems: WishlistItem[];
  equippedTitles: string[];
  onSaveToWishlist: (item: ApiFigureRecord, collectionId: string) => void;
  onImportToBoxNerd: (item: ApiFigureRecord) => void;
  onOpenFandomPartner: (fandomLabel: string) => void;
}

const API_SOURCES: {
  id: ApiSourceId;
  label: string;
  endpointLabel: string;
  defaultQuery: string;
  quickQueries: string[];
}[] = [
  {
    id: 'anilist',
    label: 'Anime & Mangá',
    endpointLabel: 'Acervo de Obras & Capas',
    defaultQuery: 'one piece',
    quickQueries: ['one piece', 'berserk', 'frieren', 'zelda', 'evangelion'],
  },
  {
    id: 'jikan',
    label: 'Personagens Geek',
    endpointLabel: 'Acervo de Personagens',
    defaultQuery: 'luffy',
    quickQueries: ['luffy', 'alucard', 'naruto', 'goku', 'frieren'],
  },
  {
    id: 'amiibo',
    label: 'Figuras & Games',
    endpointLabel: 'Acervo de Games & Figuras',
    defaultQuery: 'zelda',
    quickQueries: ['zelda', 'mario', 'metroid', 'kirby', 'pokemon'],
  },
  {
    id: 'scryfall',
    label: 'Cartas & RPG',
    endpointLabel: 'Acervo de RPG & Cartas',
    defaultQuery: 'dragon',
    quickQueries: ['dragon', 'angel', 'samurai', 'wizard'],
  },
];

function inferFandomLink(text: string, fallbackFandom: string): string {
  const lower = text.toLowerCase();
  if (lower.includes('one piece') || lower.includes('luffy')) {
    return 'Fandom One Piece Brasil';
  }
  if (lower.includes('hellsing') || lower.includes('alucard')) {
    return 'Fandom Hellsing & Seinen';
  }
  if (lower.includes('zelda') || lower.includes('link') || lower.includes('mario')) {
    return 'Fandom Hyrule & Nintendo';
  }
  if (lower.includes('magic') || lower.includes('dragon') || lower.includes('scryfall')) {
    return 'Fandom MTG Commander';
  }
  if (lower.includes('star wars') || lower.includes('vader')) {
    return 'Fandom Galáxia Star Wars';
  }
  return fallbackFandom;
}

function deterministicPrice(seedStr: string, min = 89, max = 349): number {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) % 10000;
  }
  const base = min + (hash % (max - min));
  return Number((base + 0.9).toFixed(2));
}

export function toEntertainmentItem(fig: ApiFigureRecord): EntertainmentItem {
  const monogram = fig.title.trim().charAt(0).toUpperCase() || 'F';
  return {
    id: `api-${fig.id}`,
    monogram,
    title: fig.title,
    genre: fig.genre,
    wishlistCategory: fig.wishlistCategory,
    fandom: fig.fandom,
    edition: fig.edition,
    description: fig.description,
    price: fig.price,
    gradientFrom: '#1E293B',
    gradientTo: '#0F172A',
    labelBg: '#334155',
    image: fig.image,
    fandomChannel: {
      fandomLabel: fig.fandomLinkLabel,
      youtuberName: 'Curadoria de Fandom',
      youtuberHandle: '@fichanerd42',
    },
  };
}

export async function fetchCatalogApiFigures(
  targetSource: ApiSourceId,
  searchText: string,
  limit = 12
): Promise<ApiFigureRecord[]> {
  const cleanQ = searchText.trim() || 'zelda';

  if (targetSource === 'amiibo') {
    const res = await fetch(
      `https://www.amiiboapi.com/api/amiibo/?name=${encodeURIComponent(cleanQ)}`
    );
    if (!res.ok) throw new Error('Catálogo de figuras indisponível no momento.');
    const data = (await res.json()) as {
      amiibo?: {
        head: string;
        tail: string;
        name: string;
        gameSeries: string;
        amiiboSeries: string;
        type: string;
        image: string;
      }[];
    };
    return (data.amiibo || []).slice(0, limit).map((a) => ({
      id: `amiibo-${a.head}-${a.tail}`,
      source: 'amiibo',
      sourceLabel: 'Capa Oficial',
      title: `Figure ${a.name}`,
      fandom: a.gameSeries || a.amiiboSeries,
      fandomLinkLabel: inferFandomLink(
        `${a.name} ${a.gameSeries}`,
        `Fandom ${a.gameSeries || 'Games'}`
      ),
      edition: `${a.amiiboSeries} · ${a.type}`,
      description: `Edição de ${a.amiiboSeries} (${a.gameSeries}) vinculada ao fandom para sua coleção.`,
      genre: 'Games & eSports',
      wishlistCategory: 'Figures',
      price: deterministicPrice(a.name, 129, 329),
      image: a.image,
    }));
  }

  if (targetSource === 'jikan') {
    const res = await fetch(
      `https://api.jikan.moe/v4/characters?q=${encodeURIComponent(cleanQ)}&limit=${limit}`
    );
    if (!res.ok) throw new Error('Catálogo de personagens ocupado no momento.');
    const data = (await res.json()) as {
      data?: {
        mal_id: number;
        name: string;
        name_kanji?: string;
        about?: string;
        favorites?: number;
        url: string;
        images?: { jpg?: { image_url?: string } };
      }[];
    };
    return (data.data || [])
      .filter((c) => c.images?.jpg?.image_url)
      .slice(0, limit)
      .map((c) => ({
        id: `jikan-${c.mal_id}`,
        source: 'jikan',
        sourceLabel: 'Personagem Geek',
        title: c.name,
        fandom: c.name_kanji ? `${c.name} (${c.name_kanji})` : 'Anime & Mangá',
        fandomLinkLabel: inferFandomLink(
          `${c.name} ${c.about || ''}`,
          `Fandom ${c.name}`
        ),
        edition: c.name_kanji ? `Personagem · ${c.name_kanji}` : 'Personagem Geek',
        description:
          c.about?.slice(0, 140).trim() ||
          'Personagem geek sugerido para compor sua coleção e vincular ao fandom.',
        genre: 'Anime & Mangá',
        wishlistCategory: 'Figures',
        price: deterministicPrice(c.name, 149, 449),
        image: c.images?.jpg?.image_url || '',
      }));
  }

  if (targetSource === 'anilist') {
    const gqlQuery = `
      query ($search: String, $perPage: Int) {
        Page(perPage: $perPage) {
          media(search: $search, sort: POPULARITY_DESC) {
            id
            type
            format
            title {
              romaji
              english
            }
            description(asHtml: false)
            coverImage {
              large
              medium
            }
          }
        }
      }
    `;
    const res = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        query: gqlQuery,
        variables: { search: cleanQ, perPage: limit },
      }),
    });
    if (!res.ok) throw new Error('Catálogo de obras indisponível no momento.');
    const data = (await res.json()) as {
      data?: {
        Page?: {
          media?: {
            id: number;
            type?: string;
            format?: string;
            title?: { romaji?: string; english?: string };
            description?: string;
            coverImage?: { large?: string; medium?: string };
          }[];
        };
      };
    };
    return (data.data?.Page?.media || [])
      .filter((m) => m.coverImage?.large || m.coverImage?.medium)
      .slice(0, limit)
      .map((m) => {
        const displayTitle =
          m.title?.english || m.title?.romaji || 'Obra Geek';
        const cleanDesc = (m.description || '')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 140);
        return {
          id: `anilist-${m.id}`,
          source: 'anilist',
          sourceLabel: 'Capa de Obra',
          title: displayTitle,
          fandom: m.title?.romaji || displayTitle,
          fandomLinkLabel: inferFandomLink(
            displayTitle,
            `Fandom ${displayTitle}`
          ),
          edition: `${m.format || m.type || 'Série'} · Capa Oficial`,
          description:
            cleanDesc ||
            'Obra sugerida no catálogo oficial para sua ficha de interesses e fandom.',
          genre: 'Anime & Mangá',
          wishlistCategory: m.type === 'MANGA' ? 'Mangás & HQs' : 'Figures',
          price: deterministicPrice(displayTitle, 119, 369),
          image: m.coverImage?.large || m.coverImage?.medium || '',
        };
      });
  }

  const res = await fetch(
    `https://api.scryfall.com/cards/search?q=${encodeURIComponent(cleanQ)}`
  );
  if (!res.ok) {
    throw new Error('Nenhuma carta ou edição encontrada no catálogo.');
  }
  const data = (await res.json()) as {
    data?: {
      id: string;
      name: string;
      set_name: string;
      type_line: string;
      oracle_text?: string;
      prices?: { usd?: string | null };
      image_uris?: { art_crop?: string; normal?: string };
    }[];
  };
  return (data.data || [])
    .filter((card) => card.image_uris?.art_crop || card.image_uris?.normal)
    .slice(0, limit)
    .map((card) => {
      const usd = card.prices?.usd ? parseFloat(card.prices.usd) : 0;
      const brl =
        usd > 0
          ? Math.max(29.9, Number((usd * 5.6).toFixed(2)))
          : deterministicPrice(card.name, 49, 219);
      return {
        id: `scryfall-${card.id}`,
        source: 'scryfall',
        sourceLabel: 'Capa Oficial',
        title: card.name,
        fandom: card.set_name,
        fandomLinkLabel: inferFandomLink(
          `magic ${card.name} ${card.type_line}`,
          'Fandom MTG Commander'
        ),
        edition: card.type_line,
        description:
          card.oracle_text?.slice(0, 130).trim() ||
          `Edição ${card.set_name} do catálogo de RPG e cartas.`,
        genre: 'RPG & Fantasia',
        wishlistCategory: 'RPG de Mesa',
        price: brl,
        image: card.image_uris?.art_crop || card.image_uris?.normal || '',
      };
    });
}

function withTimeout<T>(promise: Promise<T>, ms = 2500): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

export async function searchUnifiedCatalogIcons(
  searchText: string,
  limit = 6
): Promise<ApiFigureRecord[]> {
  const cleanQ = searchText.trim() || 'zelda';
  const lowerQ = cleanQ.toLowerCase();

  const settled = await Promise.allSettled([
    withTimeout(fetchCatalogApiFigures('anilist', cleanQ, 3), 2500),
    withTimeout(fetchCatalogApiFigures('amiibo', cleanQ, 3), 2500),
    withTimeout(fetchCatalogApiFigures('jikan', cleanQ, 3), 2500),
    withTimeout(fetchCatalogApiFigures('scryfall', cleanQ, 2), 2500),
  ]);

  const buckets = settled.map((r) => (r.status === 'fulfilled' ? r.value : []));
  const combined: ApiFigureRecord[] = [];
  const seenImages = new Set<string>();

  for (let round = 0; round < 4 && combined.length < limit; round += 1) {
    for (const bucket of buckets) {
      const item = bucket[round];
      if (item && item.image && !seenImages.has(item.image)) {
        seenImages.add(item.image);
        combined.push(item);
        if (combined.length >= limit) break;
      }
    }
  }

  // Augment remaining slots with matching local catalog items
  if (combined.length < limit) {
    const localMatches = STORE_OFFERS.filter(
      (offer) =>
        offer.title.toLowerCase().includes(lowerQ) ||
        offer.category.toLowerCase().includes(lowerQ)
    );
    const localEntMatches = ENTERTAINMENT_CATALOG.filter(
      (ent) =>
        ent.image &&
        (ent.title.toLowerCase().includes(lowerQ) ||
          ent.fandom.toLowerCase().includes(lowerQ) ||
          ent.genre.toLowerCase().includes(lowerQ))
    );

    const localPool: ApiFigureRecord[] = [
      ...localMatches.map((o) => ({
        id: `store-${o.id}`,
        source: 'amiibo' as ApiSourceId,
        sourceLabel: 'Sugestão de Catálogo',
        title: o.title,
        fandom: o.category,
        fandomLinkLabel: `Fandom ${o.category}`,
        edition: o.tag,
        description: `Sugestão visual para coleção e ficha de interesses.`,
        genre: 'Games & eSports' as EntertainmentGenre,
        wishlistCategory: o.category,
        price: o.price,
        image: o.image,
      })),
      ...localEntMatches.map((e) => ({
        id: `ent-${e.id}`,
        source: 'jikan' as ApiSourceId,
        sourceLabel: 'Sugestão de Catálogo',
        title: e.title,
        fandom: e.fandom,
        fandomLinkLabel: e.fandomChannel?.fandomLabel || `Fandom ${e.fandom}`,
        edition: e.edition,
        description: e.description,
        genre: e.genre,
        wishlistCategory: e.wishlistCategory,
        price: e.price,
        image: e.image || '',
      })),
    ];

    for (const item of localPool) {
      if (item.image && !seenImages.has(item.image)) {
        seenImages.add(item.image);
        combined.push(item);
        if (combined.length >= limit) break;
      }
    }

    // Final fallback to curated store items if still below limit
    if (combined.length < limit) {
      for (const o of STORE_OFFERS) {
        if (o.image && !seenImages.has(o.image)) {
          seenImages.add(o.image);
          combined.push({
            id: `fallback-${o.id}`,
            source: 'amiibo',
            sourceLabel: o.storeName,
            title: o.title,
            fandom: o.category,
            fandomLinkLabel: `Fandom ${o.category}`,
            edition: o.tag,
            description: `Item de wishlist & catálogo (${o.storeName}).`,
            genre: 'Games & eSports',
            wishlistCategory: o.category,
            price: o.price,
            image: o.image,
          });
          if (combined.length >= limit) break;
        }
      }
    }
  }

  return combined.slice(0, limit);
}

export function FandomApiCatalog({
  collections,
  wishlistItems,
  equippedTitles,
  onSaveToWishlist,
  onImportToBoxNerd,
  onOpenFandomPartner,
}: FandomApiCatalogProps) {
  const [source, setSource] = useState<ApiSourceId>('amiibo');
  const [query, setQuery] = useState('zelda');
  const [items, setItems] = useState<ApiFigureRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [targetCollectionId, setTargetCollectionId] = useState(
    collections[0]?.id || ''
  );

  const currentSourceMeta =
    API_SOURCES.find((s) => s.id === source) || API_SOURCES[0];

  const fetchFigures = async (targetSource: ApiSourceId, searchText: string) => {
    setLoading(true);
    setErrorMsg('');

    try {
      const mapped = await fetchCatalogApiFigures(targetSource, searchText, 12);
      setItems(mapped);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Erro ao consultar a API pública.'
      );
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFigures(source, query);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchFigures(source, query);
  };

  return (
    <div className="space-y-5">
      {/* API Source Selector & Search */}
      <section className="bg-white border border-neutral-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-neutral-500">
              <Globe className="w-3.5 h-3.5 text-[#10B981]" />
              <span>Catálogo Integrado: {currentSourceMeta.endpointLabel}</span>
            </div>
            <h2 className="font-display text-lg font-extrabold text-neutral-950 mt-0.5">
              Catálogo de Capas, Personagens & Colecionáveis (Link com Fandom)
            </h2>
            <p className="text-xs text-neutral-600 mt-0.5">
              Busque capas e personagens oficiais no catálogo, salve nas suas Curtidas, equipe na BoxNerd ou vincule ao fandom geek.
            </p>
          </div>

          <select
            value={targetCollectionId}
            onChange={(e) => setTargetCollectionId(e.target.value)}
            aria-label="Pasta destino na Wishlist"
            className="h-9 px-3 text-xs rounded-lg border border-neutral-200 bg-neutral-50 text-neutral-800 focus:outline-none focus:border-neutral-400 shrink-0"
          >
            {collections.map((c) => (
              <option key={c.id} value={c.id}>
                Salvar em: {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Source Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          {API_SOURCES.map((src) => {
            const active = source === src.id;
            return (
              <button
                key={src.id}
                type="button"
                onClick={() => {
                  setSource(src.id);
                  setQuery(src.defaultQuery);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0A0A0C] text-[#65FF00]'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
              >
                {src.label}
              </button>
            );
          })}
        </div>

        {/* Live Search Form + Quick Tags */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <form onSubmit={handleSubmit} className="flex items-center gap-2 flex-1">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar figura, personagem ou franquia na API..."
                className="w-full h-9 pl-9 pr-3 text-xs rounded-lg border border-neutral-200 bg-neutral-50 text-neutral-900 focus:bg-white focus:outline-none focus:border-neutral-400"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="h-9 px-4 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 disabled:opacity-50 whitespace-nowrap"
            >
              {loading ? 'Buscando...' : 'Buscar na API'}
            </button>
          </form>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {currentSourceMeta.quickQueries.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => {
                  setQuery(tag);
                  fetchFigures(source, tag);
                }}
                className="px-2.5 py-1 rounded-md border border-neutral-200 bg-neutral-50 text-[11px] font-medium text-neutral-700 hover:border-neutral-400 whitespace-nowrap capitalize"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Results Grid */}
      {loading ? (
        <div className="bg-white border border-neutral-200 rounded-2xl p-12 flex flex-col items-center justify-center gap-2 text-neutral-500">
          <Loader2 className="w-6 h-6 animate-spin text-neutral-900" />
          <p className="text-xs font-medium">
            Consultando catálogo de figuras em {currentSourceMeta.label}...
          </p>
        </div>
      ) : errorMsg ? (
        <div className="bg-white border border-neutral-200 rounded-2xl p-8 text-center space-y-2">
          <p className="text-sm font-bold text-neutral-950">{errorMsg}</p>
          <p className="text-xs text-neutral-500">
            Tente outro termo de busca ou alterne entre as categorias de catálogo acima.
          </p>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-neutral-200 rounded-2xl p-8 text-center text-xs text-neutral-500">
          Nenhuma figura encontrada para "{query}". Tente termos como zelda, mario, luffy ou dragon.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((fig) => {
            const inWishlist = wishlistItems.some((w) => w.title === fig.title);
            const inBoxNerd = equippedTitles.includes(fig.title);

            return (
              <article
                key={fig.id}
                className="bg-white border border-neutral-200 rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-48 bg-neutral-100 border-b border-neutral-200 p-3 flex items-center justify-center overflow-hidden">
                    <SafeImage
                      src={fig.image}
                      alt={fig.title}
                      className="max-h-full max-w-full object-contain rounded"
                      fallbackLabel={fig.title}
                    />
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#0A0A0C] text-[#65FF00] text-[10px] font-mono font-bold">
                      {fig.sourceLabel}
                    </span>
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-white/95 border border-neutral-200 text-neutral-900 text-[10px] font-mono font-bold tabular-nums">
                      {formatBRL(fig.price)}
                    </span>
                  </div>

                  <div className="p-4 space-y-2">
                    <h3 className="font-display text-sm sm:text-base font-bold text-neutral-950 truncate">
                      {fig.title}
                    </h3>
                    <p className="text-[11px] font-medium text-neutral-500 truncate">
                      {fig.fandom} · {fig.edition}
                    </p>
                    <p className="text-xs text-neutral-600 line-clamp-2 leading-relaxed">
                      {fig.description}
                    </p>

                    {/* Direct Fandom Linkage Button */}
                    <button
                      type="button"
                      onClick={() => onOpenFandomPartner(fig.fandomLinkLabel)}
                      className="w-full mt-1 px-2.5 py-2 rounded-lg bg-neutral-50 border border-neutral-200 hover:border-[#0A0A0C] text-left flex items-center justify-between gap-2 transition-colors group"
                    >
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-neutral-800 truncate">
                        <Sparkles className="w-3.5 h-3.5 text-[#7C3AED] shrink-0" />
                        <span className="truncate">
                          Linkar Fandom: {fig.fandomLinkLabel}
                        </span>
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 text-neutral-400 group-hover:text-neutral-950 shrink-0" />
                    </button>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-3 border-t border-neutral-100 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onSaveToWishlist(
                        fig,
                        targetCollectionId || collections[0]?.id || ''
                      )
                    }
                    className={`py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                      inWishlist
                        ? 'bg-[#65FF00] text-[#0A0A0C]'
                        : 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200'
                    }`}
                  >
                    {inWishlist ? (
                      <>
                        <Heart className="w-3.5 h-3.5 fill-[#0A0A0C]" />
                        <span>Na Wishlist</span>
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>+ Wishlist</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onImportToBoxNerd(fig)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                      inBoxNerd
                        ? 'bg-[#10B981] text-white'
                        : 'bg-[#0A0A0C] text-[#65FF00] hover:bg-neutral-800'
                    }`}
                  >
                    {inBoxNerd ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Na BoxNerd</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ BoxNerd</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
