import { exercises } from '../course.js?v=night-1';
import { Chess } from '../vendor/chess.js';
import { markTargets } from '../rules.js?v=night-1';
import { Position } from './3d/position.js?v=night-1';
import { flatArt } from './3d/flat-pieces.js?v=realm-4';
import { icon } from './3d/icons.js?v=realm-7';

const tasks = new Map(exercises.map(task => [task.id, task]));
const files = 'abcdefgh';
const names = { k: '王', q: '皇后', b: '主教', n: '馬', r: '車', p: '兵' };
const side = color => color === 'w' ? '白' : '黑';
const squareAt = (x, y) => files[x] + (8 - y);
const point = square => [files.indexOf(square[0]), 8 - Number(square[1])];
const compass = { ArrowUp: [0,-1], ArrowDown: [0,1], ArrowLeft: [-1,0], ArrowRight: [1,0] };

// Short, non-spoiling objectives for projected exercises. The lesson prompt
// may cover several boards, each with a different rule for completing it.
const instructions = {
  '1A': '白車能把貨送到 d6 嗎？',
  '1B': '哪一枚白棋能一步到 e4？',
  '1C': '用白皇后把貨送到 f5。',
  '2A': '點白王，再選一個安全格。',
  '2B': '點出中央白馬的所有落點。',
  '2C': '點出角落白馬的所有落點。',
  '2D': '白馬能跳過兵，到達 f5 嗎？',
  '2E': '白馬可以吃掉哪一枚兵？',
  '2F': '讓白兵從起點衝兩格。',
  '2G': '白兵能吃掉黑兵嗎？',
  '2H': '點出白王和白皇后的家。',
  '2I': '點出白馬能跳到的所有格子。',
  '3A': '走一步救王。試試移王或擋線。',
  '3B': '黑車緊貼著白王，怎麼救？',
  '3C': '點白王，躲開馬的將軍。',
  '4A': '白方先走，試試一步將死！',
  '5A': '試試白方的短易位。',
  '5B': '讓白兵變成皇后。',
  '5C': '黑兵剛從 d7 衝到 d5，白兵怎麼吃？',
  '5D': '讓 g1 的馬同時攻擊 d4 和 e5。',
  '6W': '點出正被黑車攻擊的白棋。',
  '6A': '走一步，同時攻擊黑王和黑車。',
  '6B': '白馬先吃子，再同時攻擊黑王和黑車。',
  '7A': '先猜，再走一步看看。',
  '7B': '白后走 f5 或 g4，哪個能留路給黑王？',
};

// 2A compares safe and unsafe moves. 3A compares escaping with blocking.
// In both cases the printed answer is just one example.
function start(task) {
  return new Position(['2A','3A'].includes(task.id)
    ? { ...task, anyLegal: true, success: '白王安全了。' } : task);
}

function reveal(task, model) {
  if (task.choice) model.answer(task.choice.correct);
  else if (task.mark) {
    for (const square of markTargets(model.chess, task)) model.tap(square);
  } else if (task.anyLegal || task.id === '2A') {
    // Show every escape on the original position, without choosing for them.
    return model.chess.moves({ verbose: true }).map(move => move.to);
  } else {
    for (const { solution } of task.line ?? [task]) {
      model.tap(solution.from);
      model.tap(solution.to, solution.promotion);
    }
  }
  return [];
}

// From the original square to the played piece, plus the lines that explain
// a double attack, an interception, a guard or an escape.
function arrows(task, model) {
  const rays = [];
  if (model.lastMove) rays.push([model.lastMove.from, model.lastMove.to]);
  if (model.complete && !task.match) {
    const links = {
      '3A': model.lastMove?.to === 'e3' ? [['e8','e3','threat']] : [],
      '3B': [['h5','e2','threat']],
      '4A': [['f6','g7','guard']],
      '4C': [['g7','h8','guard'], ['f6','g7','guard']],
      '5A': [['h1','f1']],
      '5D': [['f3','d4','guard'], ['f3','e5','guard']],
      '6W': [['c7','c3','threat']],
      '6A': [['e6','f8','guard'], ['e6','c7','guard']],
      '6B': [['g5','h7','guard'], ['g5','f7','guard']],
      '7A': [['f6','g7','guard']],
      '7B': [['h8','h7','threat']],
    };
    rays.push(...(links[task.id] ?? []));
  }
  if (!rays.length) return '';
  const paths = rays.map(([from, to, kind='move']) => {
    const [x,y] = point(from), [u,v] = point(to);
    const angle = Math.atan2(v-y, u-x) * 180 / Math.PI;
    const end = Math.hypot(u-x, v-y) * 100 - (model.chess.get(to) ? 37 : 3);
    const base = model.chess.get(from) ? 34 : 2;
    return `<path class="lb-${kind}" transform="translate(${x*100+50} ${y*100+50}) rotate(${angle})"
      d="M${base} -5H${end-14}V-13L${end} 0L${end-14} 13V5H${base}Z"/>`;
  });
  return `<svg class="lb-lines" viewBox="0 0 800 800" aria-hidden="true">${paths.join('')}</svg>`;
}

const labels = (sequence, edge) => `<span class="lb-${edge}" aria-hidden="true">${[...sequence].map(c => `<span>${c}</span>`).join('')}</span>`;
const axes = labels(files, 'top') + labels(files, 'bottom') + labels('87654321', 'left') + labels('87654321', 'right');

function board(task, model, { locked, entry, safe = [], plain = false }) {
  const danger = !plain && model.visibleDanger?.king;
  const tag = locked ? 'span' : 'button';
  const cells = model.chess.board().map((rank, y) => rank.map((piece, x) => {
    const s = squareAt(x,y);
    const marked = safe.includes(s) || model.marks.includes(s);
    const extra = s === danger ? '，被將軍' : s === model.selected ? '，已選取' : marked ? '，正確落點' : '';
    const label = s + (piece ? ' ' + side(piece.color) + names[piece.type] : ' 空格') + extra;
    const classes = [
      'lb-cell', (x+y)%2 && 'lb-dark', s === model.selected && 'lb-selected',
      !plain && !locked && task.id !== '2A' && (s === task.target || task.goals?.includes(s)) && 'lb-goal',
      s === model.lastMove?.from && 'lb-start', s === model.lastMove?.to && 'lb-end',
      s === danger && 'lb-danger', s === model.attempt && 'lb-error',
      marked && 'lb-mark',
      task.match && model.targets.includes(s) && (piece ? 'lb-capture' : 'lb-target'),
    ].filter(Boolean).join(' ');
    const image = piece ? `<img src="${flatArt(piece.color, piece.type)}" alt="" draggable="false">` : '';
    const mode = locked ? 'role="img"' : `type="button" tabindex="${entry === s ? 0 : -1}"`;
    return `<${tag} class="${classes}" ${mode} data-lb-square="${s}" aria-label="${label}">${image}</${tag}>`;
  }).join('')).join('');
  return `<div class="lb-frame">${axes}<div class="lb-grid" role="group" aria-label="${task.id} 棋盤">${cells}${plain ? '' : arrows(task,model)}</div></div>`;
}

const sceneTask = ({ label, goals }) => ({ id: label, match: true, goals });

// A prepared demonstration board. With both kings present the turns alternate;
// otherwise either colour can be tried, which is what the oral questions need.
export function sceneModel({ fen, race = false }) {
  const chess = new Chess(fen, { skipValidation: true });
  const free = !race && (fen.match(/k/gi) ?? []).length < 2;
  const kingOf = color => chess.board().flat().find(piece => piece?.type === 'k' && piece.color === color)?.square;
  const model = { chess, selected: null, lastMove: null, marks: [], targets: [], complete: false, message: '' };
  Object.defineProperty(model, 'visibleDanger', { get: () => !free && !race && chess.inCheck() ? { king: kingOf(chess.turn()) } : null });
  const movesFrom = square => chess.moves({ square, verbose: true }).filter(move => !race || !move.isBigPawn());
  function describe() {
    const mover = side(chess.turn());
    const other = side(chess.turn() === 'w' ? 'b' : 'w');
    if (race) {
      if ('18'.includes(model.lastMove?.to[1])) { model.complete = true; return other + '兵先到對岸，' + other + '方贏！'; }
      if (!chess.board().flat().some(piece => piece?.color === chess.turn())) { model.complete = true; return mover + '兵全被吃光，' + other + '方贏！'; }
      if (!chess.board().flat().some(piece => piece?.color === chess.turn() && movesFrom(piece.square).length)) { model.complete = true; return mover + '方沒路可走，平手。'; }
      return mover + '兵走一格，也可以斜吃。';
    }
    if (free) return model.lastMove ? '再點一枚棋，或按重來。' : '點一枚棋，看看它能走到哪裡。';
    if (chess.isCheckmate()) { model.complete = true; return '將死，' + other + '方贏！'; }
    if (chess.isStalemate()) { model.complete = true; return '逼和，平手！'; }
    return (chess.inCheck() ? '將軍！' : '') + '輪到' + mover + '方。';
  }
  model.tap = square => {
    if (model.complete) return;
    const piece = chess.get(square);
    if (model.targets.includes(square)) {
      const { from, to } = chess.move({ from: model.selected, to: square, promotion: 'q' });
      model.lastMove = { from, to };
      model.selected = null;
      model.targets = [];
      model.message = describe();
    } else if (piece && square !== model.selected && (free || piece.color === chess.turn())) {
      if (free && piece.color !== chess.turn()) chess.setTurn(piece.color);
      model.selected = square;
      model.targets = movesFrom(square).map(move => move.to);
      model.message = model.targets.length ? '亮起來的格子都走得到。' : '這枚棋現在一步都不能走。';
    } else {
      model.selected = null;
      model.targets = [];
      model.message = describe();
    }
  };
  model.message = model.complete ? '' : (free || race) ? describe() : '輪到' + side(chess.turn()) + '方，你會怎麼走？';
  return model;
}

export function staticScene(scene) {
  return `<div class="lb-root">${board(sceneTask(scene), sceneModel(scene), { locked: true, plain: true })}</div>`;
}

export function mountScene(container, scene, session = {}) {
  // 揭曉解答會重畫這一頁，下到一半的棋要留著。
  if (session.scene !== scene) Object.assign(session, { scene, sceneModel: sceneModel(scene) });
  let model = session.sceneModel, entry = 'd4';
  const paint = () => {
    container.innerHTML = `<div class="lb-root lb-active">${board(sceneTask(scene), model, { locked: model.complete, entry })}
      <div class="lb-caption"><span role="status">${model.message}</span>${control('reset', 'restart', '重來')}</div></div>`;
  };
  container.onclick = event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.lbAction === 'reset') model = session.sceneModel = sceneModel(scene);
    else {
      entry = button.dataset.lbSquare;
      model.tap(entry);
    }
    paint();
    if (event.detail === 0) container.querySelector(model.complete ? '[data-lb-action="reset"]' : '[tabindex="0"]')?.focus({ preventScroll: true });
  };
  container.onkeydown = event => { entry = moveFocus(container, event) ?? entry; };
  paint();
}

export function staticBoard(id) {
  const task = tasks.get(id);
  return `<div class="lb-root">${board(task, start(task), {locked:true,plain:true})}</div>`;
}

function status(task, model, safe) {
  if (safe.length) return '打勾的格子都能讓白王安全落腳。';
  if (model.complete && !task.match) {
    if (task.choice) return '✓ 判斷正確！';
    if (!model.lastMove) return '✓ 完成！　找齊了。';
    if (task.id === '3A' && model.lastMove.from === 'e2') return '✓ 白王安全了。重來試試擋線！';
    if (task.id === '5B') return '✓ 完成！　升變成' + names[model.chess.get('a8').type] + '。';
    return `✓ 完成！　${model.lastMove.from} → ${model.lastMove.to}`;
  }
  if (model.message && (!task.match || model.complete || !model.confirmedMove)) return model.message.split('\n')[0];
  if (model.selected) return `已選 ${model.selected}，再點一格試走。`;
  if (task.match) {
    const current = side(model.chess.turn());
    const last = model.lastMove;
    return (model.danger ? '將軍！' : '') + current + '方走棋' + (last ? `　${last.from} → ${last.to}` : '，先點一枚棋。');
  }
  return task.choice ? '輪到黑方，選一個結果。' : instructions[task.id];
}

function control(action, symbol, label, disabled=false) {
  return `<button type="button" data-lb-action="${action}" ${disabled ? 'disabled' : ''}>${icon(symbol)}${label}</button>`;
}

// Arrow keys move the focus one square. Returns the new square, if any.
function moveFocus(container, event) {
  const s = event.target.dataset.lbSquare;
  if (!s || !Object.hasOwn(compass, event.key)) return;
  event.preventDefault();
  event.stopPropagation();
  const [x,y] = point(s), [dx,dy] = compass[event.key];
  if (x+dx < 0 || x+dx > 7 || y+dy < 0 || y+dy > 7) return;
  const square = squareAt(x+dx,y+dy);
  event.target.tabIndex = -1;
  const next = container.querySelector(`[data-lb-square="${square}"]`);
  next.tabIndex = 0;
  next.focus({preventScroll:true});
  return square;
}

export function mountLiveBoard(container, id, revealed, session = {}) {
  let task = tasks.get(id);
  // Keep the same game through the play and review activities of lesson 8.
  let model = task.match ? (session.match8A ??= start(task)) : start(task);
  const showing = revealed && !task.match;
  const safe = showing ? reveal(task,model) : [];
  let promotion, entry = 'd4';
  function paint() {
    const locked = model.complete || showing || !!task.choice || !!promotion;
    let options = '';
    if (task.choice) {
      options = task.choice.options.map(({value,label}) => {
        const correct = model.complete && task.choice.correct === value;
        return `<button type="button" data-lb-choice="${value}" ${model.complete ? 'disabled' : ''} class="${correct ? 'lb-correct' : ''}">${correct ? '✓ ' : ''}${label}</button>`;
      }).join('');
    } else if (promotion) {
      options = ['q','r','b','n'].map(type => `<button type="button" data-lb-upgrade="${type}">${names[type]}</button>`).join('');
    }
    const step = task.match ? control('undo','left','上一手',!model.canUndo) + control('redo','right','下一手',!model.canRedo)
      : id === '6B' && model.complete ? control('defend','play','換黑方') : '';
    container.innerHTML = `<div class="lb-root lb-active${options ? ' lb-with-options' : ''}${task.match ? ' lb-playing' : ''}">
      ${board(task, model, {locked, entry, safe})}
      ${options ? `<div class="lb-options">${options}</div>` : ''}
      <div class="lb-caption">
        <span role="status">${promotion ? '選擇升變棋子' : status(task, model, safe)}</span>
        ${showing ? '' : step + control('reset','restart','重來')}
      </div>
    </div>`;
  }

  container.onclick = event => {
    const button = event.target.closest('button');
    if (!button || showing) return;
    const {lbSquare:square, lbChoice:choice, lbAction:action, lbUpgrade:upgrade} = button.dataset;
    if (action === 'reset') {
      entry = 'd4';
      task = tasks.get(id);
      model = start(task);
      if (task.match) session.match8A = model;
    } else if (action === 'defend') {
      task = { match: true, fen: model.chess.fen() };
      model = start(task);
    } else if (action === 'undo') model.undo();
    else if (action === 'redo') model.redo();
    else if (choice) model.answer(choice);
    else if (upgrade) {
      // Let the class compare underpromotions without changing the course's
      // canonical solution used by students and the reveal button.
      if (id === '5B' && upgrade !== task.solution.promotion) {
        model = start({ ...task, solution: { ...task.solution, promotion: upgrade } });
        model.tap(task.solution.from);
      }
      model.tap(promotion, upgrade);
    }
    else if (square) {
      entry = square;
      if (model.tap(square) === 'promote') promotion = square;
    } else return;
    if (!square) promotion = null;
    paint();
    if (event.detail === 0) {
      const next = promotion ? '[data-lb-upgrade]' : model.complete ? '[data-lb-action="reset"]'
        : choice ? `[data-lb-choice="${choice}"]` : '[tabindex="0"]';
      container.querySelector(next)?.focus({ preventScroll:true });
    }
  };
  container.onkeydown = event => { entry = moveFocus(container, event) ?? entry; };
  paint();
}
