import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { compiledScriptScope } from '../../packages/core/src/project/compiledScript';
import { deferCompiledRequires } from '../../packages/core/src/project/compiledRequires';

describe('phone entry registration order', () => {
  function run(code: string, options: { priority?: string; initializers?: string[]; lazyPages?: string[] } = {}) {
    const scope: any = { __wxaCompiledRequestedModule: options.priority, console, factories: {}, cache: {}, seen: [] };
    scope.define = (id: string, factory: Function) => (scope.factories[id] = factory);
    scope.require = (id: string): any => {
      if (id in scope.cache) return scope.cache[id];
      if (!scope.factories[id]) throw new Error('missing ' + id);
      const module = { exports: {} };
      scope.cache[id] = module.exports;
      scope.factories[id](scope.require, module, module.exports);
      return (scope.cache[id] = module.exports);
    };
    vm.runInNewContext(compiledScriptScope(deferCompiledRequires(code, options.initializers, options.lazyPages)), scope);
    return scope;
  }
  it('forward dependency exists before its first factory executes; Page route is preserved', () => {
    const result = run(`
      __wxRoute='first/page';__wxRouteBegin=true;__wxAppCurrentFile__='first/page.js';
      define('first',function(require,module){seen.push([__wxRoute,__wxRouteBegin,__wxAppCurrentFile__,require('later')]);__wxRouteBegin=false;});require('first');
      __wxRoute='second/page';__wxRouteBegin=true;__wxAppCurrentFile__='second/page.js';
      define('later',function(require,module){module.exports=42;});
      define('second',function(){seen.push([__wxRoute,__wxRouteBegin,__wxAppCurrentFile__]);});require('second');
    `);
    expect(result.seen).toEqual([
      ['first/page', true, 'first/page.js', 42],
      ['second/page', true, 'second/page.js']
    ]);
    expect(result.__wxRoute).toBe('second/page');
  });
  it('SDK cache and circular dependencies still determine factory execution', () => {
    const result = run(`
      define('a',function(require,module,exports){seen.push('a');exports.value=1;exports.b=require('b');});require('a');
      define('b',function(require,module,exports){seen.push('b');exports.a=require('a').value;});require('b');require('a');
    `);
    expect(result.seen).toEqual(['a', 'b']);
    expect(result.cache.a.b.a).toBe(1);
  });
  it('only standalone program entries move; nested calls and used return values stay synchronous', () => {
    const result = run(`
      define('value',function(require,module){module.exports=7;});
      var immediate=require('value');seen.push(immediate);
      function nested(){return require('value');}seen.push(nested());
      var text="require('absent');";var pattern=/require[(]'absent'[)]/;
    `);
    expect(result.seen).toEqual([7, 7]);
    expect(result.text).toBe("require('absent');");
  });
  it('real initialization errors stop execution and are not replaced with defaults', () => {
    expect(() =>
      run(
        "define('broken',function(){throw new Error('real failure')});require('broken');define('next',function(){seen.push('wrong')});require('next');"
      )
    ).toThrow('real failure');
  });
  it('preserves early app initialization before the first forward component entry', () => {
    const result = run(`define('app',function(){seen.push('app')});require('app');seen.push('after-app');
      define('component',function(require){seen.push(require('late'))});require('component');
      define('late',function(require,module){module.exports='late'});`);
    expect(result.seen).toEqual(['app', 'after-app', 'late']);
  });
  it('cross-package requests initialize the requested provider before eager consumers', () => {
    const code = `define('consumer',function(){if(!globalThis.ready)throw new Error('not initialized');seen.push('consumer')});require('consumer');
      define('provider',function(){globalThis.ready=true;seen.push('provider')});`;
    expect(() => run(code)).toThrow('not initialized');
    expect(run(code, { priority: 'provider' }).seen).toEqual(['provider', 'consumer']);
    expect(run(code, { initializers: ['provider'] }).seen).toEqual(['provider', 'consumer']);
  });
  it('retains real failures for a requested lazy page without executing unrelated pages', () => {
    const result = run(
      `
      __wxRoute='part/broken';__wxRouteBegin=true;__wxAppCurrentFile__='part/broken.js';
      define('part/broken.js',function(){throw new Error('broken page')});require('part/broken.js');
      __wxRoute='part/good';__wxRouteBegin=true;__wxAppCurrentFile__='part/good.js';
      define('part/good.js',function(){seen.push([__wxRoute,__wxRouteBegin,__wxAppCurrentFile__])});require('part/good.js');
      define('helper',function(){seen.push('helper')});require('helper');
    `,
      { lazyPages: ['part/broken', 'part/good'] }
    );
    expect(result.seen).toEqual(['helper']);
    result.__wxRoute = 'caller';
    result.__wxaCompiledPageEntries.get('part/good')();
    expect(result.seen).toEqual(['helper', ['part/good', true, 'part/good.js']]);
    expect(result.__wxRoute).toBe('caller');
    expect(() => result.__wxaCompiledPageEntries.get('part/broken')()).toThrow('broken page');
    expect(result.__wxRoute).toBe('caller');
  });
});
