import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { chromium, type Browser, type Page } from 'playwright';
import { rewriteH5 } from '../../packages/core/src/platform/h5';
import { chromeLaunchOptions, e2eReady } from './runner';

const prefix = '/__devices__/fixture/session/00000000-0000-0000-0000-000000000001';
const target = 'https://business.example/verify';
describe.skipIf(!e2eReady)('H5 visible loading state', () => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await chromium.launch({ ...chromeLaunchOptions, args: ['--no-sandbox'] });
  });
  afterAll(async () => {
    await browser?.close();
  });
  async function fixture(html: string, run: (page: Page, release: () => void) => Promise<void>) {
    const page = await browser.newPage();
    let release!: () => void;
    const held = new Promise<void>(resolve => {
      release = resolve;
    });
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.pathname === '/verify')
        return route.fulfill({ contentType: 'text/html; charset=utf-8', body: rewriteH5(html, 'text/html', target, prefix) });
      if (url.pathname.endsWith('/held.js')) {
        await held;
        return route.fulfill({ contentType: 'application/javascript', body: 'window.scriptFinished=true' });
      }
      if (url.pathname.endsWith('/fail.css')) return route.abort('failed');
      if (url.pathname.endsWith('/image'))
        return route.fulfill({
          contentType: 'image/svg+xml',
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="red"/></svg>'
        });
      return route.abort('failed');
    });
    try {
      await page.goto('http://h5.localhost/verify', { waitUntil: 'commit' });
      await run(page, release);
    } finally {
      release();
      await page.close();
    }
  }
  it('shows loading before a parser-blocking script completes', async () => {
    await fixture('<!doctype html><head><script src="/held.js"></script></head><body><h1>业务验证</h1></body>', async (page, release) => {
      await page.locator('[data-wxa-h5-status="loading"]').waitFor({ state: 'visible' });
      expect(await page.evaluate(() => (window as any).scriptFinished)).toBeUndefined();
      release();
      await page.locator('h1').waitFor({ state: 'visible' });
      await page.locator('[data-wxa-h5-status]').waitFor({ state: 'detached' });
    });
  });
  it('does not treat invisible or offscreen elements as a rendered page', async () => {
    await fixture(
      '<!doctype html><head></head><body><div id="main"><div style="opacity:0"><button>隐藏按钮</button></div><p style="position:fixed;top:20000px">屏幕外文字</p><div style="visibility:hidden"><img src="/image"></div><p id="visible" style="display:none">真正可见内容</p></div></body>',
      async page => {
        await page.waitForLoadState('domcontentloaded');
        await page.locator('[data-wxa-h5-status="loading"]').waitFor({ state: 'visible' });
        await page.locator('#visible').evaluate(node => ((node as HTMLElement).style.display = 'block'));
        await page.locator('[data-wxa-h5-status]').waitFor({ state: 'detached' });
      }
    );
  });
  it('keeps a visible resource error when CSS fails before DOMContentLoaded', async () => {
    await fixture(
      '<!doctype html><head><link rel="stylesheet" href="/fail.css"><script src="/held.js"></script></head><body><div id="main"></div></body>',
      async (page, release) => {
        await page.locator('[data-wxa-h5-status="failed"]').waitFor({ state: 'visible' });
        release();
        await page.waitForLoadState('domcontentloaded');
        expect(await page.locator('[data-wxa-h5-status]').innerText()).toContain('资源加载失败');
      }
    );
  });
  it('rewrites dynamically assigned images once and preserves the upstream query', async () => {
    await fixture('<!doctype html><head></head><body><div id="main"></div></body>', async page => {
      await page.waitForLoadState('domcontentloaded');
      const result = await page.evaluate(async () => {
        const image = new Image();
        image.src = 'https://images.example/image?imageView2/2/w/300/q/80';
        const original = image.src;
        image.src = original;
        document.getElementById('main')!.append(image);
        await image.decode();
        return { original, actual: image.getAttribute('src'), width: image.naturalWidth };
      });
      expect(result.original).toBe('https://images.example/image?imageView2/2/w/300/q/80');
      expect(result.actual).toBe('http://h5.localhost' + prefix + '/__h5__/https/images.example/image?imageView2/2/w/300/q/80');
      expect(result.width).toBe(8);
      await page.locator('[data-wxa-h5-status]').waitFor({ state: 'detached' });
    });
  });
});
