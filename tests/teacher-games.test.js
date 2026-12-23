import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lessonTiming } from '../teacher/timing.js';

const find = (number, title) => lessonTiming[number].core.find((item) => item.title === title);

test('60 分鐘的排法真的會下棋：第 2 堂三兵渡河、第 5 堂第一盤、第 8 堂下一盤', () => {
  assert.ok(Math.min(...Object.values(find(2, '三兵渡河').gradeMinutes)) >= 10);
  assert.ok(Math.min(...Object.values(find(5, '第一盤開局').gradeMinutes)) >= 12);
  assert.ok(Math.min(...Object.values(find(8, '換色下一盤棋').gradeMinutes)) >= 20);
});

test('課程介紹和證書承諾的是「下一盤」，不保證每一盤都下得完', () => {
  for (const file of ['about.html', 'certificate.js']) {
    const text = readFileSync(new URL('../teacher/' + file, import.meta.url), 'utf8');
    assert.match(text, /下一盤/);
    assert.doesNotMatch(text, /下完一盤/);
  }
});
