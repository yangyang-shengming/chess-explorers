import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { course } from '../teacher/course-data.js';
import { firstTime } from '../teacher/first-time.js?v=night-1';
import { lessonTiming } from '../teacher/timing.js?v=night-1';
import { lessonCards, miniBoard, recordHead, timeRows } from '../teacher/about.js?v=night-1';
import { checks } from '../teacher/record.js?v=night-1';

const page = readFileSync(new URL('../teacher/about.html', import.meta.url), 'utf8');

test('課程介紹列出八堂課，每堂都有標好重點的 64 格小棋盤', () => {
  assert.equal(lessonCards.match(/<li>/g).length, course.lessons.length);
  for (const { number, title } of course.lessons) {
    assert.ok(lessonCards.includes(title));
    const board = miniBoard(firstTime[number].know[0]);
    assert.equal(board.match(/<span/g).length, 64);
    assert.match(board, /mark/, `第 ${number} 堂的小棋盤要標出重點`);
    const pieces = firstTime[number].know[0].fen.split(' ')[0].match(/[a-z]/gi).length;
    assert.equal(board.match(/<img/g).length, pieces);
  }
});

test('課程介紹的 60 分鐘時間表從 0 接到 60', () => {
  const rows = [...timeRows(lessonTiming[1].core).matchAll(/<span>(\d+)–(\d+) 分<\/span>/g)].map(([, a, b]) => [Number(a), Number(b)]);
  assert.equal(rows[0][0], 0);
  assert.equal(rows.at(-1)[1], 60);
  rows.slice(1).forEach(([start], i) => assert.equal(start, rows[i][1]));
});

test('課程介紹用到的圖片和頁面都在', () => {
  const local = [...page.matchAll(/(?:src|href)="(\.{1,2}\/[^"#?]*)/g)].map(([, path]) => path);
  assert.ok(local.length > 10);
  for (const path of local) assert.ok(existsSync(new URL(path, new URL('../teacher/about.html', import.meta.url))), path);
});

test('學習紀錄的示範表寫明是示範，能力跟真的紀錄表相同', () => {
  assert.match(page, /<caption>示範，不是真實班級<\/caption>/);
  for (const no of [1, 2, 3]) assert.ok(recordHead.includes(`>${checks[no]}<`));
});
