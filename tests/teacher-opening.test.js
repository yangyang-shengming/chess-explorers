import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { prompts, startBoard } from '../teacher/opening.js';
import { lessonTiming } from '../teacher/timing.js';

const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');

test('第 1 堂先認識國王，不先考將死', () => {
  const last = prompts.find(p => p.title === '國王是哪一枚？');
  assert.equal(last.title, '國王是哪一枚？');
  assert.match(last.answer, /同一直排的兩頭/);
  assert.doesNotMatch(last.answer, /[a-h][1-8]/, '這時還沒教座標');
  assert.match(startBoard.fen, /^rnbqkbnr\/pppppppp\/8\/8\/8\/8\/PPPPPPPP\/RNBQKBNR w/);
  assert.equal(lessonTiming[1].core[0].title, '雙語破冰與找國王');
  assert.doesNotMatch(prompts.map(p => p.question + p.direction).join(''), /將死|checkmate|get out of check/);
});

test('老師看到的說明不用行話', async () => {
  const files = ['live-content', 'live-scenes', 'live-board', 'timing', 'planner', 'plans', 'activity-guide', 'first-time', 'opening'];
  for (const file of files) assert.doesNotMatch(await read(`teacher/${file}.js`), /首答|解將|短邊易位/, file);
});

test('使用導覽走到「上課」那一段，沒教過的老師可以先去從零開始', async () => {
  const { guideScenes } = await import('../teacher/guide-scenes.js');
  const { renderGuide } = await import('../teacher/guide.js');
  assert.deepEqual(guideScenes.map(({ label }) => label), ['選課', '排時間', '播棋步', '找教材', '上課']);
  assert.equal(guideScenes.at(-1).link, '#live/2');
  assert.match(renderGuide(), /href="\.\/start\.html">從零開始/);
});
