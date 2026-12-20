// chess.js decides whether the move is legal. These messages explain its
// decision without playing hypothetical moves on a teacher's live position.
const files = 'abcdefgh';
const names = { p: '兵', n: '馬', b: '主教', r: '車', q: '后', k: '王' };
const side = color => color === 'w' ? '白' : '黑';
const name = piece => side(piece.color) + names[piece.type];
const forward = color => color === 'w' ? 1 : -1;
const ahead = (square, color) => square[0] + (Number(square[1]) + forward(color));

// The default FEN from chess.js suppresses a passed square if no pawn
// can legally capture there, including when the only pawn is pinned.
export function passedSquare(fen) {
  const square = fen.split(' ')[3];
  return square === '-' ? null : square;
}

function blockedPawn(pawn, blocker, moves) {
  const stop = name(pawn) + '不能直吃前面的' + name(blocker) + '。';
  if (!moves.length) return stop + '\n盾朝前，劍刺斜前方。換一枚試試！';
  const targets = [...new Set(moves.map(move => move.to))].join(' 或 ');
  return stop + '\n盾朝前，劍刺斜前方。\n試試 ' + targets + '！';
}

export function selectionTip(chess, from, moves) {
  const pawn = chess.get(from);
  if (pawn.type !== 'p' || chess.inCheck()) return '';
  const ep = moves.find(move => move.isEnPassant());
  if (ep) return '現在能吃過路兵！\n斜走到 ' + ep.to + '，只有這一手有機會。';
  const blocker = chess.get(ahead(from, pawn.color));
  if (blocker) {
    const tip = moves.length ? '盾朝前，劍還能往哪裡刺？' : '這枚兵現在動不了，換一枚試試！';
    return '前面的' + name(blocker) + '擋路了。\n' + tip;
  }
  if (!moves.length) return '這枚兵離開 ' + from + '，自己的王就會被將軍。換一枚試試！';
  if (moves.every(move => move.captured)) return '直走會讓自己的王被將軍，試試往斜前方吃子！';
  if (moves.some(move => move.isBigPawn())) return '盾朝前，劍刺斜前方。\n前面兩格都空，第一步也能衝兩格。';
  return '盾朝前，劍刺斜前方。\n兵直走一格，吃子時才斜走。';
}

function pawnMistake(chess, pawn, from, to, moves, dx, dy) {
  const advance = dy * forward(pawn.color);
  const ep = moves.find(move => move.isEnPassant());
  if (ep && to === ep.to[0] + from[1]) return '吃過路兵要斜走到 ' + ep.to + '，不能橫走到 ' + to + '。';
  if (advance < 0) return name(pawn) + '不能後退，吃子也只能往斜前方。';
  if (!advance) return '兵不能橫走。直走前進，斜走吃子。';
  if (dx) {
    if (Math.abs(dx) !== 1 || advance !== 1) return '兵的劍只刺得到斜前方一格，不能這樣走。';
    // A pinned en passant capture must get a king-safety explanation,
    // even though the attempted square is empty.
    if (!chess.get(to) && passedSquare(chess.fen({ forceEnpassantSquare: true })) !== to) {
      return to + ' 是空格，現在不能斜走。\n兵只有吃子時才往斜前方走一格。';
    }
    return '';
  }
  if (advance > 2) return '兵從起點最多衝兩格，之後每次只能前進一格。';
  if (advance === 2 && from[1] !== (pawn.color === 'w' ? '2' : '7')) {
    return '這枚兵已經離開起點，只有第一步可以衝兩格。';
  }
  const front = ahead(from, pawn.color);
  const blocker = chess.get(front);
  if (advance === 2 && blocker) return front + ' 有' + name(blocker) + '擋路，衝刺也不能跳過它。';
  if (blocker) return blockedPawn(pawn, blocker, moves);
  if (chess.get(to)) return '兵不能直著吃子。衝刺時，前面兩格都得是空格。';
  return '';
}

function castleMistake(chess, king, to) {
  const short = to[0] === 'g';
  if (chess.inCheck()) return '王正被將軍，這一步不能易位。先解將！';
  if (!chess.getCastlingRights(king.color)[short ? 'k' : 'q']) {
    return '這邊已經不能易位了。易位需要王和這邊的車都沒移動過。';
  }
  const path = [...(short ? 'fg' : 'dcb')].map(file => file + to[1]);
  const blocker = path.find(square => chess.get(square));
  if (blocker) return blocker + ' 還有棋子，王和車之間要全空才能易位。';
  const enemy = king.color === 'w' ? 'b' : 'w';
  const unsafe = chess.isAttacked(path[0], enemy) ? path[0] : to;
  return unsafe + ' 被對方攻擊，王不能走這條路易位。';
}

export function explainMistake(chess, from, to, moves) {
  const piece = chess.get(from);
  const dx = files.indexOf(to[0]) - files.indexOf(from[0]);
  const dy = Number(to[1]) - Number(from[1]);
  const diagonal = Math.abs(dx) === Math.abs(dy);
  const straight = !dx || !dy;
  if (piece.type === 'p') {
    const reason = pawnMistake(chess, piece, from, to, moves, dx, dy);
    if (reason) return reason;
    if (moves.some(move => move.to === to && move.promotion)) return '兵到底線要升變，請選皇后、車、主教或馬。';
  } else if (piece.type === 'k') {
    if (from === (piece.color === 'w' ? 'e1' : 'e8') && !dy && Math.abs(dx) === 2) {
      return castleMistake(chess, piece, to);
    }
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 1) return '除了易位，王每次只能移動一格。';
    return to + ' 會被對方攻擊，王不能走進危險。';
  } else if (piece.type === 'n') {
    if (Math.abs(dx * dy) !== 2) return '馬要跳 L 形。先數兩格，再轉彎數一格。';
  } else {
    if (piece.type === 'r' && !straight) return '車不能斜走，請沿同一排或同一欄移動。';
    if (piece.type === 'b' && !diagonal) return '主教只能走斜線。從 ' + from + ' 斜著找找看。';
    if (!straight && !diagonal) return '皇后可以直走或斜走，一步之內不能轉彎。';
    for (let i = 1; i < Math.max(Math.abs(dx), Math.abs(dy)); i++) {
      const square = files[files.indexOf(from[0]) + Math.sign(dx) * i] + (Number(from[1]) + Math.sign(dy) * i);
      const blocker = chess.get(square);
      if (blocker) return square + ' 的' + name(blocker) + '擋住了路，' + name(piece) + '不能跳過它。';
    }
  }
  // A geometrically possible move was rejected by the rules engine.
  if (chess.inCheck()) return '這一步解不了將，自己的王還會被攻擊。';
  return name(piece) + '走到 ' + to + ' 會讓自己的王被將軍。先保護王！';
}

export function explainMove(move, escaped) {
  const { color, piece, from, to, captured, promotion } = move;
  const who = side(color) + names[piece];
  const prefix = escaped ? '成功解將！' : '';
  if (move.isEnPassant()) return prefix + '吃過路兵成功！' + who + '斜走到 ' + to + '，吃掉 ' + to[0] + from[1] + ' 的兵。';
  if (move.isBigPawn()) {
    const skipped = ahead(from, color);
    const ep = passedSquare(move.after);
    return prefix + who + '從起點衝兩格，經過 ' + skipped + '。' +
      (ep ? '\n對方這一手可以斜走到 ' + ep + '，吃過路兵！' : '');
  }
  if (move.isKingsideCastle() || move.isQueensideCastle()) return '易位成功！王移兩格，車移到王剛經過的格子。';
  const diagonal = from[0] !== to[0] && from[1] !== to[1];
  const action = {
    p: captured ? '往斜前方刺' : '直走一格', n: '跳 L 形', k: '走到安全的相鄰格',
    b: '沿斜線走', r: '沿直線走', q: diagonal ? '沿斜線走' : '沿直線走',
  }[piece];
  const capture = captured ? '，吃掉' + (color === 'w' ? '黑' : '白') + names[captured] : '';
  const upgrade = promotion ? '，到底線升變成' + (promotion === 'q' ? '皇后' : names[promotion]) : '';
  return prefix + who + action + capture + upgrade + '。';
}
