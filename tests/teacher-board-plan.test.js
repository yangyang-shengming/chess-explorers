import test from 'node:test';
import assert from 'node:assert/strict';
import { exercises } from '../course.js';
import { boardPlan } from '../teacher/3d/board-plan.js';
import { boardSteps } from '../teacher/3d/board-tour.js';

test('棋盤地圖與備課連結保留班別，題號依舊，五堂版只在結業站列出雙人對弈', () => {
  for (const count of [5, 8]) for (const duration of [60, 90]) {
    const query = '?plan=' + count + 'x' + duration;
    const board = boardPlan('?view=flat&fx=1&live=1&' + query.slice(1));
    assert.equal(board.entry, '../' + query + '#home');
    assert.equal(board.prep(), '../' + query + '#overview');
    assert.equal(board.lessons.length, count);
    assert.equal(board.lessonFor('8A').number, count);
    assert.equal(board.lessonFor('5A').number, count === 5 ? 4 : 5);
    assert.equal(board.lessonFor('4A').number, count === 5 ? 3 : 4);
    const ids = board.lessons.flatMap(lesson => lesson.exercises);
    const expected = exercises.map(p => p.id).filter(id => count === 8 || !/^[67]/.test(id));
    assert.deepEqual(ids, expected);
    ids.forEach((id, i) => {
      const lesson = board.lessonFor(id);
      assert.equal(board.adjacent(id, -1), ids[i - 1]);
      assert.equal(board.adjacent(id, 1), ids[i + 1]);
      assert.equal(board.prep(lesson), '../' + query + '#lesson-' + lesson.number);
    });
    const steps = boardSteps({first:'flat', lessons:board.lessons});
    assert.ok(steps.find(s => s.target === '#courses').text.includes(count === 5 ? '五堂課' : '八堂課'));
    assert.ok(steps.find(s => s.target === '#chapters button:nth-child(3)').title.includes(board.lessonFor('3A').title));
  }
});

test('五堂版借用的擺盤與雙人對弈只在原班次出現，上一題和下一題不繞回複習題', () => {
  const board = boardPlan('?plan=5x60');
  assert.equal(board.lessonFor('2H').number, 2);
  assert.equal(board.lessonFor('8A').number, 5);
  assert.deepEqual(board.lessons[3].exercises, ['5A','5B','5C','5D']);
  assert.equal(board.adjacent('4C', 1), '5A');
  assert.equal(board.adjacent('5A', -1), '4C');
  assert.equal(board.adjacent('5D', 1), '8A');
  assert.equal(board.adjacent('8A', -1), '5D');
});

test('舊棋盤連結沿用八堂，五堂以外的舊題可以單獨練習', () => {
  for (const search of ['', '?view=walk', '?plan=5x30']) {
    const board = boardPlan(search);
    assert.equal(board.entry, '../');
    assert.equal(board.prep(board.lessonFor('6B')), '../#lesson-6');
  }
  const board = boardPlan('?plan=5x90');
  assert.equal(board.lessonFor('6B').title, '延伸練習');
  assert.equal(board.adjacent('6B', 1), undefined);
  assert.equal(board.prep(board.lessonFor('6B')), '../?plan=5x90#overview');
});
