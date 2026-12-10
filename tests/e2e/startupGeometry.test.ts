import { afterEach, describe, expect, it } from 'vitest';
import { e2eReady, startRunner, type Runner } from './runner';

describe.skipIf(!e2eReady)('first business fingerprint geometry', () => {
  let runner: Runner | undefined;
  afterEach(async () => {
    await runner?.close();
    runner = undefined;
  });
  it.each([
    { name: 'custom navigation with native tabs', customNavigation: true, customTabs: false, height: 760 },
    { name: 'custom navigation with custom tabs', customNavigation: true, customTabs: true, height: 844 },
    { name: 'native navigation with native tabs', customNavigation: false, customTabs: false, height: 669 }
  ])('$name is ready before App.onLaunch', async ({ customNavigation, customTabs, height }) => {
    runner = await startRunner(
      {
        'app.json': {
          pages: ['pages/index/index', 'pages/other/index'],
          tabBar: {
            custom: customTabs,
            list: [
              { pagePath: 'pages/index/index', text: 'Home' },
              { pagePath: 'pages/other/index', text: 'Other' }
            ]
          }
        },
        'app.js': 'App({onLaunch(){this.first={system:wx.getSystemInfoSync().windowHeight,window:wx.getWindowInfo().windowHeight};}});',
        'pages/index/index.json': { navigationStyle: customNavigation ? 'custom' : 'default' },
        'pages/index/index.wxml': '<view>Startup geometry</view>',
        'pages/index/index.js':
          'Page({read(){return {first:getApp().first,ready:{system:wx.getSystemInfoSync().windowHeight,window:wx.getWindowInfo().windowHeight}};}});',
        'pages/other/index.wxml': '<view>Other</view>',
        'pages/other/index.js': 'Page({});'
      },
      {
        baseLibVersion: '3.18.2',
        chromeArgs: ['--no-sandbox'],
        device: { screenWidth: 390, screenHeight: 844, pixelRatio: 3, statusBarHeight: 47, safeAreaBottom: 34 }
      }
    );
    await runner.open('/');
    const observed = await runner.page.evaluate(() => window.__wxa_test_api__.callPageMethod('read'));
    expect(observed).toEqual({ first: { system: height, window: height }, ready: { system: height, window: height } });
  });
});
