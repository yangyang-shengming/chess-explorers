// chess.board() starts at a8, so white pawns attack toward smaller row indices.
const files = 'abcdefgh';
const straight = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const diagonal = [[1, -1], [1, 1], [-1, 1], [-1, -1]];
const all = [...straight, ...diagonal];
const directions = {
  r: straight,
  b: diagonal,
  q: all,
  k: all,
  n: [[1, -2], [2, -1], [2, 1], [1, 2], [-1, 2], [-2, 1], [-2, -1], [-1, -2]],
};
const pawn = { w: [[-1, -1], [1, -1]], b: [[-1, 1], [1, 1]] };

// Geometric attacks include pinned pieces and the first friendly piece on a ray.
export function attackPaths(chess, color) {
  const board = chess.board();
  const paths = [];
  for (let row = 0; row < 8; row++) {
    for (let file = 0; file < 8; file++) {
      const piece = board[row][file];
      if (!piece || piece.color !== color) continue;
      const { type, square: from } = piece;
      const slides = type === 'r' || type === 'b' || type === 'q';
      const offsets = type === 'p' ? pawn[color] : directions[type];
      for (const [dx, dy] of offsets) {
        const squares = [];
        for (let x = file + dx, y = row + dy; x >= 0 && x < 8 && y >= 0 && y < 8; x += dx, y += dy) {
          squares.push(files[x] + (8 - y));
          if (!slides || board[y][x]) break;
        }
        if (squares.length) paths.push({ from, squares, type, color });
      }
    }
  }
  return paths;
}
