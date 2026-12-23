import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { newDuel, outcome, pack, playMove, retryFrom, undoTurn } from '../arena/duel.js';
import { createGrowth } from '../arena/growth.js';
import { createParty } from '../arena/companions.js';
import { familyNote, journal, lessonProgress } from '../arena/journal.js';

function memory() {
  const entries = new Map();
  return {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
  };
}
let sequence = 0;
function game(moves, player = 'w', level = 3) {
  const duel = newDuel(level, player);
  duel.id = ++sequence;
  for (const san of moves.split(' ')) playMove(duel, san);
  return duel;
}
const fools = 'f3 e5 g4 Qh4#';
function grade(bestMove, kind = 'good', moveLoss = 0) { return { bestMove, kind, moveLoss }; }
const report = [null, grade('e2e4'), grade('a7a6', 'mistake'), grade('e2e3', 'blunder', 500), grade('d8h4')];

test('imports genuine old results in completion order once, ignoring unfinished games and retries', () => {
  const db = memory();
  const g = createGrowth(db);
  const lost = game(fools);
  const won = game(fools, 'b', 8);
  const draw = game('Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8');
  const trial = retryFrom(lost, 3);
  playMove(trial, 'g4');
  playMove(trial, 'Qh4#');
  const shelf = [draw, trial, game('d4'), won, lost].map(pack);
  g.seed([...shelf, { ...pack(lost), id: 99, moves: ['e2e6'] }]);
  g.record(trial);
  g.review(trial, report);
  g.record(won);
  const restored = createGrowth(db);
  restored.seed(shelf);
  const s = restored.snapshot();
  assert.deepEqual([s.games, s.wins, s.losses, s.draws], [3, 1, 1, 1]);
  assert.deepEqual(s.recent.map(r => r.id), [lost.id, won.id, draw.id]);
  assert.equal(s.analyzed, 0);
  assert.deepEqual(s.levels[7], { level: 8, games: 1, wins: 1, losses: 0, draws: 0 });
  assert.equal(restored.needsReview(pack(trial)), false);
  assert.equal(restored.needsReview(pack(won)), true);
  assert.equal(restored.needsReview(pack(game('d4'))), false);
});

test('wins stay unlocked beyond both the game archive and result log', () => {
  const db = memory();
  const g = createGrowth(db);
  const win = game(fools, 'b', 1);
  g.record(win);
  const lost = game(fools);
  for (let i = 0; i < 225; i++) g.record({ ...lost, id: ++sequence });
  const restored = createGrowth(db);
  const s = restored.snapshot();
  assert.equal(s.games, 226);
  assert.equal(s.recent.length, 10);
  assert.equal(s.levels[0].wins, 1);
  assert.equal(s.levels[2].losses, 225);
  assert.deepEqual(s.recent.map(r => r.id), Array.from({ length: 10 }, (_, i) => sequence - 9 + i));
});

test('awakened games do not skew main campaign stats and the journal hides the trophy before unlock', () => {
  const db = memory();
  const growth = createGrowth(db);
  const party = createParty(db, []);
  const normal = game(fools, 'b', 10);
  const lost = newDuel(10, 'w', true);
  const won = newDuel(10, 'b', true);
  for (const duel of [lost, won]) {
    duel.id = ++sequence;
    for (const san of fools.split(' ')) playMove(duel, san);
    growth.record(duel);
    growth.review(duel, report);
    assert.equal(growth.needsReview(pack(duel)), false);
  }
  assert.doesNotMatch(journal(growth.snapshot(), party, []), /覺醒/);
  party.enlist(normal);
  growth.seed([lost, won, normal].map(pack));
  const snapshot = createGrowth(db).snapshot();
  assert.equal(snapshot.games, 1);
  assert.equal(snapshot.levels[9].wins, 1);
  assert.equal(snapshot.analyzed, 0);
  assert.match(journal(snapshot, party, []), /覺醒魔王已解鎖/);
  party.enlist(won);
  assert.match(journal(snapshot, party, []), /已擊敗覺醒魔王/);
});

test('re-analysis replaces a review, preserves completion, and never grades the AI as the student', () => {
  const db = memory();
  const g = createGrowth(db);
  const lost = game(fools);
  g.record(lost);
  g.review(lost, report);
  assert.equal(g.needsReview(pack(lost)), false);
  const task = g.puzzle();
  assert.equal(task.key, 'danger');
  assert.equal(task.fen, lost.records[2].fen);
  assert.deepEqual(task.answers, ['e2e3']);
  assert.equal(task.solved, false);
  assert.equal(g.puzzle('mate'), null);
  assert.equal(g.puzzle(undefined, task.id), null);
  assert.doesNotMatch(task.hint, /e3/);
  assert.match(task.explanation, /g4.*h4.*將死.*e3/);
  g.solve(task.id);
  g.solve(task.id);
  const restored = createGrowth(db);
  restored.review(lost, report);
  const s = restored.snapshot();
  assert.deepEqual([s.analyzed, s.good, s.moves], [1, 1, 2]);
  assert.deepEqual([s.recent[0].good, s.recent[0].moves], [1, 2]);
  assert.equal(s.mistakes.length, 1);
  assert.deepEqual([s.mistakes[0].count, s.mistakes[0].unsolved], [1, 0]);
  assert.equal(restored.puzzle().solved, true);
  const other = game(fools);
  restored.review(other, report);
  assert.equal(restored.puzzle().solved, false);
  assert.equal(restored.puzzle('danger', restored.puzzle().id).id, task.id);
});

test('opening plans count in the rate without creating drills or triggering endless auto-reviews', () => {
  const db = memory();
  const g = createGrowth(db);
  const first = game('f3 e5');
  const plans = [null, grade('e2e4', 'inaccuracy'), grade('e7e5')];
  first.end = outcome(first.game, 'w', true);
  g.record(first);
  g.review(first, plans);
  const restored = createGrowth(db);
  const s = restored.snapshot();
  assert.deepEqual([s.good, s.moves, s.analyzed], [0, 1, 1]);
  assert.deepEqual(s.mistakes, []);
  assert.equal(restored.puzzle(), null);
  assert.equal(restored.needsReview(pack(first)), false);
  const second = game('f3 e5 e4');
  second.end = outcome(second.game, 'w', true);
  restored.record(second);
  restored.review(second, [...plans, grade('e2e4')]);
  const recent = restored.snapshot().recent.at(-1);
  assert.deepEqual([recent.good, recent.moves], [1, 2]);
  assert.equal(restored.needsReview(pack(second)), false);
});

test('an incomplete old summary is refreshed once, including games played as black', () => {
  const db = memory();
  const g = createGrowth(db);
  const duel = game('e4 a6 d4 d5 Nc3', 'b');
  duel.end = outcome(duel.game, 'b', true);
  const entry = pack(duel);
  const grades = [null, grade('e2e4'), grade('e7e5', 'inaccuracy'), grade('d2d4'), grade('d7d5'), grade('b1c3')];
  g.record(duel);
  g.review(duel, grades);
  const key = 'chess-odyssey:growth:1';
  const old = JSON.parse(db.getItem(key));
  old.reviews[0].moves = 1;
  db.setItem(key, JSON.stringify(old));
  const restored = createGrowth(db);
  assert.equal(restored.needsReview(entry), true);
  restored.review(duel, grades);
  const current = createGrowth(db);
  assert.equal(current.needsReview(entry), false);
  const s = current.snapshot();
  assert.deepEqual([s.games, s.good, s.moves, s.analyzed], [1, 1, 2, 1]);
});

test('unfinished reviews support practice, undo invalidates mistakes, changes prompt fresh analysis', () => {
  const g = createGrowth(memory());
  const unfinished = game('f3 e5 g4');
  g.review(unfinished, report.slice(0, 4));
  assert.equal(g.snapshot().games, 0);
  assert.equal(g.puzzle().key, 'danger');
  undoTurn(unfinished);
  g.invalidate(unfinished);
  assert.equal(g.puzzle(), null);
  assert.equal(g.snapshot().analyzed, 0);
  playMove(unfinished, 'e4');
  g.review(unfinished, [null, grade('e2e4'), grade('e7e5'), grade('e2e4')]);
  playMove(unfinished, 'Nc6');
  unfinished.end = outcome(unfinished.game, 'w', true);
  g.record(unfinished);
  assert.equal(g.snapshot().losses, 1);
  assert.equal(g.snapshot().recent[0].moves, undefined);
  assert.equal(g.needsReview(pack(unfinished)), true);
  g.review(unfinished, [null, grade('e2e4'), grade('e7e5'), grade('e2e4'), grade('b8c6')]);
  assert.equal(g.snapshot().analyzed, 1);
  assert.equal(g.needsReview(pack(unfinished)), false);
  assert.equal(g.needsReview({ ...pack(unfinished), moves: pack(game(fools)).moves }), true);
  const noMoves = game('e4', 'b');
  noMoves.end = outcome(noMoves.game, 'b', true);
  assert.equal(g.needsReview(pack(noMoves)), false);
});

test('detects concrete tactical errors, accepts all mate-in-one alternatives, ignores illegal suggestions', () => {
  const g = createGrowth(memory());
  const lost = game('e4 e5 Qh5 Nc6 Qxf7+');
  g.review(lost, [null, null, null, null, null, grade('f1c4', 'mistake')]);
  assert.equal(g.puzzle().key, 'loose');
  assert.match(g.puzzle().explanation, /f7.*皇后.*c4/);
  const winning = game('f3 e5 g4 d5', 'b');
  g.review(winning, [null, null, null, null, grade('d8h4', 'blunder')]);
  const black = g.puzzle('mate');
  assert.equal(black.answers[0], 'd8h4');
  assert.equal(new Chess(black.fen).turn(), 'b');
  const fen = '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1';
  const board = new Chess(fen);
  const move = board.move('Qg5');
  const duel = { level: 8, id: ++sequence, player: 'w', records: [{ fen }, { move, fen: board.fen() }] };
  g.review(duel, [null, grade('g6g7', 'blunder')]);
  const mate = g.puzzle('mate');
  assert.ok(mate.answers.length > 1);
  for (const lan of mate.answers) assert.match(new Chess(fen).move(lan).san, /#$/);
  assert.equal(g.snapshot().mistakes[0].count, 2);
  g.review(game('e4'), [null, grade('a1h8', 'mistake')]);
  assert.equal(g.snapshot().analyzed, 3);
});

test('calendar streak handles skipped days, leap days and replays across reloads', () => {
  const db = memory();
  const g = createGrowth(db);
  for (const d of ['2028-02-28', '2028-02-29', '2028-03-01', '2028-02-30', '2028-03-01']) g.daily(d);
  const restored = createGrowth(db);
  const s = restored.snapshot('2028-03-01');
  assert.deepEqual([s.days, s.today, s.streak], [3, true, 3]);
  assert.equal(restored.snapshot('2028-03-02').streak, 3);
  assert.equal(restored.snapshot('2028-03-03').streak, 0);
  restored.daily('2028-03-03');
  assert.equal(restored.snapshot('2028-03-03').streak, 1);
});

test('works in memory on disabled storage or malformed state', () => {
  for (const storage of [null, { getItem: () => '{', setItem() { throw Error('blocked'); } }]) {
    const g = createGrowth(storage);
    g.daily('2027-01-01');
    g.record(game(fools));
    const s = g.snapshot('2027-01-01');
    assert.deepEqual([s.saved, s.today, s.games], [false, true, 1]);
  }
});

test('a second browser tab preserves new unlocks and reviews in the first', () => {
  const db = memory();
  const a = createGrowth(db);
  const b = createGrowth(db);
  assert.equal(b.snapshot().wins, 0);
  const won = game(fools, 'b', 2);
  a.record(won);
  b.daily('2027-01-02');
  a.review(won, report);
  assert.equal(b.snapshot().wins, 1);
  assert.equal(b.snapshot().levels[1].wins, 1);
  assert.equal(b.needsReview(pack(won)), false);
  assert.equal(a.snapshot().days, 1);
});

test('the family note names a used skill, the next practice and one question, and never invents progress', () => {
  const db = memory();
  const growth = createGrowth(db);
  const party = createParty(db, []);
  // Before the first game there is nothing to report.
  assert.equal(familyNote(growth.snapshot(), party), '');
  const lost = game(fools);
  growth.record(lost);
  let note = familyNote(growth.snapshot(), party);
  assert.match(note, /下完 1 局棋/);
  assert.match(note, /佔領中心/, 'without a review, practise the first unused skill');
  assert.doesNotMatch(note, /真的用出來過/);
  growth.review(lost, report);
  const [weak] = growth.snapshot().mistakes;
  note = familyNote(growth.snapshot(), party);
  assert.ok(note.includes(weak.practice) && note.includes(weak.ask));
  const won = game(fools, 'b', 3);
  growth.record(won);
  assert.match(familyNote(growth.snapshot(), party), /打贏第 3 關/);
  // A skill counts as used only once its seal has been earned.
  const sealed = { sealed: id => id <= 4 };
  note = familyNote(growth.snapshot(), sealed);
  assert.match(note, /保護棋子、吃子與回吃、王車易位/);
  assert.match(note, /真的用出來過/);
  assert.match(familyNote({ ...growth.snapshot(), mistakes: [] }, { sealed: () => true }), /十種棋招都用過了/);
  for (const entry of growth.snapshot().mistakes) assert.ok(entry.practice && entry.ask);
});

test('勝負已明的棋不算進好棋率，但整局分析過一次就不再重做', () => {
  const db = memory(), g = createGrowth(db);
  const duel = game('e4 e5 d4 d5');
  duel.end = outcome(duel.game, 'w', true);
  g.record(duel);
  g.review(duel, [null, grade('e2e4'), grade('e7e5'), grade('d2d4', 'settled'), grade('d7d5')]);
  assert.deepEqual([g.snapshot().good, g.snapshot().moves], [1, 1]);
  assert.equal(createGrowth(db).needsReview(pack(duel)), false);
  // 整局都勝負已明，也記得分析過了。
  const calm = game('e4 e5 d4');
  calm.end = outcome(calm.game, 'w', true);
  g.record(calm);
  g.review(calm, [null, grade('e2e4', 'settled'), grade('e7e5'), grade('d2d4', 'settled')]);
  assert.equal(createGrowth(db).needsReview(pack(calm)), false);
  // 只分析到一半的，還是要補完。
  const half = game('e4 e5 d4');
  half.end = outcome(half.game, 'w', true);
  g.record(half);
  g.review(half, [null, grade('e2e4')]);
  assert.equal(createGrowth(db).needsReview(pack(half)), true);
});

test('家長頁：只上過課、還沒下完整一盤，也看得到上課進度和一句可以問的話', () => {
  const db = memory();
  db.setItem('chess-explorers:completed:v1', JSON.stringify(['1A', '1B', '1C', '3A', '3B', '3C', '4A', 'x']));
  const course = lessonProgress(db);
  assert.deepEqual([course.done, course.finished.map(({ number }) => number), course.next.number], [7, [1, 3], 2]);
  const growth = createGrowth(db), party = createParty(db, []);
  const page = journal(growth.snapshot(), party, [], course);
  assert.match(page, /過關 7 \/ \d+ 題/);
  assert.match(page, /第 1、3 堂全部完成/);
  assert.match(page, /第 2 堂/);
  assert.match(page, /為什麼馬來將軍的時候，不能用擋的/);
  assert.equal(lessonProgress({ getItem() { throw new Error('blocked'); } }).done, 0);
});

test('家長頁：下滿 5 局以前不放百分比', () => {
  const db = memory(), growth = createGrowth(db), party = createParty(db, []);
  const lost = game(fools);
  growth.record(lost);
  growth.review(lost, report);
  const ledger = () => journal(growth.snapshot(), party, []).split('class="ledger"')[1].split('class="panels"')[0];
  assert.doesNotMatch(ledger(), /\d%/);
  assert.match(ledger(), /下過的棋.*1 局/s);
});
