import {Chess} from '../vendor/chess.js';
import {levelOf,levels,names} from './levels.js?v=7';
import {unpack} from './duel.js?v=night-1';
import {flights,mateInOne,sound,swap,threats,waiting,wins,worth} from './tactics.js?v=2';

const partyKey='chess-odyssey:party:1';
const valid=id=>Number.isInteger(id)&&id>=1&&id<=10;
// The original roster followed the art numbers. Honour earlier victories even
// after a character moves to a different chapter. Match difficulty stays fixed.
export function createParty(storage,shelf) {
  let saved;
  try {saved=JSON.parse(storage?.getItem(partyKey))}catch{}
  const ids=new Set(Array.isArray(saved?.members)?saved.members.filter(valid):[]);
  let defeatedAwakened=ids.has(10)&&saved?.defeatedAwakened===true;
  if(!saved)for(const r of shelf){
    if(r?.result!=='win'||r.practiceFrom!=null||r.awakened)continue;
    try {
      if(unpack(r).end?.result==='win')ids.add(levels.find(l=>l.art===r.level).id);
    }catch{} // Do not recruit from an invalid or incomplete legacy game.
  }
  let active=ids.has(saved?.active)?saved.active:null;
  // A bell seal records a win in which the chapter's idea was really used.
  const seals=new Set(Array.isArray(saved?.seals)?saved.seals.filter(id=>ids.has(id)):[]);
  function absorb(other){
    if(!Array.isArray(other?.members))return;
    for(const id of other.members)if(valid(id))ids.add(id);
    if(Array.isArray(other.seals))for(const id of other.seals)if(ids.has(id))seals.add(id);
    if(ids.has(10)&&other.defeatedAwakened===true)defeatedAwakened=true;
  }
  function refresh(){
    try{absorb(JSON.parse(storage.getItem(partyKey)||'null'))}catch{}
  }
  function save(){
    refresh();
    try{storage.setItem(partyKey,JSON.stringify({members:[...ids],active,defeatedAwakened,seals:[...seals]}));return true}catch{return false}
  }
  if(!saved)save();
  return {
    has:id=>ids.has(id),
    get count(){return ids.size},
    get active(){return active},
    get defeatedAwakened(){return defeatedAwakened},
    sealed:id=>seals.has(id),
    get seals(){return seals.size},
    // Only an ordinary win earns the seal, and only with enough real uses.
    seal(duel,uses){
      if(duel.end?.result!=='win'||!valid(duel.level)||duel.practiceFrom!=null||duel.awakened)return false;
      if(!ids.has(duel.level)||seals.has(duel.level)||!earned(duel.level,uses))return false;
      seals.add(duel.level);
      save();
      return true;
    },
    // For moving an expedition to another device. Nothing is ever taken away.
    snapshot(){
      refresh();
      return {members:[...ids].sort((a,b)=>a-b),seals:[...seals].sort((a,b)=>a-b),active,defeatedAwakened};
    },
    merge(other){
      absorb(other);
      if(!active&&ids.has(other?.active))active=other.active;
      return save();
    },
    enlist(duel){
      if(duel.end?.result!=='win'||!valid(duel.level)||duel.practiceFrom!=null)return false;
      if(duel.awakened){
        if(duel.level===10&&ids.has(10)&&!defeatedAwakened){
          defeatedAwakened=true;
          save();
        }
        return false;
      }
      if(ids.has(duel.level))return false;
      ids.add(duel.level);
      if(!active)active=duel.level;
      save();
      return true;
    },
    choose(id){
      if(id!==null&&!ids.has(id))return false;
      active=id;
      return save();
    },
  };
}

const center=['e4','e5','d4','d5'];
const rival=side=>side==='w'?'b':'w';
const pieces=(game,color)=>game.board().flat().filter(p=>p?.color===color);
const label=p=>p.square+' 的'+names[p.type];
const king=(game,color)=>pieces(game,color).find(p=>p.type==='k');
// A pinned piece can sometimes move along the line. Only explain an attempted
// departure if uncovering the ray would leave the player's own king in check.
export function pinMessage(game,from,to){
  const piece=game.get(from);
  if(!piece||piece.type==='k'||piece.color!==game.turn()||game.isCheck())return '';
  const open=new Chess(game.fen());
  open.remove(from);
  if(!open.isCheck())return '';
  if(to){
    open.put(piece,to);
    if(!open.isCheck())return '';
  }
  return '這是絕對牽制！'+from+' 的'+names[piece.type]+'正替王擋住攻擊，不能離開這條線。';
}
function pinned(game,square,color) {
  const enemy=rival(color);
  const k=king(game,enemy).square;
  for(const target of pieces(game,enemy)){
    if(target.type==='k'||!game.attackers(target.square,color).includes(square))continue;
    const open=new Chess(game.fen());
    open.remove(target.square);
    if(open.attackers(k,color).includes(square)&&!game.attackers(k,color).includes(square))return target;
  }
}
// The friend a move comes to guard: a piece the opponent could have won,
// now covered by the piece that moved, with nothing else left hanging.
function guarded(m){
  const before=new Chess(m.before), after=new Chess(m.after);
  const friend=threats(before).find(p=>p.square!==m.from&&after.attackers(p.square,m.color).includes(m.to)
    &&!before.attackers(p.square,m.color).includes(m.from)&&!swap(after,p.square));
  return friend&&sound(m)?friend:null;
}

// A task counts only when the idea really worked on the board. A move that
// drops a piece, or a "fork" of two guarded pawns, teaches the wrong lesson.
// Every case reads the position before and after the move and changes neither.
export function feat(id,m){
  if(!m)return '';
  const enemy=rival(m.color);
  switch(id){
    case 1:return center.includes(m.to)&&sound(m)?'站上中央的 '+m.to:'';
    case 2:{
      const friend=guarded(m);
      return friend?'守住 '+label(friend):'';
    }
    case 3:{
      if(!m.captured||!sound(m))return '';
      const reply=new Chess(m.after).moves({verbose:true}).some(r=>r.captured&&r.to===m.to);
      return reply?'吃掉'+names[m.captured]+'，對方能吃回來，這筆交換不吃虧':'吃掉'+names[m.captured]+'，對方無法立刻吃回來';
    }
    case 4:return (m.isKingsideCastle()||m.isQueensideCastle())&&sound(m)?'安全完成王車易位':'';
    case 5:{
      const after=new Chess(m.after);
      const mine=worth[after.get(m.to).type];
      // A target is the king, a more valuable piece, or one nobody guards.
      const targets=pieces(after,enemy).filter(p=>after.attackers(p.square,m.color).includes(m.to)
        &&(p.type==='k'||worth[p.type]>mine||!after.isAttacked(p.square,enemy)));
      return targets.length>=2&&wins(m)?'捉雙，同時盯住 '+targets.slice(0,2).map(p=>p.square).join(' 和 '):'';
    }
    case 6:return /[+#]$/.test(m.san)&&sound(m)?'從 '+m.to+' 發動將軍':'';
    case 7:{
      if(!'brq'.includes(m.promotion||m.piece))return '';
      const p=pinned(new Chess(m.after),m.to,m.color);
      return p&&p.type!=='p'&&sound(m)?'絕對牽制，'+label(p)+'必須替王擋住攻擊線':'';
    }
    case 8:{
      const idle=waiting(new Chess(m.before));
      if(!idle)return '';
      const after=new Chess(m.after);
      const left=flights(after);
      const open=flights(idle);
      const sq=open.find(s=>!left.includes(s));
      // A king at home behind his own pieces is not in a net. Closing a door
      // counts when he had at least two, is left with two at most, and the
      // student's pieces watch at least two squares beside him.
      if(!sq||open.length<2||left.length>2||!sound(m))return '';
      const k=king(after,enemy).square;
      let watched=0;
      for(const file of 'abcdefgh')for(let n=1;n<=8;n++){
        if(file+n!==k&&Math.abs(file.charCodeAt(0)-k.charCodeAt(0))<=1&&Math.abs(n-k[1])<=1&&after.isAttacked(file+n,m.color))watched++;
      }
      return watched>=2?'封住王旁邊的 '+sq:'';
    }
    case 9:{
      if(!threats(new Chess(m.before)).some(p=>p.square===m.from)||!sound(m))return '';
      return '從 '+m.from+' 脫險';
    }
    case 10:return m.san.endsWith('#')?'完成將死':'';
    default:return '';
  }
}

// How many real uses a bell seal needs. Ideas that come up every few moves
// need two, so that one lucky move is not mistaken for understanding.
const goals=[2,2,2,1,1,2,1,2,2,1];
export const goal=id=>goals[id-1]??1;
// Taking the centre is an opening idea: only the first six moves count.
export const opening=6;

// A recapture takes the piece that just captured, on its landing square.
// En passant answers a push, but taking the pawn that just did it *is* a
// recapture. The same test works when the capturing pawn promoted.
export const isRecapture=(move,reply)=>Boolean(move.captured&&reply?.captured
  &&reply.color!==move.color&&move.to===reply.to);

// Judge one move of the player. `turn` is the player's own move number and
// `reply` the opponent move it answers. The third chapter also notices the
// opposite of its idea, which is exactly what the Hawk King warns about:
// a capture that loses more than it wins, or a piece that is not taken back.
export function judge(id,move,turn,reply){
  if(id===1&&turn>opening)return {deed:'',slip:''};
  if(id===2){
    // Guarding counts as an answer to the attack the opponent has just made.
    // A piece left hanging for several turns gives a random move too many tries.
    const friend=reply&&guarded(move);
    const fresh=friend&&!swap(new Chess(reply.before),friend.square);
    return {deed:fresh?'守住 '+label(friend):'',slip:''};
  }
  const deed=feat(id,move);
  if(id===3&&deed&&isRecapture(move,reply))return {deed:deed.replace('吃掉','吃回'),slip:''};
  if(id!==3||deed||move.san.endsWith('#'))return {deed,slip:''};
  const before=new Chess(move.before);
  if(move.captured){
    const after=new Chess(move.after);
    const mate=mateInOne(after);
    if(mate)return {deed,slip:'吃了'+names[move.captured]+'，對方的'+names[mate.piece]+'就能到 '+mate.to+' 將死你'};
    if(after.isDraw())return {deed,slip:''};
    return {deed,slip:'吃了'+names[move.captured]+'，但對方有機會吃回更多'};
  }
  // A countercheck, escaping check or meeting a threat is a legitimate choice.
  // Only draw attention to a recapture if it was actually safe.
  if(!reply?.captured||move.san.endsWith('+')||before.isCheck()||mateInOne(waiting(before))||threats(before)[0]?.loss>1)
    return {deed,slip:''};
  const back=before.moves({verbose:true}).some(m=>isRecapture(m,reply)&&feat(3,m));
  return {deed,slip:back?'沒有吃回 '+reply.to+' 的'+names[reply.promotion||reply.piece]+'，覆盤時看看這個機會':''};
}
// Live play, undo and resume must attribute each piece of advice to the same
// move. A later good capture should never be displayed next to an error mark.
export function tallyMove(tally,id,move,reply){
  const {deed,slip}=judge(id,move,++tally.turn,reply);
  if(id===3){
    tally.recaptures??=0;
    if(deed&&isRecapture(move,reply))tally.recaptures++;
  }
  if(deed){tally.count++;tally.last=deed}
  if(slip){tally.slips++;tally.lastSlip=slip;tally.slipTurn=tally.turn}
  return {deed,slip};
}
export function deeds(id,records,color){
  const tally={count:0,slips:0,last:'',turn:0};
  if(id===3)tally.recaptures=0;
  records.slice(1).forEach(({move},i)=>{
    if(move.color===color)tallyMove(tally,id,move,records[i].move);
  });
  return tally;
}
// Two good exchanges still count if the student learned from an earlier slip.
// Award the seal only on an ordinary win (createParty.seal).
export const earned=(id,{count,recaptures=0})=>count>=goal(id)&&(id!==3||recaptures>0);

const voices=[
  '我的馬還在打瞌睡。中央四格，你能先占一格嗎？',
  '別只顧著追我。把背包交給有人守的棋子吧！',
  '從天上看得清楚，吃子前記得往後多看一步。',
  '想住進城堡？先看看王和車中間還有誰。',
  '兩隻獵物，一次出擊。馬跳一次就能捉雙，這招叫馬叉！',
  '劍先別拔。你將軍之後，對方會往哪裡逃？',
  '試試絕對牽制。沿直線或斜線找找看，誰替王擋住了光？',
  '讓冰牆慢慢靠近。先數一數對方的王還有幾個出口。',
  '想像現在輪到他。他最想動你哪一枚棋？',
  '最後一招要大家合作。將軍、封路，還要有人保護出手的棋。',
];
// A second thought for each companion, so two turns never sound the same.
const asides=[
  '站在中央的棋，能去的格子最多。數數看，你的馬現在能跳幾格？',
  '每走一步，先問一句：這枚棋有同伴看著嗎？',
  '吃子前數一數：你有幾枚棋瞄準那一格，對方又有幾枚？',
  '易位前，王和車都不能先動過。王經過的格子也要安全。',
  '找找對方沒人保護的棋。兩枚落單的棋，最容易被一口咬住。',
  '將軍不一定是好棋。出劍之前，先確定你的棋不會被吃掉。',
  '被絕對牽制的棋不能離開護王的那條線。你能再派一枚棋去攻擊它嗎？',
  '王走到棋盤邊上，出口就少一半。想辦法把他趕過去。',
  '每次對方走完，都先看一眼：他剛才那步瞄準了誰？',
  '將死前檢查三件事：他逃得掉嗎？擋得住嗎？吃得掉你的棋嗎？',
];

// 同一個局面出現幾次了（棋子、輪誰走、易位權和吃過路兵都一樣才算）。
const seen=game=>{
  const key=fen=>fen.split(' ').slice(0,4).join(' ');
  const now=key(game.fen()),past=game.history({verbose:true});
  return past.filter(m=>key(m.before)===now).length+1;
};
const material=(game,color)=>pieces(game,color).reduce((sum,p)=>sum+(p.type==='k'?0:worth[p.type]),0);
const leadOf=(game,side)=>material(game,side)-material(game,rival(side));

// 對方有棋可以白吃，說出是哪一枚，讓孩子自己找怎麼吃。
function prize(game){
  const target=threats(waiting(game)??game).find(p=>p.color!==game.turn());
  return target?'對方 '+label(target)+' 可以安全吃掉。你找得到是哪一枚棋去吃嗎？':'';
}
// 沒有急事時的基本功：領先很多就去找將死，不然就看對方剛走的那一步。
function basics(id,game){
  const side=game.turn(),started=game.history().length>0;
  if(leadOf(game,side)>=5)return [id===1?'':prize(game),'你領先很多了！現在找對方的王：一枚棋守住他的出口，另一枚棋將軍。','領先時要防逼和。走之前先看看，對方的王還有沒有路？'];
  if(id!==1)return [];
  const home=side==='w'?'1':'8';
  // 出過門又回家的棋子不算，所以看那一格有沒有棋子進出過。
  const used=new Set(game.history({verbose:true}).flatMap(m=>[m.from,m.to]));
  const asleep=pieces(game,side).some(p=>'nb'.includes(p.type)&&p.square[1]===home&&!used.has(p.square));
  return [asleep&&game.history().length>=opening*2&&'還有馬或主教沒出過門。讓它也來幫忙！',
    started&&'看看對方剛剛走的那枚棋，它現在能吃誰？'];
}

// The specific line names a move only if that move passes the same test as
// the chapter task, so a companion never points at a move that loses a piece.
function specific(id,game,moves){
  const side=game.turn();
  if(id===2)return '暫時沒有同伴會白白被吃。出發前想一想，到了新位置誰能守著你？';
  if(id===9||id===10)return '';
  const idea=moves.find(m=>feat(id,m));
  switch(id){
    case 1:
      if(idea&&game.history().length<opening*2)return '我看見 '+idea.to+' 可以走！誰能搶到這個中央格？';
      break;
    case 3:
      if(idea)return '用 '+idea.from+' 的'+names[idea.piece]+'吃 '+idea.to+'，對方能吃回來嗎？先算一算。';
      break;
    case 4:
      if(idea)return '城門打開了！現在可以王車易位。先看哪一邊更安全。';
      break;
    case 8:
      if(idea)return '對方的王在 '+king(game,rival(side)).square+'，出口快被封光了。哪一枚棋能再關上一扇門？';
      break;
    default:
      if(idea)return ['我發現 ','看仔細，'][id%2]+idea.from+' 的'+names[idea.piece]+'有機會'+
        ({5:'捉雙，同時攻擊兩枚棋',6:'將軍',7:'形成絕對牽制'})[id]+'。你能找出落點嗎？';
  }
  if(id===1&&game.history().length<opening*2&&center.some(sq=>game.get(sq)?.color===side))return '中央有你的棋了！再找一枚還沒出門的馬或主教，讓它盯住中央。';
  if(id===3&&moves.some(m=>m.captured))return '現在硬吃會吃虧。先看看自己的棋子安不安全。';
  if(id===4)return '看看 '+king(game,side).square+' 的王，前面的兵還能替它擋住攻擊嗎？';
  return '';
}

// Vary the wording, never replace an urgent warning with a casual aside.
export function adviceFrom(id,game,previous=''){
  if(!valid(id)||game.isGameOver())return '';
  const say=(first,second)=>previous===first?second:first;
  const moves=game.moves({verbose:true});
  const win=moves.find(m=>m.san.endsWith('#'));
  if(win){
    const hero=win.from+' 的'+names[win.piece];
    return say(hero+'有機會一步將死！你能找出落點嗎？','還差一步將死！想想 '+hero+'怎麼封住對方的王。');
  }
  if(game.isCheck())return say('先救王！看看能不能移王、擋住攻擊，或吃掉攻擊者。','先救王！這次要怎麼化解將軍？');
  const mate=mateInOne(waiting(game));
  if(mate){
    const threat='對方的'+names[mate.piece]+'到 '+mate.to+' 就能將死你';
    return say('先救王！'+threat+'。怎麼防守？','當心，'+threat+'！能不能封住這條路？');
  }
  const danger=threats(game)[0];
  if(danger&&(danger.loss>1||id===2||id===9)){
    const warning=label(danger)+' 被 '+danger.by+' 盯上了。';
    return say(warning+'先找同伴保護它，或移到安全的格子。',warning+'你能化解這個威脅嗎？');
  }
  // Some captures *create* a mating threat by moving a defender away.
  if(id===3){
    for(const m of moves){
      if(!m.captured)continue;
      const reply=mateInOne(new Chess(m.after));
      if(!reply)continue;
      const capture=m.from+' 的'+names[m.piece]+'吃 '+m.to;
      return say('如果 '+capture+'，對方的'+names[reply.piece]+'就能到 '+reply.to+' 將死你。誰能守住那格？',
        '小心！'+capture+' 會讓對方一步將死。先看 '+reply.to+' 這一格。');
    }
  }
  if(seen(game)>1){
    const lead=leadOf(game,game.turn());
    return say('這個局面出現第二次了，再一次就算和局。'+(lead>2?'你領先，換一條路走吧！':lead<-2?'現在落後，和局是好消息。':'想贏的話，換一條路走。'),
      '同樣的局面再出現一次，就是和局。'+(lead>2?'你領先，試試別的走法。':'你想要和局嗎？'));
  }
  // 已經站上中央，或開局過了，就不再叫孩子去搶中央。
  const stale=id===1&&(game.history().length>=opening*2||center.some(sq=>game.get(sq)?.color===game.turn()));
  const lines=[id===1&&prize(game),specific(id,game,moves),...basics(id,game),!stale&&voices[id-1],!(id===1&&game.history().length>=opening*2)&&asides[id-1]].filter(Boolean);
  // 照順序往下換，每一手聽到的提醒都不一樣。
  return lines[(lines.indexOf(previous)+1)%lines.length];
}

export const companionName=id=>levelOf(id).title;
