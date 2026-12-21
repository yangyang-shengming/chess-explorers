import {clamp} from './camera.js?v=realm-1';
import {duelStart,pawnStrike} from './motion.js?v=realm-9';

const mix=(a,b,u)=>a+(b-a)*u;
function step(t,a,b) {
  const u=clamp((t-a)/(b-a),0,1);
  return u*u*(3-2*u);
}

// First reverse shot, then the attacker's view. Use a dolly along the eye
// line, not a focal-length change through intervening pieces.
export function duelShot(frame,aspect) {
  const {a,target:b,t,length,player,victim,type}=frame;
  const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length;
  const portrait=Math.min(1,aspect/.95);
  if (t<duelStart) {
    const cut=duelStart/2;
    const reverse=t<cut, subject=reverse?player:victim;
    const origin=reverse?a:b;
    const direction=reverse?1:-1;
    const u=step(reverse?t:t-cut,0,cut);
    const eyes=subject.userData.eyeHeight??.75;
    const depth=subject.userData.eyeDepth??.22;
    // A shorter camera move keeps the quick eye-level cuts readable.
    const distance=mix(.83,.68,u)/portrait;
    const sceneHeight=eyes+mix(-.035,.005,u);
    return {
      subject, position:[origin.x+dx*direction*(depth+distance),sceneHeight,origin.z+dz*direction*(depth+distance)],
      look:[origin.x+dx*direction*depth,eyes-.016,origin.z+dz*direction*depth],
      fov:reverse?40:38, exit:0,
    };
  }
  if (type==='p' && t<pawnStrike) {
    // Read the diagonal from behind the pawn before cutting to the
    // weapon side. Black's left and right are reversed in world space.
    const back=player.name[0]==='w'?1:-1;
    const x=mix(a.x,frame.b.x,.5), z=mix(a.z,frame.b.z,.48);
    const scale=mix(1.08,1,step(t,duelStart,pawnStrike))/portrait;
    return {
      position:[x, .38+2.62*scale, z+back*1.64*scale],
      look:[x,.38,z],fov:44,exit:0,
    };
  }

  // Preserve the pawn's screen direction across the camera cut. A
  // right-hand capture should still go to the right in the profile shot.
  const rise=step(t,.28,.48), recoil=step(t,.61,.69), settle=step(t,.67,.87);
  const melee='pnk'.includes(type);
  const pan=melee ? .52 : .49+.23*step(t,.49,.655);
  const aimX=mix(player.position.x,b.x,pan), aimZ=mix(player.position.z,b.z,pan);
  const distance=Math.hypot(b.x-player.position.x,b.z-player.position.z);
  // Allow for wing tips and raised weapons even in a close melee.
  const clearance={n:4.65,k:3.85,b:4.7,q:3.85,r:3.45,p:2.9}[type];
  const track=mix(Math.max(clearance,(distance+1.65)/(.58*aspect)),3.65/portrait,settle);
  const yaw=mix(-.44,.21,rise)+.32*settle;
  const shake=t<.62?0:.052*Math.sin((t-.62)*155)*Math.exp(-27*(t-.62));
  const radius=track*(1+.08*recoil-.045*rise);
  const flank=(frame.flank==='左'?-1:1)*Math.cos(yaw);
  const offX=Math.sin(yaw)*dx-flank*dz,offZ=Math.sin(yaw)*dz+flank*dx;
  const lift=step(t,.35,.51)*(1-step(t,.55,.655));
  const aimY=mix({n:1+.32*lift,k:1.02,b:1.1,q:.96,r:.84,p:.7}[type],.59,settle);
  return {
    position:[aimX+offX*radius,aimY+radius*(.065+.11*rise+.34*settle)+shake,aimZ+offZ*radius],
    look:[aimX,aimY+shake*.45,aimZ], fov:43,exit:step(t,.81,1),
  };
}

// A low travelling camera keeps the pawn's feet and the next rank in frame.
export function marchShot(frame,aspect) {
  const {a,b,t,player,sprint}=frame;
  const dz=Math.sign(b.z-a.z);
  const x=player.position.x,z=player.position.z;
  const speed=sprint ? step(t,.09,.3)*(1-step(t,.7,.91)) : 0;
  const distance=(2.65+.12*speed)/Math.min(1,aspect/.88);
  const lead=-dz*.19*speed;
  return {
    position:[x+dz*distance*.94,.5+(.2-.08*speed)*distance,z+dz*distance*.34+lead],
    look:[x,.45,z+dz*.2+lead], fov:38, exit:1-step(t,0,.12)+step(t,.88,1),
  };
}
