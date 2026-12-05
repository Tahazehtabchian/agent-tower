import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createTower } from '../dist/server/main.js';

const loopback = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
const { TOWER_HOST = '127.0.0.1', TOWER_PORT = '4173', TOWER_ORIGIN } = process.env;
const url = new URL(TOWER_ORIGIN || 'http://127.0.0.1:' + TOWER_PORT);
if (!loopback.has(TOWER_HOST) || !loopback.has(url.hostname) || url.protocol !== 'http:') {
  throw new Error('npm run open requires a local HTTP listener. For server deployments, use npm start.');
}

const { server, host, port, origin } = createTower();
try {
  const listening = once(server, 'listening');
  server.listen(port, host);
  await listening;
} catch (error) {
  server.close();
  if (error.code !== 'EADDRINUSE') throw error;
  const running = await fetch(new URL('/manifest.webmanifest', origin), {
    redirect: 'error',
    signal: AbortSignal.timeout(2000)
  }).then(response => response.ok ? response.json() : null).catch(() => null);
  if (running?.short_name !== 'Agent Tower' || running?.start_url !== '/') throw error;
}

console.log('Agent Tower ' + origin);
const command = { win32: 'explorer.exe', darwin: 'open', linux: 'xdg-open' }[process.platform];
if (command) {
  const browser = spawn(command, [origin], { stdio: 'ignore', windowsHide: true });
  browser.once('error', () => console.log('Open the address above in your browser.'));
  browser.unref();
}
