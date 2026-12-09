import { parse } from 'acorn';
import path from 'node:path';

/** Phone packages interleave define() with eager entry require() calls. Register
 * all factories first, then execute those entries in their original route scope.
 * Calls inside factories and calls whose return value is used stay synchronous. */
export function deferCompiledRequires(code: string, initializers: string[] = [], lazyPages: string[] = []): string {
  let program;
  try {
    program = parse(code, { ecmaVersion: 'latest', allowReturnOutsideFunction: true });
  } catch {
    // Leave unsupported syntax to the browser; never hide its execution error.
    return code;
  }
  const entries = program.body.filter(node => {
    if (node.type !== 'ExpressionStatement') return false;
    const call = node.expression;
    return (
      call.type === 'CallExpression' &&
      call.callee.type === 'Identifier' &&
      call.callee.name === 'require' &&
      call.arguments.length === 1 &&
      call.arguments[0].type === 'Literal' &&
      typeof call.arguments[0].value === 'string'
    );
  });
  if (!entries.length && !initializers.length) return code;
  const modules = new Map<string, { position: number; factory: any; deps?: string[] }>();
  for (const node of program.body) {
    if (node.type !== 'ExpressionStatement' || node.expression.type !== 'CallExpression') continue;
    const call = node.expression;
    if (
      call.callee.type === 'Identifier' &&
      call.callee.name === 'define' &&
      call.arguments[0]?.type === 'Literal' &&
      typeof call.arguments[0].value === 'string' &&
      call.arguments[1]?.type === 'FunctionExpression'
    ) {
      modules.set(call.arguments[0].value, { position: node.start, factory: call.arguments[1] });
    }
  }
  const dependencies = (id: string) => {
    const module = modules.get(id)!;
    if (module.deps) return module.deps;
    const deps: string[] = [];
    const stack: any[] = [module.factory.body];
    while (stack.length) {
      const node = stack.pop();
      if (
        node.type === 'CallExpression' &&
        node.callee.type === 'Identifier' &&
        node.callee.name === 'require' &&
        node.arguments[0]?.type === 'Literal' &&
        typeof node.arguments[0].value === 'string'
      ) {
        const requested = node.arguments[0].value;
        const resolved = requested.startsWith('.') ? path.posix.join(path.posix.dirname(id), requested) : requested.replace(/^\//, '');
        const key = modules.has(resolved) ? resolved : resolved + '.js';
        if (modules.has(key)) deps.push(key);
      }
      for (const value of Object.values(node)) {
        if (Array.isArray(value))
          for (const child of value) {
            if (child?.type) stack.push(child);
          }
        else if (value && typeof value === 'object' && 'type' in value) stack.push(value);
      }
    }
    return (module.deps = deps);
  };
  // Keep early App initialization synchronous unless a cross-package require
  // explicitly requests a provider before this package executes its entries.
  const firstForwardEntry = entries.findIndex(entry => {
    if (entry.type !== 'ExpressionStatement' || entry.expression.type !== 'CallExpression') return false;
    const literal = entry.expression.arguments[0];
    if (literal.type !== 'Literal' || typeof literal.value !== 'string') return false;
    const stack = [literal.value],
      visited = new Set<string>();
    while (stack.length) {
      const id = stack.pop()!;
      if (visited.has(id) || !modules.has(id)) continue;
      visited.add(id);
      if (modules.get(id)!.position > entry.start) return true;
      stack.push(...dependencies(id));
    }
    return false;
  });
  for (const [index, entry] of [...entries.entries()].reverse()) {
    const expression = code.slice(entry.start, entry.end).replace(/;\s*$/, '');
    const id = (entry.expression as any).arguments[0].value as string;
    const page = lazyPages.includes(id.replace(/\.js$/, '')) ? id.replace(/\.js$/, '') : null;
    code = code.slice(0, entry.start) + `__wxaQueueEntry(()=>${expression},${index},${JSON.stringify(page)});` + code.slice(entry.end);
  }
  return `const __wxaEntries=[];const __wxaInitializers=${JSON.stringify(initializers)};const __wxaPriority=globalThis.__wxaCompiledRequestedModule;const __wxaRoute=()=>({__wxRoute:globalThis.__wxRoute,__wxRouteBegin:globalThis.__wxRouteBegin,__wxAppCurrentFile__:globalThis.__wxAppCurrentFile__});const __wxaQueueEntry=(call,index,page)=>{const route=__wxaRoute();const scoped=()=>{const previous=__wxaRoute();Object.assign(globalThis,route);try{return call();}finally{Object.assign(globalThis,previous);}};if(page){const pages=globalThis.__wxaCompiledPageEntries||(globalThis.__wxaCompiledPageEntries=new Map());pages.set(page,scoped);return;}if(!__wxaPriority&&!__wxaInitializers.length&&(${firstForwardEntry}<0||index<${firstForwardEntry}))return call();__wxaEntries.push(scoped);};\n${code}\nfor(const id of [...__wxaInitializers,...(__wxaPriority?[__wxaPriority]:[])])require(id);for(const entry of __wxaEntries)entry();`;
}
