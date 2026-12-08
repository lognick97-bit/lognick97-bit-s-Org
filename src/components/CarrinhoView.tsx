import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Coins,
  CreditCard,
  Gift,
  Minus,
  Plus,
  QrCode,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  Tag,
  Ticket,
  Trash2,
  Truck,
} from 'lucide-react';
import { formatBRL } from '../data/seed';
import {
  CartItem,
  CheckoutPayload,
  NavSection,
  PaymentMethod,
  PlatformCoupon,
  ShippingCarrier,
  UserProfile,
} from '../types';
import { SafeImage } from './SafeImage';

interface CarrinhoViewProps {
  items: CartItem[];
  user: UserProfile;
  coupons: PlatformCoupon[];
  selectedCouponCode: string | null;
  onSelectCoupon: (code: string | null) => void;
  useCoinsDiscount: boolean;
  onToggleCoinsDiscount: () => void;
  onOpenCouponWallet: () => void;
  onQuickAddCaixaBox: () => void;
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onCheckout: (payload: CheckoutPayload) => void | Promise<void>;
  onNavigate: (section: NavSection) => void;
}

const FREE_SHIPPING_THRESHOLD = 199;
const SHIPPING_FEE_PAC = 19.9;
const SHIPPING_FEE_SEDEX = 34.9;
const SHIPPING_FEE_SEDEX_DISCOUNT = 14.9;
const COINS_REDEEM_COST = 100;
const COINS_REDEEM_BRL = 10;

export function CarrinhoView({
  items,
  user,
  coupons,
  selectedCouponCode,
  onSelectCoupon,
  useCoinsDiscount,
  onToggleCoinsDiscount,
  onOpenCouponWallet,
  onQuickAddCaixaBox,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
  onNavigate,
}: CarrinhoViewProps) {
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Pix');
  const [shippingChoice, setShippingChoice] = useState<'standard' | 'sedex'>('standard');
  const [confirmedOrderId, setConfirmedOrderId] = useState<string | null>(null);

  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const visibleCoupons = coupons.filter((c) => c.active !== false);

  const activeCoupon = visibleCoupons.find(
    (c) =>
      c.code === selectedCouponCode &&
      (user.unlockedCouponIds.includes(c.id) ||
        (!c.isHolidayDecember && c.xpCost === 0 && c.coinsCost === 0))
  );

  const hasCaixaBox = items.some(
    (i) =>
      i.id === 'offer-box-natal' ||
      i.id.startsWith('box-fn42') ||
      i.title.toUpperCase().includes('BOX_FN42') ||
      i.title.toLowerCase().includes('caixa box')
  );
  const bonusBoxCount =
    activeCoupon?.kind === 'box2x1' && hasCaixaBox ? 1 : 0;

  const couponDiscount =
    activeCoupon?.kind === 'percent' && activeCoupon.discountPercent
      ? subtotal * (activeCoupon.discountPercent / 100)
      : 0;

  const canUseCoins = user.coins >= COINS_REDEEM_COST && subtotal > 0;
  const coinsDiscount =
    useCoinsDiscount && canUseCoins
      ? Math.min(COINS_REDEEM_BRL, Math.max(0, subtotal - couponDiscount))
      : 0;

  const discountedSubtotal = Math.max(
    0,
    subtotal - couponDiscount - coinsDiscount
  );

  const freeShippingByCoupon = activeCoupon?.kind === 'shipping';
  const qualifiesFreeShipping =
    discountedSubtotal >= FREE_SHIPPING_THRESHOLD ||
    freeShippingByCoupon ||
    items.length === 0;

  const shippingCarrier: ShippingCarrier =
    shippingChoice === 'sedex'
      ? 'Expresso SEDEX'
      : qualifiesFreeShipping
      ? 'Frete Grátis FN42'
      : 'Correios PAC';

  const shipping =
    items.length === 0
      ? 0
      : shippingChoice === 'sedex'
      ? qualifiesFreeShipping
        ? SHIPPING_FEE_SEDEX_DISCOUNT
        : SHIPPING_FEE_SEDEX
      : qualifiesFreeShipping
      ? 0
      : SHIPPING_FEE_PAC;

  const total = discountedSubtotal + shipping;
  const missingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD - discountedSubtotal
  );

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;

    const found = visibleCoupons.find((c) => c.code === code);
    if (!found) {
      setCouponError('Cupom não encontrado ou pausado. Use o botão Escolher Cupom (Celular).');
      return;
    }
    if (!user.unlockedCouponIds.includes(found.id)) {
      if (found.isHolidayDecember) {
        setCouponError(
          'Cupom de Natal bloqueado: requer Nível 2+ ou 180 XP. Abra o seletor celular.'
        );
        return;
      }
      if (found.xpCost > 0 || found.coinsCost > 0) {
        setCouponError(
          `Desbloqueie ${found.code} trocando ${found.xpCost} XP ou ${found.coinsCost} Moedas no seletor celular.`
        );
        return;
      }
    }

    onSelectCoupon(found.code);
    setCouponError('');
    setCouponInput('');
  };

  const handleFinishOrder = () => {
    const orderNum = `FN42-${String(Date.now()).slice(-4)}`;
    setConfirmedOrderId(orderNum);
    setCouponInput('');
    void onCheckout({
      paymentMethod,
      shippingCarrier,
      shippingFee: shipping,
      subtotal,
      discountAmount: Number((couponDiscount + coinsDiscount).toFixed(2)),
      totalAmount: Number(total.toFixed(2)),
      couponCode: activeCoupon?.code || '',
    });
  };

  if (confirmedOrderId) {
    return (
      <div className="max-w-[840px] mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white border border-neutral-200 rounded-2xl p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-[#65FF00]/20 text-[#10B981] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-neutral-950">
            Pedido demonstrativo #{confirmedOrderId} registrado!
          </h1>
          <p className="text-sm text-neutral-600 max-w-md mx-auto">
            O registro demonstrativo foi salvo no histórico (sem cobrança real via Pix, cartão ou boleto) e você ganhou +30 XP e +25 Moedas FN42 no seu perfil.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={() => {
                setConfirmedOrderId(null);
                onNavigate('lojas');
              }}
              className="px-4 py-2.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold hover:bg-neutral-800"
            >
              Continuar explorando Lojas
            </button>
            <button
              onClick={() => {
                setConfirmedOrderId(null);
                onNavigate('entretenimento');
              }}
              className="px-4 py-2.5 rounded-lg bg-white border border-neutral-200 text-xs font-semibold text-neutral-800 hover:border-neutral-400"
            >
              Abrir Ficha de Interesses
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-neutral-950">
            Carrinho de Compras
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Use cupons do Bazar, troque XP por Moedas FN42 e ative o bônus Natal 2x1 em Caixas Box.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            onClick={onOpenCouponWallet}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#65FF00] text-[#0A0A0C] text-xs font-bold hover:bg-[#5CE600] transition-colors whitespace-nowrap"
          >
            <Ticket className="w-3.5 h-3.5" />
            <span>Escolher Cupom (Celular)</span>
          </button>
          <button
            onClick={() => onNavigate('lojas')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-neutral-200 text-xs font-semibold text-neutral-900 hover:border-neutral-400 transition-colors whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Voltar para Lojas</span>
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-neutral-200 rounded-xl p-10 text-center space-y-3">
          <ShoppingCart className="w-8 h-8 text-neutral-400 mx-auto" />
          <p className="text-sm font-bold text-neutral-950">
            Seu carrinho está vazio
          </p>
          <p className="text-xs text-neutral-500 max-w-md mx-auto">
            Adicione drops da UPDATE Store, Caixas Box ou artbooks nas Lojas e Lives para aplicar seus cupons.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <button
              onClick={onQuickAddCaixaBox}
              title="Adicionar Caixa Box FN42 ao carrinho"
              className="px-5 py-2.5 rounded-lg bg-red-600 text-white text-xs font-bold tracking-wide hover:bg-red-700"
            >
              ADICIONAR
            </button>
            <button
              onClick={() => onNavigate('lojas')}
              className="px-4 py-2.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold hover:bg-neutral-800"
            >
              Explorar Lojas
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-6 items-start">
          {/* Left Column: Free Shipping Meter + Cart Items + Mobile Coupon Space */}
          <div className="space-y-4">
            {/* Free Shipping Progress */}
            <div className="bg-white border border-neutral-200 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 text-neutral-900">
                  <Truck className="w-4 h-4 text-[#10B981]" />
                  {qualifiesFreeShipping
                    ? freeShippingByCoupon
                      ? 'Frete Grátis ativado pelo cupom FRETE42!'
                      : 'Você desbloqueou Frete Grátis!'
                    : `Faltam ${formatBRL(missingForFreeShipping)} para Frete Grátis`}
                </span>
                <span className="font-mono text-neutral-500 tabular-nums">
                  {totalCount + bonusBoxCount}{' '}
                  {totalCount + bonusBoxCount === 1 ? 'item' : 'itens'}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-neutral-100 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${
                      qualifiesFreeShipping
                        ? 100
                        : Math.min(
                            100,
                            Math.round(
                              (discountedSubtotal / FREE_SHIPPING_THRESHOLD) * 100
                            )
                          )
                    }%`,
                    backgroundColor: qualifiesFreeShipping
                      ? '#65FF00'
                      : '#0A0A0C',
                  }}
                />
              </div>
            </div>

            {/* Cart Items List */}
            <div className="bg-white border border-neutral-200 rounded-xl divide-y divide-neutral-100">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-20 h-16 rounded-lg overflow-hidden bg-neutral-100 border border-neutral-200 shrink-0">
                      <SafeImage
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-cover"
                        fallbackLabel={item.title}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-neutral-500">
                        {item.storeName} · {item.category}
                      </p>
                      <h2 className="font-display text-sm sm:text-base font-bold text-neutral-950 truncate">
                        {item.title}
                      </h2>
                      {item.subtitle && (
                        <p className="text-[11px] font-medium text-neutral-600 truncate">
                          {item.subtitle}
                        </p>
                      )}
                      <p className="font-mono text-sm font-bold text-neutral-900 tabular-nums mt-0.5">
                        {formatBRL(item.price)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                    <div className="inline-flex items-center border border-neutral-200 rounded-lg bg-neutral-50">
                      <button
                        onClick={() => onUpdateQuantity(item.id, -1)}
                        aria-label={`Diminuir quantidade de ${item.title}`}
                        className="p-2 text-neutral-700 hover:text-neutral-950"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-xs font-mono font-bold text-neutral-950 tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => onUpdateQuantity(item.id, 1)}
                        aria-label={`Aumentar quantidade de ${item.title}`}
                        className="p-2 text-neutral-700 hover:text-neutral-950"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="font-mono text-sm font-bold text-neutral-950 tabular-nums w-24 text-right">
                      {formatBRL(item.price * item.quantity)}
                    </span>

                    <button
                      onClick={() => onRemoveItem(item.id)}
                      aria-label={`Remover ${item.title} do carrinho`}
                      className="p-2 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}

              {/* Christmas Mês 12 2x1 Bonus Caixa Box Line Item */}
              {bonusBoxCount > 0 && (
                <div className="p-4 sm:p-5 bg-red-50/60 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-lg bg-red-600 text-white flex items-center justify-center shrink-0">
                      <Gift className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-red-700">
                        Cupom NATALBOX2X1 · Anúncios Parceiros Mês 12
                      </p>
                      <p className="font-display text-sm font-bold text-neutral-950 truncate">
                        +1 Caixa Box Colecionador Surpresa FN42 (Bônus 2x1)
                      </p>
                      <p className="text-xs text-neutral-600">
                        1 Caixa Box comprada = Compre 1 e Leve 2
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-extrabold text-[#10B981] shrink-0">
                    GRÁTIS
                  </span>
                </div>
              )}
            </div>

            {/* Prompt to add Caixa Box if Natal 2x1 is selected but no box in cart */}
            {activeCoupon?.kind === 'box2x1' && !hasCaixaBox && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-red-800">
                    Cupom NATALBOX2X1 selecionado!
                  </p>
                  <p className="text-xs text-red-700">
                    Adicione uma Caixa Box FN42 ao carrinho para levar a 2ª unidade grátis.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onQuickAddCaixaBox}
                  className="px-3.5 py-2 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 whitespace-nowrap"
                >
                  + Adicionar Caixa Box (R$ 199,90)
                </button>
              </div>
            )}

            {/* Payment Method & Shipping Carrier Selection */}
            <section
              aria-label="Pagamento e modalidade de frete"
              className="bg-white border border-neutral-200 rounded-xl p-4 sm:p-5 space-y-5"
            >
              <div className="space-y-2.5">
                <h2 className="font-display text-sm font-bold text-neutral-950 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-neutral-700" />
                  <span>Forma de Pagamento</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: 'Pix', label: 'Pix Instantâneo', sub: 'Aprovação na hora', Icon: QrCode },
                      { id: 'Cartão de Crédito', label: 'Cartão de Crédito', sub: 'Até 6x sem juros', Icon: CreditCard },
                      { id: 'Boleto', label: 'Boleto Bancário', sub: 'Compensação 1-2d', Icon: Receipt },
                    ] as const
                  ).map(({ id, label, sub, Icon }) => {
                    const active = paymentMethod === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setPaymentMethod(id)}
                        className={`p-3 rounded-xl border text-left transition-colors flex items-start gap-2.5 ${
                          active
                            ? 'bg-[#0A0A0C] text-white border-[#0A0A0C]'
                            : 'bg-neutral-50 text-neutral-900 border-neutral-200 hover:border-neutral-400'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 mt-0.5 shrink-0 ${
                            active ? 'text-[#65FF00]' : 'text-neutral-600'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold leading-tight">{label}</p>
                          <p
                            className={`text-[11px] mt-0.5 ${
                              active ? 'text-neutral-300' : 'text-neutral-500'
                            }`}
                          >
                            {sub}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-neutral-100">
                <h2 className="font-display text-sm font-bold text-neutral-950 flex items-center gap-2">
                  <Truck className="w-4 h-4 text-neutral-700" />
                  <span>Modalidade de Frete</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShippingChoice('standard')}
                    className={`p-3 rounded-xl border text-left transition-colors flex items-center justify-between gap-2 ${
                      shippingChoice === 'standard'
                        ? 'bg-[#0A0A0C] text-white border-[#0A0A0C]'
                        : 'bg-neutral-50 text-neutral-900 border-neutral-200 hover:border-neutral-400'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold">
                        {qualifiesFreeShipping ? 'Frete Grátis FN42' : 'Correios PAC'}
                      </p>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          shippingChoice === 'standard'
                            ? 'text-neutral-300'
                            : 'text-neutral-500'
                        }`}
                      >
                        Entrega padrão (4 a 7 dias úteis)
                      </p>
                    </div>
                    <span
                      className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                        qualifiesFreeShipping
                          ? 'text-[#65FF00]'
                          : shippingChoice === 'standard'
                          ? 'text-white'
                          : 'text-neutral-900'
                      }`}
                    >
                      {qualifiesFreeShipping ? 'Grátis' : formatBRL(SHIPPING_FEE_PAC)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShippingChoice('sedex')}
                    className={`p-3 rounded-xl border text-left transition-colors flex items-center justify-between gap-2 ${
                      shippingChoice === 'sedex'
                        ? 'bg-[#0A0A0C] text-white border-[#0A0A0C]'
                        : 'bg-neutral-50 text-neutral-900 border-neutral-200 hover:border-neutral-400'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold">Expresso SEDEX</p>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          shippingChoice === 'sedex'
                            ? 'text-neutral-300'
                            : 'text-neutral-500'
                        }`}
                      >
                        Prioridade loja (1 a 2 dias úteis)
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold tabular-nums shrink-0">
                      {formatBRL(
                        qualifiesFreeShipping
                          ? SHIPPING_FEE_SEDEX_DISCOUNT
                          : SHIPPING_FEE_SEDEX
                      )}
                    </span>
                  </button>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Order Summary */}
          <aside className="bg-white border border-neutral-200 rounded-xl p-5 space-y-5 lg:sticky lg:top-20">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-neutral-950">
                Resumo do Pedido
              </h2>
              <button
                type="button"
                onClick={onOpenCouponWallet}
                className="text-xs font-bold text-neutral-900 underline underline-offset-2 hover:text-neutral-600"
              >
                Abrir seletor celular
              </button>
            </div>

            {/* Coupon Code Input */}
            <form onSubmit={handleApplyCoupon} className="space-y-1.5">
              <label className="text-xs font-medium text-neutral-600 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" />
                <span>
                  Código do cupom
                  {visibleCoupons.length > 0
                    ? ` (${visibleCoupons
                        .slice(0, 3)
                        .map((c) => c.code)
                        .join(', ')})`
                    : ''}
                </span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Digite o código"
                  className="flex-1 h-9 px-3 text-xs uppercase font-mono rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-400"
                />
                <button
                  type="submit"
                  className="h-9 px-3 rounded-lg bg-neutral-900 text-white text-xs font-semibold hover:bg-neutral-800 whitespace-nowrap"
                >
                  Aplicar
                </button>
              </div>
              {couponError && (
                <p className="text-[11px] text-red-600">{couponError}</p>
              )}
              {activeCoupon && (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-[#10B981] font-semibold">
                    Cupom {activeCoupon.code} ativo ({activeCoupon.badgeText})
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectCoupon(null)}
                    className="text-[11px] text-neutral-500 hover:text-neutral-900 underline"
                  >
                    Remover
                  </button>
                </div>
              )}
            </form>

            {/* Moedas FN42 Toggle */}
            <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-neutral-950 flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-[#F59E0B]" />
                  <span>Usar {COINS_REDEEM_COST} Moedas FN42</span>
                </p>
                <p className="text-[11px] text-neutral-500 font-mono tabular-nums">
                  Saldo: {user.coins} Moedas · vale -{formatBRL(COINS_REDEEM_BRL)}
                </p>
              </div>
              <button
                type="button"
                disabled={!canUseCoins}
                onClick={onToggleCoinsDiscount}
                aria-pressed={useCoinsDiscount}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                  useCoinsDiscount && canUseCoins
                    ? 'bg-[#65FF00] text-[#0A0A0C]'
                    : 'bg-white border border-neutral-300 text-neutral-700 disabled:opacity-40'
                }`}
              >
                {useCoinsDiscount && canUseCoins ? 'Aplicado' : 'Usar Moedas'}
              </button>
            </div>

            {/* Totals Breakdown */}
            <div className="space-y-2.5 pt-3 border-t border-neutral-100 text-xs">
              <div className="flex items-center justify-between text-neutral-600">
                <span>Subtotal ({totalCount} itens)</span>
                <span className="font-mono tabular-nums">{formatBRL(subtotal)}</span>
              </div>

              {couponDiscount > 0 && activeCoupon && (
                <div className="flex items-center justify-between text-[#10B981] font-semibold">
                  <span>Desconto ({activeCoupon.code})</span>
                  <span className="font-mono tabular-nums">
                    -{formatBRL(couponDiscount)}
                  </span>
                </div>
              )}

              {coinsDiscount > 0 && (
                <div className="flex items-center justify-between text-[#F59E0B] font-semibold">
                  <span>Moedas FN42 ({COINS_REDEEM_COST} un.)</span>
                  <span className="font-mono tabular-nums">
                    -{formatBRL(coinsDiscount)}
                  </span>
                </div>
              )}

              {bonusBoxCount > 0 && (
                <div className="flex items-center justify-between text-red-700 font-semibold">
                  <span>Bônus NATALBOX2X1 (Mês 12)</span>
                  <span className="font-mono">+1 Caixa Box Grátis</span>
                </div>
              )}

              <div className="flex items-center justify-between text-neutral-600">
                <span>Frete ({shippingCarrier})</span>
                <span className="font-mono tabular-nums">
                  {shipping === 0 ? 'Grátis' : formatBRL(shipping)}
                </span>
              </div>

              <div className="flex items-center justify-between text-neutral-600">
                <span>Pagamento</span>
                <span className="font-semibold text-neutral-900">{paymentMethod}</span>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-neutral-200 text-sm font-bold text-neutral-950">
                <span>Total</span>
                <span className="font-mono text-lg tabular-nums">
                  {formatBRL(total)}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2 text-[11px] text-amber-900">
              <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
              <span>
                <strong>Modo demonstrativo:</strong> ainda não há gateway de pagamento ou entrega real integrado. O pedido registra apenas uma simulação no seu histórico.
              </span>
            </div>

            <button
              onClick={handleFinishOrder}
              className="w-full py-3 px-4 rounded-xl bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 transition-colors"
            >
              Registrar Pedido Demonstrativo
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
