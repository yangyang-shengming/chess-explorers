import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {showPortal,boardRoutes} from '../teacher/portal.js';
import {course} from '../teacher/course-data.js';
import {renderChapter} from '../teacher/chapter-zero.js';
import {practiceSteps} from '../teacher/practice.js';
import {livePlan} from '../teacher/live-model.js';
import {actionFor,enact} from '../teacher/3d/motion.js';
import {createPieces} from '../teacher/3d/pieces.js';
import {createRegalia} from '../teacher/3d/regalia.js';
import {createShatter} from '../teacher/3d/shatter.js';

test('空網址先見羊羊老師，能開始第零章或直接進入原本的教師入口',()=>{
  const app={};
  globalThis.document={body:{classList:{toggle(){}}},querySelector:()=>({})};
  try {
    assert.equal(showPortal(app,''),true);
    assert.match(app.innerHTML,/羊羊老師/);
    assert.match(app.innerHTML,/第零章・學習地圖導覽/);
    assert.match(app.innerHTML,/href="\?plan=8x60#chapter-0"/);
    assert.match(app.innerHTML,/href="\?plan=8x60#home"/);
    assert.doesNotMatch(app.innerHTML,/gate-card|lesson-grid|<canvas|href=".\/3d\//);
    assert.equal(showPortal(app,'home'),true);
    for (const dest of ['#overview','#stories','#boards','#materials','#classroom','../','#guide','#tour']) {
      assert.ok(app.innerHTML.includes('href="'+dest+'"'),dest);
    }
    assert.doesNotMatch(app.innerHTML,/<canvas|href=".\/3d\//);
    const home=app.innerHTML;
    assert.equal(showPortal(app,'tour'),true);
    assert.equal(app.innerHTML,home,'新手導覽沿用教師入口的真實按鍵');
    assert.equal(showPortal(app,'boards'),true);
    assert.match(app.innerHTML,/href="#boards\/tour"/);
    assert.match(app.innerHTML,/href="\.\/3d\/\?fx=1&coverage=1#start"/);
    assert.doesNotMatch(app.innerHTML,/#block|小兵練習/);
    const boards=app.innerHTML;
    assert.equal(showPortal(app,'boards',false,'tour'),true);
    assert.equal(app.innerHTML,boards,'棋盤導覽沿用選棋盤的真實按鍵');
    for (const route of Object.values(boardRoutes)) {
      assert.ok(route.endsWith('#start') && app.innerHTML.includes('href="'+route+'"'));
    }
    for (const key of ['overview','lesson-3','guide','stories','classroom','materials']) {
      assert.equal(showPortal(app,key),false);
    }
  } finally {
    delete globalThis.document;
  }
});

test('備課封面和教師入口另開學生對戰站，課堂闖關仍有獨立連結',()=>{
  const app={};
  globalThis.document={body:{classList:{toggle(){}}},querySelector:()=>({})};
  try {
    for (const key of ['','home']) {
      showPortal(app,key);
      const arena=app.innerHTML.match(/<a\b[^>]*\shref=["']\.\.\/arena\/["'][^>]*>[\s\S]*?<\/a>/);
      assert.ok(arena,'找不到棋境遠征入口');
      const tag=arena[0].split('>')[0];
      assert.match(tag,/\starget=["']_blank["']/);
      assert.match(tag,/\srel=["'][^"']*\bnoopener\b/);
      const label=tag.match(/\saria-label=["']([^"']*)["']/)?.[1] ?? arena[0].replace(/<[^>]*>/g,'');
      assert.match(label,/學生|棋境遠征/);
    }
    assert.match(app.innerHTML,/<a\b[^>]*\shref=["']\.\.\/["']/);
  } finally {
    delete globalThis.document;
  }
});

test('第零章以第八堂的一步為例，八站皆對應實際備課包',()=>{
  globalThis.document={};
  try {
    const goal=renderChapter('chapter-0','',m=>m.from+'→'+m.to);
    assert.match(goal,/e2→e4/);
    assert.match(goal,/為什麼這樣走/);
    assert.match(goal,/href="#map"/);
    const map=renderChapter('map','');
    assert.equal([...map.matchAll(/data-stop="/g)].length,8);
    for (const {title,number} of course.lessons) {
      assert.ok(map.includes(title));
      assert.ok(map.includes('data-stop="'+number+'"'));
    }
    assert.match(map,/href="#home\/practice"/);
  } finally {
    delete globalThis.document;
  }
});

test('跟做路線使用第一堂真實棋步與兩種教室，選教室不直接開始上課',()=>{
  const route=['home','overview','lesson-1','live'].flatMap(practiceSteps);
  assert.equal(route.length,8);
  assert.match(route[0].target,/#overview/);
  assert.match(route[1].target,/#lesson-1/);
  assert.match(route[2].target,/demo-visual/);
  assert.match(route[3].target,/demo-action="next"/);
  assert.match(route[5].target,/#live\/1/);
  assert.equal(route[6].choices,'button');
  for (const equipment of ['screen','board']) {
    const plan=livePlan('#live/1/practice',undefined,equipment);
    assert.equal(plan.active,false);
    assert.equal(plan.lesson.number,1);
    assert.equal(plan.track,equipment);
  }
});

test('吃過路兵、普通吃子和王車易位辨認正確的棋子',()=>{
  const prev=new Map([['e5',{name:'wp'}],['d5',{name:'bp'}],['e1',{name:'wk'}]]);
  const move=(from,to)=>actionFor({from,to},prev);
  assert.equal(move('e5','d6').victim,prev.get('d5'));
  assert.equal(move('e5','e6').victim,undefined);
  assert.deepEqual(move('e1','g1').castle,{from:'h1',to:'f1'});
  assert.deepEqual(move('e1','c1').castle,{from:'a1',to:'d1'});
  prev.set('d6',{name:'br'});
  assert.equal(move('e5','d6').victim,prev.get('d6'));
});

test('六種棋子共十二種造型可命中、破碎、落位，切換視角時可中斷',()=>{
  const ctx={};
  runInNewContext(readFileSync(new URL('../vendor/three-r160.min.js',import.meta.url),'utf8'),ctx);
  const {T}=ctx.InsectShelfThree160;
  const make=createPieces(T),decorate=createRegalia(T),effect=createShatter(T);
  const scene=new T.Scene();
  scene.add(effect.group);
  for (const color of ['w','b']) for (const type of 'pnbrqk') {
    const actor=decorate(make(type,color),type,color);
    const opposite=color==='w'?'b':'w';
    const victim=decorate(make(type,opposite),type,opposite);
    actor.userData.contact=new T.Group();
    const rest=actor.quaternion.clone();
    const play=()=>enact(T,scene,effect,{from:'f3',to:'g5',type,victim},new Map([['g5',actor]]));
    const motion=play();
    motion.tick(.25);
    assert.equal(victim.parent,scene);
    assert.equal(effect.group.visible,false);
    motion.tick(1.14);
    assert.equal(victim.parent,null);
    assert.equal(effect.group.visible,true);
    assert.ok(actor.position.toArray().every(Number.isFinite));
    assert.equal(motion.tick(motion.duration),false);
    motion.finish();
    assert.equal(effect.group.visible,false);
    assert.ok(actor.quaternion.equals(rest));
    assert.ok(actor.position.equals(new T.Vector3(2.5,0,-.5)));
    const interrupted=play();
    interrupted.tick(.37);
    interrupted.finish();
    assert.equal(victim.parent,null);
    assert.equal(effect.group.visible,false);
    assert.ok(actor.quaternion.equals(rest));
  }
});
