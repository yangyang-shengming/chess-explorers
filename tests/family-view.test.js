import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { recaps } from '../lesson-recap.js';
import { course } from '../teacher/course-data.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('家長頁和小卡：前兩堂附上棋子圖，名稱跟那堂教的一樣', () => {
  for (const number of [1, 2]) {
    const { pieces, parent } = recaps[number];
    assert.equal(pieces.length, 3);
    for (const [, name] of pieces) assert.ok(parent[0].includes(name), name);
  }
  assert.match(read('teacher/take-home.js'), /th-pieces/);
  assert.match(read('game.js'), /parent-pieces/);
});

test('雙人對弈：班級計分預設收起，登記連結和老師按鈕都打得開', () => {
  const page = read('index.html'), code = read('elo-ui.js'), css = read('styles.css');
  assert.match(page, /id="class-mode"[^>]*aria-expanded="false"[^>]*>老師用：班級計分/);
  assert.match(code, /classChoice \? classChoice === 'on' : snapshot\.players\.size > 0/);
  assert.match(code, /function openManual\(entry\) \{\n\s+if \(!renderClassMode\(\)\) setClassMode\(true\);/);
  for (const id of ['elo-setup', 'elo-jump', 'class-tools', 'elo-backup']) {
    assert.ok(page.includes(`id="${id}"`) && css.includes('#' + id), id);
  }
  const task = course.lessons.flatMap(({ exercises }) => exercises).find(item => (item.id ?? item) === '8A');
  assert.ok(task);
});

test('網路慢時老師站先說正在準備，畫面好了就整段換掉', () => {
  assert.match(read('teacher/index.html'), /<div id="app"><p class="booting" role="status">正在準備棋盤…<\/p><\/div>/);
  assert.match(read('teacher/portal.css'), /\.booting\{[^}]*animation:booting/);
});
