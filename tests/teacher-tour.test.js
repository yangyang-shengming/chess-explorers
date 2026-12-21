import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boardSteps} from '../teacher/3d/board-tour.js';
import {positionNote} from '../teacher/3d/tour.js';
import {Position} from '../teacher/3d/position.js';
import {coverage,heatmap} from '../teacher/3d/coverage.js';
import {exercises} from '../course.js';

const html=readFileSync(new URL('../teacher/3d/index.html',import.meta.url),'utf8');
test('小兵入口只在課程地圖，操作導覽不另開教學視窗',()=>{
  const library=html.match(/<dialog id="library"[^>]*>([\s\S]*?)<\/dialog>/)[1];
  assert.match(library,/id="pawnLesson"[^>]*href="#block"/);
  assert.doesNotMatch(html.replace(library,''),/id="pawnLesson"|href="#block"|id="instructions"/);
  assert.match(html,/<button id="help" class="glass">/);
});

test('每個導覽單元都能獨立進入，實作目標對應真正的控制項',()=>{
  const prepared=[];
  const steps=boardSteps({first:'walk',prepare:view=>prepared.push(view)});
  const groups=new Set();
  for (const step of steps) {
    if (!groups.has(step.group)) {
      step.before({jump:true});
      groups.add(step.group);
    }
    const id=step.target.match(/^#(\w+)/)?.[1];
    if (id) assert.ok(html.includes('id="'+id+'"'),step.target);
    assert.ok(step.text && step.title);
  }
  assert.equal(groups.size,6);
  assert.deepEqual(prepared,['walk','flat','flat','flat','flat','flat']);
  const flat=boardSteps({first:'flat',fallback:true,full:true});
  assert.ok(flat.find(s=>s.target==='#screen').info);
  assert.ok(!flat.some(s=>s.target==='#magic'||s.target==='#enter'||s.target==='#preview'));
  assert.ok(flat.some(s=>s.target==='#hint'));
});

test('導覽可以真正換手、重播、找出黑兵的控制格，再解開課程題',()=>{
  const steps=boardSteps({first:'flat'});
  const square=s=>s.target.match(/^#flat \[data-square="(\w\d)"\]/)?.[1];
  const squares=group=>steps.filter(s=>s.group===group).map(square).filter(Boolean);
  const [from,to]=squares('走棋與換手');
  const [attacked,compare,clear]=squares('攻擊線與將軍');
  const [bishop,block]=squares('課程與練習');
  const board=new Position();
  board.tap(from);
  assert.ok(board.targets.includes(to));
  board.tap(to);
  assert.equal(board.chess.turn(),'b');
  board.undo();
  assert.equal(board.chess.turn(),'w');
  board.redo();
  assert.equal(board.chess.turn(),'b');
  const map=coverage(new Position().chess,'b',attacked);
  assert.deepEqual(map.controls.get(attacked).map(p=>p.from).sort(),['d7','f7']);
  const heatStep=steps.findIndex(s=>s.target==='#heat');
  assert.ok(heatStep>steps.findIndex(s=>square(s)===attacked));
  assert.equal(steps[heatStep+1].target,'#filter [data-side="both"]');
  assert.equal(steps[heatStep+4].target,'#lines');
  assert.equal(compare,clear);
  const arrows=heatmap(new Position().chess,'both',compare).rays;
  assert.deepEqual(arrows.map(r=>r.from).sort(),['b7','b8','d7']);
  const cell=heatmap(new Position().chess,'both',attacked).heat.get(attacked);
  assert.deepEqual([cell.w,cell.b],[0,2]);
  const task=new Position(exercises.find(p=>p.id==='3A'));
  task.tap(bishop);
  task.tap(block);
  assert.equal(task.complete,true);
  assert.equal(task.chess.inCheck(),false);
});

test('提示留在畫面內，避開發光目標及重新擺棋的確認文字',()=>{
  for (const [vw,vh,w,h] of [[1280,720,316,174],[390,844,282,160],[844,390,282,136]]) {
    for (const x of [10,(vw-64)/2,vw-74]) {
      for (const y of [8,(vh-44)/2,vh-52]) {
        const r={left:x,top:y,width:64,height:44,right:x+64,bottom:y+44};
        const {left,top}=positionNote(r,w,h,vw,vh);
        assert.ok(left>=0 && top>=0 && left+w<=vw && top+h<=vh);
        assert.ok(left>=r.right || left+w<=r.left || top>=r.bottom || top+h<=r.top);
      }
    }
  }
  const confirm={left:690,top:386,width:124,height:44,right:814,bottom:430};
  assert.equal(positionNote(confirm,316,150,1280,720,true).side,'below');
  const landscape={left:509,top:219,width:96,height:44,right:605,bottom:263};
  assert.equal(positionNote(landscape,282,122,844,390,true).side,'left');
});
