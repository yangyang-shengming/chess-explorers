import {flatArt} from './figures.js';
import {coordinates} from './duel.js?v=5';
import {names} from './levels.js?v=5';

const name=(p)=>p?(p.color==='w'?'白':'黑')+names[p.type]:'空格';
const moveClass=move=>move.captured?'capture':'target';
const labelFor=(sq,p,threat,move)=>sq+' '+name(p)+(threat?'，被將軍':'')+(move?(move.captured?'，可吃子':'，可走'):'');

// Only selection changed. Preserve the pieces, keyboard focus and any running
// slide animation. Actual moves, rotations and hints still redraw the board.
export function highlightSelection(grid,game,orientation,{selected,focus,targets}){
  const cell=sq=>grid.querySelector('[data-square="'+sq+'"]');
  for(const el of grid.querySelectorAll('.chosen,.target,.capture')){
    const sq=el.dataset.square;
    el.classList.remove('chosen','target','capture');
    el.setAttribute('aria-label',labelFor(sq,game.get(sq),el.classList.contains('check')));
  }
  if(selected){
    cell(selected).classList.add('chosen');
    for(const move of targets||game.moves({square:selected,verbose:true})){
      const el=cell(move.to);
      el.classList.add(moveClass(move));
      el.setAttribute('aria-label',labelFor(move.to,game.get(move.to),false,move));
    }
  }
  const previous=grid.querySelector('[tabindex="0"]');
  const next=cell(focus||selected||(orientation==='b'?'e7':'e2'));
  if(previous!==next){
    if(previous)previous.tabIndex=-1;
    next.tabIndex=0;
  }
}
export function board(game,orientation,{last,selected,arrow,interactive=false,focus}={}) {
  const check=game.isCheck();
  const squares=coordinates(orientation);
  const targets=selected?game.moves({square:selected,verbose:true}):[];
  const cells=squares.map((sq,i)=>{
    const p=game.get(sq);
    const threat=p?.type==='k' && p.color===game.turn() && check;
    const move=targets.find(m=>m.to===sq);
    const classes=['square',(i+Math.floor(i/8))%2?'dark':'pale'];
    if (selected===sq) classes.push('chosen');
    if (last && [last.from,last.to].includes(sq)) classes.push('last');
    if (move) classes.push(moveClass(move));
    if (threat) classes.push('check');
    const label=labelFor(sq,p,threat,move);
    const pos=sq===(focus||selected|| (orientation==='b'?'e7':'e2'));
    const control=interactive ? `button type="button" tabindex="${pos?0:-1}"`:'span role="img"';
    return `<${control} class="${classes.join(' ')}" data-square="${sq}" aria-label="${label}">
      ${i%8===0?'<i>'+sq[1]+'</i>':''}${i>55?'<i class="file">'+sq[0]+'</i>':''}
      ${p?'<img draggable="false" alt="" src="'+flatArt(p.color,p.type)+'">':''}
    </${interactive?'button':'span'}>`;
  }).join('');
  const arrows=Array.isArray(arrow)?arrow:arrow?[arrow]:[];
  return `<div class="board" role="group" aria-label="西洋棋盤">${cells}${arrows.map(a=>drawArrow(squares,a)).join('')}</div>`;
}
function drawArrow(squares,{from,to,blocked=false}){
  const coord=sq=>[squares.indexOf(sq)%8+.5,Math.floor(squares.indexOf(sq)/8)+.5];
  const [x,y]=coord(from);
  const [u,v]=coord(to);
  const len=Math.hypot(u-x,v-y);
  const angle=Math.atan2(v-y,u-x)*180/Math.PI;
  const path=blocked?
    `<path d="M.32 0H${len-.32}" stroke="#b93b23" stroke-width=".105" stroke-linecap="round" stroke-dasharray=".14 .18"/>`:
    `<path d="M.13 -.064H${len-.45}V-.19L${len-.06} 0 ${len-.45} .19V.064H.13Z" stroke="#f2fff3" stroke-width=".033" fill="#00876c"/>`;
  return `<svg class="advice" aria-hidden="true" viewBox="0 0 8 8"><g transform="translate(${x} ${y}) rotate(${angle})">${path}</g></svg>`;
}

export function animateMove(root,move,orientation) {
  if (!move || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  function slide(from,to){
    const piece=root.querySelector('[data-square="'+to+'"] img');
    if (!piece?.animate) return;
    const order=coordinates(orientation);
    const diff=s=>order.indexOf(s);
    const x=(diff(from)%8-diff(to)%8)*piece.parentElement.clientWidth;
    const y=(Math.floor(diff(from)/8)-Math.floor(diff(to)/8))*piece.parentElement.clientHeight;
    piece.animate([{transform:`translate(${x}px,${y}px)`,zIndex:6},{transform:'translate(0,0)',zIndex:6}],{duration:245,easing:'cubic-bezier(.2,.7,.3,1)'});
  }
  slide(move.from,move.to);
  if (move.isKingsideCastle())slide('h'+move.to[1],'f'+move.to[1]);
  if (move.isQueensideCastle())slide('a'+move.to[1],'d'+move.to[1]);
}

// Tap or drag. Only capture drags that begin on a piece of the active team.
export function boardInput(area,{tap,canDrag,drag,position}){
  let start,ghost,over;
  function cleanup(){
    ghost?.remove();
    over?.classList.remove('over');
    start?.el.classList.remove('lifted');
    start=ghost=over=null;
  }
  area.addEventListener('click',event=>{
    const cell=event.target.closest('button[data-square]');
    if(cell)tap(cell.dataset.square,event.detail===0);
  });
  area.addEventListener('pointerdown',event=>{
    if (!event.isPrimary || event.button!==0) return;
    cleanup();
    const el=event.target.closest('button[data-square]');
    if (!el || !canDrag(el.dataset.square))return;
    start={x:event.clientX,y:event.clientY,id:event.pointerId,el};
  });
  area.addEventListener('pointermove',event=>{
    if(start?.id!==event.pointerId)return;
    const {clientX:x,clientY:y}=event;
    if(!ghost && Math.hypot(start.x-x,start.y-y)<7)return;
    if(!ghost){
      area.setPointerCapture(event.pointerId);
      start.el.classList.add('lifted');
      ghost=start.el.querySelector('img').cloneNode();
      ghost.className='ghost';
      ghost.width=start.el.clientWidth;
      document.body.append(ghost);
    }
    ghost.style.left=x+'px';ghost.style.top=y+'px';
    over?.classList.remove('over');
    over=document.elementFromPoint(x,y)?.closest('button[data-square]');
    over?.classList.add('over');
  });
  area.addEventListener('pointerup',event=>{
    if(start?.id!==event.pointerId)return;
    const from=start.el.dataset.square;
    const to=ghost && document.elementFromPoint(event.clientX,event.clientY)?.closest('button[data-square]')?.dataset.square;
    cleanup();
    if (to && from!==to) drag(from,to);
  });
  for(const event of ['pointercancel','lostpointercapture'])area.addEventListener(event,cleanup);
  area.addEventListener('keydown',e=>{
    const sq=e.target.dataset.square;
    if(!sq || !e.key.startsWith('Arrow'))return;
    e.preventDefault();
    const order=coordinates(position());
    const idx=order.indexOf(sq);
    const delta={ArrowRight:idx%8<7?1:0,ArrowLeft:idx%8?-1:0,ArrowUp:-8,ArrowDown:8}[e.key];
    const dest=order[idx+delta];
    if(dest){
      e.target.tabIndex=-1;
      const cell=area.querySelector('[data-square="'+dest+'"]');
      cell.tabIndex=0;cell.focus({preventScroll:true});
    }
  });
}
