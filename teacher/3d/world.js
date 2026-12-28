import {createPieces,fitDetail} from './pieces.js?v=realm-2';
import {createBoard} from './board.js?v=realm-1';
import {createRegalia} from './regalia.js?v=realm-5.5';
import {breath,restPose} from './idle.js?v=realm-5';
import {createAttackOverlay} from './lines3d.js?v=realm-8';
import {createShatter} from './shatter.js?v=realm-4';
import {actionFor,enact,sprint,duelStart,pawnStrike} from './motion.js?v=realm-9';
import {clamp, eye, home, panorama, point, squareAt, step, walkHome} from './camera.js?v=realm-1';

import {createSpells} from './spells.js?v=realm-5';
import {duelShot,marchShot} from './cinema.js?v=realm-9';

function loadEngine() {
  // Use the same MIT-licensed Three.js build as the insect workshop.
  return new Promise((resolve,reject)=>{
    const script = document.createElement('script');
    script.src = new URL('../../vendor/three-r160.min.js?v=160',import.meta.url);
    script.onload = () => resolve(window.InsectShelfThree160?.T);
    script.onerror = reject;
    document.head.append(script);
  });
}

export async function createWorld(canvas, area, onPick, onWalk, onLost, onFilm) {
  const T = await loadEngine();
  const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true});
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(32,1,.035,300);
  const pieces = new T.Group(), marks = new T.Group();
  const make = createPieces(T, true);
  const decorate = createRegalia(T);
  let models = new Map(), shatter, spells, action, demo=false, overlay, inspecting=false;
  const portraitLight=new T.PointLight(0xffebcf,0,5);
  scene.add(portraitLight);
  scene.add(createBoard(T), pieces, marks);
  scene.add(new T.HemisphereLight(0xfff6ef, 0xb6b9ed, 1.43));
  const sun = new T.DirectionalLight(0xffead2,2.04);
  sun.position.set(-4.5,8,3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-6.5,right:6.5,top:6.5,bottom:-6.5,near:.1,far:21});
  sun.shadow.normalBias=.012;
  sun.shadow.bias=-.00027;
  const rim = new T.DirectionalLight(0xffd595,2.1);
  rim.position.set(5,2,-6);
  const fill = new T.DirectionalLight(0x98bcff,1.05);
  fill.position.set(6,2,2);
  scene.add(sun,rim,fill);

  // Soft contact occlusion under each base also grounds the pieces on low-end GPUs.
  const shadow = document.createElement('canvas');
  shadow.width=shadow.height=64;
  const ctx = shadow.getContext('2d'), grad = ctx.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,'#030617ef');
  grad.addColorStop(.58,'#03061799');
  grad.addColorStop(1,'#03061700');
  ctx.fillStyle=grad;
  ctx.fillRect(0,0,64,64);
  const shade = new T.MeshBasicMaterial({map:new T.CanvasTexture(shadow), transparent:true, depthWrite:false});
  const plane = new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const ring = new T.RingGeometry(.39,.455,48).rotateX(-Math.PI/2);
  const spot = new T.CircleGeometry(.145,32).rotateX(-Math.PI/2);
  // A static red tile stays visible outside the gold selection ring.
  const tile = document.createElement('canvas');
  tile.width=tile.height=128;
  const ink=tile.getContext('2d'), glow=ink.createRadialGradient(64,64,33,64,64,86);
  glow.addColorStop(0,'#8e0625');
  glow.addColorStop(.55,'#ff293e');
  glow.addColorStop(1,'#c2052b');
  ink.fillStyle=glow;
  ink.fillRect(0,0,128,128);
  ink.strokeStyle='#fff5d4';
  ink.lineWidth=5;
  ink.strokeRect(5,5,118,118);
  const warning=new T.CanvasTexture(tile);
  warning.colorSpace=T.SRGBColorSpace;
  const halo=new T.Mesh(plane,new T.MeshBasicMaterial({map:warning,toneMapped:false}));
  // A front-facing badge identifies the king even when the next rank hides its base.
  const badge=document.createElement('canvas');
  badge.width=badge.height=96;
  const paint=badge.getContext('2d');
  paint.arc(48,48,42,0,2*Math.PI);
  paint.fillStyle='#c11630';
  paint.fill();
  paint.strokeStyle='#fff4dc';
  paint.lineWidth=7;
  paint.stroke();
  paint.fillStyle='#fff';
  paint.font='bold 70px Arial, sans-serif';
  paint.textAlign='center';
  paint.fillText('!',48,73);
  const alertTexture=new T.CanvasTexture(badge);
  alertTexture.colorSpace=T.SRGBColorSpace;
  const alertIcon=new T.Sprite(new T.SpriteMaterial({map:alertTexture,depthWrite:false,toneMapped:false}));
  alertIcon.scale.setScalar(.44);
  const cross=document.createElement('canvas');
  cross.width=cross.height=96;
  const pen=cross.getContext('2d');
  pen.fillStyle='#c72536';
  pen.strokeStyle='#fff7df';
  pen.lineWidth=6;
  pen.beginPath(); pen.arc(48,48,43,0,Math.PI*2); pen.fill(); pen.stroke();
  pen.beginPath();
  pen.lineCap='round'; pen.lineWidth=10;
  pen.moveTo(32,32); pen.lineTo(64,64);
  pen.moveTo(64,32); pen.lineTo(32,64);
  pen.stroke();
  const noEntry=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(cross),depthTest:false,depthWrite:false,toneMapped:false}));
  noEntry.scale.setScalar(.44);
  noEntry.renderOrder=25;
  const gate=new T.Mesh(new T.RingGeometry(.29,.38,4).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x08a7cc,depthWrite:false}));
  const paints = {};
  for (const [key, color, opacity] of [['legal',0x13af94,1],['lit',0xffb51e,1],['marked',0x24dfb0,1],['last',0xffc05c,.45],['selected',0xffcc52,.95],['illegal',0xf12d42,1]]) {
    paints[key] = new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:false});
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const ray = new T.Raycaster(), floor = new T.Plane(new T.Vector3(0,1,0),0);
  let mode = 'orbit', orbit = home(), walk, width, height, current, layout, lookout;
  let frame=0, travel, jump, restTimer, lost=false;
  const sky = document.querySelector('.sky');
  const gaze = new T.Vector3(), goalLook = new T.Vector3();
  let placement='';
  const defaultOrbit=()=>demo==='n'?{angle:.32,elevation:.6,zoom:1}:home();
  const draw = () => {
    if (!frame && !lost && mode!=='flat' && !document.hidden) frame = requestAnimationFrame(render);
  };
  function resetPoses() {
    for (const model of models.values()) restPose(model,0);
  }
  reduce.addEventListener('change',()=>{ if (!action) resetPoses(); draw(); });
  document.addEventListener('visibilitychange',draw);
  const target = new T.PerspectiveCamera();
  function cameraPose() {
    const vertical = width<height && layout.height>layout.width*.8;
    const view = vertical ? {...orbit,angle:orbit.angle+.22,elevation:clamp(orbit.elevation+.28,.15,1.48)} : orbit;
    const p = mode==='walk' ? eye(walk,width/height) : panorama(view,layout,width,height);
    if (demo==='n' && mode==='orbit') {
      // Frame f3 to g5, while keeping the black king and rook in sight.
      const focus=[2,.42,-.38];
      p.position=p.position.map((coord,i)=>focus[i]+coord*.54);
      p.look=focus;
      p.offsetX=width/2-layout.left-layout.width/2;
      p.offsetY=height/2-layout.top-layout.height/2;
    }
    target.position.set(...p.position);
    target.lookAt(...p.look);
    return {...p, rotation:target.quaternion.clone()};
  }
  function fly(duration=0, crossing=false) {
    if (mode==='flat') return;
    const goal = cameraPose();
    document.body.classList.toggle('magnified',mode==='orbit' && (demo || orbit.zoom>1.11));
    travel = {
      start:performance.now(), duration:reduce.matches?0:duration, goal, crossing,
      pos:camera.position.clone(), rotation:camera.quaternion.clone(), fov:camera.fov,
      offsetX:camera.view?.offsetX || 0,offsetY:camera.view?.offsetY || 0,
    };
    draw();
  }
  function direct(frame) {
    const {victim,player,t}=frame;
    const shot=victim?duelShot(frame,width/height):marchShot(frame,width/height);
    const exit=shot.exit;
    camera.position.set(...shot.position);
    camera.lookAt(...shot.look);
    portraitLight.position.copy(camera.position);
    portraitLight.position.y+=.48;
    portraitLight.intensity=(victim && shot.subject?1.28:.48)*(1-exit);
    camera.fov=shot.fov;
    if (exit>0) {
      // Swing around the action when returning to the teacher's camera.
      // A straight line from the opposite side cuts through the pieces.
      const goal=cameraPose();
      const near=camera.position.distanceTo(gaze.set(...shot.look));
      const far=camera.position.set(...goal.position).distanceTo(goalLook.set(...goal.look));
      camera.quaternion.slerp(goal.rotation,exit);
      camera.position.set(0,0,near*Math.pow(far/near,exit)).applyQuaternion(camera.quaternion)
        .add(gaze.lerp(goalLook,exit));
      camera.fov+=(goal.fov-shot.fov)*exit;
      camera.setViewOffset(width,height,goal.offsetX*exit,goal.offsetY*exit,width,height);
    } else camera.setViewOffset(width,height,0,0,width,height);
    marks.visible=!victim || t>.86;
    gate.visible=!frame.sprint;
    // Keep a clear sightline in a crowded position. During a march, only
    // hide the pieces between the tracking camera and the pawn.
    // In the overhead shot, show why the pawn must strike around its shield.
    const guarded=victim && frame.type==='p' && t>=duelStart && t<pawnStrike && frame.from[0]+frame.to[1];
    for (const child of pieces.children) {
      const inFront=!victim && (child.position.x-frame.a.x)*(shot.position[0]-frame.a.x)>0
        && Math.abs(child.position.z-player.position.z)<1.6;
      child.visible=child===player || child===player.userData.contact || child.userData.square===guarded ||
        (victim ? t>.86 : !inFront || exit>.58);
    }
    if (player!==models.get(frame.to)) models.get(frame.to).visible=false;
    player.visible=!shot.subject || shot.subject===player;
    if (victim) victim.visible=!shot.subject || shot.subject===victim;
    onFilm(frame,action.paused);
  }
  function render(now) {
    frame=0;
    clearTimeout(restTimer);
    if (mode==='flat' || lost || document.hidden) return;
    if (travel) {
      const {start,duration,goal,pos,rotation,fov,offsetX,offsetY,crossing} = travel;
      const t=duration?clamp((now-start)/duration,0,1):1;
      const u=t*t*(3-2*t);
      const mix=(a,b)=>a+(b-a)*u;
      camera.position.copy(pos).lerp(new T.Vector3(...goal.position),u);
      camera.quaternion.copy(rotation).slerp(goal.rotation,u);
      if (crossing && t<1) {
        // Swing about the point in view. A straight dolly with a half-turn
        // looks away from the board when approaching the white back rank.
        const entering=mode==='walk';
        const d0=entering?pos.length():1;
        const d1=entering?1:Math.hypot(...goal.position);
        const startAim=pos.clone().add(new T.Vector3(0,0,-d0).applyQuaternion(rotation));
        const aim=startAim.lerp(new T.Vector3(...goal.look),u);
        const radius=d0*Math.pow(d1/d0,u);
        camera.position.copy(aim).add(new T.Vector3(0,0,radius).applyQuaternion(camera.quaternion));
        camera.position.y+=Math.sin(u*Math.PI)*2.1;
        camera.lookAt(aim);
      }
      camera.fov=mix(fov,goal.fov);
      camera.setViewOffset(width,height,mix(offsetX,goal.offsetX),mix(offsetY,goal.offsetY),width,height);
      const depth=mode==='walk'?1:0;
      const parallax=crossing?(depth?u:1-u):depth;
      camera.getWorldDirection(gaze);
      sky.style.setProperty('--zoom',1+.17*parallax);
      sky.style.setProperty('--x',(-gaze.x*8*parallax)+'%');
      sky.style.setProperty('--y',(gaze.y*7*parallax)+'%');
      if (t===1) travel=null;
    }
    if (action) {
      if (!action.paused) {
        // A slow GPU may spend the first frame compiling shaders. Don't lose the close-up.
        action.elapsed+=Math.min(.095,Math.max(0,(now-(action.last??now))/1000));
        action.last=now;
      }
      if (reduce.matches || !action.tick(action.elapsed)) finishAction();
      else if (action.film) direct(action.frame);
      renderer.shadowMap.needsUpdate=true;
    }
    if (jump) {
      const {piece,from,to,start}=jump;
      const foot=piece.name[1]==='p';
      const dash=foot && Math.abs(to.z-from.z)===2;
      const t=clamp((now-start)/(dash?690:foot?460:310),0,1);
      const beat=dash?sprint(t).advance:t*t*(3-2*t);
      piece.position.set(from.x+(to.x-from.x)*beat, foot?0:.32*Math.sin(t*Math.PI),from.z+(to.z-from.z)*beat);
      piece.userData.contact.position.set(piece.position.x,.003,piece.position.z);
      renderer.shadowMap.needsUpdate=true;
      if (t===1) jump=null;
    }
    if (!action && !reduce.matches) {
      for (const [square,piece] of models) {
        if (piece.visible && piece!==jump?.piece) restPose(piece,breath(square,now/1000));
      }
    }
    fitDetail(models,camera,canvas.height,action?.frame);
    renderer.render(scene,camera);
    if (travel || jump || (action && !action.paused)) draw();
    // Idle poses only need a modest refresh rate and no shadow map rebuild.
    else if (!reduce.matches && !action) restTimer=setTimeout(draw,48);
  }
  function resize() {
    if (mode==='flat') return;
    const a=area.getBoundingClientRect(), c=canvas.getBoundingClientRect();
    const next={left:a.left-c.left, top:a.top-c.top, width:a.width, height:a.height};
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    if (width!==canvas.clientWidth || height!==canvas.clientHeight) {
      width=canvas.clientWidth;
      height=canvas.clientHeight;
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.8,Math.sqrt(3500000/(width*height))));
      renderer.setSize(width,height,false);
    } else if (Object.keys(next).every(k=>next[k]===layout[k])) return;
    layout=next;
    fly();
  }
  function at(node,square,y=0) {
    const {x,z} = point(square);
    node.position.set(x,y,z);
    return node;
  }
  function showPieces() {
    const hidden = mode==='walk' && walk.square;
    alertIcon.visible=mode==='orbit';
    for (const child of pieces.children) child.visible = child.userData.square!==hidden;
    renderer.shadowMap.needsUpdate=true;
    if (mode==='walk') onWalk(walk);
  }
  // All the skinned parts of a pawn share one skeleton. Only its bone
  // texture is per instance. Materials and geometry remain in the catalog.
  function releaseRig(piece) {
    piece?.children.find(child=>child.isSkinnedMesh)?.skeleton.dispose();
  }
  function finishAction() {
    const film=action?.film;
    if (action) {
      const {player,victim,to}=action.frame;
      action.finish();
      releaseRig(victim);
      if (player!==models.get(to)) releaseRig(player);
    }
    action=null;
    if (film) {
      portraitLight.intensity=0;
      marks.visible=true;
      gate.visible=true;
      showPieces();
      onFilm(null);
      if (layout && mode==='orbit') {
        const p=cameraPose();
        camera.position.set(...p.position);
        camera.quaternion.copy(p.rotation);
        camera.fov=p.fov;
        camera.setViewOffset(width,height,p.offsetX,p.offsetY,width,height);
        travel=null;
      }
    }
    if (jump) {
      jump.piece.position.set(jump.to.x,0,jump.to.z);
      jump.piece.userData.contact.position.set(jump.to.x,.003,jump.to.z);
      jump=null;
    }
  }
  function update(model,lights,animate=false,viewpoint,magic=false,showDemo=false,{map,lens,passed}={}) {
    current=model;
    lookout=viewpoint;
    inspecting=!!lens;
    if (inspecting && (action || jump)) finishAction();
    if (map && !overlay) {
      overlay=createAttackOverlay(T);
      scene.add(overlay.group);
    }
    overlay?.update(map ?? null);
    if (demo!==showDemo) {
      demo=showDemo;
      orbit=defaultOrbit();
      if (layout) fly();
    }
    const next=model.chess.fen().split(' ')[0]+(magic?'*':'');
    if (placement!==next) {
      finishAction();
      resetPoses();
      const moving=animate && !reduce.matches && mode==='orbit' && model.lastMove;
      const attack=moving && magic && actionFor(moving,models);
      const previous=models;
      placement=next;
      pieces.clear();
      models=new Map();
      for (const p of model.chess.board().flat().filter(Boolean)) {
        const held=previous.get(p.square);
        if (held?.name===p.color+p.type && !!held.userData.pose===magic) {
          previous.delete(p.square);
          models.set(p.square,held);
          pieces.add(held,held.userData.contact);
          continue;
        }
        const piece = at(make(p.type,p.color),p.square);
        if (magic) decorate(piece,p.type,p.color);
        if (p.type==='n' && !magic) piece.rotation.y+=1.13;
        piece.userData.square=p.square;
        const contact=at(new T.Mesh(plane,shade),p.square,.003);
        contact.scale.setScalar(p.type==='p' ? .86 : 1.06);
        contact.userData.square=p.square;
        contact.raycast=()=>{};
        piece.userData.contact=contact;
        models.set(p.square,piece);
        pieces.add(piece,contact);
        if (moving && !magic && p.square===moving.to) {
          jump={piece,from:point(model.lastMove.from),to:point(p.square),start:performance.now()};
        }
      }
      if (attack?.type && models.has(attack.to)) {
        if (!shatter) {
          shatter=createShatter(T);
          scene.add(shatter.group);
        }
        if (attack.victim && !spells) {
          spells=createSpells(T);
          scene.add(spells.group);
        }
        action=enact(T,scene,shatter,attack,models,spells,{demo:!!showDemo});
        action.film=!!attack.victim || attack.type==='p';
        action.elapsed=0;
        action.paused=false;
        if (action.film) {travel=null;onFilm(action.frame,false);}
      }
      for (const old of previous.values()) {
        if (old!==action?.frame.victim && old!==action?.frame.player) releaseRig(old);
      }
    }
    marks.clear();
    const danger=model.visibleDanger;
    if (danger) marks.add(at(halo,danger.king,.002),at(alertIcon,danger.king,1.93));
    if (passed) marks.add(at(gate,passed,.013));
    for (const [square,key] of lights) {
      if (square===danger?.king && key==='last') continue;
      if (key==='illegal') {
        const target=model.chess.get(square);
        const height=!target ? .12 : target.type==='p' ? .97 : 1.42;
        marks.add(at(noEntry,square,height));
      }
      const shape = key==='last'?plane:key==='legal'&&!model.chess.get(square)?spot:ring;
      marks.add(at(new T.Mesh(shape,paints[key]),square,.009));
    }
    showPieces();
    draw();
  }
  function relocate(square,walking=false) {
    if (!square || mode!=='walk') return;
    walk.shift=0;
    if (!walking && current.chess.get(square)) walk=walkHome(current.chess,square);
    walk.square=square;
    showPieces();
    fly(285);
  }
  function change(next, reset=false) {
    finishAction();
    const before=mode;
    mode=next;
    if (reset) orbit=defaultOrbit();
    if (mode==='flat') return;
    if (mode==='walk' && (reset || !walk || before!=='walk')) {
      walk=walkHome(current.chess,current.selected,lookout);
    }
    resize();
    showPieces();
    const crossing=before!=='flat' && before!==mode && camera.position.length()>0;
    fly(before==='flat'?0:crossing?1150:380,crossing);
  }
  function zoom(by) {
    if (action?.film || mode!=='orbit') return;
    orbit.zoom=clamp(orbit.zoom*by,.67,1.85);
    fly();
  }
  function pick(x,y) {
    if (action) return;
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera({x:(x-rect.left)/width*2-1,y:1-(y-rect.top)/height*2},camera);
    let piece;
    for (const hit of ray.intersectObjects(pieces.children,true)) {
      let root=hit.object;
      while (root.parent && root.parent!==pieces) root=root.parent;
      if (root.visible && root.userData.square) {piece=root;break;}
    }
    const ground=ray.ray.intersectPlane(floor,new T.Vector3());
    const square=piece?.userData.square || (ground && squareAt(ground.x,ground.z));
    if (!square) return;
    if (mode==='walk' && !inspecting) relocate(square); else onPick(square);
  }
  const pointers=new Map();
  let dragged=false;
  function span() {
    const [a,b]=[...pointers.values()];
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
  }
  canvas.addEventListener('pointerdown',e=>{
    if (action?.film || e.button!==0) return;
    if (!pointers.size) dragged=false;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if (pointers.size>1) dragged=true;
  });
  canvas.addEventListener('pointermove',e=>{
    const p=pointers.get(e.pointerId);
    if (!p) return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    if (!dragged && Math.hypot(dx,dy)<5) return;
    dragged=true;
    const oldSpan=pointers.size===2 && span();
    p.x=e.clientX;
    p.y=e.clientY;
    if (oldSpan) return zoom(span()/oldSpan);
    if (mode==='orbit') {
      orbit.angle-=dx*5/Math.min(width,1000);
      orbit.elevation=clamp(orbit.elevation+dy*.006,.12,1.48);
    } else {
      walk.bearing-=dx*.006;
      walk.pitch=clamp(walk.pitch+dy*.005,-1.36,.68);
      onWalk(walk);
    }
    fly();
  });
  canvas.addEventListener('pointerup',e=>{
    if (pointers.delete(e.pointerId) && !dragged) pick(e.clientX,e.clientY);
  });
  canvas.addEventListener('lostpointercapture',e=>pointers.delete(e.pointerId));
  canvas.addEventListener('wheel',e=>{
    if (mode!=='orbit'||e.ctrlKey) return;
    e.preventDefault();
    zoom(Math.exp(-clamp(e.deltaY,-130,130)*.0011));
  },{passive:false});
  canvas.addEventListener('webglcontextlost',()=>{
    lost=true;
    clearTimeout(restTimer);
    observer.disconnect();
    document.removeEventListener('visibilitychange',draw);
    onLost();
  },{once:true});
  const observer=new ResizeObserver(resize);
  observer.observe(area);
  observer.observe(canvas);
  resize();
  function pause() {
    if (!action?.film) return;
    action.paused=!action.paused;
    action.last=undefined;
    onFilm(action.frame,action.paused);
    draw();
  }
  const cameraState=()=>({orbit:{...orbit},walk:walk && {...walk}});
  function restoreCamera(state) {
    orbit=state.orbit;
    if (state.walk) walk=state.walk;
    showPieces();
    if (layout) fly();
  }
  return {update,change,zoom,relocate,pause,cameraState,restoreCamera,
    skip(){finishAction();draw()},step:dir=>relocate(step(walk,dir),true)};
}
