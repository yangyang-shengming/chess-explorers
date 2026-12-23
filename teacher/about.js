// 課程介紹：給補習班老師和家長。內容都取自備課資料，教案改了這裡就跟著改。
import { course } from './course-data.js';
import { plans } from './plans.js?v=night-1';
import { firstTime } from './first-time.js?v=night-1';
import { lessonTiming } from './timing.js?v=night-1';
import { checks } from './record.js?v=night-1';
import { pieceArt } from '../piece-art.js?v=pieces-4';

export function miniBoard({ fen, from, to, move, dots, line, hits, squares, title }) {
  const pieces = {};
  fen.split(' ')[0].split('/').forEach((row, y) => {
    let x = 0;
    for (const c of row) if (/\d/.test(c)) x += Number(c); else pieces['abcdefgh'[x++] + (8 - y)] = c;
  });
  const marks = (dots ?? line ?? hits ?? squares ?? move?.[1] ?? to ?? '').split(' ');
  const start = from ?? move?.[0];
  return `<div class="ab-board" role="img" aria-label="${title}">${Array.from({ length: 64 }, (_, i) => {
    const square = 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8)), piece = pieces[square];
    const names = [(i + Math.floor(i / 8)) % 2 && 'dark', square === start && 'focus', marks.includes(square) && 'mark', piece && 'taken'].filter(Boolean);
    return `<span class="${names.join(' ')}">${piece ? `<img alt="" src="${pieceArt(piece === piece.toUpperCase() ? 'w' : 'b', piece.toLowerCase())}">` : ''}</span>`;
  }).join('')}</div>`;
}

export const lessonCards = course.lessons.map(({ number, title }) => `<li>${miniBoard(firstTime[number].know[0])}
  <small>第 ${number} 堂</small><strong>${title}</strong><p>${plans[number].goal}</p><a href="./#lesson-${number}">看教案</a></li>`).join('');

export function timeRows(parts, grade = 'middle') {
  let start = 0;
  return parts.map(({ title, gradeMinutes }) => {
    const minutes = gradeMinutes[grade], from = start;
    start += minutes;
    return `<li><span>${from}–${start} 分</span><strong>${title}</strong><span>${minutes} 分鐘</span></li>`;
  }).join('');
}

// 示範表用前三堂要看的那件事，和全班學習紀錄同一份。
export const recordHead = `<tr><td></td>${[1, 2, 3].map(no => `<th scope="col">${checks[no]}</th>`).join('')}</tr>`;

if (typeof document !== 'undefined') {
  document.querySelector('#record').innerHTML = recordHead;
  document.querySelector('#lessons').innerHTML = lessonCards;
  document.querySelector('#time').innerHTML = timeRows(lessonTiming[1].core);
}
