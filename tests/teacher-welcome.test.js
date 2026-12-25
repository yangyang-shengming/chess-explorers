import test from 'node:test';
import assert from 'node:assert/strict';
import { livePlan, liveLink, destination, activityPages } from '../teacher/live-model.js';
import { stage, navigation, panel, shell } from '../teacher/live-view.js';
import { printPack } from '../teacher/live-print.js';
import { renderOpening } from '../teacher/opening.js';
import { openingSchedule } from '../teacher/welcome-slide.js';

const rules = ['01 講話要舉手', '02 上課要坐好', '03 要愛惜教材'];
const plain = html => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ');

test('第一堂四種班型都先介紹老師與班規，猜完才領白車，接原題 1A', () => {
  for (const count of [5,8]) for (const duration of [60,90]) for (const track of ['screen','board']) {
    const state = livePlan('#live/1/go',{duration,audience:'middle',size:'small'},track,count);
    const first = stage(state);
    assert.match(first,/老師的自我介紹/);
    for (const rule of rules) assert.ok(plain(first).includes(rule));
    assert.doesNotMatch(first,/data-run="reveal"|data-live-board/);
    if (track === 'screen') assert.match(first,/data-intro-name/);
    assert.match(shell(state,false,false),/0–3 分 自我介紹與班規/);
    assert.deepEqual(activityPages(state.rows[0],track),['welcome','intro1','intro2','intro3','intro4','handout']);
    for (const page of ['intro1','intro2','intro3','intro4','handout']) {
      Object.assign(state,destination(state,1));
      assert.equal(state.page,page);
      assert.equal(state.index,0);
      assert.equal(livePlan(liveLink(state),undefined,'screen',count).page,page);
    }
    assert.match(stage(state),/白車/);
    assert.match(navigation(state),/開始走車/);
    assert.match(shell(state,false,false),/8–10 分 發棋具/);
    assert.match(panel(state,'notes'),/收棋後再發回家講義/);
    Object.assign(state,destination(state,1));
    assert.equal(state.page,'1A');
    assert.equal(destination(state,-1).page,'handout');
    assert.equal(state.rows.at(-1).end,duration);
    assert.match(state.rows.at(-1).advance,/回家講義/);
    assert.doesNotMatch(stage(livePlan('#live/2/'+track)),/老師的自我介紹|領棋具/);
  }
});

test('發棋具依班級人數留出 1 至 5 分鐘，備課、黑板與列印共用時間與班規', () => {
  for (const [size, end] of [['tiny',9],['small',10],['medium',11],['large',13]]) {
    const state = livePlan('#live/1/board',{size,duration:60,audience:'lower'});
    assert.equal(state.rows[1].from,end);
    const timing=openingSchedule(end);
    assert.ok(timing.includes(`8–${end} 分 發棋具`));
    const print=printPack(state);
    const prep=renderOpening(()=>'',end);
    for (const copy of [print,prep]) {
      assert.ok(copy.includes(timing));
      for (const rule of rules) assert.ok(plain(copy).includes(rule));
      assert.match(copy,/白車/);
      assert.match(copy,/紙和?筆/);
      assert.match(copy,/回家講義/);
    }
  }
});
