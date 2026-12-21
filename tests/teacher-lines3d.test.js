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

test('立體熱點圖依格子著色，空格依雙方控制數畫點，棋子遮住色塊',()=>{
  const overlay=createAttackOverlay(T);
  const [mesh,behind]=overlay.group.children;
  const {geometry}=mesh, {color,position}=geometry.attributes;
  const heat=new Map([
    ['d4',{square:'d4',w:1,b:2,fill:'#e58659',occupied:false}],
    ['c5',{square:'c5',w:1,b:1,fill:'#af92c6',occupied:true}],
  ]);
  overlay.update({heat,svg:'',rays:[],markers:[],focus:'a1'});
  assert.equal(behind.visible,false);
  assert.equal(mesh.material.depthTest,true);
  const vertices=(square,hex)=>{
    const {x,z}=point(square), hits=[];
    for (let i=0;i<geometry.drawRange.count;i++) {
      const dx=position.getX(i)-x,dz=position.getZ(i)-z;
      if (Math.max(Math.abs(dx),Math.abs(dz))>=.5) continue;
      if (hex && new T.Color().fromBufferAttribute(color,i).getHex()!==hex) continue;
      hits.push([dx,dz]);
    }
    return hits;
  };
  assert.equal(vertices('d4',0xe58659).length,6);
  assert.equal(vertices('c5',0xaf92c6).length,6);
  assert.equal(vertices('c5').length,6);
  const blue=vertices('d4',0x006dd8),orange=vertices('d4',0xe24911);
  assert.ok(blue.length>0);
  assert.equal(orange.length,2*blue.length);
  assert.ok(vertices('a1',0xffcf48).length>0);
  assert.equal(vertices('e5').length,0);
  overlay.dispose();
});

test('立體熱點圖按格子資料與焦點更新，切回攻擊線還原遮蔽處描線',()=>{
  const overlay=createAttackOverlay(T);
  const [mesh,behind]=overlay.group.children;
  const {geometry}=mesh, {position}=geometry.attributes;
  const show=(change={},focus)=>{
    const cell={square:'d4',w:1,b:0,occupied:false,fill:'#82b4ee',...change};
    overlay.update({heat:new Map([['d4',cell]]),svg:'',rays:[],markers:[],focus});
    return position.version;
  };
  const version=show();
  overlay.update(null);
  assert.equal(show(),version);
  assert.ok(overlay.group.visible);
  assert.equal(show({},'d4'),version+1);
  assert.equal(show({w:2,b:1},'d4'),version+2);
  assert.equal(show({w:2,b:1,occupied:true},'d4'),version+3);
  assert.equal(show({w:2,b:1,occupied:true,fill:'#0647aa'},'d4'),version+4);
  overlay.update(coverage(example(),'both','d4'));
  assert.ok(behind.visible);
  assert.ok(geometry.drawRange.count>0);
  assert.equal(show(),version+6);
  assert.equal(behind.visible,false);
  overlay.dispose();
});

test('點熱點格只讓射入箭頭透過棋子顯示，保留格色、金框與前景的控制點',()=>{
  const overlay=createAttackOverlay(T);
  const [mesh,behind]=overlay.group.children;
  const {geometry}=mesh, {position}=geometry.attributes;
  const heat=new Map([
    ['d4',{square:'d4',w:1,b:1,fill:'#b99bee',occupied:false}],
    ['d3',{square:'d3',w:1,b:0,fill:'#90ccff',occupied:false}],
  ]);
  const data={heat,focus:'d4',svg:'',markers:[],rays:[]};
  overlay.update(data);
  const base=geometry.drawRange.count, version=position.version;
  const show=(from)=>{
    overlay.update({...data,rays:[
      {from,to:'d4',type:'r',color:'w'},
      {from:'c5',to:'d4',type:'p',color:'b'},
    ]});
    return position.version;
  };
  assert.equal(show('d1'),version+1);
  assert.ok(behind.visible);
  const {start,count}=behind.geometry.drawRange;
  assert.equal(behind.geometry.attributes.position,position);
  assert.equal(count,2*18);
  assert.equal(geometry.drawRange.count,base+count);
  assert.ok(start>0 && start+count<geometry.drawRange.count);
  const {x,z}=point('d4');
  let tip=Infinity;
  for (let i=start;i<start+count;i++) {
    tip=Math.min(tip,Math.hypot(position.getX(i)-x,position.getZ(i)-z));
  }
  assert.ok(tip>.3 && tip<.35);
  const firstZ=position.getZ(start);
  assert.equal(show('d1'),version+1);
  assert.equal(show('d2'),version+2);
  assert.notEqual(position.getZ(start),firstZ);
  overlay.update(coverage(example(),'both','d4'));
  assert.equal(behind.geometry,geometry);
  overlay.update(data);
  assert.equal(behind.visible,false);
  assert.equal(geometry.drawRange.count,base);
  overlay.dispose();
});
