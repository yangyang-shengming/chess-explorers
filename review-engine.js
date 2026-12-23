import { Chess } from './vendor/chess.js';

const engineScript = new URL('./vendor/stockfish/stockfish-19-lite-single.js', import.meta.url);
const timePerPositionMs = 120;
const mateScore = 5000;
const coordinateMove = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

// Grades follow the drop in winning chances, not in centipawns. Near an equal
// position the limits match the former 20, 55, 115 and 220 centipawns. Far
// ahead or far behind, a different way to stay ahead is no longer an error.
const grades = [
  { maximumLoss: 2, kind: 'excellent', symbol: '👍', label: '優秀' },
  { maximumLoss: 5, kind: 'good', symbol: '✓', label: '良好' },
  { maximumLoss: 10, kind: 'inaccuracy', symbol: '?!', label: '軟著' },
  { maximumLoss: 20, kind: 'mistake', symbol: '?', label: '錯著' },
  { maximumLoss: Infinity, kind: 'blunder', symbol: '??', label: '漏著' },
];
const mateInOne = mateScore - 15;
// Winning chances out of 100 for the side to move.
export const chance = (score) => 100 / (1 + Math.exp(-0.00368208 * score));
const top = { kind: 'top', symbol: '★', label: '正著' };
// Once a side is far ahead, almost any move keeps the result. Such moves get no
// praise and do not count as good ones, so random play cannot look skilful.
const settled = { kind: 'settled', symbol: '－', label: '勝負已明' };
const isSettled = (score) => chance(score) > 90 || chance(score) < 10;

function assertActive(signal) {
  if (signal?.aborted) throw signal.reason ?? new DOMException('已停止分析。', 'AbortError');
}

function terminalEvaluation(position) {
  if (position.isCheckmate()) return { score: -mateScore, bestMove: null, checkmate: true };
  if (position.isDraw()) return { score: 0, bestMove: null };
  return null;
}

function readReviewPositions(records) {
  if (!Array.isArray(records) || records.length < 2) throw new Error('本局還沒有可分析的走法。');

  try {
    if (typeof records[0]?.fen !== 'string') throw new Error();
    const position = new Chess(records[0].fen);
    const initial = { fen: position.fen(), terminal: terminalEvaluation(position) };
    const positions = records.slice(1).map((record) => {
      const move = position.move(record.move);
      if (move.color !== record.move.color || position.fen() !== record.fen) throw new Error();
      return { move, terminal: terminalEvaluation(position) };
    });
    return { initial, positions };
  } catch {
    throw new Error('這局棋譜有不一致的走法，暫時無法分析。');
  }
}

function exchange(worker, commands, readLine, signal, timeoutMs) {
  assertActive(signal);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => finish(reject, new Error('棋力分析等太久了，請再試一次。')), timeoutMs);

    function finish(callback, result) {
      clearTimeout(timer);
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
      signal?.removeEventListener('abort', handleAbort);
      callback(result);
    }

    function handleMessage(event) {
      if (typeof event.data !== 'string') return;
      try {
        for (const line of event.data.split('\n')) {
          const result = readLine(line.trim());
          if (result !== undefined) {
            finish(resolve, result);
            return;
          }
        }
      } catch (error) {
        finish(reject, error);
      }
    }

    function handleError() {
      finish(reject, new Error('棋力引擎載入失敗，可以先用棋譜回看。'));
    }

    function handleAbort() {
      finish(reject, signal.reason ?? new DOMException('已停止分析。', 'AbortError'));
    }

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);
    signal?.addEventListener('abort', handleAbort, { once: true });
    try {
      for (const command of commands) worker.postMessage(command);
    } catch (error) {
      finish(reject, error);
    }
  });
}

function evaluate(worker, setup, signal) {
  let score;
  return exchange(worker, [setup, 'go movetime ' + timePerPositionMs], (line) => {
    const evaluation = /^info .*?\bscore (cp|mate) (-?\d+)(?: (upperbound|lowerbound))?(?: |$)/.exec(line);
    if (evaluation && !evaluation[3]) {
      const raw = Number(evaluation[2]);
      score = evaluation[1] === 'mate'
        ? Math.sign(raw) * (mateScore - Math.min(Math.abs(raw), 100) * 15)
        : raw;
    }
    const bestMove = /^bestmove (\S+)/.exec(line)?.[1];
    if (!bestMove) return;
    if (!coordinateMove.test(bestMove) || !Number.isFinite(score)) {
      throw new Error('棋力引擎暫時無法評估這個局面。');
    }
    return { score, bestMove };
  }, signal, 8000);
}

function matingReply(fen) {
  const board = new Chess(fen);
  if (!board.isDrawByFiftyMoves()) return board.moves().find(san => san.endsWith('#'));
}

// Even at nearly zero winning chances, a child can still learn to stop mate.
// Only examine alternatives when the opponent actually has a legal mate in one.
export function mateRisk(move, preferred) {
  const mateReply = matingReply(move.after);
  if (!mateReply) return null;
  const options = new Chess(move.before).moves({ verbose: true });
  const safe = m => m.lan !== move.lan && !matingReply(m.after);
  const defense = options.find(m => m.san.endsWith('#')) ??
    options.find(m => m.lan === preferred && safe(m)) ?? options.find(safe);
  return { mateReply, defense: defense?.lan ?? null };
}

function gradeMove({ move, terminal }, before, after) {
  const risk = !terminal && mateRisk(move, before.bestMove);
  // If every legal move permits mate, there is no better alternative to show.
  const bestMove = risk ? risk.defense ?? move.lan : before.bestMove;
  // UCI scores favor the side to move. The side to move changes after a ply.
  const best = bestMove === move.lan || after.checkmate;
  const moveLoss = best ? 0 : Math.max(0, before.score + after.score);
  const chanceLoss = best ? 0 : Math.max(0, chance(before.score) - chance(-after.score));
  let grade = best ? top : grades.find((entry) => chanceLoss <= entry.maximumLoss);
  // A mate in one that was passed by deserves a second look, even when the
  // game stays won.
  if (!best && before.score >= mateInOne && chanceLoss <= grades[1].maximumLoss) grade = grades[2];
  if (!best && before.score < mateInOne) {
    // The child saw what to capture and only used another piece. That is a find,
    // not a slip, unless the wrong piece gives the gain back.
    const found = move.captured && bestMove.slice(2, 4) === move.to && chanceLoss <= grades[3].maximumLoss && moveLoss <= 300;
    // Getting closer to a forced mate still earns praise.
    const closing = before.score >= mateScore - 1500 && moveLoss === 0;
    if (found) grade = grades[Math.min(grades.indexOf(grade), 1)];
    else if (!closing && isSettled(before.score) && grades.indexOf(grade) < 2) grade = settled;
  }
  if (risk?.defense) grade = grades.at(-1);
  const { kind, symbol, label } = grade;
  return {
    kind, symbol, label, moveLoss, chanceLoss: Math.round(chanceLoss * 10) / 10,
    whiteScore: move.color === 'w' ? -after.score : after.score,
    bestMove,
    ...(risk && { mateReply: risk.mateReply, forcedMate: !risk.defense }),
  };
}

export async function reviewGame(records, { signal, onMove } = {}) {
  assertActive(signal);
  const { initial, positions } = readReviewPositions(records);
  if (typeof Worker !== 'function' || typeof WebAssembly !== 'object') {
    throw new Error('這台裝置暫時無法執行棋力分析，可以先用棋譜回看。');
  }

  const worker = new Worker(engineScript);
  try {
    await exchange(worker, ['uci'], (line) => line === 'uciok' ? true : undefined, signal, 25000);
    await exchange(worker, ['isready'], (line) => line === 'readyok' ? true : undefined, signal, 8000);

    const setup = 'position fen ' + initial.fen;
    let before = initial.terminal ?? await evaluate(worker, setup, signal);
    const moves = [];
    const results = [null];
    for (const [index, position] of positions.entries()) {
      moves.push(position.move.lan);
      const after = position.terminal ?? await evaluate(worker, setup + ' moves ' + moves.join(' '), signal);
      const result = gradeMove(position, before, after);
      results.push(result);
      onMove?.(result, index + 1, positions.length);
      assertActive(signal);
      before = after;
    }
    return results;
  } finally {
    worker.terminate();
  }
}
