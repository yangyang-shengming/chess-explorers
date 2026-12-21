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

test('the first four opponents play legal moves locally and never mutate the input board', async t => {
  const workers = simulate(t, null);
  for (let level = 1; level <= 4; level++) {
    const game = gameAfter('e4', 'd5', 'exd5');
    const before = game.fen();
    const move = await chooseMove(game, level);
    assert.equal(game.fen(), before);
    assert.deepEqual(game.history(), ['e4','d5','exd5']);
    assert.ok(game.move(move));
  }
  assert.equal(workers.length, 0);
});

test('novices sometimes miss a mate, stronger local levels finish the game', async t => {
  t.mock.method(Math, 'random', () => 0.41);
  const game = gameAfter('f3', 'e5', 'g4');
  const mate = { from: 'd8', to: 'h4' };
  assert.notDeepEqual(await chooseMove(game, 1), mate);
  assert.deepEqual(await chooseMove(game, 3), mate);
  assert.deepEqual(await chooseMove(game, 4), mate);
});

test('checkmate, repetition and invalid levels do not start a search', async t => {
  const workers = simulate(t, null);
  assert.equal(await chooseMove(gameAfter('f3', 'e5', 'g4', 'Qh4#'), 10), null);
  const repeated = gameAfter(...Array(2).fill(['Nf3', 'Nf6', 'Ng1', 'Ng8']).flat());
  assert.equal(await chooseMove(repeated, 10), null);
  await assert.rejects(chooseMove(new Chess(), 11), RangeError);
  assert.equal(workers.length, 0);
});

test('higher levels increase skill and thinking time, preserving history and reusing the engine', async t => {
  const workers = simulate(t, 'info depth 5\nbestmove b8c6 ponder f1c4');
  const game = gameAfter('e4', 'e5', 'Nf3');
  for (let level = 5; level <= 10; level++) {
    assert.deepEqual(await chooseMove(game, level), { from: 'b8', to: 'c6' });
  }
  assert.equal(workers.length, 1);
  const commands = workers[0].commands;
  const skills = commands.filter(c => c.startsWith('setoption')).map(c => Number(c.split(' ').at(-1)));
  const times = commands.filter(c => c.startsWith('go ')).map(c => Number(c.split(' ')[2]));
  for (const series of [skills, times]) {
    assert.equal(series.length, 6);
    assert.ok(series.every((value, i) => !i || value > series[i-1]));
  }
  assert.equal(skills.at(-1), 20);
  assert.match(commands.at(-1), /^go movetime \d+$/);
  assert.ok(commands.includes('position fen ' + new Chess().fen() + ' moves e2e4 e7e5 g1f3'));
  assert.deepEqual(game.history(), ['e4','e5','Nf3']);
  stopEngine();
  assert.ok(workers[0].closed);
});

test('underpromotion survives the coordinate conversion', async t => {
  simulate(t, 'bestmove a7a8n');
  const game = new Chess('7k/P7/8/8/8/8/8/4K3 w - - 0 1');
  assert.deepEqual(await chooseMove(game, 8), { from: 'a7', to: 'a8', promotion: 'n' });
});

test('an undo while waiting cannot apply or substitute a move on a different position', async t => {
  simulate(t, 'bestmove b8c6');
  const game = gameAfter('e4');
  const search = chooseMove(game, 10, { onFallback: assert.fail });
  game.undo();
  await assert.rejects(search, { name: 'AbortError' });
  assert.equal(game.fen(), new Chess().fen());
});

test('aborted, superseded and explicitly stopped searches never send fallback moves', async t => {
  const workers = simulate(t, null);
  const controller = new AbortController();
  const options = { signal: controller.signal, onFallback: assert.fail };
  const first = chooseMove(new Chess(), 9, options);
  controller.abort();
  await assert.rejects(first, { name: 'AbortError' });
  await assert.rejects(chooseMove(new Chess(), 1, options), { name: 'AbortError' });
  const second = chooseMove(new Chess(), 10, { onFallback: assert.fail });
  const third = chooseMove(new Chess(), 7, { onFallback: assert.fail });
  await assert.rejects(second, { name: 'AbortError' });
  stopEngine();
  await assert.rejects(third, { name: 'AbortError' });
  assert.equal(workers.length, 3);
  assert.ok(workers.every(w => w.closed));
});

test('engine failures and illegal engine output fall back to a legal move and notify the caller', async t => {
  const workers = simulate(t, 'bestmove e7e4');
  const game = gameAfter('f3', 'e5', 'g4');
  const errors = [];
  const options = { onFallback: error => errors.push(error) };
  for (let i=0;i<2;i++) {
    if (i===1) globalThis.Worker = undefined;
    assert.deepEqual(await chooseMove(game, 8, options), { from: 'd8', to: 'h4' });
  }
  assert.ok(workers[0].closed);
  assert.equal(errors.length, 2);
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
  const options = { onFallback: assert.fail };
  const game = new Chess();
  assert.ok(game.move(await chooseMove(game, 5, options)));
  const mate = gameAfter('f3', 'e5', 'g4');
  assert.equal(mate.move(await chooseMove(mate, 10, options)).san, 'Qh4#');
});
