import { pieceArt } from './piece-art.js?v=pieces-4';
import { bindReadAloud, spokenText } from './read-aloud.js?v=night-1';
import { deal, pieces, rating, reach, squares, whyStuck } from './stars-game.js?v=night-1';

const byId = (id) => document.getElementById(id);
// 收星星的紀錄自己存一格，不影響課程通關和棋境遠征的戰績。
const key = 'chess-explorers:stars:v1';
const star = (extra = '') => `<svg class="star ${extra}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.600 14.900 8.700 21.600 9.600 16.700 14.200 17.900 20.900 12 17.700 6.100 20.900 7.300 14.200 2.400 9.600 9.100 8.700z"/></svg>`;
const record = { stars: 0, rounds: {} };
try {
  const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
  if (Number.isSafeInteger(saved?.stars) && saved.stars >= 0) record.stars = saved.stars;
  for (const type of Object.keys(pieces)) {
    if (Number.isSafeInteger(saved?.rounds?.[type]) && saved.rounds[type] >= 0) record.rounds[type] = saved.rounds[type];
  }
} catch { /* 讀不到紀錄就從零開始 */ }

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const links = { rook: 'r', bishop: 'b', queen: 'q', knight: 'n', king: 'k' };
let type = 'r';
let puzzle;
let at;
let left;
let moves;
let helped;
let focus;

function say(state, title, text) {
  byId('feedback').dataset.state = state;
  byId('feedback-title').innerHTML = title;
  byId('feedback-text').textContent = text;
}

function save() {
  try { localStorage.setItem(key, JSON.stringify(record)); } catch { /* 不能儲存時仍可玩 */ }
}

function begin(fresh) {
  if (fresh) puzzle = deal(type, record.rounds[type] ?? 0);
  at = puzzle.start;
  left = new Set(puzzle.stars);
  moves = 0;
  // 第一盤標出能去的格子，之後走錯才標。
  helped = !record.rounds[type];
  focus = at;
  byId('next').hidden = true;
  byId('again').textContent = '這盤重來';
  byId('goal').textContent = `用${pieces[type].name}收完 ${left.size} 顆星星。`;
  say('ready', `最少 ${puzzle.best} 步就能收完`, pieces[type].tip);
  draw();
}

function draw(from) {
  byId('total').innerHTML = `★ ${record.stars}`;
  byId('total').setAttribute('aria-label', `一共收到 ${record.stars} 顆星星`);
  const open = new Set(left.size ? reach(type, at, puzzle.walls, left) : []);
  const hadFocus = byId('board').contains(document.activeElement);
  byId('board').innerHTML = squares.map((square, i) => {
    const wall = puzzle.walls.has(square);
    const what = square === at ? '白' + pieces[type].name : wall ? '白兵' : left.has(square) ? '星星' : '空格';
    const classes = ['square', square === at ? 'is-selected' : '', square === from ? 'is-played' : '',
      helped && open.has(square) ? 'is-legal' + (left.has(square) ? ' is-legal-capture' : '') : ''].filter(Boolean).join(' ');
    return `<button type="button" class="${classes}" data-square="${square}" data-tone="${(i + (i >> 3)) % 2 ? 'dark' : 'light'}" tabindex="${square === focus ? 0 : -1}" aria-label="${square} ${what}">${
      square === at ? `<img class="piece" src="${pieceArt('w', type)}" alt="" draggable="false">` : wall ? `<img class="piece" src="${pieceArt('w', 'p')}" alt="" draggable="false">` : left.has(square) ? star() : ''}</button>`;
  }).join('');
  if (hadFocus) byId('board').querySelector('[tabindex="0"]').focus({ preventScroll: true });
  if (from && !calm.matches) slide(from);
}

function slide(from) {
  const board = byId('board');
  const a = board.querySelector(`[data-square="${from}"]`).getBoundingClientRect();
  const target = board.querySelector(`[data-square="${at}"]`);
  const b = target.getBoundingClientRect();
  target.style.zIndex = 3;
  target.firstElementChild.animate?.([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: 'none' }], { duration: 190, easing: 'ease-out' });
}

function go(to) {
  if (!left.size || to === at) return;
  focus = to;
  if (!reach(type, at, puzzle.walls, left).includes(to)) {
    helped = true;
    say('illegal', '這一步走不了', whyStuck(type, at, to, puzzle.walls, left) + '圓點是它能走的格子。');
    draw();
    return;
  }
  const from = at;
  at = to;
  moves += 1;
  helped = !record.rounds[type];
  const caught = left.delete(to);
  if (!left.size) return finish(from);
  const rest = `還剩 ${left.size} 顆，這盤最少 ${puzzle.best} 步。`;
  if (caught) say('success', '收到一顆！', `走了 ${moves} 步，${rest}`);
  else say('ready', `走了 ${moves} 步`, rest);
  draw(from);
}

function finish(from) {
  const got = rating(moves, puzzle.best);
  const first = !puzzle.done;
  // 同一盤只加一次星星，重玩拿到更多顆才補上差額。
  record.stars += Math.max(got - (puzzle.done ?? 0), 0);
  puzzle.done = Math.max(got, puzzle.done ?? 0);
  if (first) record.rounds[type] = (record.rounds[type] ?? 0) + 1;
  save();
  const score = `<span class="stars-score" role="img" aria-label="拿到 ${got} 顆星">${[1, 2, 3].map((n) => star(n > got ? 'off' : '')).join('')}</span>`;
  say('success', score + (got === 3 ? '最少步，太厲害了！' : '全部收完了！'),
    got === 3 ? `你用了 ${moves} 步，沒有比這更快的走法。` : `你用了 ${moves} 步，最少 ${puzzle.best} 步。再試一次，換一顆先收？`);
  byId('next').hidden = false;
  byId('again').textContent = got === 3 ? '同一盤再玩一次' : '挑戰最少步';
  helped = false;
  draw(from);
  byId('next').parentElement.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
  byId('next').focus({ preventScroll: true });
}

function choose(next) {
  type = next;
  for (const button of byId('choose').children) button.setAttribute('aria-pressed', button.dataset.type === type);
  begin(true);
}

byId('choose').innerHTML = Object.entries(pieces).map(([id, { name }]) =>
  `<button type="button" data-type="${id}" aria-pressed="false"><img src="${pieceArt('w', id)}" alt="">${name}</button>`).join('');
byId('ranks').innerHTML = '87654321'.replace(/./g, '<span class="coordinate">$&</span>');
byId('files').innerHTML = 'abcdefgh'.replace(/./g, '<span class="coordinate">$&</span>');
byId('choose').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (button) choose(button.dataset.type);
});
byId('board').addEventListener('click', (event) => {
  const button = event.target.closest('[data-square]');
  if (button) go(button.dataset.square);
});
byId('board').addEventListener('keydown', (event) => {
  const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[event.key];
  if (!move) return;
  event.preventDefault();
  const now = squares.indexOf(event.target.dataset.square);
  const next = now + move;
  if (next < 0 || next > 63 || (Math.abs(move) === 1 && next >> 3 !== now >> 3)) return;
  for (const square of byId('board').children) square.tabIndex = square.dataset.square === squares[next] ? 0 : -1;
  focus = squares[next];
  byId('board').children[next].focus();
});
byId('next').addEventListener('click', () => begin(true));
byId('again').addEventListener('click', () => begin(false));
bindReadAloud(byId('read-aloud'), () => spokenText(byId('goal').textContent, byId('feedback-title').textContent, byId('feedback-text').textContent));
const wanted = () => Object.hasOwn(links, location.hash.slice(1)) ? links[location.hash.slice(1)] : undefined;
addEventListener('hashchange', () => { if (wanted()) choose(wanted()); });
choose(wanted() ?? 'r');
