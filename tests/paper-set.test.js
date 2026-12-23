import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { boardPage, games, moves, piecePage, pieces } from '../teacher/paper-set.js?v=night-1';

test('紙棋組每色有一整套棋，再多一枚升變用的皇后', () => {
  const count = (type) => pieces.filter((piece) => piece === type).length;
  assert.deepEqual(['k', 'q', 'r', 'b', 'n', 'p'].map(count), [1, 2, 2, 2, 2, 8]);
  assert.equal(piecePage.match(/<li class="w">/g).length, pieces.length);
  assert.equal(piecePage.match(/<li class="b">/g).length, pieces.length);
  assert.deepEqual(Object.keys(moves).sort(), [...new Set(pieces)].sort());
});

test('紙棋盤有 64 格，右下角 h1 是淺色，a1 是深色', () => {
  const cells = boardPage.match(/<span(?: class="dark")?><\/span>/g);
  assert.equal(cells.length, 64);
  assert.equal(cells.filter((cell) => cell.includes('dark')).length, 32);
  assert.ok(!cells[63].includes('dark') && cells[56].includes('dark'));
});

test('小遊戲的文字和盤面一致，皇后追國王從還沒將軍的合法局面開始', () => {
  for (const { name, set, fen } of games) {
    const board = new Map();
    fen.split(' ')[0].split('/').forEach((row, y) => {
      let x = 0;
      for (const mark of row) /\d/.test(mark) ? x += Number(mark) : board.set('abcdefgh'[x++] + (8 - y), mark);
    });
    for (const [square] of set.matchAll(/[a-h][1-8]/g)) assert.ok(board.has(square), `${name} ${square}`);
  }
  const chase = new Chess(games.find(({ name }) => name === '皇后追國王').fen);
  assert.equal(chase.turn(), 'w');
  assert.equal(chase.isCheck(), false);
  assert.ok(chase.moves().length > 0);
});
