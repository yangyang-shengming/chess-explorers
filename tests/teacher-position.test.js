import assert from 'node:assert/strict';
import test from 'node:test';
import { exercises } from '../course.js?v=realm-1';
import { checkExample, Position } from '../teacher/3d/position.js?v=realm-1';
import { attackPaths } from '../teacher/3d/attacks.js?v=realm-1';
import { coverage } from '../teacher/3d/coverage.js';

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

function snapshot(model) {
  return {
    fen: model.chess.fen(), history: model.chess.history(),
    objective: model.objective, hint: model.hint, message: model.message,
    marks: [...model.marks], selected: model.selected, targets: [...model.targets],
    lastMove: model.lastMove, complete: model.complete,
    danger: model.visibleDanger, escapedCheck: model.escapedCheck,
  };
}

function verifyPlayback(model, actions) {
  const states = [snapshot(model)];
  for (const action of actions) {
    action(model);
    states.push(snapshot(model));
  }
  assert.equal(model.canRedo, false);
  for (let i = actions.length - 1; i >= 0; i--) {
    assert.equal(model.canUndo, true);
    model.undo();
    assert.deepEqual(snapshot(model), states[i]);
  }
  assert.equal(model.canUndo, false);
  for (let i = 1; i <= actions.length; i++) {
    assert.equal(model.canRedo, true);
    model.redo();
    assert.deepEqual(snapshot(model), states[i]);
  }
  assert.equal(model.canRedo, false);
}

test('上一步與下一步完整還原易位、升變、吃過路兵、解將及 7A 自動回應', () => {
  for (const id of ['5A', '5B', '5C', '7A']) {
    const item = puzzle(id);
    const actions = (item.line ?? [item]).map(({ solution }) =>
      model => play(model, solution.from, solution.to, solution.promotion));
    verifyPlayback(new Position(item), actions);
  }
  const free = new Position({ match: true, fen: puzzle('5B').fen });
  verifyPlayback(free, [model => play(model, 'a7', 'a8', 'n')]);
  verifyPlayback(new Position(checkExample), [model => play(model, 'd7', 'c8')]);
});

test('找格題與判斷題可回放，答錯保留下一步，改答另一個正確格才清除', () => {
  const marks = new Position(puzzle('2C'));
  verifyPlayback(marks, [model => model.tap('b3'), model => model.tap('c2')]);
  marks.undo();
  marks.undo();
  marks.tap('a3');
  assert.equal(marks.canRedo, true);
  marks.tap('c2');
  assert.equal(marks.canRedo, false);
  assert.deepEqual(marks.marks, ['c2']);
  const choice = new Position(puzzle('4C'));
  verifyPlayback(choice, [model => model.answer('mate')]);
  choice.undo();
  choice.answer('stalemate');
  assert.equal(choice.canRedo, true);
  choice.redo();
  assert.equal(choice.message, puzzle('4C').success);
  assert.equal(choice.visibleDanger.mate, true);
});

test('回放保留重複局面計數，錯誤嘗試不影響前進，改走新棋步會捨棄舊分支', () => {
  const model = new Position();
  const cycle = [['g1', 'f3'], ['g8', 'f6'], ['f3', 'g1'], ['f6', 'g8']];
  const moves = Array(4).fill(cycle).flat();
  verifyPlayback(model, moves.map(([from, to]) => position => play(position, from, to)));
  assert.equal(model.chess.isThreefoldRepetition(), true);
  assert.match(model.message, /五次/);
  model.undo();
  model.tap('f6');
  model.tap('f5');
  assert.equal(model.canRedo, true);
  model.redo();
  assert.equal(model.selected, null);
  assert.equal(model.complete, true);
  model.undo();
  play(model, 'f6', 'h5');
  assert.equal(model.canRedo, false);
  assert.equal(model.complete, false);
  const branch = snapshot(model);
  model.redo();
  assert.deepEqual(snapshot(model), branch);
});

test('車與皇后分方向列出攻擊線，包含首枚敵棋或友棋，棋子後方不穿透', () => {
  const { chess } = new Position({ match: true, fen: '4k3/8/8/8/4P3/8/8/K3R2r w - - 0 1' });
  const rook = attackPaths(chess, 'w').filter(path => path.from === 'e1');
  assert.equal(rook.length, 3);
  assert.ok(rook.every(path => path.type === 'r' && path.color === 'w'));
  assert.deepEqual(rook.map(path => path.squares.join(' ')).sort(), [
    'd1 c1 b1 a1', 'e2 e3 e4', 'f1 g1 h1',
  ]);
  const queen = attackPaths(new Position(checkExample).chess, 'w').filter(path => path.from === 'a8');
  assert.deepEqual(queen.map(path => path.squares.join(' ')).sort(), [
    'a7', 'b7 c6 d5 e4 f3 g2', 'b8 c8 d8 e8',
  ]);
});

test('老師手動重走同一步後還能重播下一手', () => {
  const model = new Position();
  play(model, 'e2', 'e4');
  play(model, 'e7', 'e5');
  const after = model.chess.fen();
  model.undo();
  model.undo();
  play(model, 'e2', 'e4');
  assert.ok(model.canRedo);
  model.redo();
  assert.equal(model.chess.fen(), after);
});

test('看全場、單方或焦點格時，保留原局面並區分進攻和保護', () => {
  const { chess } = new Position();
  const before = chess.fen();
  const all = coverage(chess, 'both');
  for (const color of ['w', 'b']) {
    const single = coverage(chess, color);
    assert.ok(single.controls.size < all.controls.size);
    assert.ok([...single.controls.values()].flat().every(p => p.color === color));
  }
  const square = coverage(chess, 'both', 'e3');
  assert.deepEqual([...square.controls.keys()], ['e3']);
  assert.deepEqual(square.controls.get('e3').map(p => p.from), ['d2', 'f2']);
  const pawn = coverage(chess, 'w', 'e2');
  assert.deepEqual([...pawn.controls.keys()].sort(), ['d3', 'e2', 'f3']);
  assert.match(pawn.summary, /白兵 e2・控制 2 格/);
  const king = coverage(new Position(checkExample).chess, 'both', 'e8');
  assert.match(king.summary, /白后 a8 正在攻擊/);
  assert.match(king.summary, /黑后 d7 正在保護/);
  assert.equal(chess.fen(), before);
});

test('被釘住的馬仍有攻擊格，王、馬及兵逐格列出，兵只攻擊斜前方', () => {
  const pinned = new Position({ match: true, fen: '4r2k/8/8/8/8/8/4N3/4K3 w - - 0 1' });
  assert.deepEqual(pinned.chess.moves({ square: 'e2' }), []);
  const paths = attackPaths(pinned.chess, 'w');
  assert.ok(paths.every(path => path.squares.length === 1));
  assert.deepEqual(paths.filter(path => path.type === 'n').map(path => path.squares[0]).sort(),
    ['c1', 'c3', 'd4', 'f4', 'g1', 'g3']);
  assert.deepEqual(paths.filter(path => path.type === 'k').map(path => path.squares[0]).sort(),
    ['d1', 'd2', 'e2', 'f1', 'f2']);
  const { chess } = new Position();
  for (const [color, from, targets] of [
    ['w', 'e2', ['d3', 'f3']], ['b', 'e7', ['d6', 'f6']], ['w', 'a2', ['b3']], ['b', 'h7', ['g6']],
  ]) {
    const pawn = attackPaths(chess, color).filter(path => path.from === from);
    assert.ok(pawn.every(path => path.squares.length === 1));
    assert.deepEqual(pawn.map(path => path.squares[0]).sort(), targets);
  }
});

test('每道題的全盤攻擊線都符合 chess.js 對黑白雙方的逐格判定', () => {
  for (const item of exercises) {
    const { chess } = new Position(item);
    const before = chess.fen();
    for (const color of ['w', 'b']) {
      const paths = attackPaths(chess, color);
      for (const file of 'abcdefgh') {
        for (let rank = 1; rank <= 8; rank++) {
          const square = file + rank;
          const sources = paths.filter(path => path.squares.includes(square)).map(path => path.from);
          assert.deepEqual(sources.sort(), chess.attackers(square, color).sort(), `${item.id} ${color} ${square}`);
        }
      }
    }
    assert.equal(chess.fen(), before);
  }
});
