import { allRoles, assistant, formats, instagramAliases, roles, type Platform } from '../shared/catalog.js';
import { admin, board, building, cases, connections, dot, home, knowledge, layout, login,
  projectForm, projectView, queue, roleView, runDetails, videoForm, type Session, type State } from './views.js';
import { applyPreferences, e, empty, external, lang, link, page, preference, t } from './widgets.js';

const app = document.querySelector<HTMLDivElement>('#app')!;
const notice = document.querySelector<HTMLDivElement>('#notice')!;
const preview = document.documentElement.dataset.preview === 'true';
const previewState: State = {
  projects: [{
    id: 'demo-bookshop', title: 'کتاب‌فروشی نمونه · Demo bookshop', platform: 'instagram', format: 'reel', stage: 1,
    revision: 1, sections: ['ریلز معرفی یک کتاب‌فروشی خیالی. · Introduce a fictional bookshop.', '', '', '', '', ''],
    approved: false, video: false, folder: 'نمونه · Demo'
  }, {
    id: 'demo-studio', title: 'مصاحبه نمونه · Demo interview', platform: 'youtube', format: 'long', stage: 0,
    revision: 0, sections: ['', '', '', '', '', ''], approved: false, video: false, folder: 'نمونه · Demo'
  }, {
    id: 'demo-meeting', title: 'جلسه نمونه · Demo meeting', platform: 'work', format: 'case', stage: 0,
    revision: 0, sections: ['', '', '', '', '', ''], approved: false, video: false, folder: 'نمونه · Demo'
  }],
  sources: [], runs: [],
  connections: {
    business: false, businessRuns: false, businessError: '', agentUrl: 'https://chatgpt.com/',
    platform: false, platformRuns: false, googleSetup: false, calendar: false, gmail: false, video: false, apiOptions: false, youtube: false
  }
};
let session: Session = { allowed: false, setup: false, setupToken: false };
let state: State | undefined;
let timer = 0;
let version = 0;
const busyActions = new Set<string>();
const messages: Record<string, [string, string]> = {
  invalid_pin: ['رمز معتبر نیست.','The PIN is incorrect.'],
  pin_format: ['رمز باید عددی و ۸ تا ۱۶ رقمی باشد.','Use an 8–16 digit numeric PIN.'],
  try_later: ['تلاش‌های ورود زیاد بود. کمی بعد دوباره امتحان کنید.','Too many attempts. Try again later.'],
  sign_in: ['نشست پایان یافته است. دوباره وارد شوید.','Your session expired. Sign in again.'],
  stale_project: ['پرونده تغییر کرده است. صفحه را به‌روز کنید.','The case changed. Reload its latest version.'],
  stale_source: ['منبع تغییر کرده است. صفحه را به‌روز کنید.','The source changed. Reload its latest version.'],
  stale_run: ['خروجی تغییر کرده است. صفحه را به‌روز کنید.','The result changed. Reload its latest version.'],
  service_unreachable: ['سرویس پاسخ نداد.','The service could not be reached.'],
  insufficient_workspace_credits: ['اعتبار فضای کاری کافی نیست.','The workspace has insufficient credits.'],
  clip_failed: ['برش انجام نشد. فایل و بازهٔ زمانی را بررسی کنید.','Trimming failed. Check the video file and time range.'],
  clip_range: ['بازهٔ اعتبار برش حداکثر ۱۲۰ ثانیه است.','Choose a valid clip of up to 120 seconds.'],
  file_too_large: ['حجم فایل بیش از حد مجاز است.','The file exceeds the size limit.'],
  required: ['فیلدهای الزامی را کامل کنید.','Fill in the required fields.'],
  google_authorization_failed: ['مجوز Google معتبر نیست.','Google authorization failed.'],
  google_read_failed: ['گوگل داده را برنگرداند.','Google did not return the requested data.']
};
function notify(message: string, error = false) {
  clearTimeout(timer);
  notice.textContent = message;
  notice.hidden = false;
  notice.classList.toggle('error', error);
  timer = window.setTimeout(() => { notice.hidden = true; }, error ? 8500 : 4000);
}
function fail(error: unknown) {
  const code = error instanceof Error ? error.message : '';
  const message = messages[code];
  notify(message ? t(...message) : t('عملیات انجام نشد.', 'The operation failed.') +
    (code && /^[a-z_]+$/.test(code) ? ' (' + code + ')' : ''), true);
}
async function request<T>(path: string, payload?: unknown, method = 'POST'): Promise<T> {
  if (preview) throw new Error('preview_only');
  const response = await fetch(path, payload === undefined ? {} : {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
  });
  const data = await response.json();
  if (!response.ok) {
    if (data.error === 'sign_in') {
      session = await request<Session>('/api/session');
      state = undefined;
      render();
    }
    throw new Error(data.error);
  }
  return data as T;
}
async function load() {
  const current = ++version;
  const fresh = await request<State>('/api/state');
  if (current === version) state = fresh;
}
const route = () => (location.hash.slice(1) || 'home').split('/');
const platform = (value: string | undefined): Platform => Object.hasOwn(formats, value || '') ? value as Platform : 'instagram';
function content(key: string, id: string, scope: string, selected: string) {
  const data = state!;
  if (key === 'home') return home(data);
  if (key === 'instagram' || key === 'youtube' || key === 'work' || key === 'agents') {
    const scope = key === 'agents' ? 'work' : key;
    if (id) {
      const role = scope === 'instagram' ? roles[instagramAliases.indexOf(id.replace(/^ig-/, ''))] :
        allRoles.find(role => role.id === (scope === 'work' ? 'work-' + id : id));
      if (role) return roleView(data, role, scope, '', '');
    }
    return building(scope);
  }
  if (key === 'new') return projectForm(platform(id));
  if (key === 'board') return board(data.projects, id ? platform(id) : '');
  if (key === 'cases') return cases(data.projects);
  if (key === 'knowledge') return knowledge(data, id);
  if (key === 'connections') return connections(data, id === 'google-error');
  if (key === 'admin') return admin(data);
  if (key === 'dot') return dot(data);
  if (key === 'queue') return queue(data);
  if (key === 'assistant') return roleView(data, assistant, '', id, scope);
  if (key === 'role') {
    const role = allRoles.find(item => item.id === id);
    if (role) return roleView(data, role, scope, selected, '');
  }
  if (key === 'project') {
    const project = data.projects.find(item => item.id === id);
    if (project) return projectView(project, data);
  }
  if (key === 'run') {
    const run = data.runs.find(item => item.id === id);
    if (run) return page(t('نتیجهٔ درخواست','Request result'), '', link('queue', t('صف فرمانده','Commander queue')) +
      link('project/' + run.project, t('پرونده','Case'))) + runDetails(run, data);
  }
  if (key === 'video') {
    const projects = data.projects.filter(project => project.platform !== 'work');
    const selectedProject = projects.find(project => project.id === id);
    return page(t('برش ویدیو','Video trimming'), t('پروندهٔ مقصد را انتخاب کنید.','Choose the destination case.'),
      link('new/instagram', t('پروندهٔ تازه','New case'))) + (selectedProject ? videoForm(selectedProject, data.connections.video) :
      projects.length ? '<div class="actions">' + projects.map(project => link('video/' + project.id, project.title)).join('') + '</div>' :
      empty(t('برای شروع یک پروندهٔ تولید بسازید.', 'Create a production case first.')));
  }
  return page(t('صفحه پیدا نشد','Page not found'), '', link('home', t('بازگشت به خانه','Back to overview')));
}
function render(restoreFocus?: string) {
  applyPreferences();
  if (!session.allowed || !state) app.innerHTML = login(session);
  else {
    const [key, id, scope, selected] = route();
    const section = key === 'role' ? scope : key === 'project' ? 'cases' : key === 'run' ? 'queue' : key;
    app.innerHTML = layout(section, content(key, id, scope, selected), preview);
    if (preview) {
      for (const control of app.querySelectorAll<HTMLInputElement | HTMLButtonElement>('form input, form textarea, form select, form button, [data-action="logout"]'))
        control.disabled = true;
    }
  }
  if (restoreFocus) Array.from(app.querySelectorAll<HTMLButtonElement>('button[data-action="' + restoreFocus + '"]'))
    .find(element => element.getClientRects().length)?.focus();
}
function go(path: string) {
  if (location.hash === '#' + path) render();
  else location.hash = path;
}
async function refresh(next?: string) {
  await load();
  if (next) go(next);
  else render();
}
async function submit(form: HTMLFormElement, submitter: HTMLElement | null) {
  const payload = Object.fromEntries(new FormData(form, submitter));
  const key = form.dataset.id || '';
  const revision = Number(form.dataset.revision || 0);
  switch (form.dataset.form) {
    case 'login':
      await request('/api/session', payload);
      session = await request('/api/session');
      await refresh();
      break;
    case 'project': {
      const project = await request<{ id: string }>('/api/projects', payload);
      await refresh('project/' + project.id);
      break;
    }
    case 'stage':
      await request('/api/projects/' + key + '/stage', { revision, content: payload.content, advance: payload.advance === 'yes' });
      await refresh();
      break;
    case 'source':
      delete payload['source-file'];
      await request('/api/sources', { ...payload, id: key, version: revision });
      await refresh('knowledge');
      break;
    case 'pin':
      await request('/api/pin', payload);
      form.reset();
      break;
    case 'credentials':
      await request('/api/credentials', payload);
      await refresh();
      break;
    case 'result': {
      const run = state?.runs.find(item => item.id === key);
      const project = state?.projects.find(item => item.id === run?.project);
      const addToStage = payload.intent === 'stage';
      await request('/api/runs/' + key + '/result', { revision, result: payload.result, addToStage, stageRevision: project?.revision });
      await refresh(addToStage && project ? 'project/' + project.id : undefined);
      break;
    }
    case 'run': {
      const { project, mode, ...fields } = payload;
      const isLive = mode !== 'draft';
      if (isLive && !window.confirm(t('این ورودی و منابع مجاز به سرویس انتخابی ارسال می‌شوند و ممکن است از اعتبار شما مصرف شود. ارسال شود؟',
        'This sends the request and approved sources to the selected provider and may consume credits. Send it?'))) return false;
      const fingerprint = JSON.stringify({ project, mode, fields, lang });
      if (form.dataset.fingerprint !== fingerprint) {
        form.dataset.fingerprint = fingerprint;
        form.dataset.runKey = crypto.randomUUID();
      }
      const run = await request<{ id: string }>('/api/runs', { key: form.dataset.runKey, project, role: key, mode, fields, lang, confirm: isLive });
      await refresh('run/' + run.id);
      break;
    }
    case 'video': {
      const video = payload.video;
      if (!(video instanceof File) || video.size > 150 * 1024 * 1024) throw new Error('file_too_large');
      const params = new URLSearchParams({ start: String(payload.start), end: String(payload.end) });
      const response = await fetch('/api/projects/' + key + '/video?' + params, {
        method: 'POST', body: video, headers: { 'Content-Type': video.type }
      });
      if (!response.ok) throw new Error((await response.json()).error);
      await refresh();
      break;
    }
  }
  return true;
}
app.addEventListener('submit', event => {
  event.preventDefault();
  if (preview) return;
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || form.dataset.busy === 'true') return;
  form.dataset.busy = 'true';
  const buttons = Array.from(form.querySelectorAll<HTMLButtonElement>('button:not([type="button"])'));
  const promise = submit(form, (event as SubmitEvent).submitter as HTMLElement | null);
  buttons.forEach(button => { button.disabled = true; });
  void promise.then(saved => { if (saved && form.dataset.form !== 'login') notify(t('ذخیره شد.','Saved.')); }).catch(fail).finally(() => {
    form.dataset.busy = 'false';
    buttons.forEach(button => { button.disabled = false; });
  });
});
app.addEventListener('change', event => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || input.name !== 'source-file' || !input.files?.length || !input.form) return;
  const form = input.form;
  const file = input.files[0];
  if (file.size > 120_000) { fail(new Error('file_too_large')); input.value = ''; return; }
  void file.text().then(text => {
    const target = form.elements.namedItem('text') as HTMLTextAreaElement;
    const origin = form.elements.namedItem('origin') as HTMLInputElement;
    const title = form.elements.namedItem('title') as HTMLInputElement;
    target.value = text;
    origin.value ||= file.name;
    title.value ||= file.name.replace(/\.[^.]+$/, '');
  }).catch(fail);
});
app.addEventListener('input', event => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || input.id !== 'role-search') return;
  const query = input.value.trim().toLocaleLowerCase();
  for (const card of app.querySelectorAll<HTMLElement>('[data-role-search]')) {
    card.hidden = !(card.dataset.roleSearch || '').toLocaleLowerCase().includes(query);
  }
  for (const group of app.querySelectorAll<HTMLElement>('.map-row')) {
    group.hidden = !group.querySelector('[data-role-search]:not([hidden])');
  }
});
async function copy(value: string) {
  await navigator.clipboard.writeText(value);
  notify(t('دستور کپی شد.','Prompt copied.'));
}
const googleLink = (value: string) => {
  try { const url = new URL(value); return ['https://meet.google.com', 'https://www.youtube.com'].includes(url.origin) ? url.href : ''; }
  catch { return ''; }
};
async function handle(name: string, value: string, target: HTMLButtonElement) {
  if (name === 'language' || name === 'theme') {
    preference(name);
    render(name);
    return;
  }
  if (name === 'menu') {
    const open = app.querySelector('.shell')?.classList.toggle('menu-open');
    target.setAttribute('aria-expanded', String(open));
    return;
  }
  if (preview || !state) return;
  if (name === 'logout') {
    await request('/api/logout', {});
    state = undefined;
    session = await request('/api/session');
    render();
    return;
  }
  if (name === 'copy') {
    const run = state.runs.find(item => item.id === value);
    if (run) await copy(run.prompt);
    return;
  }
  if (name === 'reopen') {
    const [id, stage] = value.split('/');
    const project = state.projects.find(item => item.id === id);
    if (!project) return;
    if (project.approved && !window.confirm(t('تأیید بسته برداشته شود؟','Remove approval from this package?'))) return;
    await request('/api/projects/' + id + '/reopen', { stage: Number(stage), revision: project.revision });
  } else if (name === 'source-approve' || name === 'source-delete') {
    const source = state.sources.find(item => item.id === value);
    if (!source) return;
    if (name === 'source-delete' && !window.confirm(t('این منبع حذف شود؟','Delete this source?'))) return;
    await request('/api/sources/' + value, { approved: !source.approved, version: source.version }, name === 'source-delete' ? 'DELETE' : 'PATCH');
  } else if (name === 'poll' || name === 'retry') {
    if (name === 'retry' && !window.confirm(t('همان درخواست دوباره بررسی شود؟','Retry the same request?'))) return;
    await request('/api/runs/' + value + '/' + name, { confirm: name === 'retry' });
  } else if (name === 'google') {
    const data = await request<{ url: string }>('/api/google/connect', { scope: value });
    location.assign(data.url);
    return;
  } else if (name === 'google-disconnect') {
    await request('/api/google/disconnect', {});
  } else if (name === 'google-read') {
    const rows = await request<{ title: string; detail: string; url: string }[]>('/api/google/' + value);
    const element = document.querySelector('#google-' + value);
    if (element) element.innerHTML = rows.map(item => {
      const url = googleLink(item.url);
      return '<div class="google-result"><strong>' + e(item.title) + '</strong><small>' + e(item.detail) + '</small>' +
        (url ? external(url, value === 'youtube' ? t('بازکردن کانال','Open channel') : t('بازکردن Meet','Open Meet')) : '') + '</div>';
    }).join('') || empty(t('موردی پیدا نشد.','No items found.'));
    return;
  } else return;
  await refresh();
}
app.addEventListener('click', event => {
  if (!(event.target instanceof Element)) return;
  if (event.target.closest('.skip')) {
    event.preventDefault();
    document.querySelector<HTMLElement>('main')?.focus();
    return;
  }
  const target = event.target.closest<HTMLButtonElement>('button[data-action]');
  if (!target?.dataset.action) return;
  const { action, value = '' } = target.dataset;
  const key = action + value;
  if (busyActions.has(key)) return;
  busyActions.add(key);
  void handle(action, value, target).catch(fail).finally(() => busyActions.delete(key));
});
window.addEventListener('hashchange', () => {
  if (location.hash === '#content') return;
  render();
  window.scrollTo(0, 0);
  document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true });
});
applyPreferences();
void (async () => {
  if (preview) {
    session.allowed = true;
    state = previewState;
    render();
    return;
  }
  session = await request('/api/session');
  if (session.allowed) await load();
  render();
})().catch(error => { render(); fail(error); });
