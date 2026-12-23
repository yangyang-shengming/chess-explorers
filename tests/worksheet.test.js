import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { course } from '../teacher/course-data.js';
import { puzzle, sheet, sheets, solution } from '../teacher/worksheet.js?v=night-1';

const exercise = (id) => course.exercises.find((item) => item.id === id);
const tasks = Object.entries(sheets).flatMap(([number, { tasks = [] }]) => tasks.map(([id, kind, ask, , view]) => ({ number: Number(number), id, kind, ask, view })));

test('八堂都有練習單，第 1 到 7 堂各三題，第 8 堂是對局紀錄', () => {
  assert.deepEqual(Object.keys(sheets).map(Number), course.lessons.map(({ number }) => number));
  for (const { number, title } of course.lessons) {
    const child = sheet(number), key = sheet(number, true);
    assert.ok(child.includes(title) && !child.includes('undefined') && !key.includes('undefined'));
    assert.equal(child.match(/class="ws-board"/g).length, number === 8 ? 1 : 4);
    assert.doesNotMatch(child, /class="(arrow|dot|ring)"|ws-key/, `第 ${number} 堂學生版不能印出答案`);
    assert.match(key, /ws-key/);
  }
});

test('解答版的箭頭是合法走法，打點的格子一格不多、一格不少', () => {
  for (const { id, kind, view } of tasks) {
    const { fen, focus } = puzzle(id, view), game = new Chess(fen), moves = game.moves({ verbose: true }), found = solution(id, kind, view);
    if (kind === 'arrow') assert.ok(moves.some(({ from, to }) => from === found.arrows[0][0] && to === found.arrows[0][1]), id);
    if (kind === 'dots') {
      const from = focus ?? moves.find(({ piece }) => piece === 'k').from;
      assert.deepEqual([...found.dots].sort(), [...new Set(moves.filter((move) => move.from === from).map(({ to }) => to))].sort(), id);
    }
    if (kind === 'choice') assert.equal(found.choice, game.isCheckmate() ? '將死' : game.isStalemate() ? '逼和' : '還能繼續走', id);
  }
});

test('紙本問法和局面相符：將死、吃子、易位、升變、過路兵和馬叉', () => {
  const play = (id) => { const game = new Chess(puzzle(id).fen), [from, to] = solution(id, 'arrow').arrows[0]; return [game.move({ from, to, promotion: 'q' }), game]; };
  assert.ok(play('4A')[1].isCheckmate());
  assert.equal(play('3B')[0].captured, 'r');
  assert.equal(play('2G')[0].captured, 'p');
  assert.equal(play('6B')[0].captured, 'p');
  assert.ok(play('5A')[0].isKingsideCastle());
  assert.deepEqual(solution('5A', 'arrow').arrows, [['e1', 'g1'], ['h1', 'f1']]);
  assert.equal(play('5B')[0].promotion, 'q');
  assert.ok(play('5C')[0].isEnPassant());
  for (const id of ['6A', '6B']) assert.ok(play(id)[1].inCheck(), id);
  const threatened = new Chess(puzzle('6W').fen);
  assert.deepEqual(solution('6W', 'circle').rings.map((square) => threatened.attackers(square, 'b').length > 0), [true]);
});

test('1B 只有主教能一步到菱形，3B 只有白車能吃掉黑車', () => {
  const into = (id, target) => new Chess(puzzle(id).fen).moves({ verbose: true }).filter(({ to }) => to === target).map(({ piece }) => piece);
  assert.deepEqual(into('1B', 'd4'), ['b']);
  assert.deepEqual(into('3B', 'd2'), ['r']);
});

test('練習單的盤面和課堂不同，問法、答案和說明一起換邊', () => {
  for (const { id, view } of tasks) assert.equal(puzzle(id, view).fen === exercise(id).fen, id === '5A', id);
  assert.match(sheet(2), /想一想，c5 為什麼不能去/);
  assert.match(sheet(1, true), /白車沿著 e 欄走到 e6/);
  assert.match(sheet(7), /白皇后要去 c5 還是 b4/);
  assert.notEqual(puzzle('4B', 'turn').fen, puzzle('4B').fen);
  for (const { id, view } of tasks) if (view === 'turn') assert.doesNotMatch(exercise(id).fen.split(' ')[0], /p/i, '有兵的盤面不能上下顛倒');
});
