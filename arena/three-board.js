import {createBoard} from '../teacher/3d/board.js';
import {createPieces,fitDetail} from '../teacher/3d/pieces.js?v=realm-2';
import {createRegalia} from '../teacher/3d/regalia.js?v=realm-5.5';
import {createShatter} from '../teacher/3d/shatter.js';
import {createSpells} from '../teacher/3d/spells.js';
import {actionFor,enact} from '../teacher/3d/motion.js';
import {duelShot} from '../teacher/3d/cinema.js';
import {point,squareAt,clamp} from '../teacher/3d/camera.js';
import {breath,restPose} from '../teacher/3d/idle.js';

let loading;
function loadThree() {
  if(window.InsectShelfThree160?.T)return Promise.resolve(window.InsectShelfThree160.T);
  return loading??=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=new URL('../vendor/three-r160.min.js?v=160',import.meta.url);
    script.onerror=()=>{loading=null;script.remove();reject(new Error('無法載入立體棋盤'))};
    script.onload=()=>window.InsectShelfThree160?.T?resolve(window.InsectShelfThree160.T):script.onerror();
    document.head.append(script);
  });
}

// A long lens keeps the first and last ranks close in size on phones. Fit the
// nearest corners, the rim and the tallest pieces at any drag angle.
export function arenaView(side,angle,elevation,aspect=1){
  const fov=17, lens=1/Math.tan(fov*Math.PI/360);
  const yaw=angle+(side==='b'?Math.PI:0);
  const x=Math.sin(yaw), z=Math.cos(yaw), c=Math.cos(elevation), s=Math.sin(elevation);
  let d=0;
  for(const [r,y] of [[4.42,-.4],[4.42,0],[3.8,1.65]]){
    for(const a of [-r,r])for(const b of [-r,r]){
      const near=a*x+b*z;
      const span=Math.max(Math.abs(a*z-b*x)/aspect,Math.abs(y*c-near*s));
      d=Math.max(d,near*c+y*s+span*lens);
    }
  }
  d*=1.012;
  return {position:[x*c*d,s*d,z*c*d],fov};
}

function at(item,square,y){
  const {x,z}=point(square);
  item.position.set(x,y,z);
  return item;
}

function contactShade(T){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d');
  const light=ctx.createRadialGradient(32,32,0,32,32,32);
  light.addColorStop(0,'#020718ee');light.addColorStop(.55,'#020718aa');light.addColorStop(1,'#02071800');
  ctx.fillStyle=light;ctx.fillRect(0,0,64,64);
  return new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false});
}

function markers(T,group){
  const tile=new T.PlaneGeometry(.98,.98).rotateX(-Math.PI/2);
  const ring=new T.RingGeometry(.385,.472,48).rotateX(-Math.PI/2);
  const dot=new T.CircleGeometry(.16,32).rotateX(-Math.PI/2);
  const material=(color,opacity=1,overlay=false)=>new T.MeshBasicMaterial({
    color,opacity,transparent:true,depthWrite:false,depthTest:!overlay,toneMapped:false,
  });
  const past=material(0xffbd3b,.55),focus=material(0xffc838),check=material(0xff1030,.93);
  const green=material(0x007f61),outline=material(0xe5fff6),path=material(0x00ab79,1,true),edge=material(0xf1fff6,1,true);
  // Stay readable on either side, even with another rank hiding the red tile.
  const badge=document.createElement('canvas');
  badge.width=badge.height=96;
  const ink=badge.getContext('2d');
  ink.fillStyle='#c71631';ink.strokeStyle='#ffffe7';ink.lineWidth=6;
  ink.arc(48,48,44,0,Math.PI*2);ink.fill();ink.stroke();
  ink.fillStyle='#fff';ink.textAlign='center';ink.font='bold 78px Arial';ink.fillText('!',48,76);
  const map=new T.CanvasTexture(badge);
  map.colorSpace=T.SRGBColorSpace;
  const alert=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false,toneMapped:false}));
  alert.scale.setScalar(.48);alert.renderOrder=55;
  const stamp=(shape,paint,square,scale=1)=>{
    const mesh=at(new T.Mesh(shape,paint),square,.012);
    mesh.scale.setScalar(scale);
    mesh.renderOrder=group.children.length+1;
    group.add(mesh);
  };
  const shaft=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const head=new T.CircleGeometry(1,3).rotateX(-Math.PI/2);
  function arrow({from,to}){
    const a=point(from),b=point(to);
    const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
    const marker=at(new T.Group(),from,.08);
    marker.rotation.y=Math.atan2(-dz,dx);
    for(const [paint,gap] of [[edge,.045],[path,0]]){
      const line=new T.Mesh(shaft,paint),tip=new T.Mesh(head,paint);
      const base=len-.41,tail=.14-gap;
      line.position.x=(base+tail)/2;line.scale.set(base-tail,1,.128+gap*2);
      tip.position.x=len-.33;tip.scale.set(.285+gap,1,.26+gap);
      line.renderOrder=tip.renderOrder=paint===edge?50:51;
      marker.add(line,tip);
    }
    group.add(marker);
  }
  return (game,{selected,last,arrow:suggestion,targets})=>{
    group.clear();
    if(last)for(const sq of [last.from,last.to])stamp(tile,past,sq);
    if(game.isCheck()){
      const king=game.board().flat().find(p=>p?.type==='k'&&p.color===game.turn());
      if(king){
        stamp(tile,check,king.square);
        group.add(at(alert,king.square,1.73));
      }
    }
    if(selected){
      stamp(ring,focus,selected);
      const seen=new Set();
      for(const move of targets??game.moves({square:selected,verbose:true})){
        if(seen.has(move.to))continue;
        seen.add(move.to);
        const shape=move.captured?ring:dot;
        stamp(shape,outline,move.to,move.captured?1.055:1.29);
        stamp(shape,green,move.to);
      }
    }
    if(suggestion?.from&&suggestion.to)arrow(suggestion);
  };
}

export async function createBoard3D(host,{tap,fail}){
  const T=await loadThree();
  const canvas=document.createElement('canvas');
  canvas.style.cssText='position:absolute;inset:0;display:block;width:100%;height:100%;touch-action:none;user-select:none;cursor:grab';
  canvas.setAttribute('aria-label','3D 棋盤。點棋再點落點，拖曳可轉動視角。');
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  const abort=new AbortController(), signal=abort.signal;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const controls=document.createElement('button');
  controls.type='button';
  controls.style.cssText='position:absolute;top:3px;right:3px;background:#0b162dec;color:#ffedbe;border:1px solid #f4d792aa;border-radius:20px;font-size:14px;padding:7px 12px;cursor:pointer;z-index:2';
  controls.hidden=true;
  host.append(canvas,controls);

  const camera=new T.PerspectiveCamera(17,1,.035,180);
  const stage=new T.Scene(),army=new T.Group(),marks=new T.Group();
  const updateMarks=markers(T,marks);
  const create=createPieces(T,true),decorate=createRegalia(T);
  const shade=contactShade(T),base=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const sun=new T.DirectionalLight(0xffecd3,2.25),rim=new T.DirectionalLight(0xffd99a,1.76);
  const fill=new T.DirectionalLight(0xaddaff,.96),portrait=new T.PointLight(0xffe1c4,0,7);
  sun.position.set(-4,8,3);rim.position.set(5,3,-6);fill.position.set(5,3,4);
  stage.add(new T.HemisphereLight(0xfff5eb,0xbcc9ff,1.38),sun,rim,fill,portrait);
  stage.add(createBoard(T),army,marks);
  const high=1.078;
  let side='w',angle=0,elevation=high,action,models=new Map(),placement='';
  let frame=0,idleTimer,interactive=false,drag,spells,shatter;
  const showControls=()=>{
    controls.hidden=!action?.frame.victim&&angle===0&&elevation===high;
    controls.textContent=action?.frame.victim?'略過動畫':'視角歸位';
  };
  function aim(){
    const view=arenaView(side,angle,elevation,camera.aspect);
    camera.fov=view.fov;
    camera.position.set(...view.position);
    camera.lookAt(0,0,0);
    camera.updateProjectionMatrix();
  }
  const goal=new T.PerspectiveCamera(),target=new T.Vector3();
  function direct({frame}){
    const shot=duelShot(frame,camera.aspect);
    const u=shot.exit;
    camera.position.set(...shot.position);
    camera.lookAt(...shot.look);
    camera.fov=shot.fov;
    portrait.position.copy(camera.position);portrait.position.y+=.55;
    portrait.intensity=1.28*(1-u);
    if(u>0){
      // Orbit outward from impact, keeping the combatants in view. A simple
      // lerp through the board would clip pieces when facing the black side.
      const view=arenaView(side,angle,elevation,camera.aspect);
      goal.position.set(...view.position);
      goal.lookAt(0,0,0);
      const near=camera.position.distanceTo(target.set(...shot.look));
      const far=goal.position.length();
      camera.quaternion.slerp(goal.quaternion,u);
      camera.position.set(0,0,near*Math.pow(far/near,u)).applyQuaternion(camera.quaternion).add(target.multiplyScalar(1-u));
      camera.fov+=(view.fov-camera.fov)*u;
    }
    camera.updateProjectionMatrix();
    for(const item of army.children){
      item.visible=item===frame.player||item===frame.player.userData.contact||u>.25;
    }
    if(frame.player!==models.get(frame.to))models.get(frame.to).visible=false;
  }
  function release(item){
    item?.children.find(m=>m.isSkinnedMesh)?.skeleton.dispose();
  }
  function finish(){
    if(!action)return;
    const old=action;
    action=null;
    try{
      old.finish();
      release(old.frame.victim);
      if(old.frame.player!==models.get(old.frame.to))release(old.frame.player);
      for(const item of army.children)item.visible=true;
      portrait.intensity=0;
      marks.visible=true;
      aim();showControls();
    }finally{old.resolve()}
  }
  function request(){
    if(!frame&&!signal.aborted&&!document.hidden)frame=requestAnimationFrame(draw);
  }
  function draw(now){
    frame=0;
    clearTimeout(idleTimer);
    if(signal.aborted||document.hidden)return;
    try{
      if(action){
        const delta=clamp((now-(action.last??now))/1000,0,.12);
        action.last=now;
        action.time+=delta*(action.frame.victim?1.45:2);
        if(reduce.matches||!action.tick(action.time))finish();
        else if(action.frame.victim)direct(action);
      }
      if(!action){
        for(const [sq,piece] of models)restPose(piece,reduce.matches?0:breath(sq,now/1000));
      }
      fitDetail(models,camera,canvas.height,action?.frame);
      renderer.render(stage,camera);
      if(action)request();
      else if(!reduce.matches)idleTimer=setTimeout(request,72);
    }catch(error){lost(error)}
  }
  function resize(){
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h||signal.aborted)return;
    camera.aspect=w/h;
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,1200/Math.max(w,h)));
    renderer.setSize(w,h,false);
    aim();request();
  }
  function place(p){
    const item=at(create(p.type,p.color),p.square,0);
    decorate(item,p.type,p.color);
    const contact=at(new T.Mesh(base,shade),p.square,.003);
    contact.scale.setScalar(p.type==='p'?.88:1.05);
    item.userData.contact=contact;
    return item;
  }
  function rebuild(game,motion){
    finish();
    const previous=models;
    const step=motion&&!reduce.matches&&!document.hidden&&motion.before?.split(' ')[0]===placement
      ?actionFor(motion,previous):null;
    models=new Map();
    army.clear();
    for(const p of game.board().flat()){
      if(!p)continue;
      const old=previous.get(p.square);
      const item=old?.name===p.color+p.type?old:place(p);
      if(old===item)previous.delete(p.square);
      item.userData.square=p.square;
      models.set(p.square,item);
      army.add(item,item.userData.contact);
    }
    if(step?.type&&models.has(step.to)){
      if(!shatter){shatter=createShatter(T);stage.add(shatter.group)}
      if(step.victim&&!spells){spells=createSpells(T);stage.add(spells.group)}
      for(const piece of previous.values())restPose(piece,0);
      action=enact(T,stage,shatter,step,models,spells);
      action.time=0;
      action.done=new Promise(resolve=>{action.resolve=resolve});
      marks.visible=false;
      showControls();
    }
    for(const item of previous.values()){
      if(item!==action?.frame.victim&&item!==action?.frame.player)release(item);
    }
  }
  function render(game,orientation,options={}){
    if(signal.aborted)return Promise.resolve();
    try{
      if(side!==orientation){finish();side=orientation;reset()}
      interactive=!!options.interactive;
      const position=game.fen().split(' ')[0];
      if(placement!==position){rebuild(game,options.motion);placement=position}
      updateMarks(game,options);
      request();
      return action?.done??Promise.resolve();
    }catch(error){lost(error);return Promise.resolve()}
  }
  function reset(){angle=0;elevation=high;aim();showControls();request()}
  function skip(){finish();request()}
  controls.addEventListener('click',()=>action?skip():reset(),{signal});

  const ray=new T.Raycaster(),floor=new T.Plane(new T.Vector3(0,1,0),0);
  function pick(event){
    if(!interactive||action)return;
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera({x:2*(event.clientX-rect.left)/rect.width-1,y:1-2*(event.clientY-rect.top)/rect.height},camera);
    const ground=ray.ray.intersectPlane(floor,new T.Vector3());
    if(!ground)return;
    const tile=squareAt(ground.x,ground.z);
    // A king's high crown may overlap a legal square on the rank behind
    // it. Preserve the centre of every floor tile as a reliable tap target.
    const center=tile&&point(tile);
    if(center&&Math.hypot(center.x-ground.x,center.z-ground.z)<.28){tap(tile);return}
    for(const hit of ray.intersectObjects(army.children,true)){
      let item=hit.object;
      while(item.parent&&item.parent!==army)item=item.parent;
      if(item.userData.square){tap(item.userData.square);return}
    }
    if(tile)tap(tile);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(action||!e.isPrimary||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle,elevation};
  },{signal});
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId||action)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<6)return;
    drag.moved=true;
    canvas.style.cursor='grabbing';
    angle=drag.angle-4*dx/host.clientWidth;
    elevation=clamp(drag.elevation+2*dy/host.clientHeight,.46,1.47);
    aim();showControls();request();
  },{signal});
  canvas.addEventListener('pointerup',e=>{
    if(drag?.id===e.pointerId&&!drag.moved)pick(e);
  },{signal});
  canvas.addEventListener('lostpointercapture',()=>{drag=null;canvas.style.cursor='grab'},{signal});
  const observer=new ResizeObserver(resize);
  observer.observe(host);
  resize();
  document.addEventListener('visibilitychange',()=>document.hidden?finish():request(),{signal});
  reduce.addEventListener('change',request,{signal});
  canvas.addEventListener('webglcontextlost',lost,{signal});
  function lost(error){
    if(signal.aborted)return;
    dispose();
    fail(error);
  }
  function dispose(){
    if(signal.aborted)return;
    abort.abort();
    observer.disconnect();
    clearTimeout(idleTimer);
    cancelAnimationFrame(frame);
    finish();
    for(const piece of models.values())release(piece);
    renderer.dispose();
    if(!renderer.getContext?.().isContextLost())renderer.forceContextLoss();
    canvas.remove();controls.remove();
  }
  return {render,skip,dispose};
}
