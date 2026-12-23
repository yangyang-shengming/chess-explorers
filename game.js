import { replacePlayerInPair } from './class-data.js?v=night-1';
import { exercises, lessons } from './course.js?v=night-1';
import { bindElo } from './elo-ui.js?v=night-1';
import { playerKey, playerName } from './elo.js?v=night-1';
import { readGameLog, specialMove } from './game-log.js?v=night-1';
import { newestMatchDraft, readMatchDrafts, removeMatchDraft, saveMatchDraft } from './match-draft.js?v=night-1';
import { bindMoveAnalysis } from './review-ui.js?v=night-1';
import { bindReadAloud, spokenText } from './read-aloud.js?v=night-1';
import { recaps } from './lesson-recap.js?v=night-1';
import { pieceArt } from './piece-art.js?v=pieces-4';
import { whyNot } from './move-help.js?v=night-1';
import { markTargets, matchOutcome, movesTo, startPuzzle, tryMove } from './rules.js?v=night-1';

const byId = (id) => document.getElementById(id);
const board = byId('board');
const puzzleList = byId('puzzles');
const lessonPicker = byId('lesson-select');
const exerciseTitle = byId('puzzle-title');
const storyPage = byId('story-library');
const lessonButtons = new Map();
const puzzleButtons = new Map();
const squares = new Map();
const exerciseById = new Map(exercises.map((item) => [item.id, item]));
const lessonByExercise = new Map(lessons.flatMap((lesson) => lesson.exercises.map((id) => [id, lesson])));
const order = lessons.flatMap((lesson) => lesson.exercises);

const files = 'abcdefgh';
const ranks = '87654321';
const pieceNames = { k: '王', q: '皇后', r: '車', b: '主教', n: '馬', p: '兵' };
const progressKey = 'chess-explorers:completed:v1';
const moveAssistKey = 'chess-explorers:show-legal-moves';
const moveLabels = { castle: '王車易位', 'en-passant': '吃過路兵', promotion: '兵升變' };
const moveAssist = byId('show-legal-moves');
const completed = readProgress();

let exercise;
let lesson;
let state;
let matchSession;
let listedMoves;
let recovery;
let storyLibrary;

try {
  moveAssist.checked = localStorage.getItem(moveAssistKey) !== 'off';
} catch {
  // The board keeps its default hint setting if preferences cannot be read.
}

function readProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(progressKey) ?? '[]');
    return new Set(Array.isArray(saved) ? saved.filter((id) => exerciseById.has(id)) : []);
  } catch {
    return new Set();
  }
}

function completeExercise() {
  completed.add(exercise.id);
  try {
    localStorage.setItem(progressKey, JSON.stringify([...completed]));
  } catch {
    // The current session works even if browser storage is unavailable.
  }
  renderProgress();
}

function node(tag, className, text = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function button(className, label, action) {
  const element = node('button', className, label);
  element.type = 'button';
  element.addEventListener('click', action);
  return element;
}

function createNavigation() {
  for (const item of lessons) {
    const count = node('span', 'lesson-count');
    const label = node('span', 'lesson-name', item.title);
    const choice = button('lesson-link', '', () => openLesson(item.number));
    choice.dataset.lesson = item.number;
    choice.append(node('span', 'lesson-index', String(item.number)), label, count);
    byId('lessons').append(choice);

    const option = node('option', '', `第 ${item.number} 堂　${item.title}`);
    option.value = item.number;
    lessonButtons.set(item.number, { choice, count, option });
    lessonPicker.append(option);
  }
  lessonPicker.addEventListener('change', () => openLesson(Number(lessonPicker.value)));

  for (const item of exercises) {
    const done = node('span', 'puzzle-done', '✓');
    done.setAttribute('aria-hidden', 'true');
    const choice = button('puzzle-choice', '', () => {
      if (exercise.id !== item.id) openExercise(item.id);
    });
    choice.dataset.puzzle = item.id;
    choice.append(node('span', 'puzzle-number', item.id), done);
    puzzleList.append(choice);
    puzzleButtons.set(item.id, { choice, done });
  }
}

function createBoard() {
  for (const file of files) byId('files').append(node('span', 'coordinate', file));
  for (const rank of ranks) byId('ranks').append(node('span', 'coordinate', rank));

  for (const [row, rank] of [...ranks].entries()) {
    for (const [column, file] of [...files].entries()) {
      const square = file + rank;
      const choice = button('square', '', () => selectSquare(square));
      choice.dataset.square = square;
      choice.dataset.tone = (row + column) % 2 === 0 ? 'light' : 'dark';
      const pieceNode = node('img', 'piece');
      pieceNode.alt = '';
      pieceNode.draggable = false;
      const targetNode = node('span', 'cargo');
      const markNode = node('span', 'square-mark', '✓');
      for (const item of [pieceNode, targetNode, markNode]) item.setAttribute('aria-hidden', 'true');
      choice.append(pieceNode, targetNode, markNode);
      board.append(choice);
      squares.set(square, { choice, pieceNode, targetNode, markNode });
    }
  }

  board.addEventListener('keydown', (event) => {
    const offsets = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    const offset = offsets[event.key];
    const current = event.target.dataset.square;
    if (!offset || !current) return;
    event.preventDefault();
    const fileIndex = files.indexOf(current[0]) + offset[0];
    const rankNumber = Number(current[1]) + offset[1];
    if (fileIndex < 0 || fileIndex > 7 || rankNumber < 1 || rankNumber > 8) return;
    state.cursor = files[fileIndex] + rankNumber;
    renderBoard();
    squares.get(state.cursor).choice.focus({ preventScroll: true });
  });
}

function describePiece(piece) {
  return (piece.color === 'w' ? '白' : '黑') + pieceNames[piece.type];
}

function currentStage() {
  return exercise.line?.[state.step] ?? exercise;
}

function makeSession(item, saved) {
  const position = saved?.position ?? startPuzzle(item);
  return {
    position, cursor: 'a1', selected: null, mistake: null, played: saved?.records.at(-1).move ?? null, pending: null,
    solved: false, hint: false, step: 0, reviewIndex: null, reviewPosition: null,
    targets: item.mark ? markTargets(position, item) : null, marks: new Set(),
    records: item.match ? saved?.records ?? [{ fen: position.fen() }] : null,
    outcome: null, archive: null,
    match: item.match ? { id: saved?.id ?? crypto.randomUUID(), pair: saved?.pair ?? null } : null,
  };
}

function reviewRecords() {
  return state.archive?.records ?? state.records;
}

function legalDestinations() {
  // 對局可以一直標；題目要先自己想，走不了的時候才標出這枚棋能去的格子。
  const wanted = exercise.match ? moveAssist.checked : state.stuck;
  if (!wanted || !state.selected || state.pending || state.outcome || state.reviewIndex !== null) {
    return new Map();
  }
  return new Map(state.position.moves({ square: state.selected, verbose: true })
    .map((move) => [move.to, move.isCapture() || move.isEnPassant()]));
}

function renderBoard() {
  const position = state.reviewPosition ?? state.position;
  const played = state.reviewIndex === null ? state.played : reviewRecords()[state.reviewIndex].move;
  const inCheck = position.inCheck() && (!exercise.choice || state.hint || state.solved);
  const hints = state.hint ? currentStage().hint.squares : [];
  const legal = legalDestinations();
  for (const [square, { choice, pieceNode, targetNode, markNode }] of squares) {
    const piece = position.get(square);
    const checked = inCheck && piece?.type === 'k' && piece.color === position.turn();
    const target = !state.solved && square === exercise.target;
    const marked = state.marks.has(square);
    const description = [square, piece ? describePiece(piece) : '空格'];
    if (target) description.push('指定落點');
    if (checked) description.push('被將軍');
    if (marked) description.push('已找到');
    if (legal.has(square)) description.push(legal.get(square) ? '可以吃子' : '合法落點');
    choice.setAttribute('aria-label', description.join('，'));
    choice.setAttribute('aria-pressed', String(square === state.selected || marked));
    choice.tabIndex = square === state.cursor ? 0 : -1;
    choice.classList.toggle('is-selected', square === state.selected);
    choice.classList.toggle('is-checked', checked);
    choice.classList.toggle('is-hinted', hints.includes(square));
    choice.classList.toggle('is-mistake', square === state.mistake);
    choice.classList.toggle('is-played', Boolean(played && (played.from === square || played.to === square)));
    choice.classList.toggle('is-marked', marked);
    choice.classList.toggle('is-legal', legal.has(square));
    choice.classList.toggle('is-legal-capture', legal.get(square) === true);
    pieceNode.hidden = !piece;
    if (piece) {
      const source = pieceArt(piece.color, piece.type);
      if (pieceNode.src !== source) pieceNode.src = source;
    } else {
      pieceNode.removeAttribute('src');
    }
    targetNode.hidden = !target;
    markNode.hidden = !marked;
  }
}

function renderProgress() {
  byId('progress-text').textContent = `${completed.size} / ${exercises.length}`;
  const bar = byId('progress-bar');
  bar.setAttribute('aria-valuemax', String(exercises.length));
  bar.setAttribute('aria-valuenow', String(completed.size));
  byId('progress-fill').style.width = `${completed.size / exercises.length * 100}%`;

  for (const item of lessons) {
    const { choice, count, option } = lessonButtons.get(item.number);
    const done = item.exercises.filter((id) => completed.has(id)).length;
    count.textContent = `${done}/${item.exercises.length}`;
    // 手機只看得到選單，做完的堂數要在這裡看得出來。
    const name = `第 ${item.number} 堂　${item.title}`;
    option.textContent = done === item.exercises.length ? `✓ ${name}` : `${name}（${done}/${item.exercises.length}）`;
    choice.setAttribute('aria-current', item.number === lesson.number ? 'step' : 'false');
  }

  for (const item of exercises) {
    const { choice, done } = puzzleButtons.get(item.id);
    choice.hidden = !lesson.exercises.includes(item.id);
    choice.setAttribute('aria-current', String(item.id === exercise.id));
    choice.setAttribute('aria-label', `題目 ${item.id} ${item.title}${completed.has(item.id) ? '，已通關' : ''}`);
    done.hidden = !completed.has(item.id);
  }
  const current = puzzleButtons.get(exercise.id).choice;
  puzzleList.scrollLeft = current.offsetLeft - (puzzleList.clientWidth - current.offsetWidth) / 2;
}

function report(kind, heading, message) {
  hush();
  byId('feedback').dataset.state = kind;
  byId('feedback-title').textContent = heading;
  byId('feedback-text').textContent = message;
  if (kind !== 'ready' && !exercise.match) requestAnimationFrame(keepAnswerInView);
}

// 還沒作答時唸題目，作答後唸回饋。
const hush = bindReadAloud(byId('read-aloud'), () => {
  const { state: kind } = byId('feedback').dataset;
  const read = (id) => byId(id).textContent;
  return kind === 'ready' ? spokenText(read('puzzle-title'), read('objective')) : spokenText(read('feedback-title'), read('feedback-text'));
});

// 手機一次放不下整頁：開題時從題號開始看，答題後讓棋盤和回饋一起留在畫面裡。
const phone = window.matchMedia('(max-width: 680px)');

function startAtTask() {
  if (phone.matches) byId('game').scrollIntoView({ block: 'start' });
}

function keepAnswerInView() {
  if (!phone.matches || !byId('lesson-recap').hidden) return;
  const missing = byId('retry').parentElement.getBoundingClientRect().bottom + 10 - window.innerHeight;
  const room = board.getBoundingClientRect().top - 6;
  const top = Math.min(missing, room);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (top > 0) window.scrollBy({ top, behavior: calm ? 'auto' : 'smooth' });
}

function reportTurn() {
  if (state.outcome) {
    report('success', state.outcome.title, state.outcome.text + (completed.has(exercise.id) ? '' : `回看完，第 ${lesson.number} 堂就過關了。`));
    return;
  }
  const white = state.position.turn() === 'w';
  const side = white ? '白方' : '黑方';
  const title = state.position.inCheck() ? side + '被將軍' : '輪到' + side;
  const instruction = white ? '點白棋，再點要走到的格子。' : '點黑棋，再點要走到的格子。';
  report('ready', title, (exercise.match ? moveNote(state.played) : '') + instruction);
}

function renderControls() {
  const isReview = state.reviewIndex !== null;
  const recovering = Boolean(exercise.match && recovery);
  byId('hint').hidden = exercise.match === true;
  byId('hint').disabled = state.solved;
  byId('retry').textContent = exercise.match ? '重開這局' : '重試';
  byId('retry').hidden = isReview || recovering;
  byId('move-assist').hidden = !exercise.match || isReview || Boolean(state.outcome);
  byId('review').hidden = !exercise.match || isReview;
  byId('review').disabled = !exercise.match || state.records.length < 2 || Boolean(state.pending);
  byId('review-actions').hidden = !isReview;
  byId('earlier').disabled = !isReview || state.reviewIndex === 0;
  byId('later').disabled = !isReview || state.reviewIndex === reviewRecords().length - 1;
  byId('replay-panel').hidden = !isReview;
  byId('match-recovery').hidden = !recovering;
  byId('match-draft-status').hidden = !exercise.match;
  if (recovering) {
    const pair = recovery.pair;
    const matchName = pair ? pair.white + ' 對 ' + pair.black : '雙人練習局';
    const status = recovery.result ? '等待存入對局庫' : '已走 ' + (recovery.records.length - 1) + ' 手';
    byId('match-recovery-detail').textContent = matchName + '　' + status;
  }
  if (isReview && (state.archive || state.outcome)) {
    moveAnalysis.show(reviewRecords(), state.reviewIndex, state.archive?.game.id ?? state.match.id);
  } else {
    moveAnalysis.hide();
  }
  if (isReview) renderReviewList();

  const nextId = order[order.indexOf(exercise.id) + 1];
  byId('next').hidden = !state.solved || !nextId;
  byId('next').textContent = lesson.exercises.includes(nextId) ? '下一題' : '下一堂';
  const nextActivity = byId('next-activity');
  nextActivity.hidden = !lesson.nextActivity;
  nextActivity.textContent = lesson.nextActivity?.label ?? '';
  renderRecap();

  for (const choice of byId('choices').children) choice.disabled = state.solved;
  elo.show({
    visible: exercise.match === true,
    match: state.match,
    ended: Boolean(state.outcome),
    reviewing: isReview,
    archived: Boolean(state.archive),
    hasMoves: Boolean(state.records?.length > 1),
    promotionPending: Boolean(state.pending),
    recovering,
  });
}

// 家長一掃進來就能點開，孩子過關後的收尾也用同一段話。
function askAtHome(number) {
  const [, question, answer] = recaps[number].parent;
  return `可以這樣問：「${question}」參考答案：${answer}`;
}

// Stays on the page once every exercise in the lesson is done. The next-lesson button moves to its end.
function renderRecap() {
  const finished = lesson.exercises.every((id) => completed.has(id));
  const ready = !exercise.match || (Boolean(state.outcome || state.reviewIndex !== null) && !state.archive);
  const panel = byId('lesson-recap');
  panel.hidden = !finished || !ready;
  if (panel.hidden) byId('retry').after(byId('next'));
  else panel.append(byId('next'));
  if (panel.hidden || panel.dataset.lesson === String(lesson.number)) return;
  const { title, dare, parent, play } = recaps[lesson.number];
  panel.dataset.lesson = lesson.number;
  byId('recap-title').textContent = `第 ${lesson.number} 堂過關　${title}`;
  byId('recap-question').textContent = dare[0];
  byId('recap-answer').open = false;
  byId('recap-answer').querySelector('p').textContent = dare[1];
  byId('recap-focus').textContent = parent[0];
  byId('recap-ask').textContent = askAtHome(lesson.number);
  byId('recap-play').hidden = !play;
  if (play) {
    byId('recap-play').querySelector('p').textContent = play.text;
    const link = byId('recap-play').querySelector('a');
    link.textContent = play.label;
    link.href = play.href ?? './arena/' + (play.level ? '?level=' + play.level : '');
  }
}

// On a phone the panel opens below the fold, so bring the result and the panel into view.
function showRecap() {
  const panel = byId('lesson-recap');
  // 復盤時要看著棋盤按上一步、下一步，畫面留在原位。
  if (panel.hidden || exercise.match || panel.getBoundingClientRect().top < window.innerHeight * .7) return;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  byId('feedback').scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
}

function setPlayNavigation(active) {
  for (const id of ['play-learn', 'play-match', 'play-history']) {
    if (id === active) byId(id).setAttribute('aria-current', 'page');
    else byId(id).removeAttribute('aria-current');
  }
}

function openExercise(id, { focusTitle = false, reset = false, keepHash = false } = {}) {
  const previousLesson = lesson;
  hush();
  exercise = exerciseById.get(id);
  lesson = lessonByExercise.get(id);
  state = (exercise.match && matchSession && !reset) ? matchSession : makeSession(exercise);
  if (exercise.match) {
    matchSession = state;
    if (recovery === undefined) findMatchDraft();
  }

  if (previousLesson !== lesson) for (const id of ['lesson-notes', 'parent-note']) byId(id).open = false;
  lessonPicker.value = lesson.number;
  byId('game').dataset.lesson = lesson.number;
  setPlayNavigation(exercise.match ? 'play-match' : 'play-learn');
  byId('lesson-topic').textContent = `第 ${lesson.number} 堂　${lesson.topic}`;
  byId('lesson-title').textContent = lesson.title;
  byId('lesson-intro').textContent = lesson.intro;
  byId('activity').textContent = lesson.activity;
  byId('parent-focus').textContent = recaps[lesson.number].parent[0];
  byId('parent-pieces').replaceChildren(...(recaps[lesson.number].pieces ?? []).map(([type, name]) => {
    const item = node('span', '', name), picture = node('img', '');
    picture.src = pieceArt('w', type);
    picture.alt = '';
    item.prepend(picture);
    return item;
  }));
  byId('parent-ask').textContent = askAtHome(lesson.number);
  exerciseTitle.textContent = exercise.title;
  byId('objective').textContent = currentStage().objective ?? exercise.objective;

  const choices = byId('choices');
  choices.hidden = !exercise.choice;
  choices.replaceChildren(...(exercise.choice?.options ?? []).map(({ value, label }) =>
    button('action', label, () => answerChoice(value))
  ));
  byId('promotions').hidden = true;
  state.pending = null;

  if (exercise.mark) {
    report('ready', `找到 ${state.marks.size} / ${state.targets.size} 格`, '直接點棋盤上的格子。');
  } else if (exercise.choice) {
    report('ready', '這個局面怎麼判斷', '觀察棋盤，再選一個答案。');
  } else if (state.reviewIndex !== null) {
    showReview(state.reviewIndex);
  } else {
    reportTurn();
  }
  if (!keepHash && location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
  renderBoard();
  renderProgress();
  renderControls();
  if (focusTitle) exerciseTitle.focus({ preventScroll: true });
  if (previousLesson !== lesson) revealMatchDraft();
}

function openLesson(number) {
  if (lesson?.number === number) return;
  const selectedLesson = lessons.find((item) => item.number === number);
  if (!selectedLesson) return;
  const id = selectedLesson.exercises.find((item) => !completed.has(item)) ?? selectedLesson.exercises[0];
  openExercise(id);
}

function finish(text) {
  state.solved = true;
  state.hint = false;
  state.mistake = null;
  state.selected = null;
  completeExercise();
  report('success', completed.size === exercises.length ? '全部通關' : '通關成功', text);
  renderControls();
  showRecap();
}

function answerChoice(value) {
  if (state.solved) return;
  if (value === exercise.choice.correct) finish(exercise.success);
  else report('incomplete', '再看一次棋盤', exercise.incomplete);
  renderBoard();
}

function findSquare(square) {
  if (state.marks.has(square)) return;
  if (state.targets.has(square)) {
    state.marks.add(square);
    state.mistake = null;
    if (state.marks.size === state.targets.size) finish(exercise.success);
    else report('ready', `找到 ${state.marks.size} / ${state.targets.size} 格`, '再找下一格。');
  } else {
    state.mistake = square;
    report('incomplete', '再看這個格子', exercise.incomplete);
  }
}

function selectSquare(square) {
  state.cursor = square;
  if (exercise.match && recovery) return;
  if (state.solved || state.pending || state.outcome || state.reviewIndex !== null || exercise.choice) {
    renderBoard();
    return;
  }
  if (exercise.mark) {
    findSquare(square);
    renderBoard();
    return;
  }
  const piece = state.position.get(square);
  const sameSide = piece?.color === state.position.turn();
  const feedbackKey = state.selected + square;
  if (state.selected && (!sameSide || currentStage().feedback?.[feedbackKey])) {
    chooseMove(state.selected, square);
  } else if (sameSide) {
    if (state.selected !== square) state.stuck = false;
    state.selected = square;
    state.mistake = null;
    report('ready', '已選' + describePiece(piece), '點出棋子要走到的格子。');
  } else {
    report('ready', '先選一枚輪到的棋子', '再點它要走到的格子。');
  }
  renderBoard();
}

function legalFrom(square) {
  return state.position.moves({ square }).length > 0;
}

function chooseMove(from, to) {
  const candidates = movesTo(state.position, from, to);
  if (!candidates.some((move) => move.promotion)) {
    playMove(from, to);
    return;
  }
  state.pending = { from, to };
  const menu = byId('promotions');
  const buttons = ['q', 'r', 'b', 'n'].map((type) => {
    const option = button('action promotion-option', pieceNames[type], () => {
      const pending = state.pending;
      state.pending = null;
      menu.hidden = true;
      playMove(pending.from, pending.to, type);
      squares.get(pending.to).choice.focus({ preventScroll: true });
    });
    const picture = node('img', 'promotion-piece');
    picture.src = pieceArt(state.position.turn(), type);
    picture.alt = '';
    picture.draggable = false;
    option.prepend(picture);
    return option;
  });
  buttons.push(button('action', '取消', () => {
    state.pending = null;
    menu.hidden = true;
    reportTurn();
    renderControls();
    squares.get(state.cursor).choice.focus({ preventScroll: true });
  }));
  menu.replaceChildren(...buttons);
  menu.hidden = false;
  report('hint', '選擇升變', '兵到達底排，選一枚棋子替換它。');
  renderControls();
  buttons[0].focus({ preventScroll: true });
}

function playMove(from, to, promotion) {
  if (exercise.match) {
    playMatchMove(from, to, promotion);
  } else {
    const stage = currentStage();
    const result = tryMove(state.position, stage, from, to, promotion);
    if (result.state === 'success' && stage.reply) {
      state.position.move(stage.reply);
      state.played = stage.reply;
      state.step += 1;
      state.selected = null;
      state.mistake = null;
      state.stuck = false;
      state.hint = false;
      byId('objective').textContent = currentStage().objective;
      report('hint', '接著走第二步', result.text);
    } else if (result.state === 'success') {
      state.played = { from, to };
      finish(result.text);
    } else {
      state.mistake = to;
      state.stuck = result.state === 'illegal' && legalFrom(from);
      report(result.state, result.title, result.text + (state.stuck ? '圓點是它現在能走的格子。' : ''));
    }
  }
  renderBoard();
}

function draftStatus(text = '', error = false) {
  const status = byId('match-draft-status');
  if (status.textContent !== text) status.textContent = text;
  status.dataset.kind = error ? 'error' : 'info';
}

function findMatchDraft() {
  recovery = null;
  try {
    recovery = newestMatchDraft(localStorage);
  } catch (error) {
    draftStatus(error instanceof DOMException ? '這個瀏覽器無法讀取對局暫存。' : error.message, true);
  }
}

function revealMatchDraft() {
  if (!exercise?.match || !recovery || !storyPage.hidden || location.hash === '#class-records') return;
  requestAnimationFrame(() => {
    if (!exercise?.match || !recovery || !storyPage.hidden || location.hash === '#class-records') return;
    byId('game').scrollIntoView({ block: 'start' });
    byId('match-recovery-title').focus({ preventScroll: true });
  });
}

function stashMatch(session, pgn = session.position.pgn({ maxWidth: 74 })) {
  try {
    saveMatchDraft(localStorage, {
      id: session.match.id,
      pair: session.match.pair,
      fen: session.records[0].fen,
      pgn,
      updatedAt: new Date().toISOString(),
      result: session.outcome?.result,
      playedAt: session.match.draft?.playedAt,
    });
    draftStatus();
  } catch {
    draftStatus('這一步暫存失敗，現在仍可下棋。', true);
  }
}

function forgetDraft(id) {
  try {
    removeMatchDraft(localStorage, id);
  } catch {
    draftStatus('這個瀏覽器無法清除對局暫存。', true);
  }
}

function startMatch(pair) {
  if (recovery) return false;
  const abandoning = state.records.length > 1 && !state.outcome;
  if (abandoning && !window.confirm('這局還沒下完。要放棄並開新局嗎？')) return false;
  if (abandoning) forgetDraft(state.match.id);
  openExercise(exercise.id, { reset: true });
  state.match.pair = pair ?? null;
  elo.clearBoardStatus();
  renderControls();
  return true;
}

function continuePreviousMatch() {
  const saved = recovery;
  if (!saved) return;
  recovery = null;
  matchSession = makeSession(exercise, saved);
  if (saved.result) {
    matchSession.outcome = saved.outcome ?? declaredOutcome(saved.result);
    matchSession.match.draft = savedResult(matchSession, saved.playedAt, saved.pgn);
  }
  openExercise(exercise.id, { focusTitle: true });
  byId('game').scrollIntoView({ block: 'start' });
  if (state.outcome) saveMatch(state);
  else draftStatus('已接續上一局。');
}

function confirmPlayerChange(from, destination) {
  const to = playerName(destination);
  const pairs = [recovery?.pair];
  if (matchSession?.records.length > 1 && !matchSession.match.savedMessage) pairs.push(matchSession.match.pair);
  try {
    pairs.push(...readMatchDrafts(localStorage).map(({ pair }) => pair));
  } catch {
    // The match open in this tab is still checked when local storage is unavailable.
  }
  for (const pair of pairs) {
    if (!pair) continue;
    const changed = replacePlayerInPair(pair, from, to);
    if (playerKey(changed.white) === playerKey(changed.black)) {
      throw new Error('這兩位選手有一局尚未存檔。請先結束或放棄那局，再合併。');
    }
  }
}

function updatePlayer(from, to) {
  if (matchSession?.match.pair) {
    const match = matchSession.match;
    const pair = replacePlayerInPair(match.pair, from, to);
    match.pair = playerKey(pair.white) === playerKey(pair.black) ? null : pair;
    if (match.draft) Object.assign(match.draft, match.pair);
  }
  if (recovery?.pair) recovery.pair = replacePlayerInPair(recovery.pair, from, to);
  try {
    for (const saved of readMatchDrafts(localStorage)) {
      const pair = replacePlayerInPair(saved.pair, from, to);
      if (pair !== saved.pair) saveMatchDraft(localStorage, { ...saved, pair });
    }
  } catch {
    draftStatus('對局暫存裡的代號無法更新。', true);
  }
  if (exercise?.match) renderControls();
}

function savedResult(session, playedAt = new Date().toISOString(), pgn = session.position.pgn({ maxWidth: 74 })) {
  return {
    id: session.match.id,
    ...session.match.pair,
    rated: Boolean(session.match.pair),
    result: session.outcome.result,
    playedAt,
    source: 'board',
    pgn,
  };
}

async function saveMatch(session) {
  const { match, outcome } = session;
  if (!match || !outcome || match.savedMessage || match.saving) return;
  match.saving = true;
  match.saveError = '';
  match.draft ??= savedResult(session);
  stashMatch(session, match.draft.pgn);
  try {
    match.savedMessage = await elo.record(match.draft);
    forgetDraft(match.id);
  } catch (error) {
    match.saveError = error instanceof DOMException ? '這個瀏覽器暫時無法儲存本局。' : error.message;
  } finally {
    match.saving = false;
    if (state === session && exercise.match) renderControls();
  }
}

function finalizeMatch(outcome) {
  state.outcome = outcome;
  state.selected = null;
  state.mistake = null;
  saveMatch(state);
  reportTurn();
  renderControls();
}

function declaredOutcome(result) {
  const title = { white: '白方獲勝', draw: '和棋', black: '黑方獲勝' }[result];
  const text = result === 'draw' ? '雙方同意和棋。' : '對手認輸，這局結束。';
  return { result, title, text };
}

function declareMatchResult(result) {
  if (!exercise.match || state.outcome || state.reviewIndex !== null || state.pending || state.records.length < 2) return;
  finalizeMatch(declaredOutcome(result));
  renderBoard();
}

function playMatchMove(from, to, promotion) {
  const move = movesTo(state.position, from, to).find((candidate) => candidate.promotion === promotion);
  if (!move) {
    state.mistake = to;
    report('illegal', '這一步走不了', whyNot(state.position, from, to));
    return;
  }
  state.position.move(move);
  state.played = move;
  state.selected = null;
  state.mistake = null;
  state.records.push({ fen: state.position.fen(), move });
  const outcome = matchOutcome(state.position, state.records);
  if (outcome) {
    finalizeMatch(outcome);
  } else {
    stashMatch(state);
    reportTurn();
    renderControls();
  }
}

function showReview(index) {
  const records = reviewRecords();
  const record = records[index];
  if (!record) return;
  state.reviewIndex = index;
  state.reviewPosition = startPuzzle(record);
  byId('resume').textContent = state.archive ? '返回雙人棋盤' : state.outcome ? '返回本局' : '繼續對弈';
  state.selected = null;
  state.mistake = null;
  const move = record.move;
  let caption = move
    ? `${describePiece({ color: move.color, type: move.piece })}從 ${move.from} 走到 ${move.to}。${moveNote(move)}`
    : '這是這盤棋的起始位置。';
  const outcome = state.archive ? state.archive.outcome : state.outcome;
  if (index === records.length - 1 && outcome) caption += outcome.title + '。';
  report('hint', `復盤 ${index} / ${records.length - 1} 手`, caption);
  renderBoard();
  renderControls();
}

function moveNote(move) {
  const label = move && moveLabels[specialMove(move)];
  return label ? '這一步是' + label + '。' : '';
}

function renderReviewList() {
  const records = reviewRecords();
  const list = byId('review-moves');
  const game = state.archive?.game;
  byId('review-context').textContent = game ? `白方 ${game.white}　黑方 ${game.black}` : '本局走法';
  if (records !== listedMoves || list.children.length !== records.length) {
    list.replaceChildren(...records.map(({ move }, index) => {
      const label = move ? move.before.split(' ')[5] + (move.color === 'w' ? '. ' : '… ') + move.san : '起始局面';
      const choice = button('review-move', label, () => showReview(index));
      const badge = node('span', 'review-tag');
      badge.hidden = true;
      badge.setAttribute('aria-hidden', 'true');
      choice.dataset.moveLabel = label;
      choice.append(badge);
      return choice;
    }));
    listedMoves = records;
  }
  for (const [index, choice] of [...list.children].entries()) {
    choice.setAttribute('aria-current', index === state.reviewIndex ? 'step' : 'false');
    const mark = moveAnalysis.markAt(index);
    const badge = choice.lastElementChild;
    badge.hidden = !mark;
    badge.textContent = mark?.symbol ?? '';
    badge.dataset.kind = mark?.kind ?? '';
    choice.setAttribute('aria-label', choice.dataset.moveLabel + (mark ? '，' + mark.label : ''));
  }
}

function openSavedGame(game, ply, returnTo) {
  const { records, outcome } = readGameLog(game.pgn, game.result);
  state.archive = { game, records, outcome, returnTo };
  state.pending = null;
  byId('promotions').hidden = true;
  showReview(ply);
  byId('game').scrollIntoView({ block: 'start' });
  exerciseTitle.focus({ preventScroll: true });
}

function hashExercise() {
  const raw = location.hash.slice(1);
  const id = raw.toUpperCase();
  if (exerciseById.has(id)) return id;
  const lessonNumber = /^lesson-(\d+)$/.exec(raw)?.[1];
  const wanted = lessons.find((item) => item.number === Number(lessonNumber))?.exercises ?? order;
  return wanted.find((item) => !completed.has(item)) ?? wanted[0];
}

async function openStoryPage(id, focus) {
  const route = location.hash;
  if (!storyLibrary) {
    try {
      const { bindStoryLibrary } = await import('./story-library.js?v=pieces-4');
      if (location.hash !== route) return;
      storyLibrary ??= bindStoryLibrary(storyPage);
      byId('history-status').hidden = true;
      for (const element of storyPage.querySelectorAll('.history-card, .history-filter, .history-chooser')) {
        element.hidden = false;
      }
    } catch (error) {
      if (location.hash === route) byId('history-status').textContent = '故事暫時無法載入，請重新整理後再試。';
      console.error(error);
      return;
    }
  }
  storyLibrary.open(id, { focus });
}

function openFromHash(event) {
  const storyRoute = /^#history(?:-([1-9]\d*))?$/.exec(location.hash);
  const wasStoryPage = !storyPage.hidden;
  storyPage.hidden = !storyRoute;
  byId('course-layout').hidden = Boolean(storyRoute);
  byId('course-progress').hidden = Boolean(storyRoute);

  if (storyRoute) {
    moveAnalysis.hide();
    setPlayNavigation('play-history');
    document.title = '棋盤外的故事｜棋盤探險隊';
    if (!wasStoryPage) {
      window.scrollTo(0, 0);
      if (event) byId('history-title').focus({ preventScroll: true });
    }
    void openStoryPage(storyRoute[1], Boolean(event && wasStoryPage));
    return;
  }

  if (wasStoryPage) storyLibrary?.leave();
  document.title = '棋盤探險隊｜公開教學站';
  if (location.hash === '#class-records') {
    openExercise('8A', { keepHash: true });
    elo.openManual();
  } else {
    const id = hashExercise();
    if (wasStoryPage && exercise?.id === id) {
      setPlayNavigation(exercise.match ? 'play-match' : 'play-learn');
      renderControls();
      return;
    }
    openExercise(id);
  }
}

const moveAnalysis = bindMoveAnalysis(renderReviewList);

const elo = bindElo({
  startMatch,
  startPractice: () => startMatch(),
  finishMatch: declareMatchResult,
  openReview: openSavedGame,
  checkPlayerChange: confirmPlayerChange,
  updatePlayer,
  retrySave: () => {
    saveMatch(state);
    renderControls();
  },
});

const arrival = location.hash;
createNavigation();
createBoard();
openFromHash();
// 從聯絡簿 QR code 或老師給的連結進來，直接看到題目。
if (/^#(lesson-\d+|\d[a-z])$/i.test(arrival)) requestAnimationFrame(startAtTask);

byId('match-continue').addEventListener('click', continuePreviousMatch);
byId('match-discard').addEventListener('click', () => {
  if (!recovery) return;
  forgetDraft(recovery.id);
  recovery = null;
  renderControls();
  byId('game').scrollIntoView({ block: 'start' });
  exerciseTitle.focus({ preventScroll: true });
});
moveAssist.addEventListener('change', () => {
  try {
    localStorage.setItem(moveAssistKey, moveAssist.checked ? 'on' : 'off');
  } catch {
    // The setting still applies on the current page.
  }
  renderBoard();
});
byId('hint').addEventListener('click', () => {
  state.hint = true;
  state.mistake = null;
  report('hint', '提示', currentStage().hint.text);
  renderBoard();
});
byId('retry').addEventListener('click', () => {
  if (exercise.match) {
    startMatch(state.match.pair);
  } else {
    openExercise(exercise.id, { reset: true });
  }
});
byId('next').addEventListener('click', () => {
  const next = order[order.indexOf(exercise.id) + 1];
  if (!next) return;
  openExercise(next, { focusTitle: true });
  startAtTask();
});
byId('next-activity').addEventListener('click', () => {
  openExercise(lesson.nextActivity.id, { focusTitle: true });
  startAtTask();
});

byId('review').addEventListener('click', () => {
  completeExercise();
  showReview(state.records.length - 1);
  byId('resume').focus({ preventScroll: true });
});
byId('earlier').addEventListener('click', () => showReview(state.reviewIndex - 1));
byId('later').addEventListener('click', () => showReview(state.reviewIndex + 1));
byId('resume').addEventListener('click', () => {
  const archive = state.archive;
  state.archive = null;
  state.reviewIndex = null;
  state.reviewPosition = null;
  reportTurn();
  renderBoard();
  renderControls();
  if (archive) {
    const trigger = archive.returnTo?.isConnected ? archive.returnTo : byId('elo-open-history');
    trigger.focus();
  } else {
    byId('review').focus({ preventScroll: true });
  }
});
window.addEventListener('hashchange', openFromHash);
window.addEventListener('pageshow', revealMatchDraft);
