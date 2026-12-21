import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {demonstrations,titles} from '../teacher/3d/demonstrations.js';
import {Position} from '../teacher/3d/position.js';
import {point} from '../teacher/3d/camera.js';
import {duelShot,marchShot} from '../teacher/3d/cinema.js';
import {actionFor,enact,duelStart,impact,sprint} from '../teacher/3d/motion.js';
import {createPieces} from '../teacher/3d/pieces.js';
import {createRegalia} from '../teacher/3d/regalia.js';
import {createShatter} from '../teacher/3d/shatter.js';
import {createSpells} from '../teacher/3d/spells.js';

const context={};
runInNewContext(readFileSync(new URL('../vendor/three-r160.min.js',import.meta.url),'utf8'),context);
const {T}=context.InsectShelfThree160;
const make=createPieces(T), decorate=createRegalia(T);
function piece(chess,square) {
  const {type,color}=chess.get(square), {x,z}=point(square);
  const model=decorate(make(type,color),type,color);
  model.position.set(x,0,z);
  model.userData.contact=new T.Group();
  return model;
}

// Measure the animated vertices on both sides without relying on bone names.
function feet(player, planted) {
  player.updateMatrixWorld(true);
  const low=[Infinity,Infinity], p=new T.Vector3();
  for (const mesh of player.children) {
    if (!mesh.isMesh) continue;
    for (let i=0;i<mesh.geometry.attributes.position.count;i++) {
      mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld);
      const side=Number(p.x>player.position.x);
      low[side]=Math.min(low[side],p.y);
      if (planted && Math.abs(p.y)<.00001) planted[side]=Math.min(planted[side],p.z);
    }
  }
  return low;
}

function checkView(frame,subject) {
  for (const aspect of [16/9,9/16]) {
    const view=(frame.victim?duelShot:marchShot)(frame,aspect);
    assert.ok([...view.position,...view.look,view.fov,view.exit].every(Number.isFinite));
    assert.ok(view.fov>0 && view.fov<180 && view.position[1]>0);
    if (subject) {
      assert.ok(view.subject===subject,'特寫鏡頭應對準指定的棋子');
      const camera=new T.PerspectiveCamera(view.fov,aspect,.01,100);
      camera.position.set(...view.position);
      camera.lookAt(...view.look);
      camera.updateMatrixWorld();
      const eye=subject.position.clone();
      eye.y+=subject.userData.eyeHeight;
      assert.ok(eye.project(camera).toArray().every(v=>Math.abs(v)<1));
    }
  }
}

test('小兵待命時胸甲隨呼吸起伏，左右腳都固定在原地',()=>{
  const {chess}=new Position();
  const pawn=piece(chess,'e2');
  let height;
  for (const amount of [-1,0,1]) {
    pawn.userData.breathe(amount);
    const planted=[Infinity,Infinity];
    assert.ok(feet(pawn,planted).every(y=>Math.abs(y)<.0001));
    assert.ok(planted.every(z=>Math.abs(z-(pawn.position.z-.136))<.0001));
    const chest=pawn.children[0].localToWorld(new T.Vector3(0,.39,-.14));
    if (height) assert.ok(chest.y>height);
    height=chest.y;
  }
});

test('小兵衝刺加速後連續跑過中間格，一格則保持走路',()=>{
  const progress=t=>sprint(t).advance;
  const speed=t=>(progress(t+.001)-progress(t-.001))/.002;
  assert.ok(speed(.05)<speed(.15) && speed(.15)<speed(.35));
  assert.ok(speed(.5)>1 && speed(.88)<speed(.5));
  for (let i=1;i<=100;i++) assert.ok(progress(i/100)>progress((i-1)/100));
  for (const to of ['e3','e4']) {
    const model=new Position(), player=piece(model.chess,'e2'), scene=new T.Scene();
    const motion=enact(T,scene,{clear(){}},{type:'p',from:'e2',to},new Map([[to,player]]));
    const {frame}=motion;
    motion.tick(.5*motion.duration);
    const dash=to==='e4';
    assert.equal(frame.sprint,dash);
    assert.equal(frame.progress,.5);
    assert.ok(dash ? player.children[0].rotation.x<-.2 : !player.children[0].rotation.x);
    if (dash) {
      const marker=scene.children.find(m=>m.isMesh);
      assert.equal(marker.position.z,point('e3').z);
      assert.ok(marker.material.opacity>.9);
    }
    motion.finish();
    assert.equal(scene.children.length,0);
    assert.equal(player.children[0].rotation.x,0);
  }
});

test('黑白兵都在正前方架盾，朝正確的斜前方突刺，過路兵也沿斜線落位',()=>{
  const scene=new T.Scene(), spells=createSpells(T);
  for (const [fen,from,to,target,flank] of [
    ['7k/8/4p3/3P4/8/8/8/K7 w - - 0 1','d5','e6','e6','右'],
    ['7k/8/2p5/3P4/8/8/8/K7 w - - 0 1','d5','c6','c6','左'],
    ['7k/8/8/8/3p4/4P3/8/K7 b - - 0 1','d4','e3','e3','左'],
    ['7k/8/8/8/3p4/2P5/8/K7 b - - 0 1','d4','c3','c3','右'],
    ['7k/8/8/2pP4/8/8/8/K7 w - c6 0 1','d5','c6','c5','左'],
    ['7k/8/8/8/2Pp4/8/8/K7 b - c3 0 1','d4','c3','c4','右'],
  ]) {
    const model=new Position({match:true,fen}), {chess}=model;
    const previous=new Map([from,target].map(s=>[s,piece(chess,s)]));
    model.tap(from);
    model.tap(to);
    const player=piece(chess,to), action=actionFor(model.lastMove,previous);
    const shatter={clear(){},update(){},burst(piece){assert.equal(piece,previous.get(target));}};
    const motion=enact(T,scene,shatter,action,new Map([[to,player]]),spells);
    const {frame}=motion, {a,b,victim}=frame;
    assert.equal(frame.flank,flank);
    assert.equal(frame.enPassant,target!==to);
    for (const t of [.39,.52,impact]) {
      motion.tick((t-duelStart)/(1-duelStart)*motion.duration);
      const {x,z}=player.position;
      assert.ok(Math.abs((x-a.x)*(b.z-a.z)-(z-a.z)*(b.x-a.x))<.0001);
      if (t===.39) {
        const wrist=player.children.find(m=>m.isSkinnedMesh).skeleton.bones[12];
        const shield=new T.Vector3(.254,.288,-.207).applyMatrix4(wrist.matrix).applyQuaternion(player.quaternion);
        assert.ok(Math.abs(shield.x)<.1 && shield.z*(b.z-a.z)>.2);
      }
      if (t===impact) {
        const tip=player.userData.bladePoint(new T.Vector3(),true);
        assert.ok(tip.y>.3 && tip.y<.6 && Math.hypot(tip.x-victim.position.x,tip.z-victim.position.z)<.06);
      }
      const view=duelShot(frame,16/9),camera=new T.PerspectiveCamera(view.fov,16/9,.01,100);
      camera.position.set(...view.position);
      camera.lookAt(...view.look);
      camera.updateMatrixWorld();
      const direction=victim.position.clone().project(camera).x-player.position.clone().project(camera).x;
      assert.ok(flank==='左'?direction<0:direction>0,'鏡頭切換後要保留攻擊方向');
    }
    motion.finish();
    assert.ok(player.position.equals(new T.Vector3(b.x,0,b.z)));
  }
});

for (const id of ['walk','p','n','r','b','q','k']) test('魔法示範｜'+titles[id],()=>{
  const exercise=demonstrations[id], {from,to}=exercise.solution;
  const model=new Position(exercise), {chess}=model;
  const previous=new Map([from,to].filter(s=>chess.get(s)).map(s=>[s,piece(chess,s)]));
  model.tap(from);
  assert.ok(model.targets.includes(to));
  model.tap(to);
  assert.ok(model.complete);
  const action=actionFor(model.lastMove,previous), {victim,type}=action;
  assert.equal(type,id==='walk'?'p':id);
  assert.equal(!!victim,id!=='walk');
  const scene=new T.Scene(), player=piece(chess,to), rest=player.quaternion.clone();
  const spells=createSpells(T), shards=createShatter(T);
  scene.add(player,spells.group,shards.group);
  const play=(demo=false)=>enact(T,scene,shards,action,new Map([[to,player]]),spells,{demo});
  function finish(motion) {
    motion.finish();
    const {x,z}=point(to);
    assert.ok(player.position.equals(new T.Vector3(x,0,z)) && player.quaternion.equals(rest));
    assert.ok(!victim?.parent && !shards.group.visible && !spells.group.visible);
    assert.ok(Math.abs(Math.min(...feet(player)))<.012);
  }
  const motion=play(true), tick=t=>motion.tick(t*motion.duration);
  tick(0);
  const start=point(from);
  assert.ok(player.position.equals(new T.Vector3(start.x,0,start.z)));
  if (victim) {
    assert.equal(motion.duration,3);
    motion.tick(.15); checkView(motion.frame,player);
    motion.tick(.45); checkView(motion.frame,victim);
    motion.tick(.6);
    assert.equal(motion.frame.t,duelStart);
    assert.ok(!duelShot(motion.frame,16/9).subject);
    motion.tick(1.43); checkView(motion.frame);
    assert.ok(spells.group.visible);
    if (type==='n') assert.ok(player.position.y>0);
    // The demo has the same contact frame as live play, 600 ms later.
    const contact=.6+2.4*(impact-duelStart)/(1-duelStart);
    motion.tick(contact-.001);
    assert.ok(victim.parent===scene && !shards.group.visible);
    motion.tick(contact+.001);
    assert.ok(!victim.parent && shards.group.visible);
    assert.ok(shards.group.position.equals(victim.position));
  } else {
    const lifted=new Set();
    let last;
    for (let i=0;i<=48;i++) {
      tick(i/48); checkView(motion.frame);
      if (i===24) assert.ok(Math.abs(player.position.z-point('e3').z)<.01);
      const planted=[Infinity,Infinity];
      const soles=feet(player,planted);
      assert.ok(planted.some(Number.isFinite));
      if (last) planted.forEach((z,side)=>{
        if (Number.isFinite(z) && Number.isFinite(last[side])) {
          assert.ok(Math.abs(z-last[side])<.001,'落地的腳不應沿棋盤滑動');
        }
      });
      last=planted;
      assert.ok(Math.abs(Math.min(...soles))<.012);
      soles.forEach((y,side)=>{if (y>.02) lifted.add(side);});
      assert.ok(!shards.group.visible && !spells.group.visible);
    }
    assert.equal(lifted.size,2);
  }
  assert.equal(tick(1),false);
  assert.ok(!shards.group.visible && !spells.group.visible);
  assert.ok(player.position.distanceTo(new T.Vector3(point(to).x,0,point(to).z))<.001);
  finish(motion);
  if (victim) {
    const match=play();
    assert.equal(match.duration,2.4);
    assert.equal(match.frame.t,duelStart);
    assert.equal(match.frame.played,0);
    for (const seconds of [0,.15,.45,.6,1.13,1.14,1.8,2.4]) {
      assert.equal(match.tick(seconds),seconds<2.4);
      assert.ok(!duelShot(match.frame,16/9).subject);
      assert.ok(Math.abs(match.frame.played-seconds/2.4)<1e-6);
      assert.equal(!!victim.parent,match.frame.t<impact);
    }
    finish(match);
  }
  for (const t of [.32,.65]) {
    const interrupted=play();
    assert.ok(interrupted.tick(t*interrupted.duration));
    finish(interrupted);
  }
});
