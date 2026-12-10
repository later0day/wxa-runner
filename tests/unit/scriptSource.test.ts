import { describe, expect, it } from 'vitest';
import { labelScriptSource, scriptSourceUrl } from '../../packages/core/src/runtime/scriptSource';

describe('private diagnostic source names', () => {
  it.each([
    ['/__wxa__/service-bootstrap.js?v=1', 'app:///app-service.js'],
    ['/__wxa__/module/pages/index.js?v=2', 'app:///pages/index.js'],
    ['/__wxa__/compiled-service/hotel/app-service.js', 'app:///hotel/app-service.js'],
    ['/__wxa__/compiled-frame/hotel/page-frame.js', 'app:///hotel/page-frame.js'],
    ['/__wxa__/plugin/wx123/1.0/appservice.js', 'app-plugin:///wx123/1.0/appservice.js'],
    ['/__baselib__/WAServiceMainContext.js', 'app-runtime:///baselib/WAServiceMainContext.js'],
    ['/__wxa__/runtime/frame.js', 'app-runtime:///runtime/frame.js'],
    ['/__wxa__/worker.js?id=5', 'app-runtime:///worker.js'],
    ['/game.js', 'app:///game.js']
  ])('%s has a stable diagnostic name without an HTTP origin', (url, expected) => {
    expect(scriptSourceUrl(url)).toBe(expected);
    if (url.startsWith('/__')) {
      expect(scriptSourceUrl('http://localhost:61940/__devices__/private-device/session/private-lease' + url)).toBe(expected);
      expect(scriptSourceUrl('https://platform.example/__apps__/wx123' + url)).toBe(expected);
    }
  });

  it('does not relabel an unrelated external dependency', () => {
    expect(scriptSourceUrl('https://cdn.example/sdk.js?v=1')).toBe('https://cdn.example/sdk.js?v=1');
  });

  it('removes preview namespaces from game and other direct business sources', () => {
    expect(scriptSourceUrl('/__devices__/private-device/session/private-lease/game.js')).toBe('app:///game.js');
    expect(scriptSourceUrl('http://localhost:61940/__devices__/private-device/session/private-lease/part/game.js')).toBe(
      'app:///part/game.js'
    );
    expect(scriptSourceUrl('/__apps__/wx123/game.js')).toBe('app:///game.js');
  });

  it('preserves the original code and map without shifting line or column positions', () => {
    const original = 'throw new Error("diagnostic");\n//# sourceMappingURL=data:application/json;base64,e30=';
    expect(labelScriptSource(original, '/__wxa__/service-bootstrap.js')).toBe(original + '\n//# sourceURL=app:///app-service.js\n');
  });
});
