import { course } from './course-data.js';
import { recaps } from '../lesson-recap.js?v=night-1';
import { pieceArt } from '../piece-art.js?v=pieces-4';
import { lessonCodes } from './lesson-codes.js?v=night-1';

const $ = (selector) => document.querySelector(selector);
const text = (value) => String(value).replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);
const today = new Date();
$('#date').value = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'), String(today.getDate()).padStart(2, '0')].join('-');

function show(moved) {
  const lesson = course.lessons.find(({ number }) => location.hash === '#lesson-' + number) ?? course.lessons[0];
  const { parent, dare, pieces = [] } = recaps[lesson.number];
  const guide = pieces.length ? `<span class="th-pieces">${pieces.map(([type, name]) => `<span><img src="${pieceArt('b', type)}" alt="">${name}</span>`).join('')}</span>` : '';
  const code = lessonCodes[lesson.number];
  const [, month, day] = $('#date').value.split('-').map(Number);
  const when = month ? `${month} 月 ${day} 日` : '　　月　　日';
  $('#tabs').innerHTML = course.lessons.map(({ number, title }) =>
    `<a href="#lesson-${number}" aria-label="第 ${number} 堂 ${text(title)}"${number === lesson.number ? ' aria-current="page"' : ''}>${number}</a>`).join('');
  $('#sheet').innerHTML = `<article class="th-card"><small><span>西洋棋課　第 ${lesson.number} 堂</span><span>${text($('#group').value.trim())}　${when}</span></small>
    <h2>${text(lesson.title)}</h2>
    <dl><dt>今天學了</dt><dd>${text(parent[0].replace('這堂的重點是', ''))}</dd>
      <dt>回家問問孩子</dt><dd>${text(parent[1])}${guide}</dd><dt>讓孩子考考你</dt><dd>${text(dare[0])}</dd></dl>
    <div class="th-code"><svg viewBox="-2 -2 ${code.size + 4} ${code.size + 4}" role="img" aria-label="本堂題目 QR code"><path fill="#000" d="${code.path}"/></svg>沒有棋盤<br>也能掃碼玩</div>
    <p class="th-ans">答案　問孩子：${text(parent[2])}<br>考考你：${text(dare[1])}</p><p class="th-note">老師想說：</p></article>`.repeat(8);
  document.title = `聯絡簿小卡｜第 ${lesson.number} 堂 ${lesson.title}`;
  if (moved) $('#tabs [aria-current]').focus({ preventScroll: true });
}

$('#tools').addEventListener('submit', (event) => { event.preventDefault(); print(); });
$('#tools').addEventListener('input', () => show(false));
window.addEventListener('hashchange', () => show(true));
// 跳至內容時留在同一堂。
$('.skip').onclick = (event) => { event.preventDefault(); $('#content').focus(); };
show(false);
