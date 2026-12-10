import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { once } from 'node:events';
import { expect, it } from 'vitest';
import { PlatformStore } from '../../packages/core/src/platform/store';

it('waits for another process to finish a short SQLite write before committing', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-store-lock-'));
  const store = new PlatformStore(dir);
  const worker = new Worker(
    `
    const {parentPort,workerData}=require('node:worker_threads');
    const {DatabaseSync}=require('node:sqlite');
    const db=new DatabaseSync(workerData);
    db.exec('BEGIN IMMEDIATE');
    parentPort.postMessage('locked');
    setTimeout(()=>{db.exec('COMMIT');db.close();},300);
  `,
    { eval: true, workerData: path.join(dir, 'platform.sqlite') }
  );
  try {
    const exited = once(worker, 'exit');
    await once(worker, 'message');
    const start = Date.now();
    store.put('storage', { id: 'device', values: { confirmed: 'yes' } });
    expect(Date.now() - start).toBeGreaterThanOrEqual(200);
    expect(store.get('storage', 'device')?.values).toEqual({ confirmed: 'yes' });
    await exited;
  } finally {
    await worker.terminate();
    store.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
