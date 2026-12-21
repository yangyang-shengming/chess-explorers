import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {newDuel, playMove, undoTurn, retryFrom} from '../arena/duel.js';
import {bossWin, strengthLeft, awakenedKing, reveal, phasePicker} from '../arena/boss.js';
import {createParty} from '../arena/companions.js';

test('the life meter follows captured enemies, undo, and checkmate in either phase',()=>{
  for (const awakened of [false,true]){
    const duel=newDuel(10,'w',awakened);
    assert.equal(strengthLeft(duel),16);
    for (const m of ['e4','d5','exd5','Qxd5']) playMove(duel,m);
    assert.equal(strengthLeft(duel),15);
    undoTurn(duel);
    assert.equal(strengthLeft(duel),16);
    const victory=newDuel(10,'b',awakened);
    for (const m of ['f3','e5','g4','Qh4#']) playMove(victory,m);
    assert.equal(strengthLeft(victory),0);
    assert.equal(bossWin(victory),true);
    const retry=retryFrom(victory,4);
    playMove(retry,'Qh4#');
    assert.equal(bossWin(retry),false);
  }
});

test('the second phase has art and a full life of its own without a new campaign slot',()=>{
  assert.equal(awakenedKing.id,10);
  for (const prefix of ['','face-']){
    assert.ok(statSync(new URL('../arena/art/'+prefix+awakenedKing.art+'.webp',import.meta.url)).size>0);
  }
  const party=createParty(null,[]);
  const duel=newDuel(10,'b');
  for (const m of ['f3','e5','g4','Qh4#']) playMove(duel,m);
  assert.ok(party.enlist(duel));
  const message=reveal(true,party);
  assert.match(message,/迎戰覺醒魔王/);
  assert.match(message,/鐘聲 1 \/ 10/);
  assert.equal((message.match(/class="life"/g)||[]).length,2);
  assert.match(phasePicker(true,false),/data-do="ascend" aria-pressed="true"/);
});
