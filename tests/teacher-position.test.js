import assert from 'node:assert/strict';
import test from 'node:test';
import { exercises } from '../course.js?v=realm-1';
import { checkExample, Position } from '../teacher/3d/position.js?v=realm-1';

const puzzle = (id) => exercises.find((item) => item.id === id);

function play(model, from, to, promotion) {
  model.tap(from);
  assert.equal(model.selected, from);
  assert.ok(model.targets.includes(to));
  model.tap(to, promotion);
  assert.equal(model.selected, null);
  assert.deepEqual(model.targets, []);
}

test('教師棋盤可示範每一道指定走法，也能退回題目起點', () => {
  for (const item of exercises.filter((item) => item.solution)) {
    const model = new Position(item);
    const before = model.chess.fen();
    const { from, to, promotion } = item.solution;
    assert.equal(model.objective, item.objective, item.id);
    assert.deepEqual(model.hint, item.hint, item.id);
    assert.equal(model.canUndo, false);
    play(model, from, to, promotion);
    assert.equal(model.complete, true, item.id);
    assert.equal(model.message, item.success, item.id);
    assert.deepEqual(model.lastMove, { from, to });
    assert.equal(model.canUndo, true);
    model.undo();
    assert.equal(model.chess.fen(), before, item.id);
    assert.equal(model.lastMove, null);
    assert.equal(model.complete, false);
    assert.equal(model.message, '');
    assert.equal(model.canUndo, false);
  }
});

test('選棋、換棋、取消選取，非法走法或未達任務都不動棋盤', () => {
  const item = puzzle('1B');
  const model = new Position(item);
  model.tap('e2');
  assert.equal(model.selected, null);
  model.tap('b1');
  model.tap('e1');
  assert.equal(model.selected, 'e1');
  assert.ok(!model.targets.includes('e4'));
  model.tap('e4');
  assert.equal(model.message, item.feedback.e1e4);
  assert.equal(model.selected, 'e1');
  model.tap('e2');
  assert.equal(model.message, item.incomplete);
  assert.equal(model.chess.fen(), item.fen);
  assert.equal(model.canUndo, false);
  model.tap('e1');
  assert.equal(model.selected, null);
  assert.deepEqual(model.targets, []);
  const knight = new Position(puzzle('2E'));
  knight.tap('d4');
  knight.tap('f5');
  assert.equal(knight.message, puzzle('2E').feedback.d4f5);
  knight.tap('f3');
  assert.equal(knight.complete, true);
});

test('找格題只記正確落點，點重複格子不增加進度，悔棋一次退一格', () => {
  for (const [id, targets] of [
    ['2B', ['b3', 'b5', 'c2', 'c6', 'e2', 'e6', 'f3', 'f5']],
    ['2C', ['c2', 'b3']],
    ['2H', ['d1', 'e1']],
    ['2I', ['d2', 'c3']],
    ['6W', ['c3']],
  ]) {
    const item = puzzle(id);
    const model = new Position(item);
    const before = model.chess.fen();
    model.tap('a3');
    assert.equal(model.message, item.incomplete);
    assert.equal(model.canUndo, false);
    for (const target of targets) {
      assert.equal(model.complete, false);
      model.tap(target);
      model.tap(target);
    }
    assert.equal(model.complete, true);
    assert.deepEqual(model.marks, targets);
    assert.equal(model.message, item.success);
    assert.equal(model.lastMove, null);
    assert.equal(model.chess.fen(), before);
    model.undo();
    assert.deepEqual(model.marks, targets.slice(0, -1));
    assert.equal(model.complete, false);
    assert.equal(model.canUndo, targets.length > 1);
  }
});

test('任選安全格解將，判斷題只接受選項並可重答', () => {
  const rescue = new Position(puzzle('3C'));
  rescue.tap('e2');
  rescue.tap('d3');
  assert.equal(rescue.complete, false);
  rescue.tap('e1');
  assert.equal(rescue.complete, true);
  assert.equal(rescue.chess.inCheck(), false);
  for (const id of ['4B', '4C']) {
    const item = puzzle(id);
    const model = new Position(item);
    model.tap('h8');
    assert.equal(model.selected, null);
    model.answer('play');
    assert.equal(model.message, item.incomplete);
    assert.equal(model.canUndo, false);
    model.answer(item.choice.correct);
    model.answer('play');
    assert.equal(model.message, item.success);
    assert.equal(model.complete, true);
    model.undo();
    assert.equal(model.message, '');
    assert.equal(model.complete, false);
    assert.equal(model.canUndo, false);
  }
});

test('升變只顯示一個落點，選棋前保留盤面，選錯可以重試', () => {
  const item = puzzle('5B');
  const model = new Position(item);
  model.tap('a7');
  assert.deepEqual(model.targets, ['a8']);
  assert.equal(model.tap('a8'), 'promote');
  assert.equal(model.message, '');
  assert.equal(model.selected, 'a7');
  assert.equal(model.chess.fen(), item.fen);
  model.tap('a8', 'r');
  assert.equal(model.message, item.incomplete);
  assert.equal(model.chess.fen(), item.fen);
  assert.equal(model.canUndo, false);
  model.tap('a8', 'q');
  assert.equal(model.chess.get('a8').type, 'q');
  assert.equal(model.complete, true);
  const free = new Position({ match: true, fen: item.fen });
  play(free, 'a7', 'a8', 'n');
  assert.equal(free.chess.get('a8').type, 'n');
  assert.match(free.message, /棋子不足/);
  assert.equal(free.complete, true);
  free.undo();
  assert.equal(free.chess.fen(), item.fen);
  assert.equal(free.complete, false);
});

test('7A 切換目標與提示，第一步連同黑王回應一起復原', () => {
  const item = puzzle('7A');
  const model = new Position(item);
  const [first, second] = item.line;
  assert.equal(model.objective, item.objective);
  assert.deepEqual(model.hint, first.hint);
  play(model, 'e5', 'f6');
  const middle = model.chess.fen();
  assert.equal(model.objective, second.objective);
  assert.deepEqual(model.hint, second.hint);
  assert.deepEqual(model.lastMove, first.reply);
  assert.equal(model.complete, false);
  assert.equal(model.chess.turn(), 'w');
  play(model, 'g5', 'g7');
  assert.equal(model.complete, true);
  assert.equal(model.chess.isCheckmate(), true);
  model.undo();
  assert.equal(model.chess.fen(), middle);
  assert.equal(model.message, first.success);
  assert.deepEqual(model.lastMove, first.reply);
  model.undo();
  assert.equal(model.chess.fen(), item.fen);
  assert.equal(model.objective, item.objective);
  assert.deepEqual(model.hint, first.hint);
  assert.equal(model.canUndo, false);
});

test('自由示範與 8A 共用雙人規則，將死後可悔棋另走', () => {
  for (const item of [undefined, puzzle('8A')]) {
    const model = new Position(item);
    assert.doesNotMatch(model.objective, /儲存|存入|對局庫/);
    assert.equal(model.hint, null);
    play(model, 'f2', 'f3');
    play(model, 'e7', 'e5');
    play(model, 'g2', 'g4');
    play(model, 'd8', 'h4');
    assert.equal(model.complete, true);
    assert.deepEqual(model.danger, { king: 'e1', color: 'w', attackers: ['h4'], mate: true });
    assert.match(model.message, /黑方將死獲勝/);
    assert.doesNotMatch(model.message, /復盤|存入/);
    model.tap('e1');
    assert.equal(model.selected, null);
    model.undo();
    assert.equal(model.danger, null);
    assert.deepEqual(model.lastMove, { from: 'g2', to: 'g4' });
    assert.equal(model.complete, false);
    play(model, 'b8', 'c6');
    assert.equal(model.chess.turn(), 'w');
  }
});

test('自由示範可判定逼和，重複局面依課程規則第五次才自動和棋', () => {
  const draw = new Position({ match: true, fen: puzzle('7B').fen });
  play(draw, 'f4', 'f5');
  assert.match(draw.message, /逼和/);
  assert.equal(draw.complete, true);
  assert.equal(draw.danger, null);
  const repeat = new Position();
  for (let i = 1; i <= 4; i++) {
    play(repeat, 'g1', 'f3');
    play(repeat, 'g8', 'f6');
    play(repeat, 'f3', 'g1');
    play(repeat, 'f6', 'g8');
    assert.equal(repeat.complete, i === 4);
  }
  assert.match(repeat.message, /五次/);
  repeat.undo();
  play(repeat, 'f6', 'h5');
  assert.equal(repeat.complete, false);
});

test('白后在 a8 將軍，選取 e8 黑王和嘗試走入攻擊線都不解除警示', () => {
  const model = new Position({ match: true, fen: '4k3/Q7/8/8/8/8/8/6K1 w - - 0 1' });
  const check = { king: 'e8', color: 'b', attackers: ['a8'], mate: false };
  assert.equal(model.danger, null);
  play(model, 'a7', 'a8');
  assert.deepEqual(model.danger, check);
  model.tap('e8');
  assert.equal(model.selected, 'e8');
  assert.equal(model.message, '');
  assert.deepEqual(model.danger, check);
  model.tap('d8');
  assert.equal(model.selected, 'e8');
  assert.ok(model.message);
  assert.deepEqual(model.danger, check);
  model.tap('e7');
  assert.equal(model.danger, null);
  model.undo();
  assert.deepEqual(model.danger, check);
  model.undo();
  assert.equal(model.danger, null);
});

test('3A 擋住將軍後白王解除警示，6B 過關後黑王仍被馬將軍', () => {
  const rescue = new Position(puzzle('3A'));
  const check = { king: 'e2', color: 'w', attackers: ['e8'], mate: false };
  assert.deepEqual(rescue.danger, check);
  play(rescue, 'c1', 'e3');
  assert.equal(rescue.danger, null);
  rescue.undo();
  assert.deepEqual(rescue.danger, check);

  const fork = new Position(puzzle('6B'));
  play(fork, 'f3', 'g5');
  assert.equal(fork.complete, true);
  assert.equal(fork.message, puzzle('6B').success);
  assert.deepEqual(fork.danger, { king: 'h7', color: 'b', attackers: ['g5'], mate: false });
  fork.undo();
  assert.equal(fork.danger, null);
});

test('判斷題區分逼和與將死，雙將能同時找出兩枚攻擊棋', () => {
  assert.equal(new Position(puzzle('4B')).danger, null);
  assert.deepEqual(new Position(puzzle('4C')).danger, {
    king: 'h8', color: 'b', attackers: ['g7'], mate: true,
  });
  const double = new Position({ match: true, fen: '4k3/8/8/8/8/8/4B3/4R1K1 w - - 0 1' });
  play(double, 'e2', 'b5');
  assert.deepEqual(double.danger.attackers.sort(), ['b5', 'e1']);
});

test('4C 答對才顯示將死警示，答錯或復原時隱藏', () => {
  const model = new Position(puzzle('4C'));
  assert.equal(model.danger.mate, true);
  assert.equal(model.visibleDanger, null);
  model.answer('stalemate');
  assert.equal(model.visibleDanger, null);
  model.answer('mate');
  assert.deepEqual(model.visibleDanger, model.danger);
  model.undo();
  assert.equal(model.visibleDanger, null);
  assert.equal(model.danger.mate, true);
});

test('白后在 a8 將軍，黑后可從 d7 到 d8 或 c8 擋將，悔棋後恢復警示', () => {
  const model = new Position(checkExample);
  const check = { king: 'e8', color: 'b', attackers: ['a8'], mate: false };
  assert.deepEqual(model.visibleDanger, check);
  for (const to of ['d8', 'c8']) {
    play(model, 'd7', to);
    assert.equal(model.visibleDanger, null);
    assert.equal(model.escapedCheck, true);
    model.undo();
    assert.equal(model.escapedCheck, false);
    assert.equal(model.chess.fen(), checkExample.fen);
    assert.deepEqual(model.visibleDanger, check);
  }
});

test('第 75 回合自動和棋時，不會再提示下一方解將', () => {
  const model = new Position({ match: true, fen: '4k3/Q7/8/8/8/8/8/6K1 w - - 149 76' });
  play(model, 'a7', 'a8');
  assert.ok(model.danger);
  assert.equal(model.complete, true);
  assert.match(model.message, /和棋/);
  assert.equal(model.visibleDanger, null);
});
