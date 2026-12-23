import test from 'node:test';
import assert from 'node:assert/strict';
import * as module from 'node:module';
import { Worker as NodeWorker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { Chess } from '../vendor/chess.js';
import { dailyPuzzle, practice, primer, sets, wrapUp } from '../arena/daily.js';
import { chance } from '../review-engine.js';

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

test('the warm-up before a first game is three plain mates in one', () => {
  const tasks = primer();
  assert.deepEqual(tasks.map(task => task.primer), [0, 1, 2]);
  assert.deepEqual(tasks.map(task => task.title), ['城牆上的缺口', '秘塔的角落', '雙塔天梯']);
  for (const task of tasks) {
    const game = new Chess(task.fen);
    assert.equal(game.turn(), 'w');
    assert.ok(task.answers.length >= 1);
    for (const answer of task.answers) {
      const board = new Chess(task.fen);
      board.move({from: answer.slice(0, 2), to: answer.slice(2, 4)});
      assert.equal(board.isCheckmate(), true, task.title);
    }
  }
});

test('回家練習一組三題，題目不重複，答案真的完成任務', () => {
  let seed = 3;
  const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (const name of Object.keys(sets)) {
    let recent = [];
    for (let round = 0; round < 40; round++) {
      const tasks = practice(name, recent, random);
      assert.deepEqual(tasks.map(({ step, set }) => [step, set]), [0, 1, 2].map((step) => [step, name]));
      assert.deepEqual(tasks.map(({ topic }) => topic), sets[name].topics);
      assert.equal(new Set(tasks.map(({ title }) => title)).size, 3);
      if (name === 'mates') assert.ok(primer().some(({ title }) => title === tasks[0].title), '第一題是基本的將死');
      for (const { fen, answers, goal, hint, topic } of tasks) {
        assert.ok(goal && hint && answers.length, fen);
        for (const answer of answers) {
          const board = new Chess(fen);
          assert.equal(board.turn(), 'w');
          assert.equal(topic === 'mate' || board.isCheck(), true);
          board.move({ from: answer.slice(0, 2), to: answer.slice(2, 4), promotion: answer[4] });
          if (topic === 'mate') assert.equal(board.isCheckmate(), true, fen);
        }
      }
      // 剛做過的題目，下一組先避開；同一種題只有三題，一定輪得完。
      for (const { title, step } of tasks) if (name === 'rescue') assert.ok(!recent.slice(-3).includes(title), title + step);
      recent = [...recent, ...tasks.map(({ title }) => title)].slice(-6);
    }
  }
});

test('no accepted answer throws the game away, judged by the bundled engine', {
  skip: !module.registerHooks && 'requires Node 22.15+ with module.registerHooks',
}, async t => {
  const thread = new NodeWorker(`
    const { parentPort, workerData } = require('node:worker_threads');
    require('node:module').registerHooks({
      load(url, context, next) {
        return next(url, url.endsWith('.js') ? { ...context, format:'commonjs' } : context);
      }
    });
    const instance = require(workerData)();
    instance.listener = line => parentPort.postMessage(line);
    parentPort.on('message', cmd => instance.processCommand(cmd));
  `, { eval: true, workerData: fileURLToPath(new URL('../vendor/stockfish/stockfish-19-lite-single.js', import.meta.url)) });
  t.after(() => thread.terminate());
  let listener;
  thread.on('message', data => { for (const line of String(data).split('\n')) listener?.(line.trim()); });
  const until = read => new Promise(resolve => { listener = line => { const value = read(line); if (value !== undefined) { listener = null; resolve(value); } }; });
  thread.postMessage('uci');
  await until(line => line === 'uciok' ? true : undefined);
  // Winning chances for the side to move, as in the review.
  async function chances(fen) {
    let score = 0;
    thread.postMessage('position fen ' + fen);
    thread.postMessage('go depth 12');
    await until(line => {
      const found = /score (cp|mate) (-?\d+)(?! (?:upper|lower)bound)/.exec(line);
      if (found) score = found[1] === 'mate' ? Math.sign(+found[2]) * 5000 : +found[2];
      return line.startsWith('bestmove') ? true : undefined;
    });
    return chance(score);
  }
  for (let day = 0; day < 32; day++) {
    const date = new Date(Date.UTC(2026, 11, 22) + day * 864e5).toISOString().slice(0, 10);
    const puzzle = dailyPuzzle(date);
    const best = await chances(puzzle.fen);
    for (const answer of puzzle.answers) {
      const board = new Chess(puzzle.fen);
      board.move({from: answer.slice(0, 2), to: answer.slice(2, 4), promotion: answer[4]});
      const kept = board.isCheckmate() ? 100 : board.isGameOver() ? 50 : 100 - await chances(board.fen());
      assert.ok(best - kept <= 20, puzzle.title + ' ' + answer + ': ' + Math.round(best) + ' → ' + Math.round(kept));
    }
  }
});

test('a move that stalemates the opponent is called a draw, not just a miss', async () => {
  const { nearMiss } = await import('../arena/daily.js?v=night-1');
  const { Chess } = await import('../vendor/chess.js');
  const game = new Chess('7k/8/5KQ1/8/8/8/8/8 w - - 0 1');
  const after = san => nearMiss(game.moves({ verbose: true }).find(move => move.san === san));
  assert.match(after('Qf7'), /逼和.*平手/);
  assert.match(after('Qg5'), /還沒達成任務/);
});

test('三題做完會說學到什麼，也照實說有幾題是自己想出來的', () => {
  const done = (...own) => own.map((value) => ({ own: value }));
  for (const name of Object.keys(sets)) for (const tasks of [done(true, true, true), done(true, false, true), done(false, false, false)]) {
    assert.ok(wrapUp(name, tasks).startsWith(sets[name].learned));
  }
  assert.match(wrapUp('rescue', done(true, true, true)), /走開、擋住、吃掉.*三題都是你自己想出來的/);
  assert.match(wrapUp('mates', done(true, false, true)), /有 2 題是你自己想出來的/);
  assert.match(wrapUp('mates', done(false, false, false)), /看過提示也算練習/);
});

test('每日題的每一步錯棋，都說得出做到了什麼、還差什麼，而且說的是真的', async () => {
  const { nearMiss } = await import('../arena/daily.js?v=night-1');
  const { Chess } = await import('../vendor/chess.js');
  const seen = new Set();
  let count = 0;
  for (let day = 0; day < 32 * 4; day++) {
    const puzzle = dailyPuzzle(new Date(Date.UTC(2026, 11, 22 + day)).toISOString().slice(0, 10));
    for (const move of new Chess(puzzle.fen).moves({ verbose: true })) {
      if (puzzle.answers.includes(move.lan)) continue;
      const text = nearMiss(move, puzzle.topic), after = new Chess(move.after);
      count++;
      assert.doesNotMatch(text, /undefined|還沒達成任務/, puzzle.title + ' ' + move.san);
      if (after.isStalemate()) { assert.match(text, /逼和/); continue; }
      seen.add(puzzle.topic);
      if (/(?<!沒)有將軍/.test(text)) assert.ok(after.inCheck(), puzzle.title + ' ' + move.san);
      if (/沒有將軍/.test(text)) assert.ok(!after.inCheck(), puzzle.title + ' ' + move.san);
      const exits = text.match(/跑到 (.+)。/)?.[1].split('、') ?? [];
      const king = after.moves({ verbose: true }).filter(reply => reply.piece === 'k').map(reply => reply.to);
      assert.ok(exits.every(square => king.includes(square)), puzzle.title + ' ' + move.san);
      if (/會被吃掉/.test(text)) assert.ok(after.moves({ verbose: true }).some(reply => reply.to === move.to));
      if (/能馬上吃回來/.test(text)) assert.ok(after.moves({ verbose: true }).some(reply => reply.to === move.to), puzzle.title + ' ' + move.san);
    }
  }
  assert.equal(seen.size, 10);
  assert.ok(count > 500);
});
