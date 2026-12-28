import {Chess} from '../vendor/chess.js';

// Material in pawns. The king is never part of a sum. In an exchange he takes
// first, because his capture is legal only when nothing can take back.
export const worth={p:1,n:3,b:3,r:5,q:9,k:0};
const rival=color=>color==='w'?'b':'w';
const prize=move=>(worth[move.captured]??0)+(move.promotion?worth[move.promotion]-1:0);

function take(game,from,to){
  try{return game.move({from,to,promotion:'q'})}catch{return null}
}

// Every function below plays and takes back moves on the board it is given.
// Pass a scratch copy, never the board of a live game.

// What the side to move wins by capturing on this square if both sides keep
// answering with their cheapest legal attacker. A pinned defender cannot join.
export function swap(game,square){
  const side=game.turn();
  if(game.get(square)?.color!==rival(side))return 0;
  const hunters=game.attackers(square,side).sort((a,b)=>worth[game.get(a).type]-worth[game.get(b).type]);
  for(const from of hunters){
    const move=take(game,from,square);
    if(!move)continue;
    const gain=prize(move)-swap(game,square);
    game.undo();
    return Math.max(0,gain);
  }
  return 0;
}

// The most the side to move can win with one capture and the exchange after it.
export function loot(game){
  const side=game.turn();
  let best=0;
  for(const target of game.board().flat()){
    if(!target||target.color===side||target.type==='k')continue;
    for(const from of game.attackers(target.square,side)){
      const move=take(game,from,target.square);
      if(!move)continue;
      best=Math.max(best,prize(move)-swap(game,target.square));
      game.undo();
    }
  }
  return best;
}

// The same position with the other side to move. There is none during a check.
export function waiting(game){
  if(game.isCheck())return null;
  const fen=game.fen().split(' ');
  fen[1]=rival(fen[1]);
  fen[3]='-';
  try{return new Chess(fen.join(' '))}catch{return null}
}

// Pieces of the side to move that the opponent could win at once, worst first.
export function threats(game){
  const idle=waiting(game);
  if(!idle)return [];
  const side=game.turn();
  const list=[];
  for(const piece of game.board().flat()){
    if(!piece||piece.color!==side||piece.type==='k')continue;
    const loss=swap(idle,piece.square);
    if(!loss)continue;
    const by=idle.attackers(piece.square,rival(side))
      .sort((a,b)=>worth[idle.get(a).type]-worth[idle.get(b).type])
      .find(from=>take(idle,from,piece.square)&&idle.undo());
    list.push({...piece,loss,by});
  }
  return list.sort((a,b)=>b.loss-a.loss);
}

// SAN already distinguishes mate from check. Use the cheaper non-verbose list
// for the hot path (the guardian also tests prospective forks and pins).
export function mateInOne(game){
  if(!game||game.isDrawByFiftyMoves()||game.isThreefoldRepetition())return;
  const san=game.moves().find(s=>s.endsWith('#'));
  if(san)return game.moves({verbose:true}).find(m=>m.san===san);
}

// Checkmate takes precedence over any amount of material. Only then compare
// the best immediate reply with the material the move itself gained.
// A check only postpones a capture: a piece that was already hanging is still
// hanging once the king has stepped aside.
export function sound(move){
  const after=new Chess(move.after);
  if(after.isCheckmate())return true;
  if(after.isDraw()||mateInOne(after))return false;
  if(loot(after)>prize(move))return false;
  if(!after.isCheck())return true;
  return !threats(new Chess(move.before)).some(p=>p.square!==move.from&&p.loss>prize(move)
    &&after.get(p.square)?.color===move.color);
}

// True if, whatever the reply, the mover ends at least a minor piece or the
// exchange ahead after the next capture. One reply deep: enough to tell a real
// fork from a hopeful one, and a loose pawn is not worth calling a fork.
export function wins(move){
  const after=new Chess(move.after);
  if(after.isCheckmate())return true;
  const replies=after.moves({verbose:true});
  if(!replies.length)return false;
  for(const reply of replies){
    const next=new Chess(reply.after);
    if(next.isCheckmate()||prize(move)+loot(next)-prize(reply)<2)return false;
  }
  return true;
}

// Squares the king of the side to move could legally step to.
export function flights(game){
  const king=game.board().flat().find(p=>p?.type==='k'&&p.color===game.turn());
  return game.moves({square:king.square,verbose:true}).filter(m=>!m.isKingsideCastle()&&!m.isQueensideCastle()).map(m=>m.to);
}
