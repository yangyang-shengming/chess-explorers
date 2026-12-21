import { markTargets, matchOutcome, startPuzzle, tryMove } from '../../rules.js?v=realm-1';
import { explainMistake, explainMove, passedSquare, selectionTip } from './coach.js?v=realm-5.1';

export const checkExample = {
  match: true,
  fen: 'Q3kbnr/p1pqpppp/8/5b2/8/8/PPP1PPPP/RNBQKBNR b KQk - 0 1',
};

export class Position {
  selected = null;
  attempt = null;
  confirmedMove = false;
  targets = [];
  marks = [];
  complete = false;
  message = '';

  #exercise;
  #answers;
  #records;
  #future = [];
  #moves = [];

  constructor(exercise) {
    this.#exercise = exercise ?? { match: true };
    this.chess = startPuzzle(this.#exercise);
    if (exercise?.mark) this.#answers = markTargets(this.chess, exercise);
    this.#records = [];
    this.#record();
  }

  get #stage() {
    const { line } = this.#exercise;
    return line ? line[Math.min(this.#records.length - 1, line.length - 1)] : this.#exercise;
  }

  get objective() {
    if (this.#exercise.match) return '雙方輪流走棋。先點棋子，再點要走到的格子。';
    return this.#stage.objective ?? this.#exercise.objective;
  }

  get hint() {
    return this.#stage.hint ?? null;
  }

  #select(square) {
    this.attempt = null;
    this.selected = square;
    this.#moves = square ? this.chess.moves({ square, verbose: true }) : [];
    this.targets = [...new Set(this.#moves.map(({ to }) => to))];
  }

  get canUndo() {
    return this.#records.length > 1;
  }

  get canRedo() {
    return this.#future.length > 0;
  }

  get lastMove() {
    return this.#records.at(-1).move;
  }

  get passedSquare() {
    return this.complete ? null : passedSquare(this.#records.at(-1).fen);
  }

  get escapedCheck() {
    return Boolean(this.lastMove && this.#records.at(-2)?.checked);
  }

  get danger() {
    if (!this.chess.inCheck()) return null;
    const color = this.chess.turn();
    const [king] = this.chess.findPiece({ type: 'k', color });
    const attackers = this.chess.attackers(king, color === 'w' ? 'b' : 'w');
    return { king, color, attackers, mate: this.chess.isCheckmate() };
  }

  get visibleDanger() {
    if (this.#exercise.choice && !this.complete) return null;
    const danger = this.danger;
    // An automatic draw can still leave a king in check, with no turn to play.
    return this.#exercise.match && this.complete && !danger?.mate ? null : danger;
  }

  // One record per successful action, including any automatic reply in the same step.
  #record(move = null, plies = 0) {
    this.#select(null);
    const record = { fen: this.chess.fen(), move, plies, checked: this.chess.inCheck() };
    // Playing the same move by hand is another way to step forward.
    const next = this.#future.at(-1);
    if (next && next.record.fen === record.fen &&
        (!this.#answers || next.mark === this.marks.at(-1))) this.#future.pop();
    else this.#future.length = 0;
    this.#records.push(record);
    if (this.#exercise.match) {
      const outcome = matchOutcome(this.chess, this.#records);
      this.complete = Boolean(outcome);
      if (outcome) this.message = outcome.title + '。' + (outcome.result === 'draw' ? outcome.text : '');
    }
    record.message = this.message;
    record.complete = this.complete;
    record.confirmedMove = Boolean(this.#exercise.match && move && !record.complete && !record.checked);
    this.confirmedMove = record.confirmedMove;
  }

  #restore() {
    this.#select(null);
    const record = this.#records.at(-1);
    this.message = record.message;
    this.complete = record.complete;
    this.confirmedMove = record.confirmedMove;
  }

  undo() {
    if (!this.canUndo) return;
    const record = this.#records.pop();
    const moves = [];
    for (let i = 0; i < record.plies; i++) moves.unshift(this.chess.undo());
    const mark = this.#answers ? this.marks.pop() : null;
    this.#future.push({ record, moves, mark });
    this.#restore();
  }

  redo() {
    if (!this.canRedo) return;
    const { record, moves, mark } = this.#future.pop();
    // Replay the moves instead of loading the FEN to preserve repetition counts.
    for (const move of moves) this.chess.move(move);
    if (mark) this.marks.push(mark);
    this.#records.push(record);
    this.#restore();
  }

  answer(choiceId) {
    const { choice, success, incomplete } = this.#exercise;
    if (this.complete || !choice) return;
    this.complete = choiceId === choice.correct;
    this.message = this.complete ? success : incomplete;
    if (this.complete) this.#record();
  }

  #mark(square) {
    if (this.marks.includes(square)) return;
    if (!this.#answers.has(square)) {
      this.message = this.#exercise.incomplete;
      return;
    }
    this.marks.push(square);
    this.complete = this.marks.length === this.#answers.size;
    this.message = this.complete ? this.#exercise.success : `找到 ${this.marks.length} / ${this.#answers.size} 格，再找下一格。`;
    this.#record();
  }

  tap(square, promotion) {
    if (this.complete || this.#exercise.choice || !/^[a-h][1-8]$/.test(square)) return;
    if (this.#answers) return this.#mark(square);

    const from = this.selected;
    const stage = this.#stage;
    this.attempt = null;
    this.confirmedMove = false;
    const own = this.chess.get(square)?.color === this.chess.turn();
    // 2E has specific feedback for trying to land on a friendly pawn.
    if (own && !stage.feedback?.[from + square]) {
      this.#select(from === square ? null : square);
      this.message = this.selected && this.#exercise.match ? selectionTip(this.chess, square, this.#moves) : '';
      return;
    }
    if (!from) {
      const side = this.chess.turn() === 'w' ? '白' : '黑';
      this.message = '現在輪到' + side + '方，請先點一枚' + side + '棋。';
      return;
    }
    if (!promotion && this.#moves.some((move) => move.to === square && move.promotion)) {
      this.message = '';
      return 'promote';
    }

    const goal = this.#exercise.match ? { anyLegal: true } : stage;
    const result = tryMove(this.chess, goal, from, square, promotion);
    if (result.state !== 'success') {
      if (result.state === 'illegal') {
        this.attempt = square;
        this.message = stage.feedback?.[from + square] ?? explainMistake(this.chess, from, square, this.#moves);
      } else this.message = result.text;
      return;
    }
    if (this.#exercise.match) {
      // Let the check panel take priority. Save the rest along with the
      // successful move so stepping back/forward never revives a mistake.
      const move = this.#moves.find(move => move.to === square && move.promotion === promotion);
      const escaped = this.#records.at(-1).checked;
      this.message = this.chess.inCheck() ? '' : explainMove(move, escaped);
      this.#record({ from, to: square }, 1);
      return;
    }
    if (stage.reply) this.chess.move(stage.reply);
    this.message = result.text;
    this.complete = !stage.reply;
    this.#record(stage.reply ?? { from, to: square }, stage.reply ? 2 : 1);
  }
}
