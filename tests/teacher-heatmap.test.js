import assert from 'node:assert/strict';
import test from 'node:test';
import { heatLegend, heatmap } from '../teacher/3d/coverage.js';
import { Position } from '../teacher/3d/position.js';
import { exercises } from '../course.js';

test('熱點圖隨走棋、退棋與重播更新，單方圖例與格子對應', () => {
  const board = new Position();
  const start = heatmap(board.chess).heat;
  assert.equal(start.has('d5'), false);
  for (const side of ['w', 'b']) {
    const scale = heatLegend(side);
    for (const cell of heatmap(board.chess, side).heat.values()) {
      assert.equal(cell.fill, scale[cell[side] - 1][1][0]);
    }
  }
  board.tap('e2');
  board.tap('e4');
  const advanced = heatmap(board.chess).heat;
  assert.equal(advanced.get('d5').w, 1);
  board.undo();
  assert.deepEqual(heatmap(board.chess).heat, start);
  board.redo();
  assert.deepEqual(heatmap(board.chess).heat, advanced);
});

test('熱點圖區分無人控制、雙方平手和白方多一枚，單方篩選時重新計色', () => {
  const { chess } = new Position({ match: true, fen: '7k/8/8/2p5/8/2P1P3/8/K7 w - - 0 1' });
  const { heat } = heatmap(chess);
  const tie = heat.get('b4'), lead = heat.get('d4');
  assert.equal(heat.has('e4'), false); // 兵正前方
  assert.deepEqual([tie.w, tie.b], [1, 1]);
  assert.deepEqual([lead.w, lead.b], [2, 1]);
  assert.notEqual(lead.fill, tie.fill);
  assert.equal(lead.fill, heat.get('f4').fill); // 2 對 1 和 1 對 0 都領先一枚
  const white = heatmap(chess, 'w').heat, black = heatmap(chess, 'b').heat;
  assert.notEqual(white.get('d4').fill, white.get('b4').fill);
  assert.notEqual(white.get('b4').fill, black.get('b4').fill);
  assert.equal(black.has('f4'), false);
});

test('點選 e6 保留整張熱點圖，只疊上兩枚黑兵的箭頭，收線後只剩熱點', () => {
  const { chess } = new Position();
  const full = heatmap(chess);
  const focused = heatmap(chess, 'both', 'e6');
  assert.equal(focused.focus, 'e6');
  assert.deepEqual(focused.heat, full.heat);
  assert.deepEqual(focused.controls.get('e6').map(p => p.from).sort(), ['d7', 'f7']);
  assert.notEqual(full.heat.get('e6').fill, full.heat.get('c6').fill);
  assert.deepEqual(focused.rays.map(r=>[r.from,r.to]),[['d7','e6'],['f7','e6']]);
  assert.equal(focused.svg.match(/<path /g).length,2);
  assert.doesNotMatch(focused.svg,/<circle|<rect/);
  assert.deepEqual(focused.markers,[]);
  assert.deepEqual([full.svg,full.rays],['',[]]);
  assert.deepEqual(heatmap(chess,'both',null).heat,full.heat);
});

test('3B 點黑車只顯示兩條攻擊線和一條保護線，改點空格就截短車的射線', () => {
  const { chess } = new Position(exercises.find(item=>item.id==='3B'));
  const target = heatmap(chess,'both','e2');
  assert.deepEqual(target.rays.map(r=>[r.from,r.to,r.color,r.occupant]),[
    ['b2','e2','w','b'],['e1','e2','w','b'],['h5','e2','b','b'],
  ]);
  const shared=heatmap(chess,'both','c2');
  assert.deepEqual(shared.rays.map(r=>[r.from,r.to]),[['b2','c2'],['e2','c2']]);
  assert.deepEqual(shared.heat,target.heat);
  const idle=heatmap(chess,'both','d4');
  assert.deepEqual([idle.svg,idle.rays],['',[]]);
  assert.deepEqual(idle.heat,target.heat);
});

test('熱點圖各方數量和來源符合棋規引擎，包含保護、阻擋和被釘住的馬', () => {
  const { chess } = new Position({ match: true, fen: '4r2k/8/8/3p4/8/8/4N3/4K3 w - - 0 1' });
  const before = chess.fen();
  for (const filter of ['both', 'w', 'b']) {
    const { heat, controls } = heatmap(chess, filter);
    for (const file of 'abcdefgh') {
      for (let rank = 1; rank <= 8; rank++) {
        const square = file + rank;
        const w = filter === 'b' ? [] : chess.attackers(square, 'w');
        const b = filter === 'w' ? [] : chess.attackers(square, 'b');
        const cell = heat.get(square);
        const focused=heatmap(chess,filter,square);
        assert.deepEqual(focused.rays.map(r=>r.from).sort(),[...w,...b].sort(),square);
        assert.ok(focused.rays.every(r=>r.to===square && r.from!==square));
        assert.equal((focused.svg.match(/<path /g) || []).length,w.length+b.length);
        assert.deepEqual((controls.get(square) ?? []).map(p => p.from).sort(), [...w, ...b].sort(), square);
        if (!w.length && !b.length) assert.equal(cell, undefined, square);
        else {
          assert.deepEqual([cell.square, cell.w, cell.b, cell.occupied], [square, w.length, b.length, !!chess.get(square)]);
          assert.match(cell.fill, /^#[0-9a-f]{6}$/i);
        }
      }
    }
  }
  assert.equal(chess.fen(), before);
});
