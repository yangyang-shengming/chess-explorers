import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { activityGuides } from '../teacher/activity-guide.js?v=night-1';
import { blankLessons, blankPage, cardPage, cards, markers } from '../teacher/props.js?v=night-1';

const lists = Object.entries(activityGuides).map(([number, guide]) => [Number(number), guide.materials.join('、')]);

test('備課清單寫到的卡片、標記片和空白棋盤，道具頁都印得出來', () => {
  for (const [number, list] of lists) {
    for (const [name] of list.matchAll(/(?<=[張或、])[^、，（）張或枚]{2}卡/g)) {
      const set = cards.find(({ title }) => title === name);
      assert.ok(set, `第 ${number} 堂的${name}`);
      assert.equal(set.lesson, number);
      assert.ok(cardPage.includes(`<h3>${name}`));
    }
    assert.equal(list.includes('標記片'), markers.lessons.includes(number), `第 ${number} 堂標記片`);
    assert.equal(list.includes('空白棋盤紙'), blankLessons.includes(number), `第 ${number} 堂空白棋盤紙`);
  }
  assert.deepEqual(cards.map(({ lesson }) => lesson), lists.filter(([, list]) => /卡/.test(list)).map(([number]) => number));
});

test('一張空白棋盤有四盤，標記片夠用', () => {
  assert.equal(blankPage.match(/class="ps-board"/g).length, 4);
  assert.equal(cardPage.match(/<li><\/li>/g).length, markers.count);
  for (const [number, list] of lists) for (const [, count] of list.matchAll(/([兩三四])枚標記片/g))
    assert.ok('兩三四'.indexOf(count) + 2 <= markers.count, `第 ${number} 堂`);
});

test('課程頁和共用教材都連得到課堂道具', () => {
  const source = readFileSync(new URL('../teacher/teacher.js', import.meta.url), 'utf8');
  assert.equal(source.match(/href="\.\/props\.html"/g).length, 3);
  assert.match(source, /上課前印好[\s\S]{0,120}props\.html[\s\S]{0,200}worksheet\.html#lesson-/);
});
