import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { programFor } from '../teacher/program.js';
import { course } from '../teacher/course-data.js';
import { gradeBands, lessonTiming } from '../teacher/timing.js';
import { classSizes, buildTimeline } from '../teacher/planner.js';
import { liveCue } from '../teacher/live-content.js';

test('五堂路線合併應將與終局，保留原題號和八堂課順序', () => {
  const short = programFor(5);
  assert.deepEqual(short.lessons.map(l => l.number), [1,2,3,4,5]);
  assert.deepEqual(short.sources, {1:[1],2:[2],3:[3,4],4:[5],5:[8]});
  assert.deepEqual(short.lessons[2].exercises, ['3A','3B','3C','4A','4B','4C']);
  assert.deepEqual(short.lessons.map(l => short.plans[l.number].demo), ['1A','2B','3A','5A','8A']);
  assert.notEqual(short.plans[3].check, programFor(8).plans[3].check);
  assert.deepEqual(programFor(8).lessons, course.lessons);
  for (const {number} of course.lessons) for (const part of ['core','extension']) {
    const schedule = row => [row.title, row.gradeMinutes, row.range];
    assert.deepEqual(programFor(8).lessonTiming[number][part].map(schedule),lessonTiming[number][part].map(schedule));
  }
});

test('四種路線，每堂在各年級／人數設定都剛好上完，有可用的實體與投影任務', () => {
  const ids = new Set(course.exercises.map(item => item.id));
  for (const count of [5,8]) {
    const p = programFor(count);
    for (const { number, exercises } of p.lessons) {
      assert.ok(exercises.includes(p.plans[number].demo));
      assert.ok(p.activityGuides[number].activities.length);
      for (const {id:audience} of gradeBands) for (const {id:size} of classSizes) for (const duration of [60,90]) {
        const label = `${count}×${duration} 第 ${number} 堂 ${audience} ${size}`;
        const rows = buildTimeline(p.lessonTiming[number], {duration, audience, size});
        assert.equal(rows.at(-1).end, duration, label);
        assert.equal(rows.filter(r => r.extra).reduce((n,r) => n+r.minutes,0) > 0, duration === 90, label);
        for (const row of rows) {
          assert.ok(row.minutes >= row.range[0] && row.minutes <= row.range[1], label + row.title);
          const cue = row.cue ?? liveCue(row.source ?? number, row.title);
          assert.ok(cue?.prompt && cue.task && cue.physical && cue.note, label + row.title);
          assert.doesNotMatch(cue.physical + cue.note, /投影|點擊|螢幕|按「重來」/);
          for (const id of cue.ids) {
            assert.ok(ids.has(id), label + id);
            if (count === 5) assert.ok(exercises.includes(id), label + id);
          }
        }
      }
    }
  }
});

test('五堂版的擺盤、全盤試下、結業對局、個別解將和復盤都排進 60 分鐘核心', () => {
  const t = programFor(5).lessonTiming;
  const ids = n => t[n].core.flatMap(row => (row.cue ?? liveCue(row.source ?? n, row.title)).ids);
  assert.ok(ids(2).includes('2H'));
  for (const id of ['3A','3B','3C','4A','4B','4C']) assert.ok(ids(3).includes(id));
  for (const id of ['5A','5B','5C','5D','8A']) assert.ok(ids(4).includes(id));
  assert.ok(ids(5).includes('8A'));
  const titles = t[5].core.map(row => row.title);
  assert.ok(titles.includes('結業對局') && titles.includes('換盤獨自救王'));
  assert.ok(titles.indexOf('同桌復盤再試一種走法') > titles.indexOf('結業對局'));
});

function example(count, title, side) {
  const { cue } = programFor(count).lessonTiming[count].core.find(row => row.title === title);
  const position = new Chess();
  position.clear();
  const pieces = {王:'k', 主教:'b', 車:'r'};
  for (const [, team, piece, square] of cue.physical.matchAll(/(白|黑)(王|主教|車) ([a-h][1-8])/g)) {
    assert.ok(cue.task.includes(team + piece + ' ' + square));
    assert.ok(position.put({ color:team === '白' ? 'w' : 'b', type:pieces[piece] }, square));
  }
  position.setTurn(side);
  return position;
}

test('八堂結業短局無人被將軍時，每人都能補做解將和終局兩問', () => {
  const rescue = example(8,'第一輪短對弈','w');
  assert.ok(rescue.isCheck());
  for (const to of ['d2','f2']) {
    assert.ok(rescue.move({from:'e2',to}));
    rescue.undo();
  }
  const end = example(8,'寫關鍵一手與收棋','b');
  end.put({type:'q',color:'w'},'g3');
  assert.ok(end.isStalemate());
  end.put(end.remove('g3'),'g2');
  assert.ok(end.isCheckmate());
});

test('從五堂結業口令重建盤面，檢驗應將、逼和、將死和四種升變', () => {
  const rescue = example(5,'換盤獨自救王','w');
  assert.ok(rescue.isCheck());
  for (const [from,to] of [['b1','d3'],['d2','c2']]) {
    rescue.move({from,to});
    assert.equal(rescue.isAttacked(from === 'd2' ? to : 'd2','b'), false);
    rescue.undo();
  }
  const end = example(5,'辨終局，試升變','b');
  end.put({ type:'q', color:'w' }, 'b6');
  assert.ok(end.isStalemate());
  end.put(end.remove('b6'), 'b7');
  assert.ok(end.isCheckmate());
  end.remove('b7');
  end.put({ type:'p', color:'w' }, 'e7');
  end.setTurn('w');
  assert.deepEqual(end.moves({ verbose:true, square:'e7' }).map(m => m.promotion).sort(), ['b','n','q','r']);
});
