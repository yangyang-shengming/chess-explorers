import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { whyNot } from '../move-help.js';
import { exercises } from '../course.js';
import { startPuzzle, tryMove } from '../rules.js';

const squares = [...'abcdefgh'].flatMap((file) => [1, 2, 3, 4, 5, 6, 7, 8].map((rank) => file + rank));
const say = (fen, from, to) => whyNot(new Chess(fen), from, to);

test('走不了的一步，說的是真正的原因', () => {
  const start = new Chess().fen();
  const cases = [
    [start, 'a1', 'a5', /^a2 有棋子擋住，車不能跳過去/],
    [start, 'c1', 'g5', /^d2 有棋子擋住，主教/],
    [start, 'd1', 'd2', /d2 已經有自己的棋/],
    [start, 'b1', 'b3', /L 形/],
    [start, 'a1', 'b3', /車只能走直線或橫線/],
    [start, 'e2', 'e5', /兵往前走一格/],
    [start, 'e2', 'd3', /這裡沒有對手的棋/],
    ['4k3/8/8/8/4p3/8/4P3/4K3 w - - 0 1', 'e2', 'e4', /不能跳過棋子|不能吃正前方/],
    ['4k3/8/8/8/8/4p3/4P3/4K3 w - - 0 1', 'e2', 'e4', /不能跳過棋子/],
    ['4k3/8/8/8/8/4P3/8/4K3 w - - 0 1', 'e3', 'e5', /還沒走過的兵/],
    ['4k3/8/8/8/8/4P3/8/4K3 w - - 0 1', 'e3', 'e2', /不能後退/],
    ['4k3/8/8/8/8/8/8/4K3 w - - 0 1', 'e1', 'e4', /王一次只能走一格/],
    ['3rk3/8/8/8/8/8/8/4K3 w - - 0 1', 'e1', 'd1', /d1 被對手盯住了/],
    // 王沿著攻擊線往後退，一樣躲不掉。
    ['4r1k1/8/8/8/8/4K3/8/8 w - - 0 1', 'e3', 'e2', /e2 被對手盯住了/],
    ['4r1k1/8/8/8/8/8/3P4/4K3 w - - 0 1', 'd2', 'd3', /還在被將軍/],
    ['4r1k1/8/8/8/8/8/4N3/4K3 w - - 0 1', 'e2', 'c3', /這枚馬正在替王擋住攻擊/],
    ['5rk1/8/8/8/8/8/8/4K2R w K - 0 1', 'e1', 'g1', /現在還不能王車易位/],
    ['4r1k1/8/8/8/8/8/8/4K2R w K - 0 1', 'e1', 'g1', /正在被將軍，不能王車易位/],
  ];
  for (const [fen, from, to, wanted] of cases) assert.match(say(fen, from, to), wanted, `${from}${to}`);
});

test('課堂每一題的每一種錯走，都有說明，而且和盤面相符', () => {
  let checked = 0;
  const stages = exercises.flatMap((item) => item.steps ?? [item]).filter((item) => item.fen);
  for (const { fen } of [...stages, { fen: new Chess().fen() }]) {
    const game = new Chess(fen);
    const before = game.fen();
    for (const from of squares) {
      if (game.get(from)?.color !== game.turn()) continue;
      const legal = new Set(game.moves({ square: from, verbose: true }).map((move) => move.to));
      for (const to of squares) {
        if (to === from || legal.has(to)) continue;
        const text = whyNot(game, from, to);
        assert.ok(text && text.length < 60, `${fen} ${from}${to}`);
        const blocker = /^([a-h][1-8]) 有棋子擋住/.exec(text);
        if (blocker) assert.ok(game.get(blocker[1]), `${fen} ${from}${to} ${text}`);
        if (/還在被將軍/.test(text)) assert.ok(game.isCheck(), `${fen} ${from}${to}`);
        if (/正在替王擋住攻擊/.test(text)) {
          const open = new Chess(fen);
          open.remove(from);
          assert.ok(open.isCheck(), `${fen} ${from}${to} ${text}`);
        }
        checked += 1;
      }
    }
    assert.equal(game.fen(), before);
  }
  assert.ok(checked > 1000);
});

test('課堂題走錯時用這份說明，題目自己寫好的提醒優先', () => {
  const written = exercises.find((item) => item.id === '2E');
  assert.equal(tryMove(startPuzzle(written), written, 'd4', 'f5').text, written.feedback.d4f5);
  assert.match(tryMove(startPuzzle(written), written, 'd4', 'd5').text, /L 形/);
});
