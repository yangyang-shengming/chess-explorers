import { course } from './course-data.js';
import { demoMotion } from './demo-motion.js?v=night-1';
import { buildTimeline, classSizes } from './planner.js?v=night-1';
import { gradeBands, lessonTiming } from './timing.js?v=night-1';
import { pieceArt } from '../piece-art.js?v=pieces-4';

const demoLesson = 2;
const options = { duration: 90, audience: 'mixed', size: 'medium' };

const lessonCards = course.lessons.slice(0, 3).map(({ number, title }) => `
  <div class="guide-mock-card${number === demoLesson ? ' is-target' : ''}">
    <small>第 ${number} 堂</small><strong>${title}</strong>
  </div>`).join('');

const previewTimeline = buildTimeline(lessonTiming[demoLesson], options);
const bars = previewTimeline.map(({ title, minutes }, index) => {
  const phase = index === 0 ? 'warmup'
    : index <= 2 ? 'teach'
    : index === previewTimeline.length - 1 ? 'finish'
    : title.startsWith('休息') ? 'break' : 'practice';
  return `<span data-phase="${phase}" style="--minutes:${minutes}"></span>`;
}).join('');

const fields = [
  ['課長', `${options.duration} 分鐘`],
  ['對象', gradeBands.find(({ id }) => id === options.audience).label],
  ['人數', classSizes.find(({ id }) => id === options.size).label],
].map(([label, value]) => `
  <div class="guide-mock-field"><small>${label}</small><strong>${value}</strong></div>`).join('');

const [start, jump] = demoMotion[demoLesson].frames;
const files = 'abcdefgh';
const positions = start.fen.split(' ')[0].replaceAll('/', '').replace(/[1-8]/g, (count) => '.'.repeat(Number(count)));
const squares = [...positions].map((piece, index) => {
  const col = index % 8;
  const row = Math.floor(index / 8);
  const coordinate = files[col] + (8 - row);
  const squareClasses = ['guide-mock-square'];
  if ((col + row) % 2) squareClasses.push('is-dark');
  if (coordinate === jump.from) squareClasses.push('is-origin');
  if (coordinate === jump.to) squareClasses.push('is-destination');
  return `<span class="${squareClasses.join(' ')}"></span>`;
}).join('');

const chessPieces = [...positions].map((piece, index) => {
  if (piece === '.') return '';
  const col = index % 8;
  const row = Math.floor(index / 8);
  const type = piece.toLowerCase();
  const image = pieceArt(piece === type ? 'b' : 'w', type);
  return `<span class="guide-mock-piece${piece === 'N' ? ' is-knight' : ''}" style="--col:${col};--row:${row}"><img src="${image}" alt="" aria-hidden="true"></span>`;
}).join('');

export const guideScenes = [
  {
    id: 'lessons', label: '選課', title: '選要帶的那一堂',
    caption: '在備課總覽選一堂。每張課程卡都列出本堂要練的棋步或觀念。',
    link: '#overview', labelLink: '打開備課總覽',
    visual: `
      <div class="guide-mock guide-mock-lessons" aria-hidden="true">
        <p class="guide-mock-label">備課總覽</p>
        <div class="guide-mock-cards">${lessonCards}</div>
      </div>`,
  },
  {
    id: 'timeline', label: '排時間', title: '排出適合這一班的時間軸',
    caption: '選課長、對象和人數。點彩色區塊，就能展開該活動的帶法和換段提示。',
    link: '#lesson-2/flow', labelLink: '試排第 2 堂',
    visual: `
      <div class="guide-mock guide-mock-plan" aria-hidden="true">
        <p class="guide-mock-label">上課時間安排</p>
        <div class="guide-mock-fields">${fields}</div>
        <div class="guide-mock-timeline">${bars}</div>
      </div>`,
  },
  {
    id: 'demo', label: '播棋步', title: '把棋步播給學生看',
    caption: '打開「動畫棋盤」可以播放或逐步切換。這一幕示範白馬從 d4 跳到 f5，旁邊的兵留在原位。',
    link: '#lesson-2/demo-visual', labelLink: '看完整跳馬示範',
    visual: `
      <div class="guide-mock guide-mock-chess" aria-hidden="true">
        <p class="guide-mock-label">動畫棋盤</p>
        <div class="guide-mock-board">${squares}${chessPieces}</div>
      </div>`,
  },
  {
    id: 'resources', label: '找教材', title: '找教材，也找一個能講的故事',
    caption: '從「共用教材」拿講義，或從「故事庫」找一則能接成課堂活動的故事。',
    link: '#stories', labelLink: '打開故事庫',
    visual: `
      <div class="guide-mock guide-mock-library" aria-hidden="true">
        <div class="guide-mock-resources">
          <span class="guide-mock-resource">共用教材</span>
          <span class="guide-mock-resource is-target">故事庫</span>
        </div>
        <div class="guide-mock-note">
          <strong>有一枚車正在咬盾牌</strong>
          <div class="guide-mock-note-body">看館藏棋子，再試著在棋盤上擺出車的位置。</div>
        </div>
      </div>`,
  },
  {
    id: 'live', label: '上課', title: '按「一鍵上課」，照著帶',
    caption: '大螢幕給孩子看，「帶課提示」給你看：這一段說哪一句、答案是什麼、還剩幾分鐘。下課再選要傳給家長的話。',
    link: '#live/2', labelLink: '打開第 2 堂的一鍵上課',
    visual: `
      <div class="guide-mock guide-mock-library" aria-hidden="true">
        <div class="guide-mock-resources">
          <span class="guide-mock-resource is-target">大螢幕</span>
          <span class="guide-mock-resource">帶課提示</span>
        </div>
        <div class="guide-mock-note">
          <strong>04:59　跟孩子說</strong>
          <div class="guide-mock-note-body">馬走 L 形，可以跳過別的棋子。</div>
        </div>
      </div>`,
  },
];
