import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { course } from '../teacher/course-data.js';
import { checks } from '../teacher/record.js';
import { afterClass } from '../teacher/live-view.js';

test('全班學習紀錄：八堂各看一件事，下課畫面用同一句', () => {
  assert.deepEqual(Object.keys(checks).map(Number), course.lessons.map(({ number }) => number));
  for (const lesson of course.lessons) assert.ok(afterClass(lesson, 'https://example.com/').includes(checks[lesson.number]));
});

test('全班學習紀錄不把名字存進瀏覽器', () => {
  const code = readFileSync(new URL('../teacher/record.js', import.meta.url), 'utf8');
  assert.doesNotMatch(code, /setItem/);
});
