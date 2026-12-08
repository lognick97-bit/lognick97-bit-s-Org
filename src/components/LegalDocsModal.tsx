import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  FileText,
  History,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';
import { LEGAL_DOCUMENTS, PENDING_CONTROLLER_ITEMS } from '../data/legalDocs';
import { LegalDocumentId } from '../types';

interface LegalDocsModalProps {
  initialDocId?: LegalDocumentId;
  onClose: () => void;
}

export function LegalDocsModal({
  initialDocId = 'termos_uso',
  onClose,
}: LegalDocsModalProps) {
  const [activeDocId, setActiveDocId] = useState<LegalDocumentId>(initialDocId);
  const activeDoc =
    LEGAL_DOCUMENTS.find((d) => d.id === activeDocId) || LEGAL_DOCUMENTS[0];

  const [selectedVersion, setSelectedVersion] = useState<string>(
    activeDoc.currentVersion
  );

  useEffect(() => {
    setSelectedVersion(activeDoc.currentVersion);
  }, [activeDoc.id, activeDoc.currentVersion]);

  const activeVersionObj =
    activeDoc.versions.find((v) => v.version === selectedVersion) ||
    activeDoc.versions[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Documentos Legais e Privacidade"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90vh] bg-white border border-neutral-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="bg-[#0A0A0C] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Scale className="w-5 h-5 text-[#65FF00] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-extrabold truncate">
                Termos, Privacidade (LGPD) & Políticas
              </h2>
              <p className="text-[11px] text-neutral-400 truncate">
                Minutas versionadas para transparência e revisão jurídica antes do lançamento
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar documentos legais"
            className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Document Tabs */}
        <div className="px-4 sm:px-5 py-2.5 bg-neutral-50 border-b border-neutral-200 flex items-center gap-1.5 overflow-x-auto">
          {LEGAL_DOCUMENTS.map((docDef) => {
            const active = docDef.id === activeDoc.id;
            return (
              <button
                key={docDef.id}
                type="button"
                onClick={() => setActiveDocId(docDef.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#0A0A0C] text-[#65FF00]'
                    : 'bg-white border border-neutral-200 text-neutral-700 hover:border-neutral-400'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{docDef.shortLabel}</span>
                <span className="font-mono text-[10px] opacity-80">
                  v{docDef.currentVersion}
                </span>
              </button>
            );
          })}
        </div>

        {/* Document Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Draft Disclaimer Banner */}
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-950 space-y-1">
              <p className="font-bold">
                Minuta de desenvolvimento para revisão por advogado brasileiro
              </p>
              <p className="text-amber-800 leading-relaxed">
                Este documento não declara conformidade jurídica automática nem inventa dados empresariais não confirmados (CNPJ, razão social, endereço ou canal DPO). Confira ao final os itens pendentes do controlador.
              </p>
            </div>
          </div>

          {/* Version Header & Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4">
            <div>
              <h3 className="font-display text-lg font-extrabold text-neutral-950">
                {activeDoc.title}
              </h3>
              <p className="text-xs text-neutral-500 font-mono mt-0.5">
                Versão {activeVersionObj.version} · Vigência:{' '}
                {activeVersionObj.effectiveDate} · Status:{' '}
                {activeVersionObj.status === 'vigente'
                  ? 'Vigente'
                  : 'Arquivada (Histórico)'}
              </p>
            </div>

            {activeDoc.versions.length > 1 && (
              <div className="inline-flex items-center gap-1.5 bg-neutral-100 p-1 rounded-lg">
                <History className="w-3.5 h-3.5 text-neutral-500 ml-1.5" />
                {activeDoc.versions.map((ver) => (
                  <button
                    key={ver.version}
                    type="button"
                    onClick={() => setSelectedVersion(ver.version)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors ${
                      selectedVersion === ver.version
                        ? 'bg-[#0A0A0C] text-[#65FF00]'
                        : 'text-neutral-600 hover:text-neutral-950'
                    }`}
                  >
                    v{ver.version}
                    {ver.status === 'vigente' ? ' (Vigente)' : ' (Anterior)'}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Version Changelog */}
          <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs space-y-1">
            <p className="font-bold text-neutral-900">
              Resumo das alterações (v{activeVersionObj.version})
            </p>
            <p className="text-neutral-600 leading-relaxed">
              {activeVersionObj.changeSummary}
            </p>
          </div>

          {/* Sections */}
          <div className="space-y-4">
            {activeVersionObj.sections.map((sec) => (
              <section key={sec.heading} className="space-y-1.5">
                <h4 className="font-display text-sm font-bold text-neutral-950">
                  {sec.heading}
                </h4>
                <div className="space-y-1.5">
                  {sec.body.map((paragraph, i) => (
                    <p
                      key={i}
                      className="text-xs sm:text-sm text-neutral-700 leading-relaxed"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </div>

          {/* Pending Controller Data Checklist */}
          <section className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-neutral-950">
              <ShieldCheck className="w-4 h-4 text-[#10B981]" />
              <span>Informações pendentes antes da publicação pública</span>
            </div>
            <ul className="list-disc pl-5 space-y-1 text-xs text-neutral-600">
              {PENDING_CONTROLLER_ITEMS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-neutral-200 bg-neutral-50 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 transition-colors"
          >
            Fechar Leitura
          </button>
        </div>
      </div>
    </div>
  );
}
