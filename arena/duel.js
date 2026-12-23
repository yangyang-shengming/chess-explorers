import {Chess} from '../vendor/chess.js';
export {whyNot as mistake} from '../move-help.js?v=night-1';

export function outcome(game,player,resigned=false) {
  if (resigned) return {result:'loss',reason:'你已認輸'};
  if (game.isCheckmate()) return {result:game.turn()===player?'loss':'win',reason:'將死'};
  if (game.isStalemate()) return {result:'draw',reason:'逼和'};
  if (game.isInsufficientMaterial()) return {result:'draw',reason:'子力不足'};
  if (game.isThreefoldRepetition()) return {result:'draw',reason:'三次重複局面'};
  if (game.isDrawByFiftyMoves()) return {result:'draw',reason:'五十回合無吃子或兵步'};
  return null;
}

// 沒贏的時候，用一句話說明發生什麼事，再給下一步。贏了由結算畫面自己慶祝。
export function afterword({end,game,player,records}) {
  if (end?.result==='loss') return records.length>2?'輸一局，就多一個線索。按「AI 覆盤」，找出哪一步可以換個走法。':'';
  if (end?.result!=='draw') return '';
  if (end.reason==='逼和') return game.turn()===player
    ? '你沒被將軍，卻沒有棋可以走，所以算和局。快輸的時候，這是救回一局的妙招！'
    : '對方沒被將軍，卻沒有棋可以走，所以算和局。快贏的時候，記得先幫他的王留一格，再找將死。';
  return {
    子力不足:'剩下的棋子，誰都沒辦法將死對方，所以算和局。',
    三次重複局面:'同一個局面出現三次，就算和局。想贏的話，下次換一條路走。',
    五十回合無吃子或兵步:'連續五十回合沒有人吃子，也沒有人動兵，就算和局。',
  }[end.reason]??'';
}

const validMode=(level,awakened=false)=>awakened===false || (awakened===true && level===10);

export function newDuel(level,player,awakened=false) {
  if(!validMode(level,awakened))throw new RangeError('只有第 10 級可以挑戰覺醒魔王。');
  const game=new Chess();
  return {level,player,awakened,game,id:Date.now(),records:[{fen:game.fen()}],end:null};
}
export function playMove(duel,input) {
  if (duel.end) throw new Error('對局已結束');
  const move=duel.game.move(input);
  duel.records.push({move,fen:duel.game.fen()});
  duel.end=outcome(duel.game,duel.player);
  return move;
}
export function canUndo(duel) {
  if (duel.records.length-1<=(duel.practiceFrom??0)) return false;
  return !duel.end && duel.records.length>(duel.player==='w'?1:2);
}
export function retryFrom(original,index) {
  if(original.records[index]?.move?.color!==original.player) throw new Error('請選自己的走法');
  const trial=newDuel(original.level,original.player,original.awakened);
  for(const {move} of original.records.slice(1,index)) playMove(trial,move);
  trial.practiceFrom=index-1;
  return trial;
}
export function undoTurn(duel) {
  if (!canUndo(duel)) return;
  do {
    duel.game.undo();
    duel.records.pop();
  } while (duel.game.turn()!==duel.player);
}
export function pack(duel) {
  const {id,level,player,awakened,records,end}=duel;
  return {id,level,player,awakened,moves:records.slice(1).map(r=>r.move.lan),result:end?.result,quit:end?.reason==='你已認輸',practiceFrom:duel.practiceFrom};
}
export function validEntry(r) {
  return r && Number.isSafeInteger(r.id) && r.id>0 && r.id<8640000000000000
    && Number.isInteger(r.level) && r.level>=1 && r.level<=10 && ['w','b'].includes(r.player)
    && validMode(r.level,r.awakened)
    && Array.isArray(r.moves) && r.moves.every(m=>typeof m==='string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m))
    && (r.practiceFrom==null || (Number.isInteger(r.practiceFrom) && r.practiceFrom>=0 && r.practiceFrom<=r.moves.length))
    && (r.result===undefined || ['win','loss','draw'].includes(r.result));
}
export function unpack(entry) {
  if (!validEntry(entry)) throw new Error('無法讀取棋局');
  const duel=newDuel(entry.level,entry.player,entry.awakened);
  duel.id=entry.id;
  for (const m of entry.moves) {
    playMove(duel,{from:m.slice(0,2),to:m.slice(2,4),promotion:m[4]});
  }
  if (entry.quit && !duel.end) duel.end=outcome(duel.game,duel.player,true);
  if(entry.practiceFrom!=null)duel.practiceFrom=entry.practiceFrom;
  return duel;
}
export function remember(list,duel) {
  const others=list.filter(entry=>entry.id!==duel.id);
  return duel.records.length>1 || duel.end ? [pack(duel),...others].slice(0,20) : others;
}
export function coordinates(player) {
  const squares=[...Array(64)].map((_,i)=>'abcdefgh'[i%8]+(8-Math.floor(i/8)));
  return player==='w'?squares:squares.reverse();
}
