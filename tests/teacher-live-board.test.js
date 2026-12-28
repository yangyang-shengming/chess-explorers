import test from 'node:test';
import assert from 'node:assert/strict';
import { course } from '../teacher/course-data.js';
import { exercises } from '../course.js';
import { mountLiveBoard, staticBoard } from '../teacher/live-board.js';

// Exercise the mounted controls as one delegated click per action.
function stage(id, reveal = false, session) {
  const container = {};
  mountLiveBoard(container, id, reveal, session);
  function click(key, value) {
    const dataset = {['lb' + key]: value};
    const target = { closest: () => ({ dataset }) };
    assert.ok(container.innerHTML.includes(`data-lb-${key.toLowerCase()}="${value}"`));
    container.onclick({ target, detail: 1 });
  }
  return {
    get html() { return container.innerHTML; },
    click,
    play: (...squares) => squares.forEach(s => click('Square', s)),
  };
}

test('每題都有初始局面、實體擺法及不洩題的課堂棋盤', () => {
  for (const { id } of course.exercises) {
    const preview = staticBoard(id);
    const { html } = stage(id);
    assert.equal((preview.match(/data-lb-square=/g) ?? []).length, 64, id);
    assert.equal((html.match(/data-lb-square=/g) ?? []).length, 64, id);
    assert.doesNotMatch(preview, /<button|lb-danger|lb-goal|lb-mark|lb-lines/, id);
    assert.doesNotMatch(html, /lb-correct|lb-mark|lb-lines|lb-end|undefined/, id);
    if (id === '8A') continue;
    const revealed = stage(id, true).html;
    assert.ok(/lb-correct|lb-mark|lb-lines/.test(revealed), id);
    assert.doesNotMatch(revealed, /data-lb-action="reset"/, id);
  }
});

test('指定的走法能從投影直接完成，也可以重擺', () => {
  for (const task of exercises.filter(e => e.solution || e.line)) {
    const board = stage(task.id);
    const initial = board.html;
    for (const { solution } of task.line ?? [task]) {
      board.play(solution.from, solution.to);
      if (solution.promotion) board.click('Upgrade',solution.promotion);
    }
    assert.match(board.html, /✓ 完成/, task.id);
    assert.match(board.html, /lb-lines/, task.id);
    board.click('Action', 'reset');
    assert.equal(board.html, initial, task.id);
  }
});

test('王的安全格接受多個答案，不能讓王吃被保護的黑車', () => {
  for (const [id, count, target] of [['2A',5,'d2'], ['3C',7,'e3']]) {
    assert.equal(stage(id,true).html.match(/lb-mark/g).length, count);
    const board = stage(id);
    board.play('e2',target);
    assert.match(board.html, /✓ 完成/);
  }
  const board = stage('3B');
  board.play('e1','e2');
  assert.match(board.html, /黑主教守著 e2/);
  assert.doesNotMatch(board.html, /lb-lines/);
  board.play('b2','e2');
  assert.match(board.html, /lb-threat/);
  assert.match(board.html, /e2 白車/);
});

test('點格和判斷答錯可以留在原盤再答', () => {
  const marks = stage('2I');
  marks.play('a3','d2','d2');
  assert.match(marks.html, /找到 1 \/ 2/);
  marks.play('c3');
  assert.match(marks.html, /找齊了/);
  const choice = stage('4C');
  assert.doesNotMatch(choice.html, /lb-danger/);
  choice.click('Choice','stalemate');
  assert.doesNotMatch(choice.html, /lb-danger|lb-correct/);
  choice.click('Choice','mate');
  assert.match(choice.html, /lb-correct/);
  assert.match(choice.html, /lb-danger/);
});

test('投影可比較不同解將與升變，完成馬叉後可換黑方應將', () => {
  const rescue = stage('3A');
  rescue.play('e2','d2');
  assert.match(rescue.html, /d2 白王/);
  assert.doesNotMatch(rescue.html, /lb-threat/);
  const upgrade = stage('5B');
  upgrade.play('a7','a8');
  upgrade.click('Upgrade','n');
  assert.match(upgrade.html, /a8 白馬/);
  upgrade.click('Action','reset');
  upgrade.play('a7','a8');
  upgrade.click('Upgrade','q');
  assert.match(upgrade.html, /a8 白皇后/);
  const fork = stage('6B');
  fork.play('f3','g5');
  fork.click('Action','defend');
  fork.play('h7','h8');
  assert.match(fork.html, /h8 黑王/);
  fork.click('Action','reset');
  assert.match(fork.html, /h7 黑王/);
  assert.match(fork.html, /f3 白馬/);
});

test('雙人對弈可從課堂切到復盤，再回上一手試別的走法', () => {
  const session = {};
  const board = stage('8A',false,session);
  board.play('e2','e4','e7','e5');
  const review = stage('8A',false,session);
  assert.match(review.html, /e5 黑兵/);
  review.click('Action','undo');
  assert.match(review.html, /e7 黑兵/);
  review.click('Action','redo');
  assert.match(review.html, /e5 黑兵/);
  review.click('Action','undo');
  review.play('c7','c5');
  assert.match(review.html, /c5 黑兵/);
  assert.doesNotMatch(review.html, /e5 黑兵/);
  assert.doesNotMatch(stage('8A').html, /c5 黑兵/);
});

test('對弈只替換變動格，走棋、復盤及重來仍和完整重畫相同', () => {
  const full = stage('8A');
  const squares = html => html.match(/<button class="lb-cell[^>]*>.*?<\/button>/g);
  const children = squares(full.html).map(outerHTML => ({outerHTML}));
  assert.equal(children.length, 64);
  let lines = '';
  const grid = {
    children,
    querySelector: () => lines ? {remove() { lines = ''; }} : null,
    insertAdjacentHTML: (_, html) => { lines += html; },
  };
  const caption = {};
  const container = { querySelector: selector => selector === '.lb-grid' ? grid : caption };
  mountLiveBoard(container,'8A',false);
  const initial = container.innerHTML;
  // Fail if even the untouched a8 rook is rewritten.
  Object.freeze(children[0]);
  for (const value of ['e2','e4','e7','e5','undo','redo','reset']) {
    const key = value.length === 2 ? 'Square' : 'Action';
    const dataset = {['lb' + key]: value};
    container.onclick({target: {closest: () => ({dataset})}, detail: 1});
    full.click(key,value);
    assert.equal(container.innerHTML,initial);
    assert.deepEqual(children.map(cell => cell.outerHTML),squares(full.html));
    assert.equal(lines,full.html.match(/<svg class="lb-lines".*?<\/svg>/s)?.[0] ?? '');
    assert.ok(full.html.includes(caption.outerHTML));
  }
});
