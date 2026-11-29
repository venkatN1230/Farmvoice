import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { LanguageCode, LeaderboardRecord, StudioAssetRecord } from '../types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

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
  path: string | null,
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
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function sanitizeFirestoreId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `id_${Date.now()}`;
}

function clampString(value: string, maxLen: number, fallback = ''): string {
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

export async function ensureUserProfile(
  user: User,
  preferredLanguage: LanguageCode,
): Promise<void> {
  if (!user.emailVerified || !user.email) return;
  const userId = sanitizeFirestoreId(user.uid);
  const path = `users/${userId}`;
  const ref = doc(db, 'users', userId);

  try {
    const existingSnap = await getDoc(ref);
    const displayName = clampString(user.displayName || user.email.split('@')[0] || 'Farmer', 120, 'Farmer');
    const email = clampString(user.email, 200);
    const photoURL = user.photoURL ? clampString(user.photoURL, 500) : undefined;

    if (!existingSnap.exists()) {
      const payload: Record<string, unknown> = {
        uid: user.uid,
        displayName,
        email,
        preferredLanguage,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) payload.photoURL = photoURL;
      await setDoc(ref, payload);
    } else {
      const updatePayload: Record<string, unknown> = {
        displayName,
        email,
        preferredLanguage,
        updatedAt: serverTimestamp(),
      };
      if (photoURL) updatePayload.photoURL = photoURL;
      await updateDoc(ref, updatePayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncConversationMessageToFirestore(params: {
  userId: string;
  convId: string;
  title: string;
  language: LanguageCode;
  mode: string;
  modelId: string;
  messageCount: number;
  lastSnippet: string;
  msgId: string;
  role: 'user' | 'assistant';
  text: string;
  modelUsed?: string;
}): Promise<void> {
  const userId = sanitizeFirestoreId(params.userId);
  const convId = sanitizeFirestoreId(params.convId);
  const msgId = sanitizeFirestoreId(params.msgId);
  const convPath = `users/${userId}/conversations/${convId}`;
  const msgPath = `${convPath}/messages/${msgId}`;

  try {
    const convRef = doc(db, 'users', userId, 'conversations', convId);
    const convSnap = await getDoc(convRef);
    const safeTitle = clampString(params.title, 160, 'Conversation');
    const safeMode = clampString(params.mode, 40, 'general');
    const safeModel = clampString(params.modelId, 60, 'gemini-4-hydrogen');
    const safeSnippet = clampString(params.lastSnippet, 600, '');
    const safeCount = Math.min(500, Math.max(0, Math.round(params.messageCount)));

    if (!convSnap.exists()) {
      await setDoc(convRef, {
        ownerId: params.userId,
        title: safeTitle,
        language: params.language,
        mode: safeMode,
        modelId: safeModel,
        messageCount: safeCount,
        lastSnippet: safeSnippet,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(convRef, {
        title: safeTitle,
        language: params.language,
        mode: safeMode,
        modelId: safeModel,
        messageCount: safeCount,
        lastSnippet: safeSnippet,
        updatedAt: serverTimestamp(),
      });
    }

    const msgRef = doc(db, 'users', userId, 'conversations', convId, 'messages', msgId);
    const msgPayload: Record<string, unknown> = {
      ownerId: params.userId,
      conversationId: convId,
      role: params.role,
      text: clampString(params.text, 8000, '...'),
      createdAt: serverTimestamp(),
    };
    if (params.modelUsed) {
      msgPayload.modelUsed = clampString(params.modelUsed, 60);
    }
    await setDoc(msgRef, msgPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, msgPath);
  }
}

export async function logStudioAssetToFirestore(params: {
  userId: string;
  assetId: string;
  kind: 'image' | 'video';
  prompt: string;
  model: string;
  aspectRatio: '1:1' | '16:9' | '9:16' | '4:3';
}): Promise<void> {
  const userId = sanitizeFirestoreId(params.userId);
  const assetId = sanitizeFirestoreId(params.assetId);
  const path = `users/${userId}/studio_assets/${assetId}`;

  try {
    await setDoc(doc(db, 'users', userId, 'studio_assets', assetId), {
      ownerId: params.userId,
      kind: params.kind,
      prompt: clampString(params.prompt, 500, 'Farm studio generation'),
      model: clampString(params.model, 60, 'gemini-nano-banana-2.1'),
      aspectRatio: params.aspectRatio,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeUserStudioAssets(
  userId: string,
  onData: (assets: StudioAssetRecord[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const safeUid = sanitizeFirestoreId(userId);
  const path = `users/${safeUid}/studio_assets`;
  const q = query(
    collection(db, 'users', safeUid, 'studio_assets'),
    where('ownerId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(12),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: StudioAssetRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          kind: data.kind === 'video' ? 'video' : 'image',
          prompt: String(data.prompt ?? ''),
          model: String(data.model ?? ''),
          aspectRatio: (['1:1', '16:9', '9:16', '4:3'].includes(String(data.aspectRatio))
            ? data.aspectRatio
            : '1:1') as StudioAssetRecord['aspectRatio'],
          createdAt: data.createdAt?.toMillis?.() ?? Date.now(),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    },
  );
}

export async function submitGameScoreToFirestore(params: {
  userId: string;
  playerName: string;
  score: number;
  level: number;
  cropsIrrigated: number;
}): Promise<void> {
  const scoreId = sanitizeFirestoreId(`score_${params.userId}_${Date.now()}`);
  const path = `leaderboard/${scoreId}`;

  try {
    await setDoc(doc(db, 'leaderboard', scoreId), {
      ownerId: params.userId,
      playerName: clampString(params.playerName, 60, 'Farmer'),
      score: Math.min(1000000, Math.max(0, Math.round(params.score))),
      level: Math.min(99, Math.max(1, Math.round(params.level))),
      cropsIrrigated: Math.min(10000, Math.max(0, Math.round(params.cropsIrrigated))),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchTopLeaderboard(): Promise<LeaderboardRecord[]> {
  const path = 'leaderboard';
  try {
    const q = query(
      collection(db, 'leaderboard'),
      where('score', '>=', 0),
      orderBy('score', 'desc'),
      limit(10),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? ''),
        playerName: String(data.playerName ?? 'Farmer'),
        score: Number(data.score ?? 0),
        level: Number(data.level ?? 1),
        cropsIrrigated: Number(data.cropsIrrigated ?? 0),
        createdAt: data.createdAt?.toMillis?.() ?? Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
