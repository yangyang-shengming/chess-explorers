import { Chess } from '../vendor/chess.js';
import { unpack, validEntry } from './duel.js?v=night-1';
import { lesson } from './review.js?v=night-1';

const storageKey = 'chess-odyssey:growth:1';
// [錯題名稱, 給孩子的提示, 給家長看的練習名稱, 家長可以問的一句話]
const topics = {
  mate: ['錯過一步將死', '找出所有能將軍的走法，再看看對方的王還有沒有退路。',
    '找出一步將死', '你能不能教我，怎樣才算「將死」？'],
  danger: ['漏看對手將死', '想像對手可以先走一步。你的王最怕哪裡出現敵人？',
    '提早看出對手要將死', '對手下一步最想做什麼？'],
  loose: ['棋子失去保護', '走之前先看看對方能吃誰。你還有棋子能馬上吃回來嗎？',
    '保護自己的棋子', '你的哪一枚棋子，現在沒有同伴保護？'],
  escape: ['應對將軍', '比較移王、擋住和吃掉攻擊者，哪一招能讓王安心？',
    '被將軍時救王', '王被將軍了，有哪三種辦法可以救？'],
  castle: ['王的安全', '看看王和車中間有沒有空位。王經過的格子安全嗎？',
    '把王藏好', '你的王躲在哪裡比較安全？'],
  capture: ['吃子的時機', '找出可以吃的棋子，先算算對方會怎麼吃回來。',
    '看準吃子的時機', '吃掉這枚棋，對方會不會吃回來？'],
  check: ['將軍的時機', '看看誰能攻擊對方的王。對手得放下什麼來救王？',
    '看準將軍的時機', '你將軍以後，對方可以怎麼逃？'],
  fork: ['同時攻擊', '有沒有一個落點，能一次盯住兩枚對方的棋子？',
    '一次攻擊兩枚棋', '有沒有一步，可以同時盯住對方兩枚棋？'],
  plan: ['下一步的計畫', '找出還沒出力的棋子。它能保護同伴或控制更多格子嗎？',
    '讓每枚棋子都出力', '哪一枚棋子還沒有出來幫忙？'],
};
const resultField = { win: 'wins', loss: 'losses', draw: 'draws' };
const isLevel = n => Number.isInteger(n) && n >= 1 && n <= 10;
const count = n => Number.isSafeInteger(n) && n >= 0;
const validId = n => count(n) && n > 0;
const regular = game => validId(game.id) && isLevel(game.level) && game.practiceFrom == null && !game.awakened;
const isMove = m => typeof m === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m);
const blank = () => ({ games: 0, wins: 0, losses: 0, draws: 0 });
const fresh = () => ({
  levels: Array.from({ length: 10 }, blank), results: [], reviews: [], days: [],
});

// Calendar dates are local to the student. Use UTC solely to count adjacent
// calendar days even when a daylight saving change makes one day 23 hours.
function dayNumber(day) {
  if (day === undefined) {
    const now = new Date();
    return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
  }
  if (typeof day !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(day)) return null;
  const date = new Date(day + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day
    ? date.getTime() / 86400000 : null;
}

function play(board, lan) {
  if (!isMove(lan)) return null;
  try {
    const move = board.move({ from: lan.slice(0, 2), to: lan.slice(2, 4), promotion: lan[4] });
    return move.lan === lan ? move : null;
  } catch { return null; }
}

// Prefer concrete, verifiable tactical consequences. The other labels describe
// the engine's alternative, without guessing why the student chose their move.
function classify(actual, better, best, checked) {
  if (best.san.endsWith('#')) return 'mate';
  const replies = actual.moves({ verbose: true });
  let safeReplies;
  const afterBest = () => safeReplies ??= better.moves({ verbose: true });
  const wins = m => m.san.endsWith('#');
  if (replies.some(wins)) return afterBest().some(wins) ? 'plan' : 'danger';
  for (const m of replies) {
    if (!m.captured || m.isEnPassant()) continue;
    if (afterBest().some(r => r.to === m.to && r.captured === m.captured)) continue;
    if (!new Chess(m.after).moves({ verbose: true }).some(r => r.to === m.to && r.captured)) return 'loose';
  }
  if (checked) return 'escape';
  if (best.isKingsideCastle() || best.isQueensideCastle()) return 'castle';
  if (best.captured) return 'capture';
  if (better.isCheck()) return 'check';
  const targets = better.board().flat().filter(p => p && p.color !== best.color &&
    better.attackers(p.square, best.color).includes(best.to));
  return targets.length >= 2 ? 'fork' : 'plan';
}

function summarize(duel, grades, previous) {
  const { id, level, records, player } = duel;
  const line = records.slice(1).map(r => r.move.lan).join(' ');
  // settled: moves in an already decided game. They stay out of the rate.
  const summary = { id, level, line, through: records.length - 1, good: 0, moves: 0, settled: 0, counts: {}, drills: [] };
  const examples = [];
  for (let i = 1; i < records.length; i++) {
    const { move, fen: after } = records[i];
    const grade = grades[i];
    if (move.color !== player || !grade) continue;
    if (grade.kind === 'settled') {
      summary.settled++;
      continue;
    }
    if (['top', 'good', 'excellent'].includes(grade.kind)) {
      summary.good++;
      summary.moves++;
      continue;
    }
    if (!['inaccuracy', 'mistake', 'blunder'].includes(grade.kind) || grade.bestMove === move.lan) continue;
    const fen = records[i - 1].fen;
    const better = new Chess(fen);
    const checked = better.isCheck();
    const best = play(better, grade.bestMove);
    if (!best) continue;
    // Keep every graded move in the rate, even when it isn't useful as a drill.
    summary.moves++;
    const key = classify(new Chess(after), better, best, checked);
    // An engine's taste in the first four moves is not a mistake to drill.
    if (key === 'plan' && i <= 8) continue;
    summary.counts[key] = (summary.counts[key] || 0) + 1;
    const solved = previous?.drills.some(d => d.i === i && d.fen === fen && d.solved) ?? false;
    examples.push({ i, fen, key, actual: move.lan, best: best.lan, solved });
  }
  // Keep the largest losses and at least one example of each observed topic.
  const cost = d => grades[d.i].chanceLoss ?? grades[d.i].moveLoss;
  examples.sort((a, b) => cost(b) - cost(a));
  const seen = new Set();
  for (const d of examples) {
    if (summary.drills.length < 6 || !seen.has(d.key)) summary.drills.push(d);
    seen.add(d.key);
  }
  return summary;
}

function challenge(review, drill) {
  const { i, key, fen, best, solved } = drill;
  const board = new Chess(fen);
  const move = play(board, best);
  if (!move) return null;
  const answers = [best];
  if (key === 'mate') {
    if (!board.isCheckmate()) return null;
    for (const m of new Chess(fen).moves({ verbose: true })) {
      if (m.san.endsWith('#') && m.lan !== best) answers.push(m.lan);
    }
  }
  const note = lesson([{ fen }, { move, fen: board.fen() }], 1, { bestMove: best, kind: 'top' });
  let explanation = note.actual + '。' + note.comment;
  if (key === 'mate') explanation = '王被將軍了，對方沒有任何合法解法！';
  if (key === 'danger' || key === 'loose') {
    const original = new Chess(fen);
    const actual = play(original, drill.actual);
    if (actual) {
      const risk = lesson([{ fen }, { move: actual, fen: original.fen() }], 1, { bestMove: best, kind: 'mistake' });
      explanation = '原局走了' + risk.actual + '，' + risk.comment.split('。')[0] + '。這次走' + note.actual + '，避開了這個陷阱。';
    }
  }
  return {
    id: review.id + '-' + i, level: review.level, key, fen, solved, answers,
    title: topics[key][0], hint: topics[key][1],
    goal: key === 'mate' ? '只用一步，將死對方的王。' : '回到自己的棋局，找出這次覆盤推薦的那一步。',
    explanation,
  };
}

const reviewLimit = 100;
const resultLimit = 200;
function restore(raw) {
  const data = fresh();
  if (!raw) return data;
  const saved = JSON.parse(raw);
  if (!saved || !Array.isArray(saved.levels) || saved.levels.length !== 10 ||
      !saved.levels.every(row => row && Object.keys(blank()).every(k => count(row[k])))) return data;
  data.levels = saved.levels.map(({ games, wins, losses, draws }) => ({ games, wins, losses, draws }));
  if (Array.isArray(saved.results)) data.results = saved.results.filter(r => r && regular(r) &&
    Object.hasOwn(resultField, r.result)).slice(-resultLimit);
  if (Array.isArray(saved.days)) data.days = saved.days.filter(Number.isSafeInteger);
  if (Array.isArray(saved.reviews)) data.reviews = saved.reviews.filter(r => r && regular(r) &&
    count(r.through) && count(r.moves) && count(r.good) && (r.settled === undefined || count(r.settled)) && r.counts &&
    Object.entries(r.counts).every(([key, n]) => Object.hasOwn(topics, key) && count(n)) &&
    Array.isArray(r.drills) && r.drills.every(d => d && validId(d.i) && isMove(d.best) &&
      Object.hasOwn(topics, d.key) && typeof d.fen === 'string' && typeof d.solved === 'boolean')
  ).slice(0, reviewLimit);
  return data;
}

export function createGrowth(storage) {
  let data = fresh();
  let saved = !!storage;
  let lastRead = null;
  // Two levels may be open in different tabs. Reload a newer journal before
  // editing, except when local writes failed and progress exists only in RAM.
  function refresh() {
    if (!saved) return;
    try {
      const raw = storage.getItem(storageKey);
      if (raw !== lastRead) data = restore(raw);
      lastRead = raw;
    } catch { saved = false; }
  }
  function persist() {
    try {
      const raw = JSON.stringify(data);
      storage.setItem(storageKey, raw);
      lastRead = raw;
      saved = true;
    }
    catch { saved = false; }
  }
  function counted(id) { return data.results.some(r => r.id === id); }
  function add(game) {
    const { id, level, end } = game;
    if (!regular(game) || !end || !Object.hasOwn(resultField, end.result) || counted(id)) return false;
    const totals = data.levels[level - 1];
    totals.games++;
    totals[resultField[end.result]]++;
    data.results.push({ id, level, result: end.result, through: game.records.length - 1 });
    if (data.results.length > resultLimit) data.results.shift();
    return true;
  }
  function snapshot(day) {
    refresh();
    const levels = data.levels.map((row, i) => ({ level: i + 1, ...row }));
    const totals = blank();
    for (const row of levels) for (const k of Object.keys(totals)) totals[k] += row[k];
    const errors = new Map();
    let good = 0, moves = 0;
    for (const r of data.reviews) {
      good += r.good;
      moves += r.moves;
      for (const [key, n] of Object.entries(r.counts)) {
        const [label, tip, practice, ask] = topics[key];
        if (!errors.has(key)) errors.set(key, { key, label, tip, practice, ask, count: 0, unsolved: 0 });
        const entry = errors.get(key);
        entry.count += n;
        entry.unsolved += r.drills.filter(d => d.key === key && !d.solved).length;
      }
    }
    const mistakes = [...errors.values()].sort((a, b) => b.count - a.count);
    const days = new Set(data.days);
    const now = dayNumber(day);
    const today = days.has(now);
    let streak = 0;
    for (let d = today ? now : now - 1; days.has(d); d--) streak++;
    const recent = data.results.slice(-10).map(({ id, level, result, through }) => {
      const review = data.reviews.find(r => r.id === id && r.through === through);
      const item = { id, level, result };
      if (review) Object.assign(item, { good: review.good, moves: review.moves });
      return item;
    });
    return {
      ...totals, levels, recent,
      analyzed: data.reviews.length, good, moves, mistakes,
      streak, today, days: days.size, saved,
    };
  }
  return {
    snapshot,
    seed(shelf) {
      refresh();
      let changed = false;
      for (const entry of [...shelf].reverse()) {
        if (!validEntry(entry) || !entry.result || !regular(entry) || counted(entry.id)) continue;
        try { if (add(unpack(entry))) changed = true; } catch { /* Ignore damaged old games. */ }
      }
      if (changed) persist();
    },
    record(duel) { refresh(); if (add(duel)) persist(); },
    needsReview(entry) {
      refresh();
      if (!validEntry(entry) || !entry.result || !regular(entry) ||
          entry.moves.length < (entry.player === 'w' ? 1 : 2)) return false;
      // An older summary may have skipped opening moves. Reanalyse that game
      // once if its full move list is still available on this device.
      const turns = Math.floor((entry.moves.length + (entry.player === 'w' ? 1 : 0)) / 2);
      return !data.reviews.some(r => r.id === entry.id && r.moves + (r.settled ?? 0) === turns && r.line === entry.moves.join(' '));
    },
    review(duel, grades) {
      if (!regular(duel)) return;
      refresh();
      const prior = data.reviews.find(r => r.id === duel.id);
      const summary = summarize(duel, grades, prior);
      if (!summary.moves && !summary.settled) return;
      data.reviews = [summary, ...data.reviews.filter(r => r !== prior)].slice(0, reviewLimit);
      persist();
    },
    invalidate(duel) {
      if (!regular(duel)) return;
      refresh();
      const i = data.reviews.findIndex(r => r.id === duel.id && r.through >= duel.records.length);
      if (i < 0) return;
      data.reviews.splice(i, 1);
      persist();
    },
    puzzle(key, excludeId) {
      refresh();
      const keys = key ? [key] : snapshot().mistakes.map(m => m.key);
      for (const done of [false, true]) for (const topic of keys) for (const r of data.reviews) {
        for (const drill of r.drills) {
          if (drill.solved !== done || drill.key !== topic || excludeId === r.id + '-' + drill.i) continue;
          try {
            const task = challenge(r, drill);
            if (task) return task;
          } catch { /* Skip a corrupt stored position. */ }
        }
      }
      return null;
    },
    solve(id) {
      refresh();
      for (const r of data.reviews) {
        const drill = r.drills.find(d => id === r.id + '-' + d.i);
        if (!drill || drill.solved) continue;
        drill.solved = true;
        persist();
        return;
      }
    },
    // The totals that travel in an expedition code. Games and drills stay here.
    carry() {
      refresh();
      return {
        levels: data.levels.map(({ wins, draws, losses }) => ({ wins, draws, losses })),
        days: [...data.days].sort((a, b) => a - b),
      };
    },
    // Keep the larger of each total, so entering a code twice adds nothing.
    adopt({ levels, days }) {
      refresh();
      levels.forEach((row, i) => {
        const mine = data.levels[i];
        for (const key of ['wins', 'draws', 'losses']) mine[key] = Math.max(mine[key], row[key]);
        mine.games = mine.wins + mine.draws + mine.losses;
      });
      data.days = [...new Set([...data.days, ...days])];
      persist();
      return saved;
    },
    daily(day) {
      refresh();
      const n = dayNumber(day);
      if (n === null || data.days.includes(n)) return;
      data.days.push(n);
      persist();
    },
  };
}
