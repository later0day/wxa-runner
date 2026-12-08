/** 核对每个提交的完整 patch、Git 对象、merge 和文件在最终版本中的去向。 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';

const git = (args, options = {}) => execFileSync('git', args, { maxBuffer: 64 * 1024 * 1024, ...options });
const str = args => git(args).toString().trim();
const head = str(['rev-parse', process.argv[2] || 'HEAD']);
const commits = str(['rev-list', '--reverse', '--topo-order', head]).split('\n');
const output = path.resolve('reports/commit-content');
fs.mkdirSync(output, { recursive: true });
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-commit-audit-'));
const env = { ...process.env, GIT_INDEX_FILE: path.join(temp, 'index') };
const empty = str(['hash-object', '-t', 'tree', '--stdin']);
const treeEntries = ref =>
  new Map(
    git(['ls-tree', '-r', '-z', ref])
      .toString()
      .split('\0')
      .filter(Boolean)
      .map(entry => {
        const tab = entry.indexOf('\t');
        const [mode, type, hash] = entry.slice(0, tab).split(' ');
        return [entry.slice(tab + 1), { mode, type, hash }];
      })
  );
const current = treeEntries(head);
const historicalPaths = new Set();
const results = [];
const rounds = [];
const lastChanges = new Map();

try {
  for (const [index, commit] of commits.entries()) {
    const parents = str(['show', '-s', '--format=%P', commit]).split(' ').filter(Boolean);
    const subject = str(['show', '-s', '--format=%s', commit]);
    const date = str(['show', '-s', '--format=%cI', commit]);
    const tree = str(['rev-parse', `${commit}^{tree}`]);
    const patch = git(['diff', '--binary', '--full-index', '--no-renames', parents[0] || empty, commit]);
    git(['read-tree', parents[0] || empty], { env });
    if (patch.length) git(['apply', '--cached', '--binary', '--whitespace=nowarn', '-'], { env, input: patch });
    const replayedTree = git(['write-tree'], { env }).toString().trim();
    const rehashedCommit = git(['hash-object', '-t', 'commit', '--stdin'], { input: git(['cat-file', 'commit', commit]) })
      .toString()
      .trim();
    const raw = git(['diff', '--raw', '--no-abbrev', '--no-renames', '-z', parents[0] || empty, commit])
      .toString()
      .split('\0');
    const files = [];
    for (let i = 0; i < raw.length - 1; i += 2) {
      const [oldMode, newMode, before, after, action] = raw[i].slice(1).split(' ');
      const file = raw[i + 1];
      historicalPaths.add(file);
      const final = current.get(file);
      if (!lastChanges.has(file)) lastChanges.set(file, str(['log', '-1', '--format=%H', head, '--', file]));
      let fate;
      if (action === 'D') fate = final ? '本次删除，最终已恢复' : '最终仍删除';
      else if (!final) fate = '最终缺失';
      else if (final.hash === after && final.mode === newMode) fate = '与本次提交逐字节一致';
      else fate = '最终版本不同，见后续修改';
      files.push({
        path: file,
        action,
        oldMode,
        newMode,
        before,
        after,
        final: final ?? null,
        lastChangingCommit: lastChanges.get(file),
        fate
      });
    }
    let mergeTree = null;
    if (parents.length === 2) mergeTree = str(['merge-tree', '--write-tree', ...parents]).split('\n')[0];
    const commitObjectValid = rehashedCommit === commit;
    const patchReplays = replayedTree === tree;
    const mergeMatches = mergeTree === null || mergeTree === tree;
    results.push({
      number: index + 1,
      commit,
      parents,
      date,
      subject,
      tree,
      replayedTree,
      commitObjectValid,
      patchReplays,
      mergeMatches,
      patchSha256: createHash('sha256').update(patch).digest('hex'),
      addedLines: patch
        .toString()
        .split('\n')
        .filter(line => line.startsWith('+') && !line.startsWith('+++')).length,
      removedLines: patch
        .toString()
        .split('\n')
        .filter(line => line.startsWith('-') && !line.startsWith('---')).length,
      files
    });
    // 主线每轮交付（含 squash 和 merge）单独提供索引，避免把侧分支提交漏掉。
    if (!commitObjectValid || !patchReplays || !mergeMatches) throw new Error(`提交核对失败: ${commit}`);
  }

  const firstParent = new Set(str(['rev-list', '--first-parent', head]).split('\n'));
  for (const result of results) if (firstParent.has(result.commit)) rounds.push(result.commit);
  const missingPaths = [...historicalPaths].filter(file => !current.has(file));
  const manifest = JSON.parse(fs.readFileSync('RESTORED_FILES.json', 'utf8'));
  const baseFiles = treeEntries(manifest.baseCommit);
  const missingBasePaths = [...baseFiles.keys()].filter(file => !current.has(file));
  const modifiedBaseFiles = [...baseFiles]
    .filter(([file, entry]) => current.has(file) && current.get(file).hash !== entry.hash)
    .map(([file]) => file);
  const restored = manifest.files.map(item => {
    const expected = git(['rev-parse', `${item.lastPresentChange}:${item.path}`])
      .toString()
      .trim();
    return { path: item.path, expected, actual: current.get(item.path)?.hash, matches: current.get(item.path)?.hash === expected };
  });
  const summary = {
    auditedHead: head,
    baseVersion: manifest.baseVersion,
    commits: results.length,
    deliveryRounds: rounds.length,
    mergeCommits: results.filter(item => item.parents.length > 1).length,
    validCommitObjects: results.filter(item => item.commitObjectValid).length,
    matchingPatches: results.filter(item => item.patchReplays).length,
    matchingMerges: results.filter(item => item.parents.length > 1 && item.mergeMatches).length,
    historicalPaths: historicalPaths.size,
    missingPaths,
    restoredFiles: restored.length,
    restoredFilesMatch: restored.filter(item => item.matches).length,
    baseVersionFiles: baseFiles.size,
    missingBasePaths,
    modifiedBaseFiles,
    commitsContainingRemovedLines: results.filter(item => item.removedLines > 0).length,
    scope: '完整性指 Git 对象和增量可重放、历史文件可追溯；版本不同不等于功能缺失，也不证明每条旧代码仍在执行。'
  };
  const data = { summary, rounds, restored, commits: results };
  fs.writeFileSync(path.join(output, 'audit.json'), JSON.stringify(data, null, 2) + '\n');
  const escape = value => value.replaceAll('|', '\\|').replaceAll('\n', ' ');
  let report = `# 逐 commit 内容核对\n\n审计快照：\`${head}\`，基于 ${manifest.baseVersion}。\n\n`;
  report += `共 ${summary.commits} 个提交、${summary.deliveryRounds} 轮主线交付、${summary.mergeCommits} 个 merge。`;
  report += `提交对象 ${summary.validCommitObjects}/${summary.commits} 有效，patch ${summary.matchingPatches}/${summary.commits} 完整重放，merge ${summary.matchingMerges}/${summary.mergeCommits} 一致。\n\n`;
  report += `历史涉及 ${summary.historicalPaths} 个文件路径，当前缺少 ${missingPaths.length} 个；恢复清单 ${summary.restoredFilesMatch}/${summary.restoredFiles} 与原始 Git blob 一致。\n\n`;
  report += `0.11.0 基线共 ${baseFiles.size} 个文件，当前缺少 ${missingBasePaths.length} 个；基线文件内容有变化的路径仅为：${modifiedBaseFiles.map(file => '`' + file + '`').join('、')}。其余基线文件内容完全一致。\n\n`;
  report +=
    '**范围说明：** 此处检查内容和版本去向，不把代码字面变化当作功能丢失。存在于历史中的旧版本可以从 Git 取回；当前代码保留后续修复，不能同时执行所有互相替代的历史实现。\n\n';
  report +=
    '之前恢复的是 22 个已消失的完整文件路径；现存文件内部历次删除的旧行没有全部插回 0.11.0。每个提交的删除行数和完整 diff 均有记录。恢复的 realLogin.ts 仍是旧模块，0.11.0 的服务使用 devtoolsLogin.ts；app.wxss 在 less 插件开启时由 app.less 覆盖。\n\n';
  report += '| 轮次 | Commit | 日期 | 内容 | 文件 | 新增/删除行 | 对象/patch/merge |\n| --- | --- | --- | --- | ---: | ---: | --- |\n';
  for (const item of results)
    report += `| ${firstParent.has(item.commit) ? '主线' : '侧分支'} ${item.number} | [${item.commit.slice(0, 7)}](#commit-${item.commit.slice(0, 7)}) | ${item.date.slice(0, 10)} | ${escape(item.subject)} | ${item.files.length} | +${item.addedLines}/-${item.removedLines} | 通过 |\n`;
  for (const item of results) {
    report += `\n<a id="commit-${item.commit.slice(0, 7)}"></a>\n\n## ${item.number}. ${escape(item.subject)}\n\n`;
    report += `Commit：\`${item.commit}\`；父提交：${item.parents.map(p => '`' + p.slice(0, 7) + '`').join('、') || '根提交'}。\n\n`;
    report += '| 操作 | 文件 | 当前内容去向 |\n| --- | --- | --- |\n';
    for (const file of item.files)
      report += `| ${file.action} | \`${file.path}\` | ${file.fate}；最终修改 \`${file.lastChangingCommit.slice(0, 7)}\` |\n`;
  }
  fs.writeFileSync(path.join(output, 'audit.md'), report);
  console.log(JSON.stringify(summary, null, 2));
  if (missingPaths.length || missingBasePaths.length || restored.some(item => !item.matches)) process.exitCode = 1;
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
