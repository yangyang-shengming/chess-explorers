import { test } from 'node:test';
import assert from 'node:assert/strict';

import { readPositionLog } from '../game-log.js';
import { reviewGame } from '../review-engine.js';

function useEngineResponses(t, evaluations) {
  let next = 0;
  let terminated = false;
  const original = Object.getOwnPropertyDescriptor(globalThis, 'Worker');
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'Worker', original);
    else delete globalThis.Worker;
  });
  globalThis.Worker = class extends EventTarget {
    postMessage(command) {
      if (command === 'uci') this.send('uciok');
      if (command === 'isready') this.send('readyok');
      if (command.startsWith('go ')) {
        const [score, best] = evaluations[next++];
        this.send('info depth 10 score ' + score + ' nodes 100 pv ' + best);
        this.send('bestmove ' + best);
      }
    }

    send(data) {
      queueMicrotask(() => {
        if (!terminated) this.dispatchEvent(new MessageEvent('message', { data }));
      });
    }

    terminate() {
      terminated = true;
    }
  };
  return { searchCount: () => next, terminated: () => terminated };
}

test('reviews every ply in order and flips position scores to White', async (t) => {
  const { records } = readPositionLog('1. e4 e5 2. Nf3 *');
  const engine = useEngineResponses(t, [
    ['cp 30', 'd2d4'], ['cp 110', 'c7c5'], ['cp 20', 'g1f3'], ['cp -45', 'g8f6'],
  ]);
  const callbacks = [];
  const result = await reviewGame(records, {
    onMove: (move, ply, total) => callbacks.push([move.kind, ply, total]),
  });

  assert.deepEqual(callbacks, [['mistake', 1, 3], ['mistake', 2, 3], ['top', 3, 3]]);
  assert.deepEqual(result.map((move) => move?.whiteScore ?? null), [null, -110, 20, 45]);
  assert.equal(result[1].moveLoss, 140);
  assert.equal(result[1].bestMove, 'd2d4');
  assert.equal(result[2].moveLoss, 130);
  assert.equal(result[3].moveLoss, 0);
  assert.equal(engine.searchCount(), 4);
  assert.equal(engine.terminated(), true);
});

test('annotates checkmate without searching the terminal board', async (t) => {
  const { records } = readPositionLog('1. f3 e5 2. g4 Qh4# 0-1');
  const engine = useEngineResponses(t, [
    ['cp 15', 'e2e4'], ['cp 61', 'e7e5'], ['cp -63', 'e2e4'], ['mate 1', 'd8h4'],
  ]);
  const result = await reviewGame(records);

  assert.equal(engine.searchCount(), records.length - 1);
  assert.equal(result.at(-1).kind, 'top');
  assert.ok(result.at(-1).whiteScore < -1000);
});

test('cancellation closes the worker and stops future updates', async (t) => {
  const { records } = readPositionLog('1. e4 e5 *');
  const engine = useEngineResponses(t, [['cp 30', 'e2e4'], ['cp -25', 'e7e5']]);
  const controller = new AbortController();

  await assert.rejects(reviewGame(records, {
    signal: controller.signal,
    onMove: () => controller.abort(),
  }), { name: 'AbortError' });

  assert.equal(engine.searchCount(), 2);
  assert.equal(engine.terminated(), true);
});

test('rejects a mismatched board before allocating an engine', async () => {
  const { records } = readPositionLog('1. e4 *');
  records[1].fen = records[0].fen;
  await assert.rejects(reviewGame(records), /不一致的走法/);
});

test('grades follow winning chances: a different way to stay far ahead is not an error', async (t) => {
  const { chance } = await import('../review-engine.js');
  assert.equal(Math.round(chance(0)), 50);
  assert.ok(chance(300) > 74 && chance(300) < 76);
  assert.ok(chance(-300) + chance(300) > 99.99 && chance(-300) + chance(300) < 100.01);
  const { records } = readPositionLog('1. e4 e5 2. Nf3 Nc6 3. Bc4 *');
  // White: +49 to +26 pawns, then +0.3 to -2.2, then a mate in one passed by.
  useEngineResponses(t, [
    ['cp 4925', 'd2d4'], ['cp -2607', 'c7c5'], ['cp 30', 'd2d4'], ['cp 220', 'g8f6'], ['mate 1', 'd1h5'], ['cp -2500', 'g8f6'],
  ]);
  const result = await reviewGame(records);
  assert.equal(result[1].moveLoss, 2318);
  assert.ok(result[1].chanceLoss < 0.1);
  assert.equal(result[1].kind, 'excellent');
  assert.equal(result[3].moveLoss, 250);
  assert.ok(result[3].chanceLoss > 20);
  assert.equal(result[3].kind, 'blunder');
  assert.ok(result[5].chanceLoss < 1);
  assert.equal(result[5].kind, 'inaccuracy', 'a passed mate in one is still worth a look');
});
