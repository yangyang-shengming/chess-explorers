import { validatePair, RESULT_LABELS } from './elo.js?v=data-safety-1';
import { readPositionLog } from './game-log.js?v=data-safety-1';

export const MATCH_DRAFT_PREFIX = 'chess-explorers:match-draft:v1:';

export function readMatchDrafts(storage) {
  const drafts = [];
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (!key?.startsWith(MATCH_DRAFT_PREFIX)) continue;
    try {
      const draft = JSON.parse(storage.getItem(key));
      if (!draft || key !== MATCH_DRAFT_PREFIX + draft.id) continue;
      const pair = draft.pair === null ? null : validatePair(draft.pair?.white, draft.pair?.black);
      drafts.push({ ...draft, pair });
    } catch {
      // Skip a damaged entry so other unfinished games can still be recovered.
    }
  }
  return drafts;
}

export function parseMatchDraft(draft) {
  if (typeof draft?.id !== 'string' || !/^[a-z\d-]{1,90}$/i.test(draft.id) ||
      typeof draft.pgn !== 'string' || typeof draft.updatedAt !== 'string' || !Number.isFinite(Date.parse(draft.updatedAt))) {
    throw new Error('上一局的暫存讀不到。');
  }
  const pair = draft.pair === null ? null : validatePair(draft.pair?.white, draft.pair?.black);
  const { position, records, outcome, declared } = readPositionLog(draft.pgn);
  if (records[0].fen !== draft.fen) throw new Error('暫存的起始棋盤和棋譜不一致。');
  const result = draft.result ?? outcome?.result ?? null;
  if ((result !== null && !Object.hasOwn(RESULT_LABELS, result)) ||
      (outcome && outcome.result !== result) || (declared && declared !== result)) {
    throw new Error('暫存的賽果和棋譜不一致。');
  }
  const playedAt = result ? draft.playedAt ?? draft.updatedAt : null;
  if (playedAt !== null && (typeof playedAt !== 'string' || !Number.isFinite(Date.parse(playedAt)))) {
    throw new Error('暫存的對局時間讀不到。');
  }
  return { ...draft, pair, result, playedAt, position, records, outcome };
}

export function newestMatchDraft(storage) {
  const drafts = readMatchDrafts(storage).sort((a, b) => (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0));
  for (const draft of drafts) {
    try {
      return parseMatchDraft(draft);
    } catch {
      // Another saved draft may still be usable.
    }
  }
  if (drafts.length) throw new Error('上一局的暫存讀不到。');
  return null;
}

export function saveMatchDraft(storage, draft) {
  storage.setItem(MATCH_DRAFT_PREFIX + draft.id, JSON.stringify(draft));
}

export function removeMatchDraft(storage, id) {
  storage.removeItem(MATCH_DRAFT_PREFIX + id);
}
