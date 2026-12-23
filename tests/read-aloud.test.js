import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bindReadAloud, spokenText } from '../read-aloud.js';

function setup(voices) {
  const marks = new Set(), handlers = {}, said = [];
  const button = { hidden: true, hasAttribute: (n) => marks.has(n), setAttribute: (n) => marks.add(n), removeAttribute: (n) => marks.delete(n), addEventListener: (type, run) => { handlers[type] = run; } };
  const speech = { getVoices: () => voices, cancel: () => said.push('停'), speak: (line) => said.push(line), addEventListener: (type, run) => { handlers[type] = run; } };
  globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  return { button, speech, handlers, said, marks };
}

test('格子唸成字母加數字，句尾補句號', () => {
  assert.equal(spokenText('送貨到 d6', '讓白王從 e2 走到 d3。'), '送貨到 D 6。讓白王從 E 2 走到 D 3。');
  assert.equal(spokenText('', undefined, '答對了！'), '答對了！');
});

test('按一下唸，再按一下停，換題也會停', () => {
  const { button, speech, handlers, said, marks } = setup([{ lang: 'zh-TW' }]);
  const stop = bindReadAloud(button, () => '白方走。', speech);
  assert.equal(button.hidden, false);
  handlers.click();
  assert.equal(said.at(-1).text, '白方走。');
  assert.equal(said.at(-1).lang, 'zh-TW');
  assert.ok(marks.has('data-reading'));
  handlers.click();
  assert.equal(said.at(-1), '停');
  assert.ok(!marks.has('data-reading'));
  handlers.click();
  stop();
  assert.ok(!marks.has('data-reading'));
});

test('沒有中文語音就不出現按鈕，語音清單晚到也會重新判斷', () => {
  const voices = [], { button, speech, handlers } = setup(voices);
  bindReadAloud(button, () => '', speech);
  assert.equal(button.hidden, false);
  voices.push({ lang: 'en-US' });
  handlers.voiceschanged();
  assert.equal(button.hidden, true);
  voices.push({ lang: 'cmn-Hant-TW' });
  handlers.voiceschanged();
  assert.equal(button.hidden, false);
  assert.doesNotThrow(() => bindReadAloud(button, () => '', null)());
});
