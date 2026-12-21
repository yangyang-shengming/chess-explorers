import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../vendor/chess.js';
import {feat,pinMessage} from '../arena/companions.js';
import {examples} from '../arena/examples.js';

function demonstrate(chapter) {
  const {fen,move}=examples[chapter-1];
  const game=new Chess(fen);
  game.move(move);
  return game;
}

test('each chapter shows a legal white move recognised by its own mission', () => {
  assert.equal(examples.length,10);
  for(const [i,{fen,move,before,after,arrows}] of examples.entries()){
    const game=new Chess(fen);
    assert.equal(game.turn(),'w');
    assert.equal(game.isGameOver(),false);
    for(const color of ['w','b']){
      const [king]=game.findPiece({color,type:'k'});
      assert.equal(game.isAttacked(king,color==='w'?'b':'w'),false);
    }
    const played=game.move(move);
    assert.equal(played.lan,move);
    assert.ok(feat(i+1,played),'chapter '+(i+1));
    assert.ok(before.includes(played.from) && after.includes(played.to));
    for(const [from,to] of arrows){
      assert.ok(game.get(from));
      assert.match(to,/^[a-h][1-8]$/);
      assert.notEqual(from,to);
    }
  }
});

test('the illustrated defensive reply, recapture and short castle work on the board', () => {
  const defended=demonstrate(2);
  defended.move('d5e4');
  assert.equal(defended.move('c3e4').captured,'p');
  assert.equal(demonstrate(3).move('c6d5').captured,'p');
  const castled=demonstrate(4);
  assert.deepEqual(castled.get('g1'),{color:'w',type:'k'});
  assert.deepEqual(castled.get('f1'),{color:'w',type:'r'});
});

test('the fork wins the queen after any reply and the pinned knight cannot move', () => {
  const fork=demonstrate(5);
  assert.ok(fork.isCheck() && !fork.isCheckmate());
  for(const reply of fork.moves()){
    fork.move(reply);
    assert.equal(fork.move('e5f7').captured,'q');
    fork.undo();
    fork.undo();
  }
  const pin=demonstrate(7);
  assert.equal(pin.get('c6').type,'n');
  assert.equal(pin.isCheck(),false);
  assert.deepEqual(pin.moves({square:'c6'}),[]);
  pin.remove('c6');
  assert.ok(pin.isCheck());
});

test('check, sealing escape squares and checkmate have different legal replies', () => {
  const check=demonstrate(6);
  assert.ok(check.isCheck());
  assert.ok(check.moves().includes('Kf7'));
  const sealed=demonstrate(8);
  assert.equal(sealed.isCheck(),false);
  assert.deepEqual(sealed.moves(),['Kg8']);
  assert.ok(demonstrate(10).isCheckmate());
});

test('absolute pin feedback agrees with the diagram, allows movement on the ray and ignores relative pins',()=>{
  const pin=demonstrate(7);
  const original=pin.fen();
  assert.match(pinMessage(pin,'c6'),/絕對牽制.*c6/);
  assert.match(pinMessage(pin,'c6','d4'),/絕對牽制/);
  assert.equal(pin.fen(),original);
  const rook=new Chess('4k3/8/8/8/8/8/4r3/4R2K b - - 0 1');
  assert.match(pinMessage(rook,'e2','a2'),/絕對牽制/);
  assert.equal(pinMessage(rook,'e2','e5'),'');
  assert.equal(pinMessage(rook,'e2','e1'),'');
  const queen=new Chess('k3q3/8/2n5/1B6/8/8/8/6K1 b - - 0 1');
  assert.equal(pinMessage(queen,'c6','d4'),'');
});
