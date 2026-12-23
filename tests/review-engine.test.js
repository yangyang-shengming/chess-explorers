import { test } from 'node:test';
import assert from 'node:assert/strict';

import { readPositionLog } from '../game-log.js';
import { mateRisk, reviewGame } from '../review-engine.js';
import { Chess } from '../vendor/chess.js';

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

test('PR 19: a preventable mate in one is a blunder even with negligible chances left', async (t) => {
  const { records } = readPositionLog(
    '1.a4 e5 2.Ra3 Bxa3 3.Nh3 d5 4.Ng5 Be7 5.Ne6 Bxe6 6.Na3 Nc6 7.Nb5 a6 8.Nc3 d4 9.Nd5 Bxd5 10.f3 Bf8 11.g4 Qh4# 0-1'
  );
  const evaluations = records.slice(1, 21).map(r => ['cp 0', r.move.lan]);
  evaluations.push(['cp -1290', 'e2e4'], ['mate 1', 'd8h4']);
  useEngineResponses(t, evaluations);
  const grades = await reviewGame(records);
  assert.equal(grades[21].kind, 'blunder');
  assert.ok(grades[21].chanceLoss < 1);
  assert.equal(grades[21].mateReply, 'Qh4#');
  assert.equal(grades[21].forcedMate, false);
  assert.equal(grades[21].bestMove, 'e2e4');
  assert.equal(grades[22].kind, 'top');
});

test('a one-move drill rejects mate even if a shallow search recommends the move', async (t) => {
  const { records } = readPositionLog('1. f4 e5 2. g3 exf4 3. gxf4 *');
  useEngineResponses(t, [['cp -1800', 'g3f4'], ['cp 1800', 'g8f6']]);
  const [, grade] = await reviewGame(records.slice(-2));
  assert.equal(grade.kind, 'blunder');
  assert.equal(grade.mateReply, 'Qh4#');
  const before = new Chess(records.at(-2).fen);
  assert.equal(mateRisk(before.move(grade.bestMove)), null);
  before.undo();
  assert.equal(mateRisk(before.move('Nf3')), null);
});

test('when every legal move allows mate, there is no mistake to drill', async (t) => {
  const game = new Chess('8/8/8/8/8/3q4/2k4P/K7 w - - 0 1');
  for (const move of game.moves({ verbose: true })) assert.equal(mateRisk(move).defense, null);
  const move = game.move('h3');
  useEngineResponses(t, [['mate -1', 'a1a2'], ['mate 1', 'd3a6']]);
  const [, grade] = await reviewGame([{ fen: move.before }, { move, fen: move.after }]);
  assert.equal(grade.kind, 'top');
  assert.equal(grade.forcedMate, true);
  assert.equal(grade.bestMove, move.lan);
});

test('a draw at the fifty move limit ends the game before any mating reply', async (t) => {
  const game = new Chess('8/8/8/8/8/3q4/2k4P/K7 w - - 99 1');
  const move = game.move('Ka2');
  assert.equal(mateRisk(move), null);
  const worker = useEngineResponses(t, [['cp 0', 'a1a2']]);
  const [, grade] = await reviewGame([{ fen: move.before }, { move, fen: move.after }]);
  assert.equal(worker.searchCount(), 1);
  assert.equal(grade.mateReply, undefined);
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
  assert.equal(result[1].kind, 'settled', 'far ahead, so neither praise nor blame');
  assert.equal(result[3].moveLoss, 250);
  assert.ok(result[3].chanceLoss > 20);
  assert.equal(result[3].kind, 'blunder');
  assert.ok(result[5].chanceLoss < 1);
  assert.equal(result[5].kind, 'inaccuracy', 'a passed mate in one is still worth a look');
});

test('moves made after the game is decided are neither praised nor counted as good', async (t) => {
  const { records } = readPositionLog('1. e4 e5 2. Nf3 Nc6 3. Bc4 *');
  // White is far behind and shuffles, then the same tiny loss in a level game.
  useEngineResponses(t, [
    ['cp -900', 'd2d4'], ['cp 905', 'c7c5'], ['cp -40', 'd2d4'], ['cp 45', 'g8f6'], ['cp 640', 'd2d4'], ['cp -640', 'g8f6'],
  ]);
  const result = await reviewGame(records);
  assert.deepEqual(result.slice(1).map(({ kind }) => kind), ['settled', 'blunder', 'excellent', 'blunder', 'settled']);
});

test('the limits of a decided game sit at nine to one, and closing in on mate keeps its praise', async (t) => {
  const { records } = readPositionLog('1. e4 e5 2. Nf3 Nc6 3. Bc4 *');
  useEngineResponses(t, [
    ['cp 596', 'd2d4'], ['cp -596', 'c7c5'], ['cp 597', 'd2d4'], ['cp -597', 'g8f6'], ['mate 5', 'd2d4'], ['mate -4', 'g8f6'],
  ]);
  const result = await reviewGame(records);
  assert.equal(result[1].kind, 'excellent');
  assert.equal(result[3].kind, 'settled');
  assert.equal(result[5].kind, 'excellent', 'one step closer to the forced mate');
});

test('capturing the right piece with another piece is a good move, unless it gives the gain back', async (t) => {
  // Black has just put the queen on d5. Both the pawn and the knight can take it.
  const { records } = readPositionLog('1. e4 d5 2. Nc3 Qd6 3. a3 Qe6 4. a4 Qd6 5. a5 Qe5 6. h3 Qd4 7. h4 Qc5 8. g3 dxe4 9. b3 Qd5 10. Nxd5 *');
  const at = records.length - 1;
  const grade = async (before, after, best) => {
    const evaluations = records.map(() => ['cp 0', 'a2a3']);
    evaluations[at - 1] = [before, best];
    evaluations[at] = [after, 'e7e6'];
    useEngineResponses(t, evaluations);
    return (await reviewGame(records))[at].kind;
  };
  assert.equal(await grade('cp 300', 'cp -130', 'e4d5'), 'good', 'an inaccuracy or mistake becomes a find');
  assert.equal(await grade('cp 300', 'cp 100', 'e4d5'), 'blunder', 'the gain was given back');
  assert.equal(await grade('cp 300', 'cp -130', 'd1g4'), 'mistake', 'the suggestion was a different idea');
  assert.equal(await grade('mate 1', 'cp -900', 'e4d5'), 'inaccuracy', 'a passed mate in one still counts');
});
