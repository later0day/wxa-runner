import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import * as tar from 'tar';
const run = promisify(execFile);
/** Adapts existing backup/catalog importers. Does not duplicate wxapkg decoding. */
export async function prepareImportedProject(root: string, input: any, repository: string, sourcePath: string) {
  let source = sourcePath;
  const files = (directory: string): string[] =>
    fs.readdirSync(directory, { withFileTypes: true }).flatMap(e => {
      const f = path.join(directory, e.name);
      if (e.isSymbolicLink()) throw new Error('归档不允许符号链接');
      return e.isDirectory() ? files(f) : [f];
    });
  const sourceFiles = fs.statSync(source).isDirectory() ? files(source) : [source];
  const archive = sourceFiles.find(f => {
    const fd = fs.openSync(f, 'r'),
      b = Buffer.alloc(2);
    fs.readSync(fd, b, 0, 2, 0);
    fs.closeSync(fd);
    return (b[0] === 31 && b[1] === 139) || f.endsWith('.tar');
  });
  if (archive) {
    source = path.join(root, 'unpacked');
    fs.mkdirSync(source, { recursive: true });
    let total = 0,
      invalid = '';
    await tar.t({
      file: archive,
      strict: true,
      onReadEntry: entry => {
        if (
          path.posix.isAbsolute(entry.path) ||
          entry.path.includes('\\') ||
          entry.path.split('/').includes('..') ||
          !['File', 'Directory', 'ExtendedHeader', 'GlobalExtendedHeader'].includes(entry.type)
        )
          invalid = '不安全的归档条目';
        total += entry.size;
        if (total > 10 * 1024 ** 3) invalid = '归档解压超过 10 GiB';
      }
    });
    if (invalid) throw new Error(invalid);
    await tar.x({ file: archive, cwd: source, strict: true });
  }
  const all = files(source);
  const manifest = all.find(f => path.basename(f) === 'manifest.json');
  if (manifest) {
    const target = path.join(root, 'project');
    await run(process.execPath, [path.join(repository, 'scripts/import-wxapkg.mjs'), manifest, '--out', target], {
      maxBuffer: 8 * 1024 * 1024
    });
    return target;
  }
  const project = all.find(f => ['wxa.compiled.json', 'wxa.game.json', 'project.config.json'].includes(path.basename(f)));
  if (project && !all.some(f => f.endsWith('.wxapkg'))) return path.dirname(project);
  if (!/^wx[\da-f]{16}$/.test(input.appid || '') || !String(input.version || '')) throw new Error('手机备份导入需要 appid 和明确版本');
  const appRoot = path.join(root, 'source', input.appid),
    packagesDir = path.join(appRoot, 'packages');
  fs.mkdirSync(packagesDir, { recursive: true });
  fs.mkdirSync(path.join(packagesDir, 'firstParty'), { recursive: true });
  const packages: any[] = [],
    pageIndexes: string[] = [];
  for (const f of all) {
    let name: string;
    if (f.endsWith('.wxapkg')) {
      const normalized = f.split(path.sep).join('/');
      name = normalized.includes('/appbrand/pkg/')
        ? normalized.split('/appbrand/pkg/')[1]
        : normalized.includes('/firstParty/')
          ? 'firstParty/' + path.basename(f)
          : normalized.includes('/general/')
            ? 'general/' + path.basename(f)
            : 'general/' + path.basename(f);
      if (!/_[0-9]+\.wxapkg$/.test(name)) name = name.replace(/\.wxapkg$/, '_' + input.version + '.wxapkg');
      packages.push({ name, bytes: fs.statSync(f).size });
    } else if (/\.(idx|pagesidx)$/.test(f) && path.basename(f).includes(input.appid)) {
      name = path.basename(f);
      pageIndexes.push(name);
    } else continue;
    const destination = path.join(packagesDir, name);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    if (fs.existsSync(destination) && !fs.readFileSync(destination).equals(fs.readFileSync(f))) throw new Error('归档内文件冲突 ' + name);
    fs.copyFileSync(f, destination);
  }
  if (!packages.length) throw new Error('归档没有 wxapkg 或受支持项目');
  fs.writeFileSync(
    path.join(appRoot, 'archive.json'),
    JSON.stringify({
      appid: input.appid,
      name: input.name || input.appid,
      version: String(input.version),
      directory: packagesDir,
      packages,
      pageIndexes
    })
  );
  const catalog = path.join(root, 'catalog.json'),
    out = path.join(root, 'projects');
  await run(process.execPath, [path.join(repository, 'scripts/import-app-catalog.mjs'), path.join(root, 'source'), out, catalog], {
    cwd: repository,
    maxBuffer: 8 * 1024 * 1024
  });
  const row = JSON.parse(fs.readFileSync(catalog, 'utf8')).apps[0];
  if (row?.state !== 'ready') throw new Error(row?.error || '原有导入器未能完整校验包');
  return path.resolve(path.dirname(catalog), row.projectPath);
}
