import {Chess} from '../vendor/chess.js';
import {levelOf,levels,names} from './levels.js?v=5';
import {unpack} from './duel.js?v=5';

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
  function save(){
    try {
      const latest=JSON.parse(storage.getItem(partyKey)||'null');
      if(Array.isArray(latest?.members)){
        for(const id of latest.members)if(valid(id))ids.add(id);
        if(latest.members.includes(10)&&latest.defeatedAwakened===true)defeatedAwakened=true;
      }
    }catch{}
    try{storage.setItem(partyKey,JSON.stringify({members:[...ids],active,defeatedAwakened}));return true}catch{return false}
  }
  if(!saved)save();
  return {
    has:id=>ids.has(id),
    get count(){return ids.size},
    get active(){return active},
    get defeatedAwakened(){return defeatedAwakened},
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
const exposed=(game,color)=>pieces(game,color).filter(p=>p.type!=='k'&&game.isAttacked(p.square,rival(color)));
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
function cover(game,color) {
  const enemy=rival(color);
  const k=king(game,enemy).square;
  const result=[];
  for(const file of 'abcdefgh')for(let n=1;n<=8;n++){
    const sq=file+n;
    if(sq===k||Math.abs(file.charCodeAt(0)-k.charCodeAt(0))>1||Math.abs(n-Number(k[1]))>1)continue;
    if(!game.isAttacked(sq,color)&&game.get(sq)?.color!==enemy)result.push(sq);
  }
  return result;
}

// Return the actual motif, independent of who wins. No opponent strategy or
// forced-win claim is inferred from a single tactical observation.
export function feat(id,m){
  if(!m)return '';
  const enemy=rival(m.color);
  switch(id){
    case 1:return center.includes(m.to)?'站上中央的 '+m.to:'';
    case 2:{
      const before=new Chess(m.before), after=new Chess(m.after);
      const friend=exposed(before,m.color).find(p=>p.square!==m.from&&after.attackers(p.square,m.color).includes(m.to)
        &&!before.attackers(p.square,m.color).includes(m.from));
      return friend?'守住 '+label(friend):'';
    }
    case 3:{
      if(!m.captured)return '';
      const reply=new Chess(m.after).moves({verbose:true}).some(r=>r.captured&&r.to===m.to);
      return reply?'吃掉'+names[m.captured]+'，對方能吃回來':'吃掉'+names[m.captured]+'，對方無法立刻吃回來';
    }
    case 4:return m.isKingsideCastle()||m.isQueensideCastle()?'完成王車易位':'';
    case 5:{
      const after=new Chess(m.after);
      const targets=pieces(after,enemy).filter(p=>after.attackers(p.square,m.color).includes(m.to));
      return targets.length>=2?'捉雙，同時盯住 '+targets.slice(0,2).map(p=>p.square).join(' 和 '):'';
    }
    case 6:return /[+#]$/.test(m.san)?'從 '+m.to+' 發動將軍':'';
    case 7:{
      if(!'brq'.includes(m.promotion||m.piece))return '';
      const p=pinned(new Chess(m.after),m.to,m.color);
      return p?'絕對牽制，'+label(p)+'必須替王擋住攻擊線':'';
    }
    case 8:{
      const after=new Chess(m.after);
      const sq=cover(new Chess(m.before),m.color).find(s=>after.isAttacked(s,m.color));
      return sq?'封住王旁邊的 '+sq:'';
    }
    case 9:return new Chess(m.before).isAttacked(m.from,enemy)&&!new Chess(m.after).isAttacked(m.to,enemy)?'從 '+m.from+' 脫險':'';
    case 10:return m.san.endsWith('#')?'完成將死':'';
    default:return '';
  }
}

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

export function adviceFrom(id,game){
  if(!valid(id)||game.isGameOver())return '';
  if(game.isCheck())return '先救王！看看能不能移王、擋住攻擊，或吃掉攻擊者。';
  const side=game.turn();
  const moves=game.moves({verbose:true});
  const friends=exposed(game,side);
  if(id===1){
    const sq=moves.find(m=>center.includes(m.to))?.to;
    if(sq)return '我看見 '+sq+' 可以走！誰能搶到這個中央格？先看它安不安全。';
    return '中心擠滿了嗎？找找還能從旁邊盯住中央的馬或主教。';
  }
  if(id===2||id===9){
    const p=friends.find(p=>!game.isAttacked(p.square,side))||friends[0];
    if(p)return label(p)+' 被 '+game.attackers(p.square,rival(side))[0]+' 盯上了。'+
      (id===2?'誰能回頭保護它？':'它能走到哪個安全的格子？');
    if(id===2)return '暫時沒人盯著你的同伴。出發前想一想，到了新位置誰能守著你？';
  }
  if(id===3){
    const m=moves.find(m=>m.captured);
    if(m)return '看 '+m.to+'！你能吃子，對方又能不能吃回來？';
  }
  if(id===4){
    if(moves.some(m=>m.isQueensideCastle()||m.isKingsideCastle()))return '城門打開了！現在可以王車易位。先看哪一邊更安全。';
    return '看看 '+king(game,side).square+' 的王，前面的兵還能替它擋住攻擊嗎？';
  }
  if(id===8)return '對方的王在 '+king(game,rival(side)).square+'，哪個出口能用你的棋封住？';
  if([5,6,7,10].includes(id)){
    const m=moves.find(m=>feat(id,m));
    if(m)return ['我發現','看仔細，'][id%2]+m.from+' 的'+names[m.piece]+' 有機會'+
      ({5:'捉雙，同時攻擊兩枚棋',6:'將軍',7:'形成絕對牽制',10:'一步將死'})[id]+'。你能找出落點嗎？';
  }
  return voices[id-1];
}

export const companionName=id=>id===1?levelOf(id).name:levelOf(id).title;
