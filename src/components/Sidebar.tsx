import {
  Bookmark,
  Clapperboard,
  Heart,
  Home,
  Puzzle,
  Scale,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Ticket,
  User,
  Users,
  X,
} from 'lucide-react';
import { NavSection, UserProfile } from '../types';

interface SidebarProps {
  activeSection: NavSection;
  fandomsFilter?: 'todos' | 'meus_fandoms';
  onNavigate: (section: NavSection) => void;
  onOpenMyFandoms?: () => void;
  onOpenMyCoupons?: () => void;
  onOpenCouponsAdmin?: () => void;
  onOpenAccountSettings: () => void;
  onOpenLegalDocs: () => void;
  wishlistCount: number;
  joinedFandomsCount?: number;
  activeCouponsCount?: number;
  isOfficialOwner?: boolean;
  cartCount: number;
  user: UserProfile;
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({
  activeSection,
  fandomsFilter = 'todos',
  onNavigate,
  onOpenMyFandoms,
  onOpenMyCoupons,
  onOpenCouponsAdmin,
  onOpenAccountSettings,
  onOpenLegalDocs,
  wishlistCount,
  joinedFandomsCount = 0,
  activeCouponsCount = 0,
  isOfficialOwner = false,
  cartCount,
  user,
  isOpen,
  onClose,
}: SidebarProps) {
  const navItems: {
    id: NavSection;
    label: string;
    icon: typeof Home;
    count?: number;
  }[] = [
    { id: 'feed', label: 'Feed', icon: Home },
    { id: 'lives', label: 'Lives & Reels', icon: Clapperboard },
    {
      id: 'entretenimento',
      label: 'Ficha de Interesses',
      icon: Puzzle,
      count: user.boxSlotsUsed,
    },
    { id: 'fandoms', label: 'Fandoms', icon: Users },
    { id: 'lojas', label: 'Lojas', icon: ShoppingBag },
    { id: 'carrinho', label: 'Carrinho', icon: ShoppingCart, count: cartCount },
    { id: 'perfil', label: 'Perfil', icon: User },
  ];

  const handleSelect = (id: NavSection) => {
    onNavigate(id);
    onClose();
  };

  const xpPercent = Math.min(100, Math.round((user.xp / user.xpNext) * 100));

  const sidebarBody = (
    <div className="flex flex-col h-full bg-[#0A0A0C] text-white w-[264px] px-4 py-4 select-none overflow-y-auto">
      {/* Brand Header matching FiCHA NERD [42] */}
      <div className="flex items-center justify-between px-2 mb-4">
        <button
          onClick={() => handleSelect('feed')}
          className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#65FF00] rounded-md"
        >
          <span className="font-display text-lg font-extrabold tracking-tight text-white whitespace-nowrap">
            FiCHA NERD
          </span>
          <span className="inline-flex items-center justify-center px-2 py-0.5 text-xs font-mono font-bold text-[#65FF00] border border-[#65FF00] rounded bg-[#65FF00]/10 tabular-nums">
            42
          </span>
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Guardar menu lateral"
          className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary Navigation - compact spacing */}
      <nav className="space-y-1" aria-label="Navegação principal">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            activeSection === item.id &&
            !(item.id === 'fandoms' && fandomsFilter === 'meus_fandoms');
          return (
            <div key={item.id} className="space-y-1">
              <button
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#65FF00] ${
                  active
                    ? 'bg-[#65FF00] text-[#0A0A0C]'
                    : 'text-neutral-200 hover:bg-neutral-900 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#0A0A0C]' : 'text-[#65FF00]'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`text-xs font-mono tabular-nums font-bold ${
                      active ? 'text-[#0A0A0C]' : 'text-[#65FF00]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>

              {item.id === 'fandoms' && (
                <div className="ml-4 pl-3 border-l border-neutral-800 space-y-1 py-1">
                  <div className="flex items-center justify-between text-[11px] text-neutral-400 px-1">
                    <span>Itens curtidos</span>
                    <span className="font-mono tabular-nums text-neutral-300">
                      {wishlistCount} salvos
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenMyFandoms) {
                        onOpenMyFandoms();
                        onClose();
                      } else {
                        handleSelect('fandoms');
                      }
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      activeSection === 'fandoms' &&
                      fandomsFilter === 'meus_fandoms'
                        ? 'bg-[#65FF00]/15 text-[#65FF00] border border-[#65FF00]/40'
                        : 'text-neutral-300 bg-neutral-900/90 border border-neutral-800 hover:border-[#65FF00]/60'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <Heart className="w-3.5 h-3.5 text-[#65FF00] shrink-0" />
                      <span className="truncate">Abrir Meus Fandoms</span>
                    </span>
                    <span className="text-[10px] font-mono tabular-nums text-[#65FF00]">
                      {joinedFandomsCount}
                    </span>
                  </button>
                </div>
              )}

              {item.id === 'lojas' && (
                <div className="ml-4 pl-3 border-l border-neutral-800 space-y-1 py-1">
                  <div className="flex items-center justify-between text-[11px] text-neutral-400 px-1">
                    <span>Cupons & campanhas</span>
                    <span className="font-mono tabular-nums text-neutral-300">
                      {activeCouponsCount} ativos
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenMyCoupons) {
                        onOpenMyCoupons();
                        onClose();
                      } else {
                        handleSelect('lojas');
                      }
                    }}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap text-neutral-300 bg-neutral-900/90 border border-neutral-800 hover:border-[#65FF00]/60"
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <Heart className="w-3.5 h-3.5 text-[#65FF00] shrink-0" />
                      <span className="truncate">Meus Cupons</span>
                    </span>
                    <span className="text-[10px] font-mono tabular-nums text-[#65FF00]">
                      {activeCouponsCount}
                    </span>
                  </button>
                  {isOfficialOwner && onOpenCouponsAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenCouponsAdmin();
                        onClose();
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap text-[#65FF00] bg-[#65FF00]/10 border border-[#65FF00]/40 hover:bg-[#65FF00]/20"
                    >
                      <span className="inline-flex items-center gap-2 truncate">
                        <Ticket className="w-3.5 h-3.5 text-[#65FF00] shrink-0" />
                        <span className="truncate">Administrar Cupons</span>
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Profile, XP Card & Account/Legal Links */}
      <div className="mt-4 pt-3.5 border-t border-neutral-800 space-y-2.5">
        <button
          onClick={() => handleSelect('entretenimento')}
          className="w-full text-left p-3 rounded-xl bg-neutral-900/80 border border-neutral-800 hover:border-neutral-700 transition-colors"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-white truncate">
              @{user.username}
            </span>
            <span className="text-[11px] font-mono text-[#65FF00] tabular-nums">
              Nível {user.level}
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-neutral-800 overflow-hidden mb-1.5">
            <div
              className="h-full bg-[#65FF00] rounded-full transition-all duration-300"
              style={{ width: `${xpPercent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-neutral-400 font-mono tabular-nums">
            <span>
              EXP {user.xp}/{user.xpNext}
            </span>
            <span className="inline-flex items-center gap-1 text-[#65FF00]">
              <Sparkles className="w-3 h-3" />
              BoxNerd {user.boxSlotsUsed}/16
            </span>
          </div>
        </button>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              onOpenAccountSettings();
              onClose();
            }}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-neutral-900 border border-neutral-800 hover:border-[#65FF00]/60 text-[11px] font-semibold text-neutral-200 transition-colors"
          >
            <Settings className="w-3.5 h-3.5 text-[#65FF00]" />
            <span>Conta & LGPD</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenLegalDocs();
              onClose();
            }}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-neutral-900 border border-neutral-800 hover:border-[#65FF00]/60 text-[11px] font-semibold text-neutral-200 transition-colors"
          >
            <Scale className="w-3.5 h-3.5 text-[#65FF00]" />
            <span>Termos</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Compact collapsed icon rail ("guardado") matching screenshot on sm+ screens */}
      {!isOpen && (
        <aside
          aria-label="Barra lateral recolhida"
          className="hidden sm:flex flex-col items-center justify-between w-16 shrink-0 bg-[#0A0A0C] text-white border-r border-neutral-800 py-3.5 select-none sticky top-0 h-screen"
        >
          <div className="flex flex-col items-center gap-4 w-full px-2">
            <button
              type="button"
              onClick={() => handleSelect('feed')}
              title="Ficha Nerd 42"
              className="inline-flex items-center justify-center px-2 py-1 text-xs font-mono font-bold text-[#65FF00] border border-[#65FF00] rounded bg-[#65FF00]/10 tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#65FF00]"
            >
              42
            </button>

            <nav className="flex flex-col items-center gap-1.5 w-full" aria-label="Navegação compacta">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    title={item.label}
                    aria-label={item.label}
                    className={`relative w-10 h-10 rounded-xl flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#65FF00] ${
                      active
                        ? 'bg-[#65FF00] text-[#0A0A0C]'
                        : 'text-[#65FF00] hover:bg-neutral-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {typeof item.count === 'number' && item.count > 0 && (
                      <span
                        className={`absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-mono font-bold flex items-center justify-center tabular-nums ${
                          active
                            ? 'bg-[#0A0A0C] text-[#65FF00]'
                            : 'bg-[#65FF00] text-[#0A0A0C]'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-col items-center gap-2 w-full px-2 pt-3 border-t border-neutral-800/90">
            {onOpenMyCoupons && (
              <button
                type="button"
                onClick={onOpenMyCoupons}
                title={`Meus Cupons (${activeCouponsCount} ativos)`}
                aria-label="Meus Cupons"
                className="w-10 h-10 rounded-lg bg-neutral-900 border border-neutral-800 hover:border-[#65FF00]/60 text-[#65FF00] flex items-center justify-center transition-colors"
              >
                <Ticket className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (onOpenMyFandoms) {
                  onOpenMyFandoms();
                  onClose();
                } else {
                  handleSelect('fandoms');
                }
              }}
              title="Itens curtidos: Abrir Meus Fandoms"
              aria-label="Abrir Meus Fandoms"
              className={`w-10 h-10 rounded-lg border flex items-center justify-center transition-colors ${
                activeSection === 'fandoms' && fandomsFilter === 'meus_fandoms'
                  ? 'bg-[#65FF00] text-[#0A0A0C] border-[#65FF00]'
                  : 'bg-neutral-900 border-neutral-800 hover:border-[#65FF00]/60 text-[#65FF00]'
              }`}
            >
              <Bookmark className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenAccountSettings}
              title="Configurações da Conta & LGPD"
              aria-label="Configurações da Conta e LGPD"
              className="w-10 h-9 rounded-lg bg-neutral-900 border border-neutral-800 hover:border-[#65FF00]/60 text-[#65FF00] flex items-center justify-center transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleSelect('perfil')}
              title={`@${user.username} · Nível ${user.level}`}
              aria-label="Perfil"
              className="w-10 h-8 rounded-lg bg-neutral-900 border border-neutral-800 text-[10px] font-mono font-bold text-[#65FF00] flex items-center justify-center tabular-nums"
            >
              Nv{user.level}
            </button>
          </div>
        </aside>
      )}

      {/* Expanded full Sidebar Drawer when opened via hamburger */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside
            aria-label="Menu lateral Ficha Nerd"
            className="relative z-10 h-full shadow-2xl border-r border-neutral-800 bg-[#0A0A0C]"
          >
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
}
