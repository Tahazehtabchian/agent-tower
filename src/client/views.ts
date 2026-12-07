import { allRoles, categories, formats, groups, inputs, roles, stages, statuses, workCatalog, youtubeCatalog,
  type Bilingual, type ConnectionState, type Project, type Role, type Run, type Source, type Platform } from '../shared/catalog.js';
import { action, area, arrow, button, e, empty, external, field, formatLabel, icon, l, lang, link, number,
  page, panel, select, t, tidyTime, tools } from './widgets.js';

export interface State { projects: Project[]; sources: Source[]; runs: Run[]; connections: ConnectionState }
export interface Session { allowed: boolean; setup: boolean; setupToken: boolean }
type NavItem = [string, Bilingual, string];
export const buildings: [Platform, Bilingual, Bilingual][] = [
  ['work', ['ساختمان ایجنت‌های کاری','Work agent building'], ['پروندهٔ مشتری، جلسه و پیش‌نویس‌های کاری','Client cases, meetings and editable work drafts']],
  ['instagram', ['استودیوی اینستاگرام','Instagram studio'], ['ریلز، کاروسل، استوری و پست','Reels, carousels, Stories and posts']],
  ['youtube', ['استودیوی یوتیوب','YouTube studio'], ['از سناریو تا بازبینی ویدیوی بلند و شورت','Scripts and review for long videos and Shorts']]
];
const navigation: [Bilingual, NavItem[]][] = [
  [['',''], [['home',['نمای کلی','Overview'],'home']]],
  [['ساختمان‌ها','Buildings'], buildings.map(([id, title]) => [id, title, id])],
  [['ابزارهای کاری','Tools'], [
    ['board',['تابلوی تولید','Production board'],'board'], ['cases',['پرونده‌های مشترک','Shared cases'],'folder'],
    ['queue',['صف فرمانده','Commander queue'],'queue'], ['assistant',['دستیار هوشمند','AI assistant'],'sparkle'],
    ['video',['برش ویدیو','Video trimming'],'video']
  ]],
  [['مدیریت','Manage'], [
    ['knowledge',['پایگاه دانش','Knowledge base'],'knowledge'], ['connections',['اتصال‌ها','Connections'],'plug'], ['admin',['پنل مالک','Owner panel'],'admin']
  ]]
];
const brand = () => '<a class="brand" href="#home"><span class="brand-mark">' + icon('tower') + '</span><strong>' +
  t('برج ایجنت‌ها','Agent Tower') + '</strong></a>';
export function layout(route: string, content: string, preview = false) {
  const nav = navigation.map(([title, items]) => '<div class="nav-group">' + (l(title) ? '<p>' + l(title) + '</p>' : '') +
    items.map(([id, label, symbol]) => '<a class="nav-item" href="#' + id + '"' + (route === id ? ' aria-current="page"' : '') + '>' +
      icon(symbol) + '<span>' + l(label) + '</span></a>').join('') + '</div>').join('');
  return '<a class="skip" href="#content">' + t('رفتن به محتوا','Skip to content') + '</a><div class="shell"><aside class="sidebar">' +
    '<div class="brand-row">' + brand() + tools() + '</div><nav aria-label="' + t('منوی اصلی','Main navigation') + '">' + nav +
    '</nav><div class="sidebar-foot">' + icon('lock') + (preview ? t('پیش‌نمایش عمومی','Public preview') : t('فضای خصوصی مالک','Private owner workspace')) +
    '</div></aside><div class="workspace' + (route === 'instagram' ? ' map-workspace' : '') + '"><div class="topbar"><button type="button" class="nav-toggle" data-action="menu" aria-expanded="false">' +
    icon('queue') + t('منو','Menu') + '</button><span><i aria-hidden="true"></i>' +
    (preview ? t('پیش‌نمایش عمومی','Public preview') : t('فضای خصوصی','Private workspace')) +
    '</span><a class="release-badge" href="#updates"></a><div>' + tools() + '</div></div><main tabindex="-1" id="content">' +
    (preview ? '<div class="preview-note">' + icon('lock') + '<span>' +
      t('پیش‌نمایش عمومی · داده‌ها نمونه‌اند. ثبت اطلاعات و اتصال حساب در نسخهٔ نصب‌شده انجام می‌شود.',
        'Public preview · Sample data. Saving and account connection are available in the installed app.') +
      '</span><div class="actions">' + link('admin', t('نمای پنل مالک','Owner panel preview')) +
      external('https://github.com/Tahazehtabchian/agent-tower', t('راهنمای نصب','Install guide')) +
      '</div></div>' : '') + content + '</main></div></div>';
}
export function login(session: Session) {
  return '<div class="gate"><section class="gate-card">' + brand() + tools() + '<span class="gate-lock">' + icon('lock') + '</span><h1>' +
    t(session.setup ? 'رمز مالک را بسازید' : 'ورود مالک', session.setup ? 'Create your owner PIN' : 'Owner sign-in') + '</h1><p>' +
    t('رمز عددی ۸ تا ۱۶ رقمی فضای خصوصی برج', 'Enter the 8–16 digit PIN for your private workspace.') + '</p><form data-form="login">' +
    (session.setup && session.setupToken ? field('setupToken', t('توکن راه‌اندازی سرور','Server setup token'), '', 'type="password" required') : '') +
    field('pin', t('رمز عددی','Numeric PIN'), '', 'type="password" inputmode="numeric" autocomplete="' + (session.setup ? 'new-password' : 'current-password') + '" pattern="[0-9]{8,16}" required') +
    button(session.setup ? t('ساخت رمز و ورود','Create PIN and sign in') : t('ورود','Sign in'), true) + '</form></section></div>';
}
export function home(state: State) {
  const cards = buildings.map(([id, title, description]) => '<a class="building" href="#' + id + '"><div class="building-art art-' + id +
    '"><img src="/assets/' + id + '.jpg" alt="" width="600" height="340"><span>' + icon(id) + '</span></div><h3>' + l(title) + '</h3><p>' +
    l(description) + '</p><div class="card-footer"><span>' + (id === 'instagram' ? number(21) + ' ' + t('نقش','roles')
      : id === 'youtube' ? number(youtubeCatalog.length) + ' ' + t('نقش','roles') : number(workCatalog.length) + ' ' + t('نقش کاری','work roles')) +
    '</span>' + arrow() + '</div></a>').join('');
  const pending = state.runs.filter(run => run.status === 'queued' || run.status === 'running').length;
  return '<section class="hero"><div class="hero-copy"><span class="eyebrow">' + icon('tower') +
    t('داشبورد تولید و کار','Production and work dashboard') + '</span><h1>' + t('برج ایجنت‌ها','Agent Tower') + '</h1><p>' +
    t('کارهای مشتری، پرونده‌های پروژه و تولید محتوا را از یک‌جا پیش ببر.', 'Manage client work, project cases and content in one place.') +
    '</p><div class="actions">' + link('cases', t('بازکردن پرونده‌ها','Open project cases'), true) + link('work', t('دیدن ایجنت‌ها','Browse agents')) +
    '</div></div><div class="hero-art"><img src="/assets/city.jpg" alt="" width="1000" height="640"></div></section>' +
    '<div class="section-heading"><h2>' + t('ساختمان‌ها','Buildings') + '</h2><span>' +
    number(3) + ' ' + t('فضای کاری','workspaces') + '</span></div><div class="building-grid">' + cards +
    '</div><div class="dashboard-bottom">' + panel(t('میز کار امروز','Today’s workspace'), '<div class="stats">' +
    [[state.projects.length, t('پرونده','cases')], [pending, t('اجرای فعال','active runs')], [state.sources.filter(s => s.approved).length,
      t('منبع تأییدشده','approved sources')]].map(([count, label]) => '<div><strong>' + number(Number(count)) + '</strong><span>' + label + '</span></div>').join('') +
    '</div>') + panel(t('شروع سریع','Quick start'), '<div class="quick-list">' + [
      ['board', t('تابلوی تولید','Production board')], ['knowledge', t('افزودن راهنمای برند','Add a brand guide')],
      ['connections', t('اتصال ChatGPT و گوگل','ChatGPT and Google connections')]
    ].map(([path, label]) => '<a href="#' + path + '">' + label + arrow() + '</a>').join('') + '</div>') + '</div>';
}
const roleTile = (role: Role, platform: string) => '<a class="role-card" data-role-search="' + e(role.title.join(' ') + ' ' + role.output.join(' ')) +
  '" href="#role/' + role.id + '/' + platform + '"><strong>' +
  l(role.title) + '</strong><span>' + l(role.output) + '</span>' + arrow() + '</a>';
export function building(key: Platform) {
  const [, title, description] = buildings.find(item => item[0] === key)!;
  const links = link('new/' + key, t('پروندهٔ تازه','New case'), true) + link('board/' + key, t('تابلوی تولید','Production board'));
  if (key === 'instagram') return '<article class="blueprint">' + page(l(title), l(description), link('instagram', 'Instagram', true) +
    link('youtube', 'YouTube')) + '<div class="blueprint-body">' +
    '<section class="cost top-cost"><div><small>' + t('برآورد ماهانهٔ استودیو','Monthly studio estimate') + '</small><strong>' +
    t('ثبت نشده','Unrecorded') + '</strong></div></section><div class="map-title"><h2>' +
    t('استودیوی یک‌نفره، تیم ۲۲ نفره','One-person studio, 22 team roles') + '</h2><p>' +
    t('۲۱ نقش استودیو و تصمیم نهایی با مالک','21 studio roles with final decisions made by the owner') + '</p></div>' +
    '<div class="role-grid map-inputs">' + [['role/customer-researcher/instagram', t('سیگنال‌ها','Signals'), t('ترندها، رقبا و پرسش‌های مخاطب','Trends, competitors and audience questions')],
      ['knowledge', t('حافظهٔ برند','Brand memory'), t('لحن، مخاطب و منابع تأییدشده','Voice, audience and approved sources')],
      ['board/instagram', t('اولویت‌ها','Priorities'), t('پرونده‌ها و تقویم تولید','Cases and production schedule')]].map(([path, title, detail]) =>
        '<a class="role-card" href="#' + path + '"><strong>' + title + '</strong><span>' + detail + '</span>' + arrow() + '</a>').join('') + '</div>' +
    '<div class="map-layout"><section class="panel map-knowledge"><h2>' + t('پایگاه دانش','Knowledge base') +
    '</h2><div class="quick-list"><a href="#knowledge">' + t('بازکردن اسناد برند','Open brand sources') + arrow() +
    '</a><a href="#new/instagram">' + t('ساخت پروژهٔ محتوا','Create content case') + arrow() + '</a></div></section>' +
    '<section class="panel map-core"><h2>' +
    t('هماهنگی با دستیار هوشمند','AI coordination') + '</h2><p>' +
    t('تقسیم کار، دسترسی به دانش برند و بازبینی خروجی','Assign work, use brand sources and review results') +
    '</p><div class="actions">' + link('assistant', t('ساخت پیش‌نویس','Create a draft'), true) +
    link('board/instagram', t('تابلوی تولید','Production board')) + link('knowledge', t('اسناد و منابع','Sources')) + '</div></section>' +
    '<aside class="cost side-cost"><h2>' + t('هزینهٔ استودیو','Studio costs') + '</h2><dl><div><dt>ChatGPT Business</dt><dd>' +
    t('ثبت نشده','Unrecorded') + '</dd></div><div><dt>' + t('برآورد ماهانه','Monthly estimate') + '</dt><dd>' + t('ثبت نشده','Unrecorded') +
    '</dd></div></dl>' + link('connections', t('وضعیت اتصال','Connection status')) + '</aside></div>' +
    '<header class="map-toolbar"><h2>' + t('نقشهٔ تیم‌ها','Team map') + '</h2><input type="search" id="role-search" aria-label="' +
    t('جست‌وجوی نقش','Search roles') + '" placeholder="' + t('جست‌وجوی نقش','Search roles') + '"></header>' +
    '<div class="flow">' +
    groups.map((group, index) => '<section class="map-row"><header><strong>' +
      number(index + 1) + '</strong><h2>' + l(group) + '</h2></header><div class="role-grid">' +
      roles.filter(role => role.group === index).map(role => roleTile(role, key)).join('') + '</div></section>').join('') +
    '</div><section class="owner-card"><span class="avatar">' + t('م','O') + '</span><div><h2>' +
    t('نفر بیست‌ودوم · مالک','Role 22 · Owner') + '</h2><p>' + t('تصمیم و تأیید نهایی بستهٔ تولید','Final production decision and approval') +
    '</p></div>' + link('board/instagram', t('بازبینی پرونده‌ها','Review cases')) + '</section></div></article>';
  const entries = key === 'work' ? workCatalog : youtubeCatalog;
  return page(l(title), l(description), links) + (key === 'work' ? '<section class="panel work-links"><div><h2> ' +
    t('دات · ایجنت Google Meet','Dot · Google Meet agent') + '</h2><p>' + t('جلسه‌ها، پیش‌نویس ایمیل و یادداشت‌های پرونده','Meetings, email drafts and case notes') +
    '</p></div><div class="actions">' + link('dot', t('بازکردن دات','Open Dot'), true) + link('assistant', t('دستیار','Assistant')) +
    '</div></section>' : '') + '<div class="role-grid wider">' + entries.map(role => roleTile(role, key)).join('') + '</div>';
}
export function projectForm(key: Platform = 'instagram') {
  const choices = Object.entries(formats[key]).map(([id, title]): [string, string] => [id, l(title)]);
  return page(t('پروندهٔ تازه','New case')) + '<form class="panel form" data-form="project"><input type="hidden" name="platform" value="' + key + '">' +
    field('title', t('عنوان پرونده','Case title'), '', 'required maxlength="180"') + select('format', t('قالب تولید','Format'), choices) +
    field('folder', t('نام پروندهٔ مشترک یا پوشه','Shared case or folder name'), '', 'maxlength="100"') +
    area('brief', t('بریف اولیه','Initial brief')) + button(t('ایجاد پرونده','Create case'), true) + '</form>';
}
const projectCard = (project: Project) => '<a class="project-card" href="#project/' + project.id + '"><strong>' + e(project.title) +
  '</strong><span>' + e(formatLabel(project)) + (project.folder ? ' · ' + e(project.folder) : '') + '</span>' + arrow() + '</a>';
export function board(projects: Project[], platform = '') {
  const selected = platform ? projects.filter(project => project.platform === platform) : projects;
  const labels = [...stages, [t('آمادهٔ دانلود','Ready to download'), t('آمادهٔ دانلود','Ready to download')] as const];
  return page(t('تابلوی تولید','Production board'), t('پرونده‌ها در مرحلهٔ فعلی تولید', 'Cases grouped by current production stage'),
    link('new/' + (platform || 'instagram'), t('پروندهٔ تازه','New case'), true)) + '<div class="filters">' +
    link('board', t('همه','All'), !platform) + buildings.map(([id, title]) => link('board/' + id, l(title), id === platform)).join('') +
    '</div><div class="board">' + labels.map((label, index) => panel(l(label), selected.filter(p => (p.approved ? stages.length : p.stage) === index)
      .map(projectCard).join('') || empty(t('بدون پرونده','No cases')), 'lane')).join('') + '</div>';
}
export function cases(projects: Project[]) {
  const folders = new Map<string, Project[]>();
  for (const project of projects) {
    const name = project.folder || t('بدون پوشه','Without a folder');
    folders.set(name, [...(folders.get(name) || []), project]);
  }
  return page(t('پرونده‌های مشترک','Shared cases'), '', buildings.map(([id, title]) => link('new/' + id, l(title))).join('')) +
    ([...folders].map(([name, items]) => panel(name, '<div class="role-grid">' + items.map(projectCard).join('') + '</div>')).join('') ||
      empty(t('برای شروع یک پرونده در ساختمان موردنظرتان بسازید.', 'Create a case in the building you want to use.')));
}
export function videoForm(project: Project, available: boolean) {
  return panel(t('برش فایل ویدیو','Trim a video file'), (available ? '<form class="form" data-form="video" data-id="' + project.id +
    '"><label>' + t('فایل ویدیو تا ۱۵۰ مگابایت','Video file up to 150 MB') + '<input name="video" type="file" accept="video/mp4,video/webm,video/quicktime" required></label>' +
    '<div class="form-columns">' + field('start', t('شروع (ثانیه)','Start (seconds)'), '0', 'type="number" min="0" step="0.01" required') +
    field('end', t('پایان (ثانیه)','End (seconds)'), '', 'type="number" min="0" step="0.01" required') + '</div>' +
    button(t('ساخت فایل MP4','Create MP4'), true) + '</form>' : '<p>' + t('برای برش، FFmpeg را روی سرور فعال کنید.', 'Enable FFmpeg on the server to trim video.') + '</p>') +
    (project.video ? '<a class="button" href="/api/projects/' + project.id + '/video" download>' + t('دانلود ویدیوی آماده','Download video') + '</a>' : ''));
}
export function projectView(project: Project, state: State) {
  const current = project.stage;
  const output = project.approved ? '<a class="button primary" href="/api/projects/' + project.id + '/markdown?lang=' + lang + '" download>' +
    t('دانلود بستهٔ Markdown','Download Markdown package') + '</a>' : '';
  const workflow = '<ol class="stepper">' + stages.map((label, index) => '<li class="' + (current === index && !project.approved ? 'current' :
    (index < current || project.approved ? 'done' : '')) + '"><span>' + number(index + 1) + '</span>' + l(label) + '</li>').join('') + '</ol>';
  const content = project.approved ? panel(t('بستهٔ تأییدشده','Approved package'), output) :
    '<form class="panel form" data-form="stage" data-id="' + project.id + '" data-revision="' + project.revision + '">' +
    area('content', l(stages[current]), project.sections[current], 'required maxlength="20000"') +
    '<div class="actions"><button name="advance" value="no">' + t('ذخیرهٔ پیش‌نویس','Save draft') + '</button>' +
    '<button name="advance" value="yes" class="primary">' + (current === stages.length - 1 ?
      t('تأیید نهایی مالک','Approve package') : t('ذخیره و مرحلهٔ بعد','Save and advance')) + '</button></div></form>';
  const review = stages.slice(0, project.approved ? stages.length : current).map((label, index) => '<details class="panel"><summary>' + l(label) +
    '</summary><p class="pre">' + e(project.sections[index]) + '</p>' + action('reopen', t('ویرایش این مرحله','Edit this stage'), project.id + '/' + index) + '</details>').join('');
  return page(project.title, formatLabel(project), link('assistant/' + project.id, t('پرسیدن از دستیار','Ask the assistant')) +
    link('knowledge', t('پایگاه دانش','Knowledge base'))) + workflow + content + review +
    (project.platform !== 'work' ? storyboard(project) + videoForm(project, state.connections.video) : '') + panel(t('خروجی‌های ایجنت','Agent results'),
      state.runs.filter(run => run.project === project.id).map(run => runCard(run, state)).join('') ||
      empty(t('هنوز خروجی ثبت نشده است.', 'No results recorded yet.')));
}
function storyboard(project: Project) {
  const shots = project.sections[1].split(/\r?\n/).map(line => line.trim()).filter(line => /^[-*]\s+|^\d+[.)]\s+/.test(line))
    .map(line => line.replace(/^[-*]\s+|^\d+[.)]\s+/, '')).slice(0, 18);
  if (!shots.length) return '';
  return panel(t('استوری‌بورد از سناریو','Storyboard from script'), '<ol class="storyboard">' + shots.map((shot, index) =>
    '<li><div class="frame ' + (['reel','short','story'].includes(project.format) ? 'vertical' : '') + '"><span>' +
    number(index + 1) + '</span></div><p>' + e(shot) + '</p></li>').join('') + '</ol>');
}
export function knowledge(state: State, edit = '') {
  const source = state.sources.find(item => item.id === edit);
  const scopes: [string,string][] = [['', t('همهٔ پرونده‌ها','All cases')], ...state.projects.map(p => [p.id, p.title] as [string, string])];
  const cat = Object.entries(categories).map(([id, name]): [string,string] => [id, l(name)]);
  const audience: [string,string][] = [['all', t('همهٔ نقش‌ها','All roles')], ...allRoles.map(r => [r.id, l(r.title)] as [string,string])];
  const fields = field('title', t('عنوان منبع','Source title'), source?.title, 'required maxlength="180"') +
    field('origin', t('نام فایل یا نشانی منبع','File name or source reference'), source?.origin, 'required maxlength="400"') +
    '<div class="form-columns">' + select('category', t('بخش','Category'), cat, source?.category) +
    select('project', t('دامنهٔ پرونده','Case scope'), scopes, source?.project || '', false) +
    select('audience', t('دسترسی نقش','Role access'), audience, source?.audience) + '</div><label>' +
    t('بارگذاری متن یا Markdown','Load plain text or Markdown') + '<input type="file" name="source-file" accept=".txt,.md,text/plain,text/markdown"></label>' +
    area('text', t('متن منبع','Source text'), source?.text, 'required maxlength="120000"') + button(t('ذخیره برای تأیید','Save for approval'), true);
  return page(t('پایگاه دانش','Knowledge base'), t('منابع تأییدشده با نسخه و دامنهٔ دسترسی وارد دستور ایجنت می‌شوند.',
    'Approved sources enter agent instructions with their version and access scope.')) +
    '<form class="panel form" data-form="source" data-id="' + (source?.id || '') + '" data-revision="' + (source?.version || 0) + '"><h2>' +
    (source ? t('ویرایش منبع','Edit source') : t('افزودن منبع برند','Add a brand source')) + '</h2>' + fields + '</form>' +
    '<div class="knowledge-grid">' + Object.entries(categories).map(([id, name]) => panel(l(name),
      state.sources.filter(item => item.category === id).map(item => '<article class="source"><div class="card-footer"><strong>' + e(item.title) +
      '</strong><span class="status ' + (item.approved ? 'succeeded' : 'ready') + '">' +
      (item.approved ? t('تأییدشده','Approved') : t('در انتظار تأیید','Awaiting approval')) + '</span></div><p>' +
      e(item.origin) + ' · ' + t('نسخه ','Version ') + number(item.version) + '</p><p>' +
      e(scopes.find(([scope]) => scope === (item.project || ''))?.[1]) + ' · ' +
      e(audience.find(([scope]) => scope === item.audience)?.[1]) + '</p><details><summary>' + t('دیدن متن','View text') +
      '</summary><p class="pre">' + e(item.text) + '</p></details><div class="actions">' + link('knowledge/' + item.id, t('ویرایش','Edit')) +
      action('source-approve', item.approved ? t('غیرفعال‌کردن','Disable') : t('تأیید منبع','Approve source'), item.id) +
      action('source-delete', t('حذف','Delete'), item.id) + '</div></article>').join('') || empty(t('خالی','Empty')))).join('') + '</div>';
}
export function roleView(state: State, role: Role, scope: string, projectId: string, runId: string) {
  const selected = state.projects.find(project => project.id === projectId);
  const projects = scope && ['work', 'youtube', 'instagram'].includes(scope)
    ? state.projects.filter(project => project.platform === scope || project.id === selected?.id) : state.projects;
  const run = state.runs.find(item => item.id === runId && item.role === role.id);
  const history = state.runs.filter(item => item.role === role.id && (!projectId || item.project === projectId));
  const heading = page(l(role.title), l(role.output), projects.length ? '' : link('new/' + (scope || 'work'), t('ایجاد پرونده','Create case'), true));
  if (!projects.length) return heading + empty(t('برای ثبت خروجی، ابتدا یک پرونده بسازید.', 'Create a case before recording a result.'));
  const providerOptions: [string,string][] = [['draft', t('پیش‌نویس محلی و دستور ChatGPT','Local draft and ChatGPT prompt')]];
  if (state.connections.chatgpt?.active) providerOptions.push(['chatgpt', t('اجرا با پلن ChatGPT خودم','Run with my ChatGPT plan')]);
  if (state.connections.businessRuns) providerOptions.push(['business', 'Workspace Agent API']);
  if (state.connections.platformRuns) providerOptions.push(['platform', 'OpenAI Platform API']);
  return heading + '<form class="panel form" data-form="run" data-id="' + role.id + '" data-scope="' + e(scope) + '">' +
    select('project', t('پرونده','Case'), projects.map(project => [project.id, project.title]), selected?.id || run?.project) +
    role.fields.map(input => area(input, l(inputs[input]), '', 'required maxlength="4000"')).join('') +
    select('mode', t('مسیر اجرا','Execution route'), providerOptions) +
    button(t('آماده‌سازی یا اجرا','Prepare or run'), true) + '</form>' +
    (run ? runDetails(run, state) : '') + panel(t('تاریخچهٔ نقش','Role history'),
      history.map(item => runCard(item, state)).join('') || empty(t('در انتظار نخستین درخواست','Awaiting first request')));
}
const modeLabel = (mode: Run['mode']) => mode === 'draft' ? t('پیش‌نویس محلی','Local draft') :
  mode === 'platform' ? 'OpenAI Platform' : mode === 'chatgpt' ? 'ChatGPT' : 'Workspace Agent';
const runRole = (run: Run) => allRoles.find(role => role.id === run.role) || allRoles.at(-1)!;
export function runCard(run: Run, state: State) {
  const project = state.projects.find(p => p.id === run.project);
  return '<a class="run-card" href="#run/' + run.id + '"><div><strong>' + l(runRole(run).title) + '</strong><small>' +
    e(project?.title) + ' · ' + modeLabel(run.mode) + ' · ' + tidyTime(run.created) + '</small></div><span class="status ' +
    run.status + '">' + l(statuses[run.status]) + '</span>' + arrow() + '</a>';
}
function browserAssistantLinks(chatgptUrl: string) {
  return external(chatgptUrl, t('بازکردن ChatGPT','Open ChatGPT')) +
    external('https://claude.ai/', t('بازکردن Claude','Open Claude')) +
    external('https://gemini.google.com/', t('بازکردن Gemini','Open Gemini'));
}
export function runDetails(run: Run, state: State) {
  const project = state.projects.find(item => item.id === run.project);
  return panel(t('جزئیات اجرا','Run details'), '<div class="card-footer"><span>' + modeLabel(run.mode) +
    '</span><span class="status ' + run.status + '">' + l(statuses[run.status]) + '</span></div>' +
    (run.error ? '<p class="error" dir="ltr">' + e(run.error) + '</p>' : '') +
    '<div class="actions">' + action('copy', t('کپی دستور','Copy prompt'), run.id) +
    (run.mode === 'draft' ? browserAssistantLinks(state.connections.agentUrl) :
      external(run.url || state.connections.agentUrl, run.url ? t('گفت‌وگوی رسمی','Official conversation') : t('بازکردن ChatGPT','Open ChatGPT'))) +
    (run.mode !== 'draft' && ['running','queued'].includes(run.status) ? action('poll', t('به‌روزرسانی وضعیت','Refresh status'), run.id) : '') +
    (run.mode === 'business' && ['service_unreachable','interrupted'].includes(run.error) ? action('retry', t('تلاش دوباره با همان کلید','Retry with the same key'), run.id) : '') +
    '</div>' + (run.mode === 'draft' ? '<p>' +
      t('دستور را کپی کنید، در سرویس انتخابی با حساب خودتان اجرا کنید و پاسخ را اینجا بچسبانید.',
        'Copy the prompt, run it in the chosen service using your own account, and paste the reply here.') + '</p>' : '') +
    '<details><summary>' + t('دیدن دستور','View prompt') + '</summary><pre>' + e(run.prompt) + '</pre></details>' +
    '<form class="form" data-form="result" data-id="' + run.id + '" data-revision="' + run.saved + '">' +
    area('result', t('خروجی قابل ویرایش یا پاسخ واردشده از ChatGPT','Editable result or reply imported from ChatGPT'), run.result, 'required maxlength="120000"') +
    '<div class="actions">' + button(t('ذخیرهٔ خروجی','Save result'), true) +
    (project && !project.approved ? '<button name="intent" value="stage">' + t('ذخیره و افزودن به مرحلهٔ فعلی','Save and add to current stage') + '</button>' : '') +
    '</div></form>');
}
export function queue(state: State) {
  return page(t('صف فرمانده','Commander queue'), t('وضعیت اجرا و تاریخچهٔ پیش‌نویس‌ها','Run status and draft history'),
    link('role/work-control/work', t('مأموریت تازه','New mission'), true)) +
    (state.runs.map(run => runCard(run, state)).join('') || empty(t('هنوز درخواستی ثبت نشده است.', 'No requests recorded yet.')));
}
const oauthButton = (scope: string, title: string, ready: boolean, setup: boolean) =>
  '<div class="connection-line"><strong>' + title + '</strong><span class="status ' + (ready ? 'succeeded' : 'ready') + '">' +
  (ready ? t('مجوز ثبت شده','Authorized') : t('قطع','Disconnected')) + '</span>' +
  (setup && !ready ? action('google', t('اتصال فقط‌خواندنی','Authorize read-only access'), scope) : '') + '</div>';
export function connections(state: State, authorization = '') {
  const c = state.connections;
  const localChatGPT = c.chatgpt;
  const active = localChatGPT?.accounts.find(account => account.client === localChatGPT.active);
  const chatgptPanel = localChatGPT ?
    '<p>' + t('در صفحهٔ رسمی OpenAI حساب و فضای کاری‌ات را انتخاب کن و اجازهٔ استفاده از پلن را بده.',
      'Choose your account and workspace on the official OpenAI page and allow ChatGPT plan usage.') + '</p>' +
    (authorization.startsWith('chatgpt_') ? '<p class="error">' +
      (authorization === 'chatgpt_denied' ? t('اجازهٔ استفاده از پلن ثبت نشد.','ChatGPT plan permission was not granted.') :
        t('اتصال کامل نشد. دوباره صفحهٔ ورود را باز کن.','The connection did not complete. Open sign-in again.')) + '</p>' : '') +
    '<button type="button" data-action="chatgpt-connect" data-oai-siwc-button>Continue with ChatGPT</button>' +
    localChatGPT.accounts.map((account, i) => '<div class="connection-line"><strong>' +
      e(account.email || 'ChatGPT') + ' · ' + (i + 1) + '</strong>' +
      (account.client === localChatGPT.active ? '<span class="status succeeded">' + t('فعال','Active') + '</span>' :
        action('chatgpt-connect', t('ورود با این حساب','Sign in with this account'), account.client)) +
      (account.connected ? action('chatgpt-disconnect', t('قطع اتصال','Disconnect'), account.client) : '') + '</div>').join('') +
    (active ? '<p>' + t('مدل فعلی: ','Current model: ') + e(active.model || t('پیش‌فرض حساب','Account default')) + '</p>' +
      action('chatgpt-models', t('انتخاب مدل','Choose model')) + '<div id="chatgpt-models"></div>' : '') +
    external('https://chatgpt.com/settings/usage', t('سهمیه و مصرف','Usage and limits')) :
    '<p>' + t('اتصال رسمیِ حساب از نسخهٔ محلی برج در دسترس است.','Official account connection is available from the local Agent Tower installation.') + '</p>' +
    external('https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites', t('دسترسی طرح در برنامه‌ها','Plan access in other apps'));
  return page(t('اتصال حساب‌های خودتان','Connect your own accounts'),
    t('مجوزها و کلیدهای اختیاری را خودتان برای نصب خودتان تنظیم می‌کنید. پیش‌نویس محلی با سهمیهٔ آنلاین اجرا نمی‌شود.',
      'Set up permissions and optional keys for your own installation. Local drafts do not use an online quota.')) +
    (authorization === 'google-error' ? '<p class="error">' + t('مجوز Google ثبت نشد.', 'Google authorization did not complete.') + '</p>' : '') +
    '<div class="knowledge-grid">' + panel(t('اجرای دستی با حساب خودتان','Manual use with your own account'), '<p>' +
    t('دستور نقش را کپی کنید، در ChatGPT، Claude یا Gemini با حساب خودتان وارد شوید و نتیجه را به پرونده برگردانید. مصرف تابع حساب و سرویس انتخابی است.',
      'Copy the role prompt, sign in to ChatGPT, Claude, or Gemini with your own account, then paste the reply into the case. Usage follows the account and service you choose.') +
    '</p><div class="actions">' + browserAssistantLinks(c.agentUrl) +
    link('admin', t('ثبت پیوند ایجنت خصوصی','Set private agent link')) + '</div>') +
    panel(t('استفادهٔ مستقیم از پلن ChatGPT','Direct ChatGPT plan usage'), chatgptPanel) +
    (c.apiOptions ? panel('Workspace Agent API', '<p>' +
    (c.businessError ? '<code>' + e(c.businessError) + '</code>' : c.businessRuns
      ? t('آمادهٔ ارسال با تأیید مالک؛ اجرای موفق هنوز باید بررسی شود.', 'Dispatch enabled with owner confirmation. Live completion requires verification.')
      : t('اجرای API محدود است. مسیر دستی فعال است.', 'API dispatch is limited. Manual mode is available.')) + '</p><div class="actions">' +
    external(c.agentUrl, t('بازکردن ChatGPT','Open ChatGPT')) + external('https://developers.openai.com/workspace-agents/trigger-runs',
    t('مستند اجرای Agent','Agent API documentation')) + link('admin', t('تنظیم Agent خصوصی','Configure private agent')) + '</div>') +
    panel('OpenAI Platform API', '<p>' + (c.platformRuns ? t('ارسال با کلید Platform و تأیید مالک فعال است.', 'Platform key dispatch is available with owner confirmation.') :
      t('در حالت غیرفعال. مدیریت کلید و مدل در پنل مالک است.', 'Disabled. Manage the key and model in the owner panel.')) + '</p>' +
      link('admin', t('مدیریت اتصال','Manage connection'))) : '') +
    panel(t('حساب Google خودتان · دات و یوتیوب','Your Google account · Dot and YouTube'),
      '<p>' + t('مجوز حساب موردنظرتان را در صفحهٔ رسمی Google تأیید کنید.',
        'Approve access for the account you choose on Google’s official consent screen.') + '</p>' +
      oauthButton('calendar', 'Google Calendar / Meet', c.calendar, c.googleSetup) +
      oauthButton('gmail', 'Gmail', c.gmail, c.googleSetup) + oauthButton('youtube', 'YouTube', c.youtube, c.googleSetup) +
      (c.youtube ? action('google-read', t('نمایش کانال‌های من','Load my channels'), 'youtube') + '<div id="google-youtube"></div>' : '') +
      (c.googleSetup ? '' : '<p>' + t('برای فعال‌کردن اتصال، OAuth را در پروژهٔ Google Cloud خودتان تنظیم کنید.',
        'Set up OAuth in your own Google Cloud project to enable these connections.') + '</p>') +
      ((c.calendar || c.gmail || c.youtube) ? '<div class="actions">' + action('google-disconnect', t('لغو مجوز گوگل','Revoke Google access')) +
      link('dot', t('بازکردن دات','Open Dot')) + '</div>' : '')) + '</div>';
}
export function dot(state: State) {
  const c = state.connections;
  return page(t('دات · Google Meet','Dot · Google Meet'), t('جلسه‌های آتی، سربرگ ایمیل‌ها و پیش‌نویس قابل ویرایش',
    'Upcoming meetings, inbox headers and editable drafts'), link('connections', t('مدیریت اتصال‌ها','Manage connections'))) +
    '<div class="knowledge-grid">' + panel('Google Calendar / Meet', c.calendar ? action('google-read', t('خواندن جلسه‌های آتی','Load upcoming meetings'), 'calendar') +
    '<div id="google-calendar"></div>' : empty(t('در انتظار مجوز تقویم','Awaiting Calendar authorization'))) +
    panel('Gmail', c.gmail ? action('google-read', t('خواندن سربرگ صندوق ورودی','Load inbox headers'), 'gmail') +
      '<div id="google-gmail"></div>' : empty(t('در انتظار مجوز Gmail','Awaiting Gmail authorization'))) + '</div>' +
    panel(t('پیش‌نویس جلسه و پیگیری','Meeting and follow-up drafts'), '<div class="actions">' +
      link('role/work-meet/work', t('پیشنهاد جلسه','Plan a meeting'), true) + link('role/work-followup/work', t('پیش‌نویس پیگیری','Draft follow-up')) +
      link('role/work-tasks/work', t('خلاصهٔ یادداشت‌ها','Summarize meeting notes')) + '</div>');
}
export function admin(state: State) {
  return page(t('پنل مالک','Owner panel')) + '<div class="knowledge-grid">' +
    '<form class="panel form" data-form="pin"><h2>' + t('تغییر رمز عددی','Change owner PIN') + '</h2>' +
    field('pin', t('رمز فعلی','Current PIN'), '', 'type="password" autocomplete="current-password" inputmode="numeric" required') +
    field('next', t('رمز تازه','New PIN'), '', 'type="password" autocomplete="new-password" inputmode="numeric" pattern="[0-9]{8,16}" required') +
    button(t('تغییر رمز','Change PIN'), true) + '</form>' +
    panel(t('مدیریت داده و نشست','Data and session'), '<p>' + number(state.projects.length) + ' ' + t('پرونده','cases') + ' · ' +
    number(state.sources.length) + ' ' + t('منبع','sources') + '</p><div class="actions">' + link('knowledge', t('مدیریت منابع','Manage sources')) +
    link('connections', t('مدیریت اتصال‌ها','Manage connections')) + action('logout', t('خروج','Sign out')) + '</div>') + '</div>' +
    '<form class="panel form" data-form="credentials"><input type="hidden" name="service" value="agent-link"><h2>' +
    t('پیوند ایجنت خصوصی در ChatGPT','Private ChatGPT agent link') + '</h2><p>' +
    t('برج با این پیوند ChatGPT را باز می‌کند و ورود را خودِ ChatGPT انجام می‌دهد.',
      'The tower opens your agent link and ChatGPT handles your sign-in.') + '</p>' +
    field('agentUrl', t('پیوند رسمی ایجنت','Official agent link'), state.connections.agentUrl === 'https://chatgpt.com/' ? '' : state.connections.agentUrl,
      'type="url" maxlength="500"') +
    field('pin', t('رمز فعلی برج','Current tower PIN'), '', 'type="password" autocomplete="current-password" inputmode="numeric" required') +
    button(t('ذخیرهٔ پیوند','Save link'), true) + '</form>' +
    (state.connections.apiOptions ?
    '<form class="panel form" data-form="credentials"><h2>OpenAI Platform API</h2><p>' +
    t('Platform صورتحساب جداگانه دارد. ارسال پیش‌فرض خاموش است.', 'Platform has separate billing. Dispatch is off by default.') + '</p>' +
    field('key', t('کلید API جدید','New API key'), '', 'type="password" autocomplete="off" maxlength="550"') +
    field('model', t('شناسهٔ مدل','Model ID'), '', 'maxlength="80"') +
    field('pin', t('رمز فعلی','Current PIN'), '', 'type="password" autocomplete="current-password" inputmode="numeric" required') +
    '<label class="checkbox"><input type="checkbox" name="enabled" value="yes"' + (state.connections.platformRuns ? ' checked' : '') + '>' +
    t('فعال‌کردن ارسال با تأیید دستی هر درخواست','Enable dispatch with manual confirmation for each request') + '</label>' +
    '<div class="actions"><button class="primary" name="intent" value="save">' + t('ذخیرهٔ اتصال','Save connection') + '</button>' +
    '<button name="intent" value="remove">' + t('حذف کلید ذخیره‌شده و غیرفعال‌کردن','Remove stored key and disable') + '</button></div></form>' +
    '<form class="panel form" data-form="credentials"><input type="hidden" name="service" value="business"><h2>Workspace Agent API</h2><p>' +
    t('پیوند Agent مسیر دستی را آماده می‌کند. فعال‌سازی API به مجوز و راهبرد مصرف فضای کاری نیاز دارد.',
      'The agent link enables manual use. API dispatch requires workspace permission and confirmed spend settings.') + '</p>' +
    field('agentUrl', t('پیوند رسمی Agent خصوصی','Private agent link'), '', 'type="url" maxlength="500"') +
    field('trigger', t('شناسهٔ API Trigger','API trigger ID'), '', 'placeholder="agtch_…" maxlength="150"') +
    field('token', t('توکن Workspace Agent','Workspace Agent token'), '', 'type="password" autocomplete="off" maxlength="1000"') +
    field('pin', t('رمز فعلی','Current PIN'), '', 'type="password" autocomplete="current-password" inputmode="numeric" required') +
    '<label class="checkbox"><input type="checkbox" name="enabled" value="yes"' + (state.connections.businessRuns ? ' checked' : '') + '>' +
    t('فعال‌کردن ارسال با تأیید دستی هر درخواست','Enable dispatch with manual confirmation for each request') + '</label>' +
    '<div class="actions"><button class="primary" name="intent" value="save">' + t('ذخیرهٔ اتصال','Save connection') + '</button>' +
    '<button name="intent" value="remove">' + t('حذف تنظیمات ذخیره‌شده و غیرفعال‌کردن','Remove saved settings and disable') + '</button></div></form>' : '');
}
