import { Chess } from '../vendor/chess.js';

// The worker checks the whole move history and streams one grade per half-move.
// A review and a game never share a worker or change each other's board.
export { reviewGame as analyze, mateRisk } from '../review-engine.js?v=night-1';

const labels = {
  top: '最佳一手', excellent: '漂亮好棋', good: '穩穩走',
  settled: '勝負已明', inaccuracy: '還能更好', mistake: '再想一步', blunder: '關鍵轉折', pending: '回看這手',
};
const side = { w: '白', b: '黑' };
const names = { k: '王', q: '皇后', r: '車', b: '主教', n: '馬', p: '兵' };
const values = { q: 9, r: 5, b: 3, n: 3, p: 1 };
const mover = move => side[move.color] + names[move.piece];
const opponent = move => side[move.color === 'w' ? 'b' : 'w'];

function notation(move) {
  const suffix = move.promotion ? '（升變成' + names[move.promotion] + '）'
    : move.isEnPassant() ? '（吃過路兵）'
    : move.isKingsideCastle() || move.isQueensideCastle() ? '（王車易位）' : '';
  return mover(move) + ' ' + move.from + ' → ' + move.to + suffix;
}

// Validate the engine suggestion against the board *before* the move, including
// the exact promotion piece. Missing analysis must not create a guessed arrow.
function alternative(fen, uci) {
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci ?? '')) return null;
  const board = new Chess(fen);
  try {
    const move = board.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    return move.lan === uci ? { board, move } : null;
  } catch {
    return null;
  }
}

function describe({ board, move }, wasChecked) {
  const player = mover(move);
  if (move.isKingsideCastle() || move.isQueensideCastle()) {
    const rook = (move.isKingsideCastle() ? 'f' : 'd') + move.to[1];
    return '王車易位，' + player + '走到 ' + move.to + '，車跟著到 ' + rook + '。';
  }
  if (move.isEnPassant()) {
    return '趁現在斜走到 ' + move.to + '，就能吃掉剛衝過去的 ' + move.to[0] + move.from[1] + ' 兵。';
  }
  if (move.promotion) return player + '走到底，升變成' + names[move.promotion] + '。看看它能攻擊哪些格子？';
  if (wasChecked) {
    if (move.piece === 'k') return player + '移到 ' + move.to + '，就能躲開將軍。';
    if (move.captured) return player + '吃掉 ' + move.to + ' 的' + names[move.captured] + '，解除了將軍。';
    return player + '走到 ' + move.to + '，擋住了攻擊王的路線。';
  }
  if (board.isCheck()) return '這手將軍！' + opponent(move) + '方得先救王。你能找到一種解法嗎？';
  if (move.captured) return player + '吃掉了 ' + move.to + ' 的' + names[move.captured] + '。對手有辦法吃回來嗎？';

  // Report geometric control, not a promise that a piece will be captured.
  const targets = board.board().flat().filter(p => p && p.color !== move.color &&
    board.attackers(p.square, move.color).includes(move.to));
  targets.sort((a, b) => values[b.type] - values[a.type]);
  if (targets.length) {
    const pieces = targets.slice(0, 2).map(p => p.square + ' 的' + names[p.type]);
    return player + '在 ' + move.to + ' 盯著' + (pieces.length === 2 ? '兩個目標，' : ' ') + pieces.join(' 和 ') + '。';
  }
  const center = ['d4','d5','e4','e5'].filter(s => board.attackers(s, move.color).includes(move.to));
  if (center.length) return player + '到了 ' + move.to + '，就能控制中央的 ' + center.join('、') + '。';
  if (move.piece === 'p' && move.to[1] === (move.color === 'w' ? '7' : '2')) return '再前進一排就能升變！對手能攔住這個兵嗎？';
  const defenders = board.attackers(move.to, move.color);
  if (defenders.length) return player + '走到 ' + move.to + '，有 ' + defenders[0] + ' 的' + names[board.get(defenders[0]).type] + '守著它。';
  return '看看 ' + move.to + ' 的' + names[move.piece] + '。如果對手靠過來，哪枚棋子可以幫忙？';
}

function danger(actual, best) {
  const replies = actual.board.moves({ verbose: true });
  const mate = replies.find(m => m.san.endsWith('#'));
  if (mate) {
    return mover(mate) + '走到 ' + mate.to + ' 就能將死' + opponent(mate) + '王。換個走法，看看能不能擋住？';
  }
  // Prefer a real, legal capture that cannot be recaptured immediately. Never
  // infer this from attack counts alone — a defender might be pinned.
  const captures = replies.filter(m => m.captured && !m.isEnPassant())
    .sort((a, b) => values[b.captured] - values[a.captured]);
  if (!captures.length) return '';
  const other = best.board.moves({ verbose: true });
  for (const m of captures) {
    if (other.some(r => r.to === m.to && r.captured === m.captured)) continue;
    const after = new Chess(m.after);
    if (after.moves({ verbose: true }).some(r => r.to === m.to && r.captured)) continue;
    return mover(m) + '能吃掉 ' + m.to + ' 的' + names[m.captured] + '，而且沒人能馬上吃回來。';
  }
  return '';
}

function explain(actual, best, kind, wasChecked, ahead) {
  const { board, move } = actual;
  if (board.isCheckmate()) return opponent(move) + '王被將軍，已經沒有合法的解法。將死！';
  if (board.isStalemate()) {
    const mate = best?.board.isCheckmate() ? '試試走到 ' + best.move.to + '，就能將死！' : '';
    return opponent(move) + '方無棋可走，王沒被將軍，所以逼和。' + mate;
  }
  if (board.isInsufficientMaterial()) return '剩下的棋子無法將死對方，雙方和棋。';
  if (board.isDrawByFiftyMoves()) return '雙方各走了至少 50 手，期間沒有人吃子或移動兵。';
  if (!best || best.move.lan === move.lan) return describe(actual, wasChecked);
  if (best.board.isCheckmate()) {
    const reply = board.moves({ verbose: true }).find(m => m.san.endsWith('#'));
    const warning = reply ? mover(reply) + '走到 ' + reply.to + ' 就能將死' + opponent(reply) + '王。' : '';
    return warning + '差一步！' + mover(best.move) + '走到 ' + best.move.to + ' 就能將死' + opponent(move) + '王。';
  }
  if (['mistake', 'blunder', 'inaccuracy'].includes(kind)) {
    const risk = danger(actual, best);
    if (risk) return risk;
  }
  if (kind === 'settled') return describe(actual, wasChecked) + (ahead ? '已經領先很多，這一步不評分。找找有沒有更快將死的路。' : '已經落後很多，這一步不評分。找找有沒有機會變成和局。');
  // 走得好就先說這步好在哪裡，不叫孩子改掉它。
  if (['top', 'excellent', 'good'].includes(kind)) return describe(actual, wasChecked) + '電腦還想到另一步，點下面比比看。';
  return '試試建議走法。' + describe(best, wasChecked);
}

function repeated(records, index) {
  // A board created from one FEN alone cannot detect threefold repetition.
  if (index < 8) return false;
  const key = fen => fen.split(' ', 4).join(' ');
  const target = key(records[index].fen);
  let count = 1;
  for (let i = index - 4; i >= 0; i -= 2) {
    if (key(records[i].fen) === target && ++count === 3) return true;
  }
  return false;
}

export function lesson(records, index, result) {
  const before = records[index - 1]?.fen;
  if (!before || !records[index]?.move) {
    return { label: '起始局面', kind: 'pending', actual: '', best: '', comment: '選一手棋，看看局面怎麼變。', from: null, to: null };
  }
  const board = new Chess(before);
  const wasChecked = board.isCheck();
  const move = board.move(records[index].move);
  const best = result?.forcedMate ? null : alternative(before, result?.bestMove);
  const kind = best && Object.hasOwn(labels, result.kind) ? result.kind : 'pending';
  return {
    label: result?.forcedMate ? '無法避免' : labels[kind], kind, actual: notation(move), best: best ? notation(best.move) : '',
    comment: repeated(records, index) ? '同一個局面已經出現三次。回頭找找，可以在哪一手換個走法？'
      : result?.forcedMate ? '這時怎麼走，對手都能在下一步將死。回到前一回合，看看哪裡能先保護王。'
      : explain({ board, move }, best, kind, wasChecked, (result?.whiteScore ?? 0) > 0 === (move.color === 'w')),
    from: best?.move.from ?? null, to: best?.move.to ?? null,
  };
}

export function keyMoments(records, results, color) {
  const plies = [];
  for (let i = 1; i < records.length; i++) {
    if (records[i]?.move?.color === color && Number.isFinite(results?.[i]?.moveLoss)) plies.push(i);
  }
  // Show preventable mates first, even if the engine already saw a lost game.
  const mate = i => results[i].mateReply && !results[i].forcedMate ? 1 : 0;
  const cost = i => results[i].chanceLoss ?? results[i].moveLoss;
  return plies.filter(i => !['top', 'excellent', 'good', 'settled'].includes(results[i].kind))
    .sort((a, b) => mate(b) - mate(a) || cost(b) - cost(a) || a - b).slice(0, 3);
}
