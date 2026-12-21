import {attackPaths} from './attacks.js?v=realm-4';

const center=s=>[50+100*'abcdefgh'.indexOf(s[0]),50+100*(8-Number(s[1]))];
const label={p:'兵',n:'馬',r:'車',q:'后',b:'主教',k:'王'};
const side=c=>c==='w'?'白':'黑';
const describe=p=>side(p.color)+label[p.type]+' '+p.from;

// The 2D, miniature and 3D boards share exactly the same arrow endpoints.
function rayTo({from,type,color},to,occupant) {
  return {from,to,type,color,occupant};
}

function trace(ray,focus,heat=false) {
  const [x,y]=center(ray.from), [u,v]=center(ray.to);
  const length=Math.hypot(u-x,v-y);
  const angle=Math.atan2(v-y,u-x)*180/Math.PI;
  // Leave space for the piece or the control count. Only the full diagram
  // needs separate lanes for pieces attacking one another.
  const shorten=ray.occupant || heat?34:6;
  const tip=length-shorten, head=tip-(focus?14:11);
  const start=ray.type==='p'?26:32;
  const offset=ray.occupant && !heat?5:0;
  const color=ray.color==='w'?'#0571bc':'#ca3d10';
  const width=heat?5:focus?4:3, wing=heat?12:10;
  const tail='M'+start+' '+(-width)+' H'+head+' V'+(-wing)+' L'+tip+' 0 '+head+' '+wing+' V'+width+' H'+start+'Z';
  return '<path transform="translate('+x+' '+y+') rotate('+angle+') translate(0 '+offset+')" d="'+tail+
    '" fill="'+color+'" opacity="'+(focus ? 1 : ray.occupant===ray.color ? .64 : .87)+'" stroke="#fff8e8" stroke-width="1.7" stroke-linejoin="round"/>';
}

// Both views use these exact endpoints and markers. Incoming rays stop
// at the inspected square even when a sliding piece controls a longer file.
function diagram(chess,visible,focus) {
  const controls=new Map();
  const rays=[],markers=[];
  let arrows='';
  for (const p of visible) {
    const towards=focus && p.from!==focus;
    const end=towards?focus:p.squares.at(-1);
    const ray=rayTo(p,end,chess.get(end)?.color);
    rays.push(ray);
    arrows+=trace(ray,!!focus);
    for (const s of towards?[focus]:p.squares) {
      if (!controls.has(s)) controls.set(s,[]);
      controls.get(s).push(p);
    }
  }
  let dots='';
  for (const [s,items] of controls) {
    const [x,y]=center(s);
    const w=items.some(p=>p.color==='w'), b=items.some(p=>p.color==='b');
    const occupant=chess.get(s);
    if (!occupant) {
      markers.push({square:s,w,b,occupied:false});
      const dot=(offset,color)=>'<circle cx="'+(x+offset)+'" cy="'+y+'" r="8" fill="'+color+'" stroke="#fffae8" stroke-width="2"/>';
      if (w) dots+=dot(b?-7:0,'#0571bc');
      if (b) dots+=dot(w?7:0,'#ca3d10');
    } else if (focus || items.some(p=>occupant.color!==p.color)) {
      markers.push({square:s,w,b,occupied:true});
      dots+='<rect x="'+(x-46)+'" y="'+(y-46)+'" width="92" height="92" rx="12" fill="none" stroke="'+
        (w && b?'#9a418f':w?'#0571bc':'#ca3d10')+'" stroke-width="4"/>';
    }
  }
  return {svg:arrows+dots,summary:'',controls,rays,markers,focus};
}

// For a mistaken forward capture, show only the pawn's own attack directions.
export function pawnReach(chess,square) {
  const piece=square && chess.get(square);
  if (piece?.type!=='p') return diagram(chess,[]);
  return diagram(chess,attackPaths(chess,piece.color).filter(p=>p.from===square),square);
}

function pathsFor(chess,filter) {
  return (filter==='both'?['w','b']:[filter]).flatMap(c=>attackPaths(chess,c));
}

// The signed margin determines the tint. Counts stay exact even on the
// darkest squares. Tied attacks are distinct from untouched board squares.
const blue=['#90ccff','#469fed','#1e75cc','#1656a5','#103d80'];
const orange=['#ffc396','#ff904e','#ee6427','#c74415','#9f300c'];
const tie='#b99bee';
function heatColor(w,b) {
  if (w===b) return tie;
  const scale=w>b?blue:orange;
  return scale[Math.min(Math.abs(w-b),scale.length)-1];
}

export function heatLegend(filter) {
  if (filter==='both') return [
    ['白方多',blue.slice().reverse()],['平手',[tie]],['黑方多',orange],['無人',[]],
  ];
  const scale=filter==='w'?blue:orange;
  return scale.map((color,i)=>[(i+1)+(i===scale.length-1?' 枚以上':' 枚'),[color]]);
}

// Unlike a focused arrow diagram, inspecting a cell must keep the full
// position visible. Each piece has exactly one path to a given square.
export function heatmap(chess,filter='both',focus) {
  const controls=new Map(), heat=new Map();
  for (const path of pathsFor(chess,filter)) {
    for (const s of path.squares) {
      if (!controls.has(s)) controls.set(s,[]);
      controls.get(s).push(path);
    }
  }
  for (const [square,items] of controls) {
    const w=items.filter(p=>p.color==='w').length, b=items.length-w;
    heat.set(square,{square,w,b,fill:heatColor(w,b),occupied:!!chess.get(square)});
  }
  // Only incoming paths explain this square's counts. Stop sliders here,
  // even if the inspected square is empty and the ray continues beyond it.
  const incoming=controls.get(focus) || [];
  const occupant=focus && chess.get(focus)?.color;
  const rays=incoming.map(path=>rayTo(path,focus,occupant));
  const svg=rays.map(ray=>trace(ray,true,true)).join('');
  return {controls,heat,focus,svg,markers:[],rays};
}

export function coverage(chess,filter,focus) {
  const paths=pathsFor(chess,filter);
  const incoming=paths.filter(p=>p.squares.includes(focus));
  const outgoing=paths.filter(p=>p.from===focus);
  const map=diagram(chess,focus?[...outgoing,...incoming]:paths,focus);
  map.summary='點棋子看它盯著哪裡。\n點空格查誰盯著它，再點一次看全場。';
  if (focus) {
    const count=outgoing.flatMap(p=>p.squares).length;
    const occupant=chess.get(focus);
    const title=occupant?describe({...occupant,from:focus}):focus;
    const detail=occupant && (filter==='both' || filter===occupant.color)?'・控制 '+count+' 格':'';
    const lines=[title+detail];
    if (!incoming.length) lines.push('所選陣營沒有棋子盯著這格。');
    else if (!occupant) lines.push('盯著這格的有'+incoming.map(describe).join('、')+'。');
    else {
      const attackers=incoming.filter(p=>p.color!==occupant.color);
      const guards=incoming.filter(p=>p.color===occupant.color);
      if (attackers.length) lines.push(attackers.map(describe).join('、')+' 正在攻擊它。');
      if (guards.length) lines.push(guards.map(describe).join('、')+' 正在保護它。');
    }
    map.summary=lines.join('\n');
  }
  return map;
}
