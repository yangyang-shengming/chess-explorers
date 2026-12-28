import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../vendor/chess.js';
import {newDuel,playMove,pack,outcome} from '../arena/duel.js';
import {feat} from '../arena/companions.js';
import {canTrain,trainingTask} from '../arena/training.js';

function finished(level,player,line){
  const duel=newDuel(level,player);
  for(const san of line.split(' '))playMove(duel,san);
  duel.end=outcome(duel.game,player,true);
  return duel;
}

test('training returns to a missed move of the actual player and leaves the archived game untouched',async()=>{
  for(const [id,side,line,ply,answer] of [
    [7,'w','e4 Nc6 Nf3 d6 Bc4 e5',5,'f1b5'],
    [7,'b','d3 e5 Nc3 d6 e4 Nf6',4,'f8b4'],
    [5,'w','e4 e5 Nf3 Nc6 Bc4 Bc5 Ng5 d6 d3',9,'g5f7'],
  ]){
    const d=finished(id,side,line);
    const original=pack(d);
    const t=await trainingTask(d);
    assert.equal(t.ply,ply);
    assert.equal(t.fen,d.records[ply-1].fen);
    assert.equal(new Chess(t.fen).turn(),side);
    assert.ok(t.answers.includes(answer));
    assert.deepEqual(pack(d),original);
  }
});

test('no opportunity gives a separate example with verified solutions and no match credit',async()=>{
  for(const id of [5,7]){
    const d=finished(id,'b','e4 e5');
    const t=await trainingTask(d);
    assert.equal(t.ply,null);
    assert.ok(t.training && t.answers.length);
    assert.ok(t.answers.every(lan=>feat(id,new Chess(t.fen).move(lan))));
    assert.ok(!d.records.some(r=>r.fen===t.fen));
  }
});

test('do not offer a lesson for a skill already used or for a retry, a live game or an unrelated chapter',async()=>{
  const d=finished(7,'w','e4 Nc6 Nf3 d6 Bc4 e5');
  assert.ok(canTrain(d));
  for(const game of [{...d,practiceFrom:0},{...d,end:null},{...d,level:3},{...d,awakened:true},
    finished(7,'w','e4 Nc6 Nf3 d6 Bb5'),finished(7,'b','e4')]){
    assert.ok(!canTrain(game));
    assert.equal(await trainingTask(game),null);
  }
  assert.equal(await trainingTask(d,AbortSignal.abort()),null);
});
