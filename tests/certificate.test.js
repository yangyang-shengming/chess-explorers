import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { course } from '../teacher/course-data.js';
import { certificate, namesFrom, skills } from '../teacher/certificate.js?v=night-1';

test('名單可以用換行、逗號或頓號分開，最多 40 位', () => {
  assert.deepEqual(namesFrom(' 小安\n小宇，小晴、小恩 \n\n'), ['小安', '小宇', '小晴', '小恩']);
  assert.equal(namesFrom(Array(60).fill('小安').join('\n')).length, 40);
  assert.deepEqual(namesFrom(' \n '), []);
  assert.deepEqual(namesFrom('1. 林小美\n2\t張小華\n3、王大明\n(空)'), ['林小美', '張小華', '王大明', '(空)']);
  assert.deepEqual(namesFrom('Smith, John\nLee, Amy'), ['Smith, John', 'Lee, Amy']);
  assert.deepEqual(namesFrom('1.小安、2.小宇, 小晴'), ['小安', '小宇', '小晴']);
});

test('證書列出八堂各一項能力，蓋章處留白，名字裡的符號不會變成網頁內容', () => {
  assert.deepEqual(Object.keys(skills).map(Number), course.lessons.map(({ number }) => number));
  const page = certificate({ name: '<script>小安', when: '2026 年 12 月 24 日' });
  assert.equal(page.match(/<li>/g).length, 8);
  assert.equal(page.match(/<i aria-hidden="true"><\/i>/g).length, 8);
  assert.ok(page.includes('&lt;script&gt;小安') && !page.includes('<script>'));
});

test('證書頁不把孩子的名字存進瀏覽器或網址', () => {
  const code = readFileSync(new URL('../teacher/certificate.js', import.meta.url), 'utf8');
  assert.doesNotMatch(code, /localStorage|sessionStorage|location|fetch|cookie/);
});
