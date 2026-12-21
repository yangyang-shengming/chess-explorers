import {point} from './camera.js?v=realm-1';

// The lines stay on the board when the camera moves. Two passes share one
// set of vertices: full ink on stone, a quieter trace behind tall pieces.
export function createAttackOverlay(T) {
  const group=new T.Group();
  group.name='Attack map';
  group.visible=false;
  const ink={w:new T.Color(0x006dd8),b:new T.Color(0xe24911)};
  const ivory=new T.Color(0xfffbe9), gold=new T.Color(0xffcf48), edge=new T.Color(0x653817);
  // At most one controller from each of eight rays and eight knight squares.
  // Budget for tiles and pips, a focus ring and up to 16 incoming arrows.
  const capacity=64*(6+16*8*6)+8*12+16*18;
  const coords=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  const colors=new T.BufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
  function sharedGeometry() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',coords);
    g.setAttribute('color',colors);
    g.boundingSphere=new T.Sphere(new T.Vector3(),5.7);
    return g;
  }
  const geometry=sharedGeometry(), arrowsOnly=sharedGeometry();
  const material=new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,vertexColors:true,toneMapped:false,side:T.DoubleSide,
  });
  material.forceSinglePass=true;
  const behind=material.clone();
  behind.depthFunc=T.GreaterDepth;
  function addPass(paint) {
    const mesh=new T.Mesh(geometry,paint);
    mesh.renderOrder=6;
    mesh.raycast=()=>{};
    group.add(mesh);
    return mesh;
  }
  addPass(material);
  const trace=addPass(behind);

  let count=0,previous;
  function vertex([x,z],color,alpha) {
    coords.setXYZ(count,x,.025,z);
    colors.setXYZW(count,color.r,color.g,color.b,alpha);
    count++;
  }
  function triangle(color,a,b,c,alpha=1) {
    vertex(a,color,alpha); vertex(b,color,alpha); vertex(c,color,alpha);
  }
  function arrow(ray,focus,heat) {
    const a=point(ray.from), b=point(ray.to);
    const length=Math.hypot(b.x-a.x,b.z-a.z);
    const dx=(b.x-a.x)/length, dz=(b.z-a.z)/length;
    // Reciprocal attacks at occupied squares run side by side.
    const offset=ray.occupant && !heat ? .064 : 0;
    const xy=(s,h)=>[a.x+dx*s-dz*(h+offset),a.z+dz*s+dx*(h+offset)];
    const alpha=!focus && ray.occupant===ray.color ? .68 : 1;
    const tip=length-(ray.occupant || heat ? .337 : .11), base=tip-(focus ? .195 : .16);
    for (const pad of [.016,0]) {
      const color=pad?ivory:ink[ray.color];
      const start=(ray.type==='p' ? .26 : .31)-pad;
      const width=(focus ? .051 : .035)+pad, head=(focus ? .147 : .117)+pad*2;
      const left=xy(start,-width), right=xy(start,width);
      const end=xy(base,-width), other=xy(base,width);
      triangle(color,left,end,right,alpha);
      triangle(color,end,other,right,alpha);
      triangle(color,xy(base-pad,-head),xy(base-pad,head),xy(tip+pad*1.6,0),alpha);
    }
  }
  function dot(x,z,color,radius,n=16) {
    const at=(r,i)=>[x+r*Math.cos(i*Math.PI*2/n),z+r*Math.sin(i*Math.PI*2/n)];
    for (const r of [radius+Math.min(.021,radius*.35),radius]) {
      for (let i=0;i<n;i++) triangle(r===radius?color:ivory,[x,z],at(r,i),at(r,i+1));
    }
  }
  const tint=new T.Color();
  function tile({square,fill}) {
    const {x,z}=point(square), r=.467;
    tint.set(fill);
    triangle(tint,[x-r,z-r],[x+r,z-r],[x-r,z+r],.93);
    triangle(tint,[x+r,z-r],[x+r,z+r],[x-r,z+r],.93);
  }
  function pips({square,w,b},focus) {
    const {x,z}=point(square);
    // One pip per controlling piece, readable from either end of the board.
    const rows=Math.ceil(w/4)+Math.ceil(b/4);
    const span=Math.max(rows,Math.min(4,Math.max(w,b)));
    const gap=Math.min(.20,(square===focus ? .46 : .78)/span);
    let rowZ=z-(rows-1)*gap/2;
    for (const [color,total] of [[ink.b,b],[ink.w,w]]) {
      for (let start=0;start<total;start+=4) {
        const size=Math.min(4,total-start);
        for (let i=0;i<size;i++) dot(x+(i-(size-1)/2)*gap,rowZ,color,gap*.34,8);
        rowZ+=gap;
      }
    }
  }
  function ring(square,w,b,focus=false) {
    const {x,z}=point(square);
    const size=focus ? .455 : .405, n=focus?8:32;
    const at=(r,i)=>{
      const t=(i+.5)*Math.PI*2/n;
      const u=Math.cos(t),v=Math.sin(t);
      const scale=focus?r/Math.max(Math.abs(u),Math.abs(v)):r;
      return [x+u*scale,z+v*scale];
    };
    for (const pad of [.016,0]) {
      const width=(focus ? .028 : .023)+pad;
      for (let i=0;i<n;i++) {
        // A contested square shows both side colours on the same ring.
        const side=b && (!w || i>=n/2)?ink.b:ink.w;
        const color=focus?(pad?edge:gold):(pad?ivory:side);
        const a=at(size-width,i), c=at(size+width,i+1);
        triangle(color,a,at(size+width,i),c);
        triangle(color,a,at(size-width,i+1),c);
      }
    }
  }
  function update(data) {
    group.visible=!!data;
    if (!data) return;
    const {markers,rays,focus,heat}=data;
    const key=heat ? JSON.stringify([[...heat.values()],rays]) : data.svg;
    if (previous && previous.key===key && previous.focus===focus) return;
    previous={key,focus};
    count=0;
    // Only the arrows show through tall pieces in a heatmap, never the tiles.
    trace.geometry=heat ? arrowsOnly : geometry;
    trace.visible=!heat || rays.length>0;
    behind.opacity=focus ? .55 : .26;
    if (heat) for (const cell of heat.values()) tile(cell);
    if (focus) ring(focus,false,false,true);
    for (const m of markers) if (m.occupied) ring(m.square,m.w,m.b);
    const start=count;
    for (const ray of rays) arrow(ray,focus,heat);
    if (heat) {
      arrowsOnly.setDrawRange(start,count-start);
      for (const cell of heat.values()) if (!cell.occupied) pips(cell,focus);
    }
    for (const m of markers) {
      if (m.occupied) continue;
      const {x,z}=point(m.square), offset=m.w && m.b ? .093 : 0;
      const radius=offset ? .081 : focus ? .108 : .092;
      if (m.w) dot(x-offset,z,ink.w,radius);
      if (m.b) dot(x+offset,z,ink.b,radius);
    }
    geometry.setDrawRange(0,count);
    for (const attr of [coords,colors]) {
      attr.clearUpdateRanges();
      if (count) attr.addUpdateRange(0,count*attr.itemSize);
      attr.needsUpdate=true;
    }
  }
  function dispose() {
    geometry.dispose();
    arrowsOnly.dispose();
    material.dispose();
    behind.dispose();
  }
  return {group,update,dispose};
}
