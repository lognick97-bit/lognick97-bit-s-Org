import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import {
  LegalAcceptanceAction,
  LegalAcceptanceOrigin,
  LegalAcceptanceRecord,
  LegalDocumentId,
  ModerationReason,
  ModerationReportRecord,
  ModerationTargetType,
  PrivacyRequestRecord,
  PrivacyRequestType,
  UserAccountRecord,
} from '../types';

const USER_ACCOUNTS_COL = 'user_accounts';
const LEGAL_ACCEPTANCES_COL = 'legal_acceptances';
const PRIVACY_REQUESTS_COL = 'privacy_requests';
const MODERATION_REPORTS_COL = 'moderation_reports';

function formatTimestamp(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return new Date().toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export async function upsertUserAccountRecord(
  userId: string,
  payload: {
    email: string;
    displayName: string;
    username: string;
    marketingOptIn: boolean;
    termsAcceptedVersion: string;
    privacyAckVersion: string;
    accountStatus?: 'ativo' | 'exclusao_solicitada';
  }
): Promise<UserAccountRecord> {
  const path = `${USER_ACCOUNTS_COL}/${userId}`;
  try {
    const ref = doc(db, USER_ACCOUNTS_COL, userId);
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        userId,
        email: payload.email.slice(0, 140),
        displayName: payload.displayName.slice(0, 80) || 'Colecionador FN42',
        username: payload.username.slice(0, 60) || 'colecionador',
        marketingOptIn: payload.marketingOptIn,
        termsAcceptedVersion: payload.termsAcceptedVersion,
        privacyAckVersion: payload.privacyAckVersion,
        accountStatus: payload.accountStatus || 'ativo',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        email: payload.email.slice(0, 140),
        displayName: payload.displayName.slice(0, 80) || 'Colecionador FN42',
        username: payload.username.slice(0, 60) || 'colecionador',
        marketingOptIn: payload.marketingOptIn,
        termsAcceptedVersion: payload.termsAcceptedVersion,
        privacyAckVersion: payload.privacyAckVersion,
        accountStatus: payload.accountStatus || 'ativo',
        updatedAt: serverTimestamp(),
      });
    }
    return {
      userId,
      email: payload.email,
      displayName: payload.displayName,
      username: payload.username,
      marketingOptIn: payload.marketingOptIn,
      termsAcceptedVersion: payload.termsAcceptedVersion,
      privacyAckVersion: payload.privacyAckVersion,
      accountStatus: payload.accountStatus || 'ativo',
      createdAt: formatTimestamp(null),
      updatedAt: formatTimestamp(null),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchUserAccountRecord(
  userId: string
): Promise<UserAccountRecord | null> {
  const path = `${USER_ACCOUNTS_COL}/${userId}`;
  try {
    const snap = await getDoc(doc(db, USER_ACCOUNTS_COL, userId));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      userId: String(d.userId || userId),
      email: String(d.email || ''),
      displayName: String(d.displayName || ''),
      username: String(d.username || ''),
      marketingOptIn: Boolean(d.marketingOptIn),
      termsAcceptedVersion: String(d.termsAcceptedVersion || ''),
      privacyAckVersion: String(d.privacyAckVersion || ''),
      accountStatus:
        d.accountStatus === 'exclusao_solicitada'
          ? 'exclusao_solicitada'
          : 'ativo',
      deletionRequestedAt: d.deletionRequestedAt
        ? formatTimestamp(d.deletionRequestedAt)
        : undefined,
      createdAt: formatTimestamp(d.createdAt),
      updatedAt: formatTimestamp(d.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function recordLegalAcceptance(input: {
  userId: string;
  documentId: LegalDocumentId;
  documentTitle: string;
  version: string;
  action: LegalAcceptanceAction;
  origin: LegalAcceptanceOrigin;
}): Promise<LegalAcceptanceRecord> {
  const id = `acc_${input.userId.slice(0, 12)}_${input.documentId}_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
  const path = `${LEGAL_ACCEPTANCES_COL}/${id}`;
  try {
    await setDoc(doc(db, LEGAL_ACCEPTANCES_COL, id), {
      userId: input.userId,
      documentId: input.documentId,
      documentTitle: input.documentTitle.slice(0, 120),
      version: input.version.slice(0, 20),
      action: input.action,
      origin: input.origin,
      createdAt: serverTimestamp(),
    });
    return {
      id,
      userId: input.userId,
      documentId: input.documentId,
      documentTitle: input.documentTitle,
      version: input.version,
      action: input.action,
      origin: input.origin,
      createdAt: formatTimestamp(null),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchUserLegalAcceptances(
  userId: string
): Promise<LegalAcceptanceRecord[]> {
  try {
    const q = query(
      collection(db, LEGAL_ACCEPTANCES_COL),
      where('userId', '==', userId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          sortMs: data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : 0,
          item: {
            id: d.id,
            userId: String(data.userId || userId),
            documentId: data.documentId as LegalDocumentId,
            documentTitle: String(data.documentTitle || ''),
            version: String(data.version || '1.0'),
            action: data.action as LegalAcceptanceAction,
            origin: data.origin as LegalAcceptanceOrigin,
            createdAt: formatTimestamp(data.createdAt),
          },
        };
      })
      .sort((a, b) => b.sortMs - a.sortMs)
      .map((entry) => entry.item);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, LEGAL_ACCEPTANCES_COL);
  }
}

export async function createPrivacyRequest(input: {
  userId: string;
  requestType: PrivacyRequestType;
  details: string;
  retentionNote?: string;
}): Promise<PrivacyRequestRecord> {
  const id = `lgpd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const protocol = `LGPD-${String(Date.now()).slice(-6)}`;
  const path = `${PRIVACY_REQUESTS_COL}/${id}`;
  const status =
    input.requestType === 'exclusao' ? 'retencao_legal_aplicada' : 'recebida';
  const retentionNote =
    input.retentionNote ||
    (input.requestType === 'exclusao'
      ? 'Dados de autenticação e rascunhos excluíveis removidos mediante confirmação; registros de aceite, pedidos e backups de terceiros observam prazos legais e retenções técnicas.'
      : 'Solicitação registrada com protocolo para atendimento dentro do prazo legal.');

  try {
    await setDoc(doc(db, PRIVACY_REQUESTS_COL, id), {
      protocol,
      userId: input.userId,
      requestType: input.requestType,
      details: input.details.slice(0, 500),
      status,
      retentionNote: retentionNote.slice(0, 320),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id,
      protocol,
      userId: input.userId,
      requestType: input.requestType,
      details: input.details,
      status,
      retentionNote,
      createdAt: formatTimestamp(null),
      updatedAt: formatTimestamp(null),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchUserPrivacyRequests(
  userId: string
): Promise<PrivacyRequestRecord[]> {
  try {
    const q = query(
      collection(db, PRIVACY_REQUESTS_COL),
      where('userId', '==', userId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          sortMs: data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : 0,
          item: {
            id: d.id,
            protocol: String(data.protocol || ''),
            userId: String(data.userId || userId),
            requestType: data.requestType as PrivacyRequestType,
            details: String(data.details || ''),
            status: data.status as PrivacyRequestRecord['status'],
            retentionNote: data.retentionNote
              ? String(data.retentionNote)
              : undefined,
            createdAt: formatTimestamp(data.createdAt),
            updatedAt: formatTimestamp(data.updatedAt),
          },
        };
      })
      .sort((a, b) => b.sortMs - a.sortMs)
      .map((entry) => entry.item);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, PRIVACY_REQUESTS_COL);
  }
}

export async function createModerationReport(input: {
  reporterId: string;
  targetType: ModerationTargetType;
  targetId: string;
  targetAuthorUsername: string;
  reason: ModerationReason;
  details: string;
}): Promise<ModerationReportRecord> {
  const id = `rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `${MODERATION_REPORTS_COL}/${id}`;
  try {
    await setDoc(doc(db, MODERATION_REPORTS_COL, id), {
      reporterId: input.reporterId,
      targetType: input.targetType,
      targetId: input.targetId.slice(0, 128),
      targetAuthorUsername: input.targetAuthorUsername.slice(0, 80),
      reason: input.reason,
      details: input.details.slice(0, 400),
      status: 'recebida',
      createdAt: serverTimestamp(),
    });
    return {
      id,
      reporterId: input.reporterId,
      targetType: input.targetType,
      targetId: input.targetId,
      targetAuthorUsername: input.targetAuthorUsername,
      reason: input.reason,
      details: input.details,
      status: 'recebida',
      createdAt: formatTimestamp(null),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}
