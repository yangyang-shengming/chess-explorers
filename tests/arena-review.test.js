import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { analyze, keyMoments, lesson } from '../arena/review.js';

function play(moves, fen) {
  const game = new Chess(fen);
  const records = [{ fen: game.fen() }];
  for (const san of moves.split(' ')) {
    const move = game.move(san);
    records.push({ move, fen: game.fen() });
  }
  return records;
}

const suggestion = (bestMove, kind = 'top') => ({ bestMove, kind });

test('each suggestion is validated on the previous board and does not change the record', () => {
  const records = play('f3 e5 g4 Qh4#');
  const snapshot = JSON.stringify(records);
  const note = lesson(records, 3, suggestion('e2e3', 'blunder'));
  assert.equal(note.kind, 'blunder');
  assert.equal(note.label, '關鍵轉折');
  assert.equal(note.actual, '白兵 g2 → g4');
  assert.equal(note.best, '白兵 e2 → e3');
  assert.deepEqual([note.from, note.to], ['e2', 'e3']);
  assert.match(note.comment, /黑皇后.*h4.*將死白王/);
  const final = lesson(records, 4, suggestion('d8h4'));
  assert.equal(final.actual, final.best);
  assert.match(final.comment, /白王.*將死/);
  assert.equal(JSON.stringify(records), snapshot);
});

test('missing, malformed or illegal suggestions never create imaginary arrows', () => {
  const records = play('e4 e5');
  for (const best of [null, suggestion('e7e5'), suggestion('e2e5'), suggestion('e2e4q'), suggestion('<b>')]) {
    const note = lesson(records, 1, best);
    assert.equal(note.kind, 'pending');
    assert.equal(note.best, '');
    assert.deepEqual([note.from, note.to], [null, null]);
    assert.match(note.comment, /中央.*d5/);
  }
  assert.equal(lesson(records, 0).actual, '');
});

test('explains a legal punishment and a missed immediate checkmate', () => {
  const sacrifice = play('e4 e5 Qh5 Nc6 Qxf7+');
  assert.match(lesson(sacrifice, 5, suggestion('f1c4', 'blunder')).comment, /黑王.*f7.*皇后/);
  const fen = '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1';
  assert.match(lesson(play('Qg5', fen), 1, suggestion('g6g7', 'blunder')).comment, /g7.*將死/);
  assert.match(lesson(play('Qf5', fen), 1, suggestion('g6g7', 'blunder')).comment, /逼和.*g7.*將死/);
});

test('special moves stay unambiguous even after JSON save and restore', () => {
  const castle = JSON.parse(JSON.stringify(play('e4 e5 Nf3 Nc6 Bc4 Nf6 O-O')));
  const note = lesson(castle, 7, suggestion('e1g1'));
  assert.match(note.actual, /白王.*王車易位/);
  assert.match(note.comment, /車.*f1/);
  const ep = lesson(play('e4 a6 e5 d5 exd6'), 5, suggestion('e5d6'));
  assert.match(ep.best, /吃過路兵/);
  assert.match(ep.comment, /d6.*d5/);
  const promotion = play('a8=R+', '4k3/P7/8/8/8/8/8/4K3 w - - 0 1');
  const compare = lesson(promotion, 1, suggestion('a7a8q', 'good'));
  assert.match(compare.actual, /升變成車/);
  assert.match(compare.best, /升變成皇后/);
  assert.equal(lesson(promotion, 1, suggestion('a7a8')).best, '');
});

test('replay recognizes repeated positions and the player’s own key moments as results stream in', () => {
  const records = play('Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8');
  assert.doesNotMatch(lesson(records, 4).comment, /三次/);
  assert.match(lesson(records, 8).comment, /三次/);
  const results = [null, { moveLoss: 2 }, { moveLoss: 500 }, , null, { moveLoss: 30 }];
  assert.deepEqual(keyMoments(records, results, 'w'), [5, 1]);
  assert.deepEqual(keyMoments(records, results, 'b'), [2]);
  results[3] = { moveLoss: 30 };
  results[7] = { moveLoss: 200 };
  assert.deepEqual(keyMoments(records, results, 'w'), [7, 3, 5]);
  assert.deepEqual(keyMoments(records, [], 'w'), []);
  // A move that keeps the game won is not a key moment, however many
  // centipawns the engine counts. Winning chances decide the order.
  const graded = [null,
    { moveLoss: 2300, chanceLoss: 0.1, kind: 'excellent' }, null,
    { moveLoss: 90, chanceLoss: 8, kind: 'inaccuracy' }, null,
    { moveLoss: 400, chanceLoss: 31, kind: 'blunder' }];
  assert.deepEqual(keyMoments(records, graded, 'w'), [5, 3]);
  graded[7] = { moveLoss: 3000, chanceLoss: 0.9, kind: 'blunder', mateReply: 'Qh4#', forcedMate: false };
  assert.deepEqual(keyMoments(records, graded, 'w'), [7, 5, 3]);
});

test('a forced mate suggests looking back without asking for an impossible defense', () => {
  const records = play('h3', '8/8/8/8/8/3q4/2k4P/K7 w - - 0 1');
  const note = lesson(records, 1, { ...suggestion('h2h3'), forcedMate: true });
  assert.equal(note.label, '無法避免');
  assert.equal(note.best, '');
  assert.equal(note.from, null);
  assert.match(note.comment, /怎麼走.*將死.*前一回合/);
});

test('analysis respects cancellation and rejects damaged histories', async () => {
  const records = play('e4 e5');
  await assert.rejects(analyze(records, { signal: AbortSignal.abort() }), { name: 'AbortError' });
  records[2].fen = records[1].fen;
  await assert.rejects(analyze(records), /不一致/);
});

test('走得好的一步先說它好在哪裡，不叫孩子改掉', () => {
  const records = play('a3 d5');
  for (const kind of ['excellent', 'good']) {
    const { comment, best } = lesson(records, 2, suggestion('e7e5', kind));
    assert.match(comment, /^黑兵到了 d5/);
    assert.doesNotMatch(comment, /試試建議走法/);
    assert.match(best, /e5/);
  }
  assert.match(lesson(records, 2, suggestion('e7e5', 'inaccuracy')).comment, /^試試建議走法/);
});

test('勝負已明的棋步不誇也不列進值得重看，說明分得出領先和落後', () => {
  const game = new Chess('6k1/5ppp/8/8/8/8/5PPP/Q5K1 w - - 0 1');
  const records = [{ fen: game.fen() }];
  records.push({ move: game.move('h3'), fen: game.fen() });
  const ahead = lesson(records, 1, { bestMove: 'a1a7', kind: 'settled', whiteScore: 900 });
  assert.equal(ahead.label, '勝負已明');
  assert.match(ahead.comment, /已經領先很多，這一步不評分/);
  assert.match(lesson(records, 1, { bestMove: 'g2g3', kind: 'settled', whiteScore: -900 }).comment, /已經落後很多/);
  assert.deepEqual(keyMoments(records, [null, { kind: 'settled', moveLoss: 400, chanceLoss: 1 }], 'w'), []);
});
