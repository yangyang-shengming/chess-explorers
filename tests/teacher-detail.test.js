import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createPieces,fitDetail} from '../teacher/3d/pieces.js';
import {createRegalia} from '../teacher/3d/regalia.js';
import {restPose} from '../teacher/3d/idle.js';

const context = {};
runInNewContext(readFileSync(new URL('../vendor/three-r160.min.js',import.meta.url),'utf8'),context);
const {T} = context.InsectShelfThree160;
const make = createPieces(T,true), decorate = createRegalia(T);
const camera = new T.PerspectiveCamera(32,16/9,.035,300);
const faces = piece => piece.children.reduce((n,m) => n+m.geometry.index.count/3,0);

test('遠景減少棋子面數，拉近再拉遠仍沿用骨架、姿勢和共用模型',()=>{
  for (const magic of [false,true]) {
    let near = 0, far = 0;
    for (const type of 'prnbqk') {
      const piece = make(type,'w');
      if (magic) decorate(piece,type,'w');
      const meshes = piece.children.slice();
      const forms = meshes.map(m => m.geometry);
      const count = {p:16,r:4,n:4,b:4,q:2,k:2}[type];
      restPose(piece,.5);
      const weights = meshes.map(m => m.morphTargetInfluences?.[0]);
      far += count*faces(piece);
      camera.position.z = 2;
      fitDetail([piece],camera,768);
      near += count*faces(piece);
      assert.equal(piece.userData.distant,false);
      for (const [i,m] of piece.children.entries()) {
        assert.equal(m,meshes[i]);
        assert.notEqual(m.geometry,forms[i]);
        assert.equal(m.morphTargetInfluences?.[0],weights[i]);
        assert.equal(!!m.geometry.attributes.skinIndex,!!m.isSkinnedMesh);
        assert.equal(!!m.geometry.morphAttributes.position,!!m.morphTargetInfluences);
      }
      camera.position.z = 18;
      fitDetail([piece],camera,768);
      for (const [i,m] of piece.children.entries()) assert.equal(m.geometry,forms[i]);
    }
    assert.ok(far < near * .55);
  }
});

test('升變吃子時，離開棋盤模型清單的攻守雙方仍使用特寫精度',()=>{
  const frame = {player:decorate(make('p','w'),'p','w'),victim:decorate(make('r','b'),'r','b')};
  camera.position.z = 18;
  fitDetail([],camera,768,frame);
  assert.equal(frame.player.userData.distant,false);
  assert.equal(frame.victim.userData.distant,false);
});
