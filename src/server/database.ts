import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import type { Project, Run, Source } from '../shared/catalog.js';

export const hash = (value: string) => createHash('sha256').update(value).digest('hex');
export const id = () => randomUUID();
export const token = () => randomBytes(32).toString('base64url');
export const pinPattern = /^\d{8,16}$/;
export function hashPin(pin: string) {
  const salt = token();
  return salt + ':' + scryptSync(pin, salt, 64).toString('hex');
}
export function verifyPin(pin: string, stored: string) {
  const [salt, digest] = stored.split(':');
  return timingSafeEqual(scryptSync(pin, salt, 64), Buffer.from(digest, 'hex'));
}
export class Store {
  readonly db: DatabaseSync;
  constructor(path: string) {
    this.db = new DatabaseSync(path);
    this.db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA secure_delete=ON; PRAGMA busy_timeout=5000; BEGIN IMMEDIATE;');
    try {
      const version = Number(this.db.prepare('PRAGMA user_version').get()?.user_version);
      if (version > 1) throw new Error('Unsupported database schema');
      if (version === 0) this.db.exec(`
        CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
        CREATE TABLE sessions (id TEXT PRIMARY KEY, expires INTEGER NOT NULL);
        CREATE TABLE projects (id TEXT PRIMARY KEY, document TEXT NOT NULL);
        CREATE TABLE sources (id TEXT PRIMARY KEY, project TEXT REFERENCES projects(id) ON DELETE CASCADE, document TEXT NOT NULL);
        CREATE TABLE runs (id TEXT PRIMARY KEY, project TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
          role TEXT NOT NULL, created INTEGER NOT NULL, document TEXT NOT NULL);
        CREATE INDEX runs_project ON runs(project, role, created);
        PRAGMA user_version=1;
      `);
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }
  get(key: string) { return String(this.db.prepare('SELECT value FROM settings WHERE key=?').get(key)?.value ?? ''); }
  set(key: string, value: string) {
    this.db.prepare('INSERT INTO settings VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key, value);
  }
  forget(key: string) { this.db.prepare('DELETE FROM settings WHERE key=?').run(key); }
  initialize(pin: string) {
    return Boolean(this.db.prepare('INSERT OR IGNORE INTO settings VALUES (?,?)').run('pin', hashPin(pin)).changes);
  }
  session() {
    const secret = token();
    this.db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());
    this.db.prepare('INSERT INTO sessions VALUES (?,?)').run(hash(secret), Date.now() + 12 * 3600_000);
    return secret;
  }
  authenticated(secret: string) {
    return Boolean(secret && this.db.prepare('SELECT 1 FROM sessions WHERE id=? AND expires>?').get(hash(secret), Date.now()));
  }
  logout(secret: string) { this.db.prepare('DELETE FROM sessions WHERE id=?').run(hash(secret)); }
  changePin(pin: string) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.set('pin', hashPin(pin));
      this.db.exec('DELETE FROM sessions; COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
    return this.session();
  }
  project(key: string) { return this.one<Project>('SELECT document FROM projects WHERE id=?', key); }
  projects() { return this.many<Project>('SELECT document FROM projects ORDER BY rowid DESC'); }
  addProject(p: Project) { this.db.prepare('INSERT INTO projects VALUES (?,?)').run(p.id, JSON.stringify(p)); }
  updateProject(p: Project) { this.db.prepare('UPDATE projects SET document=? WHERE id=?').run(JSON.stringify(p), p.id); }
  sources() { return this.many<Source>('SELECT document FROM sources ORDER BY rowid DESC'); }
  sourcesFor(project: string) {
    return this.many<Source>('SELECT document FROM sources WHERE project IS NULL OR project=? ORDER BY rowid DESC', project);
  }
  source(key: string) { return this.one<Source>('SELECT document FROM sources WHERE id=?', key); }
  saveSource(s: Source) {
    this.db.prepare('INSERT INTO sources VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET project=excluded.project, document=excluded.document')
      .run(s.id, s.project, JSON.stringify(s));
  }
  removeSource(key: string) { this.db.prepare('DELETE FROM sources WHERE id=?').run(key); }
  run(key: string) { return this.one<Run>('SELECT document FROM runs WHERE id=?', key); }
  runs(project?: string) {
    return project ? this.many<Run>('SELECT document FROM runs WHERE project=? ORDER BY created DESC', project)
      : this.many<Run>('SELECT document FROM runs ORDER BY created DESC');
  }
  addRun(run: Run) {
    return Boolean(this.db.prepare('INSERT OR IGNORE INTO runs VALUES (?,?,?,?,?)')
      .run(run.id, run.project, run.role, run.created, JSON.stringify(run)).changes);
  }
  updateRun(run: Run) { this.db.prepare('UPDATE runs SET document=? WHERE id=?').run(JSON.stringify(run), run.id); }
  private one<T>(sql: string, key: string): T | undefined {
    const row = this.db.prepare(sql).get(key);
    return row ? JSON.parse(String(row.document)) as T : undefined;
  }
  private many<T>(sql: string, ...args: string[]): T[] {
    return this.db.prepare(sql).all(...args).map(row => JSON.parse(String(row.document)) as T);
  }
}
