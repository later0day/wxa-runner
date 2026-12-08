import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../tests/fixtures/uni-app/', import.meta.url));
for (const args of [
  ['ci', '--no-audit', '--no-fund'],
  ['run', 'build:mp-weixin']
]) {
  execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', args, { cwd, stdio: 'inherit' });
}
