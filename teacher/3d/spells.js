// Coordinates in a duel are local to the attacker's starting square.
// +X leads to the opponent, Y is height, -Z is the sword hand.
const { PI, sin, cos } = Math;
const tau = 2 * PI, gold = 0xffb632, sun = 0xffefad, flame = 0xff5012;
const clamp = x => Math.max(0, Math.min(1, x));
function ease(a, b, t) {
  const x = clamp((t-a)/(b-a));
  return x*x*(3-2*x);
}

// One draw for arcs, sigils, beams and sparks. The segments live in 3D and
// keep their luminous edge when viewed from either side of a moving camera.
function lightBrush(T) {
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0],3));
  geometry.setIndex([0,1,2, 0,2,3]);
  const capacity = 1024;
  for (const name of ['aStart','aEnd','aColor']) {
    const data = new T.InstancedBufferAttribute(new Float32Array(capacity * 4),4);
    geometry.setAttribute(name, data.setUsage(T.DynamicDrawUsage));
  }
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `
      attribute vec4 aStart, aEnd, aColor;
      varying vec2 point;
      varying vec4 tint;
      varying float flare;
      void main() {
        point = position.xy;
        tint = aColor;
        flare = aStart.w < 0. ? aEnd.w : 0.;
        vec4 a = modelViewMatrix * vec4(aStart.xyz,1.);
        if (flare > .5) {
          a.xy -= point * aStart.w;
        } else {
          vec4 b = modelViewMatrix * vec4(aEnd.xyz,1.);
          vec2 delta = b.xy * a.z - a.xy * b.z;
          vec2 dir = length(delta) > .0001 ? normalize(delta) : vec2(1.,0.);
          float u = .5 + .5 * point.y;
          float width = mix(aStart.w,aEnd.w,u);
          a = mix(a,b,u);
          a.xy += width * (vec2(dir.y,-dir.x) * point.x - .10 * dir * point.y);
        }
        gl_Position = projectionMatrix * a;
      }`,
    fragmentShader: `
      varying vec2 point;
      varying vec4 tint;
      varying float flare;
      void main() {
        float d = flare > .5 ? length(point) : abs(point.x);
        float core = 1. - smoothstep(.08,.27,d);
        float light = core + .52 * exp(-5.4*d*d);
        if (flare > .5) {
          core = exp(-36.*d*d);
          light = core + .58 * exp(-4.8*d*d);
          if (flare > 1.5) {
            float ray = min(abs(point.x),abs(point.y));
            light += pow(max(0.,1.-ray),28.) * max(0.,1.-d);
          }
        }
        float alpha = min(1.,light*tint.a);
        gl_FragColor = vec4(mix(tint.rgb,vec3(1.),core*.45)*alpha,alpha*.73);
      }`,
  });
  const mesh = new T.Mesh(geometry,material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  const {aStart,aEnd,aColor} = geometry.attributes;
  let count = 0;
  function line(a,b,color,width,alpha=1,end=width) {
    if (alpha <= 0 || count >= capacity) return;
    aStart.setXYZW(count,a[0],a[1],a[2],width);
    aEnd.setXYZW(count,b[0],b[1],b[2],end);
    aColor.setXYZW(count++, (color >> 16)/255, (color >> 8 & 255)/255, (color & 255)/255, alpha);
  }
  function star(p,r,color,alpha=1,kind=2) {
    if (r > 0) line(p,p,color,-r,alpha,kind);
  }
  function trace(path,n,color,width,alpha,taper=false) {
    if (alpha <= 0) return;
    let prev = path(0), w = taper ? .0001 : width;
    for (let i=1; i<=n; i++) {
      const u=i/n, next=path(u);
      const v=taper ? width * Math.max(.001, sin(PI*u)) : width;
      line(prev,next,color,w,alpha,v);
      prev=next;
      w=v;
    }
  }
  function finish() {
    geometry.instanceCount = count;
    mesh.visible = count > 0;
    aStart.needsUpdate = aEnd.needsUpdate = aColor.needsUpdate = true;
    count = 0;
  }
  return {mesh,line,star,trace,finish};
}

// A ridged blade, flared guard, wrapped handle and pointed pommel in one mesh.
function holySword(T) {
  const positions=[], colors=[];
  function profile(rows,alongBlade) {
    let last;
    for (const [d,w,h,tint] of rows) {
      const ring=[[w,0],[0,h],[-w,0],[0,-h]].map(([a,b])=>alongBlade?[d,a,b]:[a,d,b]);
      if (last) for (let i=0; i<4; i++) {
        const j=(i+1)%4;
        positions.push(...last[i],...last[j],...ring[i], ...ring[i],...last[j],...ring[j]);
        const c=new T.Color(tint).multiplyScalar(i%2 ? .58 : 1);
        for (let k=0; k<6; k++) colors.push(c.r,c.g,c.b);
      }
      last=ring;
    }
  }
  profile([[-.39,0,0],[-.32,.074,.054,gold],[-.26,.036,.035,sun],[-.09,.042,.037,0x20335b],
    [0,.081,.055,gold],[.09,.125,.05,sun],[.18,.087,.038,0xbcecff],[.69,.068,.023,0xe4ffff],
    [.95,0,0,0xfff8d0]],true);
  profile([[-.36,0,0],[-.21,.046,.055,sun],[0,.095,.082,gold],[.21,.046,.055,gold],[.36,0,0,sun]],false);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  return new T.Mesh(geometry,new T.MeshStandardMaterial({
    vertexColors:true, side:T.DoubleSide, roughness:.22, metalness:.28, emissive:0x251909,
  }));
}

export function createSpells(T) {
  const group=new T.Group(), brush=lightBrush(T);
  const {line,star,trace}=brush;
  const sword=holySword(T);
  const shell=new T.Mesh(new T.IcosahedronGeometry(.163,1),new T.MeshStandardMaterial({
    color:0x39192a, roughness:.28, metalness:.36, emissive:0x751407, flatShading:true,
  }));
  const muzzle=new T.Mesh(new T.LatheGeometry([
    [0,0],[.127,0],[.127,.095],[.093,.115],[.084,.264],[.109,.275],
    [.11,.326],[.066,.326],[.065,.19],[0,.19],
  ].map(([r,h])=>new T.Vector2(r,h)),24).rotateZ(-PI/2),
    new T.MeshStandardMaterial({color:0x453344,metalness:.45,roughness:.28}));
  group.name='Duel magic';
  group.add(brush.mesh,sword,shell,muzzle);
  group.visible=false;
  let type, distance, hue, accent;

  // Rings perpendicular to the line of fire are tilted for a side camera.
  function wheel(center,r,turn,tilt=0) {
    return u=>{
      const a=tau*u+turn, z=r*cos(a);
      return [center[0]+z*sin(tilt),center[1]+r*sin(a),center[2]+z*cos(tilt)];
    };
  }
  function ground(x,r,a,alpha,color) {
    trace(u=>[x+r*cos(a+tau*u),.032,r*sin(a+tau*u)],48,color,.034,alpha);
  }
  function charge(center,r,t,power) {
    for (let i=0; i<23; i++) {
      const f=(i*.618+t*6)%1, d=r*(1-f);
      const a=i*2.4+f*1.9;
      const p=[center[0]+d*sin(i*2.7),center[1]+d*sin(a),center[2]+d*cos(a)];
      star(p,i%4===0 ? .103 : .048,i%3 ? hue : gold,sin(f*PI)*power);
    }
    star(center,r*.55,hue,power,1);
    star(center,r*.32,sun,power);
  }

  function queen(t,build,shot) {
    const center=[.34,1.17+.25*sin(PI*ease(.28,.95,t)),0], a=t*4, r=.68*build;
    const strength=build*(1-ease(.62,.705,t));
    ground(0,.84*build,a,strength,hue);
    const outer=wheel(center,r,a,.52);
    trace(outer,64,hue,.049,strength);
    trace(wheel(center,r*.86,-a,.52),48,gold,.023,strength);
    trace(wheel(center,r*.66,a,-.28),48,accent,.031,strength);
    for (let i=0; i<8; i++) {
      const f=i/8;
      line(outer(f),outer(f+.375),sun,.019,strength*.75);
      star(outer(f),.112,i%2 ? hue : sun,strength);
      const inner=wheel(center,r*.96,a,.52);
      line(inner(f+.04),inner(f+.075),hue,.028,strength);
    }
    charge(center,.77,t,strength);
    if (!shot) return;
    // Twin helixes wind around a solid white lance until the star strikes.
    const length=shot**1.37, width=.11+length*.19;
    const axis=u=>[.34+(distance-.34)*u*length,center[1]-(center[1]-.68)*u*length,0];
    const tip=axis(1);
    line(center,tip,hue,width,strength);
    line(center,tip,sun,width*.37,strength);
    for (const side of [-1,1]) {
      trace(u=>{
        const p=axis(u), turn=(2.5+distance*.33)*tau*u*length-33*t;
        const radius=side*(.14+.19*(1-u))*sin(PI*u)**.5;
        return [p[0],p[1]+sin(turn)*radius,cos(turn)*radius];
      },60,side<0 ? hue : gold,.055,strength,true);
    }
    star(tip,.31+.23*shot,hue,strength);
    if (t>=.62) trace(wheel(tip,.24+11*(t-.62),a,-.4),48,sun,.066,strength);
  }

  function rook(t,build,shot) {
    const recoil=.08*sin(PI*clamp((t-.45)/.115))+.14*sin(PI*ease(.47,.66,t));
    const extension=build*(1-ease(.56,.675,t));
    muzzle.visible=extension>.01;
    muzzle.scale.set(extension,Math.sqrt(extension),Math.sqrt(extension));
    muzzle.position.set(.19-recoil,.899,0);
    const nose=[.19-recoil+.326*extension,.899,0];
    trace(wheel(nose,.113*Math.sqrt(extension),0),24,gold,.025,extension);
    charge(nose,.59,t,build*(1-ease(.45,.506,t)));
    if (!shot) return;
    const blast=1-ease(.45,.52,t);
    star(nose,.72,flame,blast);
    trace(wheel(nose,.13+shot*.88,0,.29),36,gold,.065,blast);
    const path=u=>[.516+(distance-.516)*u,.9-.245*u+(.18+Math.min(5,distance)*.118)*sin(PI*u),0];
    const p=path(shot);
    const fade=1-ease(.62,.675,t);
    shell.visible=t<.62;
    shell.position.set(...p);
    shell.rotation.set(shot*13,shot*7,shot*9);
    // A hot iron shot with meridian bands and a widening trail of cinders.
    for (let i=0; i<3; i++) {
      trace(wheel(p,.17,shot*7,i*PI/3+shot*4),24,flame,.032,fade);
    }
    star(p,.49,flame,fade,1);
    for (let i=0; i<13; i++) {
      const a=i*2.4+shot*4;
      const tail=Math.min(shot,.27+i*.021);
      trace(u=>{
        const q=path(shot-u*tail), r=.1+u*(.12+.093*sin(i));
        return [q[0],q[1]+r*cos(a+u),r*sin(a+u)];
      },8,i%3 ? flame : gold,.076,fade*.79,true);
    }
    if (t>=.62) {
      const radius=.24+(t-.62)*15;
      for (let i=0; i<12; i++) {
        const a=i*tau/12;
        const q=[distance+radius*cos(a),.28+.52*Math.abs(sin(3*a)),radius*sin(a)];
        star(q,.46,i%3 ? flame : gold,fade,1);
      }
    }
  }

  function bishop(t,build,shot) {
    const center=[.17,1.12,0], fade=1-ease(.628,.712,t);
    const voltage=build*fade;
    const storm=.53+.08*sin(32*t);
    charge(center,.66,t,voltage);
    for (const side of [-1,1]) {
      trace(u=>{
        const a=side*PI*u;
        return [.11+.1*sin(9*a+39*t),center[1]-.49*cos(a),storm*build*sin(a)];
      },18,accent,.057,voltage,true);
    }
    if (!shot) return;
    // Run the leader high across the board, then drop the fork vertically.
    const top=1.91+.10*Math.min(distance,5);
    const bolt=u=>{
      const cross=Math.min(1,u/.67);
      const drop=Math.max(0,(u-.67)/.33);
      const f=sin(PI*u), a=96*u+26*t;
      return [.17+(distance-.17)*cross+f*.088*sin(a*1.71),
        1.12+(top-1.12)*sin(cross*PI*.5)-(top-.685)*drop+f*.152*sin(a),
        f*(.17*sin(a*.61)+.074*cos(261*u+11*t))];
    };
    const n=38;
    for (let i=0; i<n && i<n*shot; i++) {
      const a=bolt(i/n), b=bolt(Math.min(shot,(i+1)/n));
      line(a,b,accent,.132,fade);
      line(a,b,0xbcfaff,.059,fade);
      if (i%4===1) {
        const side=i%8===1 ? 1 : -1;
        const branch=u=>[a[0]+u*(.19+.08*cos(i))+.07*sin(u*13),
          a[1]-.55*u, a[2]+side*(u*.33+.077*sin(u*23+15*t))];
        trace(branch,10,hue,.056,fade,true);
      }
    }
    star(bolt(shot),.36,hue,fade);
    if (shot>.55) {
      const r=ease(.55,.79,shot);
      for (const s of [-1,1]) {
        trace(u=>{
          const a=t*26+s*u*PI*1.54;
          return [distance+r*.47*cos(a),top+.07*sin(3*a),r*.47*sin(a)];
        },28,accent,.068,fade,true);
      }
    }
  }

  function knight(t,build,shot) {
    const power=build*(1-ease(.62,.7,t));
    const xAt=f=>(distance-.56)*ease(.45,.62,f);
    const yAt=f=>1.19*sin(PI*ease(.44,.65,f));
    const x=xAt(t), y=yAt(t);
    // Twin fans fold out at the shoulders. Each feather leaves a curved
    // wake along the actual rise and fall of the rider's jump.
    for (const side of [-1,1]) {
      for (let i=0; i<6; i++) {
        const f=i/5, reach=build*(1-.38*f);
        trace(u=>[x-.09-reach*u*(.74+.42*shot),
          y+.7+reach*(u*(.72-f)+.16*sin(PI*u)),
          side*(.22+reach*u*(.67-.08*f))],14,i%2 ? accent : hue,.081,power,true);
      }
      star([x,y+.68,side*.29],.195,gold,power);
      if (shot) for (let k=0; k<3; k++) {
        trace(u=>{
          const f=t-u*.119;
          return [xAt(f)-u*.38, yAt(f)+.69-k*.17, side*(.24+.52*u+.04*k)];
        },21,k===1?sun:hue,k===1 ? .042 : .12,power,true);
      }
    }
    ground(0,.47+.42*shot,t,power*(1-shot),hue);
    if (!shot) return;
    const crest=[x+.31+.25*shot,y+.72-.28*shot,0];
    const bow=u=>{
      const a=PI*(u-.5);
      return [crest[0]-.54*(1-cos(a)),crest[1]+.76*sin(a),.37*sin(a)];
    };
    trace(bow,32,hue,.159,power,true);
    trace(bow,32,sun,.066,power,true);
    star(crest,.28,hue,power);
  }

  function king(t,build,shot) {
    const power=build*(1-ease(.63,.715,t));
    // The sword begins above the right shoulder and follows through below
    // the opponent's crest. Only the luminous trail remains on recovery.
    const angle=f=>2.4-.48*ease(.29,.45,f)-2.14*ease(.45,.62,f)-.70*ease(.62,.69,f);
    const blade=(f,r)=>{
      const advance=(distance-.79)*ease(.45,.62,f);
      return [advance+.16+r*cos(angle(f)),.91-.12*ease(.45,.62,f)+r*sin(angle(f)),.25];
    };
    const hand=blade(t,0), tip=blade(t,.95*power);
    sword.visible=power>.01;
    sword.position.set(...hand);
    sword.scale.setScalar(power);
    sword.rotation.set(0,0,angle(t));
    const dial=wheel([-.18,1.21,0],.73*build,t*2,.39);
    trace(dial,56,gold,.035,power);
    for (let i=0; i<12; i++) {
      const p=dial(i/12);
      const q=wheel([-.18,1.21,0],(i%3 ? .81 : .98)*build,t*2,.39)(i/12);
      line(p,q,sun,.058,power,.001);
    }
    star([hand[0],hand[1],hand[2]+.085],.21,hue,power);
    star(tip,.24,sun,power);
    line(hand,tip,gold,.12,power*.55);
    if (!shot) return;
    for (let k=0; k<6; k++) {
      const r=1-.081*k;
      trace(u=>blade(t-u*Math.min(.134,t-.45),r),26,k===0 ? sun : gold,
        k===0 ? .136 : .111,power*(1-.145*k),true);
    }
    // A vertical solar cross at the cut, distinct from the pawn's short arc.
    if (t>=.62) {
      const p=[distance,.64,0], f=power*power;
      line([distance,.025,0],[distance,2.31,0],gold,.098,f,.015);
      line([distance,.94,-.85],[distance,.94,.85],sun,.047,f);
      star(p,.77,sun,f);
    }
  }

  let route;
  const blade=new T.Vector3();
  function pawn(t,build,shot,player) {
    // The shield covers the lane ahead. The open arrow on the board
    // leads to the diagonal landing square, including en passant.
    if (t<.53) {
      const glow=ease(.28,.32,t)*(1-ease(.45,.53,t));
      const routePoint=(x,z)=>group.worldToLocal(blade.set(group.position.x+x,.025,group.position.z+z)).toArray();
      const {dx,dz}=route;
      trace(u=>routePoint((u-.5)*.54,dz*(.48+.10*sin(PI*u))),14,gold,.071,glow);
      const end=routePoint(dx*.79,dz*.79);
      line(routePoint(dx*.23,dz*.23),end,hue,.085,glow);
      line(routePoint(dx*.73,dz*.56),end,hue,.078,glow);
      line(routePoint(dx*.56,dz*.73),end,hue,.078,glow);
    }
    // Sample the rig, not a fixed slash arc. The light stays on the
    // point as the pawn turns either way, aims and then lunges.
    const point=tip=>group.worldToLocal(player.userData.bladePoint(blade,tip)).toArray();
    const tip=point(true), guard=point(false);
    const power=build*(1-ease(.642,.70,t));
    star(tip,.19,sun,power);
    charge(tip,.26,t,power*(1-shot));
    if (!shot) return;
    line(guard,tip,hue,.095,power,.058);
    const streak=tip.map((v,i)=>v+1.44*(guard[i]-v));
    for (const offset of [-.064,.064]) {
      line([streak[0],streak[1]+offset,streak[2]],tip,sun,.005,power*shot,.041);
    }
    if (t>=.62) {
      star([distance,.44,0],.49,flame,power);
    }
  }

  const spells={p:pawn,r:rook,n:knight,b:bishop,q:queen,k:king};
  function start(piece,color,from,to,landing=to) {
    clear();
    type=piece;
    const dx=to.x-from.x, dz=to.z-from.z;
    route={dx:landing.x-from.x,dz:landing.z-from.z};
    distance=Math.hypot(dx,dz);
    group.position.set(from.x,0,from.z);
    group.rotation.y=Math.atan2(-dz,dx);
    hue=color==='w' ? 0x37eaff : 0xff487d;
    accent=color==='w' ? 0x6374ff : 0xc957ff;
  }
  function tick(t,player) {
    group.visible=!!type && t>.28 && t<.715;
    if (!group.visible) return;
    const build=ease(.28,.45,t), shot=clamp((t-.45)/.17);
    spells[type](t,build,shot,player);
    brush.finish();
  }
  function clear() {
    type=null;
    group.visible=sword.visible=shell.visible=muzzle.visible=false;
  }
  clear();
  return {group,start,tick,clear};
}
