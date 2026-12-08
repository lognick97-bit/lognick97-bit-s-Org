import { Megaphone, Settings, ShieldCheck, Star } from 'lucide-react';
import { ArcadeBadgeType } from '../types';

const BADGE_CONFIG: Record<
  ArcadeBadgeType,
  {
    label: string;
    bg: string;
    icon: typeof Star;
  }
> = {
  destaque: {
    label: 'Destaque',
    bg: 'bg-[#7C3AED]',
    icon: Star,
  },
  patrocinado: {
    label: 'Patrocinado',
    bg: 'bg-[#F97316]',
    icon: Megaphone,
  },
  oficial: {
    label: 'Oficial',
    bg: 'bg-[#EF4444]',
    icon: ShieldCheck,
  },
  equipe: {
    label: 'Ficha',
    bg: 'bg-[#10B981]',
    icon: Settings,
  },
};

interface ArcadeAvatarProps {
  initials: string;
  badge: ArcadeBadgeType;
  size?: 'mini' | 'md' | 'lg';
  darkSurface?: boolean;
}

export function ArcadeAvatar({
  initials,
  badge,
  size = 'md',
  darkSurface = false,
}: ArcadeAvatarProps) {
  const cfg = BADGE_CONFIG[badge];
  const Icon = cfg.icon;

  if (size === 'mini') {
    return (
      <div className="relative w-11 h-11 rounded-md overflow-hidden border border-neutral-200 bg-neutral-100 shrink-0 flex flex-col justify-between select-none">
        <div className="flex-1 flex items-center justify-center text-[11px] font-bold text-neutral-700 tracking-tight">
          {initials}
        </div>
        <div className={`${cfg.bg} text-white text-[8px] font-semibold py-0.5 text-center leading-none truncate px-0.5`}>
          {cfg.label}
        </div>
      </div>
    );
  }

  if (size === 'lg') {
    return (
      <div
        className={`relative w-full aspect-square rounded-lg overflow-hidden border ${
          darkSurface
            ? 'border-neutral-700 bg-[#141518] text-white'
            : 'border-neutral-200 bg-[#FAFAFB] text-neutral-800'
        } flex flex-col justify-between select-none`}
      >
        <div className="flex-1 flex items-center justify-center font-display text-3xl font-extrabold tracking-tight">
          {initials}
        </div>
        <div
          className={`${cfg.bg} text-white px-3 py-2 flex items-center justify-center gap-1.5 text-sm font-semibold`}
        >
          <Icon className="w-4 h-4 shrink-0" />
          <span className="whitespace-nowrap">{cfg.label}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-16 h-16 rounded-lg overflow-hidden border ${
        darkSurface
          ? 'border-neutral-700 bg-[#141518] text-white'
          : 'border-neutral-200 bg-neutral-900 text-white'
      } shrink-0 flex flex-col justify-between select-none`}
    >
      <div className="flex-1 flex items-center justify-center font-display text-lg font-extrabold tracking-tight">
        {initials}
      </div>
      <div
        className={`${cfg.bg} text-white px-1.5 py-1 flex items-center justify-center gap-1 text-[10px] font-semibold leading-none`}
      >
        <Icon className="w-2.5 h-2.5 shrink-0" />
        <span className="whitespace-nowrap">{cfg.label}</span>
      </div>
    </div>
  );
}

export function ArcadeBadgeText({ badge }: { badge: ArcadeBadgeType }) {
  const cfg = BADGE_CONFIG[badge];
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold text-white ${cfg.bg} whitespace-nowrap shrink-0`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      {cfg.label}
    </span>
  );
}
