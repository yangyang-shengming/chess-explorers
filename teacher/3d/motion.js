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
  return {from,to,type,victim:previous.get(captured),castle};
}

// In local time the first 62% winds up and strikes. The remainder follows
// through to the centre of the square and restores the resting pose.
function pose(type,t,capture,length) {
  const u=clamp(t/impact,0,1), v=clamp((t-impact)/(1-impact),0,1);
  const swing=Math.sin(u*pi), settle=Math.sin(v*pi)*(1-v);
  const bounce=Math.sin(pi*t);
  const wind=Math.sin(Math.min(1,t/.23)*pi);
  const stride=smooth(clamp((u-.17)/.83,0,1));
  const hit=1-Math.min(.36/length,capture ? .2 : .06);
  const p={advance:hit*stride+(1-hit)*smooth(v),height:0,lean:0,yaw:0};
  switch (type) {
    case 'n':
      p.height=1.52* Math.sin(Math.PI*clamp((t-.04)/.68,0,1)) + .06*settle;
      p.lean=-.38*wind+.26*stride*(1-v)-.08*settle;
      break;
    case 'b':
      p.height=.48*bounce;
      p.lean=.23*swing-.09*settle;
      p.yaw=2*pi*smooth(t);
      break;
    case 'q':
      p.height=.78*bounce*bounce;
      p.yaw=pi*1.3*swing*.7-.43*settle;
      p.lean=.17*stride*(1-v);
      break;
    case 'r':
      p.advance=hit*u*u+(1-hit)*smooth(v);
      p.height=.08*swing+.14*settle;
      p.yaw=.29*swing;
      break;
    case 'k':
      p.height=.22*Math.abs(Math.sin(2*pi*t));
      p.lean=.1*Math.sin(2*pi*t);
      p.yaw=.25*swing-.1*settle;
      break;
    default:
      p.height=.34*swing+.1*settle;
      p.lean=-.23*wind+.32*stride*(1-v)-.07*settle;
      p.yaw=.31*swing;
  }
  return p;
}

export function enact(T,scene,shatter,action,models) {
  const {from,to,type,castle,victim}=action;
  const player=models.get(to);
  const a=point(from), b=point(to), dx=b.x-a.x, dz=b.z-a.z, length=Math.hypot(dx,dz);
  const start=player.quaternion.clone(),axis=new T.Vector3(dz/length,0,-dx/length);
  const direction=new T.Vector3(0,0,-1).applyQuaternion(start);
  const swivel=Math.atan2(direction.z*dx-direction.x*dz,direction.x*dx+direction.z*dz);
  const turn=new T.Quaternion();
  const rook=castle && models.get(castle.to);
  const rookStart=rook && point(castle.from),rookEnd=rook && point(castle.to);
  const duration=victim?1.24:type==='n'?1:.81;
  let shattered=false;
  if (victim) scene.add(victim);

  function move(piece,x,y,z) {
    piece.position.set(x,y,z);
    piece.userData.contact.position.set(x,.003,z);
  }
  function finish() {
    if (victim) scene.remove(victim);
    shatter.clear();
    player.quaternion.copy(start);
    move(player,b.x,0,b.z);
    player.userData.pose(1);
    if (rook) move(rook,rookEnd.x,0,rookEnd.z);
  }
  function tick(seconds) {
    const t=clamp(seconds/duration,0,1);
    const p=pose(type,t,!!victim,length);
    move(player,a.x+dx*p.advance,p.height,a.z+dz*p.advance);
    player.quaternion.copy(start).premultiply(turn.setFromAxisAngle(axis,p.lean));
    const face=type==='n' || type==='p' ? smooth(Math.min(1,t/.28,(1-t)/.32)) : 0;
    player.rotateY(p.yaw+swivel*face);
    player.userData.pose(t);
    if (rook) {
      const u=clamp((t-.2)/.8,0,1);
      move(rook,rookStart.x+(rookEnd.x-rookStart.x)*smooth(u),1.6*Math.sin(u*pi),rookEnd.z);
    }
    if (victim && t>=impact) {
      if (!shattered) {
        shatter.burst(victim,dx/length,dz/length);
        scene.remove(victim);
        shattered=true;
      }
      shatter.update(seconds-duration*impact);
    }
    return t<1 || (victim && seconds<duration*impact+1.35);
  }
  return {tick,finish};
}
