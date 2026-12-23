import { Chess } from './vendor/chess.js';
import { whyNot } from './move-help.js?v=night-1';

export function startPuzzle(puzzle) {
  return new Chess(puzzle.fen);
}

export function movesTo(position, from, to) {
  return position.moves({ square: from, verbose: true }).filter((move) => move.to === to);
}

export function markTargets(position, puzzle) {
  return new Set(puzzle.mark.squares ?? position.moves({ square: puzzle.mark.from, verbose: true })
    .map((move) => move.to));
}

// In the mating puzzles, tell the child what the tried move really did.
function describeEnding(position, move) {
  const after = new Chess(position.fen());
  after.move(move);
  if (after.isStalemate()) {
    return { title: '逼和，變成平手了', text: '黑王沒被將軍，卻一步都不能走。再試一次，找一步能將軍的。' };
  }
  if (!after.inCheck()) return null;
  const replies = after.moves({ verbose: true });
  if (replies.some((reply) => reply.captured)) {
    return { title: '有將軍！可是會被吃', text: `黑王可以吃掉 ${move.to} 的皇后。皇后要站在白王保護得到的格子。` };
  }
  return { title: '有將軍！可是黑王還能逃', text: `他可以跑到 ${[...new Set(replies.map((reply) => reply.to))].join('、')}。找一步讓他沒地方去的。` };
}

// A move that misses the task can still win the game or throw it away. Say so first.
function surprise(position, move, task) {
  const after = new Chess(position.fen());
  after.move(move);
  if (after.isCheckmate()) return { title: '將死！你找到更厲害的一步', text: '真的下棋，這樣走就贏了。這題想練別的：' + task };
  if (after.isStalemate()) return { title: '逼和，變成平手了', text: '黑王沒被將軍，卻一步都不能走。' + task };
  return null;
}

// Keep the starting position on mistakes, including legal moves that miss the task.
export function tryMove(position, puzzle, from, to, promotion) {
  const move = movesTo(position, from, to).find((candidate) => candidate.promotion === promotion);
  const feedback = puzzle.feedback?.[from + to];

  if (!move) {
    return {
      state: 'illegal',
      title: '這一步走不了',
      text: feedback ?? whyNot(position, from, to),
    };
  }

  const goal = puzzle.solution;
  if (!puzzle.anyLegal && (from !== goal.from || to !== goal.to || promotion !== goal.promotion)) {
    const ending = !feedback && (puzzle.ending ? describeEnding(position, move) : surprise(position, move, puzzle.incomplete));
    if (ending) return { state: 'incomplete', ...ending };
    return { state: 'incomplete', title: '再想一個走法', text: feedback ?? puzzle.incomplete };
  }

  position.move(move);
  return { state: 'success', title: '通關成功', text: puzzle.success };
}

export function matchOutcome(position, records) {
  if (position.isCheckmate()) {
    const whiteWon = position.turn() === 'b';
    const winner = whiteWon ? '白方' : '黑方';
    return { result: whiteWon ? 'white' : 'black', title: winner + '將死獲勝', text: '可以打開復盤，回看這局的一步棋。' };
  }
  if (position.isStalemate()) {
    return { result: 'draw', title: '逼和', text: '輪到的一方一步都不能走，王也沒有被將軍。' };
  }
  if (position.isInsufficientMaterial()) {
    return { result: 'draw', title: '和棋', text: '場上的棋子不足以將死對方。' };
  }
  const fenFields = position.fen().split(' ');
  const key = fenFields.slice(0, 4).join(' ');
  const repeats = records.filter(({ fen }) => fen.split(' ').slice(0, 4).join(' ') === key).length;
  if (repeats >= 5 || Number(fenFields[4]) >= 150) {
    return {
      result: 'draw',
      title: '和棋',
      text: repeats >= 5 ? '同一局面已出現五次。' : '雙方各走 75 手，期間沒有吃子或移動兵。',
    };
  }
  return null;
}
