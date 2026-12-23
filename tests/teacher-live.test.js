import test from 'node:test';
import assert from 'node:assert/strict';
import { activityPages, countdown, destination, liveLink, livePlan } from '../teacher/live-model.js';
import { afterClass, lobby, navigation, panel, shell, stage } from '../teacher/live-view.js';
import { gradeBands } from '../teacher/timing.js';
import { classSizes } from '../teacher/planner.js';

test('class links reproduce all eight schedules across devices and fall back safely', () => {
  for (let n=1;n<=8;n++) for (const duration of [60,90]) for (const {id:audience} of gradeBands) {
    for (const {id:size} of classSizes) for (const track of ['screen','board']) {
      const options={duration,audience,size};
      const plan=livePlan('#live/'+n+'/go',options,track);
      assert.equal(plan.active,true);
      assert.equal(plan.rows.at(-1).end,duration);
      const end=plan.rows.at(-1);
      plan.index=plan.rows.length-1;
      plan.page=activityPages(end,track).at(-1);
      assert.deepEqual(livePlan(liveLink(plan)),plan);
    }
  }
  const setup=livePlan('#live/99/foo/-99/<bad>/22-none-unknown');
  assert.equal(setup.active,false);
  assert.equal(setup.index,0);
  assert.equal(setup.lesson.number,1);
  assert.doesNotMatch(lobby(setup),/<bad>/);
  assert.equal(livePlan('#live/1/board/4/story19').page,'1C');
});

test('next and previous traverse all questions, group verbal prompts on paper and stop at the ends', () => {
  for (let n=1;n<=8;n++) for (const duration of [60,90]) for (const track of ['screen','board']) {
    const state=livePlan(`#live/${n}/${track}/1/_/${duration}-middle-small`);
    assert.equal(destination(state,-1),null);
    const expected=state.rows.flatMap((row,i)=>activityPages(row,track).map(page=>[i,page]));
    for (const [i,page] of expected) {
      assert.deepEqual([state.index,state.page],[i,page]);
      const markup=stage(state,()=>'<figure></figure>');
      assert.doesNotMatch(markup,/undefined|NaN|class="lc-answer"/);
      assert.match(markup,track==='screen' ? /lc-prompt/ : /換段時機/);
      const move=destination(state,1);
      if (move) {
        assert.equal(move.sameStage,i===move.index);
        Object.assign(state,move);
        const back=destination(state,-1);
        assert.deepEqual([back.index,back.page],[i,page]);
      }
    }
    assert.equal(destination(state,1),null);
    assert.match(navigation(state),/完成課堂/);
  }
});

test('teacher and student views of the same segment keep solutions separate', () => {
  const state=livePlan('#live/3/screen/4/3A');
  assert.match(shell(state,false,true),/下一題/);
  Object.assign(state,destination(state,1));
  assert.equal(state.page,'3B');
  assert.match(navigation(state),/上一題/);
  assert.match(navigation(state),/下一段/);
  assert.match(stage(state),/data-live-board/);
  assert.doesNotMatch(stage(state),/b2 到 e2/);
  assert.match(stage({...state,revealed:true}),/b2 到 e2/);
  assert.match(panel(state,'heat'),/coverage=heat&live=1#3B/);
  assert.match(panel(state,'realm'),/fx=1&live=1#3B/);
  const paper=stage({...state,track:'board'});
  assert.match(paper,/擺棋圖/);
  assert.match(paper,/王 e1/);
  assert.doesNotMatch(paper,/data-live-board/);
  assert.match(panel(state,'notes'),/看教師解答/);
});

test('故事投票按了才揭曉，第 1 堂接著走棋，第 2 堂先走過再投票', () => {
  for (const [hash,exercise,way] of [['#live/1/screen/4','1C',1],['#live/2/screen/3/story35','2B',-1]]) {
    const state=livePlan(hash);
    assert.equal(stage(state).match(/data-guess=/g).length,3);
    const result=stage({...state,guess:1,revealed:true});
    assert.match(result,/答案 [ABC]/);
    assert.doesNotMatch(result,/data-guess=/);
    assert.deepEqual(destination(state,way),{page:exercise,sameStage:true,index:state.index});
  }
});

test('clock is manual, compensates for inactive tabs, pauses, expires, restarts and resets', () => {
  let now=0;
  const clock=countdown(2,()=>now);
  assert.equal(clock.running,false);
  clock.toggle();
  now=24030;
  assert.equal(clock.remaining(),96);
  clock.toggle();
  now=370000;
  assert.equal(clock.remaining(),96);
  clock.toggle();
  now+=97000;
  assert.equal(clock.remaining(),0);
  assert.equal(clock.running,false);
  clock.toggle();
  assert.equal(clock.remaining(),120);
  now+=500;
  clock.reset();
  assert.equal(clock.running,false);
  assert.equal(clock.remaining(),120);
});

test('換段或重新整理後，倒數接著原來的時間', () => {
  let now=1000;
  const first=countdown(5,()=>now);
  first.toggle();
  now+=60000;
  const running=countdown(5,()=>now,first.keep());
  assert.equal(running.running,true);
  assert.equal(running.remaining(),240);
  first.toggle();
  now+=90000;
  const held=countdown(5,()=>now,first.keep());
  assert.equal(held.running,false);
  assert.equal(held.remaining(),240);
  now+=600000;
  assert.equal(countdown(5,()=>now,running.keep()).remaining(),0,'關掉太久就是時間到');
});

test('選課頁先說要帶什麼到教室，不出現題號', () => {
  for (let n=1;n<=8;n++) {
    const bring=lobby(livePlan('#live/'+n)).match(/<p class="lc-bring">(.*?)<\/p>/)[1];
    assert.match(bring,/每兩人/,'第 '+n+' 堂');
    assert.doesNotMatch(bring,/\d[A-Z]/,'第 '+n+' 堂');
  }
});

test('第 1 堂送貨之前，先教孩子找 d6', () => {
  const intro=activityPages(livePlan('#live/1/go').rows[0]);
  assert.equal(intro.at(-1),'intro5');
  const page=stage(livePlan('#live/1/screen/1/intro5'),({from})=>'<b data-from="'+from+'"></b>');
  assert.match(page,/d6 在哪裡？[\s\S]*往上數到 6[\s\S]*找座標[\s\S]*<i>8<\/i>[\s\S]*<i>a<\/i>/);
});

test('下課寫給自己的一句話，下次開同一堂課看得到', () => {
  const plan=livePlan('#live/2');
  assert.match(afterClass(plan.lesson,'https://example.org/','先跳<b>兩次'),/data-class-note[^>]*>先跳&lt;b&gt;兩次<\/textarea>/);
  assert.match(lobby(plan,null,'','先跳<b>兩次'),/上次你寫下<\/b>先跳&lt;b&gt;兩次/);
  assert.doesNotMatch(lobby(plan,null,'','  '),/上次你寫下/);
});

test('開課畫面說清楚這一頁投影給全班，還是老師自己看', () => {
  assert.match(lobby(livePlan('#live/2')), /<b>這一頁投影給全班看。<\/b>/);
  assert.match(lobby(livePlan('#live/2/board')), /<b>這一頁給老師自己看。<\/b>/);
});
