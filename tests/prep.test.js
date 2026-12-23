import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { counts, needs } from '../teacher/prep.js';
import { cards, markers } from '../teacher/props.js';

const at = path => new URL(path, import.meta.url);

test('開課準備：八堂都列到，卡片和標記片跟課堂道具一致', () => {
  assert.deepEqual(Object.keys(needs).map(Number), [1, 2, 3, 4, 5, 6, 7, 8]);
  for (const { lesson, title } of cards) assert.ok(needs[lesson].pair.some(item => item.includes(title)), `第 ${lesson} 堂 ${title}`);
  for (const lesson of markers.lessons) assert.ok(needs[lesson].pair.some(item => item.includes('標記片')), `第 ${lesson} 堂標記片`);
});

test('開課準備：單數、一個人和亂填的人數都算得出來', () => {
  assert.equal(counts(12).sets, 6);
  assert.deepEqual([counts(13).sets, counts(13).odd], [6, true]);
  assert.deepEqual([counts(1).sets, counts(1).odd], [1, false]);
  for (const bad of ['', 'abc', -3, 0, 999]) {
    const { kids, papers } = counts(bad);
    assert.ok(kids >= 1 && kids <= 60);
    assert.ok(papers.every(row => Number.isInteger(row[3]) && row[3] > 0));
  }
  assert.equal(counts(9).papers.find(row => row[1] === '聯絡簿小卡')[3], 16);
});

test('開課準備：每個連結都打得開', () => {
  for (const [path] of counts(12).papers) assert.ok(existsSync(new URL(path.replace(/#.*/, ''), at('../teacher/prep.html'))), path);
  const page = readFileSync(at('../teacher/prep.html'), 'utf8');
  for (const [, path] of page.matchAll(/(?:src|href)="(\.{1,2}\/[^"#?]*)/g)) assert.ok(existsSync(new URL(path, at('../teacher/prep.html'))), path);
});
