import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../vendor/chess.js';
import {standing,scoreText,scorePage} from '../arena/score.js';

test('the score is the material left on the board, seen from the player',()=>{
  const start=new Chess();
  assert.deepEqual(standing(start,'w'),{mine:39,theirs:39,lead:0,extra:{mine:[],theirs:[]}});
  assert.equal(scoreText(0),'平手');
  // White has won a knight for two pawns.
  const game=new Chess('r1bqkbnr/pppppppp/8/8/8/8/PPPP1P1P/RNBQKBNR w KQkq - 0 1');
  const white=standing(game,'w'),black=standing(game,'b');
  assert.equal(white.lead,1);
  assert.equal(black.lead,-1);
  assert.deepEqual(white.extra,{mine:['n'],theirs:['p','p']});
  assert.deepEqual(black.extra,{mine:['p','p'],theirs:['n']});
  assert.equal(scoreText(white.lead),'領先 1 分');
  assert.equal(scoreText(black.lead),'落後 1 分');
  assert.equal(game.fen(),'r1bqkbnr/pppppppp/8/8/8/8/PPPP1P1P/RNBQKBNR w KQkq - 0 1');
});

test('an even trade changes nothing, a promotion counts as the new piece and kings never score',()=>{
  const traded=new Chess('rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w KQkq - 0 1');
  assert.deepEqual(standing(traded,'b'),{mine:30,theirs:30,lead:0,extra:{mine:[],theirs:[]}});
  const promoted=new Chess('4k3/8/8/8/8/8/8/QQ2K3 w - - 0 1');
  assert.equal(standing(promoted,'w').lead,18);
  assert.deepEqual(standing(promoted,'w').extra.mine,['q','q']);
  assert.equal(standing(new Chess('4k3/8/8/8/8/8/8/4K3 w - - 0 1'),'w').mine,0);
});

test('the explanation shows both totals, the difference and why points are not the result',()=>{
  const game=new Chess('r1bqkbnr/pppppppp/8/8/8/8/PPPP1P1P/RNBQKBNR w KQkq - 0 1');
  const ahead=scorePage(standing(game,'w'),'w','松果神偷');
  assert.match(ahead,/<b>37<\/b>/);
  assert.match(ahead,/<b>36<\/b>/);
  assert.match(ahead,/松果神偷/);
  assert.match(ahead,/你領先 1 分/);
  assert.match(ahead,/子力落後.*將死.*獲勝/);
  assert.match(ahead,/皇后 <b>9<\/b>/);
  assert.match(scorePage(standing(game,'b'),'b','松果神偷'),/你落後 1 分/);
  assert.match(scorePage(standing(new Chess(),'w'),'w','橘貓騎士'),/雙方子力同分.*種類和數量都相同/);
});

test('one knight and three pawns have equal material without equal piece counts',()=>{
  const game=new Chess('4k3/ppp5/8/8/8/8/8/4K1N1 w - - 0 1');
  for(const side of ['w','b']){
    const score=standing(game,side);
    assert.equal(score.lead,0);
    const page=scorePage(score,side,'松果神偷');
    assert.match(page,/雙方子力同分.*各多了哪些棋子/);
    assert.doesNotMatch(page,/棋子一樣多|數量都相同/);
  }
});
