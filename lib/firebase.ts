'use client';

import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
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
    // Com ID de banco na configuração (projeto compartilhado atual), usa
    // esse banco nomeado; sem ID (projeto modelo próprio do SalãoChic),
    // usa o banco padrão do projeto. Assim a troca de configuração não
    // exige mudar este arquivo.
    const databaseId = (
      firebaseConfig as { firestoreDatabaseId?: string }
    ).firestoreDatabaseId;
    clientDb = databaseId
      ? getFirestore(clientApp, databaseId)
      : getFirestore(clientApp);
  }
  if (!clientAuth) {
    clientAuth = getAuth(clientApp);
  }
  return { app: clientApp, db: clientDb, auth: clientAuth };
}

// Não exportar Proxy de Firestore/Auth: o SDK modular valida a instância
// real e lança invalid-argument ao receber um Proxy em collection()/doc().
// Quem precisa do banco chama getClientDb() e recebe a instância de verdade.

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
  try {
    console.warn('Firestore Warning: ', JSON.stringify(errInfo));
  } catch {
    console.warn('Firestore Warning: ', errInfo.error);
  }
}

export async function testFirestoreConnection(): Promise<boolean> {
  return typeof window !== 'undefined';
}

export const ADMIN_EMAIL = 'marquesgilvan16@gmail.com';
const FALLBACK_SESSION_KEY = 'SalãoChic_auth_session_v1';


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

  // Remove a marca de sessão de versões antigas: ela não libera mais o painel.
  try {
    window.sessionStorage.removeItem(FALLBACK_SESSION_KEY);
  } catch {
    // ignore storage errors
  }

  let authInstance: Auth | null = null;
  try {
    authInstance = getClientAuth();
  } catch (err) {
    console.warn('Firebase Auth indisponível:', err);
    return () => {};
  }
  if (!authInstance) {
    return () => {};
  }

  try {
    return onAuthStateChanged(
      authInstance,
      (user) => {
        try {
          if (user) {
            const result = onSignedIn(user, cachedAccessToken) as unknown;
            if (result && typeof (result as Promise<unknown>).catch === 'function') {
              (result as Promise<unknown>).catch((err) =>
                console.warn('Falha ao processar sessão:', err)
              );
            }
          } else if (!isSigningIn) {
            cachedAccessToken = null;
            onSignedOut();
          }
        } catch (err) {
          console.warn('Falha ao processar sessão:', err);
        }
      },
      (err) => {
        console.warn('Falha ao observar sessão:', err);
      }
    );
  } catch (err) {
    console.warn('Firebase Auth indisponível:', err);
    return () => {};
  }
}

export async function signInWithGoogleDrive(): Promise<{
  user: User;
  accessToken: string | null;
}> {
  const authInstance = getClientAuth();
  if (!authInstance) {
    throw new Error('Firebase Auth disponível apenas no cliente.');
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

export function isAdminEmail(email: string | null | undefined): boolean {
  return typeof email === 'string' && email.trim().toLowerCase() === ADMIN_EMAIL;
}

export function isUserAdmin(user: User | null): boolean {
  if (!user) return false;
  return isAdminEmail(user.email) && user.emailVerified === true;
}

// --- Acesso do administrador por e-mail e senha (Firebase Auth) ---
//
// Todas as falhas esperadas são lançadas como erro com código para a tela
// traduzir em mensagem dentro do cartão. Nenhuma função daqui deixa sessão
// de outro e-mail ou de administrador não verificado aberta.

function adminAuthError(code: string): Error & { code: string } {
  return Object.assign(new Error(code), { code });
}

function requireAdminEmail(email: string): string {
  const normalized = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (normalized !== ADMIN_EMAIL) {
    throw adminAuthError('admin/not-admin-email');
  }
  return normalized;
}

function requireAuthInstance(): Auth {
  let authInstance: Auth | null = null;
  try {
    authInstance = getClientAuth();
  } catch {
    throw adminAuthError('admin/auth-unavailable');
  }
  if (!authInstance) {
    throw adminAuthError('admin/auth-unavailable');
  }
  return authInstance;
}

async function safeSignOut(authInstance: Auth): Promise<void> {
  cachedAccessToken = null;
  try {
    await signOut(authInstance);
  } catch {
    // A tela já recebe a mensagem do fluxo principal; falhar ao encerrar
    // uma sessão recusada não pode virar exceção de tela.
  }
}

// Cria a conta do administrador, grava o nome quando possível e envia a
// verificação de e-mail. A sessão é sempre encerrada em seguida: o painel
// só abre depois que o e-mail for verificado e ele entrar na aba ao lado.
// Se a conta já existir, o Firebase recusa e a tela orienta entrar ou
// usar "Esqueci minha senha", sem duplicar conta.
export async function registerAdminWithEmailPassword(
  name: string,
  email: string,
  password: string
): Promise<void> {
  const authInstance = requireAuthInstance();
  const normalized = requireAdminEmail(email);
  const credential = await createUserWithEmailAndPassword(
    authInstance,
    normalized,
    password
  );

  let verificationFailed = false;
  try {
    await updateProfile(credential.user, {
      displayName: typeof name === 'string' ? name.trim() : '',
    });
  } catch {
    // Nome no perfil é complementar; não impede verificação nem entrada.
  }

  try {
    await sendEmailVerification(credential.user);
  } catch {
    verificationFailed = true;
  } finally {
    await safeSignOut(authInstance);
  }

  if (verificationFailed) {
    throw adminAuthError('admin/verification-send-failed');
  }
}

// Entra com e-mail e senha e só mantém a sessão se for o administrador
// com e-mail verificado. Outro e-mail é recusado antes de chamar o
// Firebase; administrador não verificado recebe novo link, sai e é
// avisado pela tela.
export async function signInAdminWithEmailPassword(
  email: string,
  password: string
): Promise<User> {
  const authInstance = requireAuthInstance();
  const normalized = requireAdminEmail(email);
  const credential = await signInWithEmailAndPassword(
    authInstance,
    normalized,
    password
  );
  const user = credential.user;

  await user.reload().catch(() => undefined);

  if (!isAdminEmail(user.email)) {
    await safeSignOut(authInstance);
    throw adminAuthError('admin/not-admin');
  }

  if (!user.emailVerified) {
    await sendEmailVerification(user).catch(() => undefined);
    await safeSignOut(authInstance);
    throw adminAuthError('admin/email-not-verified');
  }

  return user;
}

// Envia a recuperação de senha de verdade só para o e-mail do
// administrador. Se a conta já existir pelo Google, o link permite
// definir a senha dela sem criar outra conta.
export async function sendAdminPasswordReset(email: string): Promise<void> {
  const authInstance = requireAuthInstance();
  const normalized = requireAdminEmail(email);
  await sendPasswordResetEmail(authInstance, normalized);
}
