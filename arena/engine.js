import { Chess } from '../vendor/chess.js';
import { feat } from './companions.js?v=night-1';
import { loot } from './tactics.js?v=2';

const script = new URL('../vendor/stockfish/stockfish-19-lite-single.js', import.meta.url);
const awakenedMs = 3000;
// Story opponents learn one idea at a time. A lapse means overlooking
// tactics for this turn. Noise and exchange costs are in pawn units.
const tactics = {
  4: { lapse: .35, noise: 2.5, exchange: 0 },
  5: { lapse: .28, noise: 2.0, exchange: .4 },
  6: { lapse: .23, noise: 1.6, exchange: .7 },
  7: { lapse: .19, noise: 1.3, exchange: .8 },
  8: { lapse: .15, noise: 1.1, exchange: .9 },
  9: { lapse: .12, noise: .9, exchange: 1 },
  10: { lapse: .08, noise: .7, exchange: 1 },
};

const worth = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const pick = list => list[Math.floor(Math.random() * list.length)];

// Estimate how much the opponent can win in one exchange.
function exposure(after, square, piece) {
  const attackers = after.attackers(square, after.turn());
  if (!attackers.length) return 0;
  if (!after.isAttacked(square, piece.color)) return worth[piece.type];
  const cheapest = Math.min(...attackers.map(sq => worth[after.get(sq).type] ?? 100));
  return Math.max(0, worth[piece.type] - cheapest);
}

function storyScore(move, level) {
  const { noise, exchange } = tactics[level];
  const gain = (worth[move.captured] ?? 0) + (move.promotion ? worth[move.promotion] - 1 : 0);
  const check = move.san.endsWith('+') ? 0.35 : 0;
  const score = gain + check + Math.random() * noise;
  if (!exchange) return score;
  const after = new Chess(move.after);
  if (after.isStalemate()) return -100;
  let risk = 0;
  if (level < 8) {
    if (move.piece !== 'k') risk = exposure(after, move.to, after.get(move.to));
  } else {
    for (const piece of after.board().flat()) {
      if (piece?.color !== move.color || piece.type === 'k') continue;
      risk = Math.max(risk, exposure(after, piece.square, piece));
    }
  }
  if (level < 7) return score - exchange * risk;
  const develop = 'nb'.includes(move.piece) && '18'.includes(move.from[1]) ? 0.35 : 0;
  const center = /^[de][45]$/.test(move.to) ? 0.25 : 0;
  const castle = move.isKingsideCastle() || move.isQueensideCastle() ? 0.75 : 0;
  return score - exchange * risk + develop + center + castle;
}

// The fork and the pin rarely appear by accident. On an inattentive turn their
// guardians slip in a way that sets up their own chapter: nothing is left to
// take for free, yet the student has a real fork or pin to find.
const lessons = new Set([5, 7]);
function invitation(usual, level) {
  const start = Math.floor(Math.random() * usual.length);
  for (let i = 0; i < Math.min(usual.length, 16); i++) {
    const move = usual[(start + i) % usual.length];
    const after = new Chess(move.after);
    if (after.isGameOver() || loot(after) > 0) continue;
    if (after.moves({ verbose: true }).some(reply => feat(level, reply))) return move;
  }
}

function storyMove(moves, level) {
  const usual = moves.filter(m => !m.promotion || m.promotion === 'q');
  const mate = moves.find(m => m.san.endsWith('#'));
  if (level >= 3 && mate) return mate;
  if (level <= 3 || Math.random() < tactics[level].lapse) {
    const gift = lessons.has(level) && invitation(usual, level);
    if (gift) return gift;
    const attacks = usual.filter(m => m.captured || m.promotion || m.san.endsWith('#'));
    const eagerness = level === 1 ? .05 : level === 2 ? .4 : .75;
    return attacks.length && Math.random() < eagerness ? pick(attacks) : pick(usual);
  }
  const ranked = usual.map(move => ({move, score: storyScore(move, level)}))
    .sort((a, b) => b.score - a.score);
  if (level === 10) {
    // Check the leading choice first. Look farther only if it allows mate in one.
    const safe = ranked.find(({move}) => !new Chess(move.after).moves().some(m => m.endsWith('#')));
    if (safe) return safe.move;
  }
  return ranked[0].move;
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
function search(position, signal) {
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
      send(['setoption name Skill Level value 20', 'isready'], 4000);
    }
    function message({ data }) {
      if (typeof data !== 'string') return;
      for (const line of data.trim().split(/\r?\n/)) {
        if (phase === 'uci' && line === 'uciok') configure();
        else if (phase === 'ready' && line === 'readyok') {
          phase = 'move';
          send([position, 'go movetime ' + awakenedMs], awakenedMs + 3000);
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

export async function chooseMove(game, level, { signal, awakened = false } = {}) {
  if (signal?.aborted) throw aborted();
  if (!Number.isInteger(level) || level < 1 || level > 10) throw new RangeError('請選第 1 到 10 級。');
  if (awakened && level !== 10) throw new RangeError('只有第 10 級的魔王能覺醒。');
  if (cancel) stopEngine();
  const ticket = ++generation;
  if (game.isGameOver()) return null;
  const moves = game.moves({ verbose: true });
  if (moves.length === 1) return coordinates(moves[0]);
  if (!awakened) return coordinates(storyMove(moves, level));

  const stale = () => ticket !== generation || signal?.aborted || game.fen() !== moves[0].before;
  try {
    const notation = await search(positionCommand(game), signal);
    if (stale()) throw aborted();
    const move = moves.find(m => m.lan === notation);
    if (!move) throw new Error('引擎走法與目前棋局不符。');
    return coordinates(move);
  } catch (error) {
    if (error.name === 'AbortError' || stale()) throw aborted();
    stopEngine();
    // The awakened opponent must never be replaced by a story move.
    throw error;
  }
}
