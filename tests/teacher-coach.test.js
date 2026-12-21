import assert from 'node:assert/strict';
import test from 'node:test';
import { exercises } from '../course.js';
import { Position } from '../teacher/3d/position.js';

const setup = fen => new Position({ match: true, fen });

function play(model, ...moves) {
  for (const move of moves) {
    const from = move.slice(0, 2), to = move.slice(2, 4);
    if (model.selected !== from) model.tap(from);
    model.tap(to, move[4]);
    assert.deepEqual(model.lastMove, { from, to });
    assert.equal(model.attempt, null);
  }
}

function reject(model, to, reason) {
  const fen = model.chess.fen(), from = model.selected, history = model.chess.history();
  model.tap(to);
  assert.equal(model.attempt, to);
  assert.match(model.message, reason);
  assert.equal(model.selected, from);
  assert.equal(model.chess.fen(), fen);
  assert.deepEqual(model.chess.history(), history);
}

test('白兵、黑兵正面相遇，點選和試著直吃時分別說明擋路和斜刺', () => {
  for (const [turn, from, to, reason] of [
    ['w', 'd4', 'd5', /白兵不能直吃前面的黑兵/],
    ['b', 'd5', 'd4', /黑兵不能直吃前面的白兵/],
  ]) {
    const board = setup('7k/8/8/3p4/3P4/8/8/K7 ' + turn + ' - - 0 2');
    board.tap(from);
    assert.match(board.message, /動不了/);
    assert.equal(board.attempt, null);
    reject(board, to, reason);
    assert.match(board.message, /盾朝前.*劍.*斜前方.*換一枚/);
    board.tap(from);
    assert.equal(board.selected, null);
    assert.equal(board.attempt, null);
    assert.equal(board.message, '');
  }
});

test('前面被擋時只提示仍可合法斜吃的格，不把被釘住的吃法當成建議', () => {
  const board = setup('7k/8/8/2ppp3/3P4/8/8/K7 w - - 0 1');
  board.tap('d4');
  reject(board, 'd5', /c5.*e5/);
  assert.doesNotMatch(board.message, /換一枚|動不了/);
  play(board, 'd4e5');
  assert.match(board.message, /白兵.*斜前方.*吃掉黑兵/);
  const pinned = setup('7k/8/5b2/2pp4/3P4/2K5/8/8 w - - 0 1');
  pinned.tap('d4');
  reject(pinned, 'd5', /換一枚/);
  reject(pinned, 'c5', /自己的王被將軍/);
});

test('兵沒有斜吃目標、向後走、二次衝刺與越過擋路棋都給不同原因', () => {
  const board = new Position();
  board.tap('e2');
  reject(board, 'd3', /空格.*不能斜走/);
  reject(board, 'e5', /最多衝兩格/);
  play(board, 'e2e4');
  assert.match(board.message, /白兵.*衝兩格.*e3/);
  assert.doesNotMatch(board.message, /過路兵/);
  assert.equal(board.passedSquare, null);
  play(board, 'b8c6');
  board.tap('e4');
  reject(board, 'e3', /不能後退/);
  reject(board, 'e6', /離開起點/);
  board.tap('g1');
  assert.equal(board.attempt, null);
  play(board, 'g1f3');
  board.tap('c7');
  reject(board, 'c5', /c6.*黑馬擋路/);
});

test('衝兩格後黑白雙方都能立即吃過路兵，換手失效，回放保留當時提示', () => {
  for (const [setupMoves, capture, victim] of [
    [['e2e4', 'a7a6', 'e4e5', 'd7d5'], 'e5d6', 'd5'],
    [['a2a3', 'd7d5', 'a3a4', 'd5d4', 'e2e4'], 'd4e3', 'e4'],
  ]) {
    const board = new Position();
    play(board, ...setupMoves);
    const ep = capture.slice(2), from = capture.slice(0, 2);
    const message = board.message;
    assert.match(message, /這一手.*吃過路兵/);
    assert.equal(board.passedSquare, ep);
    board.tap(from);
    assert.match(board.message, /只有這一手/);
    reject(board, victim, new RegExp('斜走到 ' + ep));
    play(board, capture);
    assert.match(board.message, /吃過路兵成功/);
    assert.equal(board.chess.get(victim), undefined);
    assert.equal(board.passedSquare, null);
    board.undo();
    assert.equal(board.message, message);
    assert.equal(board.passedSquare, ep);
    board.tap(from);
    reject(board, victim, /不能橫走/);
    board.redo();
    assert.equal(board.attempt, null);
    assert.equal(board.passedSquare, null);
    board.undo();
    play(board, board.chess.turn() === 'w' ? 'g1f3' : 'g8f6');
    assert.equal(board.passedSquare, null);
    assert.equal(board.canRedo, false);
  }
});

test('吃過路兵若會讓王被將軍，不標過路格，也不誤報成單純空格', () => {
  const board = setup('7k/8/8/r4pPK/8/8/8/8 w - f6 0 2');
  assert.equal(board.passedSquare, null);
  board.tap('g5');
  reject(board, 'f6', /自己的王被將軍/);
});

test('分辨各棋子的走法、擋路、王走進攻擊線、釘住和未解將', () => {
  for (const [move, reason] of [
    ['a1b3', /車不能斜走/], ['a1a4', /a2.*白兵擋住/], ['c1c3', /主教只能走斜線/],
    ['d1e3', /皇后.*不能轉彎/], ['b1b3', /馬要跳 L 形/], ['e1e3', /王每次只能移動一格/],
  ]) {
    const board = new Position();
    board.tap(move.slice(0, 2));
    reject(board, move.slice(2), reason);
  }
  const pinned = setup('4r2k/8/8/8/8/8/4N3/4K3 w - - 0 1');
  pinned.tap('e2');
  reject(pinned, 'c3', /自己的王被將軍/);
  const check = setup('4r2k/8/8/8/8/8/8/1N2K3 w - - 0 1');
  check.tap('b1');
  reject(check, 'c3', /解不了將/);
  check.tap('e1');
  reject(check, 'e2', /被對方攻擊/);
  play(check, 'e1d1');
  assert.match(check.message, /成功解將/);
});

test('王車易位分辨路上受攻擊、失去權利和合法易位', () => {
  for (const [fen, reason] of [
    ['k4r2/8/8/8/8/8/8/4K2R w K - 0 1', /f1 被對方攻擊/],
    ['k7/8/8/8/8/8/8/4K2R w - - 0 1', /不能易位/],
  ]) {
    const board = setup(fen);
    board.tap('e1');
    reject(board, 'g1', reason);
  }
  const board = setup('k7/8/8/8/8/8/8/4K2R w K - 0 1');
  play(board, 'e1g1');
  assert.match(board.message, /易位成功/);
});

test('課程題沿用專屬提示，合法但不符題意時不標成非法', () => {
  const item = exercises.find(item => item.id === '2E');
  const board = new Position(item);
  board.tap('d4');
  reject(board, 'f5', /自己的兵/);
  assert.equal(board.message, item.feedback.d4f5);
  board.tap('b3');
  assert.equal(board.attempt, null);
  assert.equal(board.message, item.incomplete);
  play(board, 'd4f3');
  assert.equal(board.message, item.success);
});

test('走完點錯陣營時清掉上一手的合法標籤，回放才重新顯示', () => {
  const board = new Position();
  assert.equal(board.confirmedMove, false);
  play(board, 'e2e4');
  assert.equal(board.confirmedMove, true);
  board.tap('e4');
  assert.match(board.message, /輪到黑方/);
  assert.equal(board.confirmedMove, false);
  board.undo();
  assert.equal(board.confirmedMove, false);
  board.redo();
  assert.equal(board.confirmedMove, true);
  board.tap('e7');
  assert.equal(board.confirmedMove, false);
});
