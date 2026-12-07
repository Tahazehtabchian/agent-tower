import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, join, resolve } from 'node:path';
import { allRoles, categories, formats, type Project, type Run, type Source, type Platform } from '../shared/catalog.js';
import { Store, hash, id, pinPattern, verifyPin } from './database.js';
import { Connectors } from './connectors.js';
import { Media } from './media.js';
import { clean, chooseLanguage, markdown, Problem, requireValue, rolePrompt, updateStage } from './workflow.js';

const roleIndex = new Map(allRoles.map(role => [role.id, role]));
const identifier = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const localHost = new Set(['127.0.0.1', 'localhost', '::1']);
const mime: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json'
};
const cookieName = 'tower_session';
const stageNames = ['brief', 'script', 'edit', 'checklist', 'review', 'approval'];
const safeAsset = /^\/assets\/(?:estedad-(?:arabic|latin)\.woff2|(?:city|instagram|youtube|work)\.jpg|tower\.svg|tower-(?:192|512)\.png)$/;
const programs = new Set(['/client/app.js', '/client/views.js', '/client/widgets.js', '/shared/catalog.js']);
const publicFiles = new Set(['/', '/style.css', '/manifest.webmanifest']);
const appVersion = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version as string;

function json(response: ServerResponse, data: unknown, status = 200) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(data));
}
async function body(request: IncomingMessage): Promise<Record<string, unknown>> {
  if (!String(request.headers['content-type']).startsWith('application/json')) throw new Problem(415, 'json_required');
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > 250_000) throw new Problem(413, 'file_too_large');
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString());
    if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  } catch { /* Return the same input error. */ }
  throw new Problem(400, 'invalid_json');
}
const object = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value)
  ? value as Record<string, unknown> : {};

export function createTower(config = process.env) {
  const port = Number(config.TOWER_PORT || '4173');
  const origin = new URL(config.TOWER_ORIGIN || 'http://127.0.0.1:' + port).origin;
  const host = config.TOWER_HOST || '127.0.0.1';
  const secure = origin.startsWith('https:');
  const localSetup = !secure && localHost.has(host) && localHost.has(new URL(origin).hostname.replace(/^\[|\]$/g, ''));
  if (!secure && !localSetup) throw new Error('HTTPS origin required for a non-loopback listener');
  const data = resolve(config.TOWER_DATA_DIR || 'data');
  const videoFolder = join(data, 'media');
  mkdirSync(videoFolder, { recursive: true, mode: 0o700 });
  const keyPath = join(data, 'integration-key');
  if (!existsSync(keyPath)) {
    try { writeFileSync(keyPath, randomBytes(32), { mode: 0o600, flag: 'wx' }); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error; }
  }
  const store = new Store(join(data, 'tower.sqlite'));
  const connectors = new Connectors(config, store, origin, readFileSync(keyPath));
  const media = new Media(videoFolder, config.TOWER_FFMPEG);
  const getProject = (key: string) => {
    const project = store.project(key);
    if (!project) throw new Problem(404, 'not_found');
    return project;
  };
  function issueCookie(response: ServerResponse, secret: string) {
    response.setHeader('Set-Cookie', cookieName + '=' + secret + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' +
      (secret ? 43200 : 0) + (secure ? '; Secure' : ''));
  }
  async function dispatch(run: Run) {
    try { await connectors.dispatch(run); }
    catch (error) {
      run.status = 'failed';
      run.error = error instanceof Problem ? error.code : 'service_error';
    }
    const current = store.run(run.id);
    if (current) store.updateRun(current.saved > run.saved ? { ...run, saved: current.saved, result: current.result } : run);
  }
  // A restarted process must not silently submit an interrupted paid request again.
  for (const run of store.runs().filter(run => run.status === 'running' && !run.remote)) {
    store.updateRun({ ...run, status: 'failed', error: 'interrupted' });
  }
  async function api(req: IncomingMessage, res: ServerResponse, url: URL) {
    const method = req.method || '';
    const path = url.pathname;
    const session = req.headers.cookie?.split(';').map(item => item.trim()).find(item => item.startsWith(cookieName + '='))?.slice(cookieName.length + 1) || '';
    const allowed = store.authenticated(session);
    if (method !== 'GET' && req.headers.origin !== origin) throw new Problem(403, 'origin_mismatch');
    if (path === '/api/session' && method === 'GET') return json(res, { allowed, setup: !store.get('pin'), setupToken: !localSetup });
    if (path === '/api/session' && method === 'POST') {
      const input = await body(req);
      const wait = Number(store.get('pin_wait'));
      if (wait > Date.now()) throw new Problem(429, 'try_later');
      const pin = clean(input.pin, 32);
      if (!pinPattern.test(pin)) throw new Problem(400, 'pin_format');
      const stored = store.get('pin');
      const failures = Number(store.get('pin_failures') || 0);
      const setupKey = config.TOWER_SETUP_TOKEN || '';
      const canSetup = localSetup || (setupKey.length >= 32 && hash(clean(input.setupToken, 512)) === hash(setupKey));
      if (stored ? !verifyPin(pin, stored) : !canSetup) {
        store.set('pin_failures', String(failures + 1));
        if (failures >= 4) store.set('pin_wait', String(Date.now() + Math.min(3600, 30 * 2 ** Math.min(failures - 4, 7)) * 1000));
        throw new Problem(401, 'invalid_pin');
      }
      if (!stored && !store.initialize(pin)) throw new Problem(409, 'already_initialized');
      store.forget('pin_failures');
      store.forget('pin_wait');
      issueCookie(res, store.session());
      return json(res, { allowed: true });
    }
    if (!allowed) throw new Problem(401, 'sign_in');
    if (path === '/auth/callback' && method === 'GET') {
      let location = '/#connections';
      try { await connectors.chatgpt.finish(session, url.searchParams); }
      catch (error) {
        location += '/' + (error instanceof Problem && error.code.startsWith('chatgpt_') ? error.code : 'chatgpt_failed');
      }
      res.writeHead(303, { Location: location });
      return res.end();
    }
    if (path === '/api/chatgpt/connect' && method === 'POST') {
      const input = await body(req);
      return json(res, { url: connectors.chatgpt.start(session, clean(input.client, 190)) });
    }
    if (path === '/api/chatgpt/models' && method === 'GET') {
      return json(res, await connectors.chatgpt.models(connectors.chatgpt.state().active));
    }
    if (path === '/api/chatgpt/model' && method === 'POST') {
      const input = await body(req);
      await connectors.chatgpt.chooseModel(connectors.chatgpt.state().active, clean(input.model, 100));
      return json(res, {});
    }
    if (path === '/api/chatgpt/disconnect' && method === 'POST') {
      const input = await body(req);
      return json(res, await connectors.chatgpt.disconnect(clean(input.client, 190)));
    }
    if (path === '/api/logout' && method === 'POST') {
      store.logout(session);
      issueCookie(res, '');
      return json(res, {});
    }
    if (path === '/api/pin' && method === 'POST') {
      const input = await body(req);
      const next = clean(input.next, 32);
      if (!pinPattern.test(next)) throw new Problem(400, 'pin_format');
      if (!verifyPin(clean(input.pin, 32), store.get('pin'))) throw new Problem(401, 'invalid_pin');
      issueCookie(res, store.changePin(next));
      return json(res, {});
    }
    if (path === '/api/credentials' && method === 'POST') {
      const input = await body(req);
      if (!verifyPin(clean(input.pin, 32), store.get('pin'))) throw new Problem(401, 'invalid_pin');
      if (input.service === 'agent-link') {
        connectors.configureAgentLink(clean(input.agentUrl, 500));
        return json(res, {});
      }
      const enable = input.enabled === 'yes';
      const remove = input.intent === 'remove';
      if (input.service === 'business') connectors.configureBusiness(clean(input.token, 1000), clean(input.trigger, 150),
        clean(input.agentUrl, 500), enable, remove);
      else connectors.configurePlatform(clean(input.key, 550), clean(input.model, 80), enable, remove);
      return json(res, {});
    }
    if (path === '/api/state' && method === 'GET') return json(res, {
      projects: store.projects().map(project => ({ ...project, video: media.has(project.id) })),
      sources: store.sources(), connections: connectors.state(media.available), runs: store.runs()
    });
    if (path === '/api/projects' && method === 'POST') {
      const input = await body(req);
      const platform = clean(input.platform, 20) as Platform;
      const format = clean(input.format, 20);
      if (!Object.hasOwn(formats, platform) || !Object.hasOwn(formats[platform], format)) throw new Problem(400, 'invalid_format');
      const project: Project = {
        id: id(), title: requireValue(input.title, 180), platform, format, stage: 0, revision: 0,
        sections: [clean(input.brief), '', '', '', '', ''], approved: false, video: false, folder: clean(input.folder, 100)
      };
      store.addProject(project);
      return json(res, project, 201);
    }
    const projectMatch = path.match(/^\/api\/projects\/([^/]+)\/(stage|markdown|video|reopen)$/);
    if (projectMatch) {
      const [, key, action] = projectMatch;
      const project = getProject(key);
      if (action === 'stage' && method === 'POST') {
        const input = await body(req);
        const current = getProject(key);
        store.updateProject(updateStage(current, input.revision, input.content, input.advance));
        return json(res, current);
      }
      if (action === 'reopen' && method === 'POST') {
        const input = await body(req);
        const current = getProject(key);
        if (current.revision !== input.revision) throw new Problem(409, 'stale_project');
        const index = Number(input.stage);
        if (!Number.isInteger(index) || index < 0 || index > current.stage) throw new Problem(400, 'invalid_stage');
        current.approved = false;
        current.stage = index;
        current.revision++;
        store.updateProject(current);
        return json(res, current);
      }
      if (action === 'markdown' && method === 'GET') {
        const file = markdown(project, chooseLanguage(url.searchParams.get('lang')));
        res.writeHead(200, { 'Content-Type': 'text/markdown; charset=utf-8', 'Content-Disposition': 'attachment; filename="tower-production.md"' });
        return res.end(file);
      }
      if (action === 'video' && method === 'GET') return media.send(project.id, res);
      if (action === 'video' && method === 'POST') {
        await media.clip(project.id, req, url.searchParams);
        return json(res, { video: true });
      }
    }
    if (path === '/api/sources' && method === 'POST') {
      const input = await body(req);
      const category = clean(input.category, 32) as Source['category'];
      if (!Object.hasOwn(categories, category)) throw new Problem(400, 'invalid_category');
      const project = clean(input.project, 40) || null;
      if (project) getProject(project);
      const audience = clean(input.audience, 40);
      if (audience !== 'all' && !roleIndex.has(audience)) throw new Problem(400, 'invalid_role');
      const key = clean(input.id, 40);
      const previous = key ? store.source(key) : undefined;
      if (key && !previous) throw new Problem(404, 'not_found');
      if (previous && previous.version !== input.version) throw new Problem(409, 'stale_source');
      const source: Source = {
        id: previous?.id || id(), category, project, audience, title: requireValue(input.title, 180),
        text: requireValue(input.text, 120_000), origin: requireValue(input.origin, 400),
        version: (previous?.version || 0) + 1, approved: false
      };
      store.saveSource(source);
      return json(res, source);
    }
    const sourceMatch = path.match(/^\/api\/sources\/([^/]+)$/);
    if (sourceMatch && ['PATCH', 'DELETE'].includes(method)) {
      const input = await body(req);
      const source = store.source(sourceMatch[1]);
      if (!source) throw new Problem(404, 'not_found');
      if (source.version !== input.version) throw new Problem(409, 'stale_source');
      if (method === 'DELETE') store.removeSource(source.id);
      else {
        source.approved = input.approved === true;
        source.version++;
        store.saveSource(source);
      }
      return json(res, {});
    }
    if (path === '/api/runs' && method === 'POST') {
      const input = await body(req);
      const project = getProject(clean(input.project, 40));
      const role = roleIndex.get(clean(input.role, 40));
      const key = requireValue(input.key, 40);
      const mode = input.mode;
      if (!role || !identifier.test(key) || (mode !== 'draft' && mode !== 'business' && mode !== 'platform' && mode !== 'chatgpt'))
        throw new Problem(400, 'invalid_run');
      const previous = store.run(key);
      if (previous) {
        if (previous.project !== project.id || previous.role !== role.id || previous.mode !== mode) throw new Problem(409, 'duplicate_key');
        return json(res, previous);
      }
      const state = connectors.state(false);
      if (mode === 'business' && !state.businessRuns) throw new Problem(409, 'business_disabled');
      if (mode === 'platform' && !state.platformRuns) throw new Problem(409, 'platform_disabled');
      if (mode === 'chatgpt' && !state.chatgpt?.active) throw new Problem(409, 'chatgpt_reauth');
      if (mode !== 'draft' && input.confirm !== true) throw new Problem(400, 'confirmation_required');
      const { prompt, draft } = rolePrompt(role, project, object(input.fields), store.sourcesFor(project.id), chooseLanguage(input.lang));
      const earlier = store.runs(project.id).find(run => run.role === role.id && run.result);
      const run: Run = {
        id: key, project: project.id, role: role.id, mode, status: mode === 'draft' ? 'ready' : 'running',
        prompt, result: mode === 'draft' ? draft : earlier?.result || '', error: '', url: '', remote: '', created: Date.now(), saved: 0,
        target: mode === 'business' ? connectors.businessTrigger() : mode === 'chatgpt' ? state.chatgpt?.active : undefined
      };
      if (!store.addRun(run)) return json(res, store.run(key));
      if (mode !== 'draft') void dispatch(run);
      return json(res, run, 201);
    }
    const runMatch = path.match(/^\/api\/runs\/([^/]+)(?:\/(poll|retry|result))?$/);
    if (runMatch && method === 'POST') {
      const [, key, action] = runMatch;
      const input = await body(req);
      const run = store.run(key);
      if (!run) throw new Problem(404, 'not_found');
      if (action === 'poll') return json(res, await connectors.poll(run));
      if (action === 'result') {
        if (run.saved !== input.revision) throw new Problem(409, 'stale_run');
        run.result = requireValue(input.result, 120_000);
        run.saved++;
        if (input.addToStage === true) {
          const project = getProject(run.project);
          const content = [project.sections[project.stage], run.result].filter(Boolean).join('\n\n');
          if (content.length > 20_000) throw new Problem(413, 'file_too_large');
          updateStage(project, input.stageRevision, content, false);
          store.db.exec('BEGIN IMMEDIATE');
          try {
            store.updateProject(project);
            store.updateRun(run);
            store.db.exec('COMMIT');
          } catch (error) {
            store.db.exec('ROLLBACK');
            throw error;
          }
        } else store.updateRun(run);
        return json(res, run);
      }
      if (action === 'retry') {
        if (run.mode !== 'business' || !['service_unreachable', 'interrupted'].includes(run.error) ||
          run.status !== 'failed' || !connectors.state(false).businessRuns || run.target !== connectors.businessTrigger() || input.confirm !== true)
          throw new Problem(409, 'retry_unavailable');
        run.status = 'running';
        run.error = '';
        store.updateRun(run);
        void dispatch(run);
        return json(res, run);
      }
    }
    if (path === '/api/google/connect' && method === 'POST') {
      const input = await body(req);
      return json(res, { url: connectors.googleStart(session, input.scope) });
    }
    if (path === '/api/google/callback' && method === 'GET') {
      let location = '/#connections';
      try { await connectors.googleFinish(session, url.searchParams); }
      catch { location += '/google-error'; }
      res.writeHead(303, { Location: location });
      return res.end();
    }
    if (path === '/api/google/disconnect' && method === 'POST') {
      await connectors.googleDisconnect();
      return json(res, {});
    }
    if (method === 'GET' && (path === '/api/google/calendar' || path === '/api/google/gmail'))
      return json(res, await connectors.googleRead(path.endsWith('calendar') ? 'calendar' : 'gmail'));
    if (method === 'GET' && path === '/api/google/youtube') return json(res, await connectors.googleRead('youtube'));
    throw new Problem(404, 'not_found');
  }
  const server = createServer({ requestTimeout: 180_000 }, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' blob:; connect-src 'self' https://api.github.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    if (secure) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    try {
      const url = new URL(req.url || '/', origin);
      if (url.pathname.startsWith('/api/') || url.pathname === '/auth/callback') { await api(req, res, url); return; }
      if (req.method !== 'GET') throw new Problem(405, 'method_not_allowed');
      const path = url.pathname;
      const isProgram = programs.has(path);
      if (!isProgram && !publicFiles.has(path) && !safeAsset.test(path)) throw new Problem(404, 'not_found');
      const target = join(isProgram ? 'dist' : 'public', path === '/' ? 'index.html' : path.slice(1));
      if (!existsSync(target)) throw new Problem(404, 'not_found');
      res.writeHead(200, { 'Content-Type': mime[extname(target)] || 'application/octet-stream' });
      res.end(path === '/' ? readFileSync(target, 'utf8').replace('<html ', '<html data-version="' + appVersion + '" ') : readFileSync(target));
    } catch (error) {
      if (res.headersSent || res.destroyed) return;
      json(res, { error: error instanceof Problem ? error.code : 'internal_error' }, error instanceof Problem ? error.status : 500);
    }
  });
  server.on('close', () => store.db.close());
  return { server, host, port, origin, store };
}

if (process.argv[1] && import.meta.filename === resolve(process.argv[1])) {
  const { server, host, port, origin } = createTower();
  server.listen(port, host, () => console.log('Agent Tower ' + origin));
}
