import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { course } from '../teacher/course-data.js';
import { firstTime } from '../teacher/first-time.js';

const at = path => new URL('../teacher/' + path, import.meta.url);
const page = readFileSync(at('start.html'), 'utf8');

test('從零開始：六步的分鐘數和題數跟課程一致，連結都打得開', () => {
  const minutes = [...page.matchAll(/<small>(\d+) 分鐘<\/small>/g)].map(found => Number(found[1]));
  assert.equal(minutes.length, 6);
  assert.equal(minutes.reduce((sum, value) => sum + value, 0), 70);
  assert.match(page, /大約七十分鐘/);
  const count = (...numbers) => course.lessons.filter(({ number }) => numbers.includes(number)).flatMap(({ exercises }) => exercises).length;
  assert.equal(count(1, 2), 12);
  assert.equal(count(3, 4), 6);
  for (const [, path] of page.matchAll(/(?:src|href)="(\.{1,2}\/[^"#?]*)/g)) assert.ok(existsSync(at(path)), path);
});

test('從零開始：八堂都有一句重點', () => {
  for (const { number } of course.lessons) assert.ok(firstTime[number].line.length > 10);
});
