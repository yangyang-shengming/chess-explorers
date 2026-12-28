import { boardURL, planLabel } from './track.js?v=tracks-1';
import { icon } from './3d/icons.js?v=realm-4';
import { startTour } from './3d/tour.js?v=tracks-1';
import { chapterPages, renderChapter, bindChapter } from './chapter-zero.js?v=arena-link-1';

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
  ['../', 'flag', '學生闖關', '練習課堂指定題目'],
  ['../arena/', 'magic', '學生對戰站', '棋境遠征・AI 對戰與覆盤', true],
];
export const boardRoutes = {
  flat: './3d/?view=flat#start',
  orbit: './3d/#start',
  walk: './3d/?view=walk#start',
  magic: './3d/?fx=1#start',
};
const coverage = './3d/?fx=1&coverage=1#start';
const demo = './3d/?fx=1#demo';
const boards = [
  [boardRoutes.flat, '傳統 2D', '俯視全盤，逐格講解走法'],
  [boardRoutes.orbit, '立體 3D', '旋轉棋盤，用第一人稱看攻防'],
  [boardRoutes.magic, '魔法對戰', '看立體棋子出招，擊碎對手'],
];
const links = (items, kind) => `<div class="gate-${kind}">${items.map(([href,title,copy]) =>
  `<a href="${href}" class="gate-card"><span class="gate-art" aria-hidden="true"></span>
    <span class="gate-label"><strong>${title}</strong>${icon('arrow')}<span>${copy}</span></span></a>`
).join('')}</div>`;
const quick = items => `<div class="gate-links">${items.map(([href,symbol,title,description,newTab]) =>
  `<a href="${href}"${newTab ? ` target="_blank" rel="noopener" aria-label="${title}，${description}（另開分頁）"` : ''}>${icon(symbol)}<span><strong>${title}</strong><small>${description}</small></span>${icon(newTab ? 'arrow' : 'right')}</a>`
).join('')}</div>`;

const homeTour = [
  ['教師入口', '#live', '一鍵上課', '選好堂次與教室設備，按「開始上課」。大螢幕會帶出互動題目，只有黑板時可先印出整堂的帶課單。'],
  ['教師入口', '#overview', '準備一堂課', '依年級、人數和上課時間排出流程。點發光的卡片或「繼續導覽」認識下一個功能。'],
  ['教師入口', '#stories', '講一個故事', '依課次找故事，用動畫開場，或讓全班先猜下一步。'],
  ['課堂工具', '#materials', '列印講義', '學生版有六道練習題，教師版附提示與解答。'],
  ['課堂工具', '#classroom', '課堂工具', '兩人可以共用一台裝置對弈。賽後回看棋步，也能登記實體對局的結果。'],
  ['課堂工具', '../', '學生闖關', '讓學生從這裡選題，自己在棋盤上練習。'],
  ['課堂工具', '../arena/', '學生對戰站', '這是孩子回家玩的「棋境遠征」。另開分頁就能體驗 AI 對戰、覆盤和每日挑戰，原本的備課頁會保留。'],
  ['課堂工具', '#guide', '備課導覽', '想複習備課流程，可以從這裡分段看示範。'],
  ['選棋盤', '#boards', '用棋盤示範', '現在點這張卡，進入選棋盤的畫面。'],
];
const pickerTour = [
  ['示範棋盤', boardRoutes.orbit, '立體 3D', '拖曳棋盤就能換角度，看棋子怎麼互相保護。點發光的卡片或「繼續導覽」。'],
  ['示範棋盤', boardRoutes.magic, '魔法對戰', '看每枚棋子的招式，帶全班比較它們怎麼走、怎麼吃。'],
  ['示範捷徑', coverage, '攻擊線與熱點圖', '用攻擊線找出哪些棋子盯著同一格，再切到熱點圖，比較雙方各有幾枚。'],
  ['示範捷徑', boardRoutes.walk, '踏上棋盤', '用第一人稱站在棋盤上。點小地圖，就能換個位置觀察。'],
  ['示範捷徑', demo, '示範吃子', '不用先擺棋。播放吃子動畫，還可以暫停讓全班討論。'],
  ['示範捷徑', '#home', '回入口', '想換成備課、找故事或印講義，從這裡回教師入口。'],
  ['開始走棋', boardRoutes.flat, '傳統 2D', '點這張卡，進入俯視棋盤走第一步。稍後也會練習切換 3D。'],
];

let stopTour;
function guidePortal(app, picker,plan) {
  stopTour?.();
  const steps = picker ? pickerTour : homeTour;
  const onward = picker ? boardURL('./3d/?view=flat&tour=1#start',plan) : '#boards/tour';
  const target = href => '.gate a[href="' + href + '"]';
  const last = picker ? boardRoutes.flat : '#boards';
  const routeFor = href => href.startsWith('./3d/') ? boardURL(href,plan) : href;
  const original = routeFor(last);
  const card = app.querySelector(target(original));
  // Only the final card continues the tour. Restore its ordinary route on exit or Back.
  card.setAttribute('href', onward);
  stopTour = startTour(steps.map(([group, href, title, text]) => ({
    target: href === '#home' ? '.gate-head nav a[href="#home"]' : target(href === last ? onward : routeFor(href)),
    info: href !== last, group, title, text,
  })), {
    onExit() {
      card.setAttribute('href', original);
      window.removeEventListener('pagehide', stopTour);
      stopTour = undefined;
    },
  });
  window.addEventListener('pagehide', stopTour, {once:true});
}

export function showPortal(app, key, focus, destination, diagram, plan) {
  stopTour?.();
  stopTour = undefined;
  const chapter = chapterPages.includes(key);
  const active = chapter || ['home', 'boards', 'tour'].includes(key);
  document.body.classList.toggle('at-gate', active);
  document.querySelector('meta[name="theme-color"]').content = active ? '#0b1631' : '#f4f7f4';
  if (!active) return false;
  const picker = key === 'boards';
  const title = picker ? '選擇示範棋盤' : '今天想做什麼？';
  const brand = `<a href="${picker ? '#home' : '#welcome'}" class="gate-brand">${crest}<span>棋盤探險隊<small>CHESS EXPLORERS</small></span></a>`;
  if (chapter) {
    app.innerHTML = renderChapter(key, brand, diagram,plan);
    if (app.querySelector) stopTour = bindChapter(app,plan);
    if (focus) {
      window.scrollTo(0,0);
      app.querySelector('h1').focus({preventScroll:true});
    }
    return true;
  }
  document.title = (picker ? title + '｜' : '') + '棋盤探險隊｜教師入口';
  app.innerHTML = `<div class="gate">
    <header class="gate-head">${brand}<nav aria-label="網站導覽">
      ${picker ? '' : '<a class="gate-live" href="#live">' + icon('play') + '一鍵上課</a>'}
      ${picker ? '<a href="#home">' + icon('left') + '回入口</a>' : '<a href="#guide">' + icon('book') + '備課導覽</a>'}
      <a href="${picker ? '#boards/tour' : '#tour'}" class="ch-tour-link">${icon('compass')}新手導覽</a>
    </nav></header>
    <section class="gate-body">
      <div class="gate-kicker">${picker ? '棋盤王國' : '<a class="chapter-return" href="#chapter-0">第零章・學習地圖導覽 ' + icon('right') + '</a>'}
        ${plan && !picker ? `<a class="gate-plan" href="#welcome">${planLabel(plan)} · 改選</a>` : ''}
      </div>
      <h1 tabindex="-1">${title}</h1>
      ${picker ?
        links(boards,'boards') + quick([
          [coverage,'coverage','攻擊線與熱點圖','比較每格的控制數'],
          [boardRoutes.walk,'walk','踏上棋盤','從小兵的高度看世界'],
          [demo,'play','示範吃子','選一枚棋子看它出招'],
        ]) : links(destinations,'destinations') + quick(shortcuts)}
    </section>
  </div>`;
  if (focus) {
    window.scrollTo(0,0);
    app.querySelector('h1').focus({preventScroll:true});
  }
  if (plan && picker) {
    for (const link of app.querySelectorAll('a[href^="./3d/"]')) {
      link.setAttribute('href',boardURL(link.getAttribute('href'),plan));
    }
  }
  const guide = app.querySelector?.('.ch-tour-link');
  if (guide) {
    guide.onclick = event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      guidePortal(app, picker,plan);
    };
    if (key === 'tour' || picker && destination === 'tour') {
      history.replaceState(history.state, '', picker ? '#boards' : '#home');
      guidePortal(app, picker,plan);
    }
  }
  return true;
}
