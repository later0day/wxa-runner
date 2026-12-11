import fs from 'node:fs';
import path from 'node:path';
import { FileStore } from './FileStore';
/** Read-only operations must not serialize and rewrite the entire device cache. */
export function fileOperationWrites(operation: string) {
  return !['readFile', 'readCompressedFile', 'stat', 'access', 'readdir', 'getFileInfo'].includes(operation);
}
/** Acknowledged file changes survive runner shutdown; binary payloads stay compact. */
export function saveFileStore(files: FileStore, directory: string, session: string) {
  fs.mkdirSync(directory, { recursive: true });
  const target = path.join(directory, session + '.json');
  fs.writeFileSync(target + '.tmp', JSON.stringify(files.snapshot(bytes => Buffer.from(bytes).toString('base64'))));
  fs.renameSync(target + '.tmp', target);
}
export function restoreFileStore(files: FileStore, directory: string, session: string) {
  const file = path.join(directory, session + '.json');
  if (fs.existsSync(file)) files.restore(JSON.parse(fs.readFileSync(file, 'utf8')), data => new Uint8Array(Buffer.from(data, 'base64')));
}
