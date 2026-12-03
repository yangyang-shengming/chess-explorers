import { pieceArt } from './piece-art.js?v=pieces-2';

const files = 'abcdefgh';
const pieces = { queen: 'Q', blackKing: 'k', whiteKing: 'K', pawn: 'P', bishop: 'B', elephant: '🐘' };

function storyPiece(piece) {
  if (!piece) return '';
  if (piece === pieces.elephant) return '<span class="sv-elephant">🐘</span>';
  const type = piece.toLowerCase();
  return `<img class="sv-piece" src="${pieceArt(piece === type ? 'b' : 'w', type)}" alt="" aria-hidden="true">`;
}

function board(position, highlighted) {
  return `<div class="sv-board" aria-hidden="true">
    ${Array.from({ length: 64 }, (_, index) => {
      const file = index % 8;
      const rank = 8 - Math.floor(index / 8);
      const square = files[file] + rank;
      const piece = position[square] ?? '';
      return `<span data-square="${square}" class="sv-square ${(file + rank) % 2 === 1 ? 'sv-dark' : ''}${highlighted.includes(square) ? ' sv-mark' : ''}">
        ${storyPiece(piece)}
        ${file === 0 ? `<small class="sv-rank">${rank}</small>` : ''}
        ${rank === 1 ? `<small class="sv-file">${files[file]}</small>` : ''}
      </span>`;
    }).join('')}
  </div>`;
}

const queenSquares = (modern) => Array.from({ length: 64 }, (_, index) => {
  const file = index % 8;
  const rank = 8 - Math.floor(index / 8);
  const dx = Math.abs(file - 4);
  const dy = Math.abs(rank - 4);
  const valid = modern ? (dx + dy > 0 && (dx === 0 || dy === 0 || dx === dy)) : dx === 1 && dy === 1;
  return valid ? files[file] + rank : '';
}).filter(Boolean);

const boardScenes = {
  19: {
    title: '同一枚皇后，兩套走法',
    labels: ['古走法', '現代走法'],
    views: [false, true].map((modern) => ({
      position: { e4: pieces.queen },
      highlights: queenSquares(modern),
      caption: modern ? '現代皇后從 e4 橫、直、斜都能走。空棋盤上有 27 個落點。' : '古走法從 e4 朝任一斜角走一格，共有 4 個落點。',
    })),
  },
  20: {
    title: '古象與主教',
    labels: ['古象', '現代主教'],
    views: [
      { position: { c1: pieces.elephant, d2: pieces.pawn }, highlights: ['e3'], caption: '古象可斜跳兩格。中間 d2 有兵，仍可落在 e3。' },
      { position: { c1: pieces.bishop, d2: pieces.pawn }, highlights: ['d2'], caption: '現代主教沿斜線走。d2 的同色兵擋在路上，走不到 e3。' },
    ],
  },
  26: {
    title: '皇后只換一格',
    labels: ['皇后在 b6', '皇后在 b7'],
    views: [
      { position: { a8: pieces.blackKing, c7: pieces.whiteKing, b6: pieces.queen }, highlights: ['a7', 'b7', 'b8'], caption: '輪到黑方。黑王沒有受將，三個鄰格都走不了，結果是逼和。' },
      { position: { a8: pieces.blackKing, c7: pieces.whiteKing, b7: pieces.queen }, highlights: ['a8', 'b7'], caption: '輪到黑方。皇后攻擊 a8，白王保護 b7，黑王走不了也吃不到皇后，結果是將死。' },
    ],
  },
};

function boardFrame({ position, highlights, caption }) {
  return `${board(position, highlights)}<p class="sv-caption" role="status">${caption}</p>`;
}

export function renderStoryVisual(story) {
  if (story?.id === 69) {
    return `<section class="story-visual" data-story-visual="69">
      <h3>數字有多大</h3>
      <div class="sv-counts" aria-label="開局走法數">
        <div><strong>20</strong><span>白方第一手</span></div>
        <div><strong>400</strong><span>兩方各走一手</span></div>
      </div>
      <p class="sv-scale-title">用 10 的指數表示規模</p>
      <div class="sv-bar"><span>可觀測宇宙的原子　約 10<sup>80</sup></span><span aria-hidden="true" class="sv-bar-track"><span style="width:66.667%"></span></span></div>
      <div class="sv-bar"><span>香農估算的整局走法　約 10<sup>120</sup></span><span aria-hidden="true" class="sv-bar-track"><span style="width:100%"></span></span></div>
    </section>`;
  }
  const scene = boardScenes[story?.id];
  if (!scene) return '';
  return `<section class="story-visual" data-story-visual="${story.id}">
    <h3>${scene.title}</h3>
    <div class="sv-controls" role="group" aria-label="${scene.title}">
      ${scene.labels.map((label, i) => `<button type="button" data-visual-choice="${i}" aria-pressed="${i === 0}">${label}</button>`).join('')}
    </div>
    <div class="sv-frame">${boardFrame(scene.views[0])}</div>
  </section>`;
}

export function activateStoryVisual(root, story) {
  if (!boardScenes[story?.id]) return;
  const panel = root.querySelector('[data-story-visual="' + story.id + '"]');
  if (!panel) return;
  const controls = [...panel.querySelectorAll('[data-visual-choice]')];
  const frame = panel.querySelector('.sv-frame');
  function choose(event) {
    const button = event.target.closest('[data-visual-choice]');
    if (!button) return;
    const index = Number(button.dataset.visualChoice);
    frame.innerHTML = boardFrame(boardScenes[story.id].views[index]);
    controls.forEach((control) => control.setAttribute('aria-pressed', String(control === button)));
  }
  panel.addEventListener('click', choose);
  return () => panel.removeEventListener('click', choose);
}
