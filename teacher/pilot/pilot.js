import { lessons, plans, durations, sizes, ages, gear, gates, version, numberIn } from './route.js';
import { buildSchedule, defaults, promiseFor } from './schedule.js';
import * as pack from './pack-1.js';
import { pieceArt } from '../../piece-art.js?v=pieces-4';

const app = document.getElementById('app');
const storeKey = 'chess-explorers:pilot-options:v1';
const publicSite = new URL('../../', import.meta.url).href;
const files = 'abcdefgh';
const pieceNames = { k: '王', q: '后', r: '車', b: '主教', n: '馬', p: '兵' };
const choices = { plan: plans, duration: durations, size: sizes, age: ages, gear };
const choiceLabels = { plan: '班型', duration: '課長', size: '人數', age: '年齡', gear: '設備' };
const stages = {
  A: { code: 'A 段', name: '規則', sub: '從第一步到第一盤' },
  B: { code: 'B 段', name: '實戰', sub: '邊下邊學' },
};
const options = { ...defaults };
let crewOpen = false;

try {
  const saved = JSON.parse(localStorage.getItem(storeKey));
  for (const key of Object.keys(choices)) {
    const match = choices[key].find(({ id }) => String(id) === String(saved?.[key]));
    if (match) options[key] = match.id;
  }
} catch {
  // 沒有可讀的設定時用預設班況。
}

function text(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function cells(fen) {
  return [...fen.split(' ')[0].replace(/[1-8]/g, (count) => '.'.repeat(Number(count))).replaceAll('/', '')];
}

// 把盤面寫成「白：車 b1、兵 b4」這樣的擺法，沒有投影時照著擺。
function placement(fen) {
  const sides = { 白: [], 黑: [] };
  cells(fen).forEach((piece, index) => {
    if (piece === '.') return;
    const square = files[index % 8] + (8 - Math.floor(index / 8));
    sides[piece === piece.toLowerCase() ? '黑' : '白'].push(pieceNames[piece.toLowerCase()] + ' ' + square);
  });
  const count = sides.白.length + sides.黑.length;
  if (count > 14) return '';
  return Object.entries(sides).filter(([, list]) => list.length).map(([side, list]) => side + '：' + list.join('、')).join('　');
}

function grid(fen) {
  return `<div class="board-grid" aria-hidden="true">${cells(fen).map((piece, index) => {
    const dark = (Math.floor(index / 8) + index % 8) % 2 ? ' class="dark"' : '';
    const type = piece.toLowerCase();
    const image = piece === '.' ? '' : `<img src="${pieceArt(piece === type ? 'b' : 'w', type)}" alt="">`;
    return `<span${dark}>${image}</span>`;
  }).join('')}</div>`;
}

function board({ fen, caption = '', label = '' }, { zoom = true } = {}) {
  const setup = placement(fen);
  return `<figure class="board" data-fen="${text(fen)}" data-caption="${text(caption)}">
    <div class="board-frame">
      <ol class="board-ranks" aria-hidden="true">${[8, 7, 6, 5, 4, 3, 2, 1].map((rank) => `<li>${rank}</li>`).join('')}</ol>
      ${grid(fen)}
      <ol class="board-files" aria-hidden="true">${[...files].map((file) => `<li>${file}</li>`).join('')}</ol>
    </div>
    <figcaption>${label ? `<strong>${text(label)}</strong>` : ''}${caption ? `<span>${text(caption)}</span>` : ''}
      ${setup ? `<span class="board-setup"><b>擺法</b>${text(setup)}</span>` : ''}
      ${zoom ? '<button type="button" class="linkish" data-zoom>放大給全班看</button>' : ''}</figcaption>
  </figure>`;
}

// 每一堂是路線上的一格。單數堂是深色格、雙數堂是淺色格，十堂排起來就是一塊 5 × 2 的棋盤。
function tile(number) {
  return `<span class="tile" data-square="${number % 2 ? 'dark' : 'light'}"><b>${number}</b></span>`;
}

function label(key) {
  return choices[key].find(({ id }) => String(id) === String(options[key])).label;
}

function crewNow() {
  return Object.keys(choices).map((key) => `<span>${text(label(key))}</span>`).join('');
}

function crewFields() {
  return `<div class="crew-fields">${Object.keys(choices).map((key) => `<div class="seg" role="radiogroup" aria-labelledby="seg-${key}">
      <span class="seg-label" id="seg-${key}">${choiceLabels[key]}</span>
      <div class="seg-options">${choices[key].map(({ id, label: name }) => `<label><input type="radio" id="choice-${key}-${id}" name="choice-${key}" value="${id}" data-choice="${key}"${String(options[key]) === String(id) ? ' checked' : ''}><span>${text(name)}</span></label>`).join('')}</div>
    </div>`).join('')}</div>
    <p class="status" id="pl-status" role="status"></p>`;
}

// 堂頁和試教包把班況收成一行，要改再展開。
function crew() {
  return `<details class="crew" id="crew"${crewOpen ? ' open' : ''}>
    <summary><span class="crew-label">這個班</span><span class="crew-now" id="crew-now">${crewNow()}</span>
      <span class="crew-edit"><span class="when-closed">改班況</span><span class="when-open">收起</span></span></summary>
    ${crewFields()}
  </details>`;
}

function currentPlan() {
  return plans.find(({ id }) => id === options.plan);
}

function planLessons() {
  return currentPlan().lessons.map((number) => lessons.find(({ n }) => n === number));
}

// 這一課在目前的班型裡是第幾堂。八堂班自己編號，所以路線上的第 9 課會顯示成第 7 堂。
function num(lesson) {
  return numberIn(options.plan, lesson.n) ?? lesson.n;
}

function classSummary(schedule, layout = 'stack') {
  const size = sizes.find(({ id }) => id === options.size);
  return `<dl class="facts" data-layout="${layout}">
    <div><dt>分組</dt><dd>${text(schedule.grouping)}　需要 ${text(size.boards)}棋。</dd></div>
    <div><dt>節奏</dt><dd>${text(schedule.round)}。${text(schedule.ageNote)}</dd></div>
    <div><dt>怎麼驗收</dt><dd>${text(schedule.check)}</dd></div>
  </dl>`;
}

function gateCard(gate) {
  const seen = new Map(gate.seenIn);
  return `<article class="gate">
    <h3>${text(gate.name)}<em lang="en">${text(gate.en)}</em></h3>
    <p>${text(gate.pass)}</p>
    <ol class="gate-track" aria-label="第 1 到 5 堂，哪幾堂會看到這一關">${[1, 2, 3, 4, 5].map((n) => {
      const how = seen.get(n);
      const state = !how ? '' : how.includes('正式驗收') ? ' data-on data-final' : ' data-on';
      return `<li${state}>${n}</li>`;
    }).join('')}</ol>
    <ul class="gate-seen">${gate.seenIn.map(([n, how]) => `<li><a href="#L${n}">第 ${n} 堂</a><span>${text(how)}</span></li>`).join('')}</ul>
  </article>`;
}

function routeView() {
  const list = planLessons();
  const plan = currentPlan();
  const sample = buildSchedule(list[0].n, options);
  const nodes = new Map(plan.checkpoints.map(([n, name]) => [n, name]));
  const stop = (lesson) => `<li><a class="stop" href="#L${lesson.n}"${lesson.pack ? ' data-pack' : ''}>
      ${tile(num(lesson))}
      <span class="stop-body"><strong>${text(lesson.title)}</strong><em lang="en">${text(lesson.en)}</em><small>${text(lesson.pieces)}</small></span>
      <span class="stop-tag">${lesson.pack ? '完整試教包' : '流程草案'}</span>
      ${nodes.has(lesson.n) ? `<span class="node-tag">節點　${text(nodes.get(lesson.n))}</span>` : ''}
    </a></li>`;
  const leg = (id) => {
    const items = list.filter((lesson) => lesson.stage === id);
    const { code, name, sub } = stages[id];
    return items.length ? `<section class="leg">
      <header><span class="leg-code">${code}</span><h3>${name}</h3><p>${sub}</p></header>
      <ol class="stops" style="--count:${items.length}">${items.map(stop).join('')}</ol>
    </section>` : '';
  };
  return `<div class="page">
    <section class="open">
      <div class="open-text">
        <h1>先選班況，再點一堂</h1>
        <p class="lede">八堂班、五天營和十堂班走同一條路線。課長、人數和年齡只改練習量、分組和驗收方式。</p>
        <div class="promise">
          <span class="promise-label">${text(plan.label)}・${options.duration} 分鐘　預計成果</span>
          <p>${text(promiseFor(options))}</p>
          <span class="stamp">待試教確認</span>
        </div>
      </div>
      <section class="panel" aria-labelledby="class-title">
        <h2 id="class-title">這個班</h2>
        ${crewFields()}
        <div id="class-result">${classSummary(sample)}</div>
      </section>
    </section>
    <section class="block" aria-labelledby="route-title">
      <div class="block-head"><h2 id="route-title">${text(plan.label)}路線</h2><p>${text(plan.note)}</p></div>
      <div class="legs">${leg('A')}${leg('B')}</div>
      <p class="legend"><span class="legend-flag" aria-hidden="true"></span>插旗的那一堂已有完整試教包，其餘是流程草案。</p>
    </section>
    <section class="block" aria-labelledby="nodes-title">
      <div class="block-head"><h2 id="nodes-title">進度與節點</h2><p>節點是停下來逐人確認的那幾堂。</p></div>
      <ol class="nodes">${plan.checkpoints.map(([n, name, what]) => `<li>
        <a href="#L${n}"><b>第 ${numberIn(plan.id, n)} 堂</b><strong>${text(name)}</strong></a><p>${text(what)}</p></li>`).join('')}</ol>
      <details class="more" open>
        <summary>${text(plan.label)}進度表：每堂的今日關卡</summary>
        <ol class="progress">${list.map((lesson) => `<li>
          <a href="#L${lesson.n}"><span class="progress-no">${num(lesson)}</span><strong>${text(lesson.title)}</strong></a>
          <p>${text(lesson.gate)}</p>
          ${nodes.has(lesson.n) ? `<span class="node-tag">節點　${text(nodes.get(lesson.n))}</span>` : ''}</li>`).join('')}</ol>
      </details>
    </section>
    <section class="block" aria-labelledby="gates-title">
      <div class="block-head"><h2 id="gates-title">三個要逐人確認的關卡</h2><p>格子塗滿的堂次會看到這一關，紅色那一格是正式驗收。</p></div>
      <div class="gates">${gates.map(gateCard).join('')}</div>
    </section>
    <p class="version">${text(version)}</p>
  </div>`;
}

function clock(rows) {
  const total = rows[rows.length - 1].end;
  const marks = [];
  for (let minute = 0; minute <= total; minute += 10) marks.push(minute);
  return `<div class="clock" role="group" aria-label="課堂時間比例" style="--fives:${total / 5}">
    <div class="clock-bar">${rows.map((row, index) => `<button type="button" data-phase="${text(row.phase)}" data-row="${index}" style="--minutes:${row.minutes}"
      aria-label="${row.from}–${row.end} 分　${text(row.phase)}　${text(row.title)}"><b>${row.minutes}</b><small>${text(row.phase)}</small></button>`).join('')}</div>
    <div class="clock-scale" aria-hidden="true">${marks.map((minute) => `<span style="--at:${minute / total}">${minute}</span>`).join('')}</div>
  </div>`;
}

function list(items, className = '') {
  return items?.length ? `<ul${className ? ` class="${className}"` : ''}>${items.map((item) => `<li>${text(item)}</li>`).join('')}</ul>` : '';
}

function tierLine(tier) {
  const [, stars = '', rest = tier] = /^(★+)\s*(.*)$/.exec(tier) ?? [];
  return `<li><span class="stars">${stars}</span><span>${text(rest)}</span></li>`;
}

function note(name, body, className = 'note') {
  return `<p class="${className}"><b class="lab">${name}</b>${text(body)}</p>`;
}

function rowBody(lesson, row, openAll = false) {
  const parts = [];
  const boardOnly = options.gear === 'board';
  const open = openAll ? ' open' : '';
  if (row.goal) parts.push(note('這一段要到哪', row.goal, 'note goal'));
  if (lesson.pack && pack.lines[row.key]) {
    parts.push(`<ol class="lines">${pack.lines[row.key].map(([kind, line]) => `<li data-kind="${text(kind)}"><b>${text(kind)}</b><span>${text(line)}</span></li>`).join('')}</ol>`);
  } else if (row.script) {
    parts.push(`<ol class="steps">${row.script.map((line) => `<li>${text(line)}</li>`).join('')}</ol>`);
  }
  if (row.rounds) {
    parts.push(`<ol class="rounds">${row.rounds.map((round) => `<li><time>${round.minutes} 分</time><b>${text(round.kind)}</b><span>${text(round.text)}</span></li>`).join('')}</ol>`);
  }
  if (row.body) parts.push(`<p>${text(row.body)}</p>`);
  if (row.rule) parts.push(note('對弈還是補練', row.rule, 'signal') + note('改補練時', row.fallback));
  if (row.tiers) parts.push(`<ul class="tiers">${row.tiers.map(tierLine).join('')}</ul>`);
  if (row.switchWhen) parts.push(note('換段訊號', row.switchWhen, 'signal'));
  if (row.noProjector) {
    parts.push(boardOnly
      ? note('純實體帶法', row.noProjector)
      : `<details class="more"${open}><summary>沒有投影時</summary><p>${text(row.noProjector)}</p></details>`);
  }
  if (row.errors) {
    parts.push(`<details class="more"${open}><summary>可能的錯法與怎麼接</summary><dl class="fixes">${row.errors.map(([issue, fix]) => `<div><dt>${text(issue)}</dt><dd>${text(fix)}</dd></div>`).join('')}</dl></details>`);
  }
  if (row.board) return `<div class="with-board">${board(row.board)}<div class="row-text">${parts.join('')}</div></div>`;
  return parts.join('');
}

function timeline(lesson, schedule, openAll = false) {
  return `<ol class="rows">${schedule.rows.map((row, index) => `<li>
    <details class="row" id="row-${index}" data-phase="${text(row.phase)}"${openAll || index === 0 ? ' open' : ''}>
      <summary>
        <span class="row-time"><b>${row.from}–${row.end}</b><small>分</small></span>
        <span class="row-head"><span class="row-phase">${text(row.phase)}</span><strong>${text(row.title)}</strong></span>
        <span class="row-min">${row.minutes} 分</span>
      </summary>
      <div class="row-body">${rowBody(lesson, row, openAll)}</div>
    </details></li>`).join('')}</ol>`;
}

function lessonResult(lesson) {
  const schedule = buildSchedule(lesson.n, options);
  return `${clock(schedule.rows)}
    ${schedule.trim ? `<p class="notice"><b>這個班況請直接用精簡版</b>${text(schedule.trim)}</p>` : ''}
    ${classSummary(schedule, 'row')}
    ${timeline(lesson, schedule)}`;
}

function cardAnswers() {
  return `<dl class="fixes">${[...pack.cards, ...pack.exitCards].map((card) =>
    `<div><dt>${/^[AB]$/.test(card.id) ? '出口卡 ' : '局面卡 '}${text(card.id)}　${text(card.piece)}</dt><dd>${text(card.say)}</dd></div>`).join('')}</dl>`;
}

function drawer(title, body) {
  return `<details><summary>${title}</summary><div class="shelf-body">${body}</div></details>`;
}

function lessonView(lesson) {
  const inPlan = planLessons();
  const position = inPlan.findIndex(({ n }) => n === lesson.n);
  const outside = position < 0;
  const previous = outside ? null : inPlan[position - 1];
  const next = outside ? null : inPlan[position + 1];
  const stage = stages[lesson.stage];
  const plan = currentPlan();
  const node = plan.checkpoints.find(([n]) => n === lesson.n);
  const step = (target, direction, className) => `<a class="${className}" href="#L${target.n}"><small>${direction}</small><strong>第 ${num(target)} 堂　${text(target.title)}</strong></a>`;
  return `<article class="page" data-lesson="${lesson.n}">
    <header class="lesson-head">
      <a class="crumb" href="#route">路線</a>
      ${tile(num(lesson))}
      <div class="lesson-title">
        <p class="lesson-meta"><span>${outside ? `路線第 ${lesson.n} 課` : `${text(plan.label)}　第 ${num(lesson)} 堂`}</span><span>${stage.code}　${stage.name}</span><span${lesson.pack ? ' class="has-pack"' : ''}>${lesson.pack ? '完整試教包' : '流程草案'}</span>${node ? `<span class="node-tag">節點　${text(node[1])}</span>` : ''}</p>
        <h1>${text(lesson.title)}<em lang="en">${text(lesson.en)}</em></h1>
      </div>
      <p class="hook"><span lang="en">${text(lesson.hook.en)}</span>${text(lesson.hook.zh)}</p>
      <div class="gate-today"><b>今日關卡</b><p>${text(lesson.gate)}</p></div>
    </header>
    ${outside ? `<p class="notice"><b>${text(plan.label)}沒有這一堂</b>換班型，或直接當單堂參考。</p>` : ''}
    <section class="block" aria-labelledby="flow-title">
      <h2 id="flow-title">今天的流程</h2>
      ${crew()}
      <div id="lesson-result" class="result">${lessonResult(lesson)}</div>
    </section>
    <section class="block" aria-labelledby="shelf-title">
      <h2 id="shelf-title">備課資料</h2>
      <div class="shelf">
        ${drawer('要帶什麼', `${list(lesson.materials, 'chips')}
          ${lesson.pack ? `<h3 class="sub">課前準備</h3><ol class="steps">${pack.prep.map((item) => `<li>${text(item)}</li>`).join('')}</ol>
            <p><a class="button" href="#pack">開第 1 堂試教包（可列印）</a></p>` : ''}`)}
        ${drawer('知識點', `<dl class="fixes">${lesson.knowledge.map(([term, body]) => `<div><dt>${text(term)}</dt><dd>${text(body)}</dd></div>`).join('')}</dl>`)}
        ${drawer('看過就好、挑戰、時間不夠與補課', `<dl class="fixes">
            <div><dt>看過就好，不逐人驗</dt><dd>${lesson.seen.map(text).join('；')}</dd></div>
            <div><dt>★★★ 挑戰</dt><dd>${lesson.challenge.map(text).join('；')}</dd></div>
            <div><dt>時間不夠先省什麼</dt><dd>${text(lesson.cutFirst)}</dd></div>
            <div><dt>請假回來的孩子</dt><dd>${text(lesson.catchUp)}</dd></div>
          </dl>`)}
        ${lesson.pack ? drawer('卡片答案', cardAnswers()) : ''}
        ${drawer('附屬工具', `<p>實體棋盤是主線。下面是現行備課站的線上題和雙人棋盤，可以投影示範或課後練習。</p>
          <div class="button-row">${lesson.tools.map(([name, hash]) => `<a class="button button-outline" href="${publicSite}${hash}" target="_blank" rel="noopener">${text(name)}</a>`).join('')}
            ${lesson.n === 1 ? `<a class="button button-outline" href="../#lesson-1/bilingual-opening" target="_blank" rel="noopener">雙語破冰投影</a>` : ''}</div>`)}
      </div>
    </section>
    <nav class="pager" aria-label="切換堂次">
      ${previous ? step(previous, '上一堂', 'pager-prev') : '<a class="pager-prev" href="#route"><small>回到</small><strong>路線與班況</strong></a>'}
      ${next ? step(next, '下一堂', 'pager-next') : ''}
    </nav>
  </article>`;
}

function printCard(card, kind) {
  return `<article class="card">
    <h3>${kind} ${text(card.id)}　${text(card.piece)}</h3>
    ${board({ fen: card.fen }, { zoom: false })}
    <p>${text(card.ask)}</p>
  </article>`;
}

function packView() {
  const lesson = lessons[0];
  const schedule = buildSchedule(1, options);
  const rows = { tiny: 4, small: 9, medium: 19, large: 30 }[options.size];
  const needHelper = options.size === 'large' || options.size === 'medium';
  return `<article class="page pack">
    <header class="pack-head">
      <a class="crumb screen-only" href="#L1">第 1 堂</a>
      <h1>第 1 堂試教包<em>${text(lesson.title)}</em></h1>
      <p class="pack-class">${Object.keys(choices).map((key) => text(label(key))).join('・')}</p>
      <div class="screen-only pack-tools">${crew()}<button type="button" class="button" data-print>列印這份試教包</button></div>
    </header>

    <section class="sheet">
      <h2><span>一</span>帶課單</h2>
      <div class="gate-today"><b>今日關卡</b><p>${text(lesson.gate)}</p></div>
      ${schedule.trim ? `<p class="notice"><b>精簡版</b>${text(schedule.trim)}</p>` : ''}
      ${classSummary(schedule, 'row')}
      <h3 class="sub">課前準備</h3>
      <ol class="steps">${pack.prep.map((item) => `<li>${text(item)}</li>`).join('')}</ol>
      <h3 class="sub">四句課堂英語</h3>
      <div class="table-wrap"><table class="table"><tbody>${pack.commands.map(([en, zh, use]) => `<tr><th lang="en">${text(en)}</th><td>${text(zh)}</td><td>${text(use)}</td></tr>`).join('')}</tbody></table></div>
      ${timeline(lesson, schedule, true)}
    </section>

    ${needHelper ? `<section class="sheet"><h2>助手卡</h2><p>交給隨班老師。不需要會下棋。</p><ol class="steps">${pack.helperCard.map((item) => `<li>${text(item)}</li>`).join('')}</ol></section>` : ''}

    <section class="sheet">
      <h2><span>二</span>局面卡</h2>
      <p>每桌一套，沿虛線剪開。白棋是我的棋，黑兵是寶石，白兵是自己人。</p>
      <div class="cards">${pack.cards.map((card) => printCard(card, '局面卡')).join('')}</div>
    </section>

    <section class="sheet">
      <h2><span>三</span>出口卡與搶寶石</h2>
      <div class="cards">${pack.exitCards.map((card) => printCard(card, '出口卡')).join('')}
        <article class="card card-wide"><h3>搶寶石 <span lang="en">Gem Grab</span></h3>
          ${board({ fen: pack.gemGrab.fen }, { zoom: false })}
          <div class="row-text"><ol class="steps">${pack.gemGrab.rules.map((rule) => `<li>${text(rule)}</li>`).join('')}</ol>
          <ul class="tiers">${pack.gemGrab.tiers.map(tierLine).join('')}</ul></div></article></div>
    </section>

    <section class="sheet">
      <h2><span>四</span>教師答案</h2>
      ${cardAnswers()}
    </section>

    <section class="sheet">
      <h2><span>五</span>班級檢核表</h2>
      <p>繞桌時只需要記沒過的孩子。下一堂開場補一題再勾。</p>
      <div class="table-wrap"><table class="table record"><thead><tr>${pack.recordColumns.map((column) => `<th>${text(column)}</th>`).join('')}</tr></thead>
        <tbody>${Array.from({ length: rows }, () => `<tr>${pack.recordColumns.map(() => '<td></td>').join('')}</tr>`).join('')}</tbody></table></div>
    </section>

    <section class="sheet">
      <h2><span>六</span>試教觀察表</h2>
      <p>請沒參與編寫的老師帶課，課後五分鐘填。這張表決定下一版改哪裡。</p>
      ${pack.observer.map(([title, questions]) => `<h3 class="sub">${text(title)}</h3><ul class="blank">${questions.map((question) => `<li>${text(question)}</li>`).join('')}</ul>`).join('')}
    </section>
  </article>`;
}

function zoomDialog() {
  let dialog = document.getElementById('pl-zoom');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'pl-zoom';
    dialog.className = 'zoom';
    dialog.setAttribute('aria-label', '放大的棋盤');
    document.body.append(dialog);
  }
  return dialog;
}

function route(focus) {
  const key = location.hash.slice(1);
  const lesson = lessons.find(({ n }) => key === 'L' + n);
  const page = lesson ? 'lesson' : key === 'pack' ? 'pack' : 'route';
  app.innerHTML = lesson ? lessonView(lesson) : page === 'pack' ? packView() : routeView();
  const inPlan = lesson && numberIn(options.plan, lesson.n);
  document.title = (lesson ? (inPlan ? '第 ' + inPlan + ' 堂 ' : '') + lesson.title + '｜' : page === 'pack' ? '第 1 堂試教包｜' : '') + '棋盤探險隊試教版';
  for (const link of document.querySelectorAll('[data-route]')) {
    if (link.dataset.route === (page === 'lesson' ? 'route' : page)) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (focus) {
    window.scrollTo(0, 0);
    const title = app.querySelector('h1');
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
}

app.addEventListener('change', (event) => {
  const field = event.target.closest('[data-choice]');
  if (!field) return;
  const key = field.dataset.choice;
  options[key] = key === 'duration' ? Number(field.value) : field.value;
  try { localStorage.setItem(storeKey, JSON.stringify(options)); } catch { /* 無法儲存時照常使用 */ }
  const lessonPage = app.querySelector('[data-lesson]');
  if (lessonPage && key !== 'plan') {
    const lesson = lessons.find(({ n }) => n === Number(lessonPage.dataset.lesson));
    document.getElementById('lesson-result').innerHTML = lessonResult(lesson);
    document.getElementById('crew-now').innerHTML = crewNow();
  } else {
    crewOpen = document.getElementById('crew')?.open ?? false;
    route(false);
    app.querySelector(`[data-choice="${key}"]:checked`)?.focus();
  }
  const status = document.getElementById('pl-status');
  if (status) status.textContent = '已依新的班況重排。';
});

app.addEventListener('click', (event) => {
  if (event.target.closest('[data-print]')) { window.print(); return; }
  const segment = event.target.closest('[data-row]');
  if (segment) {
    const row = document.getElementById('row-' + segment.dataset.row);
    row.open = true;
    row.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    row.querySelector('summary').focus({ preventScroll: true });
    return;
  }
  const zoom = event.target.closest('[data-zoom]');
  if (!zoom) return;
  const figure = zoom.closest('.board');
  const dialog = zoomDialog();
  dialog.innerHTML = `<form method="dialog"><button class="button button-outline" type="submit">關閉</button></form>
    ${board({ fen: figure.dataset.fen, caption: figure.dataset.caption }, { zoom: false })}`;
  dialog.showModal();
});

document.querySelector('.skip').addEventListener('click', (event) => {
  event.preventDefault();
  document.getElementById('content').focus();
});
window.addEventListener('hashchange', () => { crewOpen = false; route(true); });
route(false);
