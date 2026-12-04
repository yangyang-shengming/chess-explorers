import { lessons, plans, durations, sizes, ages, gear, gates, version } from './route.js';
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
const options = { ...defaults };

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
  return `<div class="diagram" aria-hidden="true">${cells(fen).map((piece, index) => {
    const dark = (Math.floor(index / 8) + index % 8) % 2 ? ' class="dark"' : '';
    const type = piece.toLowerCase();
    const image = piece === '.' ? '' : `<img class="diagram-piece" src="${pieceArt(piece === type ? 'b' : 'w', type)}" alt="">`;
    return `<span${dark}>${image}</span>`;
  }).join('')}</div>`;
}

function board({ fen, caption = '', label = '' }, { zoom = true } = {}) {
  const setup = placement(fen);
  return `<figure class="pl-board" data-fen="${text(fen)}" data-caption="${text(caption)}">
    <div class="pl-board-frame">
      <ol class="pl-ranks" aria-hidden="true">${[8, 7, 6, 5, 4, 3, 2, 1].map((rank) => `<li>${rank}</li>`).join('')}</ol>
      ${grid(fen)}
      <ol class="pl-files" aria-hidden="true">${[...files].map((file) => `<li>${file}</li>`).join('')}</ol>
    </div>
    <figcaption>${label ? `<strong>${text(label)}</strong>` : ''}${caption ? `<span>${text(caption)}</span>` : ''}
      ${setup ? `<span class="pl-setup"><b>擺法</b>　${text(setup)}</span>` : ''}
      ${zoom ? '<button type="button" class="pl-link" data-zoom>放大給全班看</button>' : ''}</figcaption>
  </figure>`;
}

function classBar() {
  return `<div class="planner-options pl-options" role="group" aria-label="班況">
    ${Object.keys(choices).map((key) => `<label class="planner-field">${choiceLabels[key]}<select data-choice="${key}">
      ${choices[key].map(({ id, label }) => `<option value="${id}"${String(options[key]) === String(id) ? ' selected' : ''}>${text(label)}</option>`).join('')}
    </select></label>`).join('')}
  </div><p class="pl-status" id="pl-status" role="status"></p>`;
}

function planLessons() {
  const plan = plans.find(({ id }) => id === options.plan);
  return plan.lessons.map((number) => lessons.find(({ n }) => n === number));
}

function classSummary(schedule) {
  const size = sizes.find(({ id }) => id === options.size);
  return `<dl class="pl-summary">
    <div><dt>分組</dt><dd>${text(schedule.grouping)}　需要 ${text(size.boards)}棋。</dd></div>
    <div><dt>節奏</dt><dd>${text(schedule.round)}。${text(schedule.ageNote)}</dd></div>
    <div><dt>怎麼驗收</dt><dd>${text(schedule.check)}</dd></div>
  </dl>`;
}

function routeView() {
  const list = planLessons();
  const plan = plans.find(({ id }) => id === options.plan);
  const sample = buildSchedule(list[0].n, options);
  const node = (lesson) => `<li><a class="pl-node" href="#L${lesson.n}" data-stage="${lesson.stage}">
      <span class="pl-node-no">${lesson.n}</span>
      <span class="pl-node-body"><strong>${text(lesson.title)}</strong><small>${text(lesson.pieces)}</small></span>
      <span class="pl-node-tag">${lesson.pack ? '完整試教包' : '流程草案'}</span>
    </a></li>`;
  const stage = (id, label) => {
    const items = list.filter((lesson) => lesson.stage === id);
    return items.length ? `<section class="pl-stage"><h3>${label}</h3><ol class="pl-nodes">${items.map(node).join('')}</ol></section>` : '';
  };
  return `
    <section class="hero pl-hero">
      <div>
        <h1>先選班況，再點一堂</h1>
        <p>五天營和十堂班走同一條路線。課長、人數和年齡只改練習量、分組和驗收方式。</p>
      </div>
      <div class="pl-promise"><span class="meta">${text(plan.label)}・${options.duration} 分鐘　預計成果</span>
        <p>${text(promiseFor(options))}</p><small>待試教確認</small></div>
    </section>
    <section class="panel page-section" aria-labelledby="class-title">
      <h2 id="class-title">這個班</h2>
      ${classBar()}
      <div id="class-result">${classSummary(sample)}</div>
    </section>
    <section class="page-section" aria-labelledby="route-title">
      <h2 class="section-heading" id="route-title">${text(plan.label)}路線</h2>
      <p class="pl-note">${text(plan.note)}</p>
      <div class="pl-route">${stage('A', 'A 段　規則：從第一步到第一盤')}${stage('B', 'B 段　實戰：邊下邊學')}</div>
    </section>
    <details class="panel page-section prep-disclosure">
      <summary>三個要逐人確認的關卡</summary>
      <div class="pl-gates">${gates.map((gate) => `<article>
        <h3>${text(gate.name)} <span lang="en">${text(gate.en)}</span></h3>
        <p>${text(gate.pass)}</p>
        <ul>${gate.seenIn.map(([n, how]) => `<li><a href="#L${n}">第 ${n} 堂</a>　${text(how)}</li>`).join('')}</ul>
      </article>`).join('')}</div>
    </details>
    <p class="pl-version">${text(version)}</p>`;
}

function timelineStrip(rows) {
  return `<div class="pl-strip" role="group" aria-label="課堂時間比例">
    ${rows.map((row, index) => `<button type="button" data-phase="${text(row.phase)}" data-row="${index}" style="--minutes:${row.minutes}"
      aria-label="${row.from}–${row.end} 分　${text(row.title)}"><span>${row.minutes}</span></button>`).join('')}
  </div>`;
}

function list(items, className = '') {
  return items?.length ? `<ul${className ? ` class="${className}"` : ''}>${items.map((item) => `<li>${text(item)}</li>`).join('')}</ul>` : '';
}

function rowBody(lesson, row) {
  const parts = [];
  const boardOnly = options.gear === 'board';
  if (row.goal) parts.push(`<p class="pl-goal"><b>這一段要到哪</b>　${text(row.goal)}</p>`);
  if (lesson.pack && pack.lines[row.key]) {
    parts.push(`<ol class="pl-lines">${pack.lines[row.key].map(([kind, line]) => `<li><b>${text(kind)}</b><span>${text(line)}</span></li>`).join('')}</ol>`);
  } else if (row.script) {
    parts.push(`<ol class="pl-script">${row.script.map((line) => `<li>${text(line)}</li>`).join('')}</ol>`);
  }
  if (row.rounds) {
    parts.push(`<ol class="pl-rounds">${row.rounds.map((round) => `<li><time>${round.minutes} 分</time><b>${text(round.kind)}</b><span>${text(round.text)}</span></li>`).join('')}</ol>`);
  }
  if (row.body) parts.push(`<p>${text(row.body)}</p>`);
  if (row.rule) parts.push(`<p class="pl-switch"><b>對弈還是補練</b>　${text(row.rule)}</p><p><b>改補練時</b>　${text(row.fallback)}</p>`);
  if (row.tiers) parts.push(`<div class="pl-tiers">${row.tiers.map((tier) => `<p>${text(tier)}</p>`).join('')}</div>`);
  if (row.switchWhen) parts.push(`<p class="pl-switch"><b>換段訊號</b>　${text(row.switchWhen)}</p>`);
  if (row.noProjector) {
    parts.push(boardOnly
      ? `<p class="pl-noproj"><b>純實體帶法</b>　${text(row.noProjector)}</p>`
      : `<details class="pl-more"><summary>沒有投影時</summary><p>${text(row.noProjector)}</p></details>`);
  }
  if (row.errors) {
    parts.push(`<details class="pl-more"><summary>可能的錯法與怎麼接</summary><dl class="fixes">${row.errors.map(([issue, fix]) => `<div><dt>${text(issue)}</dt><dd>${text(fix)}</dd></div>`).join('')}</dl></details>`);
  }
  if (row.board) return `<div class="pl-with-board">${board(row.board)}<div class="pl-row-text">${parts.join('')}</div></div>`;
  return parts.join('');
}

function timeline(lesson, schedule, openAll = false) {
  return `<ol class="pl-timeline">${schedule.rows.map((row, index) => `<li>
    <details class="pl-row" id="row-${index}" data-phase="${text(row.phase)}"${openAll || index === 0 ? ' open' : ''}>
      <summary><time>${row.from}–${row.end} 分</time><span class="pl-phase">${text(row.phase)}</span><strong>${text(row.title)}</strong><span class="pl-min">${row.minutes} 分</span></summary>
      <div class="pl-row-body">${rowBody(lesson, row)}</div>
    </details></li>`).join('')}</ol>`;
}

function lessonResult(lesson) {
  const schedule = buildSchedule(lesson.n, options);
  return `${timelineStrip(schedule.rows)}
    ${schedule.trim ? `<p class="pl-trim"><b>這個班況請直接用精簡版</b>　${text(schedule.trim)}</p>` : ''}
    ${classSummary(schedule)}
    ${timeline(lesson, schedule)}`;
}

function cardAnswers() {
  return `<dl class="fixes">${[...pack.cards, ...pack.exitCards].map((card) =>
    `<div><dt>${/^[AB]$/.test(card.id) ? '出口卡 ' : '局面卡 '}${text(card.id)}　${text(card.piece)}</dt><dd>${text(card.say)}</dd></div>`).join('')}</dl>`;
}

function lessonView(lesson) {
  const inPlan = planLessons();
  const position = inPlan.findIndex(({ n }) => n === lesson.n);
  const previous = inPlan[position - 1];
  const next = inPlan[position + 1];
  const outside = position < 0;
  return `
    <article class="lesson-page" data-lesson="${lesson.n}">
      <a class="breadcrumb" href="#route">回路線</a>
      <header class="lesson-heading pl-heading">
        <div>
          <div class="meta">第 ${lesson.n} 堂　${lesson.stage} 段　${lesson.pack ? '完整試教包' : '流程草案'}</div>
          <h1>${text(lesson.title)} <span class="pl-en" lang="en">${text(lesson.en)}</span></h1>
          <p class="pl-hook"><span lang="en">${text(lesson.hook.en)}</span>　${text(lesson.hook.zh)}</p>
          <p class="pl-gate"><b>今日關卡</b>　${text(lesson.gate)}</p>
        </div>
      </header>
      ${outside ? '<p class="pl-trim">這一堂不在目前選的班型裡。換班型，或直接當單堂參考。</p>' : ''}
      <section class="panel page-section planner" aria-labelledby="flow-title">
        <h2 id="flow-title">今天的流程</h2>
        ${classBar()}
        <div id="lesson-result">${lessonResult(lesson)}</div>
      </section>
      <details class="panel page-section prep-disclosure">
        <summary>要帶什麼</summary>
        ${list(lesson.materials, 'pl-chips')}
        ${lesson.pack ? `<h3 class="pl-sub">課前準備</h3><ol class="pl-script">${pack.prep.map((item) => `<li>${text(item)}</li>`).join('')}</ol>
          <p><a class="button" href="#pack">開第 1 堂試教包（可列印）</a></p>` : ''}
      </details>
      <details class="panel page-section prep-disclosure">
        <summary>知識點</summary>
        <dl class="fixes">${lesson.knowledge.map(([term, body]) => `<div><dt>${text(term)}</dt><dd>${text(body)}</dd></div>`).join('')}</dl>
      </details>
      <details class="panel page-section prep-disclosure">
        <summary>看過就好、挑戰、時間不夠與補課</summary>
        <dl class="fixes">
          <div><dt>看過就好，不逐人驗</dt><dd>${lesson.seen.map(text).join('；')}</dd></div>
          <div><dt>★★★ 挑戰</dt><dd>${lesson.challenge.map(text).join('；')}</dd></div>
          <div><dt>時間不夠先省什麼</dt><dd>${text(lesson.cutFirst)}</dd></div>
          <div><dt>請假回來的孩子</dt><dd>${text(lesson.catchUp)}</dd></div>
        </dl>
      </details>
      ${lesson.pack ? `<details class="panel page-section prep-disclosure"><summary>卡片答案</summary>${cardAnswers()}</details>` : ''}
      <details class="panel page-section prep-disclosure">
        <summary>附屬工具</summary>
        <p>實體棋盤是主線。下面是原本八堂站的線上題和雙人棋盤，可以投影示範或課後練習。</p>
        <div class="button-row">${lesson.tools.map(([label, hash]) => `<a class="button button-outline" href="${publicSite}${hash}" target="_blank" rel="noopener">${text(label)}</a>`).join('')}
          ${lesson.n === 1 ? `<a class="button button-outline" href="../#lesson-1/bilingual-opening" target="_blank" rel="noopener">雙語破冰投影</a>` : ''}</div>
      </details>
      <nav class="pager" aria-label="切換堂次">
        ${previous ? `<a class="button button-outline" href="#L${previous.n}">第 ${previous.n} 堂</a>` : '<a class="button button-outline" href="#route">回路線</a>'}
        ${next ? `<a class="button" href="#L${next.n}">第 ${next.n} 堂</a>` : ''}
      </nav>
    </article>`;
}

function printCard(card, kind) {
  return `<article class="pl-card">
    <h3>${kind} ${text(card.id)}　${text(card.piece)}</h3>
    ${board({ fen: card.fen }, { zoom: false })}
    <p>${text(card.ask)}</p>
  </article>`;
}

function packView() {
  const lesson = lessons[0];
  const schedule = buildSchedule(1, options);
  const label = (key) => choices[key].find(({ id }) => id === options[key]).label;
  const rows = { tiny: 4, small: 9, medium: 19, large: 30 }[options.size];
  const needHelper = options.size === 'large' || options.size === 'medium';
  return `
    <article class="pl-pack">
      <header class="pl-pack-head">
        <div>
          <a class="breadcrumb pl-screen" href="#L1">回第 1 堂</a>
          <h1>第 1 堂試教包　${text(lesson.title)}</h1>
          <p>${text(label('plan'))}・${text(label('duration'))}・${text(label('size'))}・${text(label('age'))}・${text(label('gear'))}</p>
        </div>
        <div class="pl-screen">${classBar()}<button type="button" class="button" data-print>列印這份試教包</button></div>
      </header>

      <section class="pl-sheet">
        <h2>一、帶課單</h2>
        <p class="pl-gate"><b>今日關卡</b>　${text(lesson.gate)}</p>
        ${schedule.trim ? `<p class="pl-trim"><b>精簡版</b>　${text(schedule.trim)}</p>` : ''}
        ${classSummary(schedule)}
        <h3 class="pl-sub">課前準備</h3>
        <ol class="pl-script">${pack.prep.map((item) => `<li>${text(item)}</li>`).join('')}</ol>
        <h3 class="pl-sub">四句課堂英語</h3>
        <table class="pl-table"><tbody>${pack.commands.map(([en, zh, use]) => `<tr><th lang="en">${text(en)}</th><td>${text(zh)}</td><td>${text(use)}</td></tr>`).join('')}</tbody></table>
        ${timeline(lesson, schedule, true)}
      </section>

      ${needHelper ? `<section class="pl-sheet"><h2>助手卡</h2><p>交給隨班老師。不需要會下棋。</p><ol class="pl-script">${pack.helperCard.map((item) => `<li>${text(item)}</li>`).join('')}</ol></section>` : ''}

      <section class="pl-sheet">
        <h2>二、局面卡</h2>
        <p>每桌一套，沿線剪開。白棋是我的棋，黑兵是寶石，白兵是自己人。</p>
        <div class="pl-cards">${pack.cards.map((card) => printCard(card, '局面卡')).join('')}</div>
      </section>

      <section class="pl-sheet">
        <h2>三、出口卡與搶寶石</h2>
        <div class="pl-cards">${pack.exitCards.map((card) => printCard(card, '出口卡')).join('')}
          <article class="pl-card pl-card-wide"><h3>搶寶石 Gem Grab</h3>
            ${board({ fen: pack.gemGrab.fen }, { zoom: false })}
            <ol class="pl-script">${pack.gemGrab.rules.map((rule) => `<li>${text(rule)}</li>`).join('')}</ol>
            ${list(pack.gemGrab.tiers)}</article></div>
      </section>

      <section class="pl-sheet">
        <h2>四、教師答案</h2>
        ${cardAnswers()}
      </section>

      <section class="pl-sheet">
        <h2>五、班級檢核表</h2>
        <p>繞桌時只需要記沒過的孩子。下一堂開場補一題再勾。</p>
        <table class="pl-table pl-record"><thead><tr>${pack.recordColumns.map((column) => `<th>${text(column)}</th>`).join('')}</tr></thead>
          <tbody>${Array.from({ length: rows }, () => `<tr>${pack.recordColumns.map(() => '<td></td>').join('')}</tr>`).join('')}</tbody></table>
      </section>

      <section class="pl-sheet">
        <h2>六、試教觀察表</h2>
        <p>請沒參與編寫的老師帶課，課後五分鐘填。這張表決定下一版改哪裡。</p>
        ${pack.observer.map(([title, questions]) => `<h3 class="pl-sub">${text(title)}</h3><ul class="pl-blank">${questions.map((question) => `<li>${text(question)}</li>`).join('')}</ul>`).join('')}
      </section>
    </article>`;
}

function zoomDialog() {
  let dialog = document.getElementById('pl-zoom');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'pl-zoom';
    dialog.className = 'pl-zoom';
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
  document.title = (lesson ? '第 ' + lesson.n + ' 堂 ' + lesson.title + '｜' : page === 'pack' ? '第 1 堂試教包｜' : '') + '棋盤探險隊五・十堂試教版';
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
  } else {
    route(false);
    app.querySelector(`[data-choice="${key}"]`)?.focus();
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
  const figure = zoom.closest('.pl-board');
  const dialog = zoomDialog();
  dialog.innerHTML = `<form method="dialog"><button class="button button-outline" type="submit">關閉</button></form>
    ${board({ fen: figure.dataset.fen, caption: figure.dataset.caption }, { zoom: false })}`;
  dialog.showModal();
});

document.querySelector('.skip').addEventListener('click', (event) => {
  event.preventDefault();
  document.getElementById('content').focus();
});
window.addEventListener('hashchange', () => route(true));
route(false);
