import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import {
  CURRENT_PRIVACY_VERSION,
  CURRENT_TERMS_VERSION,
} from '../data/legalDocs';
import {
  loginWithEmail,
  mapFirebaseAuthError,
  registerWithEmail,
  resetPasswordEmail,
  signInWithGoogle,
} from '../firebase';
import {
  FirebaseAuthUserSummary,
  LegalDocumentId,
  PendingComplianceSync,
} from '../types';

export type AuthModalTab = 'login' | 'cadastro' | 'recuperar';

interface AuthModalProps {
  initialTab?: AuthModalTab;
  authUser: FirebaseAuthUserSummary | null;
  needsConsentForGoogleUser?: boolean;
  onOpenLegalDoc: (docId: LegalDocumentId) => void;
  onRegisterCompliance: (payload: PendingComplianceSync) => Promise<void>;
  onResendVerification: () => Promise<void>;
  onCheckVerification: () => Promise<boolean>;
  onClose: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthModal({
  initialTab = 'login',
  authUser,
  needsConsentForGoogleUser = false,
  onOpenLegalDoc,
  onRegisterCompliance,
  onResendVerification,
  onCheckVerification,
  onClose,
}: AuthModalProps) {
  const [tab, setTab] = useState<AuthModalTab>(initialTab);

  // Shared / Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Separate explicit checkboxes for Cadastro & Google first-time compliance
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acknowledgedPrivacy, setAcknowledgedPrivacy] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    if (!EMAIL_REGEX.test(email.trim())) {
      setErrorMsg('Informe um endereço de e-mail válido.');
      return;
    }
    if (!password) {
      setErrorMsg('Informe sua senha para entrar.');
      return;
    }

    setBusy(true);
    try {
      const cred = await loginWithEmail(email, password);
      if (!cred.user.emailVerified) {
        setInfoMsg(
          'Conta conectada, mas seu e-mail ainda aguarda verificação. Confira sua caixa de entrada ou clique em "Reenviar verificação" abaixo.'
        );
      } else {
        onClose();
      }
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const cleanEmail = email.trim();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setErrorMsg('Informe um e-mail válido.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg(
        'A senha precisa ter pelo menos 6 caracteres (recomendado 8+ com letras e números).'
      );
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('A confirmação de senha não confere.');
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg(
        `É obrigatório aceitar os Termos de Uso (v${CURRENT_TERMS_VERSION}) para criar a conta.`
      );
      return;
    }
    if (!acknowledgedPrivacy) {
      setErrorMsg(
        `É obrigatório confirmar ciência da Política de Privacidade LGPD (v${CURRENT_PRIVACY_VERSION}).`
      );
      return;
    }

    setBusy(true);
    try {
      const cleanName =
        displayName.trim() || cleanEmail.split('@')[0] || 'Colecionador';
      await registerWithEmail(cleanEmail, password, cleanName);

      await onRegisterCompliance({
        email: cleanEmail,
        displayName: cleanName,
        username: cleanName
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, '_')
          .slice(0, 24),
        marketingOptIn,
        termsVersion: CURRENT_TERMS_VERSION,
        privacyVersion: CURRENT_PRIVACY_VERSION,
        origin: 'cadastro',
        recordedAtIso: new Date().toISOString(),
      });

      setPassword('');
      setConfirmPassword('');
      setInfoMsg(
        'Conta criada! Enviamos um link de verificação para o seu e-mail. Confirme o e-mail para concluir a ativação da sua conta.'
      );
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleAuth = async (origin: 'login' | 'cadastro') => {
    setErrorMsg('');
    setInfoMsg('');

    if (origin === 'cadastro' && (!acceptedTerms || !acknowledgedPrivacy)) {
      setErrorMsg(
        'Antes de concluir o cadastro com Google, marque o aceite dos Termos de Uso e a ciência da Política de Privacidade.'
      );
      return;
    }

    setBusy(true);
    try {
      const cred = await signInWithGoogle();
      if (origin === 'cadastro' || acceptedTerms || acknowledgedPrivacy) {
        await onRegisterCompliance({
          email: cred.user.email || '',
          displayName: cred.user.displayName || 'Colecionador FN42',
          username: (cred.user.email?.split('@')[0] || 'colecionador')
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, '_')
            .slice(0, 24),
          marketingOptIn,
          termsVersion: CURRENT_TERMS_VERSION,
          privacyVersion: CURRENT_PRIVACY_VERSION,
          origin,
          recordedAtIso: new Date().toISOString(),
        });
        onClose();
      } else {
        // Login tab with Google: if user hasn't accepted terms yet, parent will keep consent prompt open
        if (!needsConsentForGoogleUser) {
          onClose();
        }
      }
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmExistingGoogleConsent = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!acceptedTerms || !acknowledgedPrivacy) {
      setErrorMsg(
        'Marque o aceite dos Termos de Uso e a ciência da Política de Privacidade para concluir.'
      );
      return;
    }
    if (!authUser) return;
    setBusy(true);
    try {
      await onRegisterCompliance({
        email: authUser.email || '',
        displayName: authUser.displayName || 'Colecionador FN42',
        username: (authUser.email?.split('@')[0] || 'colecionador')
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, '_')
          .slice(0, 24),
        marketingOptIn,
        termsVersion: CURRENT_TERMS_VERSION,
        privacyVersion: CURRENT_PRIVACY_VERSION,
        origin: 'login',
        recordedAtIso: new Date().toISOString(),
      });
      onClose();
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    if (!EMAIL_REGEX.test(email.trim())) {
      setErrorMsg('Informe um endereço de e-mail válido.');
      return;
    }

    setBusy(true);
    try {
      await resetPasswordEmail(email);
    } catch {
      // Intentionally swallow enumeration differences; still show neutral guidance unless network fails
    } finally {
      setBusy(false);
      setInfoMsg(
        'Se este endereço de e-mail estiver cadastrado, enviaremos um link para redefinir sua senha. Verifique também a caixa de spam.'
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Autenticação Ficha Nerd 42"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[92vh] bg-white border border-neutral-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="bg-[#0A0A0C] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center px-2 py-0.5 text-xs font-mono font-bold text-[#65FF00] border border-[#65FF00] rounded bg-[#65FF00]/10">
              42
            </span>
            <div>
              <h2 className="font-display text-base font-extrabold">
                Conta Ficha Nerd 42
              </h2>
              <p className="text-[11px] text-neutral-400">
                Entre para sincronizar coleções, pedidos e favoritos
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar autenticação"
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Email Verification Pending Banner */}
          {authUser && !authUser.emailVerified && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2.5 text-xs">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-amber-950">
                    Verificação de e-mail pendente ({authUser.email})
                  </p>
                  <p className="text-amber-800 mt-0.5">
                    Confirme o link enviado ao seu e-mail para concluir a ativação da sua conta.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void onCheckVerification()}
                  className="px-3 py-1.5 rounded-lg bg-[#0A0A0C] text-[#65FF00] font-semibold"
                >
                  Já verifiquei meu e-mail
                </button>
                <button
                  type="button"
                  onClick={() => void onResendVerification()}
                  className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 font-semibold"
                >
                  Reenviar e-mail
                </button>
              </div>
            </div>
          )}

          {/* First-time Google User Consent Gate */}
          {authUser && authUser.emailVerified && needsConsentForGoogleUser ? (
            <form
              onSubmit={(e) => void handleConfirmExistingGoogleConsent(e)}
              className="space-y-4"
            >
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950">
                <p className="font-bold">
                  Bem-vindo(a), {authUser.displayName || authUser.email}!
                </p>
                <p className="text-emerald-800 mt-0.5">
                  Para finalizar o registro da sua conta com histórico versionado, leia e confirme os documentos abaixo:
                </p>
              </div>

              <LegalCheckboxesBlock
                acceptedTerms={acceptedTerms}
                setAcceptedTerms={setAcceptedTerms}
                acknowledgedPrivacy={acknowledgedPrivacy}
                setAcknowledgedPrivacy={setAcknowledgedPrivacy}
                marketingOptIn={marketingOptIn}
                setMarketingOptIn={setMarketingOptIn}
                onOpenLegalDoc={onOpenLegalDoc}
              />

              {errorMsg && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-xl bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 disabled:opacity-50"
              >
                {busy ? 'Registrando...' : 'Confirmar e Continuar'}
              </button>
            </form>
          ) : (
            <>
              {/* Separated Tabs: Entrar / Criar Conta / Recuperar Senha */}
              <div
                role="tablist"
                aria-label="Fluxos de autenticação"
                className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-neutral-100"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'login'}
                  onClick={() => {
                    setTab('login');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors ${
                    tab === 'login'
                      ? 'bg-[#0A0A0C] text-[#65FF00]'
                      : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  Entrar
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'cadastro'}
                  onClick={() => {
                    setTab('cadastro');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors ${
                    tab === 'cadastro'
                      ? 'bg-[#0A0A0C] text-[#65FF00]'
                      : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  Criar Conta
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'recuperar'}
                  onClick={() => {
                    setTab('recuperar');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors ${
                    tab === 'recuperar'
                      ? 'bg-[#0A0A0C] text-[#65FF00]'
                      : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  Recuperar
                </button>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {infoMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{infoMsg}</span>
                </div>
              )}

              {/* TAB 1: LOGIN */}
              {tab === 'login' && (
                <form
                  onSubmit={(e) => void handleLoginSubmit(e)}
                  className="space-y-3.5"
                >
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-neutral-800">
                      E-mail
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="seu@email.com"
                        className="w-full h-10 pl-9 pr-3 text-xs rounded-xl border border-neutral-300 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-900"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold text-neutral-800">
                        Senha
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setTab('recuperar');
                          setErrorMsg('');
                          setInfoMsg('');
                        }}
                        className="text-[11px] font-semibold text-neutral-700 hover:underline"
                      >
                        Esqueci minha senha
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Digite sua senha"
                        className="w-full h-10 pl-9 pr-9 text-xs rounded-xl border border-neutral-300 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-900"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 transition-colors disabled:opacity-50"
                  >
                    {busy ? 'Entrando...' : 'Entrar com E-mail e Senha'}
                  </button>

                  <div className="relative py-1 flex items-center justify-center">
                    <div className="border-t border-neutral-200 w-full" />
                    <span className="bg-white px-2.5 text-[11px] text-neutral-400 font-medium">
                      ou
                    </span>
                    <div className="border-t border-neutral-200 w-full" />
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleGoogleAuth('login')}
                    className="w-full py-2.5 px-4 rounded-xl bg-white border border-neutral-300 hover:border-neutral-900 text-xs font-bold text-neutral-900 transition-colors"
                  >
                    Continuar com Google
                  </button>

                  {/* Accessible Legal Links on Login Screen */}
                  <div className="pt-2 border-t border-neutral-100 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-neutral-500">
                    <button
                      type="button"
                      onClick={() => onOpenLegalDoc('termos_uso')}
                      className="underline hover:text-neutral-900"
                    >
                      Ler Termos de Uso
                    </button>
                    <span>·</span>
                    <button
                      type="button"
                      onClick={() => onOpenLegalDoc('politica_privacidade')}
                      className="underline hover:text-neutral-900"
                    >
                      Política de Privacidade (LGPD)
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 2: CADASTRO */}
              {tab === 'cadastro' && (
                <form
                  onSubmit={(e) => void handleSignupSubmit(e)}
                  className="space-y-3.5"
                >
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-neutral-800">
                      Nome de exibição (opcional)
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Ex.: Lucas Colecionador"
                      className="w-full h-10 px-3 text-xs rounded-xl border border-neutral-300 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-900"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-neutral-800">
                      E-mail *
                    </label>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="seu@email.com"
                      className="w-full h-10 px-3 text-xs rounded-xl border border-neutral-300 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-900"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-neutral-800">
                        Senha *
                      </label>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Mín. 6 caracteres"
                        className="w-full h-10 px-3 text-xs rounded-xl border border-neutral-300 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-900"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-neutral-800">
                        Confirmar senha *
                      </label>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repita a senha"
                        className="w-full h-10 px-3 text-xs rounded-xl border border-neutral-300 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-900"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="text-[11px] font-semibold text-neutral-600 hover:text-neutral-900 inline-flex items-center gap-1"
                  >
                    {showPassword ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                    <span>{showPassword ? 'Ocultar senhas' : 'Mostrar senhas'}</span>
                  </button>

                  <LegalCheckboxesBlock
                    acceptedTerms={acceptedTerms}
                    setAcceptedTerms={setAcceptedTerms}
                    acknowledgedPrivacy={acknowledgedPrivacy}
                    setAcknowledgedPrivacy={setAcknowledgedPrivacy}
                    marketingOptIn={marketingOptIn}
                    setMarketingOptIn={setMarketingOptIn}
                    onOpenLegalDoc={onOpenLegalDoc}
                  />

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>{busy ? 'Criando conta...' : 'Criar Conta'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleGoogleAuth('cadastro')}
                    className="w-full py-2.5 px-4 rounded-xl bg-white border border-neutral-300 hover:border-neutral-900 text-xs font-bold text-neutral-900 transition-colors"
                  >
                    Cadastrar com Google (após aceitar Termos)
                  </button>
                </form>
              )}

              {/* TAB 3: RECUPERAR SENHA */}
              {tab === 'recuperar' && (
                <form
                  onSubmit={(e) => void handleResetSubmit(e)}
                  className="space-y-3.5"
                >
                  <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-700 space-y-1">
                    <p className="font-bold text-neutral-950 flex items-center gap-1.5">
                      <KeyRound className="w-4 h-4 text-[#10B981]" />
                      <span>Redefinição de senha por e-mail</span>
                    </p>
                    <p className="leading-relaxed">
                      Informe o e-mail da conta. Por segurança, nunca solicitamos sua senha antiga aqui e não informamos se um e-mail específico existe na base.
                    </p>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-neutral-800">
                      E-mail da conta
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="seu@email.com"
                      className="w-full h-10 px-3 text-xs rounded-xl border border-neutral-300 bg-neutral-50 focus:bg-white focus:outline-none focus:border-neutral-900"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#0A0A0C] text-[#65FF00] text-xs font-bold hover:bg-neutral-800 transition-colors disabled:opacity-50"
                  >
                    {busy ? 'Enviando...' : 'Enviar link de recuperação'}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function LegalCheckboxesBlock({
  acceptedTerms,
  setAcceptedTerms,
  acknowledgedPrivacy,
  setAcknowledgedPrivacy,
  marketingOptIn,
  setMarketingOptIn,
  onOpenLegalDoc,
}: {
  acceptedTerms: boolean;
  setAcceptedTerms: (v: boolean) => void;
  acknowledgedPrivacy: boolean;
  setAcknowledgedPrivacy: (v: boolean) => void;
  marketingOptIn: boolean;
  setMarketingOptIn: (v: boolean) => void;
  onOpenLegalDoc: (docId: LegalDocumentId) => void;
}) {
  return (
    <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-2 pb-1.5 border-b border-neutral-200/80">
        <FileText className="w-3.5 h-3.5 text-neutral-700 shrink-0" />
        <span className="font-bold text-neutral-900">
          Leia antes de criar a conta:
        </span>
        <button
          type="button"
          onClick={() => onOpenLegalDoc('termos_uso')}
          className="text-neutral-950 font-semibold underline hover:text-neutral-600"
        >
          Termos de Uso (v{CURRENT_TERMS_VERSION})
        </button>
        <span>·</span>
        <button
          type="button"
          onClick={() => onOpenLegalDoc('politica_privacidade')}
          className="text-neutral-950 font-semibold underline hover:text-neutral-600"
        >
          Política de Privacidade (v{CURRENT_PRIVACY_VERSION})
        </button>
      </div>

      {/* Explicit contractual acceptance */}
      <label className="flex items-start gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={acceptedTerms}
          onChange={(e) => setAcceptedTerms(e.target.checked)}
          className="mt-0.5 rounded border-neutral-400"
        />
        <span className="text-neutral-800 leading-snug">
          <strong>Aceite obrigatório:</strong> Li e aceito integralmente os{' '}
          <button
            type="button"
            onClick={() => onOpenLegalDoc('termos_uso')}
            className="underline font-semibold"
          >
            Termos de Uso (v{CURRENT_TERMS_VERSION})
          </button>
          .
        </span>
      </label>

      {/* Separate Privacy Policy acknowledgment */}
      <label className="flex items-start gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={acknowledgedPrivacy}
          onChange={(e) => setAcknowledgedPrivacy(e.target.checked)}
          className="mt-0.5 rounded border-neutral-400"
        />
        <span className="text-neutral-800 leading-snug">
          <strong>Ciência obrigatória (LGPD):</strong> Tomei ciência da{' '}
          <button
            type="button"
            onClick={() => onOpenLegalDoc('politica_privacidade')}
            className="underline font-semibold"
          >
            Política de Privacidade (v{CURRENT_PRIVACY_VERSION})
          </button>{' '}
          sobre finalidades, retenções e meus direitos de titular.
        </span>
      </label>

      {/* Separate optional marketing consent unchecked by default */}
      <label className="flex items-start gap-2 cursor-pointer pt-1 border-t border-neutral-200/80">
        <input
          type="checkbox"
          checked={marketingOptIn}
          onChange={(e) => setMarketingOptIn(e.target.checked)}
          className="mt-0.5 rounded border-neutral-400"
        />
        <span className="text-neutral-600 leading-snug">
          <span className="inline-flex items-center gap-1 font-semibold text-neutral-800">
            <ShieldCheck className="w-3 h-3 text-[#10B981]" />
            Opcional:
          </span>{' '}
          Desejo receber novidades, alertas de drops e cupons promocionais por e-mail (pode ser desativado a qualquer momento).
        </span>
      </label>
    </div>
  );
}
