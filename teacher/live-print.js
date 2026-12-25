import { course } from './course-data.js';
import { Chess, DEFAULT_POSITION } from '../vendor/chess.js';
import { flatArt } from './3d/flat-pieces.js?v=realm-4';
import { programFor } from './program.js?v=welcome-1';
import { gradeBands } from './timing.js?v=welcome-1';
import { classSizes } from './planner.js?v=2';
import { openingSchedule, rules } from './welcome-slide.js?v=welcome-1';

const exercises = new Map(course.exercises.map(item => [item.id, item]));
const names = { k: '王', q: '后', r: '車', b: '主教', n: '馬', p: '兵' };
const supplies = {
  1: '方向卡、兩枚標記片、空白棋盤紙和鉛筆',
  2: '黑白兵各三枚、標記片和作答小紙條',
  3: '三張方法卡，分別寫「移王、擋線、吃子」',
  4: '兩王、一后、一枚黑兵和圈格用紙筆',
  5: '備用皇后或升變標記、回合記錄紙',
  6: '三枚標記片和紙筆',
  7: '兩王、一后、標記片和方格紙',
  8: '記錄原走法、威脅與替代走法的紙筆',
};

// A diagram alone cannot tell the class whether castling or en passant is available.
const historyCue = {
  '5A': '白王和白車都還沒走過。',
  '5C': '黑兵上一手剛從 d7 走到 d5。',
};
const turn = item => item.fen.split(' ')[1] === 'b' ? '黑方走' : '白方走';

export function setupText(id) {
  const item = exercises.get(id);
  if (!item) return '';
  if (item.fen === DEFAULT_POSITION) {
    return '照起始盤擺棋，白后 d1、白王 e1，黑后 d8、黑王 e8。白方走。';
  }
  const pieces = new Chess(item.fen).board().flat().filter(Boolean);
  const side = color => pieces.filter(piece => piece.color === color)
    .sort((a, b) => Number(b.type === 'k') - Number(a.type === 'k'))
    .map(p => names[p.type] + ' ' + p.square).join('、');
  return '白方擺' + side('w') + '。黑方擺' + side('b') + '。' + (historyCue[id] ?? '') + turn(item) + '。';
}

const text = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// Print a vector grid so the squares stay distinct even if the browser drops backgrounds.
function diagram(item) {
  const board = new Chess(item.fen).board();
  const indexes = [...'abcdefgh'];
  const labels = indexes.map((file, i) =>
    `<text x="6" y="${8 + 10 * i}">${8 - i}</text><text x="${15 + 10 * i}" y="88">${file}</text>`).join('');
  const cells = board.flatMap((rank, y) => rank.map((piece, x) => {
    const left = 10 * (x + 1), top = 10 * y;
    return `<rect x="${left}" y="${top}" width="10" height="10" stroke="#666" stroke-width=".12" fill="${(x + y) % 2 ? '#cecece' : '#fff'}"/>` +
      (piece ? `<image href="${flatArt(piece.color, piece.type)}" x="${left}" y="${top}" width="10" height="10"/>` : '');
  })).join('');
  return `<svg viewBox="0 0 91 91" role="img" aria-label="${setupText(item.id)}">
    <g text-anchor="middle" font-size="7.1" font-family="Arial" font-weight="bold">${labels}</g>
    ${cells}<rect x="10" width="80" height="80" fill="none" stroke="#222" stroke-width=".42"/>
  </svg>`;
}

function boardCard(group, compact) {
  const item = group[0];
  const shared = group.length > 1;
  const title = shared ? '起始盤' : item.title;
  const labels = group.map(e => e.id).join('、');
  let answer = text(item.answer || '先核對兩邊的王和后。');
  let explanation = item.explain ?? '';
  // As on the classroom board, accept every safe king move in these positions.
  if (item.id === '2A' || item.id === '3C') {
    const targets = new Chess(item.fen).moves({ verbose: true, piece: 'k' }).map(move => move.to);
    answer = '王可到 ' + targets.sort().join('、');
    if (item.id === '3C') explanation = '這盤只能移王。馬能跳過障礙，擋不住，白方也沒有棋能吃馬。';
  }
  if (item.id === '7A') answer = answer.split('，').join('<br>');
  const solution = shared
    ? group.map(e => `<strong>${e.id}　${text(e.answer || '自由對弈')}</strong>`).join('')
    : `<strong>${answer}</strong>${historyCue[item.id] ?? ''}${compact ? '' : text(explanation)}`;
  return `<figure>
    <figcaption><b>${labels}</b> ${text(title)}${compact ? '<br>' : ' · '}${turn(item)}</figcaption>
    ${diagram(item)}
    <div>${solution}</div>
  </figure>`;
}

export function printPack({ count, lesson, rows, options }) {
  const { number, title } = lesson;
  const { sources, lessonTiming } = programFor(count);
  const materials = sources[number].map(source => supplies[source]).join('、');
  const group = classSizes.find(({ id }) => id === options.size);
  const band = gradeBands.find(({ id }) => id === options.audience);
  const ids = [...new Set(rows.flatMap(row => row.cue.ids))];
  const groups = new Map();
  for (const id of ids) {
    const item = exercises.get(id);
    if (!groups.has(item.fen)) groups.set(item.fen, []);
    groups.get(item.fen).push(item);
  }
  const columns = groups.size > 4 ? Math.ceil(groups.size / 2) : groups.size === 3 ? 3 : 2;
  const header = (page, label) => `<header>
    <div>棋盤探險隊　／　${count} 堂版　／　${label}<b>教師用　${page} / 2</b></div>
    <h2>第 ${number} 堂　${text(title)}<small>${options.duration} 分鐘　${band.label}　${group.label}</small></h2>
  </header>`;
  return `<div class="live-print${rows.length > 7 ? ' lp-long' : ''}${groups.size > 4 ? ' lp-many' : ''}">
    <section>
      ${header(1, '黑板與實體棋盤')}
      <p><b>備品</b>　每組一副棋具，另備${materials}。</p>
      <p><b>分組</b>　${text(group.setup)}</p>
      <p><b>帶法</b>　${text(lessonTiming[number].grade[band.id])}</p>
      ${number === 1 ? `<div class="lp-opening">
        <p><b>開場</b>　${openingSchedule(rows[0].minutes)}</p>
        <p><b>老師的自我介紹</b>　我是＿＿＿＿老師。　<b>班規</b>　${rules.map((rule, i) => `0${i + 1} ${rule}`).join('　')}</p>
        <p><b>發放</b>　課前分裝，猜完再發棋具。先拿棋盤和一枚白車，其他棋子聽口令再拿。要寫答案時才發紙筆。</p>
      </div>` : ''}
      <table>
        <thead><tr><th>分鐘／圖號</th><th>黑板提問與實作口令</th><th>何時換下一段</th></tr></thead>
        <tbody>${rows.map(({ from, end, cue, advance }) =>
          `<tr><th>${from}–${end}<small>${cue.ids.join(' ')}</small></th>
           <td><strong>${text(cue.prompt)}</strong>${text(cue.physical)}</td>
           <td>${text(advance)}</td></tr>`).join('')}</tbody>
      </table>
      <p class="lp-foot">數字是上課後經過的分鐘。依圖號翻到第 2 頁看擺棋圖與解答。</p>
    </section>
    <section>
      ${header(2, '擺棋圖與教師解答')}
      <p>白方坐在第 1 排，右下角是淺色的 h1。先讓每人指格，再核對答案。</p>
      <div class="lp-boards${groups.size === 4 ? ' lp-pairs' : ''}" style="--lp-cols:${columns}">
        ${[...groups.values()].map(items => boardCard(items, groups.size > 4)).join('')}
        ${number === count ? `<div class="lp-record">
          <b>結業檢核</b><p>□ 自己擺盤　□ 輪流合法走子<br>□ 遇將救王　□ 分清將死與逼和</p>
          <b>復盤記錄</b><p>輪到哪一方　＿＿＿＿＿＿</p><p>原走法　＿＿＿ 到 ＿＿＿</p>
          <p>當時的威脅　＿＿＿＿＿＿</p><p>另一手　＿＿＿ 到 ＿＿＿</p>
        </div>` : ''}
      </div>
      <h3>逐段核對</h3>
      <ol>${rows.map(({ from, end, title, cue }) =>
        `<li><strong>${from}–${end} 分　${text(title)}</strong>${text(cue.note)}</li>`).join('')}</ol>
    </section>
  </div>`;
}
