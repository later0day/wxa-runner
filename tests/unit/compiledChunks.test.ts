import { describe, expect, it } from 'vitest';
import { compiledChunkRoutes } from '../../packages/core/src/runtime/compiled';

describe('发布包的 webpack 延迟页面上下文', () => {
  function fixture() {
    const scope: any = { wx: {}, __wxRoute: 'original/page', __wxRouteBegin: true, __wxAppCurrentFile__: 'original/page.js' };
    compiledChunkRoutes(scope, ['chunks']);
    scope.wx.chunks = scope.wx.chunks || [];
    const runtime: any = {
      pending: [],
      O(_result: any, _chunks: any, callback: any) {
        if (callback) this.pending.push(callback);
        else this.pending.splice(0).forEach((fn: any) => fn());
      }
    };
    runtime.O.j = () => true;
    scope.wx.chunks.push = (chunk: any) => chunk[2](runtime);
    return { scope, runtime, push: (callback: any) => scope.wx.chunks.push([[], {}, callback]) };
  }
  it('回调恢复调度页面的路由，抛错后恢复触发分包的上下文；保留 runtime.O 属性', () => {
    const { scope, runtime, push } = fixture();
    push((r: any) =>
      r.O(undefined, [1], () => {
        expect(scope.__wxRoute).toBe('original/page');
        expect(scope.__wxRouteBegin).toBe(true);
        scope.__wxRouteBegin = false;
        throw new Error('page failure');
      })
    );
    scope.__wxRoute = 'dependency/page';
    scope.__wxRouteBegin = false;
    expect(() => push((r: any) => r.O())).toThrow('page failure');
    expect(scope.__wxRoute).toBe('dependency/page');
    expect(scope.__wxRouteBegin).toBe(false);
    expect(runtime.O.j()).toBe(true);
  });
  it('重复的 queue = queue || [] 不叠加代理，数组行为保持可用', () => {
    const { scope } = fixture();
    const queue = scope.wx.chunks;
    for (let index = 0; index < 2000; index++) scope.wx.chunks = scope.wx.chunks || [];
    expect(scope.wx.chunks).toBe(queue);
    expect(Array.isArray(queue)).toBe(true);
  });
  it('已有缓存项在消费时使用同样的上下文保护', () => {
    const scope: any = { wx: { chunks: [] }, __wxRoute: 'queued/page', __wxRouteBegin: true };
    compiledChunkRoutes(scope, ['chunks']);
    scope.wx.chunks.push([[], {}, (r: any) => r.O(undefined, [1], () => (scope.observed = scope.__wxRoute))]);
    const runtime: any = {
      jobs: [],
      O(_r: any, _c: any, callback: any) {
        if (callback) this.jobs.push(callback);
        else this.jobs.forEach((fn: any) => fn());
      }
    };
    scope.__wxRoute = 'consumer/package';
    scope.wx.chunks.forEach((chunk: any) => chunk[2](runtime));
    scope.__wxRoute = 'later/package';
    runtime.O();
    expect(scope.observed).toBe('queued/page');
    expect(scope.__wxRoute).toBe('later/package');
  });
});
