// Synchronize only the current PR branch. Never switch branches or discard work.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const cwd = fileURLToPath(new URL('../',import.meta.url));
const git = (...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
function stop(reason) {
  console.error(reason);
  process.exit(1);
}

const branch = git('branch','--show-current');
if (!branch || branch === 'main') stop('先在自己的工作目錄切到 PR 的來源分支。');
if (git('status','--porcelain')) stop('有尚未交付的修改，保留原狀。請先查看 git status。');
const remote = 'origin/' + branch;
git('fetch','origin','refs/heads/main:refs/remotes/origin/main',
  'refs/heads/'+branch+':refs/remotes/'+remote);
const [ahead,behind]=git('rev-list','--left-right','--count','HEAD...'+remote).split(/\s+/).map(Number);
console.log(branch+'  ·  GitHub '+git('rev-parse',remote));
if (ahead) stop('本機有 '+ahead+' 筆遠端尚未收錄的提交。請核對雙方提交紀錄，已保留本機版本。');
if (behind) git('merge','--ff-only',remote);
if (git('rev-parse','HEAD')!==git('rev-parse',remote)) stop('版本不符，請重新核對 PR。');
console.log('本機已對齊這次抓取的遠端版本。');
console.log(git('log','--format=%h %an · %s','-6','origin/main..HEAD'));
console.log('預覽  node scripts/preview.mjs\n檢查  node scripts/check.mjs');
