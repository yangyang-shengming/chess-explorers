import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {Position} from '../teacher/3d/position.js';
import {coverage,pawnReach} from '../teacher/3d/coverage.js';
import {createAttackOverlay} from '../teacher/3d/lines3d.js';
import {point} from '../teacher/3d/camera.js';

const context={};
runInNewContext(readFileSync(new URL('../vendor/three-r160.min.js',import.meta.url),'utf8'),context);
const {T}=context.InsectShelfThree160;
const example=()=>new Position({match:true,fen:'7k/8/8/2pp4/3P4/4P3/8/K7 w - - 0 1'}).chess;

test('兵的斜刺提示只顯示自己的斜前方，排除正前方的敵兵與來自隊友的保護線',()=>{
  const chess=example();
  const map=pawnReach(chess,'d4');
  assert.deepEqual([...map.controls.keys()],['c5','e5']);
  assert.deepEqual(map.rays.map(({from,to})=>[from,to]),[['d4','c5'],['d4','e5']]);
  assert.deepEqual(map.markers.map(m=>[m.square,m.occupied]),[['c5',true],['e5',false]]);
  assert.equal(map.svg.match(/<path /g).length,2);
  assert.match(map.svg,/<rect /);
  assert.match(map.svg,/<circle /);
  assert.deepEqual([...pawnReach(chess,'d5').controls.keys()],['c4','e4']);
  assert.deepEqual([...pawnReach(new Position().chess,'h7').controls.keys()],['g6']);
  for (const square of ['a1','a2',null]) assert.equal(pawnReach(chess,square).svg,'');
});

test('空格聚焦以該格為箭頭終點，切換陣營後不殘留另一方的標記',()=>{
  const chess=new Position({match:true,fen:'7k/8/8/8/8/8/8/K3R3 b - - 0 1'}).chess;
  const map=coverage(chess,'both','e5');
  assert.deepEqual(map.rays.map(r=>[r.from,r.to]),[['e1','e5']]);
  assert.deepEqual(map.markers.map(m=>m.square),['e5']);
  assert.equal(coverage(chess,'b','e5').rays.length,0);
  assert.equal(coverage(chess,'w').rays.find(r=>r.from==='e1' && r.to[0]==='e').to,'e8');
});

test('立體棋盤保留斜刺線、敵棋外圈與空格圓點，視線遮蔽時改用淡色描繪',()=>{
  const overlay=createAttackOverlay(T);
  const [lines,behind]=overlay.group.children;
  assert.equal(overlay.group.visible,false);
  assert.equal(lines.geometry,behind.geometry);
  assert.equal(behind.material.depthFunc,T.GreaterDepth);
  assert.equal(lines.material.depthWrite,false);
  const geometry=lines.geometry;
  const {position,color}=geometry.attributes;
  const map=pawnReach(example(),'d4');
  overlay.update(map);
  assert.ok(overlay.group.visible);
  assert.ok(behind.material.opacity>0 && behind.material.opacity<1);
  const blue=[];
  for (let i=0;i<geometry.drawRange.count;i++) {
    if (color.getZ(i)>color.getX(i)) blue.push([position.getX(i),position.getZ(i)]);
  }
  const countNear=(square,lo,hi)=>{
    const p=point(square);
    return blue.filter(([x,z])=>{
      const radius=Math.hypot(x-p.x,z-p.z);
      return radius>=lo && radius<=hi;
    }).length;
  };
  assert.ok(countNear('c5',.36,.45)>32); // 外圈
  assert.ok(countNear('e5',0,.12)>16); // 圓點
  assert.ok(countNear('d4',.23,.31)>0); // 斜刺線起點
  assert.equal(countNear('d5',0,.45),0);
  overlay.dispose();
});

test('同一組立體標記能在雙方、單方、焦點及關閉間切換，重複畫面不重傳頂點',()=>{
  const overlay=createAttackOverlay(T);
  const {chess}=new Position();
  const [mesh]=overlay.group.children, {geometry}=mesh;
  const {position}=geometry.attributes;
  for (const [filter,focus] of [['both'],['w'],['b'],['both','e3'],['both','e4']]) {
    const data=coverage(chess,filter,focus);
    overlay.update(data);
    const size=geometry.drawRange.count;
    assert.ok(size>0 && size<=position.count);
    for (let i=0;i<size;i++) {
      assert.ok(Math.abs(position.getX(i))<4 && Math.abs(position.getZ(i))<4);
      assert.ok(position.getY(i)>0 && position.getY(i)<.05);
    }
    const version=position.version;
    overlay.update(null);
    assert.equal(overlay.group.visible,false);
    overlay.update(coverage(chess,filter,focus));
    assert.ok(overlay.group.visible);
    assert.equal(mesh.geometry.attributes.position,position);
    assert.equal(position.version,version);
  }
  overlay.dispose();
});
