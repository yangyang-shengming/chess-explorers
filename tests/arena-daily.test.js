import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { dailyPuzzle } from '../arena/daily.js';

const date = n => new Date(Date.UTC(2026, 11, 22 + n)).toISOString().slice(0, 10);

test('daily challenge depends only on the supplied local date and always returns fresh data', () => {
  for (const day of [date(-1), '2028-02-29', '2027-12-31', '2028-01-01']) {
    const original = dailyPuzzle(day);
    const altered = dailyPuzzle(day);
    altered.answers.length = 0;
    assert.deepEqual(dailyPuzzle(day), original);
    assert.notEqual(original.id, dailyPuzzle(date(0)).id);
  }
  for (const invalid of ['', '2027-02-29', '2026-12-1', '2026-03-02T00:00:00Z']) {
    assert.throws(() => dailyPuzzle(invalid), RangeError);
  }
});

test('128 distinct legal challenges in each rotation, for both sides of every tactic', () => {
  const ids = new Set();
  const boards = new Set();
  const topics = {w:new Set(), b:new Set()};
  for (let i = -8; i < 120; ++i) {
    const puzzle = dailyPuzzle(date(i));
    const game = new Chess(puzzle.fen);
    const opponent = game.turn() === 'w' ? 'b' : 'w';
    assert.equal(game.isGameOver(), false, puzzle.title);
    for (const color of ['w', 'b']) {
      assert.equal(game.findPiece({color, type:'k'}).length, 1);
    }
    const [king] = game.findPiece({color:opponent, type:'k'});
    assert.ok(!game.isAttacked(king, game.turn()), puzzle.title);
    for (const text of [puzzle.title, puzzle.goal, puzzle.hint, puzzle.explanation]) assert.ok(text.trim());
    for (const lan of puzzle.answers) {
      const move = game.move({from:lan.slice(0, 2), to:lan.slice(2, 4), promotion:lan[4]});
      assert.equal(move.lan, lan);
      game.undo();
    }
    if (['block', 'escape', 'strike'].includes(puzzle.topic)) assert.ok(game.isCheck());
    assert.ok(puzzle.answers.length > 0, puzzle.title);
    ids.add(puzzle.id);
    boards.add(puzzle.fen);
    topics[game.turn()].add(puzzle.topic);
  }
  assert.equal(ids.size, 128);
  assert.equal(boards.size, 128);
  assert.equal(topics.w.size, 10);
  assert.deepEqual(topics.w, topics.b);
});

// Independently specified answer keys for the first 32 dates. Each later pass
// through a composition is reflected into another position and/or colour.
const keys = [
  'a3a8', 'c6d4', 'c1b2', 'd5e4', 'g3g2', 'g1f2', 'f5e4', 'f3d2',
  'e5f7', 'd6h2', 'd2a5 d2g5', 'd2d1n', 'a3a1', 'd3e5 d3b2', 'f8f2 e4f2', 'b1a1',
  'a5h5', 'd5e4', 'g4f6', 'h8h7', 'c8b7', 'g4f6', 'e5f3 e5d3', 'f7f8r f7f8q',
  'g6g7', 'h4f3', 'a1b1', 'f5e6', 'c5f2 h4f2', 'a1a8', 'c5b7', 'e7f8r e7f8q',
];
test('each task accepts exactly its solutions, including both mating captures and underpromotions', () => {
  for (const [i, expected] of keys.entries()) {
    const {answers, title} = dailyPuzzle(date(i));
    assert.deepEqual(answers.sort(), expected.split(' ').sort(), title);
  }
});
