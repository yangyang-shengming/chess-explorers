import assert from 'node:assert/strict';
import test from 'node:test';
import { categories, puzzles } from '../puzzles.js';
import { exercises, lessons } from '../course.js';
import { startPuzzle, tryMove } from '../rules.js';

test('題號不重複，每個任務都有題目', () => {
  assert.equal(new Set(puzzles.map((puzzle) => puzzle.id)).size, puzzles.length);
  for (const category of categories) {
    assert.ok(puzzles.some((puzzle) => puzzle.category === category.id));
  }
});

for (const puzzle of puzzles) {
  test(`${puzzle.id} ${puzzle.title}`, () => {
    const position = startPuzzle(puzzle);
    const { from, to } = puzzle.solution;
    assert.equal(position.turn(), 'w');
    assert.equal(position.inCheck(), puzzle.category === 'rescue');
    assert.equal(position.get(from).color, 'w');

    const result = tryMove(position, puzzle, from, to);
    assert.equal(result.state, 'success');
    assert.equal(position.get(to).color, 'w');
    assert.equal(position.get(from), undefined);
    if (puzzle.category === 'delivery') assert.equal(to, puzzle.target);
    if (puzzle.category === 'fork') {
      assert.equal(position.inCheck(), true);
      const blackRook = position.findPiece({ type: 'r', color: 'b' })[0];
      assert.ok(position.attackers(blackRook, 'w').includes(to));
    }
  });
}

test('被擋住的車不能越過棋子，局面可以直接再試', () => {
  const puzzle = puzzles.find((item) => item.id === '1B');
  const position = startPuzzle(puzzle);
  const initial = position.fen();
  const blocked = tryMove(position, puzzle, 'e1', 'e4');
  assert.equal(blocked.state, 'illegal');
  assert.match(blocked.text, /黑兵/);
  assert.equal(position.fen(), initial);
  assert.equal(tryMove(position, puzzle, 'b1', 'e4').state, 'success');
});

test('合法移王和仍在受將的走法會得到不同回饋', () => {
  const puzzle = puzzles.find((item) => item.id === '3A');
  const position = startPuzzle(puzzle);
  const initial = position.fen();
  assert.equal(tryMove(position, puzzle, 'e2', 'd2').state, 'incomplete');
  assert.equal(tryMove(position, puzzle, 'e2', 'e1').state, 'illegal');
  assert.equal(position.fen(), initial);
  assert.equal(tryMove(position, puzzle, 'c1', 'e3').state, 'success');
  assert.equal(startPuzzle(puzzle).fen(), initial);
});

test('練習將死時，分得出逼和、會被吃、還能逃和還沒將軍', () => {
  const mate = exercises.find(({ id }) => id === '4A');
  const attempt = (from, to) => {
    const position = startPuzzle(mate);
    const result = tryMove(position, mate, from, to);
    assert.equal(position.fen(), mate.fen, '走錯時棋盤不變');
    return result;
  };
  assert.match(attempt('g6', 'f7').title, /逼和/);
  assert.match(attempt('g6', 'h7').text, /吃掉 h7 的皇后/);
  assert.match(attempt('g6', 'e8').text, /跑到 h7/);
  assert.match(attempt('g6', 'g5').text, /還沒有將軍/);

  const counts = {};
  for (const { from, to } of startPuzzle(mate).moves({ verbose: true })) {
    const { state, title } = tryMove(startPuzzle(mate), mate, from, to);
    assert.equal(state === 'success', from === 'g6' && to === 'g7');
    counts[title] = (counts[title] ?? 0) + 1;
  }
  assert.equal(counts['逼和，變成平手了'], 7);

  const [approach, finish] = exercises.find(({ id }) => id === '7A').line;
  const position = startPuzzle(exercises.find(({ id }) => id === '7A'));
  assert.match(tryMove(position, approach, 'g5', 'g6').text, /逼和/);
  position.move(approach.solution);
  position.move(approach.reply);
  assert.match(tryMove(position, finish, 'g5', 'f5').text, /跑到 g8、h8/);
});

test('一般題目不會套用將死的回饋，孩子看到的題目不用難懂的術語', () => {
  const delivery = exercises.find(({ id }) => id === '1A');
  assert.equal(tryMove(startPuzzle(delivery), delivery, 'd2', 'd5').text, delivery.incomplete);
  const words = JSON.stringify([lessons, exercises]);
  for (const term of ['受將', '應將', '合法走法', '異色', '孤王']) assert.ok(!words.includes(term), term);
});

test('沒照題目走，卻直接將死或逼和時，先說清楚發生什麼事', () => {
  const attempt = (id, from, to) => {
    const item = exercises.find((exercise) => exercise.id === id), position = startPuzzle(item);
    const result = tryMove(position, item, from, to);
    assert.equal(result.state, 'incomplete');
    assert.equal(position.fen(), startPuzzle(item).fen(), '棋盤不變，可以馬上再試');
    return result;
  };
  for (const to of ['h2', 'h4', 'h6']) {
    const { title, text } = attempt('7B', 'f4', to);
    assert.match(title, /^將死/);
    assert.match(text, /就贏了.*f5 和 g4/);
  }
  assert.match(attempt('7B', 'f4', 'e4').title, /逼和/);
  assert.match(attempt('1C', 'c2', 'g6').title, /逼和/);
  assert.equal(attempt('5B', 'h1', 'h2').title, '再想一個走法');
  // 每一題沒照題目走的每一步都掃一次：將死和逼和一定會說出來。
  for (const item of exercises.filter(({ solution, ending }) => solution && !ending)) {
    for (const { from, to, promotion } of startPuzzle(item).moves({ verbose: true })) {
      if (item.feedback?.[from + to]) continue;
      const after = startPuzzle(item);
      after.move({ from, to, promotion });
      const { state, title } = tryMove(startPuzzle(item), item, from, to, promotion);
      if (state === 'success') continue;
      assert.equal(/^將死/.test(title), after.isCheckmate(), item.id + from + to);
      assert.equal(/^逼和/.test(title), after.isStalemate(), item.id + from + to);
    }
  }
});
