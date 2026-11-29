import test from 'node:test';
import assert from 'node:assert/strict';
import { changePlayer, createBackup, mergeBackup, parseBackup, standingsCsv } from '../class-data.js';
import { createGame, rateGames } from '../elo.js';
import { newestMatchDraft, parseMatchDraft, readMatchDrafts, removeMatchDraft, saveMatchDraft } from '../match-draft.js';
import { startPuzzle } from '../rules.js';

const playedAt = '2026-11-29T02:00:00Z';
const firstPgn = '1. e4 a6 2. e5 d5 3. exd6 1-0';
const empty = { roster: [], games: [] };
const game = (patch = {}) => createGame({ id: 'first', white: '小馬', black: '小車', result: 'white', playedAt, ...patch });

test('備份保存名單與賽果，匯入以棋譜重新確認里程碑', () => {
  const original = game({ pgn: firstPgn });
  const json = createBackup({ roster: ['未下棋', '小馬'], games: [original] }, playedAt);
  assert.deepEqual(Object.keys(json), ['schemaVersion', 'exportedAt', 'players', 'games']);
  assert.equal(json.exportedAt, playedAt);
  assert.equal(json.games[0].events, undefined);
  json.games[0].events = { white: { mate: 1 } };
  const incoming = parseBackup(JSON.stringify(json));
  assert.deepEqual(incoming.roster, ['未下棋', '小馬']);
  assert.deepEqual(incoming.games, [original]);
  const state = rateGames(incoming.roster, incoming.games);
  assert.equal(state.players.get('小馬').milestones.get('en-passant').ply, 5);
});

test('匯入整份驗證，連同有效列都不規劃寫入含非法對局的備份', () => {
  const json = createBackup({ roster: ['小馬'], games: [game(), game({ id: 'second' })] }, playedAt);
  json.games[1].white = '小車';
  assert.throws(() => parseBackup(JSON.stringify(json)), /第 2 局：白方和黑方請選不同的選手/);
  json.games[1].white = '小馬';
  json.games[1].pgn = '1. Nc6';
  assert.throws(() => parseBackup(JSON.stringify(json)), /第 2 局：棋譜無法讀取/);
  assert.throws(() => parseBackup(JSON.stringify({ ...json, schemaVersion: 9 })), /備份的版本/);
});

test('合併略過相同賽果，保留同編號的原記錄並列出差異', () => {
  const first = game({ note: '保留這一筆' });
  const earlier = game({ id: 'second', white: '小車', black: '小馬', playedAt: '2026-11-28T02:00:00Z' });
  const changed = game({ result: 'black', note: '來自別台' });
  const current = { roster: ['A'], games: [first] };
  const incoming = parseBackup(JSON.stringify(
    createBackup({ roster: ['Ａ', 'Ｂ', 'B'], games: [first, earlier, changed, earlier] }, playedAt)
  ));
  const plan = mergeBackup(current, incoming);
  assert.deepEqual(plan.players, [{ id: 'b', name: 'B' }]);
  assert.deepEqual(plan.games, [earlier]);
  assert.equal(plan.result.added, 1);
  assert.equal(plan.result.skipped, 2);
  assert.deepEqual(plan.result.conflicts, [{ existing: first, incoming: changed, fields: ['result', 'note'] }]);
  const { entries, players } = rateGames(['A', 'B'], [first, ...plan.games]);
  assert.deepEqual(entries.map(({ id }) => id), ['second', 'first']);
  assert.equal(players.get('小馬').rating, 201);
});

test('在空白資料匯入重複編號時也保留先讀到的一局', () => {
  const original = game();
  const later = game({ result: 'draw' });
  const plan = mergeBackup(empty, { roster: [], games: [original, later] });
  assert.deepEqual(plan.games, [original]);
  assert.equal(plan.result.conflicts[0].existing, original);
});

test('成績 CSV 依分數排列，標示暫定並保護可做成試算表公式的代號', () => {
  const table = standingsCsv([
    { name: '未定級', rating: 200, games: 0 },
    { name: '他叫「棋」,"七"', rating: 199, games: 4 },
    { name: '=1+1', rating: 197, games: 6 },
    { name: '小馬', rating: 212, games: 5 },
  ]);
  assert.deepEqual(table.split('\r\n'), [
    '代號,分數,是否暫定,局數', '"小馬",212,否,5', '"他叫「棋」,""七""",199,是,4',
    '"\'=1+1",197,否,6', '"未定級",,,0', '',
  ]);
});

test('改名會更新白黑雙方，累計分數及里程碑也跟到新代號', () => {
  const games = [
    game({ white: 'Ａ班', pgn: firstPgn }),
    game({ id: 'second', white: '小車', black: 'a班', playedAt: '2026-11-29T03:00:00Z' }),
    game({ id: 'practice', rated: false }),
  ];
  const plan = changePlayer({ roster: ['A班'], games }, 'rename', 'ａ班', '小馬');
  assert.deepEqual(plan.players, [{ id: '小馬', name: '小馬' }]);
  assert.equal(plan.removePlayer, 'a班');
  assert.equal(plan.games[0].white, '小馬');
  assert.equal(plan.games[1].black, '小馬');
  assert.equal(plan.games.length, 2);
  const players = rateGames(['小馬'], [...plan.games, games[2]]).players;
  assert.equal(players.get('小馬').games, 2);
  assert.equal(players.get('小馬').rating, 199);
  assert.equal(players.get('小馬').milestones.get('en-passant').ply, 5);
  assert.equal(players.has('a班'), false);
});

test('可合併對局衍生的代號，避免把互相對弈的代號改成同一人', () => {
  const source = [
    game({ white: '馬', black: '車' }),
    game({ id: 'second', white: '小馬', black: '小車', playedAt: '2026-11-29T03:00:00Z' }),
  ];
  const plan = changePlayer({ roster: [], games: source }, 'merge', '馬', '小馬');
  const combined = rateGames(['小馬'], [plan.games[0], source[1]]).players;
  assert.equal(combined.get('小馬').games, 2);
  assert.equal(combined.get('小馬').rating, 224);
  assert.throws(() => changePlayer({ roster: [], games: source }, 'merge', '馬', '車'), /曾互相對弈/);
  assert.throws(() => changePlayer({ roster: [], games: source }, 'rename', '馬', '小馬'), /請用「合併」/);
});

test('選手有對局時不能刪除，只有名單的代號可以刪除', () => {
  const current = { roster: ['新手'], games: [game()] };
  assert.throws(() => changePlayer(current, 'delete', '小車'), /請先合併選手/);
  assert.equal(changePlayer(current, 'delete', '新手').removePlayer, '新手');
  assert.throws(() => changePlayer(empty, 'delete', '新手'), /找不到/);
});

const initialFen = startPuzzle({}).fen();
const draft = (patch = {}) => ({
  id: 'test-draft', pair: { white: '小馬', black: '小車' },
  fen: initialFen, pgn: '1. e4 d5', updatedAt: playedAt, ...patch,
});

test('恢復未完棋局的棋盤、歷史、輪次與雙方代號', () => {
  const recovered = parseMatchDraft(draft());
  assert.deepEqual(recovered.pair, { white: '小馬', black: '小車' });
  assert.equal(recovered.result, null);
  assert.equal(recovered.records.length, 3);
  assert.equal(recovered.position.turn(), 'w');
  assert.equal(recovered.position.get('e4').type, 'p');
  assert.equal(recovered.position.get('d5').color, 'b');
  assert.equal(recovered.position.move('exd5').san, 'exd5');
  assert.throws(() => parseMatchDraft(draft({ fen: 'bad' })), /起始棋盤和棋譜不一致/);
});

test('賽果待存時保留原時間，防止重新整理把已結束的棋當成新局', () => {
  const complete = parseMatchDraft(draft({ pgn: '1. f3 e5 2. g4 Qh4#', result: 'black', playedAt }));
  assert.equal(complete.result, 'black');
  assert.equal(complete.outcome.title, '黑方將死獲勝');
  assert.equal(complete.playedAt, playedAt);
  const declared = parseMatchDraft(draft({ result: 'draw', playedAt, pair: null }));
  assert.equal(declared.result, 'draw');
  assert.equal(declared.pair, null);
  assert.throws(() => parseMatchDraft(draft({ pgn: '1. f3 e5 2. g4 Qh4#', result: 'draw' })), /暫存的賽果/);
});

test('按最後暫存時間選擇棋局，移除一局時保留其它暫存與通關紀錄', () => {
  const entries = new Map([['chess-explorers:completed:v1', '["1A"]']]);
  const storage = {
    get length() { return entries.size; },
    key: (index) => [...entries.keys()][index],
    getItem: (key) => entries.get(key),
    setItem: (key, value) => entries.set(key, value),
    removeItem: (key) => entries.delete(key),
  };
  saveMatchDraft(storage, draft());
  saveMatchDraft(storage, draft({ id: 'new-draft', pair: null, updatedAt: '2026-11-29T03:00:00Z' }));
  assert.equal(readMatchDrafts(storage).length, 2);
  assert.equal(newestMatchDraft(storage).id, 'new-draft');
  removeMatchDraft(storage, 'new-draft');
  assert.equal(newestMatchDraft(storage).id, 'test-draft');
  assert.equal(storage.getItem('chess-explorers:completed:v1'), '["1A"]');
});
