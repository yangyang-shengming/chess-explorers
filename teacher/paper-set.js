// 家裡沒有棋盤的孩子也能玩：一張棋盤、一張剪下來的棋子、三個小遊戲。
import { pieceArt } from '../piece-art.js?v=pieces-4';

const names = { k: '王', q: '皇后', r: '車', b: '主教', n: '馬', p: '兵' };
// 每色 16 枚，再多一枚皇后給升變用。
export const pieces = ['k', 'q', 'q', 'r', 'r', 'b', 'b', 'n', 'n', ...Array(8).fill('p')];

export const moves = {
  k: '每次走一格，八個方向都可以。不能走到會被吃掉的格子。',
  q: '直走、橫走、斜走都可以，路是空的就能一直走。',
  r: '直走或橫走，路是空的就能一直走。',
  b: '只能斜走，所以永遠待在同一種顏色的格子。',
  n: '直走兩格再轉彎一格，像寫一個 L。可以跳過別的棋。',
  p: '往前走一格，第一次走可以走兩格。吃棋時改走斜前方一格。',
};

export const games = [
  { after: 2, name: '三兵渡河', fen: '8/ppp5/8/8/8/8/PPP5/8 w - - 0 1',
    set: '兩人各拿三枚兵，放在 a、b、c 三欄。白兵在第 2 排，黑兵在第 7 排。',
    play: '白方先，輪流走一枚兵。這個遊戲每次只直走一格，或往斜前方一格吃棋。',
    win: '先走到對面最後一排就贏，把對方的兵吃光也贏。兩邊都還有兵，輪到的人卻沒路走，算平手。' },
  { after: 2, name: '馬吃紙片', fen: '8/8/8/8/8/8/8/1N6 w - - 0 1',
    set: '馬放在 b1。剪五張小紙片，隨便放在五個格子。',
    play: '一人走馬，一人數步數。馬停在哪一格，就吃掉那張紙片。',
    win: '五張都吃完就換人，紙片放回原位。步數少的人贏。' },
  { after: 7, name: '皇后追國王', fen: '4k3/8/8/8/8/8/8/3QK3 w - - 0 1',
    set: '白王 e1、白皇后 d1，黑王 e8。白方先走。',
    play: '照平常的規則輪流走。黑王可以吃掉沒人保護的皇后。',
    win: '白方在 30 步內將死就贏。逼和、皇后被吃，或超過 30 步，黑方贏。' },
];

const cells = Array.from({ length: 64 }, (_, i) => (i + (i >> 3)) % 2 ? '<span class="dark"></span>' : '<span></span>').join('');
const edge = (list) => list.map((mark) => `<b>${mark}</b>`).join('');
// 課堂道具的空白棋盤也用這一張，所以單獨放出來。
export const grid = `<div class="ps-board"><i class="ps-ranks">${edge([...'87654321'])}</i><div class="ps-cells">${cells}</div><i class="ps-files">${edge([...'abcdefgh'])}</i></div>`;
export const boardPage = `<article class="ps-page"><header><small>棋盤探險隊　紙棋組 1</small><h2>我的棋盤</h2><p>坐好以後，自己的右下角要是淺色格。</p></header>
  ${grid}
  <ol class="ps-games">${games.map(({ after, name, set, play, win }) => `<li><small>第 ${after} 堂上完就能玩</small><h3>${name}</h3><p>${set}</p><p>${play}</p><p><strong>${win}</strong></p></li>`).join('')}</ol></article>`;

const token = (color) => (type) => `<li class="${color}"><img src="${pieceArt(color, type)}" alt=""><b>${names[type]}</b></li>`;
export const piecePage = `<article class="ps-page"><header><small>棋盤探險隊　紙棋組 2</small><h2>我的棋子</h2><p>沿線剪開。用厚一點的紙印，或貼在紙板上，會更好拿。</p></header>
  ${['w', 'b'].map((color) => `<h3>${color === 'w' ? '白棋' : '黑棋'}</h3><ul class="ps-tokens">${pieces.map(token(color)).join('')}</ul>`).join('')}
  <h3>每種棋怎麼走</h3><ul class="ps-moves">${Object.entries(moves).map(([type, how]) => `<li><img src="${pieceArt('w', type)}" alt=""><strong>${names[type]}</strong><span>${how}</span></li>`).join('')}</ul>
  <p class="ps-tip">每種顏色多一枚皇后。兵走到對面底線要升變時，就換上它。玩完放進信封，下次再玩。</p>
  <p class="ps-owner">這副棋的主人 <u></u></p></article>`;

if (typeof document !== 'undefined' && document.querySelector('#print')) {
  document.querySelector('#pages').innerHTML = boardPage + piecePage;
  document.querySelector('#print').onclick = () => print();
}
