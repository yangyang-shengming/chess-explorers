import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {demonstrations,titles} from '../teacher/3d/demonstrations.js';
import {Position} from '../teacher/3d/position.js';
import {point} from '../teacher/3d/camera.js';
import {duelShot,marchShot} from '../teacher/3d/cinema.js';
import {actionFor,enact,impact} from '../teacher/3d/motion.js';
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
      assert.equal(view.subject,subject);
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
  const play=()=>enact(T,scene,shards,action,new Map([[to,player]]),spells);
  function finish(motion) {
    motion.finish();
    const {x,z}=point(to);
    assert.ok(player.position.equals(new T.Vector3(x,0,z)) && player.quaternion.equals(rest));
    assert.ok(!victim?.parent && !shards.group.visible && !spells.group.visible);
    assert.ok(Math.abs(Math.min(...feet(player)))<.012);
  }
  const motion=play(), tick=t=>motion.tick(t*motion.duration);
  tick(0);
  const start=point(from);
  assert.ok(player.position.equals(new T.Vector3(start.x,0,start.z)));
  if (victim) {
    tick(.07); checkView(motion.frame,player);
    tick(.21); checkView(motion.frame,victim);
    tick(.53); checkView(motion.frame);
    assert.ok(spells.group.visible);
    if (type==='n') assert.ok(player.position.y>0);
    tick(impact-.001);
    assert.ok(victim.parent===scene && !shards.group.visible);
    tick(impact+.001);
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
  for (const t of [.41,impact+.04]) {
    const interrupted=play();
    assert.ok(interrupted.tick(t*interrupted.duration));
    finish(interrupted);
  }
});
