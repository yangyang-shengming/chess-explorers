import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { deal, fewest, pieces, plan, rating, reach, squares, whyStuck } from '../stars-game.js';

const none = new Set();
function dice(seed) {
  return () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
}

test('每種棋的走法和西洋棋規則一致，擋路的棋和星星都不能跳過', () => {
  const random = dice(11);
  for (const type of Object.keys(pieces)) {
    for (let i = 0; i < 40; i++) {
      const { start, walls, stars } = deal(type, i % 9, random);
      const board = new Chess('8/8/8/8/8/8/8/8 w - - 0 1', { skipValidation: true });
      board.put({ type, color: 'w' }, start);
      // 用白馬當牆，黑馬當星星，讓 chess.js 算同一個盤面。王只比對走法形狀，不比受攻擊的格子。
      for (const square of walls) board.put({ type: 'n', color: 'w' }, square);
      if (type !== 'k') for (const square of stars) board.put({ type: 'n', color: 'b' }, square);
      const real = board.moves({ square: start, verbose: true }).map((move) => move.to).sort();
      assert.deepEqual(reach(type, start, walls, stars).sort(), real, `${type} ${board.fen()}`);
    }
  }
});

test('最少步數算得對，收不完的盤面不會發出來', () => {
  assert.equal(fewest('r', 'a1', none, new Set(['a8', 'h8'])), 2);
  assert.equal(fewest('r', 'a1', none, new Set(['b2'])), 2);
  assert.equal(fewest('b', 'a1', none, new Set(['a2'])), null, '主教到不了另一種顏色');
  assert.equal(fewest('n', 'a1', none, new Set(['b3'])), 1);
  assert.equal(fewest('n', 'a1', none, new Set(['b1'])), 3);
  assert.equal(fewest('k', 'a1', none, new Set(['a4'])), 3);
  assert.equal(fewest('q', 'a1', new Set(['a2', 'b1', 'b2']), new Set(['h8'])), null, '被自己人圍住');
  assert.equal(fewest('r', 'a1', none, new Set(['a3', 'a5'])), 2, '先收前面那顆才過得去');
});

test('發出來的盤面都收得完，愈後面愈難', () => {
  const random = dice(5);
  for (const type of Object.keys(pieces)) {
    for (let round = 0; round < 12; round++) {
      const board = deal(type, round, random);
      const wanted = plan(type, round);
      assert.equal(board.stars.size, wanted.stars);
      assert.equal(board.walls.size, wanted.walls);
      assert.equal(new Set([board.start, ...board.walls, ...board.stars]).size, 1 + wanted.stars + wanted.walls);
      assert.ok(board.best >= wanted.stars && board.best <= wanted.stars + 7);
    }
  }
  assert.equal(plan('r', 0).walls, 0);
  assert.ok(plan('r', 20).stars <= 6 && plan('r', 20).walls <= 7);
});

test('走錯時說得出原因', () => {
  const walls = new Set(['a3']);
  const stars = new Set(['c1']);
  assert.match(whyStuck('r', 'a1', 'a3', walls, stars), /站著自己的兵/);
  assert.match(whyStuck('r', 'a1', 'a5', walls, stars), /a3 有兵擋住，車不能跳過去/);
  assert.match(whyStuck('r', 'a1', 'e1', walls, stars), /c1 的星星擋在前面/);
  assert.match(whyStuck('r', 'a1', 'b2', walls, stars), /直線或橫線/);
  assert.match(whyStuck('k', 'a1', 'a4', none, none), /一次只能走一格/);
  for (const type of Object.keys(pieces)) {
    const open = new Set(reach(type, 'd4', walls, stars));
    for (const to of squares) if (to !== 'd4' && !open.has(to)) assert.ok(whyStuck(type, 'd4', to, walls, stars).length > 5, type + to);
  }
});

test('走最少步拿三顆星，多走也有鼓勵', () => {
  assert.deepEqual([3, 4, 5, 6, 20].map((moves) => rating(moves, 3)), [3, 2, 2, 1, 1]);
});
