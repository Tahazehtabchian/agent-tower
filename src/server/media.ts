import { spawn, spawnSync } from 'node:child_process';
import { createReadStream, createWriteStream, existsSync, renameSync, statSync, unlinkSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { id } from './database.js';
import { Problem } from './workflow.js';

const maximum = 150 * 1024 * 1024;
export class Media {
  readonly available: boolean;
  private readonly active = new Set<string>();
  constructor(readonly folder: string, readonly binary = 'ffmpeg') {
    this.available = spawnSync(binary, ['-version'], { timeout: 3000, windowsHide: true }).status === 0;
  }
  path(project: string) { return join(this.folder, project + '.mp4'); }
  has(project: string) { return existsSync(this.path(project)) && statSync(this.path(project)).size > 0; }
  async clip(project: string, req: IncomingMessage, query: URLSearchParams) {
    if (!this.available) throw new Problem(409, 'ffmpeg_required');
    if (this.active.has(project) || this.active.size >= 2) throw new Problem(409, 'clip_busy');
    const start = Number(query.get('start'));
    const end = Number(query.get('end'));
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start || end - start > 120)
      throw new Problem(400, 'clip_range');
    if (Number(req.headers['content-length']) > maximum) throw new Problem(413, 'file_too_large');
    if (!['video/mp4', 'video/webm', 'video/quicktime'].includes(String(req.headers['content-type']))) throw new Problem(415, 'clip_type');
    const name = join(this.folder, id());
    const input = name + '.upload';
    const output = name + '.mp4';
    this.active.add(project);
    let size = 0;
    try {
      const limit = new Transform({ transform(chunk, _encoding, done) {
        size += chunk.length;
        done(size > maximum ? new Problem(413, 'file_too_large') : null, chunk);
      } });
      await pipeline(req, limit, createWriteStream(input, { flags: 'wx', mode: 0o600 }));
      await new Promise<void>((resolve, reject) => {
        const demux = req.headers['content-type'] === 'video/webm' ? ['-f', 'matroska'] : ['-f', 'mov', '-enable_drefs', '0'];
        const child = spawn(this.binary, ['-nostdin', '-v', 'error', '-protocol_whitelist', 'file',
          ...demux,
          '-ss', String(start), '-i', input, '-t', String(end - start), '-map', '0:v:0', '-map', '0:a:0?',
          '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', output],
        { windowsHide: true, stdio: 'ignore', timeout: 120_000 });
        child.on('error', reject);
        child.on('close', code => code === 0 ? resolve() : reject(new Problem(422, 'clip_failed')));
      });
      if (!existsSync(output) || statSync(output).size < 1000) throw new Problem(422, 'clip_failed');
      renameSync(output, this.path(project));
    } finally {
      this.active.delete(project);
      for (const path of [input, output]) if (existsSync(path)) unlinkSync(path);
    }
  }
  async send(project: string, response: ServerResponse) {
    if (!this.has(project)) throw new Problem(404, 'not_found');
    const path = this.path(project);
    response.writeHead(200, {
      'Content-Type': 'video/mp4', 'Content-Length': statSync(path).size, 'Content-Disposition': 'attachment; filename="tower-clip.mp4"'
    });
    await pipeline(createReadStream(path), response);
  }
}
