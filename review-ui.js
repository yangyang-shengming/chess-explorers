const annotations = new Map([
  ['brilliant', { symbol: '!!', label: '妙手' }],
  ['top', { symbol: '★', label: '正著' }],
  ['excellent', { symbol: '👍', label: '優秀' }],
  ['good', { symbol: '✓', label: '良好' }],
  ['settled', { symbol: '－', label: '勝負已明', engineOnly: true }],
  ['interesting', { symbol: '!?', label: '有意思' }],
  ['inaccuracy', { symbol: '?!', label: '軟著' }],
  ['mistake', { symbol: '?', label: '錯著' }],
  ['blunder', { symbol: '??', label: '漏著' }],
]);

const storagePrefix = 'chess-explorers:review-marks:v1:';

function gameSignature(records) {
  return records[0].fen + '|' + records.slice(1).map(({ move }) =>
    move.from + move.to + (move.promotion ?? '')
  ).join(' ');
}

function readMarks(id, signature, length) {
  try {
    const saved = JSON.parse(localStorage.getItem(storagePrefix + id) ?? 'null');
    if (saved?.signature !== signature || !saved.marks || typeof saved.marks !== 'object') return new Map();
    return new Map(Object.entries(saved.marks)
      .map(([ply, kind]) => [Number(ply), kind])
      .filter(([ply, kind]) => Number.isInteger(ply) && ply > 0 && ply < length && annotations.has(kind)));
  } catch {
    return new Map();
  }
}

export function bindMoveAnalysis(onChange) {
  const panel = document.getElementById('move-analysis');
  const action = document.getElementById('analyze-game');
  const status = document.getElementById('review-analysis-status');
  const legend = document.getElementById('review-annotation');
  const current = document.getElementById('review-current-mark');
  const alternative = document.getElementById('review-alternative');
  const alternativeText = document.getElementById('review-alternative-text');
  const summary = document.getElementById('review-summary');
  const summaryDetails = document.getElementById('review-summary-details');
  const results = new Map();
  const rows = new Map();
  let session;
  let request;
  let ply = 0;

  for (const [kind, { symbol, label, engineOnly }] of annotations) {
    if (!engineOnly) legend.add(new Option(symbol + ' ' + label, kind));
    const row = summary.tBodies[0].insertRow();
    const heading = document.createElement('th');
    heading.scope = 'row';
    heading.textContent = symbol + ' ' + label;
    row.append(heading);
    rows.set(kind, [row.insertCell(), row.insertCell()]);
  }

  function markAt(index) {
    if (!session) return null;
    const manual = session.manual.get(index);
    const kind = manual ?? session.notes[index]?.kind;
    const mark = annotations.get(kind);
    return mark ? { ...mark, kind, manual: Boolean(manual) } : null;
  }

  function render() {
    const { records, notes, manual, message, complete } = session;
    action.textContent = request ? '停止分析' : complete ? '重新分析' : '分析本局';
    status.textContent = message;
    legend.disabled = ply === 0;
    legend.value = manual.get(ply) ?? '';

    const mark = markAt(ply);
    current.hidden = !mark;
    current.textContent = mark ? mark.symbol + ' ' + mark.label + '（' + (mark.manual ? '手動標記' : '引擎建議') + '）' : '';
    if (!mark?.manual && notes[ply]?.mateReply) {
      current.textContent += notes[ply].forcedMate
        ? '這時已無法避免下一步被將死，試著回到前一回合。'
        : '對方下一步能將死（' + notes[ply].mateReply + '）！試試另一個走法，先保護王。';
    }
    const best = notes[ply]?.bestMove;
    const move = records[ply]?.move;
    const canCompare = /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(best ?? '') &&
      best !== move?.from + move?.to + (move?.promotion ?? '');
    alternative.hidden = !canCompare;
    const promotion = { q: '皇后', r: '車', b: '主教', n: '馬' }[best?.[4]];
    alternativeText.textContent = canCompare
      ? '回到這一步之前，試著從 ' + best.slice(0, 2) + ' 走到 ' + best.slice(2, 4) +
        (promotion ? '，升變成' + promotion : '') + '。局面有什麼變化？'
      : '';

    const counts = new Map([...annotations.keys()].map((kind) => [kind, [0, 0]]));
    let hasMarks = false;
    for (let index = 1; index < records.length; index += 1) {
      const kind = markAt(index)?.kind;
      if (!kind) continue;
      counts.get(kind)[records[index].move.color === 'w' ? 0 : 1] += 1;
      hasMarks = true;
    }
    summaryDetails.hidden = !hasMarks;
    for (const [kind, cells] of rows) {
      cells.forEach((cell, side) => { cell.textContent = counts.get(kind)[side]; });
    }
  }

  function stop() {
    if (!request) return;
    request.abort();
    request = null;
    session.message = '已停止，仍可逐步復盤。';
  }

  function hide() {
    stop();
    session = null;
    panel.hidden = true;
  }

  function show(records, index, id) {
    if (session?.records !== records || session.id !== id) {
      stop();
      const signature = gameSignature(records);
      let cached = results.get(id);
      if (cached?.signature !== signature) {
        cached = { id, signature, notes: [], manual: readMarks(id, signature, records.length),
          complete: false, message: '' };
      }
      results.delete(id);
      results.set(id, cached);
      if (results.size > 8) results.delete(results.keys().next().value);
      cached.records = records;
      session = cached;
      summaryDetails.open = false;
      alternative.open = false;
    } else if (ply !== index) {
      alternative.open = false;
    }
    ply = index;
    panel.hidden = false;
    render();
  }

  legend.addEventListener('change', () => {
    if (!session || ply === 0) return;
    if (annotations.has(legend.value)) session.manual.set(ply, legend.value);
    else session.manual.delete(ply);
    try {
      localStorage.setItem(storagePrefix + session.id, JSON.stringify({
        signature: session.signature, marks: Object.fromEntries(session.manual),
      }));
    } catch {
      session.message = '標記已更新，這次無法儲存到瀏覽器。';
    }
    render();
    onChange();
  });

  action.addEventListener('click', async () => {
    if (!session) return;
    if (request) {
      stop();
      render();
      return;
    }
    const run = new AbortController();
    request = run;
    const target = session;
    target.message = '準備分析…';
    render();
    try {
      const { reviewGame } = await import('./review-engine.js?v=night-1');
      if (run.signal.aborted) return;
      target.complete = false;
      target.notes = [];
      const notes = await reviewGame(target.records, {
        signal: run.signal,
        onMove(note, index, total) {
          if (request !== run) return;
          target.notes[index] = note;
          target.message = '分析中 ' + index + ' / ' + total + ' 手…';
          render();
          onChange();
        },
      });
      if (request !== run) return;
      target.notes = notes;
      target.complete = true;
      target.message = '已分析 ' + (notes.length - 1) + ' / ' + (target.records.length - 1) + ' 手。';
    } catch {
      if (request !== run) return;
      target.message = '引擎暫時無法分析。可繼續逐步復盤，或用手動標記。';
    } finally {
      if (request === run) {
        request = null;
        render();
        onChange();
      }
    }
  });

  return { show, hide, markAt };
}
