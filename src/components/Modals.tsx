import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Megaphone,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { ASSETS } from '../data/seed';
import {
  ArcadeBadgeType,
  CollectionBoard,
  FandomGroup,
  ItemCategory,
  UserProfile,
} from '../types';
import {
  ApiFigureRecord,
  searchUnifiedCatalogIcons,
} from './FandomApiCatalog';
import { SafeImage } from './SafeImage';

const CATEGORIES: ItemCategory[] = [
  'Figures',
  'Mangás & HQs',
  'Streetwear',
  'Games & Retro',
  'RPG de Mesa',
  'Humor',
];

const DEFAULT_ACCENT_COLOR = '#7C3AED';

interface NewCollectionModalProps {
  collections: CollectionBoard[];
  fandomGroups: FandomGroup[];
  initialFandomGroupId?: string | null;
  initialCreateGroup?: boolean;
  onClose: () => void;
  onSelectExistingCollection?: (collectionId: string) => void;
  onCreate: (payload: {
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
  }) => void;
}

export function NewCollectionModal({
  collections,
  fandomGroups,
  initialFandomGroupId,
  initialCreateGroup,
  onClose,
  onSelectExistingCollection,
  onCreate,
}: NewCollectionModalProps) {
  const initialGroup = initialFandomGroupId
    ? fandomGroups.find((g) => g.id === initialFandomGroupId)
    : undefined;

  const [name, setName] = useState('');
  const [fandomCharacter, setFandomCharacter] = useState(
    initialGroup ? initialGroup.title : ''
  );
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ItemCategory | 'Geral'>('Figures');
  const [duplicateError, setDuplicateError] = useState('');
  const [addToFichaInteresses, setAddToFichaInteresses] = useState(true);

  // Top existing collection search (avoid duplicate names & quick open)
  const [existingSearchInput, setExistingSearchInput] = useState('');
  const [existingSearchTerm, setExistingSearchTerm] = useState('');

  // Cover mode: 'catalog' (brand/famous character covers, sources hidden) vs 'personal' (device upload / personal URL)
  const [imageMode, setImageMode] = useState<'catalog' | 'personal'>('catalog');
  const [catalogQuery, setCatalogQuery] = useState('zelda');
  const [catalogResults, setCatalogResults] = useState<ApiFigureRecord[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);

  const personalFileInputRef = useRef<HTMLInputElement>(null);

  const [personalImageUrl, setPersonalImageUrl] = useState('');
  const [selectedCoverImage, setSelectedCoverImage] = useState<string>(
    ASSETS.mecha
  );
  const [selectedCoverLabel, setSelectedCoverLabel] = useState<string>(
    'Capa padrão'
  );
  const [selectedCatalogItem, setSelectedCatalogItem] = useState<
    ApiFigureRecord | undefined
  >(undefined);

  // Fandom linkage: links to existing fandom/character by default; ONLY creates a new Fandom Group when explicitly activated
  const [existingFandomId, setExistingFandomId] = useState(
    initialFandomGroupId || fandomGroups[0]?.id || ''
  );
  const [createNewFandomGroup, setCreateNewFandomGroup] = useState(
    Boolean(initialCreateGroup)
  );
  const [fandomTitle, setFandomTitle] = useState('');
  const [fandomDesc, setFandomDesc] = useState('');

  const runSilentCatalogSearch = async (q: string) => {
    setCatalogLoading(true);
    try {
      const results = await searchUnifiedCatalogIcons(q, 6);
      setCatalogResults(results);
    } catch {
      setCatalogResults([]);
    } finally {
      setCatalogLoading(false);
    }
  };

  useEffect(() => {
    void runSilentCatalogSearch('zelda');
  }, []);

  const normalizedName = name.trim().toLowerCase();
  const duplicateCollection = normalizedName
    ? collections.find((c) => c.name.trim().toLowerCase() === normalizedName)
    : undefined;

  const activeExistingFilter = (
    existingSearchTerm || existingSearchInput
  ).trim().toLowerCase();
  const filteredExistingCollections = activeExistingFilter
    ? collections.filter(
        (col) =>
          col.name.toLowerCase().includes(activeExistingFilter) ||
          col.category.toLowerCase().includes(activeExistingFilter) ||
          (col.fandomName || '').toLowerCase().includes(activeExistingFilter)
      )
    : collections;

  const handleSearchExisting = () => {
    setExistingSearchTerm(existingSearchInput.trim());
  };

  const handlePickCatalogCover = (fig: ApiFigureRecord) => {
    setImageMode('catalog');
    setSelectedCoverImage(fig.image);
    setSelectedCoverLabel(fig.title);
    setSelectedCatalogItem(fig);
    if (!fandomCharacter.trim()) {
      setFandomCharacter(fig.fandomLinkLabel || fig.fandom);
    }
    if (!fandomTitle.trim()) {
      setFandomTitle(fig.fandomLinkLabel);
    }
  };

  const handlePersonalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageMode('personal');
        setPersonalImageUrl(reader.result);
        setSelectedCoverImage(reader.result);
        setSelectedCoverLabel(file.name || 'Foto pessoal');
        setSelectedCatalogItem(undefined);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSwitchMode = (mode: 'catalog' | 'personal') => {
    setImageMode(mode);
    if (mode === 'personal') {
      if (personalImageUrl.trim()) {
        setSelectedCoverImage(personalImageUrl.trim());
        setSelectedCoverLabel('Foto pessoal');
      }
      setSelectedCatalogItem(undefined);
      personalFileInputRef.current?.click();
    } else if (name.trim() && name.trim().toLowerCase() !== catalogQuery.toLowerCase()) {
      setCatalogQuery(name.trim());
      void runSilentCatalogSearch(name.trim());
    }
  };

  const activePreviewImage =
    imageMode === 'personal'
      ? personalImageUrl.trim() || selectedCoverImage
      : selectedCoverImage;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;

    const existingMatch = collections.find(
      (c) => c.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (existingMatch) {
      setDuplicateError(
        `A coleção "${existingMatch.name}" já existe. Abra ela acima para não repetir.`
      );
      return;
    }

    const linkedGroup = fandomGroups.find((g) => g.id === existingFandomId);
    const resolvedFandomChar =
      fandomCharacter.trim() ||
      selectedCatalogItem?.fandomLinkLabel ||
      linkedGroup?.title ||
      `Fandom ${cleanName}`;

    const resolvedFandomTitle =
      fandomTitle.trim() ||
      (resolvedFandomChar.toLowerCase().startsWith('fandom')
        ? resolvedFandomChar
        : `Fandom ${resolvedFandomChar}`);

    const baseDesc =
      description.trim() ||
      `Coleção e interesse "${cleanName}" vinculado a ${resolvedFandomChar}.`;
    const refText = `${baseDesc} · Fandom: ${resolvedFandomChar}`;

    onCreate({
      name: cleanName,
      description: refText,
      category,
      accentColor: DEFAULT_ACCENT_COLOR,
      isPublic: true,
      iconImage: activePreviewImage,
      iconLabel:
        imageMode === 'personal' ? 'Foto pessoal' : selectedCoverLabel,
      imageSourceType: imageMode,
      fandomCharacter: resolvedFandomChar,
      addToFichaInteresses,
      selectedApiFigure:
        imageMode === 'catalog' ? selectedCatalogItem : undefined,
      createFandomGroup: createNewFandomGroup,
      fandomGroupTitle: createNewFandomGroup ? resolvedFandomTitle : undefined,
      fandomGroupDescription: createNewFandomGroup
        ? fandomDesc.trim() ||
          `Grupo de Fandom para "${resolvedFandomChar}" e referências conectadas.`
        : undefined,
      existingFandomGroupId: !createNewFandomGroup
        ? existingFandomId || undefined
        : undefined,
      selectAfterCreate: true,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-col-title"
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white border border-neutral-200 rounded-2xl p-6 space-y-5 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2
              id="new-col-title"
              className="font-display text-lg font-extrabold text-neutral-950"
            >
              Criar Grupo + Coleção & Opção de Interesse
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Vincule ao fandom do personagem geek, use foto pessoal ou escolha uma capa sugerida de marca/obra oficial.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Top Box: Quick Check Existing Collections */}
        <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-600">
            Ou selecione rapidamente uma coleção já criada:
          </p>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={existingSearchInput}
              onChange={(e) => {
                setExistingSearchInput(e.target.value);
                setExistingSearchTerm(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSearchExisting();
                }
              }}
              placeholder="Pesquisar coleção já criada para não repetir..."
              aria-label="Pesquisar coleção já criada"
              className="flex-1 h-8 px-3 text-xs rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-neutral-900"
            />
            <button
              type="button"
              onClick={handleSearchExisting}
              className="h-8 px-3 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 hover:bg-neutral-800 transition-colors whitespace-nowrap"
            >
              <Search className="w-3 h-3" />
              <span>Buscar</span>
            </button>
          </div>

          {filteredExistingCollections.length > 0 ? (
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              {filteredExistingCollections.map((col) => (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => {
                    onSelectExistingCollection?.(col.id);
                    onClose();
                  }}
                  className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-neutral-200 hover:border-neutral-900 text-xs font-semibold text-neutral-800 whitespace-nowrap shrink-0 transition-colors"
                >
                  {col.iconImage && (
                    <SafeImage
                      src={col.iconImage}
                      alt={col.name}
                      className="w-5 h-5 rounded object-cover"
                      fallbackLabel={col.name}
                    />
                  )}
                  <span>{col.name}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-neutral-500">
              Nenhuma coleção existente com "{existingSearchInput.trim()}" — você pode criar abaixo sem duplicar.
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            ref={personalFileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePersonalFileChange}
            className="sr-only"
          />

          <div className="grid grid-cols-1 sm:grid-cols-[80px_1fr] gap-3.5 items-center">
            <button
              type="button"
              onClick={() => personalFileInputRef.current?.click()}
              title="Clique para enviar foto do dispositivo"
              className="group relative w-20 h-20 rounded-xl border border-neutral-200 bg-neutral-950 overflow-hidden shrink-0 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0A0C]"
            >
              <SafeImage
                src={activePreviewImage}
                alt={selectedCoverLabel}
                className="w-full h-full object-cover"
                fallbackLabel={name || 'Capa'}
              />
              <span className="absolute inset-x-0 bottom-0 py-0.5 bg-black/70 text-[#65FF00] text-[9px] font-bold flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Upload className="w-2.5 h-2.5" />
                <span>Trocar</span>
              </span>
            </button>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 min-w-0">
              <div className="space-y-1 min-w-0">
                <label className="block text-xs font-semibold text-neutral-800">
                  Nome da Coleção / Interesse
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (duplicateError) setDuplicateError('');
                  }}
                  placeholder="Ex: Berserk Deluxe, Edições Zelda..."
                  className={`w-full h-10 px-3 text-sm rounded-lg border focus:outline-none ${
                    duplicateCollection || duplicateError
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-neutral-300 focus:border-neutral-900'
                  }`}
                />
              </div>

              <div className="space-y-1 min-w-0">
                <label className="block text-xs font-semibold text-neutral-800">
                  Personagem / Fandom Geek
                </label>
                <input
                  type="text"
                  required
                  value={fandomCharacter}
                  onChange={(e) => setFandomCharacter(e.target.value)}
                  placeholder="Ex: Link (Zelda), Guts, Luffy..."
                  className="w-full h-10 px-3 text-sm rounded-lg border border-neutral-300 focus:outline-none focus:border-neutral-900"
                />
              </div>
            </div>
          </div>

          {duplicateCollection && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
              <span className="inline-flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                Nome já existe em "{duplicateCollection.name}" — não repita.
              </span>
              {onSelectExistingCollection && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectExistingCollection(duplicateCollection.id);
                    onClose();
                  }}
                  className="font-bold underline hover:text-red-900 whitespace-nowrap"
                >
                  Abrir coleção existente
                </button>
              )}
            </div>
          )}
          {!duplicateCollection && duplicateError && (
            <p className="text-[11px] text-red-600 font-medium">
              {duplicateError}
            </p>
          )}

          {/* Dual Image Mode: Official Brand/Character Covers vs. Personal Photo Upload */}
          <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-neutral-900 inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#10B981]" />
                Imagem de Capa ou Foto Pessoal
              </span>

              <div
                className="inline-flex items-center gap-1 p-1 rounded-lg bg-white border border-neutral-200"
                role="tablist"
                aria-label="Modo de imagem"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={imageMode === 'catalog'}
                  onClick={() => handleSwitchMode('catalog')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    imageMode === 'catalog'
                      ? 'bg-[#0A0A0C] text-[#65FF00]'
                      : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  Marca Oficial / Personagem
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={imageMode === 'personal'}
                  onClick={() => handleSwitchMode('personal')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    imageMode === 'personal'
                      ? 'bg-[#0A0A0C] text-[#65FF00]'
                      : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  Foto Pessoal (Upload)
                </button>
              </div>
            </div>

            {imageMode === 'catalog' ? (
              <div className="space-y-3">
                <p className="text-[11px] text-neutral-600">
                  Para marcas famosas, volumes de mangá, jogos ou personagens geeks, busque abaixo para receber sugestões visuais de capa.
                </p>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={catalogQuery}
                    onChange={(e) => setCatalogQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void runSilentCatalogSearch(catalogQuery);
                      }
                    }}
                    placeholder="Buscar marca, volume de mangá, jogo ou personagem..."
                    aria-label="Buscar capa oficial no catálogo"
                    className="flex-1 h-9 px-3 text-xs rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-neutral-900"
                  />
                  <button
                    type="button"
                    onClick={() => void runSilentCatalogSearch(catalogQuery)}
                    className="h-9 px-3.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 hover:bg-neutral-800 transition-colors whitespace-nowrap"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>Sugerir Capas</span>
                  </button>
                </div>

                {catalogLoading ? (
                  <div className="flex items-center gap-2 py-4 text-xs text-neutral-500">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Buscando sugestões de capa no catálogo...</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {catalogResults.map((fig) => {
                      const active = selectedCoverImage === fig.image;
                      return (
                        <button
                          key={fig.id}
                          type="button"
                          onClick={() => handlePickCatalogCover(fig)}
                          title={fig.title}
                          className={`relative aspect-square rounded-xl p-1 border transition-all bg-white overflow-hidden ${
                            active
                              ? 'border-[#0A0A0C] ring-2 ring-[#65FF00]'
                              : 'border-neutral-200 hover:border-neutral-400'
                          }`}
                        >
                          <div className="w-full h-full rounded-lg bg-neutral-100 overflow-hidden flex items-center justify-center">
                            <SafeImage
                              src={fig.image}
                              alt={fig.title}
                              className="w-full h-full object-cover"
                              fallbackLabel={fig.title}
                            />
                          </div>
                          {active && (
                            <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#65FF00] text-[#0A0A0C] flex items-center justify-center shadow-sm">
                              <Check className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 py-1">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-xs font-semibold text-neutral-900">
                    {personalImageUrl
                      ? `Foto selecionada: ${selectedCoverLabel}`
                      : 'Nenhuma foto pessoal selecionada ainda'}
                  </p>
                  <p className="text-[11px] text-neutral-500">
                    Envie uma foto direto do seu aparelho (sem precisar colar link).
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => personalFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {personalImageUrl ? 'Trocar foto pessoal' : 'Escolher foto do aparelho'}
                  </span>
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-neutral-800 mb-1">
                Categoria principal
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as ItemCategory | 'Geral')
                }
                className="w-full h-10 px-3 text-xs rounded-lg border border-neutral-300 bg-white focus:outline-none focus:border-neutral-900"
              >
                <option value="Geral">Geral</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-800 mb-1">
                Vincular ao Fandom existente
              </label>
              <select
                value={existingFandomId}
                disabled={createNewFandomGroup}
                onChange={(e) => setExistingFandomId(e.target.value)}
                className="w-full h-10 px-3 text-xs rounded-lg border border-neutral-300 bg-white focus:outline-none focus:border-neutral-900 disabled:opacity-50"
              >
                {fandomGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-800 mb-1">
              Descrição{' '}
              <span className="font-normal text-neutral-500">
                (exibida no perfil e no fandom vinculado)
              </span>
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva os itens, volumes ou personagem geek dessa coleção..."
              className="w-full p-3 text-sm rounded-lg border border-neutral-300 focus:outline-none focus:border-neutral-900 resize-none"
            />
          </div>

          {/* Conditional Fandom Group Creation (only creates a group when activated) */}
          <div className="p-3.5 rounded-xl bg-neutral-950 text-white space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-[#65FF00]">
                <input
                  type="checkbox"
                  checked={createNewFandomGroup}
                  onChange={(e) => setCreateNewFandomGroup(e.target.checked)}
                  className="w-4 h-4 accent-[#65FF00] rounded"
                />
                <Users className="w-3.5 h-3.5" />
                <span>Criar novo grupo de Fandom ao salvar</span>
              </label>
              <span className="text-[11px] text-neutral-400">
                {createNewFandomGroup
                  ? 'Um novo grupo será criado em Fandoms'
                  : 'Será vinculado ao fandom selecionado acima'}
              </span>
            </div>

            {createNewFandomGroup && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <input
                  type="text"
                  value={fandomTitle}
                  onChange={(e) => setFandomTitle(e.target.value)}
                  placeholder={
                    fandomCharacter.trim()
                      ? `Ex: Fandom ${fandomCharacter.trim()}`
                      : 'Nome do Grupo de Fandom'
                  }
                  className="h-9 px-3 text-xs rounded-lg bg-white/10 border border-white/15 text-white placeholder:text-neutral-400 focus:outline-none focus:border-[#65FF00]"
                />
                <input
                  type="text"
                  value={fandomDesc}
                  onChange={(e) => setFandomDesc(e.target.value)}
                  placeholder="Descrição do novo grupo de fandom..."
                  className="h-9 px-3 text-xs rounded-lg bg-white/10 border border-white/15 text-white placeholder:text-neutral-400 focus:outline-none focus:border-[#65FF00]"
                />
              </div>
            )}
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-neutral-700 cursor-pointer">
            <input
              type="checkbox"
              checked={addToFichaInteresses}
              onChange={(e) => setAddToFichaInteresses(e.target.checked)}
              className="w-4 h-4 accent-[#0A0A0C] rounded"
            />
            <span>Adicionar também na minha grade da Ficha de Interesses</span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-neutral-600 hover:bg-neutral-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={Boolean(duplicateCollection)}
              className="px-4 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold hover:bg-neutral-800 disabled:opacity-45 disabled:pointer-events-none"
            >
              {createNewFandomGroup ? 'Criar Grupo + Coleção' : 'Salvar & Vincular ao Fandom'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface EditProfileModalProps {
  user: UserProfile;
  onClose: () => void;
  onSave: (updates: Partial<UserProfile>) => void;
}

export function EditProfileModal({ user, onClose, onSave }: EditProfileModalProps) {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [username, setUsername] = useState(user.username);
  const [location, setLocation] = useState(user.location);
  const [bio, setBio] = useState(user.bio);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    const cleanHandle = username
      .trim()
      .replace(/^@+/, '')
      .replace(/\s+/g, '_')
      .toLowerCase();
    onSave({
      displayName: displayName.trim(),
      username: cleanHandle || user.username,
      location: location.trim(),
      bio: bio.trim(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-profile-title"
        className="w-full max-w-md bg-white border border-neutral-200 rounded-2xl p-6 space-y-5 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 id="edit-profile-title" className="font-display text-lg font-extrabold text-neutral-950">
            Editar Perfil
          </h2>
          <button
            onClick={onClose}
            aria-label="Fechar modal"
            className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-neutral-800 mb-1">
                Nome de exibição
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-neutral-300 focus:outline-none focus:border-neutral-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-800 mb-1">
                @Usuário da conta
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ex: conta_memes42"
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-neutral-300 focus:outline-none focus:border-neutral-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-800 mb-1">
              Cidade / Estado
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full h-10 px-3 text-sm rounded-lg border border-neutral-300 focus:outline-none focus:border-neutral-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-800 mb-1">
              Bio do colecionador
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full p-3 text-sm rounded-lg border border-neutral-300 focus:outline-none focus:border-neutral-900 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-neutral-600 hover:bg-neutral-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold hover:bg-neutral-800"
            >
              Salvar alterações
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const GROUP_BADGE_QUIZ_OPTIONS: {
  badge: ArcadeBadgeType;
  title: string;
  roleLabel: string;
  description: string;
  bg: string;
  ring: string;
  icon: typeof Star;
}[] = [
  {
    badge: 'destaque',
    title: 'Destaque',
    roleLabel: 'Canal Entretenimento',
    description: 'Para comunidades de animes, mangás, games, séries e discussões geeks.',
    bg: 'bg-[#7C3AED]',
    ring: 'ring-[#7C3AED]',
    icon: Star,
  },
  {
    badge: 'patrocinado',
    title: 'Patrocinado',
    roleLabel: 'Anunciante',
    description: 'Para marcas, lojas parceiras, pré-vendas e vitrines promocionais.',
    bg: 'bg-[#F97316]',
    ring: 'ring-[#F97316]',
    icon: Megaphone,
  },
  {
    badge: 'oficial',
    title: 'Oficial',
    roleLabel: 'Figura Pública',
    description: 'Para criadores de conteúdo, artistas, canais e perfis verificados.',
    bg: 'bg-[#EF4444]',
    ring: 'ring-[#EF4444]',
    icon: ShieldCheck,
  },
  {
    badge: 'equipe',
    title: 'Ficha',
    roleLabel: 'Ficha',
    description: 'Para reunir membros que criam coleções, fichas nerd e movimentos de coleção.',
    bg: 'bg-[#10B981]',
    ring: 'ring-[#10B981]',
    icon: Settings,
  },
];

interface CreateFandomGroupModalProps {
  fandomGroups: FandomGroup[];
  collections: CollectionBoard[];
  currentUsername: string;
  onClose: () => void;
  onJoinExistingGroup: (groupId: string) => void;
  onCreateGroup: (payload: {
    title: string;
    description: string;
    category: ItemCategory | 'Geral';
    badge: ArcadeBadgeType;
    iconImage?: string;
    linkedCollectionIds: string[];
  }) => void;
}

export function CreateFandomGroupModal({
  fandomGroups,
  collections,
  currentUsername,
  onClose,
  onJoinExistingGroup,
  onCreateGroup,
}: CreateFandomGroupModalProps) {
  const [groupSearch, setGroupSearch] = useState('');
  const [step, setStep] = useState<1 | 2>(1);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ItemCategory | 'Geral'>('Figures');
  const [description, setDescription] = useState('');
  const [iconImage, setIconImage] = useState<string>(ASSETS.mecha);
  const [selectedBadge, setSelectedBadge] = useState<ArcadeBadgeType>('equipe');
  const [selectedCollectionIds, setSelectedCollectionIds] = useState<string[]>(
    []
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const searchLower = groupSearch.trim().toLowerCase();
  const matchingGroups = fandomGroups.filter((g) => {
    if (!searchLower) return true;
    return (
      g.title.toLowerCase().includes(searchLower) ||
      g.category.toLowerCase().includes(searchLower) ||
      g.description.toLowerCase().includes(searchLower)
    );
  });

  const duplicateGroup = title.trim()
    ? fandomGroups.find(
        (g) => g.title.trim().toLowerCase() === title.trim().toLowerCase()
      )
    : undefined;

  const myOwnedCollections = collections.filter(
    (c) => !c.ownerUsername || c.ownerUsername === currentUsername
  );

  const handleUploadGroupIcon = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setIconImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleCollectionLink = (colId: string) => {
    setSelectedCollectionIds((prev) =>
      prev.includes(colId)
        ? prev.filter((id) => id !== colId)
        : [...prev, colId]
    );
  };

  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle || duplicateGroup) return;

    onCreateGroup({
      title: cleanTitle,
      description:
        description.trim() ||
        `Grupo de Fandom "${cleanTitle}" para reunir membros, coleções e movimentos da comunidade.`,
      category,
      badge: selectedBadge,
      iconImage,
      linkedCollectionIds: selectedCollectionIds,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-fandom-group-title"
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white border border-neutral-200 rounded-2xl p-6 space-y-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
              <Users className="w-3.5 h-3.5 text-[#10B981]" />
              <span>Grupo de Fandom · Passo {step} de 2</span>
            </div>
            <h2
              id="create-fandom-group-title"
              className="font-display text-lg font-extrabold text-neutral-950"
            >
              {step === 1
                ? 'Entrar em um Fandom existente ou criar novo'
                : 'Enquete rápida: qual selo define este grupo?'}
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              {step === 1
                ? 'Se o grupo já existir, basta selecionar e entrar direto — sem criar nada repetido.'
                : 'Escolha o selo inicial exibido no card e nos canais deste grupo.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step 1: Search & Join Existing Groups OR Define New Fandom Group */}
        {step === 1 ? (
          <div className="space-y-4">
            {/* Existing Fandom Group Finder */}
            <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-neutral-900">
                  Grupos já existentes ({fandomGroups.length})
                </span>
                <span className="text-[11px] text-neutral-500">
                  Encontrou? Clique para entrar direto
                </span>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={groupSearch}
                  onChange={(e) => setGroupSearch(e.target.value)}
                  placeholder="Buscar fandom por nome, universo ou categoria..."
                  className="w-full h-9 pl-8 pr-3 text-xs rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-neutral-900"
                />
              </div>

              {matchingGroups.length > 0 ? (
                <div className="max-h-44 overflow-y-auto space-y-2 pr-1">
                  {matchingGroups.map((group) => (
                    <div
                      key={group.id}
                      className="p-2.5 rounded-lg bg-white border border-neutral-200 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {group.iconImage && (
                          <div className="w-9 h-9 rounded-lg bg-neutral-950 overflow-hidden shrink-0 border border-neutral-200">
                            <SafeImage
                              src={group.iconImage}
                              alt={group.title}
                              className="w-full h-full object-cover"
                              fallbackLabel={group.title}
                            />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-neutral-950 truncate">
                            {group.title}
                          </p>
                          <p className="text-[11px] text-neutral-500 truncate">
                            {group.category} ·{' '}
                            {group.membersCount.toLocaleString('pt-BR')} membros
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onJoinExistingGroup(group.id);
                          onClose();
                        }}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                          group.joined
                            ? 'bg-[#65FF00] text-[#0A0A0C] hover:bg-[#5be600]'
                            : 'bg-[#0A0A0C] text-white hover:bg-neutral-800'
                        }`}
                      >
                        {group.joined ? 'Abrir grupo' : 'Selecionar e entrar'}
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-neutral-500">
                  Nenhum grupo encontrado com "{groupSearch.trim()}". Crie abaixo em 2 passos rápidos.
                </p>
              )}
            </div>

            {/* Divider */}
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-neutral-200" />
              <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                Ou criar novo grupo de Fandom
              </span>
              <div className="h-px flex-1 bg-neutral-200" />
            </div>

            {/* New Group Basics (no collection spam) */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadGroupIcon}
              className="sr-only"
            />

            <div className="grid grid-cols-1 sm:grid-cols-[76px_1fr] gap-3.5 items-center">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Enviar imagem do grupo"
                className="group relative w-[76px] h-[76px] rounded-xl border border-neutral-200 bg-neutral-950 overflow-hidden shrink-0 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0A0C]"
              >
                <SafeImage
                  src={iconImage}
                  alt={title || 'Capa do grupo'}
                  className="w-full h-full object-cover"
                  fallbackLabel={title || 'FG'}
                />
                <span className="absolute inset-x-0 bottom-0 py-0.5 bg-black/75 text-[#65FF00] text-[9px] font-bold flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Upload className="w-2.5 h-2.5" />
                  <span>Foto</span>
                </span>
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-neutral-800">
                    Nome do Grupo de Fandom
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex: Fandom One Piece Brasil"
                    className={`w-full h-10 px-3 text-sm rounded-lg border focus:outline-none ${
                      duplicateGroup
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-neutral-300 focus:border-neutral-900'
                    }`}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-neutral-800">
                    Categoria principal
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as ItemCategory | 'Geral')
                    }
                    className="w-full h-10 px-3 text-xs rounded-lg border border-neutral-300 bg-white focus:outline-none focus:border-neutral-900"
                  >
                    <option value="Geral">Geral</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {duplicateGroup && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  O grupo "{duplicateGroup.title}" já existe!
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onJoinExistingGroup(duplicateGroup.id);
                    onClose();
                  }}
                  className="font-bold underline hover:text-red-900 whitespace-nowrap"
                >
                  Selecionar e entrar agora
                </button>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-neutral-800 mb-1">
                Objetivo do grupo
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descreva que tipo de membros e movimentos de coleção esse fandom reúne..."
                className="w-full p-3 text-sm rounded-lg border border-neutral-300 focus:outline-none focus:border-neutral-900 resize-none"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-200 text-xs font-semibold text-neutral-800 hover:border-neutral-900"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Enviar foto do grupo</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-neutral-600 hover:bg-neutral-100"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={!title.trim() || Boolean(duplicateGroup)}
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold hover:bg-neutral-800 disabled:opacity-40 disabled:pointer-events-none"
                >
                  <span>Próximo: Escolher Selo</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Step 2: Quick Badge Poll + Optional Existing Collections Connection */
          <form onSubmit={handleFinalSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {GROUP_BADGE_QUIZ_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = selectedBadge === opt.badge;
                return (
                  <button
                    key={opt.badge}
                    type="button"
                    onClick={() => setSelectedBadge(opt.badge)}
                    className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between gap-2.5 ${
                      active
                        ? `border-[#0A0A0C] ring-2 ${opt.ring} bg-neutral-50`
                        : 'border-neutral-200 hover:border-neutral-400 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold text-white ${opt.bg}`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{opt.title}</span>
                      </span>
                      <span className="text-[11px] font-semibold text-neutral-700">
                        {opt.roleLabel}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-600 leading-relaxed">
                      {opt.description}
                    </p>
                  </button>
                );
              })}
            </div>

            {myOwnedCollections.length > 0 && (
              <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2">
                <p className="text-xs font-bold text-neutral-900">
                  Conectar coleções suas já existentes{' '}
                  <span className="font-normal text-neutral-500">
                    (opcional — sem criar novas)
                  </span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {myOwnedCollections.map((col) => {
                    const checked = selectedCollectionIds.includes(col.id);
                    return (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => toggleCollectionLink(col.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          checked
                            ? 'bg-[#0A0A0C] text-[#65FF00] border-[#0A0A0C]'
                            : 'bg-white text-neutral-800 border-neutral-200 hover:border-neutral-400'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                        <span>{col.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Voltar</span>
              </button>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold hover:bg-neutral-800"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Criar Grupo de Fandom</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
