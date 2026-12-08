import {
  ArrowRightLeft,
  Check,
  Coins,
  Gift,
  Lock,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react';
import { PlatformCoupon, UserProfile } from '../types';

interface CouponTicketListProps {
  user: UserProfile;
  coupons: PlatformCoupon[];
  selectedCouponCode: string | null;
  onSelectCoupon: (code: string | null) => void;
  onExchangeXpForCoins: () => void;
  onUnlockCouponWithXp: (coupon: PlatformCoupon) => void;
  onUnlockCouponWithCoins: (coupon: PlatformCoupon) => void;
  onClaimHolidayCoupon: (coupon: PlatformCoupon) => void;
  compact?: boolean;
}

export function CouponTicketList({
  user,
  coupons,
  selectedCouponCode,
  onSelectCoupon,
  onExchangeXpForCoins,
  onUnlockCouponWithXp,
  onUnlockCouponWithCoins,
  onClaimHolidayCoupon,
  compact = false,
}: CouponTicketListProps) {
  return (
    <div className="space-y-3">
      {/* Wallet & XP -> Moedas FN42 Exchange Bar */}
      <div className="rounded-xl bg-[#0A0A0C] text-white p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
            <span className="inline-flex items-center gap-1 text-[#65FF00] font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              Nível {user.level} · {user.xp} XP
            </span>
            <span className="text-neutral-600">|</span>
            <span className="inline-flex items-center gap-1 text-[#F59E0B] font-bold">
              <Coins className="w-3.5 h-3.5" />
              {user.coins} Moedas FN42
            </span>
          </div>

          <button
            type="button"
            disabled={user.xp < 40}
            onClick={onExchangeXpForCoins}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#65FF00] text-[#0A0A0C] text-[11px] font-bold hover:bg-[#5CE600] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <ArrowRightLeft className="w-3 h-3" />
            <span>Trocar 40 XP → +80 Moedas</span>
          </button>
        </div>
        <p className="text-[11px] text-neutral-400 leading-snug">
          Bazar e Lives compartilham a mesma carteira de Moedas FN42 e XP. Use seus pontos para liberar cupons ou descontos extras.
        </p>
      </div>

      {/* Mobile-style Perforated Voucher Cards */}
      <div className="space-y-2.5">
        {coupons.map((coupon) => {
          const isHoliday = Boolean(coupon.isHolidayDecember);
          const reqLevel = coupon.requiredLevel ?? 2;
          const reqXp = coupon.requiredXp ?? 180;
          const meetsHolidayGate = user.level >= reqLevel || user.xp >= reqXp;
          const xpPercentForHoliday =
            reqXp > 0
              ? Math.min(100, Math.round((user.xp / reqXp) * 100))
              : 100;
          const isUnlocked =
            user.unlockedCouponIds.includes(coupon.id) ||
            (!isHoliday && coupon.xpCost === 0 && coupon.coinsCost === 0);
          const isSelected = selectedCouponCode === coupon.code;

          return (
            <div
              key={coupon.id}
              className={`relative rounded-xl border overflow-hidden transition-colors flex items-stretch bg-white ${
                isSelected
                  ? 'border-[#0A0A0C] ring-2 ring-[#65FF00]'
                  : isHoliday
                  ? 'border-red-200 bg-red-50/20'
                  : 'border-neutral-200'
              }`}
            >
              {/* Left Perforated Stub (Mobile App Voucher Style) */}
              <div
                className="w-24 sm:w-28 shrink-0 text-white px-2.5 py-3 flex flex-col items-center justify-center text-center relative border-r-2 border-dashed border-white/60"
                style={{ backgroundColor: coupon.accentColor }}
              >
                {/* Top & bottom ticket notch */}
                <span
                  aria-hidden="true"
                  className="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-[#F5F6F8] border border-neutral-200"
                />
                <span
                  aria-hidden="true"
                  className="absolute -bottom-2 -right-2 w-4 h-4 rounded-full bg-[#F5F6F8] border border-neutral-200"
                />
                {isHoliday ? (
                  <Gift className="w-4 h-4 mb-1 opacity-95" />
                ) : (
                  <Ticket className="w-4 h-4 mb-1 opacity-95" />
                )}
                <span className="font-mono text-xs sm:text-sm font-extrabold leading-tight tracking-tight">
                  {coupon.badgeText}
                </span>
                <span className="font-mono text-[9px] uppercase tracking-wider opacity-85 mt-1">
                  {coupon.code}
                </span>
              </div>

              {/* Right Ticket Content & Selector */}
              <div className="flex-1 min-w-0 p-3 flex flex-col justify-between gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-display text-xs sm:text-sm font-bold text-neutral-950 leading-snug">
                        {coupon.title}
                      </p>
                      {coupon.sponsoredBy && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-red-100 text-red-700 whitespace-nowrap">
                          {coupon.sponsoredBy}
                        </span>
                      )}
                    </div>
                    {!compact && (
                      <p className="text-[11px] text-neutral-600 mt-1 leading-snug">
                        {coupon.subtitle}
                      </p>
                    )}
                  </div>

                  {/* Radio Selector Circle when Unlocked */}
                  {isUnlocked && (
                    <button
                      type="button"
                      onClick={() =>
                        onSelectCoupon(isSelected ? null : coupon.code)
                      }
                      aria-label={
                        isSelected
                          ? `Remover cupom ${coupon.code}`
                          : `Selecionar cupom ${coupon.code}`
                      }
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-[#0A0A0C] border-[#0A0A0C] text-[#65FF00]'
                          : 'bg-white border-neutral-300 hover:border-neutral-600'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>

                {/* Action Row */}
                <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                  {isUnlocked ? (
                    <button
                      type="button"
                      onClick={() =>
                        onSelectCoupon(isSelected ? null : coupon.code)
                      }
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#65FF00] text-[#0A0A0C]'
                          : 'bg-neutral-900 text-white hover:bg-neutral-800'
                      }`}
                    >
                      {isSelected ? 'Cupom Selecionado' : 'Usar este Cupom'}
                    </button>
                  ) : isHoliday ? (
                    <div className="w-full space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1 text-red-700 font-bold">
                          <Lock className="w-3 h-3" />
                          {meetsHolidayGate
                            ? 'Nível/XP suficiente atingido!'
                            : `Meta campanha: Nível ${reqLevel}+ ou ${reqXp} XP (${user.xp}/${reqXp})`}
                        </span>
                        {!meetsHolidayGate && (
                          <span className="text-neutral-500">
                            {xpPercentForHoliday}%
                          </span>
                        )}
                      </div>
                      {!meetsHolidayGate && (
                        <div className="w-full h-1.5 rounded-full bg-red-100 overflow-hidden">
                          <div
                            className="h-full bg-red-600 rounded-full transition-all"
                            style={{ width: `${xpPercentForHoliday}%` }}
                          />
                        </div>
                      )}
                      <button
                        type="button"
                        disabled={!meetsHolidayGate}
                        onClick={() => onClaimHolidayCoupon(coupon)}
                        className="w-full py-1.5 px-3 rounded-lg bg-red-600 text-white text-[11px] font-bold hover:bg-red-700 disabled:bg-neutral-200 disabled:text-neutral-500 disabled:cursor-not-allowed transition-colors"
                      >
                        {meetsHolidayGate
                          ? `Resgatar ${coupon.code}`
                          : `Requer Nível ${reqLevel}+ ou ${reqXp} XP para liberar`}
                      </button>
                    </div>
                  ) : coupon.xpCost === 0 && coupon.coinsCost === 0 ? (
                    <button
                      type="button"
                      onClick={() => onUnlockCouponWithCoins(coupon)}
                      className="px-3 py-1 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-[11px] font-bold hover:bg-neutral-800 whitespace-nowrap"
                    >
                      Ativar Cupom Grátis
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={user.xp < coupon.xpCost}
                        onClick={() => onUnlockCouponWithXp(coupon)}
                        className="px-2.5 py-1 rounded-lg bg-neutral-900 text-white text-[11px] font-semibold hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap font-mono tabular-nums"
                      >
                        Trocar {coupon.xpCost} XP
                      </button>
                      <button
                        type="button"
                        disabled={user.coins < coupon.coinsCost}
                        onClick={() => onUnlockCouponWithCoins(coupon)}
                        className="px-2.5 py-1 rounded-lg bg-[#F59E0B] text-[#0A0A0C] text-[11px] font-bold hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap font-mono tabular-nums"
                      >
                        Trocar {coupon.coinsCost} Moedas
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface CouponPickerModalProps {
  user: UserProfile;
  coupons: PlatformCoupon[];
  selectedCouponCode: string | null;
  onSelectCoupon: (code: string | null) => void;
  onExchangeXpForCoins: () => void;
  onUnlockCouponWithXp: (coupon: PlatformCoupon) => void;
  onUnlockCouponWithCoins: (coupon: PlatformCoupon) => void;
  onClaimHolidayCoupon: (coupon: PlatformCoupon) => void;
  isOfficialOwner?: boolean;
  onOpenCouponsAdmin?: () => void;
  onClose: () => void;
}

export function CouponPickerModal({
  user,
  coupons,
  selectedCouponCode,
  onSelectCoupon,
  onExchangeXpForCoins,
  onUnlockCouponWithXp,
  onUnlockCouponWithCoins,
  onClaimHolidayCoupon,
  isOfficialOwner = false,
  onOpenCouponsAdmin,
  onClose,
}: CouponPickerModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Espaço para Escolher Cupons"
    >
      {/* Mobile-app-width bottom sheet / dialog */}
      <div className="bg-[#F5F6F8] w-full max-w-[440px] max-h-[88vh] rounded-t-2xl sm:rounded-2xl shadow-2xl border border-neutral-200 flex flex-col overflow-hidden">
        {/* Top Mobile Sheet Handle & Header */}
        <div className="bg-white border-b border-neutral-200 px-4 pt-2.5 pb-3.5 shrink-0">
          <div className="w-10 h-1 rounded-full bg-neutral-300 mx-auto mb-2.5 sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-extrabold text-neutral-950">
                Espaço de Cupons FN42
              </h2>
              <p className="text-[11px] text-neutral-500">
                Selecione um voucher para Bazar, Lives ou Carrinho
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {isOfficialOwner && onOpenCouponsAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCouponsAdmin();
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-[11px] font-bold hover:bg-neutral-800 whitespace-nowrap"
                >
                  Administrar
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar seletor de cupons"
                className="p-2 rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-950"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Voucher Tickets */}
        <div className="p-4 overflow-y-auto flex-1">
          <CouponTicketList
            user={user}
            coupons={coupons}
            selectedCouponCode={selectedCouponCode}
            onSelectCoupon={onSelectCoupon}
            onExchangeXpForCoins={onExchangeXpForCoins}
            onUnlockCouponWithXp={onUnlockCouponWithXp}
            onUnlockCouponWithCoins={onUnlockCouponWithCoins}
            onClaimHolidayCoupon={onClaimHolidayCoupon}
          />
        </div>

        {/* Bottom Confirm Action */}
        <div className="bg-white border-t border-neutral-200 px-4 py-3 flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs">
            <span className="text-neutral-500">Cupom ativo: </span>
            <span className="font-mono font-bold text-neutral-950">
              {selectedCouponCode || 'Nenhum'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 transition-colors"
          >
            Confirmar Cupom
          </button>
        </div>
      </div>
    </div>
  );
}
