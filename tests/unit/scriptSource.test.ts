import { describe, expect, it } from 'vitest';
import { diagnosticResourcePath, labelScriptSource, scriptSourceUrl } from '../../packages/core/src/runtime/scriptSource';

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

describe('inline diagnostic sources', () => {
  it('labels executable callbacks without changing JSON data or external script tags', async () => {
    const { labelInlineScriptSources } = await import('../../packages/core/src/runtime/scriptSource');
    const html =
      '<script>function callback(){throw new Error("real failure")}</script><script type="application/json">{"api":"/real"}</script><script src="/sdk.js"></script><script type="module">export const value=1;</script>';
    const labelled = labelInlineScriptSources(
      html,
      '/__devices__/secret-device/session/secret-lease/__wxa__/webview/pages/index/index.html'
    );
    expect(labelled).toContain(
      'function callback(){throw new Error("real failure")}\n//# sourceURL=app-runtime:///webview/pages/index/index.html#inline-1'
    );
    expect(labelled).toContain('<script type="application/json">{"api":"/real"}</script>');
    expect(labelled).toContain('<script src="/sdk.js"></script>');
    expect(labelled).toContain('#inline-2');
    expect(labelled).not.toMatch(/secret-device|secret-lease|localhost/);
  });
  it('removes preview and file sessions only from runner-owned file errors', () => {
    expect(
      diagnosticResourcePath('https://platform.example/__devices__/d/session/lease/__wxa__/tmp/filesession/image.png?token=secret')
    ).toBe('app-runtime:///tmp/image.png');
    expect(diagnosticResourcePath('http://[')).toBe('http://[');
    expect(diagnosticResourcePath('assets/missing.png')).toBe('assets/missing.png');
    expect(diagnosticResourcePath('https://upstream.example/image.png?id=12')).toBe('https://upstream.example/image.png?id=12');
  });
});
