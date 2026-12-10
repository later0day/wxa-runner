/**
 * 设备与系统信息：以模拟设备为准，而不是宿主浏览器窗口
 */

import type { DeviceProfile } from '../../types';
import { ApiHandler, ok } from './registry';
import { DeviceCapabilities } from './deviceCapabilities';

export interface SystemApiOptions {
  device: DeviceProfile;
  baseLibVersion: string;
  /** 当前页面可用高度（扣除导航栏、tabBar） */
  windowHeight: () => number;
  /** 当前页面窗口顶部到屏幕顶部的距离，自定义导航栏时为 0 */
  screenTop: () => number;
  capabilities?: DeviceCapabilities;
}

export const NAVIGATION_BAR_HEIGHT = 44;
export const TAB_BAR_HEIGHT = 50;

/** 胶囊按钮位置，外壳绘制和 getMenuButtonBoundingClientRect 共用 */
export function menuButtonRect(device: DeviceProfile) {
  const width = 87;
  const height = 32;
  const top = device.statusBarHeight + 6;
  const right = device.screenWidth - 7;
  return { width, height, top, right, bottom: top + height, left: right - width };
}

export function createSystemApis(options: SystemApiOptions): Record<string, ApiHandler> {
  const { device } = options;
  const fingerprint = device.fingerprint;
  const source = fingerprint?.systemInfo || {};
  const capabilities = options.capabilities || new DeviceCapabilities({ device });
  const pick = (defaults: Record<string, any>) =>
    Object.fromEntries(Object.entries(defaults).map(([key, value]) => [key, source[key] ?? value]));

  const windowInfo = () => {
    const safeBottom = device.screenHeight - device.safeAreaBottom;
    return {
      pixelRatio: device.pixelRatio,
      screenWidth: device.screenWidth,
      screenHeight: device.screenHeight,
      windowWidth: device.screenWidth,
      windowHeight: options.windowHeight(),
      windowTop: 0,
      windowBottom: 0,
      statusBarHeight: device.statusBarHeight,
      safeArea: {
        left: 0,
        right: device.screenWidth,
        top: device.statusBarHeight,
        bottom: safeBottom,
        width: device.screenWidth,
        height: safeBottom - device.statusBarHeight
      },
      safeAreaInsets: { top: device.statusBarHeight, left: 0, right: 0, bottom: device.safeAreaBottom },
      screenTop: options.screenTop()
    };
  };

  const deviceInfo = () => ({
    ...pick({ brand: 'devtools', benchmarkLevel: -1, abi: 'arm64', deviceAbi: 'arm64', cpuType: 'unknown' }),
    ...(source.mode !== undefined ? { mode: source.mode } : {}),
    model: device.model,
    system: device.system,
    platform: device.platform,
    memorySize: fingerprint?.memorySize ?? 4096
  });

  const appBaseInfo = () => ({
    ...pick({
      enableDebug: false,
      language: 'zh_CN',
      version: '8.0.50',
      theme: 'light',
      fontSizeSetting: 16,
      host: { env: 'WeChat', appId: '' }
    }),
    ...Object.fromEntries(
      ['fontSizeScaleFactor', 'appName', 'translateLanguage'].filter(key => source[key] !== undefined).map(key => [key, source[key]])
    ),
    enableDebug: capabilities.debug(),
    SDKVersion: options.baseLibVersion
  });

  const authorizeSetting = () =>
    Object.fromEntries(
      Object.entries(
        pick({
          albumAuthorized: 'authorized',
          bluetoothAuthorized: 'authorized',
          cameraAuthorized: 'authorized',
          locationAuthorized: 'authorized',
          locationReducedAccuracy: false,
          microphoneAuthorized: 'authorized',
          notificationAuthorized: 'authorized',
          notificationAlertAuthorized: 'authorized',
          notificationBadgeAuthorized: 'authorized',
          notificationSoundAuthorized: 'authorized',
          phoneCalendarAuthorized: 'authorized'
        })
      ).map(([key, value]) => [key, key.endsWith('Authorized') && typeof value === 'boolean' ? (value ? 'authorized' : 'denied') : value])
    );

  const systemSetting = () => ({
    ...pick({
      bluetoothEnabled: true,
      locationEnabled: true,
      wifiEnabled: true,
      deviceOrientation: 'portrait'
    }),
    ...(source.microphoneEnabled !== undefined ? { microphoneEnabled: source.microphoneEnabled } : {})
  });

  const systemInfo: ApiHandler = (args, { api }) => {
    switch (args.type) {
      case 'windowInfo':
        return ok(api, windowInfo());
      case 'deviceInfo':
        return ok(api, deviceInfo());
      case 'appBaseInfo':
        return ok(api, appBaseInfo());
      case 'appAuthorizeSetting':
        return ok(api, authorizeSetting());
      case 'systemSetting':
        return ok(api, systemSetting());
    }
    const permissions = authorizeSetting();
    // 3.18.2 queries individual properties, not the grouped type used by older SDKs.
    if (args.type && Object.prototype.hasOwnProperty.call(permissions, args.type)) return ok(api, { [args.type]: permissions[args.type] });
    const info: Record<string, any> = {
      ...source,
      ...deviceInfo(),
      ...windowInfo(),
      ...appBaseInfo(),
      ...systemSetting(),
      ...Object.fromEntries(
        Object.entries(permissions).map(([key, value]) => [key, key.endsWith('Authorized') ? value === 'authorized' : value])
      ),
      network: capabilities.network(),
      networkType: capabilities.network().networkType,
      batteryLevel: capabilities.battery().level,
      isCharging: capabilities.battery().isCharging
    };
    return ok(api, args.type && Object.prototype.hasOwnProperty.call(info, args.type) ? { [args.type]: info[args.type] } : info);
  };

  return {
    getSystemInfo: systemInfo,
    getSystemInfoSync: systemInfo,
    getSystemInfoAsync: systemInfo,
    getWindowInfo: (_args, { api }) => ok(api, windowInfo()),
    getDeviceInfo: (_args, { api }) => ok(api, deviceInfo()),
    getAppBaseInfo: (_args, { api }) => ok(api, appBaseInfo()),
    getAppAuthorizeSetting: (_args, { api }) => ok(api, authorizeSetting()),
    getSystemSetting: (_args, { api }) => ok(api, systemSetting()),
    ...capabilities.apis(),
    getMenuButtonBoundingClientRect: (_args, { api }) => ok(api, menuButtonRect(device)),
    vibrateShort: () => undefined,
    vibrateLong: () => undefined
  };
}
