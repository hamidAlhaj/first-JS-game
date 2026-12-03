import { SocialLogin } from '@capgo/capacitor-social-login';
import { mergeSaves, sanitizeSave } from '@alaa/shared';
import { SaveManager } from '../save/SaveManager';

/**
 * Google sign-in + cloud save (docs/ACCOUNTS.md). Optional: playing without an account keeps the
 * local save. Needs two build-time settings (never secrets): VITE_API_URL and VITE_GOOGLE_WEB_CLIENT_ID.
 * Signed in, every local save change is pushed to the server (debounced), and at sign-in / app start
 * the server's save is merged in (most progress wins — shared `mergeSaves`).
 */
const API = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';
const CLIENT_ID = (import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID as string | undefined) ?? '';
const KEY = 'alaa.account.v1';
const PUSH_DELAY_MS = 3000;

interface Session {
  token: string;
  name: string | null;
}

class AccountImpl {
  private session: Session | null = null;
  private pushTimer: number | null = null;
  private initialized = false;

  constructor() {
    try {
      const raw = window.localStorage.getItem(KEY);
      const s = raw ? (JSON.parse(raw) as Partial<Session>) : null;
      if (s && typeof s.token === 'string') this.session = { token: s.token, name: typeof s.name === 'string' ? s.name : null };
    } catch {
      this.session = null;
    }
    SaveManager.onChange(() => this.queuePush());
    if (this.session) void this.pull();
  }

  /** Both settings are present in this build. */
  get configured(): boolean {
    return API !== '' && CLIENT_ID !== '';
  }

  get signedIn(): boolean {
    return this.session !== null;
  }

  get name(): string | null {
    return this.session?.name ?? null;
  }

  /** Google sign-in → our session → merge the cloud save. Throws a short message on failure. */
  async signIn(): Promise<void> {
    if (!this.configured) throw new Error('Google sign-in is not set up in this build yet');
    if (!this.initialized) {
      await SocialLogin.initialize({ google: { webClientId: CLIENT_ID } });
      this.initialized = true;
    }
    const res = await SocialLogin.login({ provider: 'google', options: {} });
    const idToken = 'idToken' in res.result ? res.result.idToken : null;
    if (!idToken) throw new Error('Google did not return an ID token');
    const r = await fetch(`${API}/auth/google`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) });
    if (!r.ok) throw new Error(`sign-in refused (${r.status})`);
    const body = (await r.json()) as { token: string; name: string | null };
    this.session = { token: body.token, name: body.name };
    this.store();
    await this.pull();
  }

  async signOut(): Promise<void> {
    this.session = null;
    this.store();
    try {
      await SocialLogin.logout({ provider: 'google' });
    } catch {
      // not signed in with Google on this device any more: nothing to do
    }
  }

  /** Server save + local save → merged into both. */
  private async pull(): Promise<void> {
    const res = await this.call('GET');
    const cloud = res?.save ? sanitizeSave(res.save) : null;
    if (cloud) SaveManager.replace(mergeSaves(SaveManager.get(), cloud));
    await this.call('PUT', { save: SaveManager.get() });
  }

  private queuePush(): void {
    if (!this.session) return;
    if (this.pushTimer !== null) window.clearTimeout(this.pushTimer);
    this.pushTimer = window.setTimeout(() => {
      this.pushTimer = null;
      void this.call('PUT', { save: SaveManager.get() });
    }, PUSH_DELAY_MS);
  }

  /** One API call with our session; offline or server errors are ignored (the local save is kept). */
  private async call(method: 'GET' | 'PUT', body?: unknown): Promise<{ save?: unknown } | null> {
    if (!this.session || !API) return null;
    try {
      const r = await fetch(`${API}/save`, {
        method,
        headers: { Authorization: `Bearer ${this.session.token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      if (r.status === 401) {
        // session expired: sign in again
        this.session = null;
        this.store();
        return null;
      }
      return r.ok ? ((await r.json()) as { save?: unknown }) : null;
    } catch {
      return null;
    }
  }

  private store(): void {
    try {
      if (this.session) window.localStorage.setItem(KEY, JSON.stringify(this.session));
      else window.localStorage.removeItem(KEY);
    } catch {
      // storage blocked: the session lasts until the app closes
    }
  }
}

export const Account = new AccountImpl();
