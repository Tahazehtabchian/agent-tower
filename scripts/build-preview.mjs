import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const output = 'preview-dist';
const { version } = JSON.parse(await readFile('package.json', 'utf8'));
const assets = [
  'city.jpg', 'instagram.jpg', 'youtube.jpg', 'work.jpg',
  'estedad-arabic.woff2', 'estedad-latin.woff2', 'estedad-license.txt', 'tower.svg'
];
const modules = ['app.js', 'views.js', 'widgets.js'];
for (const folder of ['assets', 'client', 'shared']) await mkdir(join(output, folder), { recursive: true });
await Promise.all([
  ...assets.map(name => copyFile(join('public/assets', name), join(output, 'assets', name))),
  ...modules.map(name => copyFile(join('dist/client', name), join(output, 'client', name))),
  copyFile('dist/shared/catalog.js', join(output, 'shared/catalog.js')),
  copyFile('public/style.css', join(output, 'style.css'))
]);
const html = (await readFile('public/index.html', 'utf8'))
  .replace('<html lang="fa" dir="rtl">', '<html lang="fa" dir="rtl" data-preview="true" data-version="' + version + '">')
  .replace('  <link rel="manifest" href="/manifest.webmanifest">\n', '')
  .replace('برج ایجنت‌ها</title>', 'پیش‌نمایش برج ایجنت‌ها</title>');
await writeFile(join(output, 'index.html'), html);
