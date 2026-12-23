import {test} from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {Chess} from '../vendor/chess.js';
import {newDuel, playMove, retryFrom, pack} from '../arena/duel.js';
import {levels, levelOf} from '../arena/levels.js';
import {trackNames} from '../arena/music.js';
import {createParty, companionName, feat, adviceFrom, judge, deeds, earned, goal, opening, isRecapture, tallyMove} from '../arena/companions.js';

function memory(initial) {
  const store = new Map();
  return {
    getItem: key => store.get(key) ?? initial ?? null,
    setItem: (key, value) => store.set(key, value),
  };
}

function finished(level, player = 'b', awakened = false) {
  const duel = newDuel(level, player, awakened);
  for (const san of ['f3','e5','g4','Qh4#']) playMove(duel, san);
  return duel;
}

function position(start) {
  if (start.includes('/')) return new Chess(start);
  const game = new Chess();
  if (start) for (const san of start.split(' ')) game.move(san);
  return game;
}

test('each chapter pairs a unique companion with its original territory, theme and portrait', () => {
  const expected = [
    ['橘貓騎士', '晨曦草原', '順風出發'],
    ['松果神偷', '蘑菇森林', '松果小步舞曲'],
    ['砂海鷹王', '黃金沙海', '流沙中的密令'],
    ['蒸汽鐵衛', '齒輪之都', '齒輪城行進曲'],
    ['暗夜狼影', '月蝕古堡', '午夜假面舞會'],
    ['轟雷劍姬', '風暴之巔', '穿越雷雲'],
    ['水晶幼龍', '紫晶洞窟', '水晶迴廊'],
    ['霜雪女皇', '極光聖殿', '永霜聖歌'],
    ['星辰賢者', '星河觀測台', '星軌加冕'],
    ['終極魔王', '熔岩王座', '焚世王座'],
  ];
  assert.equal(levels.length, 10);
  assert.equal(new Set(levels.map(l => l.chapter)).size, 10);
  assert.equal(new Set(levels.map(l => l.art)).size, 10);
  for (const [i, entry] of expected.entries()) {
    const level = levelOf(i + 1);
    assert.equal(level.id, i + 1);
    assert.deepEqual([companionName(level.id), level.realm, trackNames[level.art - 1]], entry);
    for (const field of ['chapter', 'skill', 'mission', 'story', 'oath']) {
      assert.ok(level[field].trim().length > 0, field);
    }
    for (const prefix of ['', 'face-']) {
      const asset = new URL('../arena/art/' + prefix + level.art + '.webp', import.meta.url);
      assert.ok(statSync(asset).size > 0);
    }
  }
});

test('ordinary wins unlock exactly once, losing, drawing, unfinished and replay wins never recruit', () => {
  const storage = memory();
  const party = createParty(storage, []);
  const win = finished(3);
  const retry = retryFrom(win, 2);
  for (const san of ['e5','g4','Qh4#']) playMove(retry, san);
  const draw = newDuel(5, 'w');
  for (let i = 0; i < 2; i++) for (const san of ['Nf3','Nf6','Ng1','Ng8']) playMove(draw, san);
  assert.equal(draw.end.result, 'draw');
  assert.equal(retry.end.result, 'win');
  for (const duel of [draw, finished(3, 'w'), retry, newDuel(1, 'w')]) {
    assert.equal(party.enlist(duel), false);
  }
  assert.equal(party.count, 0);
  assert.equal(party.choose(1), false);
  assert.equal(party.active, null);
  assert.equal(party.enlist(win), true);
  assert.equal(party.active, 3);
  assert.equal(party.enlist(win), false);
  assert.equal(party.enlist(finished(7)), true);
  assert.equal(party.active, 3);
  assert.equal(party.choose(8), false);
  assert.equal(party.active, 3);
  assert.equal(party.choose(7), true);
  const restored = createParty(storage, []);
  assert.equal(restored.count, 2);
  assert.equal(restored.active, 7);
  assert.equal(restored.choose(null), true);
  assert.equal(createParty(storage, []).active, null);
});

test('legacy wins follow the character through the chapter reorder and are only imported once', () => {
  const storage = memory();
  const dragon = pack(finished(3));
  const wolf = pack(finished(8));
  const party = createParty(storage, [
    dragon, dragon, wolf, pack(finished(4, 'w')), {...pack(finished(7)), practiceFrom:0},
    {...dragon, level:0}, {...wolf, level:11},
  ]);
  assert.equal(party.count, 2);
  assert.equal(party.has(7), true);
  assert.equal(party.has(5), true);
  assert.equal(party.has(3), false);
  assert.equal(party.choose(5), true);
  const reloaded = createParty(storage, [pack(finished(6))]);
  assert.equal(reloaded.count, 2);
  assert.equal(reloaded.active, 5);
  assert.equal(reloaded.has(4), false);
});

test('only a regular tenth win unlocks the boss, an awakened win earns a separate lasting trophy', () => {
  const storage = memory();
  const normal = finished(10);
  const awakened = finished(10, 'b', true);
  const party = createParty(storage, [
    pack(awakened), {...pack(normal), practiceFrom:0}, {...pack(normal), moves:['f2f3']},
  ]);
  assert.equal(party.enlist(awakened), false);
  assert.equal(party.has(10), false);
  assert.equal(party.defeatedAwakened, false);
  assert.equal(party.enlist(normal), true);
  const older = createParty(storage, []);
  assert.equal(older.has(10), true);
  const trial = retryFrom(awakened, 4);
  playMove(trial, 'Qh4#');
  const draw = newDuel(10, 'w', true);
  for (let i = 0; i < 2; i++) for (const san of ['Nf3','Nf6','Ng1','Ng8']) playMove(draw, san);
  for (const game of [trial, draw, finished(10, 'w', true), newDuel(10, 'w', true)]) {
    assert.equal(party.enlist(game), false);
    assert.equal(party.defeatedAwakened, false);
  }
  assert.equal(party.enlist(awakened), false);
  assert.equal(party.defeatedAwakened, true);
  assert.equal(party.count, 1);
  assert.equal(party.active, 10);
  older.choose(null);
  const restored = createParty(storage, []);
  assert.equal(restored.count, 1);
  assert.equal(restored.defeatedAwakened, true);
});

test('legacy tenth wins and parties can challenge the awakened king without receiving the trophy', () => {
  const old = pack(finished(10));
  delete old.awakened;
  for (const party of [createParty(memory(), [old]), createParty(memory('{"members":[10]}'), [])]) {
    assert.equal(party.has(10), true);
    assert.equal(party.defeatedAwakened, false);
  }
});

test('an older tab saving progress preserves companions unlocked in the other tab', () => {
  const storage = memory();
  const tabA = createParty(storage, []);
  const tabB = createParty(storage, []);
  assert.equal(tabA.enlist(finished(3)), true);
  assert.equal(tabB.enlist(finished(5)), true);
  assert.equal(tabB.seal(finished(5), {count:1}), true);
  assert.deepEqual(tabA.snapshot().members, [3,5], 'export from an older tab includes later recruits');
  assert.deepEqual(tabA.snapshot().seals, [5]);
  assert.equal(tabA.choose(3), true);
  const merged = createParty(storage, []);
  assert.equal(merged.count, 2);
  assert.ok(merged.has(3) && merged.has(5));
  assert.equal(merged.active, 3);
});

test('invalid or unavailable local storage does not equip a locked companion or block play', () => {
  const damaged = createParty(memory('bad json'), []);
  assert.equal(damaged.count, 0);
  const malformed = createParty(memory(JSON.stringify({active:9, members:[3,3,0,11,'5',-1,4.5]})), []);
  assert.equal(malformed.count, 1);
  assert.equal(malformed.active, null);
  assert.equal(malformed.has(3), true);
  assert.equal(malformed.enlist({...finished(1), level:11}), false);
  const offline = createParty(null, []);
  assert.equal(offline.enlist(finished(10)), true);
  assert.equal(offline.active, 10);
  assert.equal(offline.choose(null), false);
  assert.equal(offline.active, null);
});

test('each chapter notices its position and rewards its own chess motif without altering the board', () => {
  const situations = [
    [1, '', 'e4', /[de][45].*中央/, /中央.*e4/],
    [2, 'e4 d5', 'Nc3', /e4.*d5.*保護/, /守住.*e4/],
    [3, 'e4 d5', 'exd5', /d5.*吃回/, /能吃回/],
    [4, 'e4 e5 Nf3 Nc6 Bc4 Bc5', 'O-O', /可以王車易位/, /王車易位/],
    [5, '8/2q5/5k2/8/8/2N5/1P6/1K6 w - - 0 1', 'Nd5+', /c3.*同時攻擊/, /c7.*f6|f6.*c7/],
    [6, 'e4 f6', 'Qh5+', /d1.*將軍/, /h5.*將軍/],
    [7, 'e4 d6 Nf3 Nc6', 'Bb5', /f1.*絕對牽制/, /絕對牽制.*c6/],
    [8, '7k/8/R7/8/8/8/8/6K1 w - - 0 1', 'Ra7', /h8.*出口/, /封住.*[gh]7/],
    [9, 'e4 d5', 'e5', /e4.*d5/, /e4.*脫險/],
    [10, 'f3 e5 g4', 'Qh4#', /d8.*一步將死/, /將死/],
  ];
  for (const [id, start, san, hint, reward] of situations) {
    const game = position(start);
    const before = game.fen();
    assert.match(adviceFrom(id, game), hint);
    assert.equal(game.fen(), before);
    assert.match(feat(id, game.move(san)), reward);
    assert.equal(feat(id, position('').move('a3')), '');
  }
});

test('genuine checks take priority over role hints, finished games stay quiet', () => {
  assert.doesNotMatch(adviceFrom(9, position('e4 d5')), /退/);
  const checked = position('e4 f6 Qh5+');
  const mate = position('f3 e5 g4 Qh4#');
  for (const {id} of levels) {
    assert.match(adviceFrom(id, checked), /先救王/);
    assert.equal(adviceFrom(id, mate), '');
  }
  assert.equal(adviceFrom(null, position('')), '');
  assert.equal(adviceFrom(11, position('')), '');
});

test('motifs distinguish legal replies, intervening pawns, both castles, check and mate', () => {
  const pinned = position('4k3/8/4p3/3q4/2B5/8/8/4R1K1 w - - 0 1');
  const move = pinned.move('Bxd5');
  assert.ok(pinned.isAttacked('d5', 'b'));
  assert.match(feat(3, move), /無法立刻吃回/);
  assert.equal(feat(7, position('e4 e5 Nf3 Nc6').move('Bb5')), '');
  assert.match(feat(4, position('r3k2r/8/8/8/8/8/8/4K3 b kq - 0 1').move('O-O-O')), /王車易位/);
  assert.equal(feat(10, position('e4 f6').move('Qh5+')), '');
});

test('a lucky move is not a lesson: tasks reject moves that only look like the idea', () => {
  const cases = [
    [1, 'e4 d5', 'd4', 'the e-pawn is left to be taken'],
    [2, 'e4 e5', 'Nc3', 'nothing was under attack'],
    [3, 'e4 d5 Qg4 c6', 'Qxc8', 'a queen for a guarded bishop'],
    [5, 'e4 c6', 'Qh5', 'two guarded pawns are not a fork'],
    [6, 'Nc3 e5 Nd5 h5', 'Nxc7+', 'the checking knight is simply lost'],
    [7, 'a4 g5 c3 a5 e3 h5', 'Qxh5', 'a pinned pawn, and the queen is lost'],
    [8, 'e4 e5', 'Qh5', 'the king still has room'],
    [9, 'e4 d5 Nf3 dxe4', 'Nd4', 'out of one attack and into another'],
  ];
  for (const [id, start, san, why] of cases) assert.equal(feat(id, position(start).move(san)), '', why);
  // ...unless the new square really is safe.
  assert.match(feat(9, position('e4 d5 Nf3 dxe4').move('Ng5')), /f3.*脫險/);
  assert.match(feat(3, position('e4 d5').move('exd5')), /不吃虧/);
  assert.match(feat(5, position('8/5q2/2k5/8/8/5N2/P7/6K1 w - - 0 31').move('Ne5+')), /捉雙/);
  // Stalemate is never a way to seal the last door.
  assert.equal(feat(8, position('7k/5K2/8/6Q1/8/8/8/8 w - - 0 1').move('Qg6')), '');
});

test('a seal needs enough real uses: two central steps in the opening, or two safe captures including a recapture', () => {
  assert.deepEqual(levels.map(l => goal(l.id)), [2, 2, 2, 1, 1, 2, 1, 2, 2, 1]);
  for (const l of levels) assert.ok(l.seal.length > 3);
  const centre = newDuel(1, 'w');
  for (const san of ['e4', 'a6', 'd4', 'a5']) playMove(centre, san);
  assert.deepEqual(deeds(1, centre.records, 'w'), {count: 2, slips: 0, last: '站上中央的 d4', turn: 2});
  assert.equal(earned(1, deeds(1, centre.records, 'w')), true);
  assert.equal(deeds(1, centre.records, 'b').count, 0);
  // The same step on move seven is too late to be an opening idea.
  const late = position('a3 a6 b3 b6 c3 c6 g3 g6 h3 h6 Bb2 Bb7').move('e4');
  assert.equal(opening, 6);
  assert.match(feat(1, late), /中央/);
  assert.equal(judge(1, late, 7).deed, '');
  assert.match(judge(1, late, 6).deed, /中央/);

  const hawk = newDuel(3, 'w');
  for (const san of ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5', 'd4', 'e5']) playMove(hawk, san);
  let tally = deeds(3, hawk.records, 'w');
  assert.equal(tally.count, 1);
  assert.equal(earned(3, tally), false, 'one good capture is not yet two');
  playMove(hawk, 'dxe5');
  tally = deeds(3, hawk.records, 'w');
  assert.equal(tally.count, 2);
  assert.equal(earned(3, tally), false, 'two safe captures but no recapture');
  assert.equal(tally.recaptures, 0);
  assert.match(levelOf(3).seal, /至少一次是回吃/);
  const black = deeds(3, hawk.records, 'b');
  assert.equal(black.recaptures, 1, 'Black took back on d5');
  for (const san of ['Qxe5+', 'Be2', 'Bg4', 'Nf3', 'Bxf3', 'a3']) playMove(hawk, san);
  tally = deeds(3, hawk.records, 'w');
  assert.equal(tally.slips, 1, 'the bishop on f3 was not taken back');
  assert.match(tally.lastSlip, /沒有吃回 f3/);
  assert.match(tally.last, /不吃虧/);
  assert.equal(tally.slipTurn, 8);
  assert.equal(earned(3, tally), false);
  // A good exchange after a missed one still completes the lesson.
  const prior = playMove(hawk, 'Bxa3');
  const took = playMove(hawk, 'bxa3');
  assert.match(tallyMove(tally, 3, took, prior).deed, /吃回主教/);
  assert.equal(tally.recaptures, 1);
  assert.equal(tally.slips, 1);
  assert.equal(earned(3, tally), true, 'slips affect the perfect challenge only');
  assert.deepEqual(tally, deeds(3, hawk.records, 'w'), 'reload preserves the error and the recovery separately');
  const greedy = position('e4 d5 Qg4 c6');
  assert.match(judge(3, greedy.move('Qxc8'), 3).slip, /吃了主教/);
  assert.equal(judge(3, position('f3 e5 g4').move('Qh4#'), 3).slip, '');

  // Guarding counts as the answer to a fresh attack, not to an old one.
  const squirrel = newDuel(2, 'w');
  for (const san of ['e4', 'd5', 'Nc3']) playMove(squirrel, san);
  assert.match(deeds(2, squirrel.records, 'w').last, /守住 e4/);
  const slow = newDuel(2, 'w');
  for (const san of ['e4', 'd5', 'a3', 'a6', 'Nc3']) playMove(slow, san);
  assert.match(feat(2, slow.records.at(-1).move), /守住 e4/);
  assert.equal(deeds(2, slow.records, 'w').count, 0, 'the pawn had been hanging for a turn');
});

test('bell seals are kept with the party, only for ordinary wins with the idea in them', () => {
  const storage = memory();
  const party = createParty(storage, []);
  const won = finished(4);
  assert.equal(party.seal(won, {count: 1, slips: 0}), false, 'not yet a companion');
  party.enlist(won);
  assert.equal(party.seal(won, {count: 0, slips: 0}), false);
  assert.equal(party.seal(won, {count: 1, slips: 0}), true);
  assert.equal(party.seal(won, {count: 1, slips: 0}), false, 'only once');
  assert.equal(party.sealed(4), true);
  assert.equal(party.seals, 1);
  party.enlist(finished(3));
  assert.equal(party.seal(finished(3), {count: 2, slips: 0}), false, 'a recapture is required');
  const practice = finished(3);
  practice.practiceFrom = 0;
  const learned = {count: 2, recaptures: 1, slips: 1};
  assert.equal(party.seal(practice, learned), false);
  assert.equal(party.seal(finished(3, 'w'), learned), false);
  assert.equal(party.seal(finished(3), learned), true, 'an ordinary win counts even after an earlier lapse');
  party.enlist(finished(10));
  assert.equal(party.seal(finished(10, 'b', true), {count: 1, slips: 0}), false);
  const reopened = createParty(storage, []);
  assert.deepEqual(reopened.snapshot(), {members: [3, 4, 10], seals: [3,4], active: 4, defeatedAwakened: false});
  // Parties saved before seals existed still load, and a seal without its companion does not.
  const legacy = createParty(memory(JSON.stringify({members: [1, 2], active: 2, defeatedAwakened: false})), []);
  assert.equal(legacy.seals, 0);
  assert.equal(legacy.sealed(1), false);
  const forged = createParty(memory(JSON.stringify({members: [1], active: 1, seals: [1, 7, 'x']})), []);
  assert.deepEqual(forged.snapshot().seals, [1]);
});

test('en passant and promotion recaptures use the landing square of the last capture', () => {
  const game = position('e4 a6 e5');
  const push = game.move('d5');
  const ep = game.move('exd6');
  const back = game.move('cxd6');
  assert.equal(isRecapture(ep, push), false, 'a double push did not take a piece');
  assert.equal(isRecapture(back, ep), true);
  assert.match(judge(3, back, 3, ep).deed, /吃回兵/);
  const promo = position('rr2k3/1P6/8/8/8/8/8/4K2R w K - 0 1');
  const queen = promo.move('bxa8=Q');
  assert.match(judge(3, promo.move('Rxa8'), 1, queen).deed, /吃回皇后/);
});

test('moving the g3 defender creates mate on h4, while Nf3 must never be penalized', () => {
  const g = position('f4 e5 g3 exf4');
  const before = g.fen();
  const reply = g.history({verbose:true}).at(-1);
  const first = adviceFrom(3, g);
  const second = adviceFrom(3, g, first);
  assert.match(first, /g3.*f4.*h4.*將死/);
  assert.match(second, /將死.*h4/);
  assert.notEqual(first, second);
  assert.equal(g.fen(), before);
  const bad = g.move('gxf4');
  assert.equal(feat(3, bad), '');
  assert.match(judge(3, bad, 3, reply).slip, /h4.*將死/);
  assert.ok(g.moves().includes('Qh4#'));
  g.undo();
  const good = g.move('Nf3');
  assert.equal(judge(3, good, 3, reply).slip, '');
  assert.ok(!g.moves().some(s => s.endsWith('#')));
});

test('repeated warnings still mention the urgent square, however tempting the chapter task', () => {
  const castle = position('e4 e5 Nf3 Nc6 Bc4 d6 Qe2 Nd4');
  const attacks = [
    [castle, /e2 的皇后.*d4/],
    [position('f3 e5 g4'), /d8.*一步將死|一步將死.*d8/],
    [position('f3 e5 g4 a6'), /皇后.*h4.*將死/],
    [position('e4 f6 Qh5+'), /先救王/],
  ];
  for (const {id} of levels) for (const [game, hint] of attacks) {
    const before = game.fen();
    const first = adviceFrom(id, game);
    const second = adviceFrom(id, game, first);
    assert.match(first, hint);
    assert.match(second, hint);
    assert.notEqual(first, second);
    assert.equal(before, game.fen());
  }
  assert.equal(feat(4, castle.move('O-O')), '', 'castling drops the queen');
  assert.ok(castle.moves().includes('Nxe2+'));
});

test('a companion never points at a move that loses a piece, and does not repeat itself', () => {
  const knight = position('Nc3 e5 Nd5 h5');
  assert.doesNotMatch(adviceFrom(6, knight), /有機會將軍/);
  assert.match(adviceFrom(3, position('e4 e5 Nf3 Nc6')), /硬吃會吃虧/);
  assert.match(adviceFrom(3, position('e4 d5 Qg4 c6')), /g4 的皇后 被 c8 盯上了/);
  assert.doesNotMatch(adviceFrom(7, position('a4 g5 c3 a5 e3 h5')), /有機會形成絕對牽制/);
  // Whatever the lesson, a piece about to be lost comes first.
  const hanging = position('e4 d5 Nf3 dxe4');
  for (const id of [4, 5, 6, 7, 8, 10]) assert.match(adviceFrom(id, hanging), /f3 的馬 被 e4 盯上了/);
  assert.match(adviceFrom(2, hanging), /f3 的馬.*移到安全的格子/);
  assert.match(adviceFrom(9, hanging), /f3 的馬.*安全的格子/);
  for (const {id} of levels) {
    for (const game of [position(''), position('e4 e5 Nf3 Nc6 Bc4 Bc5'), hanging]) {
      const before = game.fen();
      const first = adviceFrom(id, game);
      const second = adviceFrom(id, game, first);
      const third = adviceFrom(id, game, second);
      assert.ok(first && second && third);
      assert.notEqual(second, first);
      assert.notEqual(third, second);
      assert.equal(game.fen(), before);
    }
  }
});

test('random play rarely hits the strict motifs and chapter three filters out free captures alone', () => {
  // A fixed generator keeps the sample the same on every run.
  let seed = 20261223;
  const random = () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const games = 16;
  let twoCaptures = 0;
  const lucky = Array(11).fill(0);
  for (let n = 0; n < games; n++) {
    const duel = newDuel(1, 'w');
    while (!duel.end && duel.records.length <= 80) {
      const moves = duel.game.moves();
      playMove(duel, moves[Math.floor(random() * moves.length)]);
    }
    for (const {id} of levels) {
      const tally = deeds(id, duel.records, 'w');
      if (id === 3 && tally.count >= 2) twoCaptures++;
      if (earned(id, tally)) lucky[id]++;
    }
  }
  // Two random players hang pieces on every move, far more than any guardian
  // does, so forks, checks and rescues do turn up. The ideas that need care
  // stay rare even here. A recapture, unlike an entirely error-free game,
  // does allow comebacks. Check it filters most pure capture streaks.
  assert.ok(twoCaptures >= games / 2 && lucky[3] <= twoCaptures / 3);
  const strict = [1, 2, 4, 7, 10];
  for (const {id} of levels) {
    assert.ok(lucky[id] <= (strict.includes(id) ? 2 : games / 2), 'chapter ' + id + ': ' + lucky[id] + ' of ' + games);
  }
});

test('第一關整盤都有照盤面說的提醒，過了開局就不再叫孩子搶中央', () => {
  const lines = (game, times = 6) => {
    const heard = [];
    for (let i = 0; i < times; i++) heard.push(adviceFrom(1, game, heard.at(-1) ?? ''));
    return heard;
  };
  // 中央已經有自己的棋，不再問「能先占一格嗎」。
  assert.ok(lines(position('e4 e5')).every((line) => !/先占一格/.test(line)));
  // 過了六手，就不再提中央格。
  const later = position('e4 e6 d3 d6 Nf3 Nf6 Be2 Be7 O-O O-O h3 h6 a3 a6');
  const heard = lines(later);
  assert.ok(heard.every((line) => line && !/中央/.test(line)));
  assert.ok(heard.some((line) => /還有馬或主教沒出過門/.test(line)));
  assert.ok(heard.some((line) => /對方剛剛走的那枚棋/.test(line)));
  // 對方的馬沒人守，白方的皇后能安全吃掉；有同伴守著就不說。
  assert.match(adviceFrom(1, position('6k1/5ppp/8/3n4/8/8/5PPP/3Q2K1 w - - 0 1')), /d5 的馬 可以安全吃掉/);
  assert.doesNotMatch(adviceFrom(1, position('6k1/5ppp/4p3/3n4/8/8/5PPP/3Q2K1 w - - 0 1')), /安全吃掉/);
});

test('領先很多時教怎麼收尾，沒領先就不說', () => {
  const ahead = position('7k/6pp/8/8/8/8/5PPP/Q5K1 w - - 0 1');
  const even = position('6k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 1');
  for (const { id } of levels) {
    const said = [];
    for (let i = 0; i < 4; i++) said.push(adviceFrom(id, ahead, said.at(-1) ?? ''));
    assert.ok(said.some((line) => /將死/.test(line)), `第 ${id} 關`);
    assert.doesNotMatch(adviceFrom(id, even), /領先/);
  }
  const wide = position('4k3/pppppppp/8/8/8/8/8/QQ2K3 b - - 0 1');
  assert.doesNotMatch(adviceFrom(1, wide), /你領先/);
});

test('同一個局面出現第二次就先提醒，領先和落後說的話不同', () => {
  const twice = position('Nf3 Nf6 Ng1 Ng8');
  const before = twice.fen();
  for (const { id } of levels) assert.match(adviceFrom(id, twice), /出現第二次了，再一次就算和局/);
  assert.equal(twice.fen(), before);
  assert.doesNotMatch(adviceFrom(1, position('Nf3 Nf6 Ng1')), /第二次/);
  const shuffled = (fen) => { const game = new Chess(fen); for (const san of ['Kf1', 'Kf8', 'Kg1', 'Kg8']) game.move(san); return game; };
  assert.match(adviceFrom(1, shuffled('6k1/5pp1/7p/8/8/8/R4PPP/6K1 w - - 0 1')), /第二次.*你領先，換一條路走/);
  assert.match(adviceFrom(1, shuffled('6k1/r4ppp/8/8/8/7P/5PP1/6K1 w - - 0 1')), /第二次.*和局是好消息/);
});

test('馬和主教出過門又回家，就不說它們沒出過門', () => {
  const game = position('Nf3 Nf6 Nc3 Nc6 e4 e5 Bc4 Bc5 Bf1 a6 d3 d6 Bd2 a5 Bc1 h6 Ng1 h5 Nb1 b6');
  const heard = [];
  for (let i = 0; i < 8; i++) heard.push(adviceFrom(1, game, heard.at(-1) ?? ''));
  assert.ok(heard.every((line) => !/沒出過門/.test(line)), heard.join());
});
