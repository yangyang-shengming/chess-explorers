import test from 'node:test';
import assert from 'node:assert/strict';
import { course } from '../teacher/course-data.js';
import { livePlan } from '../teacher/live-model.js';
import { printPack, setupText } from '../teacher/live-print.js';

test('實體擺法依題圖列棋色、位置、輪到誰與看不見的上一步', () => {
  assert.equal(setupText('3B'), '白方擺王 e1、車 b2。黑方擺王 h8、主教 h5、車 e2。白方走。');
  assert.match(setupText('4B'), /黑方走。$/);
  assert.match(setupText('5A'), /白王和白車都還沒走過/);
  assert.match(setupText('5C'), /上一手剛從 d7 走到 d5/);
  assert.match(setupText('8A'), /白后 d1、白王 e1，黑后 d8、黑王 e8/);
  assert.equal(setupText('task'), '');
});

test('兩種課長的紙本都保留全課口令、換段時機與教師解答，同一盤面只印一次', () => {
  for (const { number } of course.lessons) {
    for (const duration of [60, 90]) {
      const plan = livePlan(`#live/${number}/board`, { duration, audience: 'mixed', size: 'large' });
      const html = printPack(plan);
      const ids = new Set(plan.rows.flatMap(row => row.cue.ids));
      const positions = new Set(course.exercises.filter(item => ids.has(item.id)).map(item => item.fen));
      assert.equal(html.match(/<figure>/g)?.length, positions.size);
      assert.equal(html.match(/<section>/g)?.length, 2);
      assert.ok(html.includes(`${duration} 分鐘　混齡班　20 人以上`));
      assert.ok(!/投影|開啟網站|undefined|href="https?:/.test(html));
      for (const row of plan.rows) {
        for (const phrase of [`${row.from}–${row.end}`, row.cue.prompt, row.cue.physical, row.advance, row.cue.note]) {
          assert.ok(html.includes(phrase), `第 ${number} 堂漏了「${phrase}」`);
        }
      }
      for (const id of ids) assert.ok(html.includes(id), `第 ${number} 堂漏了 ${id}`);
    }
  }
});
