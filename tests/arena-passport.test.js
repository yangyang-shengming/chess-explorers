import {test} from 'node:test';
import assert from 'node:assert/strict';
import {encode,decode} from '../arena/passport.js';
import {createParty} from '../arena/companions.js';
import {createGrowth} from '../arena/growth.js';
import {newDuel,playMove} from '../arena/duel.js';
import {journal,passportEntry,passportPage} from '../arena/journal.js';

const blank=()=>Array.from({length:10},()=>({wins:0,draws:0,losses:0}));
function memory(){
  const store=new Map();
  return {getItem:key=>store.get(key)??null,setItem:(key,value)=>store.set(key,value)};
}

test('an expedition code carries companions, seals, results and days, and nothing else',()=>{
  const levels=blank();
  levels[0]={wins:3,draws:1,losses:2};
  levels[4]={wins:1,draws:0,losses:200};
  const progress={party:{members:[1,2,5,10],seals:[1,5],active:5,defeatedAwakened:true},levels,days:[20811,20812,20815]};
  const code=encode(progress);
  assert.match(code,/^[0-9A-HJKMNP-TV-Z]{1,5}(-[0-9A-HJKMNP-TV-Z]{1,5})*$/);
  assert.ok(code.length<60,code);
  assert.deepEqual(decode(code),progress);
  const empty={party:{members:[],seals:[],active:null,defeatedAwakened:false},levels:blank(),days:[]};
  assert.deepEqual(decode(encode(empty)),empty);
  assert.ok(encode(empty).length<=20);
});

test('copying by hand is forgiven, a wrong character is not',()=>{
  const levels=blank();
  levels[2]={wins:2,draws:0,losses:5};
  const progress={party:{members:[1,3],seals:[3],active:1,defeatedAwakened:false},levels,days:[20811]};
  const code=encode(progress);
  assert.deepEqual(decode(' '+code.toLowerCase().replaceAll('-','  ')+'\n'),progress);
  assert.deepEqual(decode(code.replaceAll('0','O').replaceAll('1','l')),progress);
  for(let i=0;i<code.length;i++){
    if(code[i]==='-')continue;
    const other=code[i]==='7'?'8':'7';
    assert.throws(()=>decode(code.slice(0,i)+other+code.slice(i+1)),/核對/,'changed character '+i);
  }
  for(const junk of ['','hello','0000-0000',code.slice(0,-3),code+'A',null])assert.throws(()=>decode(junk),/核對|版本/);
  // A seal or an active companion without the companion is dropped.
  const odd=encode({party:{members:[2],seals:[2],active:2,defeatedAwakened:true},levels:blank(),days:[]});
  assert.equal(decode(odd).party.defeatedAwakened,false);
});

test('moving devices keeps the higher count per result and the latest 180 distinct challenge dates',()=>{
  const home=createGrowth(memory()), school=createGrowth(memory()), party=createParty(memory(),[]);
  const levels=blank();
  levels[0]={wins:3,draws:1,losses:2};
  const days=Array.from({length:181},(_,i)=>20000+i);
  home.adopt({levels,days});
  const code=encode({party:party.snapshot(),...home.carry()});
  const incoming=decode(code);
  assert.deepEqual(incoming.days,days.slice(1));
  assert.equal(home.snapshot().days,181);
  levels[0]={wins:2,draws:2,losses:1};
  school.adopt({levels,days:[20000]});
  school.adopt(incoming);
  assert.deepEqual(school.snapshot().levels[0],{level:1,wins:3,draws:2,losses:2,games:7});
  assert.equal(school.snapshot().days,181);
  assert.equal(school.snapshot().recent.length,0);
  for(const page of [passportPage(code),passportEntry()]){
    assert.match(page,/勝、和、負.*取較大/);
    assert.match(page,/保留 3 勝/);
  }
  for(const page of [journal(home.snapshot(),party,[]),passportEntry()]){
    assert.match(page,/最近 180 次/);
    assert.match(page,/棋譜和錯題留在原裝置/);
  }
});

test('entering a code merges two devices and entering it twice adds nothing',()=>{
  const first=memory(),second=memory();
  const home=createParty(first,[]),homeLog=createGrowth(first);
  const duel=newDuel(2,'b');
  for(const san of ['f3','e5','g4','Qh4#'])playMove(duel,san);
  assert.equal(home.enlist(duel),true);
  homeLog.record(duel);
  homeLog.daily('2026-12-23');
  const code=encode({party:home.snapshot(),...homeLog.carry()});

  const school=createParty(second,[]),schoolLog=createGrowth(second);
  const other=newDuel(1,'b');
  other.id=duel.id+1;
  for(const san of ['f3','e5','g4','Qh4#'])playMove(other,san);
  school.enlist(other);
  schoolLog.record(other);
  for(let i=0;i<2;i++){
    const carried=decode(code);
    assert.equal(school.merge(carried.party),true);
    assert.equal(schoolLog.adopt(carried),true);
  }
  assert.deepEqual(school.snapshot().members,[1,2]);
  assert.equal(school.active,1,'the companion already walking stays');
  const totals=schoolLog.snapshot('2026-12-23');
  assert.equal(totals.wins,2);
  assert.equal(totals.games,2);
  assert.equal(totals.today,true);
  assert.equal(totals.streak,1);
  // Reloading the second device finds the merged progress.
  assert.deepEqual(createParty(second,[]).snapshot().members,[1,2]);
  assert.equal(createGrowth(second).snapshot('2026-12-23').wins,2);
});
