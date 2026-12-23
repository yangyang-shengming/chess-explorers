import { course } from './course-data.js';

// 開課準備：依人數算出八堂課的教具和紙張。兩人一盤，單數就有一組三個人輪流。
const set = '棋盤和整副棋子';
export const needs = {
  1: { pair: [set, '方向卡', '兩枚標記片'] },
  2: { pair: [set, '格子卡', '標記片'] },
  3: { pair: [set, '救王卡'] },
  4: { pair: ['棋盤、兩枚國王、一枚皇后、一枚黑兵', '標記片'] },
  5: { pair: [set, '升變卡，或多一枚皇后', '標記片'], each: ['對局紀錄紙'] },
  6: { pair: [set, '標記片'] },
  7: { pair: ['棋盤、兩枚國王、一枚皇后', '標記片'] },
  8: { pair: [set], each: ['對局紀錄紙'] },
};

export function counts(value) {
  const kids = Math.min(60, Math.max(1, Math.round(Number(value)) || 12));
  const sets = Math.max(1, Math.floor(kids / 2));
  return { kids, sets, odd: kids > 1 && kids % 2 === 1, papers: [
    ['./worksheet.html', '練習單', '每人八張，一堂一張。第 8 堂那張是對局紀錄紙', kids * 8],
    ['./worksheet.html#lesson-8', '對局紀錄紙', '第 5 堂也會用到，每人再印一張', kids],
    ['./props.html', '課堂道具', `兩個人一份，一份兩張，共 ${sets} 份`, sets * 2],
    ['./take-home.html', '聯絡簿小卡', '一張剪八份，每堂印一次', Math.ceil(kids / 8) * 8],
    ['./certificate.html', '小棋手證書', '最後一堂發，每人一張', kids],
    ['./#lesson-1', '老師小抄', '一堂一張', 8],
    ['./#live/1', '帶課單', '一堂兩張，沒有投影也能照著教', 16],
    ['./moments.html', '臨場怎麼說', '放在講桌', 1],
    ['./record.html', '全班學習紀錄', '八堂用同一張', Math.ceil(kids / 20)],
  ] };
}

const when = [
  ['開課前一週', ['數棋子，一副要有 32 枚', '下面的紙一次印好，卡片先剪開', '每桌都能兩個人面對面坐', '確認教室有投影，沒有就印帶課單', '家裡沒有棋的孩子，每人印兩張<a href="./paper-set.html">紙棋組</a>']],
  ['每次上課前一天', ['看那一堂的五分鐘小抄', '打開一鍵上課，自己把題目走一次', '想好誰和誰一組']],
  ['孩子進教室前', ['棋盤擺好，右下角是淺色格', '投影開到第一頁', '講桌留一張小抄']],
];

function start() {
  const $ = id => document.getElementById(id);
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('chess-explorers:prep:v1')) || {}; } catch { /* 第一次用 */ }
  const done = new Set(Array.isArray(saved.done) ? saved.done : []);
  const keep = () => { try { localStorage.setItem('chess-explorers:prep:v1', JSON.stringify({ kids: $('kids').value, done: [...done] })); } catch { /* 存不了也能印 */ } };
  const box = (id, html) => `<label><input type="checkbox" data-id="${id}"${done.has(id) ? ' checked' : ''}><span>${html}</span></label>`;
  function draw() {
    const { kids, sets, odd, papers } = counts($('kids').value);
    $('when').innerHTML = when.map(([title, items], i) => `<div><h3>${title}</h3><ul>${items.map((text, k) => `<li>${box('w' + i + k, text)}</li>`).join('')}</ul></div>`).join('');
    $('kit').innerHTML = course.lessons.map(({ number, title }) => {
      const { pair, each = [] } = needs[number];
      return `<tr><th scope="row">${number}　${title}</th><td>${pair.map((item, i) => box('p' + number + i, item + (i ? '' : ` <b>${sets} 份</b>`))).join('')}</td><td>${each.map((item, i) => box('e' + number + i, `${item} <b>${kids} 張</b>`)).join('')}</td></tr>`;
    }).join('');
    $('groups').textContent = kids === 1 ? '只有一個孩子時，老師當他的對手。' : odd ? '人數是單數，有一組三個人：兩個人下，一個人當裁判，做完一題就換人。' : '有人請假變成單數時，三個人一組：兩個人下，一個人當裁判。';
    $('paper').innerHTML = papers.map(([href, name, how, count], i) => `<tr><td>${box('s' + i, `<a href="${href}">${name}</a>　${how}`)}</td><td>${count} 張</td></tr>`).join('');
    $('sheets').textContent = papers.reduce((sum, row) => sum + row[3], 0) + ' 張 A4';
  }
  if (saved.kids) $('kids').value = saved.kids;
  $('kids').oninput = () => { draw(); keep(); };
  $('content').addEventListener('change', (event) => {
    const { id } = event.target.dataset;
    if (!id) return;
    if (event.target.checked) done.add(id); else done.delete(id);
    keep();
  });
  $('clear').onclick = () => { done.clear(); keep(); draw(); };
  $('print').onclick = () => print();
  draw();
}
if (globalThis.document) start();
