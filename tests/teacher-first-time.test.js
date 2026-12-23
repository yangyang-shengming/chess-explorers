import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { course } from '../teacher/course-data.js';
import { firstTime } from '../teacher/first-time.js';
import { levels } from '../arena/levels.js';
import { livePlan } from '../teacher/live-model.js';
import { printPack } from '../teacher/live-print.js';
import { gradeBands } from '../teacher/timing.js';
import { classSizes } from '../teacher/planner.js';
import { sets } from '../arena/daily.js';

const list = (squares) => squares.split(' ').sort();
const withTurn = (fen, color) => new Chess(fen.replace(/ [wb] /, ' ' + color + ' '));

test('八堂課都有完整的第一次教小抄，回家練習連到真的題目或關卡', () => {
  assert.deepEqual(Object.keys(firstTime).map(Number), course.lessons.map(({ number }) => number));
  const exercises = new Set(course.exercises.map(({ id }) => id));
  for (const [number, guide] of Object.entries(firstTime)) {
    assert.equal(guide.know.length, Number(number) === 5 ? 4 : 3, number);
    assert.equal(guide.ask.length, 3, number);
    assert.equal(guide.open.length, 2, number);
    assert.equal(guide.slip.length, 2, number);
    const [, exercise] = guide.home.href.match(/^\.\.\/#(\w+)$/) ?? [];
    const [, level] = guide.home.href.match(/^\.\.\/arena\/\?level=(\d+)$/) ?? [];
    const practice = ['../stars.html#rook', '../stars.html#knight', ...Object.keys(sets).map((name) => '../arena/?page=' + name)];
    assert.ok(exercises.has(exercise) || levels.some(({ id }) => id === Number(level)) || guide.home.href === '../arena/' || practice.includes(guide.home.href), guide.home.href);
    if (exercise) assert.ok(course.lessons[number - 1].exercises.includes(exercise), number);
  }
});

test('小抄上的每個棋盤都符合棋規', () => {
  for (const [number, { know }] of Object.entries(firstTime)) {
    for (const board of know) {
      const name = number + ' ' + board.title;
      const position = new Chess(board.fen);
      // A side that has just moved can't still be standing in check.
      const waiting = position.turn() === 'w' ? 'b' : 'w';
      const king = position.findPiece({ type: 'k', color: waiting })[0];
      assert.equal(position.isAttacked(king, position.turn()), false, name);
      if (board.move) {
        const [from, to] = board.move;
        assert.ok(position.moves({ square: from, verbose: true }).some((move) => move.to === to), name);
      }
      if (!board.from) continue;
      const piece = position.get(board.from);
      if (board.dots) {
        const reach = withTurn(board.fen, piece.color).moves({ square: board.from, verbose: true }).map(({ to }) => to);
        assert.deepEqual(list(board.dots), [...new Set(reach)].sort(), name);
      }
      for (const square of [board.to, ...(board.line ?? board.hits ?? '').split(' ')].filter(Boolean)) {
        assert.ok(position.attackers(square, piece.color).includes(board.from), name + ' ' + square);
      }
      for (const square of (board.hits ?? '').split(' ').filter(Boolean)) {
        assert.notEqual(position.get(square).color, piece.color, name + ' ' + square);
      }
    }
  }
});

test('將死、逼和與馬叉的說明和盤面相同', () => {
  const after = ({ fen, move }) => { const game = new Chess(fen); game.move({ from: move[0], to: move[1], promotion: 'q' }); return game; };
  assert.ok(new Chess(firstTime[4].know[0].fen).isCheckmate());
  assert.ok(new Chess(firstTime[4].know[1].fen).isStalemate());
  assert.ok(new Chess(firstTime[3].know[0].fen).isCheck());
  assert.ok(new Chess(firstTime[3].know[2].fen).isCheck());
  assert.ok(new Chess(firstTime[6].know[1].fen).isCheck());
  const ending = firstTime[7].know[2];
  assert.ok(after(ending).isCheckmate());
  assert.ok(after({ ...ending, move: ['f5', 'f7'] }).isStalemate());
  assert.equal(after(firstTime[7].know[1]).fen().split(' ')[0], ending.fen.split(' ')[0]);
});

test('開場白對應的段落，在每一種課長和年級的流程裡都找得到', () => {
  for (const [number, { when, open }] of Object.entries(firstTime)) {
    for (const duration of [60, 90]) for (const { id } of gradeBands) {
      const { rows, options } = livePlan(`#live/${number}/go`, { duration, audience: id, size: classSizes[0].id });
      assert.equal(rows.filter(({ title }) => title === when).length, 1, `${number} ${duration} ${id}`);
      const pack = printPack({ lesson: course.lessons[number - 1], rows, options });
      assert.ok(pack.includes(open[0]), number);
    }
  }
});

test('「先考考自己」只在螢幕上蓋住答案，列印時答案一定都在', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../teacher/teacher.css', import.meta.url), 'utf8');
  const rule = '.quiz .first-answer:not(.seen) { display: none; }';
  assert.equal(css.split(rule).length, 2);
  assert.match(css.slice(0, css.indexOf(rule)).split('\n').at(-1), /^@media screen \{/);
  const code = readFileSync(new URL('../teacher/teacher.js', import.meta.url), 'utf8');
  // 三個常見問題和「容易講錯」的那句，都有答案和「看答案」按鈕。
  assert.equal(code.match(/class="first-answer">[^`]*?\$\{peek\}/g).length, 2);
});

test('小抄可以單獨印：按鈕、只印小抄的狀態和用完還原都在，窄版排版不影響紙本', async () => {
  const { readFile } = await import('node:fs/promises');
  const at = (name) => readFile(new URL('../teacher/' + name, import.meta.url), 'utf8');
  const [script, style] = [await at('teacher.js'), await at('teacher.css')];
  assert.match(script, /data-print-first>小抄印成一張 A4/);
  assert.match(script, /classList\.add\('print-first'\)/);
  assert.match(script, /'afterprint', \(\) => document\.body\.classList\.remove\('print-first'\)/);
  assert.match(style, /body\.print-first \.lesson-page > :not\(\.lesson-heading, \.first-time\)/);
  assert.match(style, /@media screen and \(max-width: 720px\) \{\s*\.first-know/);
});
