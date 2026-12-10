import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { randomUUID, randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';

export type RecordData = Record<string, any> & { id: string };
export class PlatformStore {
  readonly db: any;
  private key: Buffer;
  constructor(readonly directory: string) {
    fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
    const require = createRequire(import.meta.url);
    const { DatabaseSync } = require('node:sqlite');
    this.db = new DatabaseSync(path.join(directory, 'platform.sqlite'));
    this.db.exec(
      'PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS records(kind TEXT NOT NULL,id TEXT NOT NULL,data TEXT NOT NULL,PRIMARY KEY(kind,id));'
    );
    const keyFile = path.join(directory, 'secret.key');
    if (!fs.existsSync(keyFile)) fs.writeFileSync(keyFile, randomBytes(32), { mode: 0o600, flag: 'wx' });
    this.key = fs.readFileSync(keyFile);
    if (this.key.length !== 32) throw new Error('平台密钥无效，请恢复原始 secret.key');
    fs.chmodSync(path.join(directory, 'platform.sqlite'), 0o600);
  }
  list(kind: string): RecordData[] {
    return this.db
      .prepare('SELECT data FROM records WHERE kind=? ORDER BY rowid DESC')
      .all(kind)
      .map((r: any) => JSON.parse(r.data));
  }
  get(kind: string, id: string): RecordData | undefined {
    const row = this.db.prepare('SELECT data FROM records WHERE kind=? AND id=?').get(kind, id);
    return row && JSON.parse(row.data);
  }
  put(kind: string, data: Record<string, any>): RecordData {
    const row = { ...data, id: data.id || randomUUID(), updatedAt: new Date().toISOString() } as RecordData;
    this.db
      .prepare('INSERT INTO records(kind,id,data) VALUES(?,?,?) ON CONFLICT(kind,id) DO UPDATE SET data=excluded.data')
      .run(kind, row.id, JSON.stringify(row));
    return row;
  }
  remove(kind: string, id: string) {
    this.db.prepare('DELETE FROM records WHERE kind=? AND id=?').run(kind, id);
  }
  transaction<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const r = fn();
      this.db.exec('COMMIT');
      return r;
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    }
  }
  encrypt(value: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);
    return Buffer.concat([iv, cipher.update(value), cipher.final(), cipher.getAuthTag()]).toString('base64');
  }
  decrypt(value: string): string {
    const b = Buffer.from(value, 'base64');
    const cipher = createDecipheriv('aes-256-gcm', this.key, b.subarray(0, 12));
    cipher.setAuthTag(b.subarray(-16));
    return Buffer.concat([cipher.update(b.subarray(12, -16)), cipher.final()]).toString();
  }
  close() {
    this.db.close();
  }
}
