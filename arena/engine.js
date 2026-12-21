import { Chess } from '../vendor/chess.js';

const script = new URL('../vendor/stockfish/stockfish-19-lite-single.js', import.meta.url);
// Skills are Stockfish's own playing-strength settings, not estimated Elo.
// Cap both time and depth for quicker replies on slower classroom devices.
const limits = {
  5: { skill: 0, depth: 3, ms: 180 },
  6: { skill: 3, depth: 5, ms: 240 },
  7: { skill: 7, depth: 8, ms: 360 },
  8: { skill: 11, depth: 12, ms: 480 },
  9: { skill: 16, depth: 16, ms: 700 },
  10: { skill: 20, ms: 1000 },
};

const worth = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const pick = list => list[Math.floor(Math.random() * list.length)];

// Estimate how much the opponent can win in one exchange. At level 3 the
// opponent notices only the destination. Level 4 scans all exposed pieces.
function exposure(after, square, piece) {
  const attackers = after.attackers(square, after.turn());
  if (!attackers.length) return 0;
  if (!after.isAttacked(square, piece.color)) return worth[piece.type];
  const cheapest = Math.min(...attackers.map(sq => worth[after.get(sq).type] ?? 100));
  return Math.max(0, worth[piece.type] - cheapest);
}

function beginnerScore(move, level) {
  if (move.san.endsWith('#')) return 1000;
  const after = new Chess(move.after);
  if (after.isStalemate()) return 0;
  const gain = (worth[move.captured] ?? 0) + (move.promotion ? worth[move.promotion] - 1 : 0);
  const check = move.san.endsWith('+') ? 0.35 : 0;
  if (level === 3) {
    const risk = move.piece === 'k' ? 0 : exposure(after, move.to, after.get(move.to));
    return gain + check - risk * 0.7 + Math.random() * 1.6;
  }
  let risk = 0;
  for (const piece of after.board().flat()) {
    if (piece?.color !== move.color || piece.type === 'k') continue;
    risk = Math.max(risk, exposure(after, piece.square, piece));
  }
  const develop = 'nb'.includes(move.piece) && '18'.includes(move.from[1]) ? 0.35 : 0;
  const center = /^[de][45]$/.test(move.to) ? 0.25 : 0;
  const castle = move.isKingsideCastle() || move.isQueensideCastle() ? 0.75 : 0;
  return gain - risk + check + develop + center + castle + Math.random() * 0.55;
}

function beginnerMove(moves, level) {
  if (level < 3) {
    const usual = moves.filter(m => !m.promotion || m.promotion === 'q');
    const attacks = usual.filter(m => m.captured || m.promotion || m.san.endsWith('#'));
    if (attacks.length && Math.random() < (level === 1 ? 0.1 : 0.8)) return pick(attacks);
    return pick(usual);
  }
  let best;
  let score = -Infinity;
  for (const move of moves) {
    const candidate = beginnerScore(move, level);
    if (candidate > score) {
      best = move;
      score = candidate;
    }
  }
  return best;
}

let engine;
let cancel;
let generation = 0;
const aborted = () => new DOMException('已停止思考。', 'AbortError');

export function stopEngine() {
  generation++;
  cancel?.();
  engine?.terminate();
  engine = null;
}

// Only one search may own the worker. On cancellation terminate it so a
// delayed bestmove from a previous board can never answer a later request.
function search(position, limit, signal) {
  if (typeof Worker !== 'function' || typeof WebAssembly !== 'object') {
    throw new Error('此瀏覽器目前無法使用 Stockfish。');
  }
  const fresh = !engine;
  engine ??= new Worker(script);
  const worker = engine;
  return new Promise((resolve, reject) => {
    let timer;
    let phase = fresh ? 'uci' : 'ready';
    function finish(callback, result) {
      clearTimeout(timer);
      worker.removeEventListener('message', message);
      worker.removeEventListener('error', fail);
      worker.removeEventListener('messageerror', fail);
      signal?.removeEventListener('abort', stopEngine);
      cancel = null;
      callback(result);
    }
    function fail() {
      finish(reject, new Error('Stockfish 載入失敗或思考逾時。'));
    }
    function send(commands, timeout) {
      clearTimeout(timer);
      timer = setTimeout(fail, timeout);
      try {
        for (const command of commands) worker.postMessage(command);
      } catch (error) {
        finish(reject, error);
      }
    }
    function configure() {
      phase = 'ready';
      send(['setoption name Skill Level value ' + limit.skill, 'isready'], 4000);
    }
    function message({ data }) {
      if (typeof data !== 'string') return;
      for (const line of data.trim().split(/\r?\n/)) {
        if (phase === 'uci' && line === 'uciok') configure();
        else if (phase === 'ready' && line === 'readyok') {
          phase = 'move';
          const depth = limit.depth ? ' depth ' + limit.depth : '';
          send([position, 'go movetime ' + limit.ms + depth], limit.ms + 3000);
        } else if (phase === 'move' && line.startsWith('bestmove ')) {
          return finish(resolve, line.split(/\s+/)[1]);
        }
      }
    }
    cancel = () => finish(reject, aborted());
    signal?.addEventListener('abort', stopEngine, { once: true });
    worker.addEventListener('message', message);
    worker.addEventListener('error', fail);
    worker.addEventListener('messageerror', fail);
    if (fresh) send(['uci'], 9000);
    else configure();
  });
}

// Include prior moves for repetition detection, including nonstandard starts.
function positionCommand(game) {
  const history = game.history({ verbose: true });
  if (!history.length) return 'position fen ' + game.fen();
  return 'position fen ' + history[0].before + ' moves ' + history.map(m => m.lan).join(' ');
}

const coordinates = ({ from, to, promotion }) => promotion ? { from, to, promotion } : { from, to };

export async function chooseMove(game, level, { signal, onFallback } = {}) {
  if (signal?.aborted) throw aborted();
  if (!Number.isInteger(level) || level < 1 || level > 10) throw new RangeError('請選第 1 到 10 級。');
  if (cancel) stopEngine();
  const ticket = ++generation;
  if (game.isGameOver()) return null;
  const moves = game.moves({ verbose: true });
  if (moves.length === 1) return coordinates(moves[0]);
  if (level < 5) return coordinates(beginnerMove(moves, level));

  const stale = () => ticket !== generation || signal?.aborted || game.fen() !== moves[0].before;
  try {
    const notation = await search(positionCommand(game), limits[level], signal);
    if (stale()) throw aborted();
    const move = moves.find(m => m.lan === notation);
    if (!move) throw new Error('引擎走法與目前棋局不符。');
    return coordinates(move);
  } catch (error) {
    if (error.name === 'AbortError' || stale()) throw aborted();
    stopEngine();
    onFallback?.(error);
    return coordinates(beginnerMove(moves, 4));
  }
}
