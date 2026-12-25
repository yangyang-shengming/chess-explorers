import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePlan, planURL, boardURL, storyLessons } from '../teacher/track.js';
import { programFor } from '../teacher/program.js';
import { renderChapter } from '../teacher/chapter-zero.js';
import { scenesFor } from '../teacher/guide-scenes.js';
import { renderHistoryLibrary } from '../teacher/history-library.js';

test('封面、結業目標、地圖與示範使用同一個班型', () => {
  globalThis.document = {};
  try {
    for (const count of [5,8]) for (const duration of [60,90]) {
      const plan = {count,duration}, program = programFor(count);
      const chapter = key => renderChapter(key,'',move=>move.from+move.to,plan);
      const cover = chapter('welcome');
      assert.ok(cover.includes(`name="count" value="${count}" checked`));
      assert.ok(cover.includes(`name="duration" value="${duration}" checked`));
      assert.ok(cover.includes(`?plan=${count}x${duration}#chapter-0`));
      const goal = chapter('chapter-0');
      for (const word of ['羊羊老師','擺好棋','救王','將死和逼和','e2e4']) assert.ok(goal.includes(word));
      const map = chapter('map');
      assert.equal([...map.matchAll(/data-stop="/g)].length,count);
      for (const lesson of program.lessons) assert.ok(map.includes(lesson.title));
      assert.ok(scenesFor(plan)[1].visual.includes(duration+' 分鐘'));
      const library = renderHistoryLibrary({program,lesson:count});
      assert.ok(library.includes(`value="${count}" selected>第 ${count} 堂`));
      assert.ok(!library.includes(`>第 ${count+1} 堂</option>`));
    }
  } finally {delete globalThis.document}
});

test('教材題號和故事堂次分離，五堂版合併同一堂並排除延伸堂次', () => {
  const story = {lessons:[1,3,4,5,6,7,8]};
  assert.deepEqual(storyLessons(story,programFor(5)),[1,3,4,5]);
  assert.deepEqual(storyLessons(story,programFor(8)),story.lessons);
});

test('分享連結保留班型、版本號與棋盤模式，異常參數不套用', () => {
  assert.equal(parsePlan('?plan=8x45'),null);
  const plan = parsePlan('?plan=5x90');
  assert.deepEqual(plan,{count:5,duration:90});
  assert.equal(planURL(plan,'#map','?v=1&plan=8x60'),'?v=1&plan=5x90#map');
  assert.equal(boardURL('./3d/?fx=1#8A',plan),'./3d/?fx=1&plan=5x90#8A');
});
