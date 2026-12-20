import {clamp,point} from './camera.js?v=realm-1';

export const impact = .62;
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
const contact={p:.65,n:.56,k:.79};

// The planted boot stays on one world coordinate for the whole step.
// Two half steps at either end let both feet start and finish together.
export function march(t,squares) {
  const last=squares*4;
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

function pose(type,t,length,capture) {
  const p={advance:0,height:0,lean:0,yaw:0,phase:0};
  if (!capture) {
    if (type==='p') return {...p,...march(clamp((t-.12)/.76,0,1),Math.round(length))};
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
    p.lean=-.14*wind+.23*thrust;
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

export function enact(T,scene,shatter,action,models,spells) {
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
  const duration=victim ? 4.5 : type==='p' ? 1.24*length : type==='n' ? 1 : .81;
  const frame={a,b,from,to,target,type,player,victim,t:0,length};
  let shattered=false;
  if (victim) {
    scene.add(victim);
    victim.rotation.y=Math.atan2(dx,dz);
    spells?.start(type,player.name[0],a,target);
  }
  function move(piece,x,y,z) {
    piece.position.set(x,y,z);
    piece.userData.contact.position.set(x,.003,z);
  }
  function finish() {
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
    const t=frame.t=clamp(seconds/duration,0,1);
    const p=pose(type,t,length,!!victim);
    const divert=victim?ramp(t,.66,.96):1;
    move(player,a.x+dx*p.advance+(b.x-target.x)*divert,p.height,a.z+dz*p.advance+(b.z-target.z)*divert);
    if (promoting) destination.userData.contact.position.copy(player.userData.contact.position);
    const face=victim?1-ramp(t,.8,1):smooth(Math.min(1,t/.19,(1-t)/.21));
    player.quaternion.copy(start).slerp(facing,face).premultiply(turn.setFromAxisAngle(axis,p.lean));
    player.rotateY(p.yaw);
    player.userData.pose(type==='p' && !victim?0:t);
    player.userData.stride?.(p.phase,p.gait);
    if (rook) {
      const u=clamp((t-.2)/.8,0,1);
      move(rook,rookStart.x+(rookEnd.x-rookStart.x)*smooth(u),1.6*Math.sin(u*pi),rookEnd.z);
    }
    if (victim) {
      spells?.tick(t);
      if (t>=impact) {
        if (!shattered) {
          shatter.burst(victim,dx/length,dz/length);
          scene.remove(victim);
          shattered=true;
        }
        shatter.update((t-impact)*4);
      }
    }
    return t<1;
  }
  return {tick,finish,duration,frame};
}
