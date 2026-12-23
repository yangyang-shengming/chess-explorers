// 課堂道具：一張空白棋盤，一張剪開用的卡片。兩個孩子一份，八堂共用。
import { pieceArt } from '../piece-art.js?v=pieces-4';
import { grid } from './paper-set.js?v=night-1';

const lines = {
  straight: '<path d="M50 14V86M50 14l-9 12M50 14l9 12M50 86l-9-12M50 86l9-12"/>',
  across: '<path d="M14 50H86M14 50l12-9M14 50l12 9M86 50l-12-9M86 50l-12 9"/>',
  slant: '<path d="M22 22 78 78M22 22v15M22 22h15M78 78V63M78 78H63M78 22 22 78M78 22H63M78 22v15M22 78h15M22 78V63"/>',
};
// 小盤面兩排四格：棋子寫成 [種類, 顏色, 直行, 橫排]，箭頭寫起點和終點。
const board = (pieces, [x1, y1, x2, y2] = []) => {
  const c = (n) => n * 30 + 15, far = Math.hypot(x2 - x1, y2 - y1), dx = (x2 - x1) / far, dy = (y2 - y1) / far;
  // 箭頭從棋子邊緣出發；終點有棋就停在它前面，空格就走到格子中間。
  const stop = pieces.some(([, , x, y]) => x === x2 && y === y2) ? 13 : 0;
  const squares = Array.from({ length: 8 }, (_, i) => `<rect x="${(i % 4) * 30}" y="${(i >> 2) * 30}" width="30" height="30" fill="${(i + (i >> 2)) % 2 ? '#c5d2ca' : '#fff'}"/>`).join('');
  const arrow = x1 === undefined ? '' : `<path d="M${c(x1) + dx * 13} ${c(y1) + dy * 13}L${c(x2) - dx * stop} ${c(y2) - dy * stop}" marker-end="url(#pr-tip)"/>`;
  return `<svg class="pr-strip" viewBox="-1 -1 122 62" aria-hidden="true"><defs><marker id="pr-tip" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="tip" d="M0 0 8 4 0 8z"/></marker></defs>${squares}<rect width="120" height="60" fill="none" stroke="#333"/>${pieces.map(([type, color, x, y]) => `<image href="${pieceArt(color, type)}" x="${x * 30 + 3}" y="${y * 30 + 3}" width="24" height="24"/>`).join('')}${arrow}</svg>`;
};
const arrows = (name) => `<svg class="pr-way" viewBox="0 0 100 100" aria-hidden="true">${lines[name]}</svg>`;
const check = [['r', 'b', 0, 0], ['k', 'w', 3, 0]];

export const cards = [
  { lesson: 1, title: '方向卡', use: '抽一張，照著方向走。', items: [
    { name: '直走', text: '車和皇后都可以', art: arrows('straight') },
    { name: '橫走', text: '車和皇后都可以', art: arrows('across') },
    { name: '斜走', text: '主教和皇后都可以', art: arrows('slant') },
  ] },
  { lesson: 2, title: '格子卡', use: '指著一格，選出對的卡。', items: [
    { name: '空格', text: '沒有棋，可以走過去', art: board([['n', 'w', 0, 1]], [0, 1, 2, 0]) },
    { name: '可吃', text: '對手的棋，走過去吃掉', art: board([['n', 'w', 0, 1], ['p', 'b', 2, 0]], [0, 1, 2, 0]) },
    { name: '自己的棋', text: '自己人在那裡，不能走', art: board([['n', 'w', 0, 1], ['p', 'w', 2, 0]]) },
  ] },
  { lesson: 3, title: '救王卡', use: '國王被將軍時，看哪一張能用。', items: [
    { name: '移王', text: '國王走到安全的格子', art: board(check, [3, 0, 3, 1]) },
    { name: '擋線', text: '派一枚棋站到中間。遇到馬不能用', art: board([...check, ['r', 'w', 2, 1]], [2, 1, 2, 0]) },
    { name: '吃子', text: '把攻擊國王的棋吃掉', art: board([...check, ['b', 'w', 1, 1]], [1, 1, 0, 0]) },
  ] },
  { lesson: 5, title: '升變卡', use: '沒有多的皇后，就把這張放在兵的旁邊。', items: [
    { name: '這枚兵變成白皇后', text: '', art: `<img src="${pieceArt('w', 'q')}" alt="">` },
    { name: '這枚兵變成黑皇后', text: '', art: `<img src="${pieceArt('b', 'q')}" alt="">` },
  ] },
];
// 哪幾堂會用到哪些道具，課程頁和備課清單都照這裡。
export const markers = { count: 8, lessons: [1, 2, 4, 5, 6, 7] };
export const blankLessons = [1, 4, 7, 8];
export const propLessons = [...new Set([...cards.map(({ lesson }) => lesson), ...markers.lessons, ...blankLessons])].sort();

export const blankPage = `<article class="ps-page pr-blank"><header><small>棋盤探險隊　課堂道具 1</small><h2>空白棋盤</h2><p>畫路線、圈格子、寫下棋子的位置。一張可以用四次。</p></header>
  <div class="pr-boards">${`<section>${grid}<p>名字 <u></u>第 <u class="short"></u> 堂</p></section>`.repeat(4)}</div></article>`;

const card = ({ name, text, art }) => `<li>${art}<h4>${name}</h4>${text ? `<p>${text}</p>` : ''}</li>`;
export const cardPage = `<article class="ps-page pr-cards"><header><small>棋盤探險隊　課堂道具 2</small><h2>剪開用的卡片</h2><p>兩個孩子一份。沿線剪開，收進信封，下次再用。</p></header>
  ${cards.map(({ lesson, title, use, items }) => `<section><h3>${title}<small>第 ${lesson} 堂　${use}</small></h3><ul class="pr-row${items.length === 2 ? ' two' : ''}">${items.map(card).join('')}</ul></section>`).join('')}
  <section><h3>標記片<small>第 ${markers.lessons.join('、')} 堂　放在格子上，標出要看的地方。</small></h3><ul class="pr-dots">${'<li></li>'.repeat(markers.count)}</ul></section></article>`;

if (typeof document !== 'undefined') {
  document.querySelector('#pages').innerHTML = blankPage + cardPage;
  addEventListener('afterprint', () => { delete document.body.dataset.only; });
  for (const button of document.querySelectorAll('[data-print]')) button.onclick = () => {
    document.body.dataset.only = button.dataset.print;
    print();
  };
}
