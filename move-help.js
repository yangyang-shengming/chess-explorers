import { Chess } from './vendor/chess.js';

// 一步棋走不了時，說出真正的原因。課堂題、雙人對弈和棋境遠征都用這一份。
const names = { q: '皇后', r: '車', b: '主教', n: '馬', p: '兵', k: '王' };
const column = (square) => square.charCodeAt(0) - 97;
const row = (square) => Number(square[1]);
const at = (x, y) => 'abcdefgh'[x] + y;

// 兩格中間依序經過的格子；不在同一條直線、橫線或斜線上就沒有。
export function between(from, to) {
  const dx = Math.sign(column(to) - column(from));
  const dy = Math.sign(row(to) - row(from));
  const steps = Math.max(Math.abs(column(to) - column(from)), Math.abs(row(to) - row(from)));
  return Array.from({ length: Math.max(steps - 1, 0) }, (_, i) => at(column(from) + dx * (i + 1), row(from) + dy * (i + 1)));
}

function pawnTrouble(game, from, to, piece) {
  const dx = Math.abs(column(from) - column(to));
  const dy = (row(to) - row(from)) * (piece.color === 'w' ? 1 : -1);
  if (dy < 0) return '兵只能往前，不能後退喔。';
  if (!dx && dy === 1) return game.get(to) ? '前面被擋住了！兵直走、斜吃，不能吃正前方的棋。' : '';
  if (!dx && dy === 2) {
    if (row(from) !== (piece.color === 'w' ? 2 : 7)) return '只有還沒走過的兵，第一步可以直衝兩格。';
    if (game.get(between(from, to)[0]) || game.get(to)) return '前面被擋住了！兵不能跳過棋子，也不能吃正前方的棋。';
    return '';
  }
  if (dx === 1 && dy === 1) {
    return game.get(to) || game.fen().split(' ')[3] === to ? '' : '兵往斜前方走要能吃子，這裡沒有對手的棋。';
  }
  return '兵往前走一格，吃棋時才往斜前方走一格。';
}

function kingTrouble(game, from, to, piece) {
  const dx = Math.abs(column(from) - column(to));
  const dy = Math.abs(row(from) - row(to));
  if (dx === 2 && !dy && from === (piece.color === 'w' ? 'e1' : 'e8')) {
    if (game.isCheck()) return '正在被將軍，不能王車易位。先救王！';
    return '現在還不能王車易位。王和車都要沒動過，中間沒有棋子，王經過和停下的格子也不能被攻擊。';
  }
  const shape = shapeTrouble('k', from, to);
  if (shape) return shape;
  // 王離開原來的格子以後，攻擊線可能會穿過來。
  const open = new Chess(game.fen(), { skipValidation: true });
  open.remove(from);
  return open.isAttacked(to, piece.color === 'w' ? 'b' : 'w') ? to + ' 被對手盯住了，王要走到安全的格子。' : '';
}

// 不看盤面，只看這種棋的走法對不對。
export function shapeTrouble(type, from, to) {
  const dx = Math.abs(column(from) - column(to));
  const dy = Math.abs(row(from) - row(to));
  const straight = !dx || !dy;
  const slanted = dx === dy;
  if (type === 'n' && dx * dy !== 2) return '馬走 L 形，先數兩格，再往旁邊數一格。';
  if (type === 'r' && !straight) return '車只能走直線或橫線。';
  if (type === 'b' && !slanted) return '主教只能斜著走，沿著原本的格子顏色看看。';
  if (type === 'q' && !straight && !slanted) return '皇后可以直走、橫走或走斜線。';
  if (type === 'k' && Math.max(dx, dy) > 1) return '王一次只能走一格。';
  return '';
}

export function whyNot(game, from, to) {
  const piece = game.get(from);
  if (game.get(to)?.color === piece.color) return to + ' 已經有自己的棋了，換一格試試。';
  const shape = piece.type === 'k' ? '' : shapeTrouble(piece.type, from, to);
  if (shape) return shape;
  if ('rbq'.includes(piece.type)) {
    const blocker = between(from, to).find((square) => game.get(square));
    if (blocker) return `${blocker} 有棋子擋住，${names[piece.type]}不能跳過去。`;
  }
  const trouble = piece.type === 'p' ? pawnTrouble(game, from, to, piece)
    : piece.type === 'k' ? kingTrouble(game, from, to, piece) : '';
  if (trouble) return trouble;
  if (game.isCheck()) return '還在被將軍！試著移王、擋住攻擊，或吃掉攻擊的棋子。';
  return `這枚${names[piece.type]}正在替王擋住攻擊，走開的話，王就會被將軍。`;
}
