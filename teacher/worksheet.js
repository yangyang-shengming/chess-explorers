// 每堂一張練習單。棋盤、答案都取自課程題目，再左右對調，孩子要重新想，不能只靠記憶。
// 這裡寫的問法用課堂原題的座標，印出來時會跟著盤面一起換。
import { course } from './course-data.js';
import { recaps } from '../lesson-recap.js?v=night-1';
import { lessonCodes } from './lesson-codes.js?v=night-1';
import { pieceArt } from '../piece-art.js?v=pieces-4';

// ask：arrow 畫箭頭、dots 在格子打點、choice 三選一、circle 圈出棋子。
export const sheets = {
  1: { tasks: [
    ['1A', 'arrow', '把白車送到有菱形的格子。'],
    ['1B', 'arrow', '黑兵擋住白車了。換哪一枚白棋，能一步走到菱形？'],
    ['1C', 'arrow', '用白皇后送貨到菱形。'],
  ], make: '畫一枚車和一個終點，再放一枚擋路的棋。' },
  2: { tasks: [
    ['2B', 'dots', '白馬能跳到哪些格子？全部打點。'],
    ['2E', 'arrow', '白馬能吃掉誰？想一想，f5 為什麼不能去？'],
    ['2G', 'arrow', '白兵怎麼吃掉黑兵？'],
  ], make: '畫一匹馬，請同伴找出牠能跳到的格子。' },
  3: { tasks: [
    ['3A', 'arrow', '白王被黑車將軍了。哪一枚棋能擋在中間？'],
    ['3B', 'arrow', '黑車正在將軍。哪一枚白棋能安全吃掉它？'],
    ['3C', 'dots', '黑馬正在將軍。白王能逃到哪些格子？全部打點。'],
  ], make: '畫一個被將軍的王，請同伴想辦法救他。' },
  4: { tasks: [
    ['4A', 'arrow', '白方走一步，將死黑王。'],
    ['4B', 'choice', '輪到黑方走。這一局怎麼了？'],
    ['4C', 'choice', '輪到黑方走。這一局怎麼了？'],
  ], make: '畫一個你覺得是將死的局面，請同伴當裁判。' },
  5: { tasks: [
    ['5A', 'arrow', '做一次王車易位。先畫王怎麼走，再畫車怎麼走。', '王到 _　車到 _'],
    ['5B', 'arrow', '白兵走到底，要換成最厲害的棋。畫箭頭，再寫下它變成誰。', '走到 _　變成 _'],
    ['5C', 'arrow', '黑兵剛走兩格，停在白兵旁邊。白兵怎麼吃過路兵？'],
  ], make: '畫一枚快走到底的兵，請同伴讓它升級。' },
  6: { tasks: [
    ['6W', 'circle', '黑車正在攻擊哪一枚白棋？圈起來。'],
    ['6A', 'arrow', '白馬走一步，同時攻擊黑王和黑車。'],
    ['6B', 'arrow', '白馬先吃一枚棋，站上去以後，還要同時攻擊黑王和黑車。'],
  ], make: '畫一匹白馬和兩枚黑棋，請同伴找出馬叉。' },
  7: { tasks: [
    ['7A', 'arrow', '第一步，先請白王靠近。站到哪裡，才能保護 g7？'],
    ['7B', 'arrow', '白皇后要去 f5 還是 g4？選會留一條路給黑王的那一格。'],
    ['4B', 'choice', '複習：輪到黑方走。這一局怎麼了？', , 'turn'],
  ], make: '畫黑王、白王和白皇后，請同伴走一步。變成逼和就算輸。' },
  8: { game: true },
};

const files = 'abcdefgh';
const squaresIn = (text) => text.match(/[a-h][1-8]/g) ?? [];
const exercise = (id) => course.exercises.find((item) => item.id === id);
const middle = (square) => [files.indexOf(square[0]) + .5, 8.5 - Number(square[1])];

// flip 左右對調，turn 轉半圈（只給沒有兵的盤面）。易位的王和車不能換邊，5A 維持原樣。
export function puzzle(id, view = id === '5A' ? 'same' : 'flip') {
  const { fen, focus, answer, explain } = exercise(id);
  const file = (name) => view === 'same' ? name : files[7 - files.indexOf(name)];
  const move = (words) => words?.replace(/([a-h])([1-8])/g, (_, name, rank) => file(name) + (view === 'turn' ? 9 - rank : rank))
    .replace(/([a-h]) 欄/g, (_, name) => file(name) + ' 欄');
  const [rows, ...rest] = fen.split(' ');
  const ranks = rows.split('/').map((rank) => view === 'same' ? rank : [...rank].reverse().join(''));
  return { fen: [(view === 'turn' ? ranks.reverse() : ranks).join('/'), ...rest.map((part, i) => i === 2 ? move(part) : part)].join(' '),
    focus: move(focus), answer: move(answer), explain: move(explain), move };
}

// 回傳解答要畫在棋盤上的箭頭或點。
export function solution(id, kind, view) {
  const { answer, focus } = puzzle(id, view), found = squaresIn(answer);
  if (kind === 'arrow') return { arrows: id === '5A' ? [found, ['h1', 'f1']] : [found.slice(0, 2)] };
  if (kind === 'dots') return { dots: answer.includes('到') ? found.filter((_, i) => i % 2) : found.filter((square) => square !== focus) };
  if (kind === 'circle') return { rings: found };
  return { choice: answer };
}

export function board({ fen = '8/8/8/8/8/8/8/8', goal, arrows = [], dots = [], rings = [] }) {
  const cells = fen.split(' ')[0].replace(/\d/g, (n) => '.'.repeat(n)).replaceAll('/', '');
  const marks = [
    goal ? `<path class="goal" d="M${middle(goal).join(' ')}m0-.3l.3.3-.3.3-.3-.3z"/>` : '',
    ...dots.map((square) => `<circle class="dot" cx="${middle(square)[0]}" cy="${middle(square)[1]}" r=".17"/>`),
    ...rings.map((square) => `<circle class="ring" cx="${middle(square)[0]}" cy="${middle(square)[1]}" r=".45"/>`),
    ...arrows.map(([from, to]) => {
      const [x1, y1] = middle(from), [x2, y2] = middle(to), angle = Math.atan2(y2 - y1, x2 - x1);
      const tip = (turn) => `${(x2 + .36 * Math.cos(angle + turn)).toFixed(2)} ${(y2 + .36 * Math.sin(angle + turn)).toFixed(2)}`;
      return `<path class="arrow" d="M${x1} ${y1}L${x2} ${y2}M${tip(2.6)}L${x2} ${y2}L${tip(-2.6)}"/>`;
    }),
  ].join('');
  return `<div class="ws-board"><i class="ranks">${[...'87654321'].map((n) => `<b>${n}</b>`).join('')}</i><div class="cells">${[...cells].map((piece, i) =>
    `<span${(i + (i >> 3)) % 2 ? ' class="dark"' : ''}>${piece === '.' ? '' : `<img alt="" src="${pieceArt(piece === piece.toUpperCase() ? 'w' : 'b', piece.toLowerCase())}">`}</span>`).join('')}
    <svg viewBox="0 0 8 8" aria-hidden="true">${marks}</svg></div><i class="files">${[...files].map((n) => `<b>${n}</b>`).join('')}</i></div>`;
}

const code = (number) => { const { size, path } = lessonCodes[number]; return `<svg viewBox="-2 -2 ${size + 4} ${size + 4}" role="img" aria-label="本堂題目 QR code"><path d="${path}"/></svg>`; };
const blank = '<u></u>';
const lines = {
  arrow: `從 ${blank} 到 ${blank}`,
  dots: `一共 ${blank} 格`,
  choice: '<s></s>將死　<s></s>逼和　<s></s>還能繼續走',
  circle: `它在 ${blank}`,
};

export function sheet(number, solved = false) {
  const lesson = course.lessons.find((item) => item.number === number), { tasks, make, game } = sheets[number];
  const head = `<header><div><small>棋盤探險隊　第 ${number} 堂${solved ? '　解答' : ''}</small><h2>${lesson.title}</h2></div><p>姓名 <u class="wide"></u>　日期 <u></u></p></header>`;
  const foot = `<footer><div><strong>回家考家人</strong><p>${recaps[number].dare[0]}</p>${solved ? `<em>${recaps[number].dare[1]}</em>` : ''}</div>
    <div><strong>今天這張</strong><p><s></s>很順　<s></s>想一想就會　<s></s>想再練</p></div><figure>${code(number)}<figcaption>掃碼再玩</figcaption></figure></footer>`;
  if (game) return `${head}<div class="ws-game"><section><p>白方 <u class="wide"></u>　黑方 <u class="wide"></u></p>
      <table><thead><tr><th>步</th><th>白方</th><th>黑方</th></tr></thead><tbody>${Array.from({ length: 20 }, (_, i) => `<tr><th>${i + 1}</th><td></td><td></td></tr>`).join('')}</tbody></table></section>
    <section><h3>最值得回頭看的一步</h3><p>把那時候的棋畫下來。</p>${board({})}<p>第 ${blank} 步，因為</p><hr><hr><h3>下一盤我想試試</h3><hr><hr></section></div>
    ${solved ? '<p class="ws-key">每盤棋都不一樣。請孩子說出當時怎麼想，再問「還有別的走法嗎？」</p>' : ''}${foot}`;
  return `${head}<div class="ws-grid">${tasks.map(([id, kind, ask, line, view], i) => {
    const { fen, focus, answer, explain, move } = puzzle(id, view), key = solved ? solution(id, kind, view) : {};
    const goal = number === 1 ? focus : undefined;
    return `<section><h3><b>${i + 1}</b>${move(ask)}</h3>${board({ fen, goal, ...key })}${solved ? `<p class="ws-key">${kind === 'dots' ? `一共 ${key.dots.length} 格。` : answer + '。'}${explain}</p>` : `<p class="ws-line">${line?.replaceAll('_', blank) ?? lines[kind]}</p>`}</section>`;
  }).join('')}<section class="ws-make"><h3><b>★</b>換我出題！${make}</h3>${board({})}<p class="ws-line">答對的同伴簽名 <u class="wide"></u></p></section></div>${foot}`;
}

if (typeof document !== 'undefined') {
  const $ = (selector) => document.querySelector(selector);
  let solved = false;
  const show = (moved) => {
    const number = Number(location.hash.match(/^#lesson-([1-8])$/)?.[1] ?? 1);
    document.title = `第 ${number} 堂練習單｜棋盤探險隊教師備課站`;
    $('#tabs').innerHTML = course.lessons.map((item) => `<a href="#lesson-${item.number}" aria-label="第 ${item.number} 堂 ${item.title}"${item.number === number ? ' aria-current="page"' : ''}>${item.number}</a>`).join('');
    $('#sheet').innerHTML = sheet(number, solved);
    $('#back').href = './#lesson-' + number;
    if (moved) $('#tabs [aria-current]').focus();
  };
  document.querySelectorAll('[name=version]').forEach((input) => { input.onchange = () => { solved = input.value === 'key'; show(); }; });
  $('#print').onclick = () => print();
  addEventListener('hashchange', () => show(true));
  // 跳至內容時留在同一堂。
  $('.skip').onclick = (event) => { event.preventDefault(); $('#content').focus(); };
  show();
}
