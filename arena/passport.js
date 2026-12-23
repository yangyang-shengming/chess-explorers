// An expedition code carries a player's progress to another device without an
// account: companions, bell seals, results per level and daily challenge days.
// Game records and personal drills stay on the device that made them.
const alphabet='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const version=1;
const levelCount=10;
export const dayLimit=180;

function varint(bytes,value){
  while(value>127){bytes.push(value&127|128);value=Math.floor(value/128)}
  bytes.push(value);
}
function fletcher(bytes){
  let a=0,b=0;
  for(const byte of bytes){a=(a+byte)%255;b=(b+a)%255}
  return [a,b];
}
const mask=ids=>ids.reduce((bits,id)=>bits|1<<id-1,0);
const ids=bits=>Array.from({length:levelCount},(_,i)=>i+1).filter(id=>bits&1<<id-1);

export function encode({party,levels,days}){
  const members=mask(party.members), seals=mask(party.seals);
  const bytes=[version,members&255,members>>8|(party.defeatedAwakened?4:0),seals&255,seals>>8|(party.active??0)<<2];
  const played=levels.map((row,i)=>row.wins+row.draws+row.losses?i+1:0).filter(Boolean);
  const which=mask(played);
  bytes.push(which&255,which>>8);
  for(const id of played)for(const key of ['wins','draws','losses'])varint(bytes,levels[id-1][key]);
  const recent=[...new Set(days)].sort((a,b)=>a-b).slice(-dayLimit);
  varint(bytes,recent.length);
  recent.forEach((day,i)=>varint(bytes,i?day-recent[i-1]:day));
  bytes.push(...fletcher(bytes));
  let text='',bits=0,value=0;
  for(const byte of bytes){
    value=value<<8|byte;bits+=8;
    while(bits>=5){text+=alphabet[value>>bits-5&31];bits-=5}
  }
  if(bits)text+=alphabet[value<<5-bits&31];
  return text.match(/.{1,5}/g).join('-');
}

// Forgive what a child copying by hand gets wrong: case, spaces, O and I or L.
export function decode(text){
  const clean=String(text??'').toUpperCase().replace(/[\s-]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1');
  const wrong=()=>new Error('這組密碼不完整或打錯了，請再核對一次。');
  if(clean.length<12||[...clean].some(c=>!alphabet.includes(c)))throw wrong();
  const bytes=[];
  let bits=0,value=0;
  for(const c of clean){
    value=value<<5|alphabet.indexOf(c);bits+=5;
    if(bits>=8){bytes.push(value>>bits-8&255);bits-=8}
  }
  // Bits left over in the last character must be empty, or a slip there
  // would go unnoticed.
  if(value&(1<<bits)-1)throw wrong();
  const [a,b]=bytes.splice(-2);
  const [x,y]=fletcher(bytes);
  if(a!==x||b!==y)throw wrong();
  if(bytes[0]!==version)throw new Error('這組密碼來自較新的版本，請先重新整理網頁。');
  let at=5;
  const read=()=>{
    let result=0,scale=1,byte;
    do{
      if(at>=bytes.length)throw wrong();
      byte=bytes[at++];
      result+=(byte&127)*scale;scale*=128;
    }while(byte&128);
    return result;
  };
  const members=ids(bytes[1]|(bytes[2]&3)<<8);
  const seals=ids(bytes[3]|(bytes[4]&3)<<8).filter(id=>members.includes(id));
  const active=bytes[4]>>2;
  const which=ids(bytes[at++]|(bytes[at++]&3)<<8);
  const levels=Array.from({length:levelCount},()=>({wins:0,draws:0,losses:0}));
  for(const id of which)for(const key of ['wins','draws','losses'])levels[id-1][key]=read();
  const days=[];
  for(let n=read(),i=0;i<n;i++)days.push(i?days[i-1]+read():read());
  if(at!==bytes.length||days.length>dayLimit)throw wrong();
  return {
    party:{members,seals,active:members.includes(active)?active:null,defeatedAwakened:!!(bytes[2]&4)&&members.includes(10)},
    levels,days,
  };
}
