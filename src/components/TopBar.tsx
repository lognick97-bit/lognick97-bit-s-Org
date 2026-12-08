import { LogIn, Menu, Search, Settings, UserCheck } from 'lucide-react';
import { FirebaseAuthUserSummary, NavSection, UserProfile } from '../types';

interface TopBarProps {
  onNavigate: (section: NavSection) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  authUser: FirebaseAuthUserSummary | null;
  user: UserProfile;
  onOpenAuthModal: () => void;
  onOpenAccountSettings: () => void;
}

export function TopBar({
  onNavigate,
  searchQuery,
  onSearchChange,
  isSidebarOpen,
  onToggleSidebar,
  authUser,
  user,
  onOpenAuthModal,
  onOpenAccountSettings,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-neutral-200">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3 lg:gap-6">
        {/* Zone 1: Hamburger Menu + Brand */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={isSidebarOpen ? 'Guardar menu lateral' : 'Abrir menu lateral'}
            aria-expanded={isSidebarOpen}
            className="p-2 -ml-2 rounded-lg text-neutral-800 hover:bg-neutral-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            onClick={() => onNavigate('feed')}
            className="font-display text-base sm:text-lg font-extrabold tracking-tight text-neutral-900 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 rounded"
          >
            Ficha Nerd
          </button>
        </div>

        {/* Zone 2: Clean centered search bar */}
        <div className="flex-1 flex justify-center min-w-0 max-w-md mx-auto">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar itens, figuras ou fandoms..."
              aria-label="Buscar itens, figuras ou fandoms"
              className="w-full h-9 pl-9 pr-3 text-xs bg-neutral-100 border border-neutral-200 rounded-lg text-neutral-900 placeholder:text-neutral-500 focus:outline-none focus:bg-white focus:border-neutral-400 transition-colors"
            />
          </div>
        </div>

        {/* Zone 3: Account / Login Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {authUser ? (
            <button
              type="button"
              onClick={onOpenAccountSettings}
              title={`Conta conectada: ${authUser.email || user.displayName}`}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-semibold hover:bg-neutral-800 transition-colors whitespace-nowrap"
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline max-w-[110px] truncate">
                {authUser.displayName || user.displayName}
              </span>
              <span className="sm:hidden">Conta</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onOpenAccountSettings}
                aria-label="Configurações e Privacidade"
                title="Configurações & LGPD"
                className="p-2 rounded-lg text-neutral-700 hover:bg-neutral-100 transition-colors"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 transition-colors whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span>Entrar</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
