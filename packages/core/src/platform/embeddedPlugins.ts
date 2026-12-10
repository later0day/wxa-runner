import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'acorn';

/** Compiled archives may bundle plugins in their owning package instead of __plugin_cache__. */
export function embeddedPluginInspector(root: string, meta: any) {
  const registrations = new Map<string, Set<string>>();
  const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');
  return (declaration: any) => {
    const provider = declaration.provider;
    if (!/^wx[0-9a-f]{16}$/.test(provider)) return false;
    const owner = (declaration.subpackage || '').replace(/^\/+|\/+$/g, '');
    const prefix = owner && owner !== '__APP__' ? owner + '/' : '';
    if (prefix && (path.posix.normalize(prefix) !== prefix || prefix.includes('\\'))) return false;
    const services: string[] = (meta.serviceFiles || []).filter((file: string) => file === prefix + 'app-service.js');
    const frames: string[] = (meta.frameFiles || []).filter(
      (file: string) => file === prefix + 'app-wxss.js' || file === prefix + 'page-frame.js'
    );
    try {
      const manifest = JSON.parse(read(prefix + '__plugin__/' + provider + '/plugin.json'));
      if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) return false;
      if (!frames.some(file => read(file).includes(provider))) return false;
      return services.some(file => {
        if (!registrations.has(file)) {
          const found = new Set<string>();
          const ast = parse(read(file), { ecmaVersion: 'latest', allowReturnOutsideFunction: true }) as any;
          for (const statement of ast.body) {
            const call = statement.type === 'ExpressionStatement' && statement.expression;
            if (call?.type !== 'CallExpression' || call.callee?.name !== 'definePlugin') continue;
            const [id, factory] = call.arguments;
            if (typeof id?.value !== 'string' || factory?.type !== 'FunctionExpression') continue;
            const expressions = factory.body.body
              .filter((node: any) => node.type === 'ExpressionStatement')
              .map((node: any) => node.expression);
            const entry = expressions.some(
              (node: any) =>
                node.type === 'CallExpression' &&
                node.callee?.name === 'define' &&
                node.arguments[0]?.value === 'index.js' &&
                node.arguments[1]?.type === 'FunctionExpression'
            );
            const exports = expressions.some(
              (node: any) =>
                node.type === 'AssignmentExpression' &&
                node.left?.type === 'MemberExpression' &&
                node.left.object?.name === 'module' &&
                node.left.property?.name === 'exports'
            );
            if (entry && exports) found.add(id.value);
          }
          registrations.set(file, found);
        }
        return registrations.get(file)!.has('plugin://' + provider);
      });
    } catch {
      return false;
    }
  };
}
