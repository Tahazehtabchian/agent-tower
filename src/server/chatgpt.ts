import { createHash, randomUUID } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { ChatGPTState } from '../shared/catalog.js';
import { hash, Store, token } from './database.js';
import { Problem } from './workflow.js';

const auth = 'https://auth.openai.com';
const resource = 'https://api.openai.com/v1';
const discovery = auth + '/.well-known/openid-configuration';
const jwks = createRemoteJWKSet(new URL(auth + '/.well-known/jwks.json'));
const dynamicClient = 'dynamic_agent_client';
const stateKey = 'chatgpt_accounts';
const clientPattern = /^oaiapp_[\w-]{1,180}$/;
const planScopes = ['resource.invoke', 'chatgpt.tokens.use.direct'];
const scopes = ['openid', 'profile', 'email', 'offline_access', ...planScopes];

type Credential = { access: string; refresh: string; expires: number; scopes: string[] };
type Account = { client: string; subject: string; email: string; credential?: Credential; model?: string };
type Accounts = { active: string; list: Account[] };
type Attempt = { state: string; session: string; nonce: string; verifier: string; client: string; expires: number };

function granted(values: string[]) { return planScopes.every(scope => values.includes(scope)); }

function failure(status: number, code?: unknown) {
  if (status === 429 || code === 'subscription_sharing_usage_limit_exceeded') return new Problem(429, 'chatgpt_limit');
  if (status === 401 || code === 'invalid_grant') return new Problem(409, 'chatgpt_reauth');
  if (status === 403 || code === 'subscription_sharing_user_not_eligible') return new Problem(403, 'chatgpt_ineligible');
  if (status === 503 || code === 'subscription_sharing_usage_unavailable') return new Problem(503, 'chatgpt_unavailable');
  return new Problem(502, 'chatgpt_failed');
}

async function send(url: string, init?: RequestInit) {
  try {
    return await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(60_000), ...init });
  } catch { throw new Problem(502, 'chatgpt_unavailable'); }
}

async function exchange(client: string, grant: Record<string, string>) {
  const response = await send(auth + '/api/accounts/oauth/token', {
    method: 'POST', body: new URLSearchParams({ client_id: client, resource, ...grant })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw failure(response.status, result?.error);
  return result;
}

function credential(data: Record<string, unknown>, previous?: Credential): Credential | undefined {
  const scopes = typeof data.scope === 'string' ? data.scope.split(/\s+/).filter(Boolean) : previous?.scopes || [];
  if (!granted(scopes)) return undefined;
  const refresh = data.refresh_token ?? previous?.refresh;
  if (typeof data.access_token !== 'string' || !data.access_token || typeof refresh !== 'string' || !refresh ||
      String(data.token_type).toLowerCase() !== 'bearer' || typeof data.expires_in !== 'number' ||
      !Number.isFinite(data.expires_in) || data.expires_in <= 0) throw new Problem(502, 'chatgpt_failed');
  return { access: data.access_token, refresh, scopes, expires: Date.now() + data.expires_in * 1000 };
}

export class ChatGPT {
  private pending?: Attempt;
  private refreshes = new Map<string, Promise<Credential>>();

  constructor(readonly store: Store, readonly origin: string, readonly enabled: boolean,
    readonly readSecret: (key: string) => string, readonly saveSecret: (key: string, data: string) => void) {}

  private accounts(): Accounts {
    return JSON.parse(this.readSecret(stateKey) || '{"active":"","list":[]}');
  }
  private save(accounts: Accounts) { this.saveSecret(stateKey, JSON.stringify(accounts)); }
  private get redirect() { return this.origin + '/auth/callback'; }

  state(): ChatGPTState {
    if (!this.enabled) return { active: '', accounts: [] };
    const { active, list } = this.accounts();
    return { active, accounts: list.map(({ client, email, credential, model }) => ({ client, email, model, connected: Boolean(credential) })) };
  }

  start(session: string, selected: string) {
    if (!this.enabled) throw new Problem(409, 'chatgpt_local_only');
    const account = this.accounts().list.find(item => item.client === selected);
    if (selected && !account) throw new Problem(404, 'not_found');
    const hostId = this.store.get('chatgpt_host') || 'urn:uuid:' + randomUUID();
    this.store.set('chatgpt_host', hostId);
    const p = { state: token(), session: hash(session), verifier: token(), nonce: token(),
      client: account?.client || dynamicClient, expires: Date.now() + 600_000 };
    this.pending = p;
    const query = new URLSearchParams({ client_id: p.client, ext_agent_host_id: hostId,
      redirect_uri: this.redirect, response_type: 'code', scope: scopes.join(' '), resource,
      state: p.state, nonce: p.nonce, code_challenge_method: 'S256',
      code_challenge: createHash('sha256').update(p.verifier).digest('base64url') });
    if (!account) query.set('agent_name_hint', 'Agent Tower');
    return auth + '/api/accounts/authorize?' + query;
  }

  async finish(session: string, query: URLSearchParams) {
    const p = this.pending;
    if (!this.enabled || !p || p.expires <= Date.now() || p.session !== hash(session) || p.state !== query.get('state'))
      throw new Problem(400, 'chatgpt_invalid_state');
    this.pending = undefined;
    if (query.has('error')) throw new Problem(400, 'chatgpt_denied');
    const code = query.get('code');
    const returned = query.get('client_id');
    const client = p.client === dynamicClient ? returned || '' : p.client;
    if (!code || !clientPattern.test(client) || (returned && returned !== client)) throw new Problem(400, 'chatgpt_failed');
    const result = await exchange(client, { grant_type: 'authorization_code', code,
      code_verifier: p.verifier, redirect_uri: this.redirect });
    if (typeof result.id_token !== 'string') throw new Problem(502, 'chatgpt_failed');
    const { payload } = await jwtVerify(result.id_token, jwks, { issuer: auth, audience: client, algorithms: ['RS256'],
      requiredClaims: ['sub', 'exp', 'iat', 'nonce'], clockTolerance: 5 });
    if (payload.nonce !== p.nonce || !payload.sub || !this.store.authenticated(session)) throw new Problem(400, 'chatgpt_invalid_state');
    const accounts = this.accounts();
    const prior = accounts.list.find(item => item.client === client);
    if (prior && prior.subject !== payload.sub) throw new Problem(400, 'chatgpt_invalid_state');
    const connected = credential(result);
    const item = { client, subject: payload.sub, email: typeof payload.email === 'string' ? payload.email.slice(0, 254) : '',
      credential: connected, model: prior?.model };
    this.save({ active: connected ? client : accounts.active, list: [...accounts.list.filter(record => record.client !== client), item] });
    if (!connected) throw new Problem(403, 'chatgpt_denied');
  }

  private active(client: string) {
    const accounts = this.accounts();
    const saved = accounts.list.find(item => item.client === client)?.credential;
    if (!this.enabled || !client || accounts.active !== client || !saved) throw new Problem(409, 'chatgpt_reauth');
    return saved;
  }

  private async fresh(client: string) {
    const old = this.active(client);
    if (old.expires > Date.now() + 60_000) return old;
    const running = this.refreshes.get(client);
    if (running) return running;
    const refresh = (async () => {
      const data = await exchange(client, { grant_type: 'refresh_token', refresh_token: old.refresh });
      const updated = credential(data, old);
      if (!updated) throw new Problem(403, 'chatgpt_denied');
      const accounts = this.accounts();
      const entry = accounts.list.find(item => item.client === client && item.credential?.refresh === old.refresh);
      if (!entry) throw new Problem(409, 'chatgpt_reauth');
      entry.credential = updated;
      this.save(accounts);
      return updated;
    })();
    this.refreshes.set(client, refresh);
    try { return await refresh; }
    finally { this.refreshes.delete(client); }
  }

  async disconnect(client: string) {
    if (!this.enabled) throw new Problem(409, 'chatgpt_local_only');
    this.pending = undefined;
    const accounts = this.accounts();
    const entry = accounts.list.find(item => item.client === client);
    if (!entry) throw new Problem(404, 'not_found');
    const inProgress = this.refreshes.get(client);
    const latest = inProgress ? await inProgress.catch(() => entry.credential) : entry.credential;
    const current = this.accounts();
    const record = current.list.find(item => item.client === client);
    if (record) delete record.credential;
    if (current.active === client) current.active = '';
    this.save(current);
    if (!latest) return { revoked: true };
    try {
      const response = await send(discovery, { signal: AbortSignal.timeout(8000) });
      const info = await response.json();
      const url = new URL(info.revocation_endpoint);
      if (!response.ok || info.issuer !== auth || url.origin !== auth || url.username || url.password) return { revoked: false };
      const revoked = await send(url.href, { method: 'POST', signal: AbortSignal.timeout(8000),
        body: new URLSearchParams({ client_id: client, token: latest.refresh, token_type_hint: 'refresh_token' }) });
      return { revoked: revoked.ok };
    } catch { return { revoked: false }; }
  }

  async models(client: string) {
    const { access } = await this.fresh(client);
    const response = await send(resource + '/models', { headers: { Authorization: 'Bearer ' + access } });
    if (!response.ok) throw failure(response.status);
    const data = await response.json();
    const models: { slug: string; name: string }[] = [];
    for (const item of Array.isArray(data.models) ? data.models : []) {
      if (item?.visibility === 'list' && typeof item.slug === 'string' && /^[\w.:-]{1,100}$/.test(item.slug) &&
        typeof item.display_name === 'string') models.push({ slug: item.slug, name: item.display_name.slice(0, 120) });
    }
    return models;
  }

  async chooseModel(client: string, slug: string) {
    if (!(await this.models(client)).some(item => item.slug === slug)) throw new Problem(400, 'invalid_model');
    this.active(client);
    const accounts = this.accounts();
    const record = accounts.list.find(item => item.client === client)!;
    record.model = slug;
    this.save(accounts);
  }

  async run(client: string, prompt: string) {
    const selected = this.accounts().list.find(item => item.client === client)?.model;
    const models = await this.models(client);
    const model = selected || models[0]?.slug;
    if (!models.some(item => item.slug === model)) throw new Problem(400, 'invalid_model');
    const { access } = await this.fresh(client);
    const response = await send(resource + '/responses', { method: 'POST',
      headers: { Authorization: 'Bearer ' + access, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, input: [{ role: 'user', content: prompt }], store: false, stream: true }) });
    if (!response.ok) throw failure(response.status, (await response.json().catch(() => ({})))?.error?.code);
    if (!response.body) throw new Problem(502, 'chatgpt_failed');
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '', output = '';
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += value;
        for (let split = buffer.indexOf('\n'); split >= 0; split = buffer.indexOf('\n')) {
          const line = buffer.slice(0, split).trimEnd();
          buffer = buffer.slice(split + 1);
          if (!line.startsWith('data:') || line.slice(5).trim() === '[DONE]') continue;
          const event = JSON.parse(line.slice(5));
          if (event.type === 'response.output_text.delta' && typeof event.delta === 'string') output += event.delta;
          if (event.type === 'response.completed' && output.trim()) return output;
          if (['response.failed', 'response.incomplete', 'error'].includes(event.type))
            throw failure(502, event.response?.error?.code ?? event.code);
          if (output.length > 120_000) throw new Problem(413, 'file_too_large');
        }
        if (buffer.length > 1_000_000) throw new Problem(502, 'chatgpt_failed');
      }
    } finally { await reader.cancel().catch(() => {}); }
    throw new Problem(502, 'chatgpt_failed');
  }
}
