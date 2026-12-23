import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sayFor } from '../teacher/live-say.js';
import { lessonTiming, gradeBands } from '../teacher/timing.js';
import { buildTimeline, classSizes } from '../teacher/planner.js';
import { Chess } from '../vendor/chess.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('一鍵上課的每一段都有兩句可以照著唸，休息只要一句', () => {
  for (let number = 1; number <= 8; number++) for (const duration of [60, 90])
    for (const { id: audience } of gradeBands) for (const { id: size } of classSizes)
      for (const { title } of buildTimeline(lessonTiming[number], { duration, audience, size })) {
        const say = sayFor(number, title);
        assert.ok(say?.start, `第 ${number} 堂「${title}」沒有稿子`);
        if (!title.startsWith('休息')) assert.ok(say.after, `第 ${number} 堂「${title}」少第二句`);
        assert.ok(say.start.length <= 90 && say.after.length <= 60, `第 ${number} 堂「${title}」太長`);
      }
});

test('提示視窗、只有黑板、帶課單用同一份稿子', () => {
  assert.match(read('teacher/live-view.js'), /body = `\$\{script\(number,row\.title\)\}<h3>怎麼帶/);
  assert.match(read('teacher/live-view.js'), /<h2>照著唸<\/h2><p>\$\{sayFor\(/);
  assert.match(read('teacher/live-print.js'), /\$\{say\(number,title\)\}/);
});

test('稿子裡說出的答案，照棋規走得通', () => {
  const targets = (fen, from) => new Chess(fen).moves({ square: from, verbose: true }).map(move => move.to);
  const rook = targets('7k/8/8/2P5/8/2R5/8/K7 w - - 0 1', 'c3');
  assert.ok(rook.includes('c4') && !rook.includes('c6'));
  assert.match(sayFor(1, '口說理由與收棋').after, /c4 可以/);
  const bishop = targets('7k/8/8/8/8/8/3P4/K1B5 w - - 0 1', 'c1');
  assert.ok(bishop.includes('b2') && !bishop.includes('f4'));
  const knight = targets('7k/8/8/8/8/8/5P2/K6N w - - 0 1', 'h1');
  assert.deepEqual(knight, ['g3']);
  const rescue = new Chess('3r3k/8/8/8/8/8/3K4/1B6 w - - 0 1');
  assert.ok(rescue.isCheck() && rescue.moves({ verbose: true }).every(move => !move.captured));
  const passant = new Chess('7k/8/8/3pP3/8/8/8/7K w - d6 0 2').moves({ verbose: true }).find(move => move.captured);
  assert.deepEqual([passant.from, passant.to, passant.flags], ['e5', 'd6', 'e']);
  const last = new Chess('8/7k/5K2/6Q1/8/8/8/8 b - - 0 1');
  assert.deepEqual(last.moves({ verbose: true }).map(move => move.to), ['h8']);
  assert.equal(last.isCheck(), false);
});

test('孩子還沒猜之前，開始那一句不說出答案；最後一句兩盤都說得通', () => {
  const start = (number, title) => sayFor(number, title).start, after = (number, title) => sayFor(number, title).after;
  assert.doesNotMatch(start(1, '皇后比較古今走法'), /斜/);
  assert.match(after(1, '皇后比較古今走法'), /只能斜走一格/);
  assert.doesNotMatch(start(2, '兵的前進與吃子'), /斜|直/);
  assert.doesNotMatch(start(2, '落點分類並換角色'), /跳過|自己人/);
  assert.doesNotMatch(start(5, '5C 重演上一步'), /斜斜/);
  // 這兩段各有兩盤棋，稿子不能只講其中一盤。
  assert.doesNotMatch(start(2, '獨立馬題與收棋') + after(2, '獨立馬題與收棋'), /[a-h][1-8]/);
  assert.match(after(4, '新盤個別作答與收棋'), /平手.*將死/);
});
