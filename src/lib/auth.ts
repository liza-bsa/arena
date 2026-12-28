/**
 * Authentification.
 *
 * Deux modes :
 *  1. « Supabase » — si VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY sont
 *     configurés, les comptes sont gérés par Supabase Auth (e-mail + mot de
 *     passe, Google OAuth, récupération de mot de passe). La clé anon est une
 *     clé publique : elle ne donne accès qu'aux données autorisées par les
 *     règles RLS. Aucune clé secrète n'est jamais exposée.
 *  2. « Démo locale » — si Supabase n'est pas configuré, les comptes sont
 *     créés localement dans le navigateur (mot de passe haché SHA-256 avec
 *     sel). Ce mode est clairement signalé à l'utilisateur et ne prétend pas
 *     offrir une sécurité de production.
 */

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  provider: 'supabase' | 'demo';
  emailVerified: boolean;
}

interface StoredSession {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  user: AuthUser;
}

const SESSION_KEY = 'investpilot:session';
const DEMO_DB_KEY = 'investpilot:demo-users';

export const supabaseConfigured = (): boolean =>
  Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? '';
const SUPABASE_ANON = import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';

export function isDemoAuth(): boolean {
  return !supabaseConfigured();
}

/* ----------------------------- Démo locale ---------------------------- */

interface DemoUserRecord {
  id: string;
  email: string;
  name: string;
  salt: string;
  hash: string;
  emailVerified: boolean;
  createdAt: number;
}

function readDemoDb(): DemoUserRecord[] {
  try {
    return JSON.parse(localStorage.getItem(DEMO_DB_KEY) ?? '[]') as DemoUserRecord[];
  } catch {
    return [];
  }
}

function writeDemoDb(users: DemoUserRecord[]) {
  localStorage.setItem(DEMO_DB_KEY, JSON.stringify(users));
}

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function randomId(): string {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/* ------------------------------ Session ------------------------------- */

export function getSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  } catch {
    return null;
  }
}

function setSession(s: StoredSession | null) {
  if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
  else localStorage.removeItem(SESSION_KEY);
}

/* ------------------------------ Supabase ------------------------------ */

async function sbFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON,
      ...(init.headers ?? {}),
    },
  });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const j = await res.json();
      detail = j.error_description || j.msg || j.error || detail;
    } catch {
      /* ignore */
    }
    throw new Error(detail);
  }
  return res;
}

function userFromSupabase(u: any, provider: 'supabase' | 'demo'): AuthUser {
  return {
    id: u.id ?? randomId(),
    email: u.email ?? '',
    name: u.user_metadata?.full_name || u.user_metadata?.name || (u.email ? u.email.split('@')[0] : 'Utilisateur'),
    provider,
    emailVerified: Boolean(u.email_confirmed_at || u.confirmed_at || u.user_metadata?.email_verified),
  };
}

export async function supabaseSignUp(email: string, password: string, name: string): Promise<AuthUser> {
  const res = await sbFetch('/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password, data: { full_name: name } }),
  });
  const json = await res.json();
  const user = userFromSupabase(json.user ?? json, 'supabase');
  if (json.access_token) {
    setSession({
      accessToken: json.access_token,
      refreshToken: json.refresh_token,
      expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000,
      user,
    });
  }
  return user;
}

export async function supabaseSignIn(email: string, password: string): Promise<AuthUser> {
  const res = await sbFetch('/token?grant_type=password', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  const json = await res.json();
  const user = userFromSupabase(json.user ?? json, 'supabase');
  setSession({
    accessToken: json.access_token,
    refreshToken: json.refresh_token,
    expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000,
    user,
  });
  return user;
}

export async function supabaseRecover(email: string): Promise<void> {
  await sbFetch('/recover', { method: 'POST', body: JSON.stringify({ email }) });
}

export async function supabaseSignOut(): Promise<void> {
  const s = getSession();
  if (s) {
    try {
      await sbFetch('/logout', { method: 'POST', headers: { Authorization: `Bearer ${s.accessToken}` } });
    } catch {
      /* la session locale est de toute façon effacée */
    }
  }
  setSession(null);
}

/* ------------------------- Google OAuth (PKCE) ------------------------ */

function base64UrlEncode(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function supabaseGoogleUrl(): Promise<string> {
  const redirectTo = `${window.location.origin}/auth/callback`;
  const verifier = randomId() + randomId();
  sessionStorage.setItem('investpilot:pkce', verifier);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  const challenge = base64UrlEncode(digest);
  return `${SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(
    redirectTo,
  )}&flow_type=pkce&code_challenge=${encodeURIComponent(challenge)}&code_challenge_method=S256`;
}

export async function supabaseExchangeCode(code: string): Promise<AuthUser> {
  const verifier = sessionStorage.getItem('investpilot:pkce') ?? '';
  const res = await sbFetch('/token?grant_type=pkce', {
    method: 'POST',
    body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
  });
  const json = await res.json();
  const user = userFromSupabase(json.user ?? json, 'supabase');
  setSession({
    accessToken: json.access_token,
    refreshToken: json.refresh_token,
    expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000,
    user,
  });
  return user;
}

/* ------------------------------ API unifiée --------------------------- */

export async function signUp(email: string, password: string, name: string): Promise<AuthUser> {
  if (supabaseConfigured()) return supabaseSignUp(email, password, name);
  await new Promise((r) => setTimeout(r, 250));
  const users = readDemoDb();
  const normalized = email.trim().toLowerCase();
  if (users.some((u) => u.email === normalized)) throw new Error('Un compte existe déjà avec cette adresse.');
  if (password.length < 8) throw new Error('Le mot de passe doit contenir au moins 8 caractères.');
  const salt = randomId();
  const hash = await sha256(salt + ':' + password);
  const rec: DemoUserRecord = {
    id: randomId(),
    email: normalized,
    name: name || normalized.split('@')[0],
    salt,
    hash,
    emailVerified: false,
    createdAt: Date.now(),
  };
  users.push(rec);
  writeDemoDb(users);
  const user: AuthUser = { id: rec.id, email: rec.email, name: rec.name, provider: 'demo', emailVerified: false };
  setSession({ accessToken: 'demo', refreshToken: 'demo', expiresAt: Date.now() + 7 * 86400000, user });
  return user;
}

export async function signIn(email: string, password: string): Promise<AuthUser> {
  if (supabaseConfigured()) return supabaseSignIn(email, password);
  await new Promise((r) => setTimeout(r, 250));
  const users = readDemoDb();
  const rec = users.find((u) => u.email === email.trim().toLowerCase());
  if (!rec) throw new Error('Aucun compte trouvé pour cette adresse.');
  const hash = await sha256(rec.salt + ':' + password);
  if (hash !== rec.hash) throw new Error('Mot de passe incorrect.');
  const user: AuthUser = { id: rec.id, email: rec.email, name: rec.name, provider: 'demo', emailVerified: rec.emailVerified };
  setSession({ accessToken: 'demo', refreshToken: 'demo', expiresAt: Date.now() + 7 * 86400000, user });
  return user;
}

export async function recover(email: string): Promise<void> {
  if (supabaseConfigured()) return supabaseRecover(email);
  const exists = readDemoDb().some((u) => u.email === email.trim().toLowerCase());
  if (!exists) throw new Error('Aucun compte trouvé pour cette adresse.');
  // En mode démo, la réinitialisation locale ne peut pas envoyer d'e-mail :
  // on indique à l'utilisateur comment procéder (aucune simulation d'envoi).
  throw new Error(
    "Mode démo : l'envoi d'e-mails n'est pas disponible. Configurez Supabase pour activer la récupération par e-mail, ou créez un nouveau compte.",
  );
}

export async function signOut(): Promise<void> {
  if (supabaseConfigured()) return supabaseSignOut();
  setSession(null);
}

export function currentUser(): AuthUser | null {
  return getSession()?.user ?? null;
}
