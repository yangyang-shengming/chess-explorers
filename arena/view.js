import {board,animateMove} from './board.js?v=3';

// Keep one live renderer for the current view. A late import must never
// overwrite another game or a switch back to the flat board.
// A new player meets the flat board, where every piece is easy to tell apart.
// The animated board opens with the first companion, unless the player has
// already picked a board.
export function createView({tap,toast,storage,flatOnly=false,magic=true}){
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let three=magic&&!still,chosen=flatOnly;
  try{const stored=storage?.getItem('chess-odyssey:board');if(stored){three=stored==='3d';chosen=true}}catch{}
  if(flatOnly)three=false;
  function unlock(){
    if(chosen||still||three)return false;
    return three=true;
  }
  let stage,request,last;
  function close(){
    request=null;
    stage?.dispose();
    stage=null;
    last=null;
  }
  function buttons(){
    return '<div class="view-switch" role="group" aria-label="棋盤視角">'+
      '<button data-view="2d" aria-label="2D 俯視" aria-pressed="'+!three+'">2D</button>'+
      '<button data-view="3d" aria-label="3D 魔法動畫" aria-pressed="'+three+'">3D</button></div>';
  }
  function flat(grid,game,orientation,opts){
    grid.classList.remove('in-3d');
    const active=document.activeElement?.dataset.square;
    grid.innerHTML=board(game,orientation,{...opts,focus:opts.focus||active});
    if(opts.focus||active)grid.querySelector('[tabindex="0"]')?.focus({preventScroll:true});
    animateMove(grid,opts.motion,orientation);
  }
  function switchTo(value){
    if(three===value||!last)return;
    const snapshot=last;
    close();
    three=value;
    chosen=true;
    try{storage?.setItem('chess-odyssey:board',three?'3d':'2d')}catch{}
    document.querySelector('.view-switch').outerHTML=buttons();
    draw(...snapshot);
    if(three)toast('拖曳轉視角，點棋子再點落點。');
  }
  function draw(game,orientation,opts={}){
    const grid=document.querySelector('#grid');
    last=[game,orientation,{...opts,motion:null}];
    if(!three){flat(grid,game,orientation,opts);return}
    if(stage)return stage.render(game,orientation,opts);
    if(request)return request.pending;
    const ticket=request={};
    const fail=()=>{
      if(request!==ticket)return;
      switchTo(false);
      toast('這台裝置無法開啟 3D，已切回 2D，可繼續走棋。');
    };
    grid.classList.add('in-3d');
    grid.innerHTML='<div class="summon" role="status">正在召喚棋子…</div>';
    ticket.pending=import('./three-board.js').then(async mod=>{
      if(request!==ticket)return;
      const host=document.createElement('div');
      host.className='scene3d';
      grid.append(host);
      const view=await mod.createBoard3D(host,{tap,fail});
      if(request!==ticket){view.dispose();host.remove();return}
      grid.querySelector('.summon')?.remove();
      stage=view;
      return stage.render(...last);
    }).catch(fail);
    return ticket.pending;
  }
  return {draw,buttons,close,switchTo,unlock};
}
