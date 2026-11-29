import { createGame, playerKey, playerName } from './elo.js?v=data-safety-1';

const BACKUP_VERSION = 1;
const gameFields = ['id', 'white', 'black', 'rated', 'result', 'playedAt', 'createdAt', 'source', 'note', 'pgn'];

function compareNames(left, right) {
  return left.localeCompare(right, 'zh-TW');
}

export function createBackup({ roster, games }, exportedAt = new Date().toISOString()) {
  return {
    schemaVersion: BACKUP_VERSION,
    exportedAt,
    players: roster,
    games: games.map((game) => Object.fromEntries(gameFields.map((field) => [field, game[field]]))),
  };
}

export function parseBackup(text) {
  let input;
  try {
    input = JSON.parse(text);
  } catch {
    throw new Error('這個檔案讀不到。請選棋盤探險隊的 JSON 備份。');
  }
  if (input?.schemaVersion !== BACKUP_VERSION) throw new Error('這份備份的版本無法匯入。');
  if (typeof input.exportedAt !== 'string' || !Number.isFinite(Date.parse(input.exportedAt)) ||
      !Array.isArray(input.players) || !Array.isArray(input.games)) {
    throw new Error('備份缺少匯出時間、選手名單或對局。');
  }
  const roster = input.players.map((value, index) => {
    try {
      return playerName(value);
    } catch (error) {
      throw new Error('第 ' + (index + 1) + ' 位選手：' + error.message);
    }
  });
  const games = input.games.map((value, index) => {
    try {
      return createGame(value);
    } catch (error) {
      throw new Error('第 ' + (index + 1) + ' 局：' + error.message);
    }
  });
  return { roster, games };
}

export function differentGameFields(existing, incoming) {
  return gameFields.filter((field) => existing[field] !== incoming[field]);
}

export function mergeBackup(current, incoming) {
  const knownPlayers = new Set(current.roster.map(playerKey));
  const knownGames = new Map(current.games.map((game) => [game.id, game]));
  const players = [];
  const games = [];
  const conflicts = [];
  let skipped = 0;
  for (const name of incoming.roster) {
    const id = playerKey(name);
    if (!knownPlayers.has(id)) {
      knownPlayers.add(id);
      players.push({ id, name });
    }
  }
  for (const game of incoming.games) {
    const previous = knownGames.get(game.id);
    if (!previous) {
      games.push(game);
      knownGames.set(game.id, game);
      continue;
    }
    const fields = differentGameFields(previous, game);
    if (fields.length) {
      conflicts.push({ existing: previous, incoming: game, fields });
    } else {
      skipped++;
    }
  }
  return { players, games, result: { added: games.length, skipped, conflicts } };
}

export function standingsCsv(players) {
  const standings = [...players].sort((a, b) =>
    Number(b.games > 0) - Number(a.games > 0) || (a.games && b.games ? b.rating - a.rating : 0) ||
    compareNames(a.name, b.name)
  );
  const rows = standings.map(({ name, rating, games }) => {
    const safeName = /^[=+\-@]/.test(name) ? "'" + name : name;
    return [
      '"' + safeName.replaceAll('"', '""') + '"',
      games ? rating : '',
      games ? (games < 5 ? '是' : '否') : '',
      games,
    ].join(',');
  });
  return ['代號,分數,是否暫定,局數', ...rows].join('\r\n') + '\r\n';
}

function rosterNames({ roster, games }) {
  const names = new Map(roster.map((name) => [playerKey(name), name]));
  for (const game of games) {
    if (game.rated === false) continue;
    for (const name of [game.white, game.black]) {
      const key = playerKey(name);
      if (!names.has(key)) names.set(key, name);
    }
  }
  return names;
}

export function replacePlayerInPair(pair, from, to) {
  if (!pair || !to) return pair;
  const id = playerKey(from);
  const white = playerKey(pair.white) === id ? to : pair.white;
  const black = playerKey(pair.black) === id ? to : pair.black;
  return white === pair.white && black === pair.black ? pair : { white, black };
}

export function changePlayer(current, operation, input, destination) {
  const id = playerKey(input);
  const names = rosterNames(current);
  const from = names.get(id);
  if (!from) throw new Error('找不到這位選手。');
  const affected = current.games.filter((game) =>
    game.rated !== false && [game.white, game.black].some((name) => playerKey(name) === id)
  );
  if (operation === 'delete') {
    if (affected.length) throw new Error('這位選手有對局。請先合併選手，或先刪除這位選手的對局。');
    return { removePlayer: id, result: { from, to: null, gameCount: 0 } };
  }
  const targetId = playerKey(destination);
  const existing = names.get(targetId);
  let to;
  if (operation === 'merge') {
    if (targetId === id || !existing) throw new Error('請選另一位選手來合併。');
    to = existing;
  } else if (operation === 'rename') {
    if (targetId !== id && existing) throw new Error('這個代號已有選手。請用「合併」。');
    to = playerName(destination);
  } else {
    throw new Error('請選擇選手操作。');
  }
  const games = affected.map((game) => {
    const pair = replacePlayerInPair(game, from, to);
    if (playerKey(pair.white) === playerKey(pair.black)) {
      throw new Error('這兩個代號曾互相對弈。請先核對並處理那些對局，再合併。');
    }
    return { ...game, ...pair };
  });
  return {
    players: [{ id: targetId, name: to }],
    games,
    removePlayer: id === targetId ? null : id,
    result: { from, to, gameCount: games.length },
  };
}
