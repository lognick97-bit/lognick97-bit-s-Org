import { initializeApp } from 'firebase/app';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName?: string
) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName && displayName.trim()) {
    await updateProfile(cred.user, { displayName: displayName.trim() });
  }
  await sendEmailVerification(cred.user);
  return cred;
}

export async function loginWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function resetPasswordEmail(email: string) {
  return sendPasswordResetEmail(auth, email.trim());
}

export async function resendVerificationEmail() {
  if (!auth.currentUser) {
    throw new Error('Nenhuma conta autenticada no momento.');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function reloadCurrentAuthUser(): Promise<User | null> {
  if (!auth.currentUser) return null;
  await auth.currentUser.reload();
  if (auth.currentUser.emailVerified) {
    await auth.currentUser.getIdToken(true);
  }
  return auth.currentUser;
}

export async function ensureFreshVerifiedToken(): Promise<boolean> {
  const currentUser = auth.currentUser;
  if (!currentUser) return false;
  if (!currentUser.emailVerified) {
    await currentUser.reload();
  }
  if (!currentUser.emailVerified) return false;
  const tokenResult = await currentUser.getIdTokenResult();
  if (tokenResult.claims.email_verified !== true) {
    await currentUser.getIdToken(true);
  }
  return true;
}

export async function changeUserPassword(
  currentPassword: string,
  newPassword: string
) {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.email) {
    throw new Error('Faça login novamente antes de alterar a senha.');
  }
  const credential = EmailAuthProvider.credential(
    currentUser.email,
    currentPassword
  );
  await reauthenticateWithCredential(currentUser, credential);
  await updatePassword(currentUser, newPassword);
}

export async function deleteFirebaseAuthAccount(
  currentPassword?: string,
  onBeforeDelete?: () => Promise<void>
) {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Nenhuma conta autenticada para encerrar.');
  }
  const hasPasswordProvider = currentUser.providerData.some(
    (p) => p.providerId === 'password'
  );
  if (hasPasswordProvider) {
    if (!currentPassword || !currentUser.email) {
      throw new Error('Informe sua senha atual para reautenticar e excluir.');
    }
    const credential = EmailAuthProvider.credential(
      currentUser.email,
      currentPassword
    );
    await reauthenticateWithCredential(currentUser, credential);
  } else {
    await reauthenticateWithPopup(currentUser, googleProvider);
  }
  if (onBeforeDelete) {
    await onBeforeDelete();
  }
  await deleteUser(currentUser);
}

export async function signOutFirebase() {
  return signOut(auth);
}

export function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: string }).code || '')
      : '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'Este e-mail já está cadastrado. Tente entrar ou recuperar sua senha.';
    case 'auth/invalid-email':
      return 'O formato do e-mail informado não é válido.';
    case 'auth/weak-password':
      return 'A senha precisa ter pelo menos 6 caracteres (recomendamos 8+ com letras e números).';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-mail ou senha inválidos. Verifique os dados e tente novamente.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas seguidas. Aguarde alguns instantes antes de tentar novamente.';
    case 'auth/network-request-failed':
      return 'Falha de conexão com a internet. Verifique sua rede e tente novamente.';
    case 'auth/popup-closed-by-user':
      return 'Login com Google cancelado antes da conclusão.';
    case 'auth/requires-recent-login':
      return 'Por segurança, confirme sua senha atual ou entre novamente antes dessa operação sensível.';
    case 'auth/operation-not-allowed':
      return 'O login por E-mail/Senha está temporariamente indisponível. Entre usando sua Conta Google.';
    default:
      if (error instanceof Error) {
        const msg = error.message.trim();
        if (msg.startsWith('{')) {
          try {
            const parsed = JSON.parse(msg) as { error?: string };
            if (
              parsed.error?.includes('Missing or insufficient permissions') ||
              parsed.error?.includes('permission-denied')
            ) {
              return 'Não foi possível salvar no servidor agora. Se você acabou de verificar seu e-mail, aguarde um instante, atualize a página ou entre novamente na conta.';
            }
            if (parsed.error) {
              return 'Não foi possível concluir a operação no servidor agora. Tente novamente em instantes.';
            }
          } catch {
            // fallback to original message
          }
        }
        return msg;
      }
      return 'Não foi possível concluir a operação de autenticação.';
  }
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    return true;
  }
}

void testConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
