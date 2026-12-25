import { initializeApp, type FirebaseOptions } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import bundledFirebaseConfig from '../../firebase-applet-config.json';
import {
  OperationType,
  type AppItem,
  type AppItemInput,
  type FirestoreErrorInfo,
  type StoreSettings,
} from '../types/app';
import {
  DEFAULT_STORE_SETTINGS,
  parseAndValidateCatalog,
  validateStoreSettings,
} from './validation';

const env = import.meta.env;

const firebaseConfig: FirebaseOptions = {
  apiKey: env.VITE_FIREBASE_API_KEY || bundledFirebaseConfig.apiKey,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || bundledFirebaseConfig.authDomain,
  projectId: env.VITE_FIREBASE_PROJECT_ID || bundledFirebaseConfig.projectId,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || bundledFirebaseConfig.storageBucket,
  messagingSenderId:
    env.VITE_FIREBASE_MESSAGING_SENDER_ID || bundledFirebaseConfig.messagingSenderId,
  appId: env.VITE_FIREBASE_APP_ID || bundledFirebaseConfig.appId,
};

export const FIRESTORE_DATABASE_ID = 'ai-studio-3df0cfa5-15df-4430-9540-95e2fabfdc76';
export const ADMIN_UID = 'kXWMieSjRVdbMFzwqsnhr0ugQ7q2';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, FIRESTORE_DATABASE_ID);
export const auth = getAuth(app);

export const APPS_COLLECTION = 'apps';
export const SETTINGS_DOC_PATH = 'settings/store';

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
  console.error(
    `Firestore Error [${FIRESTORE_DATABASE_ID}] ${operationType} ${path ?? '(unknown path)'}:`,
    JSON.stringify(errInfo),
  );
  throw new Error(JSON.stringify(errInfo));
}

export function formatFirestoreErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof Error)) return fallback;
  try {
    const parsed = JSON.parse(error.message) as Partial<FirestoreErrorInfo>;
    if (parsed && typeof parsed.error === 'string' && parsed.path) {
      const lower = parsed.error.toLowerCase();
      if (lower.includes('permission') || lower.includes('insufficient')) {
        return `Permission denied on ${parsed.path} (${parsed.operationType ?? 'write'}). Check published Firestore rules.`;
      }
      return `${parsed.path} (${parsed.operationType ?? 'error'}): ${parsed.error}`;
    }
  } catch {
    // Not JSON-encoded; return regular error message.
  }
  return error.message || fallback;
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

export interface CatalogFetchResult {
  items: AppItem[];
  skippedCount: number;
  formatError: string | null;
}

export async function fetchPublicApps(): Promise<CatalogFetchResult> {
  try {
    const q = query(
      collection(db, APPS_COLLECTION),
      where('status', 'in', ['live', 'upcoming']),
      limit(100),
    );
    const snapshot = await getDocs(q);
    const rawDocs = snapshot.docs.map((docSnap) => ({
      ...docSnap.data(),
      id: typeof docSnap.data().id === 'string' ? docSnap.data().id : docSnap.id,
    }));
    return parseAndValidateCatalog(rawDocs, { includeHidden: false });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, APPS_COLLECTION);
  }
}

export async function fetchAllAppsAdmin(): Promise<CatalogFetchResult> {
  try {
    const q = query(collection(db, APPS_COLLECTION), limit(200));
    const snapshot = await getDocs(q);
    const rawDocs = snapshot.docs.map((docSnap) => ({
      ...docSnap.data(),
      id: typeof docSnap.data().id === 'string' ? docSnap.data().id : docSnap.id,
    }));
    return parseAndValidateCatalog(rawDocs, { includeHidden: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, APPS_COLLECTION);
  }
}

export async function createAppItem(input: AppItemInput): Promise<AppItem> {
  const now = Date.now();
  const docRef = doc(db, APPS_COLLECTION, input.id);
  const docPath = `${APPS_COLLECTION}/${input.id}`;
  const existingSnap = await getDoc(docRef).catch((error) => {
    handleFirestoreError(error, OperationType.GET, docPath);
  });
  if (existingSnap.exists()) {
    throw new Error(`An item with web link name "${input.id}" already exists.`);
  }

  const autoCrop = Boolean(input.autoCropFromCover);
  const payload: Record<string, unknown> = {
    id: input.id,
    name: input.name,
    category: input.category,
    status: input.status,
    description: input.description,
    tags: input.tags,
    iconUrl: input.iconUrl,
    autoCropFromCover: autoCrop,
    inHero: Boolean(input.inHero),
    isFeatured: Boolean(input.isFeatured),
    createdAt: now,
    updatedAt: now,
  };

  if (input.heroTag) payload.heroTag = input.heroTag;
  if (input.featuredTags && input.featuredTags.length > 0) {
    payload.featuredTags = input.featuredTags.slice(0, 3);
  }
  if (input.exploreTag) payload.exploreTag = input.exploreTag;
  if (input.version) payload.version = input.version;
  if (input.releaseDate) payload.releaseDate = input.releaseDate;
  if (input.websiteUrl) payload.websiteUrl = input.websiteUrl;
  if (input.githubUrl) payload.githubUrl = input.githubUrl;
  if (input.userCountText) payload.userCountText = input.userCountText;
  if (input.heroUrl) payload.heroUrl = input.heroUrl;
  if (!autoCrop && input.posterUrl) payload.posterUrl = input.posterUrl;
  if (!autoCrop && input.cardUrl) payload.cardUrl = input.cardUrl;
  if (input.screenshots && input.screenshots.length > 0) {
    payload.screenshots = input.screenshots.slice(0, 10);
  }
  if (autoCrop && input.objectPosition) payload.objectPosition = input.objectPosition;
  if (input.lipColor) payload.lipColor = input.lipColor;
  if (input.inHero && input.heroOrder !== undefined) payload.heroOrder = input.heroOrder;
  if (input.isFeatured && input.featuredOrder !== undefined) payload.featuredOrder = input.featuredOrder;

  try {
    await setDoc(docRef, payload);
    return { ...input, autoCropFromCover: autoCrop, createdAt: now, updatedAt: now };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateAppItem(input: AppItemInput): Promise<AppItem> {
  const now = Date.now();
  const docRef = doc(db, APPS_COLLECTION, input.id);

  const autoCrop = Boolean(input.autoCropFromCover);
  const payload: Record<string, unknown> = {
    id: input.id,
    name: input.name,
    category: input.category,
    status: input.status,
    description: input.description,
    tags: input.tags,
    iconUrl: input.iconUrl,
    autoCropFromCover: autoCrop,
    inHero: Boolean(input.inHero),
    isFeatured: Boolean(input.isFeatured),
    updatedAt: now,
    heroTag: input.heroTag ? input.heroTag : deleteField(),
    featuredTags:
      input.featuredTags && input.featuredTags.length > 0
        ? input.featuredTags.slice(0, 3)
        : deleteField(),
    exploreTag: input.exploreTag ? input.exploreTag : deleteField(),
    version: input.version ? input.version : deleteField(),
    releaseDate: input.releaseDate ? input.releaseDate : deleteField(),
    websiteUrl: input.websiteUrl ? input.websiteUrl : deleteField(),
    githubUrl: input.githubUrl ? input.githubUrl : deleteField(),
    userCountText: input.userCountText ? input.userCountText : deleteField(),
    heroUrl: input.heroUrl ? input.heroUrl : deleteField(),
    posterUrl: !autoCrop && input.posterUrl ? input.posterUrl : deleteField(),
    cardUrl: !autoCrop && input.cardUrl ? input.cardUrl : deleteField(),
    screenshots:
      input.screenshots && input.screenshots.length > 0
        ? input.screenshots.slice(0, 10)
        : deleteField(),
    objectPosition: autoCrop && input.objectPosition ? input.objectPosition : deleteField(),
    lipColor: input.lipColor ? input.lipColor : deleteField(),
    bannerUrl: deleteField(),
    heroOrder: input.inHero && input.heroOrder !== undefined ? input.heroOrder : deleteField(),
    featuredOrder:
      input.isFeatured && input.featuredOrder !== undefined ? input.featuredOrder : deleteField(),
  };

  try {
    await updateDoc(docRef, payload);
    return { ...input, autoCropFromCover: autoCrop, updatedAt: now };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${APPS_COLLECTION}/${input.id}`);
  }
}

export async function deleteAppItem(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, APPS_COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${APPS_COLLECTION}/${id}`);
  }
}

export async function patchAppItem(
  id: string,
  changes: Partial<Pick<AppItem, 'status' | 'inHero' | 'heroOrder' | 'isFeatured' | 'featuredOrder'>>,
): Promise<void> {
  const payload: Record<string, unknown> = {
    updatedAt: Date.now(),
  };

  if (changes.status !== undefined) payload.status = changes.status;
  if (changes.inHero !== undefined) {
    payload.inHero = changes.inHero;
    if (!changes.inHero) payload.heroOrder = deleteField();
  }
  if (changes.heroOrder !== undefined) payload.heroOrder = changes.heroOrder;
  if (changes.isFeatured !== undefined) {
    payload.isFeatured = changes.isFeatured;
    if (!changes.isFeatured) payload.featuredOrder = deleteField();
  }
  if (changes.featuredOrder !== undefined) payload.featuredOrder = changes.featuredOrder;

  try {
    await updateDoc(doc(db, APPS_COLLECTION, id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${APPS_COLLECTION}/${id}`);
  }
}

export async function savePlacementOrder(
  updates: Array<{ id: string; heroOrder?: number; featuredOrder?: number }>,
): Promise<void> {
  if (updates.length === 0) return;
  const batch = writeBatch(db);
  const now = Date.now();
  for (const entry of updates) {
    const data: Record<string, unknown> = { updatedAt: now };
    if (entry.heroOrder !== undefined) data.heroOrder = entry.heroOrder;
    if (entry.featuredOrder !== undefined) data.featuredOrder = entry.featuredOrder;
    batch.update(doc(db, APPS_COLLECTION, entry.id), data);
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, APPS_COLLECTION);
  }
}

export async function fetchStoreSettings(): Promise<StoreSettings> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'store'));
    if (!snap.exists()) return DEFAULT_STORE_SETTINGS;
    return validateStoreSettings(snap.data());
  } catch (error) {
    console.error(
      `Firestore Error [${FIRESTORE_DATABASE_ID}] get ${SETTINGS_DOC_PATH}:`,
      error instanceof Error ? error.message : String(error),
    );
    return DEFAULT_STORE_SETTINGS;
  }
}

export async function saveStoreSettings(
  settings: Omit<StoreSettings, 'updatedAt'>,
): Promise<StoreSettings> {
  const now = Date.now();
  const validated = validateStoreSettings(settings);
  const payload = {
    socialPlatform: validated.socialPlatform,
    socialUrl: validated.socialPlatform === 'none' ? '' : validated.socialUrl ?? '',
    footerText: validated.footerText ?? '',
    updatedAt: now,
  };
  try {
    await setDoc(doc(db, 'settings', 'store'), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SETTINGS_DOC_PATH);
  }
}

export function getAdminRoutePath(): string {
  const raw = (env.VITE_ADMIN_ROUTE as string | undefined)?.trim();
  if (!raw) return '/ok-console';
  return raw.startsWith('/') ? raw.replace(/\/+$/, '') || '/ok-console' : `/${raw.replace(/\/+$/, '')}`;
}
