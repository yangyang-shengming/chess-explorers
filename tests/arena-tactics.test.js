import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../vendor/chess.js';
import {swap,loot,waiting,threats,sound,wins,flights,worth,mateInOne} from '../arena/tactics.js';

const after=(fen,san)=>{const game=new Chess(fen);return game.move(san)};

test('an exchange is counted with legal captures, cheapest attacker first, and leaves the board alone',()=>{
  const game=new Chess('4k3/8/2p5/3p4/4P3/8/8/3QK3 w - - 0 1');
  const before=game.fen();
  assert.equal(swap(game,'d5'),1,'the pawn takes; taking back on d5 would cost Black a pawn to the queen');
  assert.equal(swap(new Chess('4k3/8/4p3/3p4/8/8/8/3QK3 w - - 0 1'),'d5'),0,'a queen does not take a guarded pawn');
  assert.equal(swap(game,'e8'),0);
  assert.equal(swap(game,'a1'),0);
  assert.equal(game.fen(),before);
  assert.deepEqual(game.history(),[]);
  // The bishop on d5 is guarded only by a pinned queen... which may still take.
  const pinned=new Chess('4k3/8/4p3/3q4/2B5/8/8/4R1K1 w - - 0 1');
  assert.equal(swap(pinned,'d5'),9,'the pinned pawn cannot take back');
  assert.equal(worth.k,0);
});

test('loot, threats and soundness agree about what is really hanging',()=>{
  const game=new Chess();
  for(const san of ['e4','d5','Nf3','dxe4'])game.move(san);
  const before=game.fen();
  assert.deepEqual(threats(game).map(p=>[p.square,p.loss,p.by]),[['f3',2,'e4']],'a knight for the pawn that takes it');
  assert.equal(loot(game),0,'nothing to win for White');
  assert.equal(loot(waiting(game)),2,'Black would win the knight for a pawn');
  assert.equal(game.fen(),before);
  assert.equal(waiting(new Chess('4k3/8/8/8/8/8/8/4K2r w - - 0 1')),null,'no free turn while in check');
  assert.equal(sound(after(before,'Ng5')),true);
  assert.equal(sound(after(before,'d4')),false,'the knight is still lost');
  assert.equal(sound(after('4k3/8/4p3/3b4/8/8/8/3QK3 w - - 0 1','Qxd5')),false,'a queen for a bishop');
  assert.equal(sound(after('4k3/8/8/3b4/8/8/8/3QK3 w - - 0 1','Qxd5')),true);
  assert.equal(sound(after('7k/5K2/8/6Q1/8/8/8/8 w - - 0 1','Qg6')),false,'stalemate throws the win away');
  assert.equal(sound(after('7k/5K2/8/6Q1/8/8/8/8 w - - 0 1','Qg7#')),true);
});

test('a fork wins only if every reply still loses material',()=>{
  assert.equal(wins(after('8/2q5/5k2/8/8/2N5/8/1K6 w - - 0 1','Nd5+')),true,'king and queen');
  assert.equal(wins(after('rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2','Qh5')),false,'two guarded pawns');
  assert.equal(wins(after('5r2/2q5/1r4k1/8/8/2N5/PPP5/1K6 w - - 0 1','Nd5')),false,'the reply is mate on the back rank');
  assert.equal(wins(after('4k3/8/8/1p1p4/8/2N5/8/4K3 w - - 0 1','Nxb5')),false,'one loose pawn is no fork');
});

test('mating replies outrank material and respect the fifty-move draw',()=>{
  const game=new Chess();
  for(const san of ['f4','e5','g3','exf4'])game.move(san);
  assert.equal(mateInOne(waiting(game)),undefined,'the pawn still covers h4');
  const grab=game.move('gxf4');
  const before=game.fen();
  assert.equal(loot(game),0);
  assert.equal(mateInOne(game).san,'Qh4#');
  assert.equal(sound(grab),false);
  assert.equal(game.fen(),before);
  const draw=new Chess(before.replace(/ 0 3$/,' 100 3'));
  assert.ok(draw.isDraw());
  assert.equal(mateInOne(draw),undefined);
});

test('flight squares are the legal king steps of the side to move',()=>{
  assert.deepEqual(flights(new Chess('7k/8/R7/8/8/8/8/6K1 b - - 0 1')).sort(),['g7','g8','h7']);
  assert.deepEqual(flights(new Chess('7k/R7/8/8/8/8/8/6K1 b - - 0 1')),['g8']);
  assert.equal(flights(new Chess()).length,0);
});
