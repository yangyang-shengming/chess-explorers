import test from 'node:test';
import assert from 'node:assert/strict';
import { course } from '../teacher/course-data.js';
import { lessonTiming } from '../teacher/timing.js';
import { liveCue } from '../teacher/live-content.js';
import { Chess } from '../vendor/chess.js';

test('每一段都有全班任務及不靠螢幕的口令，題號可對照本堂擺棋圖', () => {
  const available = new Set(course.exercises.map(q => q.id));
  const used = new Set();
  for (const { number } of course.lessons) {
    const { core, extension } = lessonTiming[number];
    for (const rows of [core, [...core, ...extension]]) {
      const cues = rows.map(({ title }) => {
        const cue = liveCue(number, title);
        assert.ok(cue, title);
        for (const key of ['prompt','task','physical','note']) assert.ok(cue[key].trim(), title + key);
        assert.doesNotMatch(cue.physical + cue.prompt + cue.note, /投影|網路|點擊|螢幕|網站|按「(?:重來|上一手|下一手)」/);
        assert.equal(cue.ids.length, new Set(cue.ids).size);
        for (const id of cue.ids) {
          assert.ok(available.has(id), id);
          used.add(id);
        }
        return cue;
      });
      const printed = new Set(cues.flatMap(c => c.ids));
      for (const { physical, note } of cues) {
        for (const ref of (physical + note).match(/[1-8][A-Z]/g) ?? []) {
          assert.ok(printed.has(ref), number + ' 的帶課單缺圖 ' + ref);
        }
      }
    }
  }
  assert.deepEqual(used, available);
});

// Reconstruct the new exit positions from the actual cues on both tracks,
// independently of the numbered puzzles used during the guided rounds.
function exitBoard(number, side = 'w') {
  const { title } = lessonTiming[number].core.at(-1);
  const cue = liveCue(number, title);
  const pieces = { 王: 'k', 后: 'q', 主教: 'b', 馬: 'n', 車: 'r', 兵: 'p' };
  function read(line) {
    const board = new Chess();
    board.clear();
    for (const [, team, name, square] of line.matchAll(/(白|黑)(王|后|主教|馬|車|兵)\s*([a-h][1-8])/g)) {
      assert.ok(board.put({ type: pieces[name], color: team === '白' ? 'w' : 'b' }, square));
    }
    board.setTurn(side);
    return board;
  }
  const position = read(cue.physical);
  assert.equal(read(cue.task).fen(), position.fen(), title);
  return position;
}

test('新盤檢核的兩種口令能重建相同局面，救王、逼和、馬叉與留門都成立', () => {
  const rescue = exitBoard(3);
  assert.ok(rescue.isCheck());
  rescue.move({ from: 'b1', to: 'd3' });
  assert.ok(!rescue.isAttacked('d2', 'b'));

  const trapped = exitBoard(4, 'b');
  assert.ok(trapped.isStalemate());
  trapped.put(trapped.remove('b3'), 'b2');
  assert.ok(trapped.isCheckmate());

  const fork = exitBoard(6);
  fork.move({ from: 'g3', to: 'e4' });
  assert.ok(fork.isCheck() && fork.isAttacked('c5', 'w'));
  fork.move({ from: 'd6', to: 'd7' });

  const escape = exitBoard(7);
  escape.move({ from: 'e5', to: 'g5' });
  assert.deepEqual(escape.moves(), ['Kh8']);
});
