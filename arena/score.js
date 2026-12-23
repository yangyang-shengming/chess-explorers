import {worth} from './tactics.js?v=2';
import {flatArt} from './figures.js';
import {names} from './levels.js?v=7';

const order=['q','r','b','n','p'];
const rival=color=>color==='w'?'b':'w';

// A side's score is the material it still has on the board. The king has no
// number: he is never traded, and the game ends with him.
export function standing(game,player){
  const total={w:0,b:0},count={w:{},b:{}};
  for(const piece of game.board().flat()){
    if(!piece||piece.type==='k')continue;
    total[piece.color]+=worth[piece.type];
    count[piece.color][piece.type]=(count[piece.color][piece.type]??0)+1;
  }
  const other=rival(player);
  // List only the difference, so an even trade leaves both lists unchanged.
  const extra={mine:[],theirs:[]};
  for(const type of order){
    const gap=(count[player][type]??0)-(count[other][type]??0);
    for(let i=0;i<Math.abs(gap);i++)(gap>0?extra.mine:extra.theirs).push(type);
  }
  return {mine:total[player],theirs:total[other],lead:total[player]-total[other],extra};
}

// 「平手」留給和局。棋子分數一樣時說「同分」。
export const scoreText=lead=>lead>0?'領先 '+lead+' 分':lead<0?'落後 '+(-lead)+' 分':'同分';

const figure=(color,type)=>`<img alt="${names[type]}" src="${flatArt(color,type)}">`;
export function scorePage({mine,theirs,lead,extra},player,opponent){
  const other=rival(player);
  const row=(label,total,color,list)=>`<div><strong>${label}</strong><b>${total}</b>
    <span>${list.length?'多了 '+list.map(type=>figure(color,type)).join(''):'&nbsp;'}</span></div>`;
  const verdict=lead>0?'你領先 '+lead+' 分。保持下去，找機會將死對方的王！':
    lead<0?'你落後 '+(-lead)+' 分。別急，守好棋子，找機會吃回來。':
    extra.mine.length?'雙方子力同分。你看得出雙方各多了哪些棋子嗎？':'雙方子力同分，手上的棋子種類和數量都相同。';
  return `<div class="tally">${row('你',mine,player,extra.mine)}${row(opponent,theirs,other,extra.theirs)}</div>
    <p>${verdict}</p>
    <div class="values">${['p','n','b','r','q'].map(type=>`<span>${figure(player,type)}${names[type]} <b>${worth[type]}</b></span>`).join('')}</div>
    <p class="fine">把棋盤上剩下的棋子分數加起來，就是子力。王不算分。即使子力落後，也能靠將死對方的王獲勝。</p>`;
}
