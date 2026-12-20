import { icon } from './3d/icons.js?v=realm-4';
import { mountTour } from './3d/tour.js?v=realm-4';

const crest = `<svg viewBox="0 0 48 54" width="43" height="48" fill="currentColor" aria-hidden="true">
  <path d="M24 1 45 9v16Q45 42 24 53 3 42 3 25V9Zm0 2L5 10v15q0 15 19 26 19-11 19-26V10Z" fill-rule="evenodd"/>
  <path d="M19 8l5 4C37 12 40 25 36 36H14c0-7 10-10 11-16-2 4-6 3-10 7l-4-3 9-11Zm0 10 4-1-1-1-3 1Zm10-2c6 5 2 12 5 17 1-7 1-13-5-17Z" fill-rule="evenodd"/>
  <path d="M14 38h22l-3 3H17Z"/></svg>`;

const destinations = [
  ['#overview', '準備一堂課', '依年級和人數安排上課時間'],
  ['#boards', '用棋盤示範', '選 2D 或 3D，帶全班一起走棋'],
  ['#stories', '講一個故事', '看動畫，或用問答帶孩子猜'],
];
const shortcuts = [
  ['#materials', 'print', '列印講義', '學生題本與教師解答'],
  ['#classroom', 'chart', '課堂工具', '雙人對弈、復盤與登記'],
  ['../', 'flag', '學生闖關', '讓孩子自己挑戰題目'],
];
export const boardRoutes = {
  flat: './3d/?view=flat#start',
  orbit: './3d/#start',
  walk: './3d/?view=walk#start',
  magic: './3d/?fx=1#start',
};
const tourRoutes = {
  ...boardRoutes,
  magic: './3d/?fx=1#demo',
  history: boardRoutes.flat,
  coverage: './3d/?view=flat&coverage=1#start',
  check: './3d/?view=flat#check',
  courses: './3d/?view=flat#3A',
};
const boards = [
  [boardRoutes.flat, '傳統 2D', '俯視全盤，逐格講解走法'],
  [boardRoutes.orbit, '立體 3D', '旋轉棋盤，用第一人稱看攻防'],
  [boardRoutes.magic, '魔法對戰', '看立體棋子出招，擊碎對手'],
];
const links = (items, kind) => `<div class="gate-${kind}">${items.map(([href,title,copy]) =>
  `<a href="${href}" class="gate-card"><span class="gate-art" aria-hidden="true"></span>
    <span class="gate-label"><strong>${title}</strong>${icon('arrow')}<span>${copy}</span></span></a>`
).join('')}</div>`;
const quick = items => `<div class="gate-links">${items.map(([href,symbol,title,description]) =>
  `<a href="${href}">${icon(symbol)}<span><strong>${title}</strong><small>${description}</small></span>${icon('right')}</a>`
).join('')}</div>`;

export function showPortal(app, key, focus) {
  const active = ['', 'home', 'boards', 'tour'].includes(key);
  document.body.classList.toggle('at-gate', active);
  document.querySelector('meta[name="theme-color"]').content = active ? '#0b1631' : '#f4f7f4';
  if (!active) return false;
  const tour = key === 'tour', picker = key === 'boards';
  const title = tour ? '新手導覽' : picker ? '選擇示範棋盤' : '今天想做什麼？';
  const brand = `<a href="#home" class="gate-brand">${crest}<span>棋盤探險隊<small>CHESS EXPLORERS</small></span></a>`;
  document.title = (tour || picker ? title + '｜' : '') + '棋盤探險隊｜教師入口';
  app.innerHTML = `<div class="gate${tour ? ' gate-tour' : ''}">
    <header class="gate-head">${brand}<nav aria-label="網站導覽">
      ${picker || tour ? '<a href="#home">' + icon('left') + '回入口</a>' : '<a href="#guide">' + icon('book') + '備課導覽</a>'}
      ${tour ? '<a href="#boards">' + icon('cube') + '選棋盤</a>' : '<a href="#tour" class="ch-tour-link">' + icon('compass') + '新手導覽</a>'}
    </nav></header>
    <section class="gate-body">
      <div class="gate-kicker">${tour ? '跟著動畫試一試' : picker ? '棋盤王國' : '教師入口'}</div>
      <h1 tabindex="-1">${title}</h1>
      ${tour ? '<div class="gate-instructions"></div>' : picker ?
        links(boards,'boards') + quick([
          [tourRoutes.coverage,'coverage','全場攻擊線','找出雙方都盯著的格子'],
          [boardRoutes.walk,'walk','踏上棋盤','從小兵的高度看世界'],
          [tourRoutes.magic,'play','示範吃子','選一枚棋子看它出招'],
        ]) : links(destinations,'destinations') + quick(shortcuts)}
    </section>
  </div>`;
  if (tour) mountTour(app.querySelector('.gate-instructions'), {
    onTry(view) { location.href = tourRoutes[view]; },
  });
  if (focus) {
    window.scrollTo(0,0);
    app.querySelector('h1').focus({preventScroll:true});
  }
  return true;
}
