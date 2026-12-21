import test from 'node:test';
import assert from 'node:assert/strict';
import { Position } from '../teacher/3d/position.js';
import { pawnLessons, pawnMistake, captions } from '../teacher/3d/field.js';
import { breath, restPose } from '../teacher/3d/idle.js';
import { pawnReach } from '../teacher/3d/coverage.js';

function drill(id) {
  const lesson=pawnLessons.find(item=>item.id===id);
  assert.ok(lesson);
  return new Position(lesson);
}

test('正面相遇和左右斜吃都看得到攻擊方向，能落子的格數不同',()=>{
  for (const id of ['block','flank']) {
    const m=drill(id);
    m.tap('d4');
    assert.equal(pawnMistake(m),false);
    m.tap('d5');
    assert.equal(pawnMistake(m),true);
    assert.deepEqual([...pawnReach(m.chess,m.selected).controls.keys()].sort(),['c5','e5']);
    assert.deepEqual([...m.targets].sort(),id==='block'?[]:['c5','e5']);
    assert.equal(m.canUndo,false);
    assert.equal(m.chess.turn(),'w');
    assert.match(m.message,id==='block'?/換一枚/:/c5.*e5/);
  }
});

test('錯按直吃後可直接改走左或右，換手、退棋、重播都顯示相應提示',()=>{
  for (const target of ['c5','e5']) {
    const m=drill('flank');
    for (const square of ['d4','d5',target]) m.tap(square);
    assert.equal(pawnMistake(m),false);
    assert.equal(m.chess.turn(),'b');
    assert.equal(m.chess.get('d5').color,'b');
    assert.equal(m.chess.get(target).color,'w');
    assert.equal(m.confirmedMove,true);
    const message=m.message;
    m.tap(target);
    assert.equal(m.confirmedMove,false);
    assert.match(m.message,/輪到黑方/);
    m.undo();
    assert.equal(m.confirmedMove,false);
    assert.equal(m.chess.turn(),'w');
    m.redo();
    assert.equal(m.confirmedMove,true);
    assert.equal(m.message,message);
  }
});

test('過路兵練習中的攔截格只亮一手，退回衝刺後能換一種走法',()=>{
  const m=drill('pass');
  m.tap('d7');m.tap('d5');
  assert.equal(m.passedSquare,'d6');
  m.tap('e5');m.tap('d5');
  assert.match(m.message,/斜走到 d6/);
  m.tap('d6');
  assert.equal(m.chess.get('d5'),undefined);
  assert.equal(m.chess.get('d6').color,'w');
  assert.equal(m.passedSquare,null);
  m.undo();
  assert.equal(m.passedSquare,'d6');
  m.tap('e5');m.tap('e6');
  assert.equal(m.passedSquare,null);
  assert.equal(m.canRedo,false);
  assert.equal(m.chess.get('d5').color,'b');
});

test('特寫字幕指出衝過的格子、吃子方向與過路兵的實際落點',()=>{
  const frame={type:'p',from:'d7',to:'d5',sprint:true,progress:.65};
  assert.match(captions(frame)[1],/衝過 d6.*d5/);
  const capture={type:'p',victim:{},from:'d4',to:'c5'};
  assert.match(captions(capture)[1],/d4.*c5.*斜前方/);
  assert.match(captions({...capture,enPassant:true,from:'e5',to:'d6'})[1],/斜進 d6/);
});

test('每格呼吸各自錯開，重設時一般棋、盔甲棋和小兵回到基準姿勢',()=>{
  const amount=breath('d4',1);
  assert.notEqual(amount,breath('d5',1));
  assert.notEqual(amount,breath('d4',2));
  for (const pose of [false,true]) {
    const piece={userData:{pose},scale:{y:1},children:[{morphTargetInfluences:[0]}]};
    restPose(piece,amount);
    assert.notEqual(piece.scale.y,1);
    restPose(piece,0);
    assert.equal(piece.scale.y,1);
    assert.equal(piece.children[0].morphTargetInfluences[0],0);
  }
  const samples=[];
  const pawn={userData:{breathe:value=>samples.push(value)}};
  restPose(pawn,amount);
  restPose(pawn,0);
  assert.deepEqual(samples,[amount,0]);
});
