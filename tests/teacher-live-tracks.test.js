import test from 'node:test';
import assert from 'node:assert/strict';
import { programFor } from '../teacher/program.js';
import { gradeBands } from '../teacher/timing.js';
import { classSizes } from '../teacher/planner.js';
import { activityPages, liveLink, livePlan } from '../teacher/live-model.js';
import { printPack } from '../teacher/live-print.js';
import { lobby, panel, stage } from '../teacher/live-view.js';

test('四種課表的年級和班級人數調整，都符合所選分鐘數和堂次', () => {
  for (const count of [5,8]) for (const duration of [60,90]) {
    const { lessons } = programFor(count);
    const setup = lobby(livePlan('#live', {duration, audience:'middle', size:'small'}, 'screen', count));
    assert.equal(setup.match(/data-class-no=/g).length, count);
    assert.ok(setup.includes(`${count} 堂 × ${duration} 分鐘`));
    for (const {number:n,title} of lessons) {
      assert.ok(setup.includes(title));
      for (const {id:audience} of gradeBands) for (const {id:size} of classSizes) {
        const plan = livePlan('#live/'+n+'/go', {duration,audience,size}, 'screen', count);
        assert.equal(plan.rows.at(-1).end, duration);
        assert.ok(plan.rows.every(r => r.minutes>0 && r.cue?.physical && r.cue.prompt));
        assert.deepEqual(livePlan(liveLink(plan), undefined, 'screen', count), plan);
      }
    }
  }
});

test('五堂與八堂的投影、黑板、紙本都能帶到最後一堂實戰與復盤', () => {
  for (const count of [5,8]) for (const duration of [60,90]) for (const track of ['screen','board']) {
    for (let n=1; n<=count; n++) {
      const state = livePlan('#live/'+n+'/go',{duration, audience:'mixed', size:'large'},track,count);
      const paper = printPack(state);
      assert.ok(paper.includes(`${count} 堂版`) && paper.includes(`${duration} 分鐘`));
      assert.doesNotMatch(paper,/undefined|NaN|開啟網站|投影/);
      assert.equal(paper.includes('復盤記錄'), n===count);
      assert.ok(panel(state,'realm').includes(`plan=${count}x${duration}&`));
      if (n===count) {
        assert.ok(state.rows.some(r=>r.cue.ids.includes('8A')));
        assert.match(paper,/結業檢核.*擺盤.*將死與逼和/);
        assert.match(panel(state,'finish'),/擺棋.*救王/);
      }
      for (const [index,row] of state.rows.entries()) {
        for (const page of activityPages(row,track)) {
          const current = {...state, index, page};
          const view = stage(current,()=>'<figure></figure>');
          assert.doesNotMatch(view + panel(current,'notes'), /undefined|NaN/);
          if (page==='8A') assert.match(view, track==='board' ? /擺棋圖/ : /data-live-board/);
        }
      }
    }
  }
});
