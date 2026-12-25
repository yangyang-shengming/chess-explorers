// Same checks from a fresh checkout on Windows, macOS and GitHub Actions.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../', import.meta.url));
if (Number(process.versions.node.split('.')[0]) < 24) {
  console.error('請使用 Node.js 24 或更新版本，確保內建引擎也跑過測試。');
  process.exit(1);
}
for (const args of [['scripts/sync-course.mjs', '--check'], ['--test']]) {
  const result = spawnSync(process.execPath, args, { cwd, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
