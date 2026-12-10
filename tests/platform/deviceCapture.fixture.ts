// Controlled documentation/test data. Never a physical device capture.
const ok = (value: any) => ({ status: 'success', value });
export const captureFixture = () => ({
  kind: 'wxa-device-capture',
  schemaVersion: 1,
  environment: 'wechat-device',
  capturedAt: new Date().toISOString(),
  results: {
    getSystemInfoSync: ok({
      model: 'Fixture phone',
      platform: 'ios',
      screenWidth: 390,
      screenHeight: 844,
      pixelRatio: 3,
      memorySize: 4096
    }),
    getDeviceInfo: ok({
      model: 'Fixture phone',
      platform: 'ios',
      memorySize: 6144,
      cpuType: 'fixture-cpu',
      abi: 'arm64',
      deviceAbi: 'arm64'
    }),
    getAppBaseInfo: ok({ version: '8.0.60', SDKVersion: '3.10.0' }),
    getRendererUserAgent: ok({ userAgent: 'Fixture MicroMessenger/8.0.60' }),
    getNetworkType: ok({ networkType: 'wifi', signalStrength: 51 }),
    getConnectedWifi: ok({ wifi: { SSID: 'Controlled fixture', BSSID: '02:00:00:00:00:01', secure: true, signalStrength: 51 } }),
    getLocalIPAddress: ok({ localip: '192.0.2.2', netmask: '255.255.255.0' }),
    getBatteryInfo: ok({ level: 0, isCharging: false, isLowPowerModeEnabled: true }),
    getScreenBrightness: ok({ value: 0 }),
    checkIsOpenAccessibility: ok({ open: false }),
    'getLocation:wgs84': ok({ latitude: 31.23, longitude: 121.47, accuracy: 12 }),
    'getLocation:gcj02': ok({ latitude: 31.24, longitude: 121.48, accuracy: 13 })
  } as Record<string, any>
});
