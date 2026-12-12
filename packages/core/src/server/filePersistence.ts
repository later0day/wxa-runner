import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { FileStore } from './FileStore';
/** Read-only operations must not serialize and rewrite the entire device cache. */
export function fileOperationWrites(operation: string) {
  return !['readFile', 'readCompressedFile', 'stat', 'access', 'readdir', 'getFileInfo'].includes(operation);
}
interface SavedNode {
  node: object;
  blob?: string;
}
const saved = new WeakMap<FileStore, Map<string, SavedNode>>();
const validBlob = /^[a-f0-9]{64}\.bin$/;
/** Commit immutable binary files first, then atomically replace the small manifest.
 * Unchanged files are never re-encoded or rewritten. The old base64 format is read on migration. */
export function saveFileStore(files: FileStore, directory: string, session: string) {
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  const target = path.join(directory, session + '.json');
  const binaryDirectory = path.join(directory, session + '.files');
  fs.mkdirSync(binaryDirectory, { recursive: true, mode: 0o700 });
  const previous = saved.get(files),
    next = new Map<string, SavedNode>(),
    blobs = new Set<string>();
  const entries = [...files.entries()].map(([name, node]) => {
    let blob = previous?.get(name)?.node === node ? previous.get(name)!.blob : undefined;
    if (!node.dir && !blob) {
      blob = createHash('sha256').update(node.data).digest('hex') + '.bin';
      const file = path.join(binaryDirectory, blob);
      if (!fs.existsSync(file)) {
        fs.writeFileSync(file + '.tmp', node.data, { mode: 0o600 });
        fs.renameSync(file + '.tmp', file);
      }
    }
    if (blob) blobs.add(blob);
    next.set(name, { node, blob });
    return [name, { dir: node.dir, mtime: node.mtime, etag: node.etag, ...(blob ? { blob } : {}) }];
  });
  fs.writeFileSync(target + '.tmp', JSON.stringify({ format: 2, entries }), { mode: 0o600 });
  fs.renameSync(target + '.tmp', target);
  saved.set(files, next);
  // Only discard obsolete data after the replacement manifest has committed.
  // A crash before here leaves harmless orphan files, never dangling references.
  for (const name of fs.readdirSync(binaryDirectory))
    if (validBlob.test(name) && !blobs.has(name)) fs.unlinkSync(path.join(binaryDirectory, name));
}
export function restoreFileStore(files: FileStore, directory: string, session: string) {
  const file = path.join(directory, session + '.json');
  if (!fs.existsSync(file)) return;
  const snapshot = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (Array.isArray(snapshot)) {
    files.restore(snapshot, data => new Uint8Array(Buffer.from(data, 'base64')));
    return;
  }
  if (snapshot.format !== 2 || !Array.isArray(snapshot.entries)) throw new Error('Unsupported device file manifest');
  const blobs = new Map<string, string>();
  files.restore(
    snapshot.entries.map(([name, node]: any) => {
      if (!node.dir && (typeof node.blob !== 'string' || !validBlob.test(node.blob))) throw new Error('Invalid device file reference');
      if (node.blob) blobs.set(name, node.blob);
      return [name, { dir: node.dir, mtime: node.mtime, etag: node.etag, data: node.dir ? '' : node.blob }];
    }),
    blob => (blob ? fs.readFileSync(path.join(directory, session + '.files', blob)) : new Uint8Array(0))
  );
  saved.set(files, new Map([...files.entries()].map(([name, node]) => [name, { node, blob: blobs.get(name) }])));
}
