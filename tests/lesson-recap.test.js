import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { recaps } from '../lesson-recap.js';
import { lessons } from '../course.js';
import { levels } from '../arena/levels.js';
import { firstTime } from '../teacher/first-time.js';
import { lessonCodes } from '../teacher/lesson-codes.js';

test('每堂過關都有給孩子和家人的收尾，關卡與老師的小抄一致', () => {
  assert.deepEqual(Object.keys(recaps).map(Number), lessons.map(({ number }) => number));
  for (const [number, { title, dare, parent, play }] of Object.entries(recaps)) {
    assert.ok(title && dare.length === 2 && parent.length === 3, number);
    assert.ok(parent[2].length <= 30 && dare[1].length <= 30, `第 ${number} 堂的答案在小卡上各佔一行`);
    const teacher = firstTime[number].home.href;
    assert.ok(play?.text && play.label, `第 ${number} 堂過關後有東西可以回家玩`);
    if (play.level) assert.ok(levels.some(({ id }) => id === play.level), number);
    if (play.href) {
      const [file, query] = [play.href.replace(/[?#].*/, ''), play.href.replace(/^[^?#]*/, '')];
      assert.ok(existsSync(new URL('.' + file + (file.endsWith('/') ? 'index.html' : ''), import.meta.url)), play.href);
      assert.match(query, /^(#(rook|knight)|\?page=(rescue|mates))$/, play.href);
    }
    assert.equal(teacher, '.' + (play.href ?? './arena/' + (play.level ? '?level=' + play.level : '')), number);
  }
});

test('收尾面板需要的欄位都在題目頁', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const id of ['lesson-recap', 'recap-title', 'recap-play', 'recap-question', 'recap-answer', 'recap-focus', 'recap-ask']) {
    assert.ok(page.includes(`id="${id}"`), id);
  }
});

test('聯絡簿小卡的 QR code 對應八堂的正式題目網址', () => {
  assert.deepEqual(Object.keys(lessonCodes).map(Number), lessons.map(({ number }) => number));
  for (const [number, { url, size, path }] of Object.entries(lessonCodes)) {
    assert.equal(url, `https://yangyang-shengming.github.io/chess-explorers/#lesson-${number}`);
    assert.ok(size >= 21 && path.startsWith('M'), number);
  }
});

test('家長一打開課程頁，就有這一堂的說明可以點開', () => {
  const [page, game] = ['../index.html', '../game.js'].map((file) => readFileSync(new URL(file, import.meta.url), 'utf8'));
  assert.match(page, /<details class="lesson-notes" id="parent-note">\s*<summary>給爸爸媽媽/);
  for (const id of ['parent-focus', 'parent-ask']) assert.ok(page.includes(`id="${id}"`) && game.includes(`byId('${id}')`), id);
  for (const { parent } of Object.values(recaps)) assert.equal(parent.filter(Boolean).length, 3);
});

test('過關面板排在復盤按鈕和棋譜後面，復盤時按鈕留在棋盤旁邊', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const at = (id) => page.indexOf(`id="${id}"`);
  assert.ok(at('next') < at('review-actions') && at('review-actions') < at('replay-panel') && at('replay-panel') < at('lesson-recap'));
});
