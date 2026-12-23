import { createBackup, standingsCsv } from './class-data.js?v=night-1';
import { createGameDatabase, DATABASE_NAME } from './game-db.js?v=night-1';
import { MILESTONES } from './game-log.js?v=night-1';
import { playerKey, rateGames, RESULT_LABELS, validatePair } from './elo.js?v=night-1';

const byId = (id) => document.getElementById(id);
const dateFormat = new Intl.DateTimeFormat('zh-TW', { dateStyle: 'short', timeStyle: 'short' });
const fieldLabels = {
  white: '白方', black: '黑方', rated: '是否計分', result: '賽果', playedAt: '對局時間',
  createdAt: '登記時間', source: '來源', note: '備註', pgn: '棋譜',
};

function localDateValue(value = new Date()) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function node(tag, className, text = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function action(label, handler) {
  const button = node('button', 'text-action', label);
  button.type = 'button';
  button.addEventListener('click', handler);
  return button;
}

function scoreText(player) {
  if (!player?.games) return '未定級';
  return `${player.rating} 分${player.games < 5 ? '（暫定）' : ''}`;
}

function deltaText(value) {
  return value > 0 ? '+' + value : String(value);
}

function message(id, text = '', error = false) {
  const status = byId(id);
  if (status.textContent !== text) status.textContent = text;
  status.dataset.kind = error ? 'error' : 'info';
}

function errorMessage(error) {
  if (error instanceof DOMException) return '這個瀏覽器暫時無法使用對局資料庫。';
  return error.message;
}

function download(contents, type, name) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function bindElo({ startMatch, startPractice, finishMatch, retrySave, openReview, checkPlayerChange, updatePlayer }) {
  const ledger = createGameDatabase();
  const updates = typeof BroadcastChannel === 'function' ? new BroadcastChannel(DATABASE_NAME) : null;
  const gameForm = byId('elo-game-form');
  const manualTitle = byId('elo-manual-title');
  const playerOptions = byId('elo-player-options');
  const startForm = byId('elo-start-form');
  const finishForm = byId('elo-finish-form');
  const playerForm = byId('elo-player-form');
  const manageForm = byId('elo-player-manager');
  const backupInput = byId('elo-backup-file');
  const search = byId('elo-game-search');
  const milestonePlayer = byId('elo-milestone-player');
  let snapshot = rateGames([], []);
  let editing = null;
  let managing = null;
  let managingBusy = false;
  let current = null;
  let refreshVersion = 0;
  let persistenceRequested = false;

  // 親子在家下棋用不到班級計分。有選手名單、從登記連結進來，或老師按過，才整個打開。
  const classKey = 'chess-explorers:class-mode:v1';
  let classChoice = null;
  try { classChoice = localStorage.getItem(classKey); } catch { /* 每次重新判斷 */ }
  function renderClassMode() {
    const visible = Boolean(current?.visible);
    const on = classChoice ? classChoice === 'on' : snapshot.players.size > 0;
    byId('elo-play').hidden = !visible;
    byId('elo-play').dataset.class = byId('elo-panel').dataset.class = on ? 'on' : 'off';
    byId('elo-panel').hidden = !visible || (!on && !snapshot.entries.length);
    byId('elo-open-history').hidden = !on && !snapshot.entries.length;
    byId('class-mode-row').hidden = !visible;
    byId('class-mode').textContent = on ? '收起班級計分' : '老師用：班級計分';
    byId('class-mode').setAttribute('aria-expanded', String(on));
    return on;
  }
  function setClassMode(on) {
    classChoice = on ? 'on' : 'off';
    try { localStorage.setItem(classKey, classChoice); } catch { /* 這次仍會照選的顯示 */ }
    renderClassMode();
  }

  async function refresh() {
    const version = ++refreshVersion;
    try {
      const { roster, games } = await ledger.read();
      if (version !== refreshVersion) return;
      snapshot = rateGames(roster, games);
    } catch (error) {
      if (version === refreshVersion) message('elo-history-status', errorMessage(error), true);
      return;
    }
    renderRoster();
    renderHistory();
    renderMatch();
    renderClassMode();
  }

  function applyPlayerChange({ from, to }) {
    updatePlayer(from, to);
    const fromKey = playerKey(from);
    for (const form of [startForm, gameForm]) {
      for (const side of ['white', 'black']) {
        const field = form.elements[side];
        const inputKey = field.value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('zh-TW');
        if (inputKey === fromKey) field.value = to;
      }
    }
  }

  async function changesSaved(change) {
    if (change?.to) {
      applyPlayerChange(change);
      updates?.postMessage({ type: 'player', from: change.from, to: change.to });
    } else {
      updates?.postMessage('changed');
    }
    await refresh();
  }

  function focusSection(id) {
    const heading = byId(id);
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start' });
  }

  function renderRoster() {
    const players = [...snapshot.players.values()].sort((a, b) => a.name.localeCompare(b.name, 'zh-TW'));
    playerOptions.replaceChildren(...players.map(({ name }) => {
      const option = document.createElement('option');
      option.value = name;
      return option;
    }));
    const rows = players.map((player) => {
      const row = node('li', 'elo-player-row');
      row.dataset.player = playerKey(player.name);
      const detail = node('div', 'elo-player-detail');
      detail.append(node('strong', '', player.name), node('small', '', `${player.games} 局`));
      const controls = node('div', 'elo-player-actions');
      const manage = action('管理', () => openManager(player));
      manage.setAttribute('aria-label', '管理 ' + player.name);
      controls.append(node('span', 'elo-score', scoreText(player)), manage);
      row.append(detail, controls);
      return row;
    });
    byId('elo-roster').replaceChildren(...(rows.length ? rows : [node('li', 'elo-help', '可先新增選手，或在登記對局時輸入代號。')]));
    const previousPlayer = milestonePlayer.value;
    milestonePlayer.replaceChildren(...players.map((player) => {
      const option = node('option', '', player.name);
      option.value = playerKey(player.name);
      return option;
    }));
    if (snapshot.players.has(previousPlayer)) milestonePlayer.value = previousPlayer;
    milestonePlayer.disabled = !players.length;
    renderMilestones();
    renderManager(players);
  }

  function openManager(player) {
    managing = playerKey(player.name);
    manageForm.reset();
    manageForm.elements.newName.value = player.name;
    message('elo-manage-status');
    renderManager();
    focusSection('elo-managed-name');
  }

  function renderManager(players = [...snapshot.players.values()]) {
    const currentPlayer = snapshot.players.get(managing);
    manageForm.hidden = !currentPlayer;
    if (!currentPlayer) return;
    byId('elo-managed-name').textContent = '管理 ' + currentPlayer.name;
    const operation = manageForm.elements.operation.value;
    const target = manageForm.elements.target;
    const selected = target.value;
    const otherPlayers = players.filter(({ name }) => playerKey(name) !== managing);
    target.replaceChildren(new Option('選一位選手', ''), ...otherPlayers.map(({ name }) => new Option(name, name)));
    if (otherPlayers.some(({ name }) => name === selected)) target.value = selected;
    const renaming = operation === 'rename';
    const merging = operation === 'merge';
    byId('elo-rename-player').hidden = !renaming;
    manageForm.elements.newName.disabled = !renaming;
    byId('elo-merge-player').hidden = !merging;
    target.disabled = !merging;
    const cannotDelete = operation === 'delete' && currentPlayer.games > 0;
    const noMergeTarget = merging && !otherPlayers.length;
    const button = byId('elo-manage-save');
    button.textContent = { rename: '儲存新代號', merge: '合併選手', delete: '刪除選手' }[operation];
    button.disabled = managingBusy || cannotDelete || noMergeTarget;
    const help = cannotDelete ? '這位選手有對局。請先合併，或先刪除這位選手的對局。'
      : noMergeTarget ? '名單需要另一位選手才能合併。'
      : merging ? '這位選手的對局會改到選定的代號，分數也會重算。' : '';
    byId('elo-manage-help').textContent = help;
  }

  function renderConflicts(conflicts) {
    const details = byId('elo-backup-conflicts');
    details.hidden = !conflicts.length;
    details.open = false;
    byId('elo-conflict-list').replaceChildren(...conflicts.map(({ existing, incoming, fields }) => {
      const item = node('li', '');
      const label = (game) => game.white + '・' + game.black + '　' + RESULT_LABELS[game.result] +
        '　' + dateFormat.format(new Date(game.playedAt));
      item.append(node('strong', '', existing.id),
        node('p', '', '現有　' + label(existing)),
        node('p', '', '備份　' + label(incoming)),
        node('p', '', '差異　' + fields.map((field) => fieldLabels[field]).join('、')));
      return item;
    }));
  }

  function renderHistory() {
    const query = search.value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('zh-TW');
    const games = snapshot.entries.filter((game) =>
      !query || playerKey(game.white).includes(query) || playerKey(game.black).includes(query)
    );
    const rows = games.reverse().map((entry) => {
      const row = node('li', 'elo-record');
      row.dataset.gameId = entry.id;
      const info = node('div', 'elo-record-info');
      const time = node('time', '', dateFormat.format(new Date(entry.playedAt)));
      time.dateTime = entry.playedAt;
      const meta = node('div', 'elo-record-meta');
      const source = !entry.rated ? '練習局' : entry.source === 'board' ? '站上對弈' : '手動登記';
      meta.append(time, node('span', '', source));
      if (entry.plies) meta.append(node('span', '', entry.plies + ' 手'));
      const result = node('strong', 'elo-record-result', `白方 ${entry.white}　黑方 ${entry.black}　${RESULT_LABELS[entry.result]}`);
      info.append(meta, result);
      if (entry.rated) {
        info.append(node('p', '', `${entry.white} ${entry.whiteAfter}（${deltaText(entry.whiteDelta)}）　${entry.black} ${entry.blackAfter}（${deltaText(-entry.whiteDelta)}）`));
      }
      if (entry.note) info.append(node('p', 'elo-note', entry.note));
      const actions = node('div', 'elo-record-actions');
      if (entry.plies) actions.append(action('復盤', () => reviewEntry(entry, 0, 'elo-history-status')));
      if (entry.rated) actions.append(action('編輯', () => openManual(entry)));
      actions.append(action('刪除', () => removeEntry(entry)));
      row.append(info, actions);
      return row;
    });
    const empty = query ? '找不到符合這個代號的對局。' : '還沒有已登記的對局。';
    byId('elo-games').replaceChildren(...(rows.length ? rows : [node('li', 'elo-help', empty)]));
  }

  function renderMilestones() {
    const player = snapshot.players.get(milestonePlayer.value);
    if (!player) {
      byId('elo-milestones').replaceChildren(node('li', 'elo-help', '建立選手名單後，可在這裡查看成就。'));
      return;
    }
    const items = MILESTONES.map(({ id, title, hint }) => {
      const unlocked = player.milestones.get(id);
      const item = node('li', 'elo-milestone');
      item.dataset.milestone = id;
      item.dataset.unlocked = Boolean(unlocked);
      const status = unlocked ? dateFormat.format(new Date(unlocked.game.playedAt)) : '未解鎖';
      item.append(node('h5', '', title), node('p', 'elo-help', hint), node('small', '', status));
      if (unlocked) item.append(action('回看棋譜', () => reviewEntry(unlocked.game, unlocked.ply, 'elo-milestone-status')));
      return item;
    });
    byId('elo-milestones').replaceChildren(...items);
  }

  function reviewEntry(entry, ply, statusId) {
    try {
      openReview(entry, ply, document.activeElement);
      message(statusId);
    } catch (error) {
      message(statusId, errorMessage(error), true);
    }
  }

  function renderMatch() {
    if (!current?.visible) return;
    const { match, ended, reviewing, archived, promotionPending, hasMoves, recovering } = current;
    const pair = match.pair;
    const finishDetails = byId('elo-finish');
    byId('elo-setup').hidden = reviewing || recovering;
    byId('elo-practice').hidden = !pair;
    byId('elo-pair').hidden = !pair || archived;
    byId('elo-board-status').hidden = archived;
    finishDetails.hidden = !hasMoves || ended || reviewing || promotionPending;
    byId('elo-retry-save').hidden = !match.saveError || reviewing;
    if (ended && !archived) {
      const status = match.saveError || match.savedMessage || (match.saving ? '正在儲存本局。' : '');
      message('elo-board-status', status, Boolean(match.saveError));
    }
    if (!pair) return;
    const entry = snapshot.entries.find((game) => game.id === match.id);
    for (const [color, name] of Object.entries(pair)) {
      const player = snapshot.players.get(playerKey(name));
      byId(`elo-${color}-name`).textContent = player?.name ?? name;
      byId(`elo-${color}-score`).textContent = scoreText(player);
      const delta = byId(`elo-${color}-delta`);
      delta.hidden = !entry;
      delta.textContent = entry ? '本局 ' + deltaText(color === 'white' ? entry.whiteDelta : -entry.whiteDelta) : '';
    }
  }

  function clearManual() {
    editing = null;
    gameForm.reset();
    gameForm.elements.playedAt.value = localDateValue();
    manualTitle.textContent = '登記平時對局';
    byId('elo-game-save').textContent = '儲存對局';
    byId('elo-cancel-edit').hidden = true;
  }

  function openManual(entry) {
    if (!renderClassMode()) setClassMode(true);
    byId('class-tools').open = true;
    if (entry) {
      editing = entry;
      gameForm.elements.white.value = entry.white;
      gameForm.elements.black.value = entry.black;
      gameForm.elements.playedAt.value = localDateValue(entry.playedAt);
      gameForm.elements.result.value = entry.result;
      gameForm.elements.note.value = entry.note;
      gameForm.elements.pgn.value = entry.pgn;
      manualTitle.textContent = '編輯對局';
      byId('elo-game-save').textContent = '儲存修改';
      byId('elo-cancel-edit').hidden = false;
    }
    message('elo-game-status');
    focusSection('elo-manual-title');
  }

  async function removeEntry(entry) {
    if (!window.confirm(`要刪除 ${entry.white} 和 ${entry.black} 的這筆對局嗎？分數會重新計算。`)) return;
    try {
      await ledger.remove(entry.id);
      if (editing?.id === entry.id) clearManual();
      await changesSaved();
      message('elo-history-status', '已刪除這筆對局並重算分數。');
    } catch (error) {
      message('elo-history-status', errorMessage(error), true);
    }
  }

  function canonicalPair(white, black) {
    const pair = validatePair(white, black);
    return {
      white: snapshot.players.get(playerKey(pair.white))?.name ?? pair.white,
      black: snapshot.players.get(playerKey(pair.black))?.name ?? pair.black,
    };
  }

  startForm.addEventListener('submit', (event) => {
    event.preventDefault();
    try {
      const data = new FormData(startForm);
      const pair = canonicalPair(data.get('white'), data.get('black'));
      if (!startMatch(pair)) return;
      byId('elo-setup').open = false;
      message('elo-board-status', '計分局已開始。');
      byId('puzzle-title').focus({ preventScroll: true });
    } catch (error) {
      message('elo-board-status', errorMessage(error), true);
    }
  });
  byId('elo-practice').addEventListener('click', () => {
    if (!startPractice()) return;
    byId('elo-setup').open = false;
    message('elo-board-status', '已開啟練習局。');
    byId('puzzle-title').focus({ preventScroll: true });
  });
  byId('class-mode').addEventListener('click', () => {
    const on = !renderClassMode();
    setClassMode(on);
    if (on) focusSection('elo-title');
  });
  byId('elo-jump').addEventListener('click', () => openManual());
  byId('elo-open-history').addEventListener('click', () => focusSection('elo-history-title'));
  byId('elo-open-milestones').addEventListener('click', () => focusSection('elo-milestones-title'));
  search.addEventListener('input', renderHistory);
  milestonePlayer.addEventListener('change', renderMilestones);
  finishForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = new FormData(finishForm).get('result');
    if (!Object.hasOwn(RESULT_LABELS, result)) return;
    finishMatch(result);
    finishForm.reset();
    byId('elo-finish').open = false;
    byId('review').focus({ preventScroll: true });
  });
  byId('elo-retry-save').addEventListener('click', retrySave);

  manageForm.elements.operation.addEventListener('change', () => {
    message('elo-manage-status');
    renderManager();
  });
  byId('elo-manage-cancel').addEventListener('click', () => {
    managing = null;
    renderManager();
    byId('elo-roster-title').focus({ preventScroll: true });
  });
  manageForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (managingBusy || !managing || byId('elo-manage-save').disabled) return;
    const { name } = snapshot.players.get(managing);
    const { operation, newName, target } = manageForm.elements;
    const mode = operation.value;
    const destination = mode === 'merge' ? target.value : newName.value;
    try {
      if (mode !== 'delete') checkPlayerChange(name, destination);
      if (mode === 'merge' && !window.confirm('把「' + name + '」的對局合併到「' + destination + '」嗎？')) return;
      managingBusy = true;
      renderManager();
      const change = await ledger.managePlayer(mode, name, destination);
      managing = null;
      await changesSaved(change);
      const status = mode === 'delete' ? '已刪除 ' + change.from + '。'
        : (mode === 'merge' ? '已合併到 ' : '已改名為 ') + change.to + '，更新 ' + change.gameCount + ' 局。';
      message('elo-player-status', status);
      focusSection('elo-roster-title');
    } catch (error) {
      message('elo-manage-status', errorMessage(error), true);
    } finally {
      managingBusy = false;
      renderManager();
    }
  });

  byId('elo-export').addEventListener('click', async () => {
    try {
      const data = createBackup(await ledger.read());
      download(JSON.stringify(data, null, 2), 'application/json', 'chess-backup-' + data.exportedAt.slice(0, 10) + '.json');
      message('elo-backup-status', '已匯出備份。');
    } catch (error) {
      message('elo-backup-status', errorMessage(error), true);
    }
  });
  byId('elo-export-csv').addEventListener('click', async () => {
    try {
      const { roster, games } = await ledger.read();
      const table = standingsCsv(rateGames(roster, games).players.values());
      download('\uFEFF' + table, 'text/csv;charset=utf-8', 'chess-elo.csv');
      message('elo-backup-status', '已匯出成績。');
    } catch (error) {
      message('elo-backup-status', errorMessage(error), true);
    }
  });
  byId('elo-import').addEventListener('click', () => backupInput.click());
  backupInput.addEventListener('change', async () => {
    const [file] = backupInput.files;
    if (!file) return;
    const button = byId('elo-import');
    button.disabled = true;
    renderConflicts([]);
    message('elo-backup-status', '驗證備份中…');
    try {
      const { added, skipped, conflicts } = await ledger.importBackup(await file.text());
      await changesSaved();
      renderConflicts(conflicts);
      const summary = `新增 ${added} 局、略過 ${skipped} 局、衝突 ${conflicts.length} 局。`;
      message('elo-backup-status', summary + (conflicts.length ? '已保留先存的對局。' : ''));
    } catch (error) {
      message('elo-backup-status', errorMessage(error), true);
    } finally {
      backupInput.value = '';
      button.disabled = false;
    }
  });

  playerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = playerForm.querySelector('button[type="submit"]');
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      const name = await ledger.addPlayer(new FormData(playerForm).get('player'));
      playerForm.reset();
      await changesSaved();
      message('elo-player-status', `名單已更新。選手 ${name}。`);
    } catch (error) {
      message('elo-player-status', errorMessage(error), true);
    } finally {
      submit.disabled = false;
    }
  });
  gameForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = byId('elo-game-save');
    if (submit.disabled) return;
    submit.disabled = true;
    const entry = editing;
    try {
      const data = new FormData(gameForm);
      const pair = canonicalPair(data.get('white'), data.get('black'));
      const enteredDate = data.get('playedAt');
      const playedAt = entry && localDateValue(entry.playedAt) === enteredDate ? entry.playedAt : enteredDate;
      await ledger.save({
        id: entry?.id ?? crypto.randomUUID(),
        ...pair,
        playedAt,
        createdAt: entry?.createdAt ?? new Date().toISOString(),
        result: data.get('result'),
        note: data.get('note'),
        pgn: data.get('pgn'),
        source: entry?.source ?? 'manual',
      }, { edit: Boolean(entry) });
      clearManual();
      await changesSaved();
      message('elo-game-status', '對局已儲存，已更新班內分數。');
    } catch (error) {
      message('elo-game-status', errorMessage(error), true);
    } finally {
      submit.disabled = false;
    }
  });
  byId('elo-cancel-edit').addEventListener('click', () => {
    clearManual();
    message('elo-game-status');
  });
  updates?.addEventListener('message', ({ data }) => {
    if (data?.type === 'player') applyPlayerChange(data);
    if (current?.visible) refresh();
  });

  clearManual();

  return {
    openManual,
    show(match) {
      const opened = match.visible && !current?.visible;
      current = match;
      renderClassMode();
      if (!match.visible) {
        byId('elo-finish').hidden = true;
        byId('elo-retry-save').hidden = true;
      } else if (opened) {
        if (!persistenceRequested) {
          persistenceRequested = true;
          navigator.storage?.persist?.()?.catch(() => {});
        }
        refresh();
      } else {
        renderMatch();
      }
    },
    async record(game) {
      const created = await ledger.save(game);
      await changesSaved();
      if (!created) return '這局已在對局庫。';
      if (!game.rated) return '練習局已存入對局庫。';
      const unlocked = [];
      for (const name of [game.white, game.black]) {
        const player = snapshot.players.get(playerKey(name));
        const titles = MILESTONES.filter(({ id }) => player?.milestones.get(id)?.game.id === game.id)
          .map(({ title }) => title);
        if (titles.length) unlocked.push(`${name}解鎖「${titles.join('、')}」。`);
      }
      return '本局已記入班內 Elo。' + unlocked.join('');
    },
    clearBoardStatus() {
      message('elo-board-status');
      finishForm.reset();
      byId('elo-finish').open = false;
    },
  };
}
