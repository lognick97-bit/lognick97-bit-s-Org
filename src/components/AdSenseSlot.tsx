import { useEffect } from 'react';
import { ShoppingBag } from 'lucide-react';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

interface AdSenseSlotProps {
  variant: 'sidebar' | 'feed' | 'corner' | 'banner';
  slotId?: string;
  onOpenLojas?: () => void;
}

const ADSENSE_CLIENT = (import.meta.env.VITE_ADSENSE_CLIENT || '').trim();
const ADSENSE_DEFAULT_SLOT = (import.meta.env.VITE_ADSENSE_SLOT || '').trim();

export function AdSenseSlot({
  variant,
  slotId,
  onOpenLojas,
}: AdSenseSlotProps) {
  const resolvedSlot = (slotId || ADSENSE_DEFAULT_SLOT).trim();
  const isConfigured = Boolean(ADSENSE_CLIENT && resolvedSlot);

  useEffect(() => {
    if (!isConfigured) return;

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-fn42-adsense="true"]'
    );
    if (!existingScript) {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        ADSENSE_CLIENT
      )}`;
      script.crossOrigin = 'anonymous';
      script.setAttribute('data-fn42-adsense', 'true');
      document.head.appendChild(script);
    }

    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
    } catch {
      // Ignore AdSense push errors when blocked by browser extensions
    }
  }, [isConfigured, resolvedSlot]);

  if (isConfigured) {
    return (
      <section
        aria-label="Espaço de anúncios Google AdSense"
        className={`bg-white border border-neutral-200 rounded-xl ${
          variant === 'corner' ? 'p-3.5' : 'p-4'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400">
            {variant === 'corner'
              ? 'Anúncio de cantinho · Google AdSense'
              : variant === 'banner'
              ? 'Publicidade Vitrine · Google AdSense'
              : 'Publicidade · Google AdSense'}
          </span>
        </div>

        <ins
          className="adsbygoogle block w-full overflow-hidden rounded-lg"
          style={{
            display: 'block',
            minHeight: variant === 'corner' ? 120 : variant === 'banner' ? 100 : 180,
          }}
          data-ad-client={ADSENSE_CLIENT}
          data-ad-slot={resolvedSlot}
          data-ad-format={variant === 'banner' ? 'horizontal' : 'auto'}
          data-full-width-responsive="true"
        />

        {variant === 'corner' && onOpenLojas && (
          <button
            type="button"
            onClick={onOpenLojas}
            className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-neutral-800 underline underline-offset-2 hover:text-neutral-600"
          >
            <ShoppingBag className="w-3 h-3" />
            <span>Ir para Lojas</span>
          </button>
        )}
      </section>
    );
  }

  if (variant === 'corner') {
    return (
      <section
        aria-label="Anúncio de cantinho Google AdSense"
        className="p-3.5 rounded-xl bg-neutral-100/80 border border-neutral-200 space-y-2"
      >
        <span className="block text-[10px] font-mono uppercase tracking-wider text-neutral-400">
          Anúncio de cantinho · Google AdSense
        </span>
        <p className="text-xs font-bold text-neutral-900">
          Espaço temporário Google AdSense
        </p>
        <p className="text-[11px] text-neutral-600 leading-relaxed">
          Anúncios externos ficam discretos aqui enquanto o sistema próprio de brechós e lojas não é ativado, mantendo o grupo 100% comunitário.
        </p>
        {onOpenLojas && (
          <button
            type="button"
            onClick={onOpenLojas}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-neutral-900 underline underline-offset-2 hover:text-neutral-600"
          >
            <ShoppingBag className="w-3 h-3" />
            <span>Ir para Lojas</span>
          </button>
        )}
      </section>
    );
  }

  if (variant === 'banner') {
    return (
      <section
        aria-label="Espaço de anúncios Google AdSense na vitrine"
        className="bg-white border border-dashed border-neutral-300 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-mono text-neutral-500">
            <span>Google AdSense</span>
            <span aria-hidden="true">·</span>
            <span>Espaço Vitrine Lojas</span>
          </div>
          <p className="font-display text-sm font-bold text-neutral-950">
            Espaço de anúncios temporário
          </p>
          <p className="text-xs text-neutral-600 leading-relaxed">
            Reservado para anúncios do Google AdSense enquanto o sistema próprio de anúncios de brechós e lojas parceiras não é ativado.
          </p>
        </div>
        <span className="text-[11px] font-mono text-neutral-400 whitespace-nowrap shrink-0">
          Banner Horizontal · Lojas
        </span>
      </section>
    );
  }

  return (
    <section
      aria-label="Espaço de anúncios Google AdSense"
      className="bg-white border border-dashed border-neutral-300 rounded-xl p-5 flex flex-col justify-between gap-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">
          Google AdSense
        </span>
        <span className="text-[10px] font-mono text-neutral-400">
          {variant === 'feed' ? 'Bloco no Feed' : 'Espaço Lateral'}
        </span>
      </div>

      <div className="py-5 px-3 rounded-lg bg-neutral-50 border border-neutral-200/80 text-center space-y-1.5">
        <p className="font-display text-sm font-bold text-neutral-900">
          Espaço de anúncios temporário
        </p>
        <p className="text-xs text-neutral-500 leading-relaxed max-w-[260px] mx-auto">
          Reservado para anúncios do Google AdSense enquanto a rede ainda não ativa os anúncios próprios de brechós e lojas.
        </p>
      </div>
    </section>
  );
}
