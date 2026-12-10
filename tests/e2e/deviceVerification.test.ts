import path from 'node:path';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { e2eReady, startRunner } from './runner';
const { buildSync } = createRequire(new URL('../../packages/core/package.json', import.meta.url))('esbuild');

describe.skipIf(!e2eReady)('generic probe on actual WeChat SDK 3.18.2', () => {
  it('renders the reusable page and executes all 11 checks without treating missing data as success', async () => {
    const runner = await startRunner(path.resolve('examples/device-capture'), { baseLibVersion: '3.18.2', chromeArgs: ['--no-sandbox'] });
    try {
      const frame = await runner.open('/');
      await frame.getByText('通用验证（11 类 / 22 个应用检查项）', { exact: true }).waitFor({ state: 'visible' });
      const source = buildSync({
        entryPoints: ['examples/device-capture/verify.js'],
        bundle: true,
        platform: 'browser',
        format: 'iife',
        globalName: 'Probe',
        write: false
      }).outputFiles[0].text;
      const report: any = await runner.page.evaluate(async source => {
        const win = (window as any).__wxaHost.serviceWindow();
        const probe = Function(source + ';return Probe;')();
        const v = probe.createVerification(win.wx, {
          environment: 'runner',
          networkDetails: true,
          location: true,
          accelerometer: true,
          observeMs: 50,
          timeoutMs: 1500
        });
        try {
          return await v.run();
        } finally {
          await v.close();
        }
      }, source);
      expect(report.checks).toHaveLength(11);
      expect(report.applicationChecks).toHaveLength(22);
      expect(report.apiContractsComplete).toBe(false);
      expect(report.business.identity).toBe('BLOCKED');
      for (const id of ['location', 'wifi', 'localip', 'profile', 'risk'])
        expect(report.checks.find((c: any) => c.id === id).status).not.toBe('PASS');
      for (const id of ['captureEvent', 'recordingEvent', 'memoryEvent', 'accelerometerEvent'])
        expect(report.checks.find((c: any) => c.id === id).status).not.toBe('PASS');
      // Run the actual page button and observe its full asynchronous lifecycle.
      await frame.getByText('开始通用验证（至少观察 20 秒）', { exact: true }).click();
      await frame.waitForFunction(
        () => document.querySelectorAll('.summary')[1]?.textContent?.includes('wxa-device-verification'),
        undefined,
        { timeout: 35000 }
      );
      expect(await frame.locator('.summary').nth(1).textContent()).toContain('NOT_TRIGGERED');
      // Exercise the actual bindtap path; the SDK must not become a valid business login.
      await frame.getByText('点击验证资料接口（不代表登录有效）', { exact: true }).click();
      // Wait for this click's completed response, not the report from the
      // preceding 20-second probe which is already rendered.
      await frame.waitForFunction(() => {
        const report = document.querySelectorAll('.summary')[1]?.textContent;
        if (!report) return false;
        try {
          return JSON.parse(report).checks.find((c: any) => c.id === 'profile')?.evidence?.identityVerified === false;
        } catch {
          return false;
        }
      });
      const rendered = await frame.locator('.summary').nth(1).textContent();
      expect(rendered).toContain('"identity": "BLOCKED"');
    } finally {
      await runner.close();
    }
  }, 60000);
});
