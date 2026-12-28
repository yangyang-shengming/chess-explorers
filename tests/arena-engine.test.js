import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as module from 'node:module';
import { Worker as NodeWorker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { Chess } from '../vendor/chess.js';
import { chooseMove, stopEngine } from '../arena/engine.js';

function installWorker(t, Worker) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'Worker');
  globalThis.Worker = Worker;
  t.after(() => {
    stopEngine();
    if (previous) Object.defineProperty(globalThis, 'Worker', previous);
    else delete globalThis.Worker;
  });
}

function gameAfter(...moves) {
  const game = new Chess();
  for (const move of moves) game.move(move);
  return game;
}

function simulate(t, response) {
  const workers = [];
  installWorker(t, class extends EventTarget {
    commands = [];
    constructor() {
      super();
      workers.push(this);
    }
    postMessage(command) {
      this.commands.push(command);
      const data = command === 'uci' ? 'uciok' : command === 'isready' ? 'readyok' :
        command.startsWith('go ') ? response : null;
      if (data) queueMicrotask(() => this.dispatchEvent(new MessageEvent('message', { data })));
    }
    terminate() { this.closed = true; }
  });
  return workers;
}

test('all ten story opponents play legal moves locally and never mutate the input board', async t => {
  const workers = simulate(t, null);
  for (let level = 1; level <= 10; level++) {
    const game = gameAfter('e4', 'd5', 'exd5');
    const before = game.fen();
    const move = await chooseMove(game, level);
    assert.equal(game.fen(), before);
    assert.deepEqual(game.history(), ['e4','d5','exd5']);
    assert.ok(game.move(move));
  }
  assert.equal(workers.length, 0);
});

test('the first three opponents develop an appetite for captures gradually', async t => {
  const game = gameAfter('e4','d5');
  const capture = { from: 'e4', to: 'd5' };
  let roll = .2;
  t.mock.method(Math, 'random', () => roll);
  assert.notDeepEqual(await chooseMove(game, 1), capture);
  assert.deepEqual(await chooseMove(game, 2), capture);
  roll = .55;
  assert.notDeepEqual(await chooseMove(game, 2), capture);
  assert.deepEqual(await chooseMove(game, 3), capture);
});

test('story levels gradually notice losing trades, castling and loose pieces', async t => {
  let roll = .95;
  t.mock.method(Math, 'random', () => roll);
  const pawn = new Chess('4k3/8/4p3/3p4/8/8/8/3QK3 w - - 0 1');
  const rook = new Chess('4k3/8/4p3/3r4/8/8/8/3QK3 w - - 0 1');
  const trap = {from:'d1',to:'d5'};
  assert.deepEqual(await chooseMove(pawn, 4), trap);
  assert.notDeepEqual(await chooseMove(pawn, 5), trap);
  assert.deepEqual(await chooseMove(rook, 5), trap);
  assert.notDeepEqual(await chooseMove(rook, 6), trap);
  const loose = new Chess('4k3/8/4p3/3R4/8/8/8/4K2R w K - 0 1');
  assert.deepEqual(await chooseMove(loose, 7), {from:'e1', to:'g1'});
  assert.equal((await chooseMove(loose, 8)).from, 'd5');
  roll = .13;
  assert.deepEqual(await chooseMove(rook, 8), trap);
  assert.notDeepEqual(await chooseMove(rook, 9), trap);
  roll = .06;
  assert.deepEqual(await chooseMove(rook, 10), trap, 'the story boss can also overlook a recapture');
});

test('the story boss looks for a defense to Scholar’s Mate on an attentive turn', async t => {
  t.mock.method(Math, 'random', () => .55);
  for (const level of [9, 10]) {
    const game = gameAfter('e4','e5','Qh5','Nc6','Bc4');
    game.move(await chooseMove(game, level));
    assert.equal(game.moves().includes('Qxf7#'), level === 9);
  }
});

test('novices sometimes miss a mate, stronger local levels finish the game', async t => {
  t.mock.method(Math, 'random', () => 0.41);
  const game = gameAfter('f3', 'e5', 'g4');
  const mate = { from: 'd8', to: 'h4' };
  assert.notDeepEqual(await chooseMove(game, 1), mate);
  for (let level = 3; level <= 10; level++) assert.deepEqual(await chooseMove(game, level), mate);
});

const awakened = { awakened: true };

test('checkmate, repetition and invalid levels do not start a search', async t => {
  const workers = simulate(t, null);
  assert.equal(await chooseMove(gameAfter('f3', 'e5', 'g4', 'Qh4#'), 10, awakened), null);
  const repeated = gameAfter(...Array(2).fill(['Nf3', 'Nf6', 'Ng1', 'Ng8']).flat());
  assert.equal(await chooseMove(repeated, 10, awakened), null);
  await assert.rejects(chooseMove(new Chess(), 11), RangeError);
  await assert.rejects(chooseMove(new Chess(), 9, awakened), RangeError);
  assert.equal(workers.length, 0);
});

test('only the awakened boss uses full skill with three seconds and no depth cap, even on a low roll', async t => {
  t.mock.method(Math, 'random', () => .01);
  const workers = simulate(t, 'info depth 5\nbestmove b8c6 ponder f1c4');
  const game = gameAfter('e4', 'e5', 'Nf3');
  for (let i=0;i<2;i++) {
    assert.deepEqual(await chooseMove(game, 10, awakened), { from: 'b8', to: 'c6' });
  }
  assert.equal(workers.length, 1);
  const commands = workers[0].commands;
  assert.deepEqual(commands.filter(c => c.startsWith('setoption')), Array(2).fill('setoption name Skill Level value 20'));
  assert.deepEqual(commands.filter(c => c.startsWith('go ')), Array(2).fill('go movetime 3000'));
  assert.ok(commands.includes('position fen ' + new Chess().fen() + ' moves e2e4 e7e5 g1f3'));
  assert.deepEqual(game.history(), ['e4','e5','Nf3']);
  stopEngine();
  assert.ok(workers[0].closed);
});

test('underpromotion survives the coordinate conversion', async t => {
  simulate(t, 'bestmove a7a8n');
  const game = new Chess('7k/P7/8/8/8/8/8/4K3 w - - 0 1');
  assert.deepEqual(await chooseMove(game, 10, awakened), { from: 'a7', to: 'a8', promotion: 'n' });
});

test('an undo while waiting cannot apply or substitute a move on a different position', async t => {
  simulate(t, 'bestmove b8c6');
  const game = gameAfter('e4');
  const search = chooseMove(game, 10, awakened);
  game.undo();
  await assert.rejects(search, { name: 'AbortError' });
  assert.equal(game.fen(), new Chess().fen());
});

test('aborted, superseded and explicitly stopped searches never send fallback moves', async t => {
  const workers = simulate(t, null);
  const controller = new AbortController();
  const options = { signal: controller.signal, ...awakened };
  const first = chooseMove(new Chess(), 10, options);
  controller.abort();
  await assert.rejects(first, { name: 'AbortError' });
  await assert.rejects(chooseMove(new Chess(), 1, {signal:controller.signal}), { name: 'AbortError' });
  const second = chooseMove(new Chess(), 10, awakened);
  const third = chooseMove(new Chess(), 10, awakened);
  await assert.rejects(second, { name: 'AbortError' });
  stopEngine();
  await assert.rejects(third, { name: 'AbortError' });
  assert.equal(workers.length, 3);
  assert.ok(workers.every(w => w.closed));
});

test('engine failures and illegal moves never downgrade the awakened boss', async t => {
  const workers = simulate(t, 'bestmove e7e4');
  const game = gameAfter('f3', 'e5', 'g4');
  await assert.rejects(chooseMove(game, 10, awakened), /走法/);
  assert.ok(workers[0].closed);
  globalThis.Worker = undefined;
  await assert.rejects(chooseMove(game, 10, awakened), /Stockfish/);
  assert.deepEqual(await chooseMove(game, 10), { from: 'd8', to: 'h4' });
});

// The vendored .js file targets classic workers. Force its Node adapter to
// load as CommonJS in one isolated thread, even inside this ESM package.
test('bundled Stockfish WASM plays an opening and finds mate at full skill', {
  skip: !module.registerHooks && 'requires Node 22.15+ with module.registerHooks',
}, async t => {
  installWorker(t, class extends EventTarget {
    constructor(url) {
      super();
      this.thread = new NodeWorker(`
        const { parentPort, workerData } = require('node:worker_threads');
        require('node:module').registerHooks({
          load(url, context, next) {
            return next(url, url.endsWith('.js') ? { ...context, format:'commonjs' } : context);
          }
        });
        const instance = require(workerData)();
        instance.listener = line => parentPort.postMessage(line);
        parentPort.on('message', cmd => instance.processCommand(cmd));
      `, { eval: true, workerData: fileURLToPath(url) });
      this.thread.on('message', data => this.dispatchEvent(new MessageEvent('message', { data })));
      this.thread.on('error', () => this.dispatchEvent(new Event('error')));
    }
    postMessage(command) { this.thread.postMessage(command); }
    terminate() { this.thread.terminate(); }
  });
  const game = new Chess();
  assert.ok(game.move(await chooseMove(game, 10, awakened)));
  const mate = gameAfter('f3', 'e5', 'g4');
  assert.equal(mate.move(await chooseMove(mate, 10, awakened)).san, 'Qh4#');
});

test('on an inattentive turn the wolf and the dragon leave their own lesson on the board', async t => {
  const { feat } = await import('../arena/companions.js');
  const { loot } = await import('../arena/tactics.js');
  let roll = .1;
  t.mock.method(Math, 'random', () => roll);
  const lessons = [
    [5, 'rnqk3r/pp1b1pp1/2p5/3pP3/P7/R1PQ4/1P2PPPP/1NB1KBNR b K - 0 12'],
    [7, '1rb1kbnr/pp1qppp1/n2p4/2p4P/P6P/1P2PP1N/R1PP4/1NBQKB1R b Kk - 0 10'],
  ];
  for (const [level, fen] of lessons) {
    const invites = async () => {
      const game = new Chess(fen);
      game.move(await chooseMove(game, level));
      return loot(new Chess(game.fen())) === 0 && game.moves({ verbose: true }).some(reply => feat(level, reply));
    };
    roll = .1;
    assert.equal(await invites(), true, 'level ' + level + ' offers its idea and nothing for free');
    roll = .95;
    assert.equal(await invites(), false, 'an attentive level ' + level + ' offers nothing');
  }
  // Other guardians keep their usual lapse.
  roll = .1;
  const game = new Chess(lessons[0][1]);
  assert.ok(game.move(await chooseMove(game, 6)));
});
