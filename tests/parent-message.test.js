import test from 'node:test';
import assert from 'node:assert/strict';
import { parentMessage } from '../teacher/parent-message.js';
import { recaps } from '../lesson-recap.js';
import { course } from '../teacher/course-data.js';

test('八堂都有能直接傳給家長的訊息，內容和過關收尾一致，連結指向學生端', () => {
  for (const lesson of course.lessons) {
    const words = parentMessage(lesson, 'https://example.test/chess/teacher/?x=1#lesson-' + lesson.number);
    const [, ask, answer] = recaps[lesson.number].parent;
    assert.match(words, new RegExp(`第 ${lesson.number} 堂「${lesson.title}」`));
    assert.ok(words.includes(ask) && words.includes(answer), lesson.number);
    assert.match(words, /今天學的是(?!這堂)[^\n]+。/);
    assert.match(words, /\nhttps:\/\/example\.test\/chess\/(stars\.html#(rook|knight)|arena\/(\?(level=\d+|page=\w+))?)$/, words);
    assert.doesNotMatch(words, /undefined|。。|teacher/);
    assert.ok(words.length < 330, `第 ${lesson.number} 堂 ${words.length} 字`);
  }
});
