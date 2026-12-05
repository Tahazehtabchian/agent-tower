import { formats, local, type Bilingual, type Lang, type Project } from '../shared/catalog.js';

export const e = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
export let lang: Lang = localStorage.getItem('tower-language') === 'en' ? 'en' : 'fa';
export let theme = localStorage.getItem('tower-theme') === 'dark' ? 'dark' : 'light';
export const t = (fa: string, en: string) => lang === 'fa' ? fa : en;
export const l = (value: Bilingual) => local(value, lang);
export const number = (value: number) => new Intl.NumberFormat(lang).format(value);
export function applyPreferences() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
  document.documentElement.dataset.theme = theme;
  document.title = t('برج ایجنت‌ها','Agent Tower');
}
export function preference(name: string) {
  if (name === 'language') {
    lang = lang === 'fa' ? 'en' : 'fa';
    localStorage.setItem('tower-language', lang);
  } else if (name === 'theme') {
    theme = theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('tower-theme', theme);
  }
  applyPreferences();
}
const pictograms: Record<string, string> = {
  tower: 'M3 21V12l5-2v11m2 0V6l5-3v18m2 0V9l4 2v10M2 21h20',
  home: 'm3 10 9-7 9 7v10H3zM9 20v-7h6v7', instagram: 'M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Zm4 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm5-1h.01',
  youtube: 'M7 5h10a5 5 0 0 1 5 5v4a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5v-4a5 5 0 0 1 5-5zm3 4 5 3-5 3z',
  work: 'M3 8h18v13H3zM8 8V4h8v4M3 13h18m-11 0v2h4v-2',
  knowledge: 'M4 4h6l2 2 2-2h6v15h-6l-2 2-2-2H4zM12 6v15',
  folder: 'M3 6h7l2 3h9v11H3z', plug: 'M8 3v5m8-5v5M6 8h12v3a6 6 0 0 1-12 0zm6 9v4',
  board: 'M3 4h18v16H3zM9 4v16m6-16v16M5 8h2m4 0h2m4 0h2',
  queue: 'M4 6h16M4 12h16M4 18h16', sparkle: 'm12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',
  sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19m0-14-1.4 1.4M6.4 17.6 5 19m7-12a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
  moon: 'M20.8 14.2A9 9 0 0 1 9.8 3.2a9 9 0 1 0 11 11z', lock: 'M5 10h14v11H5zm3 0V7a4 4 0 0 1 8 0v3m-4 5v2',
  video: 'M3 6h12v12H3zm12 4 6-4v12l-6-4', arrow: 'M5 12h14m-6-6 6 6-6 6', admin: 'M12 3l8 3v6c0 4-3 7-8 9-5-2-8-5-8-9V6zm-3 9 2 2 4-4'
};
export const icon = (name: string, cls = '') => '<svg class="' + cls +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  (pictograms[name] || pictograms.tower) + '"/></svg>';
export const arrow = () => icon('arrow', 'arrow');
export const link = (route: string, label: string, primary = false) => '<a class="button' + (primary ? ' primary' : '') + '" href="#' + e(route) + '">' + e(label) + '</a>';
export const external = (url: string, label: string) => '<a class="button" href="' + e(url) + '" target="_blank" rel="noopener noreferrer">' + e(label) + '</a>';
export const button = (label: string, primary = false) => '<button' + (primary ? ' class="primary"' : '') + '>' + e(label) + '</button>';
export const action = (name: string, label: string, data = '') => '<button type="button" data-action="' + e(name) + '" data-value="' + e(data) + '">' + e(label) + '</button>';
export const field = (name: string, label: string, value = '', attrs = '') => '<label>' + e(label) + '<input name="' + name + '" value="' + e(value) + '" ' + attrs + '></label>';
export const area = (name: string, label: string, value = '', attrs = '') => '<label>' + e(label) + '<textarea name="' + name + '" ' + attrs + '>' + e(value) + '</textarea></label>';
export const select = (name: string, label: string, options: [string,string][], selected = '', required = true) =>
  '<label>' + e(label) + '<select name="' + name + '"' + (required ? ' required' : '') + '>' + options.map(([key, title]) =>
    '<option value="' + e(key) + '"' + (key === selected ? ' selected' : '') + '>' + e(title) + '</option>').join('') + '</select></label>';
export const page = (title: string, description = '', tools = '') => '<header class="subhero"><div><h1>' + e(title) + '</h1>' +
  (description ? '<p>' + e(description) + '</p>' : '') + '</div>' + (tools ? '<div class="actions">' + tools + '</div>' : '') + '</header>';
export const panel = (heading: string, content: string, cls = '') => '<section class="panel ' + cls + '"><h2>' + e(heading) + '</h2>' + content + '</section>';
export const empty = (text: string) => '<div class="empty">' + e(text) + '</div>';
export const formatLabel = (project: Project) => l((formats[project.platform] as Record<string, Bilingual>)[project.format]);
export const tidyTime = (stamp: number) => new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' }).format(stamp);
export const tools = () => '<div class="preferences"><button type="button" data-action="language" lang="' + (lang === 'fa' ? 'en' : 'fa') +
  '" aria-label="' + t('Switch to English','تغییر به فارسی') + '">' + t('EN','فا') + '</button><button type="button" data-action="theme" aria-label="' +
  t('تغییر تم','Toggle theme') + '">' + icon(theme === 'light' ? 'moon' : 'sun') + '</button></div>';
