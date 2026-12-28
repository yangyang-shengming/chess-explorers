import {board,animateMove,highlightSelection} from './board.js?v=4';

// Keep one live renderer for the current view. A late import must never
// overwrite another game or a switch back to the flat board.
export function createView({tap,toast,storage,flatOnly=false}){
  let three=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  try{const stored=storage?.getItem('chess-odyssey:board');if(stored)three=stored==='3d'}catch{}
  if(flatOnly)three=false;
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
    const options={...opts,focus:opts.focus||active};
    if(opts.selectionOnly)highlightSelection(grid,game,orientation,options);
    else grid.innerHTML=board(game,orientation,options);
    if(opts.focus||active)grid.querySelector('[tabindex="0"]')?.focus({preventScroll:true});
    animateMove(grid,opts.motion,orientation);
  }
  function switchTo(value){
    if(three===value||!last)return;
    const snapshot=last;
    close();
    three=value;
    try{storage?.setItem('chess-odyssey:board',three?'3d':'2d')}catch{}
    document.querySelector('.view-switch').outerHTML=buttons();
    draw(...snapshot);
    if(three)toast('拖曳轉視角，點棋子再點落點。');
  }
  function draw(game,orientation,opts={}){
    const grid=document.querySelector('#grid');
    last=[game,orientation,{...opts,motion:null,selectionOnly:false,targets:null}];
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
    ticket.pending=import('./three-board.js?v=2').then(async mod=>{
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
  return {draw,buttons,close,switchTo};
}
