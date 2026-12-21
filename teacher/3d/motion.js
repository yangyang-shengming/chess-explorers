import {clamp,point} from './camera.js?v=realm-1';

// Cue points on the shared choreography, independent of playback speed.
export const duelStart = .28, pawnStrike = .46, impact = .62;
const smooth = x => x*x*(3-2*x);
const pi = Math.PI;

// Detect captures from the previous position, including en passant where
// the victim is beside the attacker rather than on its destination.
export function actionFor({from,to},previous) {
  const actor=previous.get(from), type=actor?.name[1];
  let captured=to, castle;
  if (type==='p' && from[0]!==to[0] && !previous.has(to)) captured=to[0]+from[1];
  if (type==='k' && Math.abs(point(from).x-point(to).x)===2) {
    const short=to[0]==='g';
    castle={from:(short?'h':'a')+to[1],to:(short?'f':'d')+to[1]};
  }
  return {from,to,type,actor,victim:previous.get(captured),castle};
}

const ramp=(t,a,b)=>smooth(clamp((t-a)/(b-a),0,1));
const contact={p:.70,n:.56,k:.79};

// The planted boot stays on one world coordinate for the whole step.
// Two half steps at either end let both feet start and finish together.
export function march(t,squares=1) {
  if (squares===2) return sprint(t);
  const last=4;
  const steps=clamp(t,0,1)*(last+1);
  const planted=Math.min(last,Math.floor(steps));
  const u=steps-planted, side=planted%2 ? -1 : 1;
  const start=planted===0 ? 0 : -1, end=planted===last ? 0 : 1;
  const offset=start+(end-start)*smooth(u);
  return {
    advance:(planted+offset*.5)/last,
    gait:{reach:side*offset,lift:side*Math.sin(pi*u)**2}
  };
}

// Six fast footfalls. Integrate one acceleration / cruise / brake curve
// across both squares. Unlike walking, the hips never slow at a footfall.
export function sprint(t) {
  t=clamp(t,0,1);
  const edge=Math.min(t,1-t);
  const half=edge<.2 ? edge*edge/.32 : (edge-.1)/.8;
  const advance=t<=.5 ? half : 1-half;
  const at=advance*6;
  const plant=Math.round(at), side=plant%2 ? -1 : 1;
  const u=plant===0 ? 2*at : plant===6 ? 2*at-11 : at-plant+.5;
  const old=Math.max(0,plant-1), next=Math.min(6,plant+1);
  const swing=old+(next-old)*smooth(u);
  const lift=Math.sin(pi*u)**2;
  const run=ramp(edge,0,.16);
  return {advance,gait:{
    run, side, lift:side*lift, progress:u,
    // Offsets from the hips, in thousandths of one square.
    stanceZ:(at-plant)*1000/3, swingZ:(at-swing)*1000/3,
    reach:side*(swing-plant),
  }};
}

function pose(type,t,length,capture) {
  const p={advance:0,height:0,lean:0,yaw:0,phase:0};
  if (!capture) {
    if (type==='p') {
      const u=clamp((t-.12)/.76,0,1);
      return {...p,...march(u,length)};
    }
    p.advance=smooth(t);
    const arc=Math.sin(t*pi);
    if (type==='n') {p.height=1.52*arc;p.lean=-.24*Math.sin(t*2*pi);}
    if (type==='b') {p.height=.26*arc;p.yaw=pi*2*smooth(t);}
    if (type==='q') {p.height=.45*arc;p.yaw=.52*arc;}
    if (type==='k') p.lean=.04*Math.sin(t*2*pi);
    return p;
  }
  const launch=ramp(t,.45,impact), follow=ramp(t,.69,.96);
  const strike=contact[type]===undefined?0:Math.max(0,1-contact[type]/length);
  p.advance=strike*launch+(1-strike)*follow;
  const wind=Math.sin(pi*ramp(t,.27,.51));
  const thrust=Math.sin(pi*ramp(t,.45,.79));
  if (type==='p') {
    p.phase=(launch+follow)%1;
    // Lean from the hips rather than tipping the whole pawn off its feet.
  } else if (type==='n') {
    p.height=1.19*Math.sin(pi*ramp(t,.44,.65))+.12*Math.sin(pi*follow);
    p.lean=-.29*wind+.28*thrust;
  } else if (type==='r') {
    p.advance-=.09*Math.sin(pi*ramp(t,.47,.66))/length;
    p.lean=-.09*thrust;
  } else if (type==='q') {
    p.height=.25*Math.sin(pi*ramp(t,.28,.95));
    p.yaw=-.23*wind+.14*thrust;
  } else if (type==='b') {
    p.yaw=.23*wind;
    p.lean=-.09*wind+.11*thrust;
  } else p.lean=-.13*wind+.17*thrust;
  return p;
}

export function enact(T,scene,shatter,action,models,spells,{demo=false}={}) {
  const {from,to,type,actor,castle,victim}=action;
  const destination=models.get(to);
  const promoting=actor && destination.name[1]!==type;
  const player=promoting?actor:destination;
  if (promoting) {destination.visible=false;scene.add(player);}
  const a=point(from), b=point(to);
  const target=victim?{x:victim.position.x,z:victim.position.z}:b;
  const dx=target.x-a.x, dz=target.z-a.z, length=Math.hypot(dx,dz);
  const start=player.quaternion.clone(),axis=new T.Vector3(dz/length,0,-dx/length);
  const facing=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(-dx,-dz));
  const turn=new T.Quaternion();
  const rook=castle && models.get(castle.to);
  const rookStart=rook && point(castle.from),rookEnd=rook && point(castle.to);
  const pawn=type==='p', dash=pawn && !victim && length===2;
  const enPassant=!!victim && pawn && target.z!==b.z;
  const flank=pawn && victim ? ((b.x-a.x)*(player.name[0]==='w'?1:-1)>0?'右':'左') : null;
  // Keep the reverse shots for demonstrations. Actual captures start at
  // the guard / wind-up, with the same choreography through landing.
  const intro=victim && demo ? .6 : 0;
  const duration=victim ? intro+2.4 : dash ? 1.68 : pawn ? 1.24 : type==='n' ? 1 : .81;
  function phase(seconds) {
    if (!victim) return seconds/duration;
    if (seconds<intro) return duelStart*seconds/intro;
    return duelStart+(1-duelStart)*(seconds-intro)/(duration-intro);
  }
  const frame={a,b,from,to,target,type,player,victim,t:phase(0),played:0,length,sprint:dash,progress:0,enPassant,flank};
  let passed;
  if (dash) {
    passed=new T.Mesh(new T.RingGeometry(.29,.38,4).rotateX(-pi/2),
      new T.MeshBasicMaterial({color:0x08bede,transparent:true,opacity:0,depthWrite:false}));
    passed.position.set(a.x,.016,(a.z+b.z)*.5);
    scene.add(passed);
  }
  let shattered=false;
  if (victim) {
    scene.add(victim);
    victim.rotation.y=Math.atan2(dx,dz);
    spells?.start(type,player.name[0],a,target,b);
  }
  function move(piece,x,y,z) {
    piece.position.set(x,y,z);
    piece.userData.contact.position.set(x,.003,z);
  }
  function finish() {
    if (passed) {
      scene.remove(passed);
      passed.geometry.dispose();
      passed.material.dispose();
    }
    if (victim) scene.remove(victim);
    if (promoting) {scene.remove(player);destination.visible=true;}
    spells?.clear();
    shatter.clear();
    player.quaternion.copy(start);
    move(player,b.x,0,b.z);
    move(destination,b.x,0,b.z);
    player.userData.pose(1);
    player.userData.stride?.(0);
    if (rook) move(rook,rookEnd.x,0,rookEnd.z);
  }
  function tick(seconds) {
    seconds=clamp(seconds,0,duration);
    frame.played=seconds/duration;
    const t=frame.t=seconds===duration?1:phase(seconds);
    const p=pose(type,t,length,!!victim);
    if (passed) passed.material.opacity=ramp(t,.16,.28)*(1-ramp(t,.89,1));
    // En passant still travels diagonally to the passed square. Turn to
    // intercept the adjacent pawn without ever moving sideways onto it.
    if (enPassant) p.advance=.44*ramp(t,.45,impact)+.56*ramp(t,.69,.96);
    frame.progress=p.advance;
    move(player,a.x+(b.x-a.x)*p.advance,p.height,a.z+(b.z-a.z)*p.advance);
    if (promoting) destination.userData.contact.position.copy(player.userData.contact.position);
    let face=victim?1-ramp(t,.8,1):smooth(Math.min(1,t/.19,(1-t)/.21));
    if (pawn && victim) {
      // Face forward and bring the shield to centre before pivoting
      // toward the selected diagonal. Preserve the opening eye contact.
      face*=1-ramp(t,.28,.36)+ramp(t,.43,.56);
      if (enPassant) {
        const intercept=Math.min(.44,p.advance);
        facing.setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(-dx*(1-intercept),(b.z-a.z)*intercept));
      }
    }
    player.quaternion.copy(start).slerp(facing,face).premultiply(turn.setFromAxisAngle(axis,p.lean));
    player.rotateY(p.yaw);
    player.userData.pose(type==='p' && !victim?0:t);
    player.userData.stride?.(p.phase,p.gait);
    if (rook) {
      const u=clamp((t-.2)/.8,0,1);
      move(rook,rookStart.x+(rookEnd.x-rookStart.x)*smooth(u),1.6*Math.sin(u*pi),rookEnd.z);
    }
    if (victim) {
      spells?.tick(t,player);
      if (t>=impact) {
        if (!shattered) {
          shatter.burst(victim,dx/length,dz/length);
          scene.remove(victim);
          shattered=true;
        }
        shatter.update((t-impact)*4);
      }
    }
    return seconds<duration;
  }
  return {tick,finish,duration,frame};
}
