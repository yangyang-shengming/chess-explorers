import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {newDuel,playMove,undoTurn,canUndo,remember,pack,validEntry,unpack,coordinates,mistake,retryFrom} from '../arena/duel.js';
import {levels,levelOf} from '../arena/levels.js';
import {board} from '../arena/board.js';

function match(player,...moves) {
  const state=newDuel(10,player);
  for(const move of moves)playMove(state,move);
  return state;
}
test('student entry point has its own ten worlds with no teacher routes',()=>{
  const root=new URL('../arena/',import.meta.url);
  assert.equal(levels.length,10);
  assert.equal(levelOf(10).title,'終極魔王');
  assert.equal(levelOf(0).title,'橘貓騎士');
  assert.equal(new Set(levels.map(l=>l.realm)).size,10);
  for(const {id} of levels)for(const prefix of ['','face-']){
    assert.equal(readFileSync(new URL('art/'+prefix+id+'.webp',root)).toString('ascii',8,12),'WEBP');
  }
  for(const name of readdirSync(root).filter(s=>/\.(html|css|js)$/.test(s))){
    const code=readFileSync(new URL(name,root),'utf8');
    // Only the isolated renderer shares models and animation code.
    const exposed=name==='three-board.js'?code.replace(/^import \{[\w,]+\} from '\.\.\/teacher\/3d\/(board|pieces|regalia|shatter|spells|motion|cinema|camera|idle)\.js';/gm,''):code;
    assert.doesNotMatch(exposed,/teacher\/|備課|lesson-\d|class-records/);
  }
});
test('undo cancels a pending human move or a pair, with no replay of AI opening',()=>{
  for(const player of ['w','b']){
    const duel=player==='w'?match(player):match(player,'e4');
    assert.equal(canUndo(duel),false);
    const start=duel.game.fen();
    const next=player==='w'?['d4','Nf6']:['e5','Nf3'];
    playMove(duel,next[0]);
    undoTurn(duel);
    assert.equal(duel.game.fen(),start);
    next.forEach(m=>playMove(duel,m));
    undoTurn(duel);
    assert.equal(duel.game.fen(),start);
    assert.equal(duel.game.turn(),player);
  }
});
test('archive rebuilds legal game and handles checkmate and repetition from both sides',()=>{
  for(const player of ['w','b']){
    const duel=match(player,'f3','e5','g4','Qh4#');
    assert.equal(duel.end.result,player==='w'?'loss':'win');
    const saved=unpack(JSON.parse(JSON.stringify(pack(duel))));
    assert.deepEqual(saved.game.history(),duel.game.history());
    assert.deepEqual(saved.end,duel.end);
    assert.equal(canUndo(saved),false);
    assert.throws(()=>playMove(duel,'e4'));
  }
  const draw=match('w','Nf3','Nf6','Ng1','Ng8','Nf3','Nf6','Ng1','Ng8');
  assert.equal(unpack(pack(draw)).end.result,'draw');
});
test('retrying a critical move branches the game and preserves the original mate',()=>{
  const original=match('w','f3','e5','g4','Qh4#');
  const trial=retryFrom(original,3);
  assert.equal(trial.game.fen(),original.records[2].fen);
  assert.equal(canUndo(trial),false);
  playMove(trial,'e4');
  assert.equal(canUndo(trial),true);
  const resumed=unpack(pack(trial));
  undoTurn(resumed);
  assert.equal(canUndo(resumed),false);
  assert.equal(original.game.isCheckmate(),true);
  assert.throws(()=>retryFrom(original,2));
});
test('save and resume keep special move history',()=>{
  for(const moves of [
    ['e4','a6','e5','d5','exd6'],
    ['e4','e5','Nf3','Nc6','Bc4','Bc5','O-O'],
    ['a4','h5','a5','h4','a6','h3','axb7','hxg2','bxa8=N'],
  ]){
    const duel=match('w',...moves);
    assert.equal(unpack(pack(duel)).game.fen(),duel.game.fen());
  }
});
test('awakened mode survives archiving, resuming and retrying without upgrading legacy games',()=>{
  const duel=newDuel(10,'b',true);
  for(const san of ['f3','e5','g4'])playMove(duel,san);
  const [entry]=JSON.parse(JSON.stringify(remember([],duel)));
  const resumed=unpack(entry);
  assert.equal(resumed.awakened,true);
  playMove(resumed,'Qh4#');
  assert.equal(resumed.end.result,'win');
  const retry=unpack(pack(retryFrom(resumed,4)));
  assert.equal(retry.awakened,true);
  assert.equal(retry.practiceFrom,3);
  assert.equal(retry.game.fen(),duel.game.fen());
  assert.throws(()=>newDuel(9,'w',true),RangeError);
  for(const patch of [{level:9},{awakened:'true'},{awakened:null},{practiceFrom:4},{practiceFrom:-1}]){
    assert.equal(validEntry({...entry,...patch}),false);
    assert.throws(()=>unpack({...entry,...patch}));
  }
  delete entry.awakened;
  assert.equal(unpack(entry).awakened,false);
});
test('history limits, deduplication and malformed saved data',()=>{
  const duel=match('w','e4');
  let list=[];
  for(let i=1;i<=25;i++) list=remember(list,{...duel,id:i});
  assert.equal(list.length,20);
  assert.equal(list.at(-1).id,6);
  assert.equal(remember(list,{...duel,id:19})[0].id,19);
  assert.equal(validEntry({...list[0],level:'<script>'}),false);
  assert.throws(()=>unpack({...list[0],moves:['e2e6']}));
});
test('orientation, legal moves, check and suggestion overlay',()=>{
  const duel=match('w');
  assert.deepEqual(coordinates('w').reverse(),coordinates('b'));
  const html=board(duel.game,'w',{selected:'b1',interactive:true});
  assert.equal(html.match(/data-square=/g).length,64);
  assert.equal(html.match(/，可走/g).length,2);
  assert.match(mistake(duel.game,'b1','b3'),/L 形/);
  const check=match('w','f3','e5','g4','Qh4#');
  assert.match(board(check.game,'b'),/白王，被將軍/);
  assert.match(board(duel.game,'b',{arrow:{from:'d2',to:'d4'}}),/class="advice"/);
});

test('沒贏的對局用一句話說明原因，贏了不多話', async () => {
  const { afterword, newDuel, playMove, outcome } = await import('../arena/duel.js?v=night-1');
  const after = (moves, player) => {
    const duel = newDuel(4, player);
    for (const san of moves.split(' ')) playMove(duel, san);
    return [duel, afterword(duel)];
  };
  const mated = 'f3 e5 g4 Qh4#';
  assert.match(after(mated, 'w')[1], /AI 覆盤/);
  assert.equal(after(mated, 'b')[1], '');
  const stuck = 'e3 a5 Qh5 Ra6 Qxa5 h5 h4 Rah6 Qxc7 f6 Qxd7+ Kf7 Qxb7 Qd3 Qxb8 Qh7 Qxc8 Kg6 Qe6';
  assert.match(after(stuck, 'w')[1], /^對方沒被將軍.*留一格/);
  assert.match(after(stuck, 'b')[1], /^你沒被將軍/);
  assert.match(after('Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8', 'w')[1], /三次/);
  // 一步都沒走就認輸，沒有棋可以覆盤。
  const quit = newDuel(4, 'w');
  quit.end = outcome(quit.game, 'w', true);
  assert.equal(afterword(quit), '');
});
