import { between, shapeTrouble } from './move-help.js?v=night-1';

// 收星星：一枚棋、幾顆星、幾枚擋路的自己人。星星要停在上面才收得到，
// 和吃棋一樣不能跳過去。盤面隨機產生，最少步數由程式算出來。
export const pieces = {
  r: { name: '車', tip: '車走直線和橫線，想停在哪裡都可以。' },
  b: { name: '主教', tip: '主教走斜線，永遠待在同一種顏色的格子。' },
  q: { name: '皇后', tip: '皇后會車的走法，也會主教的走法。' },
  n: { name: '馬', tip: '馬走兩格再轉一格，還可以跳過別人。' },
  k: { name: '王', tip: '王一次走一格，八個方向都可以。' },
};
const steps = {
  r: [[0, 1], [0, -1], [1, 0], [-1, 0]],
  b: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
  n: [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]],
};
steps.q = steps.k = [...steps.r, ...steps.b];
export const squares = Array.from({ length: 64 }, (_, i) => 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8)));
const known = new Set(squares);

export function reach(type, from, walls, stars) {
  const found = [];
  for (const [dx, dy] of steps[type]) {
    let x = from.charCodeAt(0);
    let y = Number(from[1]);
    for (;;) {
      x += dx;
      y += dy;
      const square = String.fromCharCode(x) + y;
      if (!known.has(square) || walls.has(square)) break;
      found.push(square);
      if (stars.has(square) || type === 'n' || type === 'k') break;
    }
  }
  return found;
}

// 最少要走幾步才能收完。收不完就回傳 null。
export function fewest(type, start, walls, stars) {
  const list = [...stars];
  const everything = (1 << list.length) - 1;
  const seen = new Set([start + 0]);
  let layer = [[start, 0]];
  for (let moves = 0; layer.length; moves += 1) {
    const next = [];
    for (const [square, taken] of layer) {
      if (taken === everything) return moves;
      const left = new Set(list.filter((_, i) => !(taken & (1 << i))));
      for (const to of reach(type, square, walls, left)) {
        const now = left.has(to) ? taken | (1 << list.indexOf(to)) : taken;
        if (seen.has(to + now)) continue;
        seen.add(to + now);
        next.push([to, now]);
      }
    }
    layer = next;
  }
  return null;
}

// 第幾盤決定星星和擋路棋子的數量。王走得慢，星星少一點。
export function plan(type, round) {
  return {
    stars: Math.min(3 + Math.floor(round / 2), type === 'k' ? 4 : 6),
    walls: round < 1 ? 0 : Math.min(round + 1, 7),
  };
}

export function deal(type, round, random = Math.random) {
  const wanted = plan(type, round);
  for (;;) {
    const deck = squares.slice();
    const draw = () => deck.splice(Math.floor(random() * deck.length), 1)[0];
    const start = draw();
    const walls = new Set(Array.from({ length: wanted.walls }, draw));
    const stars = new Set(Array.from({ length: wanted.stars }, draw));
    const best = fewest(type, start, walls, stars);
    // 太繞路的盤面對孩子不好玩，重新發一盤。
    if (best !== null && best <= wanted.stars + (type === 'k' ? 7 : 4)) return { type, start, walls, stars, best };
  }
}

export function whyStuck(type, from, to, walls, stars) {
  if (walls.has(to)) return to + ' 站著自己的兵，不能走過去。';
  const shape = shapeTrouble(type, from, to);
  if (shape) return shape;
  const blocker = between(from, to).find((square) => walls.has(square) || stars.has(square));
  return stars.has(blocker) ? `${blocker} 的星星擋在前面，先停下來收。` : `${blocker} 有兵擋住，${pieces[type].name}不能跳過去。`;
}

export function rating(moves, best) {
  return moves <= best ? 3 : moves <= best + 2 ? 2 : 1;
}
