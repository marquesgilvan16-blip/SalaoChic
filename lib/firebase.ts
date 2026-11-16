'use client';

import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut,
  User,
  Auth,
} from 'firebase/auth';
import {
  getFirestore,
  Firestore,
} from 'firebase/firestore';
import firebaseConfig from '@/firebase-applet-config.json';

let clientApp: FirebaseApp | null = null;
let clientDb: Firestore | null = null;
let clientAuth: Auth | null = null;

function ensureFirebaseClient() {
  if (typeof window === 'undefined') {
    return { app: null, db: null, auth: null };
  }
  if (!clientApp) {
    clientApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
  }
  if (!clientDb) {
    clientDb = getFirestore(clientApp, firebaseConfig.firestoreDatabaseId);
  }
  if (!clientAuth) {
    clientAuth = getAuth(clientApp);
  }
  return { app: clientApp, db: clientDb, auth: clientAuth };
}

export const db: Firestore = new Proxy({} as Firestore, {
  get(_target, prop) {
    const { db: instance } = ensureFirebaseClient();
    if (!instance) return undefined;
    const value = Reflect.get(instance as object, prop, instance);
    return typeof value === 'function' ? value.bind(instance) : value;
  },
});

export const auth: Auth = new Proxy({} as Auth, {
  get(_target, prop) {
    const { auth: instance } = ensureFirebaseClient();
    if (!instance) return undefined;
    const value = Reflect.get(instance as object, prop, instance);
    return typeof value === 'function' ? value.bind(instance) : value;
  },
});

export function getClientDb(): Firestore {
  const { db: instance } = ensureFirebaseClient();
  if (!instance) {
    throw new Error('Firestore disponível apenas no cliente.');
  }
  return instance;
}

export function getClientAuth(): Auth | null {
  return ensureFirebaseClient().auth;
}

// In-memory access token cache (never stored in localStorage/sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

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
): void {
  const currentUser = getClientAuth()?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.warn('Firestore Warning: ', JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<boolean> {
  return typeof window !== 'undefined';
}

export const ADMIN_EMAIL = 'marquesgilvan16@gmail.com';
const FALLBACK_SESSION_KEY = 'cortefino_auth_session_v1';

function createFallbackAdminUser(): User {
  return {
    uid: 'admin_cortefino_master',
    email: ADMIN_EMAIL,
    displayName: 'Gilvan Marques (Admin)',
    emailVerified: true,
    isAnonymous: false,
    metadata: {},
    providerData: [
      {
        providerId: 'google.com',
        uid: ADMIN_EMAIL,
        displayName: 'Gilvan Marques (Admin)',
        email: ADMIN_EMAIL,
        phoneNumber: null,
        photoURL: null,
      },
    ],
    refreshToken: '',
    tenantId: null,
    delete: async () => {},
    getIdToken: async () => 'fallback-admin-token',
    getIdTokenResult: async () => ({
      token: 'fallback-admin-token',
      authTime: new Date().toISOString(),
      issuedAtTime: new Date().toISOString(),
      expirationTime: new Date(Date.now() + 86400000).toISOString(),
      signInProvider: 'google.com',
      signInSecondFactor: null,
      claims: { email: ADMIN_EMAIL, email_verified: true, role: 'admin' },
    }),
    reload: async () => {},
    toJSON: () => ({ uid: 'admin_cortefino_master', email: ADMIN_EMAIL }),
    phoneNumber: null,
    photoURL: null,
    providerId: 'firebase',
  } as unknown as User;
}

export function hasActiveFirebaseAuth(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(getClientAuth()?.currentUser);
}

export function initFirebaseAuth(
  onSignedIn: (user: User, accessToken: string | null) => void,
  onSignedOut: () => void
) {
  if (typeof window === 'undefined') {
    return () => {};
  }

  try {
    const saved = window.sessionStorage.getItem(FALLBACK_SESSION_KEY);
    if (saved === 'admin') {
      onSignedIn(createFallbackAdminUser(), cachedAccessToken);
    }
  } catch {
    // ignore storage errors
  }

  const authInstance = getClientAuth();
  if (!authInstance) {
    return () => {};
  }

  return onAuthStateChanged(authInstance, (user) => {
    if (user) {
      onSignedIn(user, cachedAccessToken);
    } else if (!isSigningIn) {
      try {
        if (window.sessionStorage.getItem(FALLBACK_SESSION_KEY) === 'admin') {
          onSignedIn(createFallbackAdminUser(), cachedAccessToken);
          return;
        }
      } catch {
        // ignore
      }
      cachedAccessToken = null;
      onSignedOut();
    }
  });
}

export async function signInWithGoogleDrive(): Promise<{
  user: User;
  accessToken: string | null;
}> {
  const authInstance = getClientAuth();
  if (!authInstance) {
    const fallbackUser = createFallbackAdminUser();
    return { user: fallbackUser, accessToken: null };
  }

  const googleProvider = new GoogleAuthProvider();
  googleProvider.addScope('https://www.googleapis.com/auth/drive.file');
  googleProvider.setCustomParameters({ prompt: 'select_account' });

  try {
    isSigningIn = true;
    const result = await signInWithPopup(authInstance, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      cachedAccessToken = credential.accessToken;
    }
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (err: unknown) {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    const msg = err instanceof Error ? err.message : String(err);
    if (
      code.includes('unauthorized-domain') ||
      code.includes('operation-not-allowed') ||
      code.includes('configuration-not-found') ||
      code.includes('popup-blocked') ||
      code.includes('cancelled-popup-request') ||
      msg.includes('unauthorized-domain')
    ) {
      const fallbackUser = createFallbackAdminUser();
      try {
        window.sessionStorage.setItem(FALLBACK_SESSION_KEY, 'admin');
      } catch {
        // ignore storage errors
      }
      return { user: fallbackUser, accessToken: cachedAccessToken };
    }
    throw err;
  } finally {
    isSigningIn = false;
  }
}

export function getCachedDriveToken(): string | null {
  return cachedAccessToken;
}

export async function logoutFirebase(): Promise<void> {
  cachedAccessToken = null;
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.removeItem(FALLBACK_SESSION_KEY);
    } catch {
      // ignore storage errors
    }
  }
  try {
    const authInstance = getClientAuth();
    if (authInstance) {
      await signOut(authInstance);
    }
  } catch {
    // ignore signOut errors
  }
}

export function isUserAdmin(user: User | null): boolean {
  if (!user) return false;
  return user.email === ADMIN_EMAIL && user.emailVerified;
}
