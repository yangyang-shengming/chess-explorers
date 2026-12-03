import { readFile, writeFile } from 'node:fs/promises';
import { lessons, exercises } from '../course.js';
import { startPuzzle, markTargets } from '../rules.js';
const names = { q: '皇后', r: '車', b: '主教', n: '馬' };

function describeMove({ from, to, promotion }) {
  return from + ' 到 ' + to + (promotion ? '，升成' + names[promotion] : '');
}

function answerFor(exercise) {
  const position = startPuzzle(exercise);
  if (exercise.mark) return [...markTargets(position, exercise)].sort().join('、');
  if (exercise.choice) return exercise.choice.options.find(({ value }) => value === exercise.choice.correct).label;
  if (exercise.anyLegal) return position.moves({ verbose: true }).map(describeMove).join('；');
  if (exercise.line) {
    return exercise.line.flatMap(({ solution, reply }) => [
      '白方 ' + describeMove(solution),
      ...(reply ? ['黑方 ' + describeMove(reply)] : []),
    ]).join('，');
  }
  return exercise.solution ? describeMove(exercise.solution) : '';
}

const aligned = exercises.map((exercise) => ({
  id: exercise.id,
  title: exercise.title,
  fen: startPuzzle(exercise).fen(),
  focus: exercise.target ?? exercise.mark?.from ?? exercise.solution?.from ?? exercise.line?.[0].solution.from,
  answer: answerFor(exercise),
  explain: exercise.line ? exercise.line.at(-1).success : exercise.success,
}));
const course = { lessons: lessons.map(({ number, title, topic, intro, exercises }) => ({ number, title, topic, intro, exercises })), exercises: aligned };
const output = new URL('../teacher/course-data.js', import.meta.url);
const contents = '// Generated from the public site by scripts/sync-course.mjs.\nexport const course = ' + JSON.stringify(course, null, 2) + ';\n';
if (process.argv.includes('--check')) {
  if ((await readFile(output, 'utf8')).replace(/\r\n/g, '\n') !== contents) throw new Error('Teacher course data is out of sync.');
} else {
  await writeFile(output, contents);
}
