import assert from 'node:assert/strict';
import test from 'node:test';
import {exercises} from '../course.js?v=realm-1';
import {Position} from '../teacher/3d/position.js?v=realm-1';
import {lookouts} from '../teacher/3d/lookouts.js?v=realm-1';
import {pawnLessons} from '../teacher/3d/field.js';
import {eye,home,panorama,point,squareAt,step,walkHome} from '../teacher/3d/camera.js?v=realm-1';

test('64 個棋格來回定位，a1 在白方左下，越界不選格',()=>{
  assert.deepEqual(point('a1'),{x:-3.5,z:3.5});
  assert.deepEqual(point('h8'),{x:3.5,z:-3.5});
  for (const col of 'abcdefgh') for (let row=1; row<=8;row++) {
    const s=col+row;
    const {x,z}=point(s);
    assert.equal(squareAt(x,z),s);
    for (let direction=0; direction<4;direction++) {
      assert.match(step({square:s,bearing:.3},direction),/^[a-h][1-8]$/);
    }
  }
  assert.equal(squareAt(4,0),null);
  assert.equal(step({square:'e3',bearing:0},0),'e4');
  assert.equal(step({square:'e3',bearing:Math.PI},0),'e2');
  assert.equal(step({square:'a8',bearing:0},0),'a8');
});

test('所有觀察點能進入棋盤，課堂鏡頭對準指定方向，不改動棋局',()=>{
  for (const item of [...exercises,...pawnLessons]) {
    const {chess}=new Position(item);
    const start=chess.fen();
    const v=lookouts[item.id];
    const walk=walkHome(chess,null,v);
    const {position,look}=eye(walk,16/9);
    assert.equal(squareAt(position[0],position[2]),walk.square);
    assert.ok(position[1]>0 && position[1]<.86);
    if (v) {
      const goal=point(v[1]);
      const dx=goal.x-position[0], dz=goal.z-position[2];
      const dot=dx*(look[0]-position[0])+dz*(look[2]-position[2]);
      assert.ok(Math.abs(dot-Math.hypot(dx,dz))<1e-6 && dot>0,item.id);
    }
    if (item.id==='3A') {
      assert.equal(walk.square,'e2');
      assert.equal(chess.get(walk.square).type,'k');
      assert.equal(chess.get(v[1]).type,'r');
      assert.equal(walkHome(chess,'c1',v).square,'c1');
    }
    if (item.id==='block') {
      assert.equal(walk.square,'d5');
      assert.equal(v[1],'d4');
      assert.equal(chess.get(v[1]).color,'w');
      assert.equal(walkHome(chess,'d4',v).square,'d4');
    }
    assert.equal(chess.fen(),start);
  }
});

test('教室投影與手機尺寸下，旋轉全景後四個角都留在棋盤區',()=>{
  for (const [width,height] of [[390,844],[768,560],[1280,720],[1920,1080]]) {
    const area=width<height?{left:8,top:260,width:width-16,height:420}:
      {left:width*.33,top:90,width:width*.63,height:height-200};
    for (const angle of [-3.5,-1.1,0,.48,Math.PI/4,Math.PI]) {
      const view={...home(),angle};
      const {position,offsetX,offsetY,fov}=panorama(view,area,width,height);
      const d=Math.hypot(...position);
      const lens=height/2/Math.tan(fov*Math.PI/360);
      for (const x of [-4.42,4.42]) for (const z of [-4.42,4.42]) {
        const projection=x*Math.sin(angle)+z*Math.cos(angle);
        const scale=lens/(d-projection*Math.cos(view.elevation));
        const u=width/2-offsetX+(x*Math.cos(angle)-z*Math.sin(angle))*scale;
        const v=height/2-offsetY+projection*Math.sin(view.elevation)*scale;
        assert.ok(u>=area.left && u<=area.left+area.width);
        assert.ok(v>=area.top && v<=area.top+area.height);
      }
    }
  }
});
