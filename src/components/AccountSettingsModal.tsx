import { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Download,
  FileText,
  KeyRound,
  Lock,
  LogOut,
  Shield,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  CURRENT_PRIVACY_VERSION,
  CURRENT_TERMS_VERSION,
  LEGAL_DOCUMENTS,
} from '../data/legalDocs';
import {
  changeUserPassword,
  deleteFirebaseAuthAccount,
  mapFirebaseAuthError,
  resetPasswordEmail,
} from '../firebase';
import {
  FirebaseAuthUserSummary,
  LegalAcceptanceRecord,
  LegalDocumentId,
  PrivacyRequestRecord,
  PrivacyRequestType,
  UserProfile,
} from '../types';

export type AccountSectionTab =
  | 'dados'
  | 'seguranca'
  | 'privacidade'
  | 'termos'
  | 'preferencias'
  | 'excluir';

interface AccountSettingsModalProps {
  initialSection?: AccountSectionTab;
  user: UserProfile;
  authUser: FirebaseAuthUserSummary | null;
  marketingOptIn: boolean;
  legalAcceptances: LegalAcceptanceRecord[];
  privacyRequests: PrivacyRequestRecord[];
  onUpdatePersonalData: (updates: {
    displayName: string;
    location: string;
    bio: string;
    visibility: 'Público' | 'Amigos';
  }) => Promise<void>;
  onToggleMarketingOptIn: (nextValue: boolean) => Promise<void>;
  onSubmitPrivacyRequest: (
    requestType: PrivacyRequestType,
    details: string
  ) => Promise<PrivacyRequestRecord>;
  onExportPersonalData: () => void;
  onConfirmAccountDeletionCleanup: (protocolNote: string) => Promise<void>;
  onOpenLegalDoc: (docId: LegalDocumentId) => void;
  onOpenAuthModal: () => void;
  onResendVerification: () => Promise<void>;
  onCheckVerification: () => Promise<boolean>;
  onSignOut: () => Promise<void>;
  onClose: () => void;
}

const REQUEST_TYPE_LABELS: Record<PrivacyRequestType, string> = {
  acesso: 'Acesso e confirmação de tratamento',
  correcao: 'Correção de dados incompletos ou inexatos',
  informacao_tratamento: 'Informação sobre compartilhamentos e bases legais',
  oposicao_marketing: 'Oposição / revogação de marketing',
  exclusao: 'Eliminação de dados pessoais (com retenções legais)',
};

const REQUEST_STATUS_LABELS: Record<
  PrivacyRequestRecord['status'],
  { label: string; color: string }
> = {
  recebida: {
    label: 'Recebida',
    color: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  em_analise: {
    label: 'Em análise',
    color: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  concluida: {
    label: 'Concluída',
    color: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  retencao_legal_aplicada: {
    label: 'Retenção legal documentada',
    color: 'bg-neutral-100 text-neutral-800 border-neutral-300',
  },
};

export function AccountSettingsModal({
  initialSection = 'dados',
  user,
  authUser,
  marketingOptIn,
  legalAcceptances,
  privacyRequests,
  onUpdatePersonalData,
  onToggleMarketingOptIn,
  onSubmitPrivacyRequest,
  onExportPersonalData,
  onConfirmAccountDeletionCleanup,
  onOpenLegalDoc,
  onOpenAuthModal,
  onResendVerification,
  onCheckVerification,
  onSignOut,
  onClose,
}: AccountSettingsModalProps) {
  const [section, setSection] = useState<AccountSectionTab>(initialSection);

  // 1. Dados pessoais
  const [displayName, setDisplayName] = useState(user.displayName);
  const [location, setLocation] = useState(user.location);
  const [bio, setBio] = useState(user.bio);
  const [visibility, setVisibility] = useState<'Público' | 'Amigos'>(
    user.visibility
  );

  // 2. Segurança e senha
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // 3. Privacidade e dados (LGPD)
  const [requestType, setRequestType] = useState<PrivacyRequestType>('acesso');
  const [requestDetails, setRequestDetails] = useState('');

  // 6. Excluir conta
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteAcknowledge, setDeleteAcknowledge] = useState(false);

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);

  const hasPasswordProvider = Boolean(
    authUser?.providerIds?.includes('password')
  );

  const handleSavePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!displayName.trim()) {
      setFeedback({ kind: 'err', text: 'Informe o nome de exibição.' });
      return;
    }
    setBusy(true);
    try {
      await onUpdatePersonalData({
        displayName: displayName.trim(),
        location: location.trim() || 'Brasil',
        bio: bio.trim(),
        visibility,
      });
      setFeedback({ kind: 'ok', text: 'Dados pessoais atualizados.' });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapFirebaseAuthError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!authUser) {
      setFeedback({
        kind: 'err',
        text: 'Entre na sua conta antes de alterar a senha.',
      });
      return;
    }
    if (newPassword.length < 6) {
      setFeedback({
        kind: 'err',
        text: 'A nova senha precisa ter pelo menos 6 caracteres.',
      });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setFeedback({ kind: 'err', text: 'As novas senhas não conferem.' });
      return;
    }

    setBusy(true);
    try {
      await changeUserPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setFeedback({
        kind: 'ok',
        text: 'Senha alterada com sucesso!',
      });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapFirebaseAuthError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleSendResetLink = async () => {
    setFeedback(null);
    if (!authUser?.email) return;
    setBusy(true);
    try {
      await resetPasswordEmail(authUser.email);
      setFeedback({
        kind: 'ok',
        text: 'Se o e-mail estiver ativo no método E-mail/Senha, enviamos um link de redefinição para sua caixa de entrada.',
      });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapFirebaseAuthError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handlePrivacySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!requestDetails.trim()) {
      setFeedback({
        kind: 'err',
        text: 'Descreva brevemente sua solicitação LGPD.',
      });
      return;
    }
    setBusy(true);
    try {
      const created = await onSubmitPrivacyRequest(
        requestType,
        requestDetails.trim()
      );
      setRequestDetails('');
      setFeedback({
        kind: 'ok',
        text: `Solicitação registrada sob protocolo ${created.protocol}.`,
      });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapFirebaseAuthError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!authUser) {
      setFeedback({
        kind: 'err',
        text: 'Entre na conta que deseja encerrar para reautenticar com segurança.',
      });
      return;
    }
    if (!deleteAcknowledge) {
      setFeedback({
        kind: 'err',
        text: 'Confirme que leu as regras de retenção legal, anonimização e backups.',
      });
      return;
    }

    setBusy(true);
    try {
      await deleteFirebaseAuthAccount(
        hasPasswordProvider ? deletePassword : undefined,
        async () => {
          await onConfirmAccountDeletionCleanup(
            'Solicitação de encerramento de conta confirmada pelo titular com reautenticação.'
          );
        }
      );
      setDeletePassword('');
      onClose();
    } catch (err) {
      setFeedback({ kind: 'err', text: mapFirebaseAuthError(err) });
    } finally {
      setBusy(false);
    }
  };

  const navButtons: {
    id: AccountSectionTab;
    label: string;
    Icon: typeof User;
  }[] = [
    { id: 'dados', label: 'Dados pessoais', Icon: User },
    { id: 'seguranca', label: 'Segurança e senha', Icon: KeyRound },
    { id: 'privacidade', label: 'Privacidade e dados', Icon: Shield },
    { id: 'termos', label: 'Termos e políticas', Icon: FileText },
    { id: 'preferencias', label: 'Preferências', Icon: Bell },
    { id: 'excluir', label: 'Excluir conta', Icon: Trash2 },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Configurações da Conta e Privacidade"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92vh] bg-white border border-neutral-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="bg-[#0A0A0C] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-extrabold truncate">
              Configurações da Conta, Privacidade & LGPD
            </h2>
            <p className="text-[11px] text-neutral-400 truncate">
              {authUser
                ? `Conectado como ${authUser.email || authUser.displayName}`
                : 'Modo visitante local · Entre para sincronizar sua conta e preferências'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações da conta"
            className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-[230px_1fr]">
          {/* Left Navigation */}
          <nav
            aria-label="Seções da conta"
            className="bg-neutral-50 border-b md:border-b-0 md:border-r border-neutral-200 p-3 flex md:flex-col gap-1 overflow-x-auto"
          >
            {navButtons.map(({ id, label, Icon }) => {
              const active = section === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setSection(id);
                    setFeedback(null);
                  }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 text-left ${
                    active
                      ? 'bg-[#0A0A0C] text-[#65FF00]'
                      : id === 'excluir'
                      ? 'text-red-700 hover:bg-red-50'
                      : 'text-neutral-700 hover:bg-neutral-200/70'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Panel */}
          <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
            {feedback && (
              <div
                className={`p-3 rounded-xl border text-xs font-medium flex items-start gap-2 ${
                  feedback.kind === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                {feedback.kind === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            {/* 1. DADOS PESSOAIS */}
            {section === 'dados' && (
              <form
                onSubmit={(e) => void handleSavePersonal(e)}
                className="space-y-4"
              >
                <div>
                  <h3 className="font-display text-base font-extrabold text-neutral-950">
                    Dados pessoais e perfil
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Dados públicos do perfil ficam separados dos registros privados da sua conta.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-neutral-500">E-mail de acesso: </span>
                      <strong className="text-neutral-950">
                        {authUser?.email || 'Não autenticado'}
                      </strong>
                    </div>
                    {authUser ? (
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[11px] font-bold ${
                          authUser.emailVerified
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {authUser.emailVerified
                          ? 'E-mail verificado'
                          : 'Verificação pendente'}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenAuthModal}
                        className="px-3 py-1 rounded-lg bg-[#0A0A0C] text-[#65FF00] font-semibold"
                      >
                        Entrar / Criar conta
                      </button>
                    )}
                  </div>

                  {authUser && !authUser.emailVerified && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void onCheckVerification()}
                        className="px-2.5 py-1 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-[11px] font-semibold"
                      >
                        Atualizar status de verificação
                      </button>
                      <button
                        type="button"
                        onClick={() => void onResendVerification()}
                        className="px-2.5 py-1 rounded-lg bg-white border border-neutral-300 text-[11px] font-semibold"
                      >
                        Reenviar link
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-neutral-800">
                      Nome de exibição
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-300 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-900"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-neutral-800">
                      Cidade / Região
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-300 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-900"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-neutral-800">
                    Visibilidade do perfil (privacidade por padrão)
                  </label>
                  <select
                    value={visibility}
                    onChange={(e) =>
                      setVisibility(e.target.value as 'Público' | 'Amigos')
                    }
                    className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-300 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-900"
                  >
                    <option value="Público">Público (rede Ficha Nerd)</option>
                    <option value="Amigos">Amigos / Conexões</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-neutral-800">
                    Bio do perfil
                  </label>
                  <textarea
                    rows={3}
                    maxLength={240}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full p-3 text-xs rounded-lg border border-neutral-300 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-900 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2.5 rounded-xl bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 disabled:opacity-50"
                >
                  {busy ? 'Salvando...' : 'Salvar Dados Pessoais'}
                </button>
              </form>
            )}

            {/* 2. SEGURANÇA E SENHA */}
            {section === 'seguranca' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-base font-extrabold text-neutral-950">
                    Segurança e senha
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Alterações sensíveis exigem confirmação da sua senha atual. Senhas nunca são armazenadas no aplicativo.
                  </p>
                </div>

                {!authUser ? (
                  <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2.5 text-xs">
                    <p className="text-neutral-700">
                      Entre na sua conta para alterar senha ou gerenciar sessão ativa.
                    </p>
                    <button
                      type="button"
                      onClick={onOpenAuthModal}
                      className="px-4 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] font-bold"
                    >
                      Abrir Login / Cadastro
                    </button>
                  </div>
                ) : (
                  <>
                    {hasPasswordProvider ? (
                      <form
                        onSubmit={(e) => void handlePasswordChange(e)}
                        className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-3"
                      >
                        <p className="text-xs font-bold text-neutral-950 flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5 text-[#10B981]" />
                          <span>Alterar senha com reautenticação</span>
                        </p>
                        <input
                          type="password"
                          required
                          autoComplete="current-password"
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          placeholder="Senha atual (para confirmar identidade)"
                          className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-300 bg-white focus:outline-none focus:border-neutral-900"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="password"
                            required
                            minLength={6}
                            autoComplete="new-password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Nova senha (mín. 6 caracteres)"
                            className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-300 bg-white focus:outline-none focus:border-neutral-900"
                          />
                          <input
                            type="password"
                            required
                            minLength={6}
                            autoComplete="new-password"
                            value={confirmNewPassword}
                            onChange={(e) =>
                              setConfirmNewPassword(e.target.value)
                            }
                            placeholder="Confirmar nova senha"
                            className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-300 bg-white focus:outline-none focus:border-neutral-900"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={busy}
                          className="px-4 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 disabled:opacity-50"
                        >
                          {busy ? 'Atualizando...' : 'Atualizar Senha'}
                        </button>
                      </form>
                    ) : (
                      <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-700 space-y-1">
                        <p className="font-bold text-neutral-950">
                          Conta conectada via provedor Google
                        </p>
                        <p>
                          A senha principal desta conta é gerenciada diretamente pela sua Conta Google.
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 p-4 rounded-xl border border-neutral-200 text-xs">
                      <div>
                        <p className="font-bold text-neutral-950">
                          Sessão atual neste navegador
                        </p>
                        <p className="text-neutral-500">
                          ID da conta: {authUser.uid.slice(0, 10)}...
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {authUser.email && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleSendResetLink()}
                            className="px-3 py-1.5 rounded-lg bg-white border border-neutral-300 hover:border-neutral-900 font-semibold"
                          >
                            Enviar e-mail de redefinição
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void onSignOut()}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-700 font-semibold hover:bg-red-100"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Encerrar sessão</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* 3. PRIVACIDADE E DADOS (LGPD) */}
            {section === 'privacidade' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-extrabold text-neutral-950">
                      Privacidade e seus dados (LGPD)
                    </h3>
                    <p className="text-xs text-neutral-500">
                      Exporte uma cópia dos dados ou abra uma solicitação com protocolo e status.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onExportPersonalData}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Baixar JSON dos dados</span>
                  </button>
                </div>

                <form
                  onSubmit={(e) => void handlePrivacySubmit(e)}
                  className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-3"
                >
                  <p className="text-xs font-bold text-neutral-950">
                    Nova solicitação de titular de dados
                  </p>
                  <select
                    value={requestType}
                    onChange={(e) =>
                      setRequestType(e.target.value as PrivacyRequestType)
                    }
                    className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-300 bg-white focus:outline-none focus:border-neutral-900"
                  >
                    {(
                      Object.keys(REQUEST_TYPE_LABELS) as PrivacyRequestType[]
                    ).map((key) => (
                      <option key={key} value={key}>
                        {REQUEST_TYPE_LABELS[key]}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={2}
                    maxLength={400}
                    required
                    value={requestDetails}
                    onChange={(e) => setRequestDetails(e.target.value)}
                    placeholder="Explique quais dados deseja acessar, corrigir, revisar ou excluir..."
                    className="w-full p-2.5 text-xs rounded-lg border border-neutral-300 bg-white focus:outline-none focus:border-neutral-900 resize-none"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 disabled:opacity-50"
                  >
                    {busy ? 'Registrando...' : 'Gerar Protocolo LGPD'}
                  </button>
                </form>

                {/* Requests History */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-neutral-900">
                    Protocolos registrados ({privacyRequests.length})
                  </p>
                  {privacyRequests.length === 0 ? (
                    <p className="text-xs text-neutral-500 p-4 rounded-xl border border-neutral-200 text-center">
                      Nenhuma solicitação registrada até o momento.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {privacyRequests.map((req) => {
                        const badge = REQUEST_STATUS_LABELS[req.status];
                        return (
                          <div
                            key={req.id}
                            className="p-3 rounded-xl border border-neutral-200 bg-white space-y-1 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono font-bold text-neutral-950">
                                {req.protocol} ·{' '}
                                {REQUEST_TYPE_LABELS[req.requestType]}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded border text-[10px] font-bold ${badge.color}`}
                              >
                                {badge.label}
                              </span>
                            </div>
                            <p className="text-neutral-700">{req.details}</p>
                            {req.retentionNote && (
                              <p className="text-[11px] text-neutral-500">
                                {req.retentionNote}
                              </p>
                            )}
                            <p className="text-[10px] font-mono text-neutral-400">
                              Registrado em {req.createdAt}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 4. TERMOS E POLÍTICAS + HISTÓRICO */}
            {section === 'termos' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-base font-extrabold text-neutral-950">
                    Termos, políticas e histórico de aceites
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Consulte versões vigentes, versões anteriores arquivadas e o registro auditável de aceites e ciências.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {LEGAL_DOCUMENTS.map((docDef) => (
                    <button
                      key={docDef.id}
                      type="button"
                      onClick={() => onOpenLegalDoc(docDef.id)}
                      className="p-3 rounded-xl border border-neutral-200 hover:border-neutral-900 bg-neutral-50 text-left transition-colors space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-neutral-950">
                          {docDef.shortLabel}
                        </span>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#0A0A0C] text-[#65FF00] font-bold">
                          v{docDef.currentVersion}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-500">
                        {docDef.versions.length > 1
                          ? `${docDef.versions.length} versões disponíveis (vigente + anterior)`
                          : 'Versão vigente para leitura'}
                      </p>
                    </button>
                  ))}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-neutral-900">
                    Histórico de aceites e ciência ({legalAcceptances.length})
                  </p>
                  {legalAcceptances.length === 0 ? (
                    <p className="text-xs text-neutral-500 p-4 rounded-xl border border-neutral-200 text-center">
                      Nenhum registro de aceite gravado nesta conta ainda.
                    </p>
                  ) : (
                    <div className="divide-y divide-neutral-100 border border-neutral-200 rounded-xl overflow-hidden">
                      {legalAcceptances.map((acc) => (
                        <div
                          key={acc.id}
                          className="p-3 bg-white flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-neutral-950 truncate">
                              {acc.documentTitle} (v{acc.version})
                            </p>
                            <p className="text-[11px] text-neutral-500">
                              Ação: <strong>{acc.action}</strong> · Origem:{' '}
                              {acc.origin}
                            </p>
                          </div>
                          <span className="font-mono text-[11px] text-neutral-400 shrink-0">
                            {acc.createdAt}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 5. PREFERÊNCIAS */}
            {section === 'preferencias' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-base font-extrabold text-neutral-950">
                    Preferências opcionais de comunicação
                  </h3>
                  <p className="text-xs text-neutral-500">
                    O consentimento para comunicações promocionais é separado dos Termos (v{CURRENT_TERMS_VERSION}) e da Política (v{CURRENT_PRIVACY_VERSION}), começando desativado por padrão.
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-neutral-200 bg-neutral-50 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-neutral-950">
                      Receber novidades, drops e cupons por e-mail
                    </p>
                    <p className="text-[11px] text-neutral-600">
                      Cada alteração registra automaticamente "aceitou" ou "retirou_consentimento" no histórico.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onToggleMarketingOptIn(!marketingOptIn)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                      marketingOptIn
                        ? 'bg-[#65FF00] text-[#0A0A0C]'
                        : 'bg-[#0A0A0C] text-white hover:bg-neutral-800'
                    }`}
                  >
                    {marketingOptIn ? 'Ativado (Desativar)' : 'Desativado (Ativar)'}
                  </button>
                </div>
              </div>
            )}

            {/* 6. EXCLUIR CONTA */}
            {section === 'excluir' && (
              <form
                onSubmit={(e) => void handleDeleteAccount(e)}
                className="space-y-4"
              >
                <div>
                  <h3 className="font-display text-base font-extrabold text-red-700">
                    Solicitação de encerramento e exclusão de conta
                  </h3>
                  <p className="text-xs text-neutral-600 mt-0.5">
                    Antes de confirmar, entenda com transparência o que é removido e o que pode ser retido conforme a lei:
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2 text-xs text-amber-950">
                  <p>
                    <strong>1. Excluídos mediante confirmação:</strong> credencial de acesso da conta, preferências locais deste navegador e conta privada ativa.
                  </p>
                  <p>
                    <strong>2. Retidos por obrigação legal / defesa de direitos:</strong> registros de pedidos quando aplicáveis, histórico de aceite dos Termos e protocolos de solicitação LGPD.
                  </p>
                  <p>
                    <strong>3. Anonimizados / Backups:</strong> publicações comunitárias ou métricas agregadas podem ser anonimizadas para preservar interações de terceiros; cópias em backups automáticos seguem o ciclo técnico de expiração.
                  </p>
                </div>

                {!authUser ? (
                  <div className="p-4 rounded-xl border border-neutral-200 bg-neutral-50 text-xs space-y-2">
                    <p className="text-neutral-700">
                      Para excluir a conta com confirmação de identidade, entre na sua conta primeiro.
                    </p>
                    <button
                      type="button"
                      onClick={onOpenAuthModal}
                      className="px-4 py-2 rounded-lg bg-[#0A0A0C] text-[#65FF00] font-bold"
                    >
                      Entrar na conta
                    </button>
                  </div>
                ) : (
                  <>
                    {hasPasswordProvider && (
                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-neutral-800">
                          Confirme sua senha atual (reautenticação obrigatória)
                        </label>
                        <input
                          type="password"
                          required
                          autoComplete="current-password"
                          value={deletePassword}
                          onChange={(e) => setDeletePassword(e.target.value)}
                          placeholder="Digite sua senha atual"
                          className="w-full h-10 px-3 text-xs rounded-xl border border-neutral-300 bg-neutral-50 focus:bg-white focus:outline-none focus:border-red-600"
                        />
                      </div>
                    )}

                    <label className="flex items-start gap-2 text-xs text-neutral-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={deleteAcknowledge}
                        onChange={(e) => setDeleteAcknowledge(e.target.checked)}
                        className="mt-0.5 rounded border-neutral-400"
                      />
                      <span>
                        Compreendo que a exclusão da credencial é irreversível e que registros sujeitos a obrigação legal, defesa de direitos e backups seguem prazos específicos.
                      </span>
                    </label>

                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors disabled:opacity-50"
                    >
                      {busy
                        ? 'Processando exclusão...'
                        : hasPasswordProvider
                        ? 'Reautenticar e Encerrar Conta'
                        : 'Reautenticar com Google e Encerrar Conta'}
                    </button>
                  </>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
