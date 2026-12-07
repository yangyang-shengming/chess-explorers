import assert from 'node:assert/strict';
import test from 'node:test';
import { Chess } from '../vendor/chess.js';
import { lessons, plans, sizes, ages, durations, gates, promises, hypotheses, numberIn } from '../teacher/pilot/route.js';
import { buildSchedule, minutesFor, walkthrough, worked, needsTrim, defaults } from '../teacher/pilot/schedule.js';
import { cards, exitCards, gemGrab, lines } from '../teacher/pilot/pack-1.js';

const files = 'abcdefgh';
const lesson = (n) => lessons.find((item) => item.n === n);
const boardOf = (n, key) => lesson(n).segments[key].board.fen;

// 沒有王的練習盤用這個小棋規：白棋是走的一方，黑棋可吃，白棋擋路。
function grid(fen) {
  const rows = fen.split('/');
  assert.equal(rows.length, 8, fen);
  const map = new Map();
  rows.forEach((row, index) => {
    let file = 0;
    for (const char of row) {
      if (/\d/.test(char)) file += Number(char);
      else { map.set(files[file] + (8 - index), char); file += 1; }
    }
    assert.equal(file, 8, fen);
  });
  return map;
}

function reach(map, from) {
  const piece = map.get(from);
  const x = files.indexOf(from[0]);
  const y = Number(from[1]);
  const moves = [];
  const captures = [];
  const visit = (dx, dy, slide) => {
    for (let step = 1; step <= (slide ? 7 : 1); step += 1) {
      const nx = x + dx * step;
      const ny = y + dy * step;
      if (nx < 0 || nx > 7 || ny < 1 || ny > 8) return;
      const square = files[nx] + ny;
      const target = map.get(square);
      if (!target) { moves.push(square); continue; }
      if (target === target.toLowerCase()) captures.push(square);
      return;
    }
  };
  const straight = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const diagonal = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  if (piece === 'R') straight.forEach(([dx, dy]) => visit(dx, dy, true));
  if (piece === 'B') diagonal.forEach(([dx, dy]) => visit(dx, dy, true));
  if (piece === 'Q') [...straight, ...diagonal].forEach(([dx, dy]) => visit(dx, dy, true));
  if (piece === 'K') [...straight, ...diagonal].forEach(([dx, dy]) => visit(dx, dy, false));
  if (piece === 'N') [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].forEach(([dx, dy]) => visit(dx, dy, false));
  if (piece === 'P') {
    const ahead = files[x] + (y + 1);
    if (!map.get(ahead)) {
      moves.push(ahead);
      const two = files[x] + (y + 2);
      if (y === 2 && !map.get(two)) moves.push(two);
    }
    for (const dx of [-1, 1]) {
      const square = files[x + dx] + (y + 1);
      const target = x + dx >= 0 && x + dx <= 7 ? map.get(square) : null;
      if (target && target === target.toLowerCase()) captures.push(square);
    }
  }
  return { moves: moves.sort(), captures: captures.sort() };
}

const game = (placement, turn = 'w', castling = '-', ep = '-') => new Chess(`${placement} ${turn} ${castling} ${ep} 0 1`);
const sans = (position) => position.moves().map((san) => san.replace(/[+#]/g, '')).sort();

test('十堂都有關卡、五段流程與三層題', () => {
  assert.deepEqual(lessons.map((item) => item.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  for (const item of lessons) {
    assert.ok(item.gate && item.hook.en && item.hook.zh && item.cutFirst && item.catchUp, '第 ' + item.n + ' 堂');
    assert.deepEqual(Object.keys(item.segments), ['open', 'core1', 'core2', 'play', 'close']);
    for (const key of ['core1', 'core2']) {
      const segment = item.segments[key];
      assert.equal(segment.tiers.length, 3);
      assert.ok(segment.rounds.length >= 2 && segment.switchWhen && segment.noProjector);
      assert.ok(segment.tiers[0].startsWith('★ ') && segment.tiers[1].startsWith('★★ ') && segment.tiers[2].startsWith('★★★ '));
    }
    for (const segment of Object.values(item.segments)) if (segment.board) grid(segment.board.fen.split(' ')[0]);
    for (const id of item.gateIds) assert.ok(gates.some((gate) => gate.id === id));
  }
  for (const plan of plans) for (const n of plan.lessons) assert.ok(lesson(n));
  assert.equal(promises.length, plans.length * durations.length);
  assert.ok(hypotheses.every((item) => item.text && item.measure));
});

test('三關都在第 5 堂前被看到至少三次', () => {
  for (const gate of gates) {
    assert.ok(gate.seenIn.length >= 3, gate.name);
    assert.equal(gate.seenIn.at(-1)[0], 5);
    for (const [n] of gate.seenIn) assert.ok(lesson(n).gateIds.includes(gate.id), gate.name + ' 第 ' + n + ' 堂');
  }
});

test('每一種班況的時間軸都剛好排滿', () => {
  for (const item of lessons) for (const { id: duration } of durations) for (const size of sizes) for (const age of ages) {
    const schedule = buildSchedule(item.n, { plan: 'course', duration, size: size.id, age: age.id, gear: 'board' });
    assert.equal(schedule.total, duration);
    assert.equal(schedule.rows.at(-1).end, duration);
    assert.equal(schedule.rows.length, duration === 90 ? 6 : 4);
    for (const row of schedule.rows) {
      assert.ok(row.minutes >= 5, '第 ' + item.n + ' 堂 ' + row.key);
      if (!row.rounds) continue;
      assert.equal(row.rounds.reduce((sum, round) => sum + round.minutes, 0), row.minutes);
      assert.ok(row.rounds.every((round) => round.minutes >= 2));
    }
  }
});

test('基準時間與大班、首堂的調整', () => {
  assert.deepEqual(minutesFor(2, { duration: 60, size: 'small' }), { open: 6, core1: 23, core2: 23, close: 8 });
  assert.deepEqual(minutesFor(2, { duration: 90, size: 'small' }), { open: 6, core1: 23, core2: 23, close: 8, rest: 5, play: 25 });
  assert.deepEqual(minutesFor(2, { duration: 60, size: 'large' }), { open: 8, core1: 21, core2: 21, close: 10 });
  assert.deepEqual(minutesFor(1, { duration: 60, size: 'large' }), { open: 12, core1: 19, core2: 19, close: 10 });
  assert.deepEqual(minutesFor(1, { duration: 90, size: 'small' }), { open: 10, core1: 21, core2: 21, close: 8, rest: 5, play: 25 });
  assert.equal(needsTrim({ duration: 60, size: 'large', age: 'mixed' }), true);
  assert.equal(needsTrim({ duration: 90, size: 'large', age: 'mixed' }), false);
});

test('八堂班自己編號 1 到 8，不提沒教過的內容', () => {
  const eight = plans.find(({ id }) => id === 'eight');
  assert.equal(plans[0], eight);
  assert.equal(defaults.plan, 'eight');
  assert.deepEqual(eight.lessons, [1, 2, 3, 4, 5, 6, 9, 10]);
  assert.deepEqual(eight.lessons.map((n) => numberIn('eight', n)), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(numberIn('eight', 7), null);
  assert.equal(numberIn('course', 9), 9);
  assert.equal(numberIn('stageB', 6), 6);
  assert.deepEqual(eight.lessons.map((n) => lesson(n).stage).join(''), 'AAAAABBB');
  // 八堂班的課文不能提到沒排進來的兩堂，也不能用八堂班裡對不上的堂次。
  for (const n of eight.lessons) {
    const words = JSON.stringify(lesson(n));
    assert.doesNotMatch(words, /開局三件事|馬叉|雙重攻擊|四步殺/, '第 ' + n + ' 課');
    assert.doesNotMatch(words, /第\s?(7|8|9|10|七|八|九|十)\s?堂/, '第 ' + n + ' 課');
  }
  for (const gate of gates) for (const [n] of gate.seenIn) assert.ok(eight.lessons.includes(n));
});

test('每個班型的節點都落在自己的課裡，最後一堂是結業', () => {
  for (const plan of plans) {
    assert.ok(plan.checkpoints.length >= 1, plan.label);
    for (const [n, name, what] of plan.checkpoints) assert.ok(plan.lessons.includes(n) && name && what, plan.label);
    assert.equal(plan.checkpoints.at(-1)[0], plan.lessons.at(-1));
    assert.equal(plan.checkpoints.at(-1)[1], '結業');
  }
});

test('三個實排班型排得出每一堂', () => {
  const [eight, camp, course] = worked.map(({ options }) => walkthrough(options));
  assert.deepEqual(eight.lessons.map((item) => item.n), [1, 2, 3, 4, 5, 6, 9, 10]);
  assert.deepEqual(eight.lessons.map((item) => item.no), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(eight.lessons.filter((item) => item.checkpoint).map((item) => item.no), [3, 5, 8]);
  assert.ok(eight.lessons.every((item) => !item.trim && item.rows.at(-1).end === 60));
  assert.deepEqual(minutesFor(2, worked[0].options), { open: 7, core1: 22, core2: 22, close: 9 });
  assert.deepEqual(minutesFor(1, worked[0].options), { open: 11, core1: 20, core2: 20, close: 9 });
  assert.ok(eight.promise);
  assert.deepEqual(camp.lessons.map((item) => item.n), [1, 2, 3, 4, 5]);
  assert.ok(camp.lessons.every((item) => item.trim && item.rows.at(-1).end === 60));
  assert.equal(course.lessons.length, 10);
  assert.ok(course.lessons.every((item) => !item.trim && item.rows.at(-1).end === 90));
  assert.ok(camp.promise && course.promise);
});

test('第 1 堂局面卡與出口卡的答案符合棋規', () => {
  for (const card of [...cards, ...exitCards]) {
    const { captures } = reach(grid(card.fen), card.mover);
    assert.deepEqual(captures, [...card.answers].sort(), '卡 ' + card.id);
  }
  assert.deepEqual(reach(grid(boardOf(1, 'core1')), 'b1').captures, []);
  assert.ok(!reach(grid(boardOf(1, 'core1')), 'b1').moves.includes('b5'));
  assert.equal(new Set(exitCards.map((card) => card.fen)).size, exitCards.length);
  for (const key of Object.keys(lines)) assert.ok(lesson(1).segments[key]);
});

test('搶寶石開局對稱，白方第一手吃不到寶石', () => {
  const map = grid(gemGrab.fen);
  assert.equal(gemGrab.fen, boardOf(1, 'core2'));
  const turned = (square) => files[7 - files.indexOf(square[0])] + (9 - Number(square[1]));
  for (const [square, piece] of map) {
    const twin = map.get(turned(square));
    assert.ok(twin && twin !== piece && twin.toLowerCase() === piece.toLowerCase(), square);
  }
  assert.deepEqual(reach(map, 'a1').captures, []);
  assert.deepEqual(reach(map, 'c1').captures, []);
});

test('開場 A 局是將死，B 局黑王可以吃皇后', () => {
  const a = game(boardOf(1, 'open'), 'b');
  assert.ok(a.isCheckmate());
  assert.deepEqual(sans(game('7k/6Q1/4K3/8/8/8/8/8', 'b')), ['Kxg7']);
});

test('第 2 堂：馬的落點與兵的走法', () => {
  assert.deepEqual(reach(grid(boardOf(2, 'core1')), 'd4').moves, ['b3', 'b5', 'c2', 'c6', 'e2', 'e6', 'f3', 'f5']);
  const pawns = grid(boardOf(2, 'core2'));
  assert.deepEqual(reach(pawns, 'a2'), { moves: ['a3', 'a4'], captures: [] });
  assert.deepEqual(reach(pawns, 'c4'), { moves: [], captures: ['d5'] });
  assert.deepEqual(reach(pawns, 'e4'), { moves: [], captures: ['d5'] });
  assert.deepEqual(reach(grid(boardOf(2, 'close')), 'g1'), { moves: ['h3'], captures: ['f3'] });
});

test('第 3 堂：六張救王卡各有預期的解法', () => {
  assert.deepEqual(sans(game(boardOf(3, 'core1'))), ['Bf1', 'Kg2', 'Rxe1']);
  assert.deepEqual(sans(game('6k1/8/8/8/8/6P1/5P1P/4r1K1')), ['Kg2']);
  assert.deepEqual(sans(game('6k1/8/8/8/2B5/8/5PPP/4r1K1')), ['Bf1']);
  assert.deepEqual(sans(game('6k1/8/8/8/8/8/5PPP/R3r1K1')), ['Rxe1']);
  assert.deepEqual(sans(game(boardOf(3, 'close'))), ['Kf1', 'Kh1', 'gxf3']);
  const mate = game(boardOf(3, 'core2'));
  assert.ok(mate.isCheckmate());
  const mateInOne = game('7k/8/6K1/8/8/8/8/R7');
  assert.deepEqual(mateInOne.moves().filter((san) => san.endsWith('#')), ['Ra8#']);
});

test('第 4 堂：易位、升變與吃過路兵', () => {
  assert.ok(['O-O', 'O-O-O'].every((san) => game(boardOf(4, 'core1'), 'w', 'KQkq').moves().includes(san)));
  const blocked = game('4k3/8/8/8/8/8/8/R3KB1R', 'w', 'KQ').moves();
  assert.ok(!blocked.includes('O-O') && blocked.includes('O-O-O'));
  const attacked = game('4kr2/8/8/8/8/8/8/R3K2R', 'w', 'KQ').moves();
  assert.ok(!attacked.includes('O-O') && attacked.includes('O-O-O'));
  assert.ok(game('4k3/8/8/3pP3/8/8/8/4K3', 'w', '-', 'd6').moves().includes('exd6'));
  assert.ok(game('4k3/P7/8/8/8/8/8/4K3').moves().some((san) => san.startsWith('a8=Q')));
});

test('第 5 堂：檢核站兩張卡', () => {
  assert.deepEqual(sans(game(boardOf(5, 'core1'), 'w', 'K')), ['Nc3', 'Nd2', 'Kd1', 'Ke2', 'Kf1'].sort());
  const pinned = game(boardOf(5, 'core2'));
  assert.ok(!pinned.isCheck());
  assert.equal(pinned.moves({ square: 'e2' }).length, 0);
});

test('第 6 堂：有保護的馬不划算，被攻擊的車有人看', () => {
  const guarded = game(boardOf(6, 'core1'));
  guarded.move('Rxd5');
  assert.ok(guarded.moves().includes('exd5'));
  const free = game('4k3/8/8/3n4/8/8/8/3RK3');
  free.move('Rxd5');
  assert.ok(!free.moves().some((san) => san.includes('xd5')));
  const threat = game(boardOf(6, 'core2'));
  assert.ok(threat.isAttacked('e1', 'b') && threat.isAttacked('e1', 'w') && !threat.isCheck());
});

test('第 7 堂：四步殺成立，g6 擋得住', () => {
  const line = new Chess();
  for (const san of ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#']) line.move(san);
  assert.ok(line.isCheckmate());
  assert.equal(line.fen().split(' ')[0], boardOf(7, 'open'));
  const defended = new Chess();
  for (const san of ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'g6']) defended.move(san);
  assert.ok(!defended.moves().some((san) => san.endsWith('#')));
});

test('第 8 堂：馬到 c7 同時攻擊王和車，而且不會被吃', () => {
  const fork = game(boardOf(8, 'core1'));
  fork.move('Nc7+');
  assert.ok(fork.isCheck() && fork.isAttacked('a8', 'w'));
  assert.ok(!fork.moves().some((san) => san.includes('xc7')));
});

test('第 9 堂：樓梯殺只有一步將死；f7 是逼和，g7 是將死', () => {
  assert.deepEqual(game(boardOf(9, 'core1')).moves().filter((san) => san.endsWith('#')), ['Rb8#']);
  const stale = game(boardOf(9, 'core2'), 'b');
  assert.ok(stale.isStalemate() && !stale.isCheck());
  assert.ok(game('7k/6Q1/6K1/8/8/8/8/8', 'b').isCheckmate());
});
