import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import type { ConnectionState, Run, Status } from '../shared/catalog.js';
import { hash, Store, token } from './database.js';
import { Problem } from './workflow.js';
import { ChatGPT } from './chatgpt.js';

const calendarScope = 'https://www.googleapis.com/auth/calendar.events.readonly';
const gmailScope = 'https://www.googleapis.com/auth/gmail.readonly';
const youtubeScope = 'https://www.googleapis.com/auth/youtube.readonly';
const knownBusinessErrors = new Set(['insufficient_workspace_credits', 'dispatch_failed', 'run_failed']);
const remoteStatuses: Record<string, Status> = {
  queued: 'queued', in_progress: 'running', suspended: 'running', completed: 'succeeded', failed: 'failed'
};
export function chatgptLink(value: unknown, prefix: string) {
  if (typeof value !== 'string') return '';
  try {
    const url = new URL(value);
    return url.origin === 'https://chatgpt.com' && url.pathname.startsWith(prefix) && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}
async function provider(url: string, init: RequestInit = {}) {
  try {
    const response = await fetch(url, { ...init, redirect: 'error', signal: AbortSignal.timeout(18_000) });
    const payload = await response.json().catch(() => ({}));
    return { response, payload };
  } catch { throw new Problem(502, 'service_unreachable'); }
}
export class Connectors {
  readonly chatgpt: ChatGPT;
  constructor(readonly config: NodeJS.ProcessEnv, readonly store: Store, readonly origin: string, readonly key: Buffer) {
    const local = new URL(origin).hostname === '127.0.0.1' && new URL(origin).protocol === 'http:' &&
      (!config.TOWER_HOST || config.TOWER_HOST === '127.0.0.1' || config.TOWER_HOST === 'localhost');
    this.chatgpt = new ChatGPT(store, origin, local, name => this.readSecret(name), (name, value) => this.saveSecret(name, value));
  }
  private readSecret(name: string): string {
    const value = this.store.get(name);
    if (!value) return '';
    try {
      const [iv, tag, data] = value.split('.').map(part => Buffer.from(part, 'base64url'));
      const decipher = createDecipheriv('aes-256-gcm', this.key, iv);
      decipher.setAuthTag(tag);
      return Buffer.concat([decipher.update(data), decipher.final()]).toString();
    } catch { return ''; }
  }
  private saveSecret(name: string, value: string) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);
    const encrypted = Buffer.concat([cipher.update(value), cipher.final()]);
    this.store.set(name, [iv, cipher.getAuthTag(), encrypted].map(part => part.toString('base64url')).join('.'));
  }
  private platformKey() { return this.readSecret('platform_key') || this.config.OPENAI_API_KEY; }
  private platformModel() { return this.store.get('platform_model') || this.config.TOWER_OPENAI_MODEL; }
  private businessToken() { return this.readSecret('business_token') || this.config.TOWER_BUSINESS_TOKEN; }
  businessTrigger() { return this.store.get('business_trigger') || this.config.TOWER_BUSINESS_TRIGGER_ID || ''; }
  configureAgentLink(value: string) {
    const link = chatgptLink(value, '/');
    if (value && !link) throw new Problem(400, 'invalid_agent_url');
    if (link) this.store.set('business_agent_url', link);
    else this.store.forget('business_agent_url');
  }
  configureBusiness(tokenValue: string, trigger: string, agentUrl: string, enable: boolean, remove: boolean) {
    if (remove) {
      this.store.forget('business_token');
      this.store.forget('business_trigger');
      this.store.forget('business_agent_url');
      this.store.set('business_enabled', 'false');
      return;
    }
    const link = agentUrl ? chatgptLink(agentUrl, '/') : '';
    if (agentUrl && !link) throw new Problem(400, 'invalid_agent_url');
    if (trigger && !/^agtch_[A-Za-z0-9_-]+$/.test(trigger)) throw new Problem(400, 'trigger_missing');
    if (tokenValue && !/^[\x21-\x7e]{16,1000}$/.test(tokenValue)) throw new Problem(400, 'invalid_credential');
    if (enable && (!(tokenValue || this.businessToken()) || !(trigger || this.businessTrigger())))
      throw new Problem(400, 'invalid_credential');
    if (tokenValue) this.saveSecret('business_token', tokenValue);
    if (trigger) this.store.set('business_trigger', trigger);
    if (link) this.store.set('business_agent_url', link);
    this.store.set('business_enabled', String(enable));
  }
  configurePlatform(key: string, model: string, enable: boolean, remove: boolean) {
    if (remove) {
      this.store.forget('platform_key');
      this.store.forget('platform_model');
      this.store.set('platform_enabled', 'false');
      return;
    }
    if (!/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,79}$/.test(model)) throw new Problem(400, 'invalid_model');
    if (key && !/^sk-[A-Za-z0-9_-]{12,500}$/.test(key)) throw new Problem(400, 'invalid_credential');
    if (!key && !this.platformKey()) throw new Problem(400, 'invalid_credential');
    if (key) this.saveSecret('platform_key', key);
    this.store.set('platform_model', model);
    this.store.set('platform_enabled', String(enable));
  }
  state(video: boolean): ConnectionState {
    const business = Boolean(this.businessToken() && /^agtch_[A-Za-z0-9_-]+$/.test(this.businessTrigger()));
    const businessEnabled = this.store.get('business_enabled') || this.config.TOWER_BUSINESS_RUNS_ENABLED;
    const platform = Boolean(this.platformKey() && this.platformModel());
    const platformEnabled = this.store.get('platform_enabled') || this.config.TOWER_PLATFORM_RUNS_ENABLED;
    const google = this.googleCredential();
    const businessError = this.store.get('business_error');
    return {
      business, businessRuns: business && businessEnabled === 'true',
      businessError, agentUrl: this.store.get('business_agent_url') || chatgptLink(this.config.TOWER_CHATGPT_AGENT_URL, '/') || 'https://chatgpt.com/',
      platform, platformRuns: platform && platformEnabled === 'true',
      googleSetup: Boolean(this.config.GOOGLE_CLIENT_ID && this.config.GOOGLE_CLIENT_SECRET),
      calendar: google.scopes.includes(calendarScope), gmail: google.scopes.includes(gmailScope), video,
      apiOptions: this.config.TOWER_SHOW_API_SETTINGS === 'true' || business || platform,
      youtube: google.scopes.includes(youtubeScope), chatgpt: this.chatgpt.enabled ? this.chatgpt.state() : undefined
    };
  }
  private businessUrl(run: Run) {
    if (!run.target || !/^agtch_[A-Za-z0-9_-]+$/.test(run.target) || run.target !== this.businessTrigger())
      throw new Problem(409, 'trigger_changed');
    return 'https://api.chatgpt.com/v1/workspace_agents/' + run.target;
  }
  private businessHeaders() {
    return { Authorization: 'Bearer ' + this.businessToken(), 'OpenAI-Beta': 'workspace_agent_runs=v1' };
  }
  private businessFailure(status: number, code?: string) {
    const safe = code && knownBusinessErrors.has(code) ? code
      : ({ 401: 'invalid_credential', 403: 'permission_denied', 404: 'trigger_missing', 409: 'trigger_conflict' })[status] || 'business_error';
    this.store.set('business_error', safe);
    return safe;
  }
  async dispatch(run: Run) {
    if (run.mode === 'chatgpt') {
      run.result = await this.chatgpt.run(run.target || '', run.prompt);
      run.status = 'succeeded';
      return;
    }
    if (run.mode === 'business') {
      const { response, payload } = await provider(this.businessUrl(run) + '/trigger', {
        method: 'POST', headers: { ...this.businessHeaders(), 'Content-Type': 'application/json', 'Idempotency-Key': run.id },
        body: JSON.stringify({ input: run.prompt })
      });
      if (response.status !== 202) throw new Problem(502, this.businessFailure(response.status, payload?.error?.code));
      const remote = payload.agent_trigger_run_id;
      run.remote = typeof remote === 'string' && /^apirun_[A-Za-z0-9_-]+$/.test(remote) ? remote : '';
      run.url = chatgptLink(payload.conversation_url, '/c/');
      run.status = 'queued';
      this.store.forget('business_error');
      return;
    }
    const { response, payload } = await provider('https://api.openai.com/v1/responses', {
      method: 'POST', headers: { Authorization: 'Bearer ' + this.platformKey(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: this.platformModel(), input: run.prompt, store: false, max_output_tokens: 2500 })
    });
    if (!response.ok) throw new Problem(502, payload?.error?.code === 'insufficient_quota' ? 'insufficient_quota' : 'platform_error');
    const output = Array.isArray(payload.output) ? payload.output.flatMap((item: { type: string; content?: { type: string; text: string }[] }) =>
      item.type === 'message' ? item.content?.filter(part => part.type === 'output_text').map(part => part.text) || [] : []).join('\n') : '';
    if (payload.status !== 'completed' || !output.trim()) throw new Problem(502, 'platform_incomplete');
    run.result = output;
    run.status = 'succeeded';
  }
  async poll(run: Run) {
    if (run.mode !== 'business' || !run.remote || !['queued', 'running'].includes(run.status)) return run;
    if (!this.state(false).business) throw new Problem(409, 'business_disabled');
    const { response, payload } = await provider(this.businessUrl(run) + '/runs/' + run.remote, { headers: this.businessHeaders() });
    if (!response.ok) throw new Problem(502, this.businessFailure(response.status, payload?.error?.code));
    const current = this.store.run(run.id) || run;
    if (!['queued', 'running'].includes(current.status)) return current;
    const status = String(payload.status);
    const next = Object.hasOwn(remoteStatuses, status) ? remoteStatuses[status] : undefined;
    if (!next || (next === 'queued' && current.status === 'running')) return current;
    current.status = next;
    current.url = chatgptLink(payload.conversation_url, '/c/') || current.url;
    current.error = next === 'failed' ? this.businessFailure(response.status, payload?.error?.code) : '';
    this.store.updateRun(current);
    return current;
  }
  private googleCredential(): { refresh: string; scopes: string[] } {
    const value = this.readSecret('google');
    if (!value) return { refresh: '', scopes: [] };
    try {
      return JSON.parse(value);
    } catch { return { refresh: '', scopes: [] }; }
  }
  googleStart(session: string, requested: unknown) {
    if (!this.state(false).googleSetup) throw new Problem(409, 'google_setup_required');
    const scope = requested === 'gmail' ? gmailScope : requested === 'calendar' ? calendarScope :
      requested === 'youtube' ? youtubeScope : '';
    if (!scope) throw new Problem(400, 'required');
    const state = token();
    const verifier = token() + token();
    this.store.set('oauth:' + hash(session), JSON.stringify({ state, verifier, expires: Date.now() + 600_000 }));
    const params = new URLSearchParams({
      client_id: this.config.GOOGLE_CLIENT_ID!, redirect_uri: this.origin + '/api/google/callback',
      response_type: 'code', scope, state, access_type: 'offline', prompt: 'consent',
      include_granted_scopes: 'true', code_challenge_method: 'S256',
      code_challenge: Buffer.from(hash(verifier), 'hex').toString('base64url')
    });
    return 'https://accounts.google.com/o/oauth2/v2/auth?' + params;
  }
  private async googleToken(grant: Record<string, string>) {
    const { response, payload } = await provider('https://oauth2.googleapis.com/token', {
      method: 'POST', body: new URLSearchParams({
        client_id: this.config.GOOGLE_CLIENT_ID!, client_secret: this.config.GOOGLE_CLIENT_SECRET!, ...grant
      })
    });
    if (!response.ok || !payload.access_token) throw new Problem(502, 'google_authorization_failed');
    return payload;
  }
  async googleFinish(session: string, query: URLSearchParams) {
    const name = 'oauth:' + hash(session);
    const saved = this.store.get(name);
    this.store.forget(name);
    const state = saved ? JSON.parse(saved) : null;
    const code = query.get('code');
    if (!state || state.expires < Date.now() || state.state !== query.get('state') || !code) throw new Problem(400, 'google_authorization_failed');
    const payload = await this.googleToken({
      grant_type: 'authorization_code', code, code_verifier: state.verifier, redirect_uri: this.origin + '/api/google/callback'
    });
    const refresh = payload.refresh_token;
    if (typeof refresh !== 'string' || !refresh) throw new Problem(502, 'google_authorization_failed');
    const scopes = String(payload.scope).split(' ').filter(scope => [calendarScope, gmailScope, youtubeScope].includes(scope));
    if (!scopes.length) throw new Problem(403, 'google_authorization_failed');
    this.saveSecret('google', JSON.stringify({ refresh, scopes }));
  }
  async googleDisconnect() {
    const { refresh } = this.googleCredential();
    if (refresh) {
      const response = await fetch('https://oauth2.googleapis.com/revoke', {
        method: 'POST', body: new URLSearchParams({ token: refresh }), redirect: 'error', signal: AbortSignal.timeout(15_000)
      }).catch(() => undefined);
      if (!response?.ok && response?.status !== 400) throw new Problem(502, 'google_revoke_failed');
    }
    this.store.forget('google');
  }
  async googleRead(kind: 'calendar' | 'gmail' | 'youtube') {
    const { refresh, scopes } = this.googleCredential();
    const scope = { calendar: calendarScope, gmail: gmailScope, youtube: youtubeScope }[kind];
    if (!refresh || !scopes.includes(scope)) throw new Problem(409, 'google_setup_required');
    const { access_token } = await this.googleToken({ grant_type: 'refresh_token', refresh_token: refresh });
    const headers = { Authorization: 'Bearer ' + access_token };
    if (kind === 'youtube') {
      const params = new URLSearchParams({ part: 'snippet', mine: 'true', maxResults: '10', fields: 'items(id,snippet(title,customUrl))' });
      const { response, payload } = await provider('https://www.googleapis.com/youtube/v3/channels?' + params, { headers });
      if (!response.ok) throw new Problem(502, 'google_read_failed');
      return (payload.items || []).map((item: { id: string; snippet?: { title?: string; customUrl?: string } }) => ({
        title: item.snippet?.title || '', detail: item.snippet?.customUrl || '',
        url: /^[\w-]+$/.test(item.id) ? 'https://www.youtube.com/channel/' + item.id : ''
      }));
    }
    if (kind === 'calendar') {
      const params = new URLSearchParams({ singleEvents: 'true', orderBy: 'startTime', timeMin: new Date().toISOString(),
        maxResults: '15', fields: 'items(summary,start,hangoutLink,htmlLink)' });
      const { response, payload } = await provider('https://www.googleapis.com/calendar/v3/calendars/primary/events?' + params, { headers });
      if (!response.ok) throw new Problem(502, 'google_read_failed');
      return (payload.items || []).map((item: { summary?: string; start?: { dateTime?: string; date?: string }; hangoutLink?: string }) => ({
        title: item.summary || '', detail: item.start?.dateTime || item.start?.date || '', url: item.hangoutLink || ''
      }));
    }
    const base = 'https://gmail.googleapis.com/gmail/v1/users/me/messages';
    const { response, payload } = await provider(base + '?maxResults=8&labelIds=INBOX', { headers });
    if (!response.ok) throw new Problem(502, 'google_read_failed');
    return Promise.all((payload.messages || []).map(async (message: { id: string }) => {
      const item = await provider(base + '/' + encodeURIComponent(message.id) + '?format=metadata&metadataHeaders=Subject&metadataHeaders=From', { headers });
      if (!item.response.ok) throw new Problem(502, 'google_read_failed');
      const metadata = item.payload.payload?.headers || [];
      return { title: metadata.find((h: { name: string }) => h.name === 'Subject')?.value || '',
        detail: metadata.find((h: { name: string }) => h.name === 'From')?.value || '', url: '' };
    }));
  }
}
