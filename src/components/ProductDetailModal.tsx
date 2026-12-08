import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Flag,
  Heart,
  LogIn,
  MessageSquare,
  Package,
  ShoppingCart,
  Star,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  ANNUAL_BOX_DISCOUNT_RATE,
  BOX_FN42_PLANS,
  formatBRL,
} from '../data/seed';
import {
  ArcadeBadgeType,
  BoxPlanCycle,
  BoxPlanOption,
  BoxWeightTier,
  CartItem,
  FirebaseAuthUserSummary,
  ItemCategory,
  ProductReview,
  StoreOffer,
} from '../types';
import { ArcadeBadgeText } from './ArcadeAvatar';
import { SafeImage } from './SafeImage';

export interface ProductDetailOffer extends StoreOffer {
  stock?: number;
  shippingOrigin?: string;
  sku?: string;
  isDbProduct?: boolean;
}

interface ProductDetailModalProps {
  offer: ProductDetailOffer;
  boxPlans?: BoxPlanOption[];
  reviews: ProductReview[];
  authUser: FirebaseAuthUserSummary | null;
  alreadySavedToWishlist: boolean;
  hasPurchasedProduct: boolean;
  onClose: () => void;
  onAddToCart: (offer: StoreOffer) => void;
  onAddConfiguredBoxToCart: (item: CartItem) => void;
  onToggleWishlist: () => void;
  onOpenAuth: () => void;
  onOpenBoxOfficialTab?: () => void;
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

export function ProductDetailModal({
  offer,
  boxPlans,
  reviews,
  authUser,
  alreadySavedToWishlist,
  hasPurchasedProduct,
  onClose,
  onAddToCart,
  onAddConfiguredBoxToCart,
  onToggleWishlist,
  onOpenAuth,
  onOpenBoxOfficialTab,
  onSubmitReview,
  onDeleteReview,
  onReportProduct,
}: ProductDetailModalProps) {
  const effectiveBoxPlans =
    boxPlans && boxPlans.length >= 2 ? boxPlans : BOX_FN42_PLANS;
  const isOfficialBoxOffer = offer.id === 'offer-box-natal';

  const [selectedBoxWeight, setSelectedBoxWeight] =
    useState<BoxWeightTier>('pesada');
  const [selectedBoxCycle, setSelectedBoxCycle] =
    useState<BoxPlanCycle>('mensal');

  const [reviewFilter, setReviewFilter] = useState<'todas' | 'compradores'>(
    'todas'
  );
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const selectedBoxPlan = useMemo(
    () =>
      effectiveBoxPlans.find((p) => p.weight === selectedBoxWeight) ||
      effectiveBoxPlans[1],
    [effectiveBoxPlans, selectedBoxWeight]
  );

  const annualBaseTotal = selectedBoxPlan.monthlyPrice * 12;
  const annualDiscountedTotal = Number(
    (annualBaseTotal * (1 - ANNUAL_BOX_DISCOUNT_RATE)).toFixed(2)
  );
  const annualEquivalentMonthly = Number(
    (annualDiscountedTotal / 12).toFixed(2)
  );

  const effectivePrice = isOfficialBoxOffer
    ? selectedBoxCycle === 'anual'
      ? annualDiscountedTotal
      : selectedBoxPlan.monthlyPrice
    : offer.price;

  const productReviews = useMemo(() => {
    const relevantIds = isOfficialBoxOffer
      ? [offer.id, 'box-fn42-leve', 'box-fn42-pesada']
      : [offer.id];
    const base = reviews.filter((r) => relevantIds.includes(r.productId));
    if (reviewFilter === 'compradores') {
      return base.filter((r) => r.verifiedPurchase);
    }
    return base;
  }, [isOfficialBoxOffer, offer.id, reviewFilter, reviews]);

  const allProductReviews = useMemo(() => {
    const relevantIds = isOfficialBoxOffer
      ? [offer.id, 'box-fn42-leve', 'box-fn42-pesada']
      : [offer.id];
    return reviews.filter((r) => relevantIds.includes(r.productId));
  }, [isOfficialBoxOffer, offer.id, reviews]);

  const avgRating = useMemo(() => {
    if (allProductReviews.length === 0) return 0;
    const sum = allProductReviews.reduce((acc, r) => acc + r.rating, 0);
    return Number((sum / allProductReviews.length).toFixed(1));
  }, [allProductReviews]);

  const discountPct =
    !isOfficialBoxOffer && offer.oldPrice && offer.oldPrice > offer.price
      ? Math.round(((offer.oldPrice - offer.price) / offer.oldPrice) * 100)
      : 0;

  const handlePublishReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!authUser) {
      onOpenAuth();
      return;
    }
    const trimmed = comment.trim();
    if (trimmed.length < 4) {
      setFormError('Escreva um comentário com pelo menos 4 caracteres.');
      return;
    }
    setSubmitting(true);
    try {
      const variantLabel = isOfficialBoxOffer
        ? `${selectedBoxPlan.title} · ${
            selectedBoxCycle === 'anual' ? 'Anual (4% OFF)' : 'Mensal'
          }`
        : undefined;
      await onSubmitReview({
        productId: offer.id,
        rating,
        comment: trimmed,
        variantLabel,
        verifiedPurchase: hasPurchasedProduct,
      });
      setComment('');
      setRating(5);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Não foi possível enviar sua avaliação.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrimaryCartAction = () => {
    if (isOfficialBoxOffer) {
      const weightLabel = selectedBoxPlan.title;
      const cycleLabel =
        selectedBoxCycle === 'anual'
          ? 'Plano Anual (4% OFF)'
          : 'Compra Mensal (Avaliação)';
      onAddConfiguredBoxToCart({
        id: `box-fn42-${selectedBoxWeight}-${selectedBoxCycle}`,
        title: `${weightLabel} Oficial`,
        storeName: 'Box Ficha Nerd 42 Oficial',
        category: 'Figures' as ItemCategory,
        price: effectivePrice,
        quantity: 1,
        image: selectedBoxPlan.image,
        subtitle:
          selectedBoxWeight === 'pesada'
            ? `${cycleLabel} · Com cupom · Modo Demonstrativo`
            : `${cycleLabel} · Modo Demonstrativo`,
      });
      return;
    }
    onAddToCart(offer);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Detalhes de ${offer.title}`}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[1px] flex items-center justify-center p-2 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92vh] bg-white border border-neutral-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Top Bar */}
        <div className="px-5 py-3.5 bg-[#0A0A0C] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0 flex items-center gap-2 text-xs">
            <span className="font-bold text-[#65FF00] truncate">
              {offer.storeName}
            </span>
            <span aria-hidden="true" className="text-neutral-500">
              ·
            </span>
            <span className="text-neutral-300 truncate">{offer.category}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onReportProduct(offer)}
              title="Denunciar anúncio"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-neutral-300 hover:text-white hover:bg-neutral-800 transition-colors"
            >
              <Flag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Denunciar</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar detalhes do produto"
              className="p-1.5 rounded-lg text-neutral-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Split Product Gallery + Contiguous Purchase Module */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_1.1fr] gap-6 items-start">
            {/* Left: Image & Store Details */}
            <div className="space-y-3">
              <div className="aspect-square rounded-xl overflow-hidden bg-neutral-100 border border-neutral-200 relative">
                <SafeImage
                  src={isOfficialBoxOffer ? selectedBoxPlan.image : offer.image}
                  alt={offer.title}
                  className="w-full h-full object-cover"
                  fallbackLabel={offer.title}
                />
                {discountPct > 0 && (
                  <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-red-600 text-white text-xs font-mono font-extrabold">
                    -{discountPct}%
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-600 px-1">
                <span className="inline-flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-neutral-700" />
                  {offer.freeShippingEligible
                    ? 'Elegível a Frete Grátis acima de R$ 199'
                    : 'Frete calculado no carrinho'}
                </span>
                {offer.shippingOrigin && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Envio de {offer.shippingOrigin}</span>
                  </>
                )}
                {typeof offer.stock === 'number' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Package className="w-3.5 h-3.5" />
                      {offer.stock} em estoque
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Right: Title, Rating Summary, Price, Variant Configurator (Box), CTAs */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-neutral-500">
                    {offer.storeName} · {offer.tag}
                  </span>
                  <ArcadeBadgeText
                    badge={offer.storeBadge as ArcadeBadgeType}
                  />
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-neutral-950 leading-tight">
                  {offer.title}
                </h2>
                <div className="flex items-center gap-2 text-xs pt-0.5">
                  <span className="inline-flex items-center gap-1 font-bold text-neutral-950">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                    <span className="font-mono tabular-nums">
                      {allProductReviews.length > 0 ? avgRating.toFixed(1) : 'Novo'}
                    </span>
                  </span>
                  <span aria-hidden="true" className="text-neutral-300">
                    ·
                  </span>
                  <span className="text-neutral-600 font-mono tabular-nums">
                    {allProductReviews.length}{' '}
                    {allProductReviews.length === 1
                      ? 'avaliação'
                      : 'avaliações'}
                  </span>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                {offer.description ||
                  (isOfficialBoxOffer
                    ? 'Curadoria oficial Ficha Nerd 42: escolha entre Box Leve ou Box Pesada e experimente a edição mensal antes de fechar o ciclo anual com 4% OFF.'
                    : `Item selecionado em ${offer.category} por ${offer.storeName}. Veja os comentários da comunidade abaixo antes de adicionar ao carrinho.`)}
              </p>

              {/* Inline Box Leve / Pesada + Mensal / Anual (4% OFF) Configurator when viewing Official Box */}
              {isOfficialBoxOffer && (
                <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-neutral-950">
                      Configurar Box Ficha Nerd 42
                    </span>
                    {onOpenBoxOfficialTab && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenBoxOfficialTab();
                        }}
                        className="text-[11px] font-semibold text-neutral-700 hover:text-neutral-950 underline"
                      >
                        Ver painel completo da Loja Oficial
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {effectiveBoxPlans.map((plan) => {
                      const active = selectedBoxWeight === plan.weight;
                      return (
                        <button
                          key={plan.weight}
                          type="button"
                          onClick={() => setSelectedBoxWeight(plan.weight)}
                          className={`p-2.5 rounded-lg border text-left transition-colors ${
                            active
                              ? 'bg-[#0A0A0C] border-[#0A0A0C] text-white'
                              : 'bg-white border-neutral-200 text-neutral-900 hover:border-neutral-400'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-xs font-bold truncate">
                              {plan.title}
                            </p>
                            {plan.weight === 'pesada' && (
                              <span className="text-[9px] font-mono font-bold px-1 py-0.5 rounded bg-[#65FF00] text-[#0A0A0C] shrink-0">
                                CUPOM
                              </span>
                            )}
                          </div>
                          <p
                            className={`text-[11px] font-mono tabular-nums mt-0.5 ${
                              active ? 'text-[#65FF00]' : 'text-neutral-600'
                            }`}
                          >
                            {formatBRL(plan.monthlyPrice)}/mês
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedBoxCycle('mensal')}
                      className={`p-2.5 rounded-lg border text-left transition-colors ${
                        selectedBoxCycle === 'mensal'
                          ? 'bg-[#0A0A0C] border-[#0A0A0C] text-white'
                          : 'bg-white border-neutral-200 text-neutral-900 hover:border-neutral-400'
                      }`}
                    >
                      <p className="text-xs font-bold">Mensal (Avaliar)</p>
                      <p
                        className={`text-[10px] mt-0.5 ${
                          selectedBoxCycle === 'mensal'
                            ? 'text-neutral-300'
                            : 'text-neutral-500'
                        }`}
                      >
                        Teste avulso do mês
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedBoxCycle('anual')}
                      className={`p-2.5 rounded-lg border text-left transition-colors ${
                        selectedBoxCycle === 'anual'
                          ? 'bg-[#0A0A0C] border-[#0A0A0C] text-white'
                          : 'bg-white border-neutral-200 text-neutral-900 hover:border-neutral-400'
                      }`}
                    >
                      <p className="text-xs font-bold flex items-center justify-between gap-1">
                        <span>Anual</span>
                        <span className="text-[10px] font-mono text-[#65FF00] bg-[#0A0A0C] px-1.5 py-0.5 rounded">
                          -4% OFF
                        </span>
                      </p>
                      <p
                        className={`text-[10px] font-mono tabular-nums mt-0.5 ${
                          selectedBoxCycle === 'anual'
                            ? 'text-neutral-300'
                            : 'text-neutral-500'
                        }`}
                      >
                        {formatBRL(annualEquivalentMonthly)}/mês eq.
                      </p>
                    </button>
                  </div>
                </div>
              )}

              {/* Price Block */}
              <div className="pt-2 border-t border-neutral-100 space-y-1">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="font-mono text-2xl font-extrabold text-neutral-950 tabular-nums">
                    {formatBRL(effectivePrice)}
                  </span>
                  {isOfficialBoxOffer && selectedBoxCycle === 'anual' ? (
                    <span className="font-mono text-xs text-neutral-400 line-through tabular-nums">
                      {formatBRL(annualBaseTotal)}
                    </span>
                  ) : (
                    offer.oldPrice && (
                      <span className="font-mono text-xs text-neutral-400 line-through tabular-nums">
                        {formatBRL(offer.oldPrice)}
                      </span>
                    )
                  )}
                </div>
                {isOfficialBoxOffer && selectedBoxCycle === 'anual' && (
                  <p className="text-[11px] text-emerald-700 font-semibold font-mono tabular-nums">
                    Economia de {formatBRL(annualBaseTotal - annualDiscountedTotal)} com 4% de desconto ao ano (pré-reserva demonstrativa)
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handlePrimaryCartAction}
                  className="flex-1 py-3 px-4 rounded-xl bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>
                    {isOfficialBoxOffer
                      ? `Adicionar ${selectedBoxPlan.title} ao Carrinho`
                      : 'Adicionar ao Carrinho'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleWishlist}
                  className={`py-3 px-4 rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                    alreadySavedToWishlist
                      ? 'bg-[#65FF00] text-[#0A0A0C]'
                      : 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200'
                  }`}
                >
                  {alreadySavedToWishlist ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Na Wishlist</span>
                    </>
                  ) : (
                    <>
                      <Heart className="w-4 h-4" />
                      <span>Wishlist</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Buyer & Community Reviews Section */}
          <section
            aria-label="Avaliações e comentários de compradores"
            className="pt-5 border-t border-neutral-200 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-extrabold text-neutral-950 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-neutral-700" />
                  <span>
                    Avaliações & Comentários ({allProductReviews.length})
                  </span>
                </h3>
                <p className="text-xs text-neutral-500">
                  Opiniões enviadas por usuários conectados e registros demonstrativos iniciais.
                </p>
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-neutral-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setReviewFilter('todas')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    reviewFilter === 'todas'
                      ? 'bg-white text-neutral-950 shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  Todas ({allProductReviews.length})
                </button>
                <button
                  type="button"
                  onClick={() => setReviewFilter('compradores')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    reviewFilter === 'compradores'
                      ? 'bg-white text-neutral-950 shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  Compra registrada (
                  {allProductReviews.filter((r) => r.verifiedPurchase).length})
                </button>
              </div>
            </div>

            {/* Rating Distribution Bar + Composer */}
            <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-5 items-start">
              {/* Rating Score Summary */}
              <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-3">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-3xl font-extrabold text-neutral-950 tabular-nums">
                    {allProductReviews.length > 0 ? avgRating.toFixed(1) : '—'}
                  </span>
                  <span className="text-xs text-neutral-500">de 5,0</span>
                </div>
                <div className="space-y-1.5">
                  {[5, 4, 3, 2, 1].map((starVal) => {
                    const count = allProductReviews.filter(
                      (r) => r.rating === starVal
                    ).length;
                    const pct =
                      allProductReviews.length > 0
                        ? Math.round((count / allProductReviews.length) * 100)
                        : 0;
                    return (
                      <div
                        key={starVal}
                        className="flex items-center gap-2 text-[11px] font-mono tabular-nums"
                      >
                        <span className="w-7 text-neutral-700">{starVal}★</span>
                        <div className="flex-1 h-2 rounded-full bg-neutral-200 overflow-hidden">
                          <div
                            className="h-full bg-amber-400 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-6 text-right text-neutral-500">
                          {count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Write Review Form */}
              {!authUser ? (
                <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-neutral-950">
                      Quer avaliar ou comentar neste produto?
                    </p>
                    <p className="text-xs text-neutral-600">
                      Entre na sua conta conectada para publicar sua nota e comentário.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 whitespace-nowrap"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Entrar para Avaliar</span>
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => void handlePublishReview(e)}
                  className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-neutral-950">
                        Sua avaliação
                      </span>
                      {hasPurchasedProduct && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Compra registrada na conta
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1" role="group" aria-label="Nota em estrelas">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setRating(n)}
                          aria-label={`${n} estrela${n > 1 ? 's' : ''}`}
                          className="p-1 rounded hover:bg-neutral-200 transition-colors"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              n <= rating
                                ? 'fill-amber-400 text-amber-500'
                                : 'text-neutral-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  {!authUser.emailVerified && (
                    <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2 text-[11px] text-amber-900">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                      <span>
                        Sua conta ainda está aguardando verificação de e-mail: o comentário será salvo localmente neste navegador até confirmar o link no seu e-mail.
                      </span>
                    </div>
                  )}

                  {formError && (
                    <p className="text-xs text-red-600 font-medium">{formError}</p>
                  )}

                  <textarea
                    rows={2}
                    maxLength={400}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Conte o que achou da qualidade, embalagem, entrega ou da curadoria..."
                    className="w-full p-3 text-xs rounded-xl border border-neutral-300 bg-white focus:outline-none focus:border-neutral-900 resize-none"
                  />

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-neutral-500 font-mono tabular-nums">
                      {comment.length}/400
                    </span>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-4 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 disabled:opacity-50 whitespace-nowrap"
                    >
                      {submitting ? 'Publicando...' : 'Publicar Avaliação'}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Reviews List */}
            {productReviews.length === 0 ? (
              <div className="py-8 text-center text-xs text-neutral-500 border border-dashed border-neutral-200 rounded-xl">
                Nenhuma avaliação encontrada neste filtro ainda. Seja o primeiro a comentar!
              </div>
            ) : (
              <div className="divide-y divide-neutral-100 border border-neutral-200 rounded-xl bg-white">
                {productReviews.map((rev) => {
                  const isOwn = authUser?.uid === rev.authorId;
                  return (
                    <div key={rev.id} className="p-4 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-bold text-neutral-950">
                            {rev.authorName}
                          </span>
                          <span className="text-neutral-400">
                            @{rev.authorUsername}
                          </span>
                          <span aria-hidden="true" className="text-neutral-300">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-amber-500">
                            {Array.from({ length: 5 }).map((_, idx) => (
                              <Star
                                key={idx}
                                className={`w-3 h-3 ${
                                  idx < rev.rating
                                    ? 'fill-amber-400 text-amber-500'
                                    : 'text-neutral-200'
                                }`}
                              />
                            ))}
                          </span>
                          {rev.variantLabel && (
                            <>
                              <span aria-hidden="true" className="text-neutral-300">
                                ·
                              </span>
                              <span className="text-[11px] font-medium text-neutral-600">
                                {rev.variantLabel}
                              </span>
                            </>
                          )}
                        </div>

                        <div className="flex items-center gap-2 text-[11px] text-neutral-500">
                          {rev.isDemoSeed ? (
                            <span className="text-neutral-500">
                              Exemplo demonstrativo
                            </span>
                          ) : rev.verifiedPurchase ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                              <CheckCircle2 className="w-3 h-3" />
                              Compra registrada
                            </span>
                          ) : null}
                          <span className="font-mono tabular-nums">
                            {rev.createdAt}
                          </span>
                          {isOwn && !rev.isDemoSeed && (
                            <button
                              type="button"
                              onClick={() => void onDeleteReview(rev.id)}
                              title="Excluir minha avaliação"
                              className="p-1 rounded text-neutral-400 hover:text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="text-xs text-neutral-800 leading-relaxed">
                        {rev.comment}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
