import { describe, expect, it } from 'vitest';
import { compiledDefine } from '../../packages/core/src/runtime/compiled';

describe('phone component factory route ownership', () => {
  it('restores caller state after nested component factories, helper factories, and errors', () => {
    const scope: any = { __wxRoute: 'entry', __wxRouteBegin: true, __wxAppCurrentFile__: 'entry.js' };
    const factories = new Map<string, Function>();
    const define = compiledDefine(scope, (id: string, factory: Function) => factories.set(id, factory), []);
    const seen: unknown[] = [];
    const snapshot = () => [scope.__wxRoute, scope.__wxRouteBegin, scope.__wxAppCurrentFile__];
    define(
      'child.js',
      () => {
        seen.push(snapshot());
        scope.__wxRouteBegin = false;
      },
      { isComponent: true }
    );
    define(
      'parent.js',
      () => {
        seen.push(snapshot());
        factories.get('child.js')!();
        seen.push(snapshot());
      },
      { isComponent: true }
    );
    factories.get('parent.js')!();
    expect(seen).toEqual([
      ['parent', true, 'parent.js'],
      ['child', true, 'child.js'],
      ['parent', true, 'parent.js']
    ]);
    expect(snapshot()).toEqual(['entry', true, 'entry.js']);
    define('helper.js', () => {
      expect(snapshot()).toEqual(['entry', true, 'entry.js']);
    });
    factories.get('helper.js')!();
    define(
      'broken.js',
      () => {
        throw new Error('original failure');
      },
      { isPage: true }
    );
    expect(() => factories.get('broken.js')!()).toThrow('original failure');
    expect(snapshot()).toEqual(['entry', true, 'entry.js']);
  });
});
