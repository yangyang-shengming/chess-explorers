import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { course } from '../teacher/course-data.js';
import { gradeBands } from '../teacher/timing.js';
import { classSizes } from '../teacher/planner.js';
import { livePlan, activityPages, sceneAt } from '../teacher/live-model.js';
import { allAsks, allReplies, allScenes, askFor, liveTitles, pageReply } from '../teacher/live-scenes.js';
import { exercises } from '../course.js';
import { afterClass, lobby, panel, stage } from '../teacher/live-view.js';
import { parentMessage } from '../teacher/parent-message.js';
import { recaps } from '../lesson-recap.js';
import { sceneModel, staticScene } from '../teacher/live-board.js';

const names = { k: '王', q: '后', r: '車', b: '主教', n: '馬', p: '兵' };
const plans = course.lessons.flatMap(({ number }) => [60, 90].flatMap((duration) => gradeBands.map(({ id }) =>
  livePlan(`#live/${number}/go`, { duration, audience: id, size: classSizes[0].id }))));
const stageOf = (number, title) => plans.filter(({ lesson }) => lesson.number === number)
  .flatMap(({ rows }) => rows).find((row) => row.title === title);
const find = (number, title, index = 0) => allScenes.filter((scene) => scene.number === number && scene.title === title)[index];
const reach = (scene, from) => new Chess(scene.fen, { skipValidation: true }).moves({ square: from, verbose: true }).map(({ to }) => to);
const tapAll = (scene, squares) => { const model = sceneModel(scene); for (const square of squares.split(' ')) model.tap(square); return model; };

test('每個示範盤都屬於真的上課段落，棋子和老師的口令一致', () => {
  for (const scene of allScenes) {
    const row = stageOf(scene.number, scene.title);
    assert.ok(row, scene.title);
    const words = [scene.label, scene.answer, row.cue.prompt, row.cue.task, row.cue.physical, row.cue.note].join('，');
    for (const piece of new Chess(scene.fen, { skipValidation: true }).board().flat().filter(Boolean)) {
      const kept = piece.type === 'k' && /沿用|擺回/.test(row.cue.physical);
      const mentioned = words.includes(piece.square) || kept || row.cue.ids.length || scene.race || scene.label.startsWith('參考題');
      assert.ok(mentioned, `${scene.title} ${names[piece.type]} ${piece.square}`);
    }
    assert.match(staticScene(scene), /lb-grid/);
  }
  // 回答只會出現在題目盤，或沒有盤面的口頭段落。
  for (const { number, title } of allReplies) {
    const row = stageOf(number, title);
    assert.ok(row && (row.cue.ids.length || activityPages(row)[0] === 'task'), title);
  }
});

test('要擺棋的段落在大螢幕和黑板模式都有棋盤，可以逐頁翻到', () => {
  for (const { rows, track } of plans) for (const row of rows) {
    const pages = activityPages(row, track);
    row.cue.scenes.forEach((scene, i) => {
      assert.equal(sceneAt(row, 'scene' + (i + 1)), scene);
      assert.ok(pages.includes('scene' + (i + 1)));
      assert.ok(activityPages(row, 'board').includes('scene' + (i + 1)));
    });
    assert.equal(sceneAt(row, 'task'), undefined);
    const askedToSetUp = /擺(?:白|黑)|空盤/.test(row.cue.physical) && !row.title.startsWith('休息');
    if (askedToSetUp) assert.ok(row.cue.ids.length + row.cue.scenes.length, row.title);
  }
});

test('示範盤的答案符合棋規', () => {
  assert.ok(reach(find(1, '車能走到哪裡'), 'b2').includes('b6'));
  assert.deepEqual(reach(find(1, '車能走到哪裡', 1), 'b2').filter((square) => square[0] === 'b').sort(), ['b1', 'b3']);
  const bishop = reach(find(1, '換新盤自己走一步'), 'c1');
  assert.ok(bishop.includes('b2') && !bishop.includes('f4'));
  assert.ok(reach(find(1, '撤一路標再換終點'), 'c1').includes('f4'));
  assert.ok(!reach(find(1, '撤一路標再換終點'), 'c1').includes('f5'));
  const last = reach(find(1, '口說理由與收棋'), 'c3');
  assert.ok(last.includes('c4') && !last.includes('c6'));
  assert.ok(!reach(find(1, '各組出一道走法題'), 'b2').includes('b7'));
  assert.deepEqual(reach(find(2, '落點分類並換角色'), 'b1').sort(), ['a3', 'c3']);
  assert.deepEqual(reach(find(2, '兵的前進與吃子'), 'e2'), []);
  assert.deepEqual(reach(find(2, '兵的前進與吃子', 1), 'd4'), ['d5']);
  assert.deepEqual(reach(find(2, '設一個角落馬題'), 'a1'), ['b3']);
  assert.deepEqual(reach(find(2, '獨立馬題與收棋'), 'h1'), ['g3']);
  assert.ok(reach(find(3, '把攻擊棋換成馬'), 'f1').includes('f4'));
  const rescue = find(3, '陌生局面救王與收棋');
  assert.ok(new Chess(rescue.fen).inCheck() && reach(rescue, 'b1').includes('d3') && reach(rescue, 'd2').includes('c2'));
  for (const [number, title] of [[4, '皇后挪一格再判斷'], [4, '交換真假將死盤'], [4, '新盤個別作答與收棋']]) {
    assert.ok(new Chess(find(number, title).fen).isStalemate(), title);
    assert.ok(new Chess(find(number, title, 1).fen).isCheckmate(), title);
  }
  const pawn = new Chess(find(4, '加入一枚黑兵').fen);
  assert.ok(!pawn.isStalemate() && pawn.moves({ verbose: true }).every(({ piece }) => piece === 'p'));
  for (const i of [0, 1]) assert.ok(!reach(find(5, '易位條件對照', i), 'e1').includes('g1'));
  assert.deepEqual(reach(find(6, '角落馬複習'), 'h1').sort(), ['f2', 'g3']);
  const targets = (scene, from, to) => { const game = new Chess(scene.fen); game.move({ from, to });
    return game.board().flat().filter((piece) => piece?.color === 'b' && game.attackers(piece.square, 'w').includes(to)).length; };
  assert.equal(targets(find(6, '新盤找並驗證馬叉'), 'b3', 'd4'), 2);
  assert.equal(targets(find(6, '比較雙攻和單攻', 1), 'b3', 'd4'), 1);
  assert.equal(targets(find(6, '移一枚目標做反例', 1), 'b3', 'd4'), 1);
  assert.equal(targets(find(6, '指出兩個目標與收棋'), 'g3', 'e4'), 2);
  const after = (scene, from, to) => { const game = new Chess(scene.fen); game.move({ from, to }); return game.moves({ verbose: true }).map((move) => move.to); };
  assert.deepEqual(after(find(7, '皇后用一條線劃界'), 'd5', 'b5'), ['a8']);
  assert.deepEqual(after(find(7, '獨自說明收尾與收棋'), 'e5', 'g5'), ['h8']);
  assert.ok(reach(find(7, '白王走近保護皇后'), 'h8').includes('g7'));
  assert.ok(new Chess(find(7, '白王走近保護皇后', 1).fen).isCheckmate());
});

test('示範盤可以點選、換色、將軍提示，三兵渡河一次只走一格並判定勝負', () => {
  const free = tapAll(find(1, '車能走到哪裡'), 'b2 b6');
  assert.deepEqual(free.lastMove, { from: 'b2', to: 'b6' });
  free.tap('b6');
  assert.ok(free.targets.includes('b1'), '同一枚棋可以連續試走');

  const jump = tapAll(find(2, '兩跳送貨'), 'b1 c3');
  jump.tap('c3');
  assert.equal(jump.selected, null, '有兩個王時要輪流走');
  jump.tap('h8'); jump.tap('h7'); jump.tap('c3'); jump.tap('e4');
  assert.equal(jump.chess.get('e4').type, 'n');

  const fork = tapAll(find(6, '新盤找並驗證馬叉'), 'b3 d4');
  assert.equal(fork.visibleDanger.king, 'e6');
  assert.match(fork.message, /將軍/);

  const race = find(2, '三兵渡河');
  const start = tapAll(race, 'a2');
  assert.deepEqual(start.targets, ['a3']);
  const finished = tapAll(race, 'a2 a3 c7 c6 a3 a4 c6 c5 a4 a5 c5 c4 a5 a6 c4 c3 a6 b7 c3 b2 b7 b8');
  assert.ok(finished.complete);
  assert.match(finished.message, /白兵先到對岸/);
});

test('一段有好幾盤時，每一頁的說明都講眼前這一盤', () => {
  const kinds = { 王: 'k', 皇后: 'q', 后: 'q', 車: 'r', 主教: 'b', 馬: 'n', 兵: 'p' };
  const fenOf = (row, page) => sceneAt(row, page)?.fen ?? exercises.find(({ id }) => id === page).fen;
  const used = new Set();
  for (const { lesson, rows } of plans) for (const row of rows) {
    const pages = activityPages(row);
    // 有示範盤又不只一頁的段落，每一頁都要有自己的說明。
    if (pages.length > 1 && row.cue.scenes.length) for (const page of pages) assert.ok(askFor(lesson.number, row.title, page), `${row.title} ${page}`);
    for (const page of pages) if (askFor(lesson.number, row.title, page)) used.add([lesson.number, row.title, page].join());
  }
  for (const { number, title, page, ask } of allAsks) {
    assert.ok(used.has([number, title, page].join()), `用不到的說明：${title} ${page}`);
    assert.ok(ask.length <= 42, ask);
    const board = new Chess(fenOf(stageOf(number, title), page), { skipValidation: true });
    // 「白車在 b2」這種句子，棋盤上那一格就要真的有那枚棋。挪到、走到、換到的也一樣。
    for (const [, color, name, square] of ask.matchAll(/([白黑])(王|皇后|后|車|主教|馬|兵)(?:在|挪到|換到|走近到) ([a-h][1-8])/g)) {
      const piece = board.get(square);
      assert.deepEqual([piece?.color, piece?.type], [color === '白' ? 'w' : 'b', kinds[name]], `${title} ${page}：${ask}`);
    }
  }
});

test('沒有答案的段落不放揭曉解答，寫給老師的話不會投影給孩子', () => {
  for (const { lesson, rows } of plans) rows.forEach((row, index) => {
    if (activityPages(row)[0] !== 'task') return;
    const at = (revealed) => stage({ lesson, rows, index, page: 'task', revealed, guess: null, track: 'screen' }, () => '');
    assert.ok(!at(true).includes(row.cue.note), row.title);
    assert.equal(at(false).includes('揭曉解答'), Boolean(row.cue.reply), row.title);
    if (row.cue.reply) assert.ok(at(true).includes(row.cue.reply), row.title);
  });
});

test('下課時全班答一題，結束後給老師可以傳給家長的訊息', () => {
  for (const plan of plans) {
    const at = { ...plan, index: plan.rows.length - 1, page: 'task' };
    const closing = panel(at, 'finish');
    assert.ok(closing.includes(recaps[plan.lesson.number].dare[0]) && closing.includes(recaps[plan.lesson.number].dare[1]));
    const note = afterClass(plan.lesson, 'https://example.org/teacher/');
    assert.ok(note.includes(parentMessage(plan.lesson, 'https://example.org/teacher/')));
    assert.ok(lobby(plan, null, note).includes('id="parent-message"'));
    assert.ok(!lobby(plan, null).includes('id="parent-message"'));
  }
});

test('揭曉的答案有回答投影上的問題', async () => {
  const { Chess } = await import('../vendor/chess.js');
  const { course } = await import('../teacher/course-data.js');
  const { livePlan } = await import('../teacher/live-model.js');
  const reply = (lesson, title) => [60, 90].flatMap(duration => livePlan('#live/' + lesson, { duration, audience: 'middle', size: 'medium' }).rows).find(row => row.title === title).cue.reply;
  const board = new Chess(course.exercises.find(item => item.id === '3A').fen);
  const escapes = board.moves({ verbose: true, piece: 'k' }).map(move => move.to).sort();
  assert.deepEqual(reply(4, '複習救王').match(/[a-h][1-8]/g).sort(), escapes);
  assert.match(reply(7, '用 7A 停格預測再實走'), /^白王先走/);
  assert.match(reply(3, '找一條直線威脅'), /^黑車/);
  assert.match(reply(6, '6W 找對手威脅'), /^c3 的白主教/);
});

test('三兵渡河：吃光對方的兵算贏，兩邊都還有兵卻沒路走才是平手', () => {
  const race = allScenes.find(item => item.race);
  const play = moves => {
    const model = sceneModel(race);
    for (const move of moves.split(' ')) { model.tap(move.slice(0, 2)); model.tap(move.slice(2)); }
    return model;
  };
  const eaten = play('a2a3 a7a6 c2c3 a6a5 a3a4 c7c6 c3c4 b7b6 b2b3 b6b5 c4b5 c6b5 a4b5 a5a4 b3a4');
  assert.equal(eaten.complete, true);
  assert.equal(eaten.message, '黑兵全被吃光，白方贏！');
  const stuck = sceneModel({ fen: '8/8/8/p7/P7/8/8/8 w - - 0 1', race: true });
  assert.equal(stuck.message, '白方沒路可走，平手。');
});

test('同一段換題時，每一頁的答案和題名都對得上那一盤', () => {
  assert.match(pageReply(3, '桌上輪流驗證 3A、3B', '3B'), /白車去吃/);
  const rook = new Chess('7k/8/8/7b/8/8/1R2r3/4K3 w - - 0 1').moves().sort().join(' ');
  assert.equal(rook, 'Kd1 Kf1 Rxe2');
  const last = new Chess('3r3k/8/8/8/8/8/3K4/1B6 w - - 0 1').moves({ verbose: true }).filter(move => move.piece === 'k').map(move => move.to).sort();
  const said = allScenes.find(item => item.number === 3 && item.label === '最後一盤').answer;
  for (const square of last) assert.ok(said.includes(square), square);
  assert.doesNotMatch(liveTitles['3B'] + liveTitles['7A'], /吃掉|靠近/);
});
