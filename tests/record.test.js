import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { course } from '../teacher/course-data.js';
import { checks, letterTo } from '../teacher/record.js';
import { firstTime } from '../teacher/first-time.js';
import { afterClass } from '../teacher/live-view.js';

test('全班學習紀錄：八堂各看一件事，下課畫面用同一句', () => {
  assert.deepEqual(Object.keys(checks).map(Number), course.lessons.map(({ number }) => number));
  for (const lesson of course.lessons) assert.ok(afterClass(lesson, 'https://example.com/').includes(checks[lesson.number]));
});

test('全班學習紀錄不把名字存進瀏覽器', () => {
  const code = readFileSync(new URL('../teacher/record.js', import.meta.url), 'utf8');
  assert.doesNotMatch(code, /setItem/);
});

test('寫給一位家長：先說做得到的，再說提醒後做得到的，沒點就沒有內容', () => {
  const page = 'https://example.com/teacher/record.html';
  const text = letterTo({ 1: 'yes', 6: 'help' }, page);
  assert.ok(text.indexOf(checks[1]) < text.indexOf(checks[6]));
  assert.ok(text.includes(firstTime[6].home.text));
  assert.ok(text.includes('https://example.com/arena/?level=5'));
  assert.doesNotMatch(letterTo({ 1: 'yes' }, page), /提醒一下/);
  assert.equal(letterTo({}, page), '');
});
