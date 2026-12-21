import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {Chess} from '../vendor/chess.js';
import {arenaView,createBoard3D} from '../arena/three-board.js';

const scope={};
runInNewContext(readFileSync(new URL('../vendor/three-r160.min.js',import.meta.url),'utf8'),scope);
const {T}=scope.InsectShelfThree160;

test('3D student camera fits the board at either end and after dragging',()=>{
  for(const side of ['b','w'])for(const angle of [0,.3,.71,3.6])for(const elevation of [.46,1.078,1.47]){
    const {position,fov}=arenaView(side,angle,elevation);
    const camera=new T.PerspectiveCamera(fov,1,.035,180);
    camera.position.set(...position);
    camera.lookAt(0,0,0);camera.updateMatrixWorld();
    for(const [size,y] of [[4.42,-.4],[4.42,0],[3.8,1.65]]){
      for(const x of [-size,size])for(const z of [-size,size]){
        const p=new T.Vector3(x,y,z).project(camera);
        assert.ok(p.toArray().every(v=>Math.abs(v)<1));
      }
    }
    if(angle===0){
      const a1=new T.Vector3(-3.5,0,3.5).project(camera);
      assert.equal(a1.x<0,side==='w');
      assert.equal(a1.y<0,side==='w');
    }
  }
});

// Use the real scene graph, camera, ray casting, rigged pieces and spells.
// Only the browser's drawing surfaces and frame scheduler are stand-ins.
test('3D arena picks, animates, skips, restores and disposes without changing the game',async t=>{
  let tick,scene,camera,failed,picked;
  class Renderer{
    setPixelRatio(){} setSize(){} dispose(){} forceContextLoss(){}
    render(s,c){scene=s;camera=c;s.updateMatrixWorld();c.updateMatrixWorld()}
  }
  const brush=new Proxy({},{
    get:(_,key)=>key==='measureText'?()=>({actualBoundingBoxAscent:50,actualBoundingBoxDescent:0}):
      ()=>({addColorStop(){}}),
  });
  const doc=Object.assign(new EventTarget(),{
    createElement:()=>Object.assign(new EventTarget(),{
      style:{},setAttribute(){},setPointerCapture(){},remove(){},getContext:()=>brush,
      getBoundingClientRect:()=>({width:480,height:480,top:0,left:0}),
    }),
  });
  const env={
    window:{InsectShelfThree160:{T:{...T,WebGLRenderer:Renderer}}},document:doc,
    ResizeObserver:class{observe(){}disconnect(){}},devicePixelRatio:1,
    requestAnimationFrame:fn=>{tick=fn;return 1},cancelAnimationFrame(){tick=null},
    matchMedia:()=>new EventTarget(),
  };
  for(const key in env){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    globalThis[key]=env[key];
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
  }
  let canvas,control;
  const host={clientWidth:480,clientHeight:480,append(c,b){canvas=c;control=b}};
  const view=await createBoard3D(host,{tap:s=>{picked=s},fail:err=>{failed=err}});
  t.after(()=>view.dispose());
  const game=new Chess();
  await view.render(game,'w',{interactive:true,selected:'e2'});
  tick(0);
  assert.ifError(failed);
  const p=new T.Vector3(.5,0,2.5).project(camera);
  for(const type of ['pointerdown','pointerup']){
    canvas.dispatchEvent(Object.assign(new Event(type),{clientX:(p.x+1)*240,clientY:(1-p.y)*240,
      pointerId:1,isPrimary:true,button:0}));
  }
  assert.equal(picked,'e2');
  for(const san of ['e4','d5','exd5','Qxd5']){
    const motion=game.move(san);
    const done=view.render(game,'w',{motion,last:motion});
    tick(0);
    assert.ifError(failed);
    assert.equal(control.hidden,!motion.captured);
    if(san==='Qxd5')control.dispatchEvent(new Event('click'));
    else for(let i=1;i<21;i++)tick(i*100);
    await done;
    assert.ifError(failed);
    assert.equal(control.hidden,true);
    assert.equal(game.fen(),motion.after);
  }
  await view.render(game,'b',{arrow:{from:'b1',to:'c3'}});
  tick(3000);
  assert.ok(camera.position.z<0);
  assert.ok(scene.children.some(group=>group.children.some(child=>child.children.some(m=>m.renderOrder===51))));
  for(const [fen,san] of [
    ['4k3/8/8/8/8/8/8/4K2R w K - 0 1','O-O'],
    ['4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2','exd6'],
    ['k7/8/8/8/8/8/1p6/R3K3 b - - 0 1','bxa1=Q+'],
  ]){
    const custom=new Chess(fen);
    await view.render(custom,'b');
    const motion=custom.move(san),done=view.render(custom,'b',{motion});
    for(let i=0;i<21;i++)tick(i*100);
    await done;
    assert.ifError(failed);
    const pieces=scene.children.flatMap(g=>g.children).filter(c=>c.userData.square);
    assert.equal(pieces.length,custom.board().flat().filter(Boolean).length);
    for(const piece of pieces){
      const p=custom.get(piece.userData.square);
      assert.equal(piece.name,p.color+p.type);
      assert.equal(piece.visible,true);
    }
    assert.equal(scene.children.some(g=>g.children.some(c=>c.isSprite)),custom.isCheck());
  }
  canvas.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(failed?.type,'webglcontextlost');
  assert.equal(tick,null);
});
