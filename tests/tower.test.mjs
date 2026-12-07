import assert from 'node:assert/strict';
import { once } from 'node:events';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { setTimeout } from 'node:timers/promises';
import { test } from 'node:test';
import { createTower } from '../dist/server/main.js';
import { allRoles, assistant, formats, roles, stages, templates } from '../dist/shared/catalog.js';
import { rolePrompt } from '../dist/server/workflow.js';

const clientFetch = globalThis.fetch;
const demoPin = '73910428';

async function boot(t, config = {}) {
  const directory = mkdtempSync(join(tmpdir(), 'tower-test-'));
  const listener = (await import('node:net')).createServer();
  listener.listen(0, '127.0.0.1');
  await once(listener, 'listening');
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  const origin = 'http://127.0.0.1:' + port;
  const tower = createTower({ TOWER_DATA_DIR: directory, TOWER_ORIGIN: origin, ...config });
  tower.server.listen(port, '127.0.0.1');
  await once(tower.server, 'listening');
  t.after(async () => {
    await new Promise(resolve => tower.server.close(resolve));
    rmSync(directory, { recursive: true, force: true });
  });
  let cookie = '';
  const send = async (path, payload, options = {}) => {
    const response = await clientFetch(origin + path, {
      method: options.method || (payload === undefined ? 'GET' : 'POST'),
      redirect: options.redirect || 'follow',
      headers: {
        Origin: options.origin || origin,
        ...(options.anonymous ? {} : { Cookie: cookie }),
        ...(payload !== undefined ? { 'Content-Type': options.type || 'application/json' } : {})
      },
      body: options.type ? payload : payload === undefined ? undefined : JSON.stringify(payload)
    });
    if (!options.anonymous && response.headers.has('set-cookie')) cookie = response.headers.get('set-cookie').split(';')[0];
    const data = response.headers.get('content-type')?.includes('json') ? await response.json() : Buffer.from(await response.arrayBuffer());
    return { status: response.status, headers: response.headers, data };
  };
  return { send, tower, directory, cookie: () => cookie };
}

test('local ChatGPT consent is bound to the owner and streams a confirmed run', async t => {
  const { send, tower } = await boot(t);
  const client = 'oaiapp_test';
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const key = { ...await exportJWK(publicKey), kid: 'tower-test', alg: 'RS256', use: 'sig' };
  const auth = 'https://auth.openai.com';
  let signIn;
  let sent = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const href = String(url);
    if (href === auth + '/.well-known/jwks.json') return Response.json({ keys: [key] });
    if (href === auth + '/api/accounts/oauth/token') {
      assert.equal(options.body.get('client_id'), client);
      assert.equal(options.body.get('redirect_uri'), signIn.searchParams.get('redirect_uri'));
      const jwt = await new SignJWT({ email: 'owner@example.invalid', nonce: signIn.searchParams.get('nonce') })
        .setProtectedHeader({ alg: 'RS256', kid: key.kid }).setSubject('test-owner').setIssuer(auth)
        .setAudience(client).setIssuedAt().setExpirationTime('5m').sign(privateKey);
      return Response.json({ id_token: jwt, access_token: 'synthetic-access', refresh_token: 'synthetic-refresh',
        expires_in: 3600, token_type: 'Bearer', scope: signIn.searchParams.get('scope') });
    }
    if (href === 'https://api.openai.com/v1/models') return Response.json({ models: [
      { slug: 'example-model', display_name: 'Example model', visibility: 'list' },
      { slug: 'hidden', visibility: 'hidden' }
    ] });
    if (href === 'https://api.openai.com/v1/responses') {
      sent++;
      assert.equal(options.headers.Authorization, 'Bearer synthetic-access');
      const { store, stream, model, input } = JSON.parse(options.body);
      assert.equal(store, false);
      assert.equal(stream, true);
      assert.equal(model, 'example-model');
      assert.match(input[0].content, /Synthetic/);
      return new Response('data: {"type":"response.output_text.delta","delta":"Synthetic output"}\n\ndata: {"type":"response.completed"}\n\n');
    }
    throw new Error('Unexpected request: ' + href);
  });
  assert.equal((await send('/api/chatgpt/connect', {})).status, 401);
  await send('/api/session', { pin: demoPin });
  signIn = new URL((await send('/api/chatgpt/connect', {})).data.url);
  assert.equal(signIn.origin, auth);
  assert.equal(signIn.searchParams.get('client_id'), 'dynamic_agent_client');
  assert.match(signIn.searchParams.get('ext_agent_host_id'), /^urn:uuid:/);
  const state = signIn.searchParams.get('state');
  const callback = '/auth/callback?code=demo&client_id=' + client + '&state=';
  assert.equal((await send(callback + 'wrong', undefined, { redirect: 'manual' })).headers.get('location'), '/#connections/chatgpt_invalid_state');
  assert.equal((await send(callback + state, undefined, { redirect: 'manual' })).headers.get('location'), '/#connections');
  assert.equal((await send(callback + state, undefined, { redirect: 'manual' })).headers.get('location'), '/#connections/chatgpt_invalid_state');
  assert.ok(!tower.store.get('chatgpt_accounts').includes('synthetic-access'));
  const connection = await send('/api/state');
  assert.equal(connection.data.connections.chatgpt.active, client);
  assert.ok(!JSON.stringify(connection.data).includes('synthetic-access'));
  assert.deepEqual((await send('/api/chatgpt/models')).data, [{ slug: 'example-model', name: 'Example model' }]);
  const project = await createCase(send);
  const role = roles[0];
  const run = { project: project.id, role: role.id, mode: 'chatgpt', key: randomUUID(), lang: 'en',
    fields: Object.fromEntries(role.fields.map(field => [field, 'Synthetic ' + field])) };
  assert.equal((await send('/api/runs', run)).status, 400);
  assert.equal((await send('/api/runs', { ...run, confirm: true })).status, 201);
  assert.equal((await send('/api/runs', { ...run, confirm: true })).status, 200);
  for (let i = 0; tower.store.run(run.key)?.status === 'running' && i < 25; i++) await setTimeout(20);
  assert.equal(tower.store.run(run.key)?.result, 'Synthetic output');
  assert.equal(tower.store.run(run.key)?.status, 'succeeded');
  assert.equal(sent, 1);
});
async function createCase(send, platform = 'instagram', format = 'reel', title = 'Demo case') {
  const result = await send('/api/projects', { platform, format, title, brief: 'Synthetic brief' });
  assert.equal(result.status, 201);
  return result.data;
}
for (const role of allRoles) {
  test('role contract: ' + role.id, () => {
    const project = { id: 'a', title: 'Demo case', sections: ['Demo brief'] };
    const fields = Object.fromEntries(role.fields.map(field => [field, 'Synthetic ' + field]));
    const result = rolePrompt(role, project, fields, [], 'en');
    assert.ok(result.prompt.includes(role.output[1]));
    if (templates[role.id]) assert.ok(result.draft.includes(templates[role.id][1].split('|')[0]));
    assert.ok(result.prompt.includes('Perform no external actions'));
    const missing = { ...fields };
    delete missing[role.fields[0]];
    assert.throws(() => rolePrompt(role, project, missing, [], 'fa'), { message: 'required' });
  });
}
test('Instagram contains seven groups of three distinct roles and a separate assistant', () => {
  assert.equal(roles.length, 21);
  assert.equal(new Set(roles.map(role => role.id)).size, 21);
  assert.equal(new Set(allRoles.map(role => role.id)).size, allRoles.length);
  assert.deepEqual(Array.from({ length: 7 }, (_, index) => roles.filter(role => role.group === index).length), [3,3,3,3,3,3,3]);
  assert.ok(!roles.some(role => role.id === assistant.id));
});
test('owner PIN, session protection, origin checks, and persistent lockout', async t => {
  const { send, tower } = await boot(t);
  assert.equal((await send('/api/state')).status, 401);
  assert.equal((await send('/api/session', { pin: demoPin }, { origin: 'https://example.invalid' })).status, 403);
  assert.equal((await send('/api/session', { pin: '123' })).status, 400);
  const login = await send('/api/session', { pin: demoPin });
  assert.equal(login.status, 200);
  assert.match(login.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/);
  assert.notEqual(tower.store.get('pin'), demoPin);
  assert.equal((await send('/api/state', undefined, { anonymous: true })).status, 401);
  assert.equal((await send('/api/logout', {})).status, 200);
  for (let count = 0; count < 5; count++) assert.equal((await send('/api/session', { pin: '98763421' })).status, 401);
  assert.equal((await send('/api/session', { pin: demoPin })).status, 429);
});
test('all six formats cross every production stage and require owner approval before export', async t => {
  const { send } = await boot(t);
  await send('/api/session', { pin: demoPin });
  for (const platform of ['instagram', 'youtube']) {
    for (const format of Object.keys(formats[platform])) {
      const project = await createCase(send, platform, format);
      const base = '/api/projects/' + project.id;
      assert.equal((await send(base + '/markdown')).status, 409);
      assert.equal((await send(base + '/video')).status, 404);
      assert.equal((await send(base + '/stage', { revision: 1, content: 'Stale', advance: true })).status, 409);
      for (let index = 0; index < stages.length; index++) {
        const result = await send(base + '/stage', { revision: index, content: 'Demo stage ' + index, advance: true });
        assert.equal(result.status, 200);
        assert.equal(result.data.approved, index === stages.length - 1);
      }
      const exported = await send(base + '/markdown?lang=en');
      assert.equal(exported.status, 200);
      assert.match(exported.data.toString(), /## Approval\n\nDemo stage 5/);
      assert.equal((await send(base + '/reopen', { stage: 3, revision: 6 })).status, 200);
      assert.equal((await send(base + '/markdown')).status, 409);
    }
  }
});
test('only approved sources within the case and role reach its prompt and local assistant', async t => {
  const { send } = await boot(t);
  await send('/api/session', { pin: demoPin });
  const first = await createCase(send);
  const second = await createCase(send);
  async function source(project, title, approved, audience = 'all') {
    const item = (await send('/api/sources', {
      category: 'brand', project, title, origin: 'demo.md', text: 'Bookshop tone policy for the umbrella sample', audience
    })).data;
    if (approved) await send('/api/sources/' + item.id, { approved: true, version: item.version }, { method: 'PATCH' });
    return item;
  }
  const allowed = await source(first.id, 'Scoped allowed', true);
  await source(second.id, 'Second case only', true);
  await source(first.id, 'Unapproved only', false);
  await source(first.id, 'Specific role only', true, 'copywriter');
  const request = { key: randomUUID(), project: first.id, role: 'assistant', mode: 'draft', fields: { subject: 'Bookshop tone' }, lang: 'en' };
  const result = (await send('/api/runs', request)).data;
  assert.match(result.prompt, /Scoped allowed/);
  assert.match(result.result, /Bookshop tone policy/);
  assert.doesNotMatch(result.prompt, /Second case only|Unapproved only|Specific role only/);
  assert.equal((await send('/api/runs', request)).data.id, result.id);
  assert.equal((await send('/api/runs', { ...request, project: second.id })).status, 409);
  assert.equal((await send('/api/runs/' + result.id + '/result', { result: 'Edited answer', revision: 0 })).data.result, 'Edited answer');
  assert.equal((await send('/api/sources/' + allowed.id, { version: 2 }, { method: 'DELETE' })).status, 200);
  assert.doesNotMatch((await send('/api/runs', { ...request, key: randomUUID() })).data.prompt, /Scoped allowed/);
});
async function waitForRun(send, key, status) {
  for (let index = 0; index < 40; index++) {
    const run = (await send('/api/state')).data.runs.find(item => item.id === key);
    if (run?.status === status) return run;
    await setTimeout(25);
  }
  assert.fail('Run did not reach ' + status);
}
test('Business dispatch records credit failure, keeps the previous result and prevents double sends', async t => {
  let calls = 0;
  let response = 'credit';
  const fake = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.match(url, /^https:\/\/api\.chatgpt\.com\/v1\/workspace_agents\/agtch_demo\//);
    assert.equal(options.redirect, 'error');
    if (url.endsWith('/trigger')) {
      calls++;
      assert.ok(options.headers['Idempotency-Key']);
      if (response === 'credit') return Response.json({ error: { code: 'insufficient_workspace_credits' } }, { status: 409 });
      return Response.json({ agent_trigger_run_id: 'apirun_demo', conversation_url: 'https://chatgpt.com/c/demo' }, { status: 202 });
    }
    return Response.json({ status: 'completed', conversation_url: 'https://chatgpt.com/c/demo' });
  });
  const { send } = await boot(t, {
    TOWER_BUSINESS_TOKEN: 'synthetic-credential', TOWER_BUSINESS_TRIGGER_ID: 'agtch_demo', TOWER_BUSINESS_RUNS_ENABLED: 'true'
  });
  await send('/api/session', { pin: demoPin });
  const project = await createCase(send);
  const base = { project: project.id, role: 'assistant', fields: { subject: 'Synthetic harmless example' }, lang: 'en', confirm: true };
  const first = (await send('/api/runs', { ...base, key: randomUUID(), mode: 'draft' })).data;
  await send('/api/runs/' + first.id + '/result', { revision: 0, result: 'Previously reviewed' });
  const key = randomUUID();
  await Promise.all([send('/api/runs', { ...base, key, mode: 'business' }), send('/api/runs', { ...base, key, mode: 'business' })]);
  const failed = await waitForRun(send, key, 'failed');
  assert.equal(calls, 1);
  assert.equal(failed.error, 'insufficient_workspace_credits');
  assert.equal(failed.result, 'Previously reviewed');
  assert.equal((await send('/api/runs/' + key + '/retry', { confirm: true })).status, 409);
  response = 'accepted';
  const acceptedKey = randomUUID();
  await send('/api/runs', { ...base, key: acceptedKey, mode: 'business' });
  const queued = await waitForRun(send, acceptedKey, 'queued');
  assert.equal(queued.url, 'https://chatgpt.com/c/demo');
  assert.equal(queued.result, 'Previously reviewed');
  assert.equal((await send('/api/runs/' + acceptedKey + '/poll', {})).data.status, 'succeeded');
  assert.equal(calls, 2);
  assert.equal(fake.mock.callCount(), 3);
});
test('Platform credentials are encrypted, redacted, owner-gated, and disabled by default', async t => {
  const { send, tower } = await boot(t);
  await send('/api/session', { pin: demoPin });
  const syntheticKey = 'sk-' + 'z'.repeat(24);
  const payload = { pin: demoPin, key: syntheticKey, model: 'test-model' };
  assert.equal((await send('/api/credentials', payload, { anonymous: true })).status, 401);
  assert.equal((await send('/api/credentials', payload)).status, 200);
  const status = (await send('/api/state')).data;
  assert.equal(status.connections.platform, true);
  assert.equal(status.connections.platformRuns, false);
  assert.ok(!JSON.stringify(status).includes(syntheticKey));
  assert.ok(!tower.store.get('platform_key').includes(syntheticKey));
});
test('the owner can set a manual ChatGPT link while API options remain off', async t => {
  const provider = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('A default installation should never call a provider');
  });
  const { send } = await boot(t);
  await send('/api/session', { pin: demoPin });
  const base = { service: 'agent-link', pin: demoPin };
  assert.equal((await send('/api/credentials', { ...base, agentUrl: 'https://example.invalid/' })).status, 400);
  assert.equal((await send('/api/credentials', {
    ...base, pin: '12345678', agentUrl: 'https://chatgpt.com/g/example'
  })).status, 401);
  assert.equal((await send('/api/credentials', { ...base, agentUrl: 'https://chatgpt.com/g/example' })).status, 200);
  const { connections } = (await send('/api/state')).data;
  assert.equal(connections.agentUrl, 'https://chatgpt.com/g/example');
  assert.equal(connections.apiOptions, false);
  assert.equal(connections.businessRuns, false);
  assert.equal(connections.platformRuns, false);
  const project = await createCase(send);
  const run = { project: project.id, role: 'assistant', fields: { subject: 'Synthetic example' }, confirm: true };
  for (const mode of ['business', 'platform']) {
    const rejected = await send('/api/runs', { ...run, key: randomUUID(), mode });
    assert.equal(rejected.status, 409);
    assert.equal(rejected.data.error, mode + '_disabled');
  }
  const draft = await send('/api/runs', { ...run, key: randomUUID(), mode: 'draft' });
  assert.equal(draft.status, 201);
  assert.equal(draft.data.status, 'ready');
  assert.equal(provider.mock.callCount(), 0);
});
test('Google OAuth verifies state and only reads authorized Calendar, Gmail and YouTube data', async t => {
  const calendar = 'https://www.googleapis.com/auth/calendar.events.readonly';
  const gmail = 'https://www.googleapis.com/auth/gmail.readonly';
  const youtube = 'https://www.googleapis.com/auth/youtube.readonly';
  const refresh = 'synthetic-google-refresh';
  let grant = calendar;
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls++;
    assert.equal(options.redirect, 'error');
    if (url === 'https://oauth2.googleapis.com/token') {
      if (options.body.get('grant_type') === 'authorization_code') {
        assert.ok(options.body.get('code_verifier').length >= 43);
        return Response.json({ access_token: 'synthetic-access', refresh_token: refresh, scope: grant });
      }
      assert.equal(options.body.get('refresh_token'), refresh);
      return Response.json({ access_token: 'synthetic-access' });
    }
    if (url === 'https://oauth2.googleapis.com/revoke') return new Response(null, { status: 200 });
    assert.equal(options.headers.Authorization, 'Bearer synthetic-access');
    assert.equal(options.method, undefined);
    if (url.includes('/youtube/v3/channels?')) {
      assert.equal(new URL(url).searchParams.get('mine'), 'true');
      return Response.json({ items: [{ id: 'UCdemo', snippet: { title: 'Demo channel', customUrl: '@demo' } }] });
    }
    if (url.includes('/calendar/v3/')) return Response.json({ items: [{ summary: 'Demo event', hangoutLink: 'https://meet.google.com/demo' }] });
    if (url.includes('/messages/demo?')) return Response.json({ payload: { headers: [{ name: 'Subject', value: 'Demo mail' }] } });
    assert.match(url, /^https:\/\/gmail\.googleapis\.com\//);
    return Response.json({ messages: [{ id: 'demo' }] });
  });
  const { send, tower } = await boot(t, { GOOGLE_CLIENT_ID: 'synthetic-client', GOOGLE_CLIENT_SECRET: 'synthetic-client-secret' });
  await send('/api/session', { pin: demoPin });
  assert.equal((await send('/api/google/calendar')).status, 409);
  const start = new URL((await send('/api/google/connect', { scope: 'calendar' })).data.url);
  assert.equal(start.searchParams.get('scope'), calendar);
  assert.equal(start.searchParams.get('code_challenge_method'), 'S256');
  await send('/api/google/callback?state=incorrect&code=code');
  assert.equal(calls, 0);
  const usable = new URL((await send('/api/google/connect', { scope: 'calendar' })).data.url).searchParams.get('state');
  await send('/api/google/callback?state=' + usable + '&code=code');
  assert.equal((await send('/api/google/calendar')).data[0].title, 'Demo event');
  assert.equal((await send('/api/google/gmail')).status, 409);
  grant = calendar + ' ' + gmail;
  const incremental = new URL((await send('/api/google/connect', { scope: 'gmail' })).data.url);
  assert.equal(incremental.searchParams.get('scope'), gmail);
  await send('/api/google/callback?state=' + incremental.searchParams.get('state') + '&code=code');
  assert.equal((await send('/api/google/gmail')).data[0].title, 'Demo mail');
  assert.equal((await send('/api/google/youtube')).status, 409);
  grant += ' ' + youtube;
  const channelGrant = new URL((await send('/api/google/connect', { scope: 'youtube' })).data.url);
  assert.equal(channelGrant.searchParams.get('scope'), youtube);
  await send('/api/google/callback?state=' + channelGrant.searchParams.get('state') + '&code=code');
  assert.equal((await send('/api/google/youtube')).data[0].url, 'https://www.youtube.com/channel/UCdemo');
  assert.ok(!tower.store.get('google').includes(refresh));
  await send('/api/google/disconnect', {});
  assert.equal((await send('/api/google/calendar')).status, 409);
});
test('video download exists only after a real private MP4 has been created', async t => {
  const { send, directory } = await boot(t);
  await send('/api/session', { pin: demoPin });
  const project = await createCase(send);
  const base = '/api/projects/' + project.id + '/video';
  if (!(await send('/api/state')).data.connections.video) return t.skip('FFmpeg is unavailable');
  assert.equal((await send(base)).status, 404);
  const input = join(directory, 'synthetic.mp4');
  execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=forestgreen:s=640x360:r=25',
    '-t', '2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', input], { windowsHide: true });
  assert.equal((await send(base + '?start=0.1&end=1.5', readFileSync(input), { type: 'video/mp4' })).status, 200);
  assert.equal((await send(base, undefined, { anonymous: true })).status, 401);
  const video = await send(base);
  assert.equal(video.headers.get('content-type'), 'video/mp4');
  assert.equal(video.data.subarray(4, 8).toString(), 'ftyp');
});
