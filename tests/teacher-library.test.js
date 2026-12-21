import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { chessStories, storyTopics } from '../chess-stories.js';
import { storyTitles } from '../teacher/story-titles.js';
import { drawStory, findStories, illustration, turnPage, volumes } from '../teacher/volumes.js';
import { renderHistoryLibrary, spread, result } from '../teacher/history-library.js';
import { guessIndex, quizFor } from '../teacher/story-quiz.js';
import { bendPage } from '../teacher/book-motion.js';

const ids = new Set(chessStories.map(story => story.id));

test('每頁都有三個獨立選項，作答前不顯示解說或標示正解', () => {
  const prompts = new Set();
  for (const story of chessStories) {
    const { prompt, options, correct, explanation } = quizFor(story);
    assert.match(prompt, /？$/);
    assert.ok(!prompts.has(prompt));
    prompts.add(prompt);
    assert.ok(options.every(choice => choice.trim()));
    assert.equal(new Set(options).size, 3);
    assert.ok([0,1,2].includes(correct));
    const html = spread(story);
    assert.equal(html.match(/data-guess=/g).length, 3);
    for (const choice of options) assert.ok(html.includes(choice));
    assert.ok(explanation && !html.includes(explanation));
    assert.doesNotMatch(html, /猜對了|答案是|class="solution"/);
    assert.ok(findStories({ query:prompt }).some(s => s.id === story.id));
  }
});

test('不論全班選哪個選項都能看到同一個正解與故事，只有答對才慶祝', () => {
  for (const story of chessStories) {
    const {options, correct, explanation} = quizFor(story);
    for (let i=0; i<3; i++) {
      const html = result(story,i);
      assert.equal(html.includes('猜對了'), i === correct);
      assert.equal(html.includes('你們選了 ' + 'ABC'[i]), i !== correct);
      assert.ok(html.includes('ABC'[correct] + '</span>' + options[correct]));
      assert.ok(html.includes(explanation));
    }
  }
  const at = id => chessStories.find(s => s.id === id);
  assert.match(result(at(19), 1), /猜對了！[\s\S]*沿斜線走一格/);
  assert.match(result(at(65), 2), /你們選了 C，答案是[\s\S]*黏上魔鬼氈/);
  assert.match(result(at(69), 2), /猜對了！/);
});

test('老師能用字母或數字投票，其他鍵不會答題', () => {
  for (const keys of ['abc','ABC','123']) assert.deepEqual([...keys].map(guessIndex),[0,1,2]);
  for (const key of ['0','4','Enter','ArrowRight','Escape','a1','']) assert.equal(guessIndex(key),-1);
});

test('前翻與後翻都以同一條書脊為軸，紙張彎曲不拉伸，落下後攤平', () => {
  const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-6);
  for (const [count,w] of [[8,355],[12,561.3]]) {
    for (const direction of [-1,1]) {
      for (const p of [0, .2, .5, .84, 1]) {
        const strips = bendPage(p,count,w,direction);
        near(strips[0].x,0);
        near(strips[0].z,0);
        for (let i=1; i<count; i++) {
          const a = strips[i-1], b = strips[i];
          near(Math.hypot(b.x-a.x,b.z-a.z),w/count);
          if (p===0 || p===1) {
            near(b.x, direction*(1-2*p)*i*w/count);
            near(b.z, 0);
          } else assert.ok(b.z > 0);
        }
      }
    }
  }
});

test('入口先上架四本書，單題與指定堂次的網址都能保留目標', () => {
  const landing = renderHistoryLibrary();
  assert.equal(landing.match(/data-volume=/g).length, volumes.length);
  assert.match(landing, /data-story-id=""/);
  assert.match(landing, /data-reader hidden/);
  assert.equal(chessStories.some(story => landing.includes(story.answer)), false);
  for (const v of volumes) {
    assert.ok(landing.includes(v.name));
    const storyId = v.stories[0].id;
    assert.ok(renderHistoryLibrary({storyId}).includes(`data-story-id="${storyId}"`));
  }
  assert.match(renderHistoryLibrary({storyId:999}), /data-story-id=""/);
  assert.match(renderHistoryLibrary({lesson:3}), /value="3" selected>第 3 堂/);
});

test('四冊各有不同的封面與主題，每則故事只收錄在所屬的那一冊', () => {
  assert.equal(volumes.length, 4);
  assert.deepEqual(new Set(volumes.map(v => v.slot)), new Set([0, 1, 2, 3]));
  const topics = new Set(volumes.map(v => v.id));
  assert.equal(topics.size, 4);
  assert.deepEqual(topics, new Set(storyTopics.map(t => t.id)));
  const chapters = volumes.flatMap(v => {
    assert.ok(v.stories.length && v.stories.every(s => s.topic === v.id));
    return v.stories.map(s => s.id);
  });
  assert.deepEqual(new Set(chapters), ids);
  assert.equal(chapters.length, ids.size);
});

test('每則故事都對應獨立的章名和插畫，圖格落在各自圖檔範圍內', () => {
  assert.deepEqual(new Set(Object.keys(storyTitles).map(Number)), ids);
  const titles = new Set();
  for (const id of ids) {
    const title = storyTitles[id].trim().normalize('NFKC');
    assert.match(title, /\p{L}/u, '第 ' + id + ' 則缺少章名');
    assert.ok(!titles.has(title), '重複章名 ' + title);
    titles.add(title);
  }
  assert.deepEqual(new Set(illustration.keys()), ids);
  const cells = new Set();
  for (const {sheet,rows,cols,x,y} of illustration.values()) {
    assert.ok(x >= 0 && x < cols && y >= 0 && y < rows);
    cells.add([sheet,x,y].join('/'));
  }
  assert.equal(cells.size,ids.size);
});

test('書房、封面與章節插畫皆有本機 WebP 圖檔', () => {
  const sheets = new Set([...illustration.values()].map(i => i.sheet));
  for (const name of ['library', 'volumes', ...sheets]) {
    const data = readFileSync(new URL(`../teacher/${name}.webp`, import.meta.url));
    assert.equal(data.toString('ascii', 0, 4), 'RIFF');
    assert.equal(data.toString('ascii', 8, 12), 'WEBP');
    assert.equal(data.readUInt32LE(4) + 8, data.length);
  }
});

test('主題、堂次與題號可以交叉篩選，清空後恢復整個書櫃', () => {
  const story = chessStories[0];
  const topic = story.topic;
  const lesson = story.lessons[0];
  const query = '#' + story.id;
  const matches = findStories({ topic, lesson: String(lesson) });
  assert.deepEqual(matches, chessStories.filter(s => s.topic === topic && s.lessons.includes(lesson)));
  assert.deepEqual(findStories({ topic, lesson, query }), [story]);
  const other = volumes.find(v => v.id !== topic);
  assert.deepEqual(findStories({ topic: other.id, query }), []);
  assert.deepEqual(findStories({ topic: '', lesson: '', query: '  ' }), chessStories);
});

test('搜尋可比對章名、問題與答案，也認得全形題號', () => {
  for (const story of chessStories) {
    for (const query of [storyTitles[story.id], story.question, story.answer]) {
      assert.ok(findStories({ query }).some(s => s.id === story.id), '找不到第 ' + story.id + ' 則');
    }
  }
  const story = chessStories[0];
  const digits = String(story.id).replace(/\d/g, n => String.fromCharCode(0xff10 + Number(n)));
  assert.deepEqual(findStories({ query: ' ＃' + digits + ' ' }), [story]);
});

test('只在選定的故事內往前、往後循環翻頁，抽故事避開當前這一則', () => {
  const [first, middle, last] = volumes[0].stories;
  const stories = [first, middle, last];
  assert.equal(turnPage(stories, first, -1), last);
  assert.equal(turnPage(stories, last, 1), first);
  assert.equal(turnPage(stories, middle, 1), last);
  assert.equal(turnPage(stories, middle, -1), first);
  assert.equal(turnPage([first], first, 1), first);
  assert.equal(turnPage([first], first, -1), first);
  assert.equal(drawStory([first, last], first), last);
  assert.equal(drawStory([first], first), first);
  assert.equal(drawStory([]), undefined);
});
