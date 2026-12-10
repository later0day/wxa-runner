import fs from 'node:fs/promises';
import path from 'node:path';
import type { RequestHandler } from 'express';
import { labelScriptSource } from '../runtime/scriptSource';

/** Label SDK/bridge sources too: a business error can include their callback frames.
 * File requests and source-map URLs still use the actual server; only diagnostic
 * source names change. Do not retain an extra copy of the large SDK in each device.
 */
export function privateScriptSources(root: string, prefix: string, maxAgeSeconds = 0, publicPath = ''): RequestHandler {
  const directory = path.resolve(root);
  return async (req, res, next) => {
    if (!['GET', 'HEAD'].includes(req.method) || !req.path.endsWith('.js')) return next();
    let relative: string;
    try {
      relative = decodeURIComponent(req.path);
    } catch {
      return next();
    }
    if (relative.split('/').some(segment => segment.startsWith('.'))) return next();
    const file = path.resolve(directory, '.' + relative);
    if (!file.startsWith(directory + path.sep)) return next();
    try {
      const stat = await fs.stat(file);
      if (!stat.isFile()) return next();
      const etag = `W/"sources-v1-${stat.size}-${stat.mtimeMs}"`;
      res.set({ ETag: etag, 'Cache-Control': maxAgeSeconds ? `public, max-age=${maxAgeSeconds}` : 'no-cache' });
      if (req.get('if-none-match') === etag) return void res.status(304).end();
      let source = await fs.readFile(file, 'utf8');
      // A relative map would otherwise resolve against the virtual source name.
      // Keep map fetching on the real control-plane URL, outside Error.stack.
      const physical = new URL(publicPath + prefix + relative, `${req.protocol}://${req.get('host')}`).href;
      source = source.replace(/^(\/\/[#@] sourceMappingURL=)([^\s]+)$/gm, (line, directive, map) =>
        map.startsWith('data:') ? line : directive + new URL(map, physical).href
      );
      if (prefix === '/__baselib__') res.set('SourceMap', physical + '.map');
      if (path.basename(file) === 'sw.js') res.set('Service-Worker-Allowed', '/');
      res.type('js').send(labelScriptSource(source, prefix + relative));
    } catch (error) {
      if (['ENOENT', 'ENOTDIR'].includes((error as NodeJS.ErrnoException).code || '')) return next();
      next(error);
    }
  };
}
