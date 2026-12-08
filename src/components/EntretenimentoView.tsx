import { useState } from 'react';
import {
  Bookmark,
  BookmarkPlus,
  Check,
  ExternalLink,
  Gamepad2,
  Heart,
  List,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Tv,
} from 'lucide-react';
import { COMMUNITY_BOXNERDS } from '../data/seed';
import {
  CollectionBoard,
  EntertainmentGenre,
  EntertainmentItem,
  ItemCategory,
  WishlistItem,
} from '../types';
import { ArcadeAvatar } from './ArcadeAvatar';
import { SafeImage } from './SafeImage';

interface EntretenimentoViewProps {
  catalog: EntertainmentItem[];
  slots: (string | null)[];
  collections: CollectionBoard[];
  wishlistItems: WishlistItem[];
  userLevel: number;
  searchQuery: string;
  onEquipSlot: (itemId: string) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onClearSlots: () => void;
  onSaveBoxNerd: () => void;
  onSaveToWishlist: (item: EntertainmentItem, collectionId: string) => void;
  onUpdateCatalogItem: (
    itemId: string,
    updates: Partial<
      Pick<EntertainmentItem, 'title' | 'fandom' | 'genre' | 'edition' | 'description'>
    >
  ) => void;
  onDeleteCatalogItem: (itemId: string) => void;
  onOpenCreateModal: () => void;
  onOpenCurtidasPerfil: () => void;
  onOpenFandomPartner: (fandomLabel: string) => void;
  onOpenUserProfile: (username: string) => void;
}

const GENRES: ('Todos' | EntertainmentGenre)[] = [
  'Todos',
  'Anime & Mangá',
  'Games & eSports',
  'Cinema & Séries',
  'RPG & Fantasia',
];

export function EntretenimentoView({
  catalog,
  slots,
  collections,
  wishlistItems,
  userLevel,
  searchQuery,
  onEquipSlot,
  onRemoveSlot,
  onClearSlots,
  onSaveBoxNerd,
  onSaveToWishlist,
  onUpdateCatalogItem,
  onDeleteCatalogItem,
  onOpenCreateModal,
  onOpenCurtidasPerfil,
  onOpenFandomPartner,
  onOpenUserProfile,
}: EntretenimentoViewProps) {
  const [selectedGenre, setSelectedGenre] = useState<'Todos' | EntertainmentGenre>('Todos');
  const [viewMode, setViewMode] = useState<'grade' | 'lista'>('grade');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(
    catalog[0]?.id || null
  );
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number | null>(null);

  // Inline item editor state (personalização de perfil sem preços)
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editFandom, setEditFandom] = useState('');
  const [editGenre, setEditGenre] = useState<EntertainmentGenre>('Anime & Mangá');
  const [editEdition, setEditEdition] = useState('');
  const [editDescription, setEditDescription] = useState('');

  const startEditingItem = (item: EntertainmentItem) => {
    setSelectedItemId(item.id);
    setSelectedSlotIndex(null);
    setEditingItemId(item.id);
    setEditTitle(item.title);
    setEditFandom(item.fandom);
    setEditGenre(item.genre);
    setEditEdition(item.edition);
    setEditDescription(item.description);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItemId || !editTitle.trim()) return;
    onUpdateCatalogItem(editingItemId, {
      title: editTitle.trim(),
      fandom: editFandom.trim() || 'Fandom Geral',
      genre: editGenre,
      edition: editEdition.trim() || 'Personalizado',
      description: editDescription.trim(),
    });
    setEditingItemId(null);
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredCatalog = catalog.filter((item) => {
    const matchesGenre =
      selectedGenre === 'Todos' || item.genre === selectedGenre;
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.fandom.toLowerCase().includes(q) ||
      item.genre.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q);
    return matchesGenre && matchesSearch;
  });

  const filledCount = slots.filter(Boolean).length;
  const selectedItem =
    catalog.find((item) => item.id === selectedItemId) || filteredCatalog[0] || catalog[0];

  const isSelectedInWishlist = selectedItem
    ? wishlistItems.some((w) => w.title === selectedItem.title)
    : false;

  const isSelectedEquipped = selectedItem
    ? slots.includes(selectedItem.id)
    : false;

  const handleTileClick = (item: EntertainmentItem) => {
    setSelectedItemId(item.id);
    setSelectedSlotIndex(null);
  };

  const handleSlotClick = (slotIdx: number, itemId: string | null) => {
    setSelectedSlotIndex(slotIdx);
    if (itemId) {
      setSelectedItemId(itemId);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header: Ficha de Interesses (sem preços) + acesso às Curtidas no Perfil */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-950">
            Ficha de Interesses
          </h1>
          <p className="text-xs sm:text-sm text-neutral-600 mt-1">
            Escolha gostos e referências para montar a ficha de interesses do seu perfil (sem valores de loja). Seus desejos salvos ficam em Curtidas no Perfil.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenCurtidasPerfil}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-neutral-200 bg-white text-neutral-800 hover:border-neutral-900 transition-colors whitespace-nowrap"
          >
            <Bookmark className="w-3.5 h-3.5 text-[#10B981]" />
            <span>Curtidas no Perfil ({wishlistItems.length})</span>
          </button>

          <button
            type="button"
            onClick={onOpenCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0A0A0C] text-[#65FF00] hover:bg-neutral-800 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Criar Grupo + Coleção</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setViewMode((prev) => (prev === 'lista' ? 'grade' : 'lista'))
            }
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
              viewMode === 'lista'
                ? 'bg-[#0A0A0C] text-[#65FF00] border-[#0A0A0C]'
                : 'bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400 hover:text-neutral-950'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Lista Completa ({filteredCatalog.length})</span>
          </button>
        </div>
      </div>

      {/* Genre Filter Pills */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto pb-1"
        role="tablist"
        aria-label="Filtrar entretenimento por categoria"
      >
        {GENRES.map((genre) => {
          const active = selectedGenre === genre;
          return (
            <button
              key={genre}
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedGenre(genre)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#0A0A0C] text-[#65FF00]'
                  : 'bg-white text-neutral-600 border border-neutral-200 hover:text-neutral-950'
              }`}
            >
              {genre}
            </button>
          );
        })}
      </div>

      {/* Interactive Dark BoxNerd Showcase (Screenshot faithful) */}
      <section
        aria-label="Catálogo e Vitrine BoxNerd"
        className="bg-[#12131A] text-white border border-neutral-800 rounded-2xl p-4 sm:p-6 space-y-6 shadow-sm"
      >
        {/* Top Catalog: Either 6-col Monogram Grid (Screenshot) or Editorial List */}
        {catalog.length === 0 ? (
          <div className="py-10 px-4 text-center space-y-3 rounded-xl border border-dashed border-white/15 bg-white/[0.02]">
            <p className="text-sm font-semibold text-white">
              Ficha de Interesses zerada
            </p>
            <p className="text-xs text-neutral-400 max-w-md mx-auto">
              Nenhum item pré-cadastrado. Use <strong className="text-neutral-200">+ Criar Grupo + Coleção</strong> e marque a opção de adicionar à Ficha de Interesses para cadastrar seu primeiro item.
            </p>
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#65FF00] text-[#0A0A0C] hover:bg-[#57dd00] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Criar primeiro interesse</span>
            </button>
          </div>
        ) : filteredCatalog.length === 0 ? (
          <div className="py-10 text-center text-sm text-neutral-400">
            Nenhum item de entretenimento encontrado para essa busca.
          </div>
        ) : viewMode === 'grade' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
            {filteredCatalog.map((item) => {
              const isSelected = selectedItem?.id === item.id;
              const isEquipped = slots.includes(item.id);
              const inWishlist = wishlistItems.some(
                (w) => w.title === item.title
              );

              return (
                <div
                  key={item.id}
                  className={`rounded-xl overflow-hidden border transition-all flex flex-col ${
                    isSelected
                      ? 'border-[#65FF00] ring-2 ring-[#65FF00]/40'
                      : 'border-white/10 hover:border-white/30'
                  }`}
                >
                  <button
                    onClick={() => handleTileClick(item)}
                    className="relative aspect-[4/3] w-full flex items-center justify-center focus:outline-none group overflow-hidden"
                    style={{
                      background: `linear-gradient(145deg, ${item.gradientFrom}, ${item.gradientTo})`,
                    }}
                  >
                    {item.image ? (
                      <SafeImage
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-cover transition-transform duration-150 group-hover:scale-105"
                        fallbackLabel={item.monogram}
                      />
                    ) : (
                      <span className="font-display text-3xl sm:text-4xl font-extrabold text-white/95 select-none transition-transform duration-150 group-hover:scale-110">
                        {item.monogram}
                      </span>
                    )}

                    {/* Top-right action badge like screenshot */}
                    <span
                      className={`absolute top-2 right-2 w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold ${
                        isEquipped
                          ? 'bg-[#65FF00] text-[#0A0A0C]'
                          : 'bg-black/45 text-white/80'
                      }`}
                      title={isEquipped ? 'Na sua BoxNerd' : 'Clique para inspecionar'}
                    >
                      {isEquipped ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Gamepad2 className="w-3.5 h-3.5" />
                      )}
                    </span>

                    {inWishlist && (
                      <span
                        className="absolute top-2 left-2 w-5 h-5 rounded-full bg-black/50 flex items-center justify-center"
                        title="Salvo nas Curtidas do Perfil"
                      >
                        <Heart className="w-3 h-3 text-[#65FF00] fill-[#65FF00]" />
                      </span>
                    )}
                  </button>

                  {/* Colored Footer Ribbon */}
                  <button
                    onClick={() => onEquipSlot(item.id)}
                    title="Clique para equipar na BoxNerd"
                    className="w-full px-2.5 py-2 text-left text-[11px] font-semibold text-white truncate transition-opacity hover:opacity-90 flex items-center justify-between gap-1"
                    style={{ backgroundColor: item.labelBg }}
                  >
                    <span className="truncate">{item.title}</span>
                    <Plus className="w-3 h-3 shrink-0 opacity-80" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          /* Clean Entertainment List View */
          <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#0D0E13] overflow-hidden">
            {filteredCatalog.map((item, idx) => {
              const isEquipped = slots.includes(item.id);
              const inWishlist = wishlistItems.some(
                (w) => w.title === item.title
              );
              const isSelected = selectedItem?.id === item.id;

              return (
                <div
                  key={item.id}
                  onClick={() => handleTileClick(item)}
                  className={`p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer transition-colors ${
                    isSelected ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <span className="font-mono text-xs text-neutral-500 w-5 shrink-0 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>

                    <div
                      className="w-12 h-12 rounded-lg flex items-center justify-center font-display text-lg font-extrabold text-white shrink-0 border border-white/15 overflow-hidden"
                      style={{
                        background: `linear-gradient(145deg, ${item.gradientFrom}, ${item.gradientTo})`,
                      }}
                    >
                      {item.image ? (
                        <SafeImage
                          src={item.image}
                          alt={item.title}
                          className="w-full h-full object-cover"
                          fallbackLabel={item.monogram}
                        />
                      ) : (
                        item.monogram
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-sm sm:text-base font-bold text-white truncate">
                          {item.title}
                        </h2>
                        <span className="text-[11px] text-neutral-400">
                          {item.genre} · {item.fandom}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-400 mt-0.5 line-clamp-1">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-2 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => startEditingItem(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 text-neutral-200 hover:bg-white/20 transition-colors whitespace-nowrap"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onSaveToWishlist(item, collections[0]?.id || '')
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        inWishlist
                          ? 'bg-[#65FF00] text-[#0A0A0C]'
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${
                          inWishlist ? 'fill-[#0A0A0C]' : ''
                        }`}
                      />
                      <span>{inWishlist ? 'Na Wishlist' : 'Curtir'}</span>
                    </button>

                    <button
                      onClick={() => onEquipSlot(item.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        isEquipped
                          ? 'border border-[#65FF00] text-[#65FF00]'
                          : 'bg-[#65FF00] text-[#0A0A0C] hover:bg-[#5ae000]'
                      }`}
                    >
                      {isEquipped ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Na BoxNerd</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Equipar Slot</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Bottom 16-Slot Circular BoxNerd Tray + DESCRIÇÃO Box (Exact Screenshot Match) */}
        <div className="pt-4 border-t border-white/10 grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start">
          {/* 16 Slots Tray (2 rows x 8 circular slots) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#65FF00]" />
                <h2 className="font-display text-sm font-bold text-white">
                  Sua BoxNerd de Entretenimento
                </h2>
              </div>
              <span className="font-mono text-xs text-neutral-400 tabular-nums">
                {filledCount} / 16
              </span>
            </div>

            <div className="grid grid-cols-8 gap-2.5 sm:gap-3 max-w-xl">
              {slots.map((itemId, idx) => {
                const slotItem = itemId
                  ? catalog.find((c) => c.id === itemId)
                  : undefined;
                const isSlotSelected = selectedSlotIndex === idx;

                return (
                  <button
                    key={idx}
                    onClick={() => handleSlotClick(idx, itemId)}
                    aria-label={
                      slotItem
                        ? `Espaço ${idx + 1}: ${slotItem.title}`
                        : `Espaço ${idx + 1} vazio`
                    }
                    className={`aspect-square w-full rounded-full flex items-center justify-center transition-transform focus:outline-none overflow-hidden ${
                      slotItem
                        ? 'text-white font-display font-extrabold text-sm sm:text-base shadow-md hover:scale-105 border-2'
                        : 'border border-dashed border-neutral-700 bg-white/[0.02] hover:border-neutral-500'
                    } ${
                      isSlotSelected
                        ? 'border-[#65FF00] ring-2 ring-[#65FF00]/50'
                        : slotItem
                        ? 'border-white/25'
                        : ''
                    }`}
                    style={
                      slotItem
                        ? {
                            background: `linear-gradient(145deg, ${slotItem.gradientFrom}, ${slotItem.gradientTo})`,
                          }
                        : undefined
                    }
                  >
                    {slotItem ? (
                      slotItem.image ? (
                        <SafeImage
                          src={slotItem.image}
                          alt={slotItem.title}
                          className="w-full h-full object-cover"
                          fallbackLabel={slotItem.monogram}
                        />
                      ) : (
                        slotItem.monogram
                      )
                    ) : (
                      ''
                    )}
                  </button>
                );
              })}
            </div>

            {/* Action Buttons matching screenshot */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={onSaveBoxNerd}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#65FF00] text-[#0A0A0C] text-xs font-bold hover:bg-[#5ce600] transition-colors whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Salvar minha BoxNerd</span>
                </button>

                <button
                  onClick={onClearSlots}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 text-neutral-200 text-xs font-semibold hover:bg-white/20 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Esvaziar</span>
                </button>
              </div>

              <div className="flex items-center gap-2.5 text-xs">
                <span className="font-mono text-neutral-400 tabular-nums">
                  Nível {userLevel}
                </span>
              </div>
            </div>
          </div>

          {/* Right DESCRIÇÃO Inspector Panel */}
          <div className="rounded-xl border border-white/15 bg-[#0D0E13] p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
                Descrição
              </span>
              {selectedSlotIndex !== null && (
                <span className="text-[11px] font-mono text-[#65FF00] tabular-nums">
                  Espaço #{selectedSlotIndex + 1}
                </span>
              )}
            </div>

            {selectedSlotIndex !== null && !slots[selectedSlotIndex] ? (
              <div className="space-y-3 py-2">
                <p className="text-xs text-neutral-300 leading-relaxed">
                  Espaço #{selectedSlotIndex + 1} está vazio. Clique em qualquer card da grade acima para equipar aqui.
                </p>
              </div>
            ) : selectedItem && editingItemId === selectedItem.id ? (
              <form onSubmit={handleSaveEdit} className="space-y-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] text-neutral-400">Título</label>
                  <input
                    type="text"
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full h-8 px-2.5 text-xs rounded-lg bg-[#161822] border border-white/15 text-white focus:outline-none focus:border-[#65FF00]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[11px] text-neutral-400">Fandom</label>
                    <input
                      type="text"
                      value={editFandom}
                      onChange={(e) => setEditFandom(e.target.value)}
                      className="w-full h-8 px-2.5 text-xs rounded-lg bg-[#161822] border border-white/15 text-white focus:outline-none focus:border-[#65FF00]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-neutral-400">Detalhe</label>
                    <input
                      type="text"
                      value={editEdition}
                      onChange={(e) => setEditEdition(e.target.value)}
                      className="w-full h-8 px-2.5 text-xs rounded-lg bg-[#161822] border border-white/15 text-white focus:outline-none focus:border-[#65FF00]"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-neutral-400">Categoria</label>
                  <select
                    value={editGenre}
                    onChange={(e) => setEditGenre(e.target.value as EntertainmentGenre)}
                    className="w-full h-8 px-2.5 text-xs rounded-lg bg-[#161822] border border-white/15 text-white focus:outline-none focus:border-[#65FF00]"
                  >
                    {GENRES.filter((g) => g !== 'Todos').map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-neutral-400">Descrição</label>
                  <textarea
                    rows={3}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full p-2.5 text-xs rounded-lg bg-[#161822] border border-white/15 text-white focus:outline-none focus:border-[#65FF00] resize-none"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = selectedItem.id;
                      setEditingItemId(null);
                      setSelectedSlotIndex(null);
                      setSelectedItemId(null);
                      onDeleteCatalogItem(targetId);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/20 border border-red-500/40 text-xs font-semibold text-red-300 hover:bg-red-500/30 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Excluir</span>
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingItemId(null)}
                      className="px-3 py-1.5 rounded-lg bg-white/10 text-xs font-semibold text-neutral-200 hover:bg-white/20"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-[#65FF00] text-[#0A0A0C] text-xs font-bold hover:bg-[#5ce600]"
                    >
                      Salvar Edição
                    </button>
                  </div>
                </div>
              </form>
            ) : selectedItem ? (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-lg flex items-center justify-center font-display text-lg font-extrabold text-white shrink-0 border border-white/20 overflow-hidden"
                      style={{
                        background: `linear-gradient(145deg, ${selectedItem.gradientFrom}, ${selectedItem.gradientTo})`,
                      }}
                    >
                      {selectedItem.image ? (
                        <SafeImage
                          src={selectedItem.image}
                          alt={selectedItem.title}
                          className="w-full h-full object-cover"
                          fallbackLabel={selectedItem.monogram}
                        />
                      ) : (
                        selectedItem.monogram
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold text-white truncate">
                        {selectedItem.title}
                      </h3>
                      <p className="text-[11px] text-neutral-400 truncate">
                        {selectedItem.fandom} · {selectedItem.edition}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => startEditingItem(selectedItem)}
                    title="Editar item da lista"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white shrink-0"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Editar</span>
                  </button>
                </div>

                <p className="text-xs text-neutral-300 leading-relaxed">
                  {selectedItem.description}
                </p>

                <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                  <span className="text-neutral-400">{selectedItem.genre}</span>
                  <span className="text-[11px] font-mono text-[#65FF00] truncate">
                    Ficha de Interesses do Perfil
                  </span>
                </div>

                {/* Links para Fandoms & Canais Temáticos */}
                {selectedItem.fandomChannel && (
                  <button
                    onClick={() =>
                      onOpenFandomPartner(selectedItem.fandomChannel!.fandomLabel)
                    }
                    className="w-full p-2.5 rounded-lg bg-white/[0.04] border border-white/10 hover:border-[#65FF00]/60 transition-colors flex items-center justify-between gap-2 text-left group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-md bg-[#65FF00]/15 text-[#65FF00] flex items-center justify-center shrink-0">
                        <Tv className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-white truncate group-hover:text-[#65FF00]">
                          {selectedItem.fandomChannel.fandomLabel}
                        </p>
                        <p className="text-[10px] text-neutral-400 truncate">
                          Canal de Fandom: {selectedItem.fandomChannel.youtuberName} ({selectedItem.fandomChannel.youtuberHandle})
                        </p>
                      </div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-neutral-400 group-hover:text-[#65FF00] shrink-0" />
                  </button>
                )}

                {/* Actions: Save to Wishlist Simples or Equip/Remove Slot */}
                <div className="pt-1">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() =>
                        onSaveToWishlist(selectedItem, collections[0]?.id || '')
                      }
                      className={`py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                        isSelectedInWishlist
                          ? 'bg-[#65FF00] text-[#0A0A0C]'
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      <span>
                        {isSelectedInWishlist ? 'Na Wishlist' : 'Salvar Desejo'}
                      </span>
                    </button>

                    {selectedSlotIndex !== null && slots[selectedSlotIndex] ? (
                      <button
                        onClick={() => {
                          onRemoveSlot(selectedSlotIndex);
                          setSelectedSlotIndex(null);
                        }}
                        className="py-2 px-3 rounded-lg bg-red-500/20 text-red-300 hover:bg-red-500/30 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Tirar do Slot</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => onEquipSlot(selectedItem.id)}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                          isSelectedEquipped
                            ? 'border border-[#65FF00] text-[#65FF00]'
                            : 'bg-[#65FF00] text-[#0A0A0C]'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isSelectedEquipped ? 'Equipar +' : 'Na BoxNerd'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-neutral-400 leading-relaxed">
                {catalog.length === 0
                  ? 'Sua Ficha de Interesses está vazia. Adicione seu primeiro interesse pelo botão "+ Criar Grupo + Coleção".'
                  : 'Clique num item ou num espaço da sua BoxNerd pra ver os detalhes.'}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* BOXNERD DA GALERA (Community Entertainment Lists) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-extrabold text-neutral-950">
              BoxNerd da Galera
            </h2>
            <p className="text-xs text-neutral-500">
              Listas de entretenimento montadas por outros colecionadores da rede. Clique em qualquer item para inspecionar ou curtir.
            </p>
          </div>
        </div>

        {COMMUNITY_BOXNERDS.length === 0 ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center text-xs text-neutral-500">
            Nenhuma outra BoxNerd pública ainda — você é o 1º colecionador a montar sua vitrine acima!
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {COMMUNITY_BOXNERDS.map((box) => {
            const boxItems = box.itemIds
              .map((id) => catalog.find((c) => c.id === id))
              .filter((x): x is EntertainmentItem => Boolean(x));

            return (
              <article
                key={box.id}
                className="bg-white border border-neutral-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <button
                  type="button"
                  onClick={() => onOpenUserProfile(box.username)}
                  title={`Visitar perfil de ${box.displayName}`}
                  className="flex items-center gap-3 text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0A0C] rounded-lg p-1 -m-1 hover:bg-neutral-50 transition-colors"
                >
                  <div className="transition-transform duration-150 group-hover:scale-105 shrink-0">
                    <ArcadeAvatar
                      initials={box.initials}
                      badge={box.badge}
                      size="md"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-sm font-bold text-neutral-950 truncate group-hover:underline">
                      {box.displayName}
                    </h3>
                    <p className="text-xs text-neutral-500 truncate">
                      @{box.username} · Nível {box.level}
                    </p>
                    <p className="text-[11px] text-neutral-600 truncate mt-0.5">
                      {box.title}
                    </p>
                  </div>
                </button>

                {/* Mini circular showcase */}
                <div className="flex items-center gap-2 pt-1">
                  {boxItems.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        setSelectedItemId(item.id);
                        setSelectedSlotIndex(null);
                      }}
                      title={item.title}
                      className="w-10 h-10 rounded-full flex items-center justify-center text-white font-display font-bold text-xs border border-neutral-200 hover:scale-105 transition-transform"
                      style={{
                        background: `linear-gradient(145deg, ${item.gradientFrom}, ${item.gradientTo})`,
                      }}
                    >
                      {item.monogram}
                    </button>
                  ))}
                </div>

                <div className="pt-3 border-t border-neutral-100 space-y-1.5">
                  {boxItems.slice(0, 3).map((item) => {
                    const liked = wishlistItems.some(
                      (w) => w.title === item.title
                    );
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <button
                          onClick={() => setSelectedItemId(item.id)}
                          className="text-neutral-700 hover:text-neutral-950 truncate text-left"
                        >
                          {item.title}
                        </button>
                        <button
                          onClick={() =>
                            onSaveToWishlist(
                              item,
                              collections[0]?.id || ''
                            )
                          }
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold shrink-0 transition-colors ${
                            liked
                              ? 'bg-[#65FF00] text-[#0A0A0C]'
                              : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                          }`}
                        >
                          {liked ? 'Curtido' : '+ Wishlist'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
        )}
      </section>
    </div>
  );
}
