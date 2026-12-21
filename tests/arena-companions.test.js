import {test} from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {Chess} from '../vendor/chess.js';
import {newDuel, playMove, retryFrom, pack} from '../arena/duel.js';
import {levels, levelOf} from '../arena/levels.js';
import {trackNames} from '../arena/music.js';
import {createParty, companionName, feat, adviceFrom} from '../arena/companions.js';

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
    [5, '8/2q5/5k2/8/8/2N5/8/1K6 w - - 0 1', 'Nd5+', /c3.*同時攻擊/, /c7.*f6|f6.*c7/],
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
