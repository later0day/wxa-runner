import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { describe, it, expect } from 'vitest';
import { PlatformServer } from '../../packages/core/src/platform/PlatformServer';
import { REPO_ROOT } from '../helpers';
const file = path.join(REPO_ROOT, 'config/app-catalog.json'),
  csv = '/root/.codex/attachments/f1d5cae7-9fd3-47f8-b851-281a12f46a55/模版.csv';
describe('local catalog migration rehearsal', () => {
  it.skipIf(!fs.existsSync(csv) || !fs.existsSync('/root/wxa/apps/catalog'))(
    'migrates all 39 packages and preserves every historical report without changing business verdicts',
    async () => {
      const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-migration-'));
      const catalog = JSON.parse(fs.readFileSync(file, 'utf8'));
      for (const app of catalog.apps) app.projectPath = path.resolve(path.dirname(file), app.projectPath);
      const server = new PlatformServer({
        catalog,
        dataDirectory: root,
        reportDirectory: path.join(REPO_ROOT, 'logs/catalog/apps'),
        port: 0
      });
      try {
        const rows = server.store.list('packages');
        expect(rows.length).toBe(39);
        expect(rows.every(p => p.importedAt === null && p.migratedAt)).toBe(true);
        const result = server.importFingerprints(fs.readFileSync(csv, 'utf8'), '模版.csv');
        expect(result.imported).toBe(519);
        expect(server.importFingerprints(fs.readFileSync(csv, 'utf8'), 'repeat').imported).toBe(0);
        for (const pkg of rows) {
          const report = path.join(REPO_ROOT, 'logs/catalog/apps', pkg.appid + '.json');
          if (fs.existsSync(report)) expect(pkg.validation).toEqual(JSON.parse(fs.readFileSync(report, 'utf8')));
          if (pkg.integrity.state === 'incomplete') expect(pkg.state).toBe('blocked');
        }
        expect(() => new PlatformServer({ catalog, dataDirectory: root, port: 0 })).toThrow(/占用/);
        if (process.env.WXA_PLATFORM_AUDIT) {
          fs.mkdirSync(path.dirname(process.env.WXA_PLATFORM_AUDIT), { recursive: true });
          fs.writeFileSync(
            process.env.WXA_PLATFORM_AUDIT,
            JSON.stringify(
              {
                checkedAt: new Date().toISOString(),
                apps: rows.length,
                complete: rows.filter(p => p.state === 'ready').length,
                blocked: rows.filter(p => p.state !== 'ready').map(p => ({ appid: p.appid, name: p.name, issues: p.integrity.issues })),
                historicalReports: rows.filter(p => p.validation).length,
                fingerprints: result,
                existingBusinessFailures: 'reports/catalog/LOADING_REPAIRS_6.md'
              },
              null,
              2
            )
          );
        }
      } finally {
        await server.close();
        fs.rmSync(root, { recursive: true, force: true });
      }
    }
  );
});
