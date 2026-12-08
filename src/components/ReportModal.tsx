import { useState } from 'react';
import { Ban, Flag, ShieldAlert, X } from 'lucide-react';
import { ModerationReason, ModerationTargetType } from '../types';

export interface ReportTargetPayload {
  targetType: ModerationTargetType;
  targetId: string;
  targetAuthorUsername: string;
  targetPreview: string;
}

interface ReportModalProps {
  target: ReportTargetPayload;
  onSubmitReport: (payload: {
    targetType: ModerationTargetType;
    targetId: string;
    targetAuthorUsername: string;
    reason: ModerationReason;
    details: string;
    alsoBlockUser: boolean;
  }) => Promise<void>;
  onClose: () => void;
}

const REASON_OPTIONS: { id: ModerationReason; label: string }[] = [
  {
    id: 'conteudo_improprio',
    label: 'Conteúdo impróprio, discurso de ódio ou assédio',
  },
  {
    id: 'protecao_menor',
    label: 'Risco ou exposição envolvendo criança/adolescente (ECA)',
  },
  {
    id: 'fraude_golpe',
    label: 'Tentativa de golpe, venda irregular ou fraude',
  },
  {
    id: 'propriedade_intelectual',
    label: 'Violação de direitos autorais ou uso indevido de marca',
  },
  {
    id: 'assedio_spam',
    label: 'Spam repetitivo ou abuso comunitário',
  },
];

export function ReportModal({
  target,
  onSubmitReport,
  onClose,
}: ReportModalProps) {
  const [reason, setReason] = useState<ModerationReason>('conteudo_improprio');
  const [details, setDetails] = useState('');
  const [alsoBlockUser, setAlsoBlockUser] = useState(true);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onSubmitReport({
        targetType: target.targetType,
        targetId: target.targetId,
        targetAuthorUsername: target.targetAuthorUsername,
        reason,
        details:
          details.trim() || `Denúncia enviada contra @${target.targetAuthorUsername}`,
        alsoBlockUser,
      });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Denunciar conteúdo ou usuário"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-4"
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white border border-neutral-200 rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="bg-[#0A0A0C] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#65FF00]" />
            <h2 className="font-display text-sm sm:text-base font-extrabold">
              Denunciar & Proteger Comunidade
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar denúncia"
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 text-xs">
            <p className="font-bold text-neutral-950">
              Alvo: @{target.targetAuthorUsername}
            </p>
            <p className="text-neutral-600 line-clamp-2 mt-0.5">
              {target.targetPreview}
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-neutral-800">
              Motivo da denúncia
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as ModerationReason)}
              className="w-full h-10 px-3 text-xs rounded-xl border border-neutral-300 bg-white focus:outline-none focus:border-neutral-900"
            >
              {REASON_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-neutral-800">
              Detalhes para moderação (opcional)
            </label>
            <textarea
              rows={3}
              maxLength={360}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Descreva o ocorrido para análise da equipe..."
              className="w-full p-3 text-xs rounded-xl border border-neutral-300 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-900 resize-none"
            />
          </div>

          <label className="flex items-start gap-2 p-3 rounded-xl bg-red-50/70 border border-red-200 text-xs text-red-900 cursor-pointer">
            <input
              type="checkbox"
              checked={alsoBlockUser}
              onChange={(e) => setAlsoBlockUser(e.target.checked)}
              className="mt-0.5 rounded border-red-400"
            />
            <span className="leading-snug">
              <strong className="inline-flex items-center gap-1">
                <Ban className="w-3 h-3" /> Bloquear @{target.targetAuthorUsername}
              </strong>{' '}
              e ocultar imediatamente suas publicações nesta conta.
            </span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-neutral-600 hover:bg-neutral-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 disabled:opacity-50"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>{busy ? 'Enviando...' : 'Registrar Denúncia'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
