import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { FileStore } from '../../packages/core/src/server/FileStore';
import { restoreFileStore, saveFileStore } from '../../packages/core/src/server/filePersistence';
const directories: string[] = [];
const directory = () => {
  const p = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-file-persistence-'));
  directories.push(p);
  return p;
};
afterEach(() => {
  vi.restoreAllMocks();
  for (const p of directories.splice(0)) fs.rmSync(p, { recursive: true, force: true });
});
it('migrates legacy arrays and base64 files, preserving bytes, names and metadata across restart', () => {
  const root = directory(),
    a = new FileStore(['/user']);
  a.write('/user/cache', new Uint8Array([0, 1, 255]));
  fs.writeFileSync(path.join(root, 's.json'), JSON.stringify(a.snapshot(bytes => Buffer.from(bytes).toString('base64'))));
  const b = new FileStore();
  restoreFileStore(b, root, 's');
  saveFileStore(b, root, 's');
  const index = JSON.parse(fs.readFileSync(path.join(root, 's.json'), 'utf8'));
  expect(index.format).toBe(2);
  const c = new FileStore();
  restoreFileStore(c, root, 's');
  expect(c.snapshot()).toEqual(a.snapshot());
});
it('writes only new binary data and small metadata, rather than re-encoding a large existing cache', () => {
  const root = directory(),
    a = new FileStore(['/user']);
  a.write('/user/large', new Uint8Array(8 * 1024 * 1024));
  saveFileStore(a, root, 's');
  const old = fs.readdirSync(path.join(root, 's.files'))[0],
    stat = fs.statSync(path.join(root, 's.files', old));
  const spy = vi.spyOn(fs, 'writeFileSync');
  a.write('/user/small', 'hello');
  saveFileStore(a, root, 's');
  expect(spy.mock.calls.reduce((sum, [, data]) => sum + Buffer.byteLength(data as any), 0)).toBeLessThan(2048);
  expect(fs.statSync(path.join(root, 's.files', old)).mtimeMs).toBe(stat.mtimeMs);
  const b = new FileStore();
  restoreFileStore(b, root, 's');
  expect(b.read('/user/large').length).toBe(8 * 1024 * 1024);
  expect(Buffer.from(b.read('/user/small')).toString()).toBe('hello');
});
it('persists rename and removal, and only collects obsolete blobs after a committed manifest', () => {
  const root = directory(),
    a = new FileStore(['/user']);
  a.write('/user/a', 'original');
  saveFileStore(a, root, 's');
  a.execute('rename', { oldPath: '/user/a', newPath: '/user/b' });
  saveFileStore(a, root, 's');
  const b = new FileStore();
  restoreFileStore(b, root, 's');
  expect(Buffer.from(b.read('/user/b')).toString()).toBe('original');
  a.write('/user/b', 'replacement');
  const rename = fs.renameSync.bind(fs);
  vi.spyOn(fs, 'renameSync').mockImplementation((from, to) => {
    if (String(to).endsWith('s.json')) throw Error('disk failure');
    return rename(from, to);
  });
  expect(() => saveFileStore(a, root, 's')).toThrow('disk failure');
  const c = new FileStore();
  restoreFileStore(c, root, 's');
  expect(Buffer.from(c.read('/user/b')).toString()).toBe('original');
  vi.restoreAllMocks();
  saveFileStore(a, root, 's');
  a.remove('/user/b', { dir: false });
  saveFileStore(a, root, 's');
  expect(fs.readdirSync(path.join(root, 's.files'))).toEqual([]);
});
it('refuses binary references outside the device cache directory', () => {
  const root = directory();
  fs.writeFileSync(
    path.join(root, 's.json'),
    JSON.stringify({ format: 2, entries: [['/file', { dir: false, blob: '../../secret.key' }]] })
  );
  expect(() => restoreFileStore(new FileStore(), root, 's')).toThrow('Invalid device file reference');
});
