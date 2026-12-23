import { course } from './course-data.js';
import { plans, prepLabels } from './plans.js?v=night-1';
import { gradeBands, lessonTiming, timingNotes } from './timing.js?v=night-1';
import { buildTimeline, classSizes, defaultOptions } from './planner.js?v=night-1';
import { activityGuides, teachingResearch } from './activity-guide.js?v=night-1';
import { stories } from './stories.js?v=night-1';
import { demoMotion } from './demo-motion.js?v=night-1';
import { renderGuide, startGuide } from './guide.js?v=night-1';
import { renderHistoryLibrary, startHistoryLibrary } from './history-library.js?v=night-1';
import { renderStoryVisual, activateStoryVisual } from '../story-visuals.js?v=pieces-4';
import { renderOpening, activateOpening } from './opening.js?v=night-1';
import { pieceArt } from '../piece-art.js?v=pieces-4';
import { firstTime, readSquares } from './first-time.js?v=night-1';
import { parentMessage } from './parent-message.js?v=night-1';
import { showPortal } from './portal.js?v=night-1';

const publicSite = new URL('../', import.meta.url).href;
const prepKey = 'chess-explorers:teacher-prep:v1';
const exercises = new Map(course.exercises.map((exercise) => [exercise.id, exercise]));
const files = 'abcdefgh';
const app = document.getElementById('app');
let prep = {};
const timingOptions = { ...defaultOptions };
try {
  const saved = JSON.parse(localStorage.getItem('chess-explorers:lesson-timing:v1'));
  if ([60, 90].includes(saved?.duration)) timingOptions.duration = saved.duration;
  if (gradeBands.some(({ id }) => id === saved?.audience)) timingOptions.audience = saved.audience;
  if (classSizes.some(({ id }) => id === saved?.size)) timingOptions.size = saved.size;
} catch {
  // Timing can still be adjusted on this page.
}
try {
  const stored = JSON.parse(localStorage.getItem(prepKey));
  if (stored && typeof stored === 'object') prep = stored;
} catch {
  // A new checklist still works when there is no readable progress.
}

function text(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function diagram({ fen, focus, from, to, marks = [] }, isDemo = false) {
  const squares = fen.split(' ')[0].replace(/[1-8]/g, (count) => '.'.repeat(Number(count))).replaceAll('/', '');
  return `<div class="diagram${isDemo ? ' demo-board' : ''}" aria-hidden="true">${[...squares].map((piece, index) => {
    const row = Math.floor(index / 8);
    const column = index % 8;
    const square = files[column] + (8 - row);
    const type = piece.toLowerCase();
    const image = piece === '.' ? '' : `<img class="diagram-piece${isDemo ? ' demo-glyph' : ''}" src="${pieceArt(piece === type ? 'b' : 'w', type)}" alt="" aria-hidden="true">`;
    const classes = [
      from === square ? 'move-from' : '',
      to === square ? 'move-to' : '',
      marks.includes(square) ? 'move-mark' : '',
      (row + column) % 2 ? 'dark' : '',
      focus === square ? 'focus' : '',
    ].join(' ');
    return `<span class="${classes}"${isDemo ? ` data-square="${square}"` : ''}>${image}</span>`;
  }).join('')}</div>`;
}

function openPublic(id, label, outlined = false) {
  return `<a class="button${outlined ? ' button-outline' : ''}" href="${publicSite}${id ? '#' + id : ''}" target="_blank" rel="noopener">${text(label)}</a>`;
}

function openRealm(id = '') {
  return `<a class="button realm-link" href="${id ? './3d/#' + id : '#boards'}">
    <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
      <path d="M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10"/>
    </svg>${id ? '3D 示範 ' + id : '選擇示範棋盤'}</a>`;
}

function inputDone(number, index) {
  return prep[number]?.[index] === true;
}

function prepCount(number) {
  return prepLabels.filter((_, index) => inputDone(number, index)).length;
}

function lessonCard(lesson) {
  const plan = plans[lesson.number];
  const count = prepCount(lesson.number);
  return `
    <a class="lesson-card" href="#lesson-${lesson.number}">
      <div class="card-figure">${diagram(exercises.get(plan.demo))}</div>
      <span class="meta">第 ${lesson.number} 堂</span>
      <h3>${text(lesson.title)}</h3>
      <p>${text(lesson.topic)}</p>
      <div class="card-progress"><span>備課 ${count}/${prepLabels.length}</span>
        <progress aria-label="備課進度" value="${count}" max="${prepLabels.length}"></progress></div>
    </a>`;
}

function overview() {
  const ready = course.lessons.filter(({ number }) => prepCount(number) === prepLabels.length).length;
  const next = course.lessons.find(({ number }) => prepCount(number) < prepLabels.length) ?? course.lessons[0];
  return `
    <section class="hero">
      <div>
        <h1>八堂西洋棋備課包</h1>
        <p>選一堂，再依課長、對象和人數安排時間。每堂都有桌上活動、帶課提示與故事。</p>
        <div class="button-row guide-entry"><a class="button" href="#live">一鍵上課</a>${openRealm()}<a class="button button-outline" href="#guide">看導覽動畫</a></div>
        <div class="hero-total"><span>已備好 ${ready} / ${course.lessons.length} 堂</span>
          <progress aria-label="整學期備課進度" value="${ready}" max="${course.lessons.length}"></progress></div>
      </div>
      <section class="continue">
        <div><span class="meta">第 ${next.number} 堂</span><h2>${text(next.title)}</h2>
          <a class="button" href="#lesson-${next.number}">${ready === course.lessons.length ? '重看備課包' : '開始備課'}</a></div>
        ${diagram(exercises.get(plans[next.number].demo))}
      </section>
    </section>
    <section aria-labelledby="schedule">
      <h2 class="section-heading" id="schedule">本學期課表</h2>
      <div class="lesson-grid">${course.lessons.map(lessonCard).join('')}</div>
    </section>`;
}


function choice(label, key, entries) {
  return `<label class="planner-field">${label}<select data-timing-choice="${key}">
    ${entries.map(({ id, label }) => `<option value="${id}"${String(timingOptions[key]) === String(id) ? ' selected' : ''}>${text(label)}</option>`).join('')}
  </select></label>`;
}


const phaseLabels = { warmup: '暖身', teach: '示範', practice: '練習', break: '休息', finish: '檢核' };
const openingPhaseLabels = { warmup: '引起動機', practice: '發展活動', finish: '總結活動' };
const demoRounds = { 2: 2, 5: 3 };

function timingResult(number) {
  const entry = lessonTiming[number];
  const labels = number === 1 ? openingPhaseLabels : phaseLabels;
  const audience = gradeBands.find(({ id }) => id === timingOptions.audience);
  const group = classSizes.find(({ id }) => id === timingOptions.size);
  const timeline = buildTimeline(entry, timingOptions).map((row, index, rows) => {
    let phase = 'practice';
    if (index === 0) phase = 'warmup';
    else if (index === rows.length - 1) phase = 'finish';
    else if (number !== 1 && row.title.startsWith('休息')) phase = 'break';
    else if (number !== 1 && index <= (demoRounds[number] ?? 1)) phase = 'teach';
    return { ...row, phase };
  });
  return `
    <div class="timeline-overview">
      <div class="timeline-strip" role="group" aria-label="課堂時間比例圖">
        ${timeline.map(({ from, end, minutes, phase, title }, index) => {
          const label = `${from}–${end} 分　${labels[phase]}　${title}`;
          return `<button type="button" class="segment" data-phase="${phase}" data-timeline-row="${index}" style="--minutes:${minutes}" aria-controls="timeline-${index}" aria-label="${text(label)}" title="${text(label)}"></button>`;
        }).join('')}
      </div>
      <div class="timeline-legend">
        ${Object.entries(labels).filter(([phase]) => timeline.some((row) => row.phase === phase))
          .map(([phase, label]) => `<span data-phase="${phase}">${label}</span>`).join('')}
      </div>
    </div>
    <p class="planner-context">${text(audience.chunk)}</p>
    <details class="timing-notes">
      <summary>分組與備案</summary>
      <div class="planner-advice">
        <div><h3>這一班怎麼帶</h3><p>${text(entry.grade[audience.id] ?? audience.guidance)}</p><p>${text(audience.recommendation)}</p></div>
        <div><h3>人數與分工</h3><p>${text(group.setup)}</p><p>${text(group.backup)}</p></div>
      </div>
    </details>
    <ol class="flow timeline">
      ${timeline.map(({ from, end, title, range, action, advance, phase }, index) => `
        <li>
          <details class="timeline-row" id="timeline-${index}">
            <summary data-phase="${phase}">
              <time class="timeline-time">${from}–${end} 分</time>
              <strong class="timeline-title">${text(title)}</strong>
              <span class="timeline-range">可調 ${range[0]}–${range[1]} 分</span>
            </summary>
            <div class="timeline-detail">
              <p>${text(action)}</p>
              <p><strong>換段時機</strong>　${text(advance)}</p>
              ${number === 1 && phase === 'warmup' ? '<button type="button" class="button button-outline" data-section="bilingual-opening">看雙語破冰</button>' : ''}
            </div>
          </details>
        </li>`).join('')}
    </ol>`;
}

function planner(number) {
  return `
    <section class="panel page-section planner" id="flow" tabindex="-1">
      <div class="live-plan-title"><h2>上課時間安排</h2><a class="button" href="#live/${number}">選教室與列印帶課單</a></div>
      <div class="planner-options" role="group" aria-label="課堂條件">
        ${choice('課長', 'duration', [{ id: 60, label: '60 分鐘' }, { id: 90, label: '90 分鐘' }])}
        ${choice('對象', 'audience', gradeBands)}
        ${choice('人數', 'size', classSizes)}
      </div>
      <p class="timing-announcement" id="timing-status" role="status"></p>
      <div id="timing-result">${timingResult(number)}</div>
      <details class="timing-notes">
        <summary>怎麼使用建議時間</summary>
        <ul>${timingNotes.map((note) => `<li>${text(note)}</li>`).join('')}</ul>
      </details>
    </section>`;
}

function storyCard(story) {
  return `<details class="story-card">
    <summary>${text(story.title)}</summary>
    <p class="story-lessons">適用 ${story.lessons.map((number) => `<a href="#lesson-${number}">第 ${number} 堂</a>`).join('、')}${story.id === 20 ? '延伸' : ''}</p>
    <p>${text(story.talk)}</p>
    <p><strong>接成活動</strong>　${text(story.activity)}</p>
    <p class="sources">${story.sources.map(({ label, url }) => `<a href="${text(url)}" target="_blank" rel="noopener">${text(label)}</a>`).join(' ')}</p>
  </details>`;
}

function lessonActivities(number, guide) {
  const related = stories.filter((story) => story.lessons.includes(number));
  return `
    <details class="panel page-section prep-disclosure" id="activities" tabindex="-1">
      <summary>桌上活動與提示</summary>
      ${guide.activities.map((activity, index) => `<details class="story-card"${index === 0 ? ' open' : ''}>
        <summary>${text(activity.title)}</summary>
        <p><strong>怎麼擺</strong>　${text(activity.setup)}</p>
        <ol class="activity-steps">${activity.steps.map((step) => `<li>${text(step)}</li>`).join('')}</ol>
        <p><strong>卡關時</strong>　${text(activity.scaffold)}</p>
        <p><strong>先完成時</strong>　${text(activity.extension)}</p>
      </details>`).join('')}
      <p class="activity-check"><strong>課末檢核</strong>　${text(guide.check)}</p>
    </details>
    <details class="panel page-section prep-disclosure" id="lesson-stories" tabindex="-1">
      <summary>本堂故事</summary>
      ${related.map(storyCard).join('')}
      <a href="#stories/lesson-${number}">找適合本堂的故事</a>
    </details>`;
}

function researchNotes() {
  return `<section class="panel page-section">
    <h2>教學研究與帶課做法</h2>
    ${teachingResearch.map(({ title, finding, classroomUse, source }) => `<details class="story-card">
      <summary>${text(title)}</summary>
      <p>${text(finding)}</p>
      <p><strong>用在棋課</strong>　${text(classroomUse)}</p>
      <a href="${text(source.url)}" target="_blank" rel="noopener">${text(source.label)}</a>
    </details>`).join('')}
  </section>`;
}


function demoView(number) {
  const demonstration = demoMotion[number];
  return `
    <div class="demo-view" data-demo="${number}" data-frame="0">
      <div class="demo-board-wrap" data-demo-board>${diagram(demonstration.frames[0], true)}</div>
      <div class="demo-description">
        <h3>${text(demonstration.title)}</h3>
        <p class="demo-caption" aria-live="polite">${text(demonstration.frames[0].caption)}</p>
        <p class="demo-progress">1 / ${demonstration.frames.length}</p>
        <div class="demo-controls">
          <button type="button" class="button button-outline" data-demo-action="prev" disabled>上一步</button>
          <button type="button" class="button" data-demo-action="play">播放</button>
          <button type="button" class="button button-outline" data-demo-action="next">下一步</button>
        </div>
      </div>
    </div>`;
}

let demoTimer = 0;

function pauseDemo(view) {
  window.clearInterval(demoTimer);
  demoTimer = 0;
  if (view) view.querySelector('[data-demo-action="play"]').textContent = '播放';
}

function selectDemoFrame(view, index, animate = true) {
  const { frames } = demoMotion[Number(view.dataset.demo)];
  const oldIndex = Number(view.dataset.frame);
  const frame = frames[index];
  if (!frame) return;
  view.dataset.frame = String(index);
  const board = view.querySelector('[data-demo-board]');
  board.innerHTML = diagram(frame, true);
  view.querySelector('.demo-caption').textContent = frame.caption;
  view.querySelector('.demo-progress').textContent = `${index + 1} / ${frames.length}`;
  view.querySelector('[data-demo-action="prev"]').disabled = index === 0;
  view.querySelector('[data-demo-action="next"]').disabled = index === frames.length - 1;
  if (animate && index === oldIndex + 1 && frame.from && frame.to
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const square = board.querySelector('[data-square="' + frame.to + '"]');
    const piece = square?.querySelector('.demo-glyph');
    const cell = square?.getBoundingClientRect();
    if (piece?.animate && cell) {
      const x = (files.indexOf(frame.from[0]) - files.indexOf(frame.to[0])) * cell.width;
      const y = (Number(frame.to[1]) - Number(frame.from[1])) * cell.height;
      piece.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'translate(0, 0)' }],
        { duration: 460, easing: 'ease-in-out' });
    }
  }
}

function controlDemo(control) {
  const view = control.closest('[data-demo]');
  const index = Number(view.dataset.frame);
  const count = demoMotion[Number(view.dataset.demo)].frames.length;
  if (control.dataset.demoAction !== 'play') {
    pauseDemo(view);
    selectDemoFrame(view, index + (control.dataset.demoAction === 'next' ? 1 : -1));
    return;
  }
  if (demoTimer) {
    pauseDemo(view);
    return;
  }
  if (index === count - 1) selectDemoFrame(view, 0, false);
  control.textContent = '暫停';
  demoTimer = window.setInterval(() => {
    const next = Number(view.dataset.frame) + 1;
    selectDemoFrame(view, next);
    if (next >= count - 1) pauseDemo(view);
  }, 2600);
}

function firstTimeBoard({ fen, from, to, move, dots, line, hits, squares }) {
  const kind = ['dots', 'line', 'hits', 'squares'][[dots, line, hits, squares].findIndex(Boolean)] ?? 'move';
  return `<div class="first-board show-${kind}">${diagram({ fen, focus: from, from: move?.[0], to: move?.[1] ?? to,
    marks: (dots ?? line ?? hits ?? squares ?? '').split(' ') })}
    <div class="first-ranks" aria-hidden="true">${[...'87654321'].map((rank) => `<i>${rank}</i>`).join('')}</div>
    <div class="first-files" aria-hidden="true">${[...files].map((file) => `<i>${file}</i>`).join('')}</div></div>`;
}

const peek = '<button type="button" class="button button-outline first-peek" data-first-peek>看答案</button>';

// 蓋住答案只影響螢幕，列印時一定都在。
function coverAnswers(control) {
  const sheet = control.closest('.first-time');
  const covered = sheet.classList.toggle('quiz');
  control.setAttribute('aria-pressed', String(covered));
  control.textContent = covered ? '顯示全部答案' : '先考考自己';
  for (const answer of sheet.querySelectorAll('.first-answer')) answer.classList.remove('seen');
}

async function copyMessage(control) {
  const box = document.getElementById('parent-message'), status = control.nextElementSibling;
  try {
    await navigator.clipboard.writeText(box.value);
    status.textContent = '複製好了，到 LINE 或聯絡簿貼上。';
  } catch {
    box.focus();
    box.select();
    status.textContent = '文字已經選好，長按或按 Ctrl+C 複製。';
  }
}

function peekAnswer(control) {
  const answer = control.previousElementSibling;
  answer.classList.add('seen');
  answer.tabIndex = -1;
  answer.focus({ preventScroll: true });
}

function firstTimeSheet(lesson) {
  const { number } = lesson, guide = firstTime[number];
  return `<details class="panel page-section first-time" id="first-time" tabindex="-1" open>
    <summary>第一次教這堂？先看這裡</summary>
    <p class="first-line">${text(guide.line)}</p>
    <ol class="first-know">${guide.know.map((item) => `<li>${firstTimeBoard(item)}<div><strong>${text(item.title)}</strong><p>${text(item.text)}</p></div></li>`).join('')}</ol>
    <p class="first-read">${text(readSquares)}</p>
    <div class="first-pair">
      <section class="first-say"><h3 aria-level="2">開場，照著唸就好</h3><small class="first-when">一鍵上課走到「${text(guide.when)}」時唸</small><p>${text(guide.open[0])}</p><small>等孩子回答</small><p>${text(guide.open[1])}</p></section>
      <section><h3>這句最容易講錯</h3><p><s>${text(guide.slip[0])}</s></p><p class="first-answer">${text(guide.slip[1])}</p>${peek}
        <h3>回家玩什麼</h3><p>${text(guide.home.text)}</p><a class="button button-outline" href="${guide.home.href}" target="_blank" rel="noopener">${text(guide.home.label)}</a></section>
    </div>
    <div class="first-print"><h3>上課前印好</h3><ul>
      <li><strong>兩人一份</strong><a href="./props.html">課堂道具</a><small>八堂共用，印一次就好</small></li>
      <li><strong>一人一張</strong><a href="./worksheet.html#lesson-${number}">練習單</a><small>${number === 8 ? '這是對局紀錄紙，「換色下一盤棋」時邊下邊記' : '先走完的人寫，其他人帶回家'}</small></li>
      <li><strong>一人一張</strong><a href="./take-home.html#lesson-${number}">聯絡簿小卡</a><small>一張 A4 剪成八張，貼在聯絡簿上</small></li>
      ${number === 2 || number === 7 ? '<li><strong>家裡沒有棋盤</strong><a href="./paper-set.html">紙棋組</a><small>帶回家和家人玩</small></li>' : ''}${number === 8 ? '<li><strong>一人一張</strong><a href="./certificate.html">小棋手證書</a><small>貼上名單就能印</small></li>' : ''}
    </ul></div>
    <div class="first-quiz-head"><h3>孩子很可能會問</h3><button type="button" class="button button-outline" data-first-quiz aria-pressed="false">先考考自己</button><p>答案先蓋起來了，上面「容易講錯」的那句也是。自己說一次，再打開來對。</p></div>
    <dl class="first-ask">${guide.ask.map(([question, answer]) => `<div><dt>${text(question)}</dt><dd class="first-answer">${text(answer)}</dd>${peek}</div>`).join('')}</dl>
    <p class="first-more">孩子哭了、吵架、下太快，看<a href="./moments.html">臨場怎麼說</a>。<button type="button" class="button button-outline" data-print-first>小抄印成一張 A4</button></p>
    <section class="first-tell"><h3>下課後，傳給家長</h3><p>寫好了，可以直接改。加一句今天看到的事，家長會更有感覺。傳到群組時，不寫個別孩子的名字。</p>
      <textarea id="parent-message" rows="11" aria-label="傳給家長的訊息">${text(parentMessage(lesson, location.href))}</textarea>
      <div><button type="button" class="button" data-copy-message>複製訊息</button><span role="status"></span></div></section>
  </details>`;
}

function renderLesson(lesson) {
  const { number, title, exercises: ids } = lesson;
  const plan = plans[number];
  const guide = activityGuides[number];
  const entries = ids.map((id) => exercises.get(id));
  return `
    <article class="lesson-page" data-lesson="${number}">
      <a class="breadcrumb" href="#overview">回備課總覽</a>
      <header class="lesson-heading">
        <div>
          <div class="meta">第 ${number} 堂</div>
          <h1>${text(title)}</h1>
          <p>${text(guide.goal)}</p>
          <div class="button-row">
            <a class="button" href="#live/${number}/go">一鍵上課</a>
            <button type="button" class="button button-outline" data-section="demo-visual">看棋步示範</button>
            ${openRealm(plan.demo)}
            ${openPublic(plan.demo, number === 8 ? '開雙人棋盤' : '開學生題目 ' + plan.demo, true)}
            ${number === 8 ? openPublic('class-records', '登記平時對局', true) : ''}
          </div>
        </div>
        <figure>${diagram(exercises.get(plan.demo))}</figure>
      </header>
      ${firstTimeSheet(lesson)}
      ${number === 1 ? renderOpening(diagram) : ''}
      ${planner(number)}
      <details class="panel page-section prep-disclosure" id="demo-visual" tabindex="-1">
        <summary>動畫棋盤</summary>
        ${demoView(number)}
        <details class="story-card">
          <summary>更多示範步驟</summary>
          <ol class="steps">
            ${plan.steps.map(([label, action]) => `<li><div><strong>${text(label)}</strong><p>${text(action)}</p></div></li>`).join('')}
          </ol>
        </details>
      </details>
      <details class="panel page-section prep-disclosure">
        <summary>備課清單 <span class="meta" id="prep-count" aria-live="polite">備課 ${prepCount(number)}/${prepLabels.length}</span></summary>
        <section class="prep" aria-label="備課清單">
          <div class="checks">${prepLabels.map((label, index) => `<label><input type="checkbox" data-prep="${index}"${inputDone(number, index) ? ' checked' : ''}> ${text(label)}</label>`).join('')}</div>
          <p id="prep-status" class="prep-status" role="status"></p>
        </section>
        <p><strong>要拿什麼</strong>　${guide.materials.map(text).join('、')}　<a href="./props.html" target="_blank" rel="noopener">印課堂道具</a></p>
        <p><strong>帶課時留意</strong>　${text(plan.caution)}</p>
      </details>
      ${lessonActivities(number, guide)}
      <details class="panel page-section prep-disclosure">
        <summary>常見卡關與加深練習</summary>
        <dl class="fixes">${plan.fixes.map(([issue, response]) => `<div><dt>${text(issue)}</dt><dd>${text(response)}</dd></div>`).join('')}</dl>
        <div class="levels">
          <div><h3>需要多一點時間</h3><p>${text(plan.basic)}</p></div>
          <div><h3>提早完成</h3><p>${text(plan.extra)}${number === 8 ? '' : '也可以先寫練習單，寫不完就帶回家。'}</p></div>
          <div><h3>下課前</h3><p>記下孩子能獨立做到的一手，清點棋具及學習單。</p></div>
        </div>
      </details>
      <details class="panel page-section prep-disclosure answers">
        <summary>題目與教師答案</summary>
        ${entries.map((exercise) => `
          <details>
            <summary>${text(exercise.id + ' ' + exercise.title)}</summary>
            ${exercise.answer ? `<p class="answer-value">${text(exercise.answer)}</p>` : '<p class="answer-value">觀察擺棋、應將與復盤的說明。</p>'}
            ${exercise.explain ? `<p>${text(exercise.explain)}</p>` : ''}
            <a href="./3d/#${text(exercise.id)}">3D 示範這一題</a>　<a href="${publicSite}#${text(exercise.id)}" target="_blank" rel="noopener">打開學生題目</a>
          </details>`).join('')}
      </details>
      <nav class="pager" aria-label="切換備課包">
        ${number > 1 ? `<a class="button button-outline" href="#lesson-${number - 1}">第 ${number - 1} 堂</a>` : '<a class="button button-outline" href="#overview">備課總覽</a>'}
        ${number < course.lessons.length ? `<a class="button" href="#lesson-${number + 1}">第 ${number + 1} 堂</a>` : ''}
      </nav>
    </article>`;
}

function materials() {
  return `
    <section class="resources">
      <h1>共用教材</h1>
      <p>講義題號對應公開教學站，可搭配實體棋盤或投影。</p>
      <div class="resource-grid">
        <article class="resource-card"><h2>每堂練習單和證書</h2><p>一堂一張 A4，三題加一個考同伴的空棋盤，另有解答版。八堂上完，貼上名單就能印證書。</p>
          <a class="button button-outline" href="./start.html">從零開始</a> <a class="button button-outline" href="./prep.html">開課準備</a> <a class="button button-outline" href="./record.html">全班學習紀錄</a> <a class="button button-outline" href="./worksheet.html">印練習單</a> <a class="button button-outline" href="./props.html">印課堂道具</a> <a class="button button-outline" href="./paper-set.html">印紙棋組</a> <a class="button button-outline" href="./certificate.html">印小棋手證書</a></article>
        <article class="resource-card"><h2>學生闖關講義</h2><p>送貨 1A、1B，救王 3A、3B，馬叉 6A、6B。適合下課帶回練習。</p>
          <a class="button button-outline" href="${publicSite}student-handout.pdf" target="_blank" rel="noopener">開啟學生 PDF</a></article>
        <article class="resource-card"><h2>教師版提示與解答</h2><p>同六題的教學提示、解答和帶領方式。其他線上題的解答放在各堂備課包。</p>
          <a class="button button-outline" href="./teacher-handout.pdf" target="_blank" rel="noopener">開啟教師 PDF</a></article>
        <article class="resource-card"><h2>課前準備</h2><ul><li>每兩人一副完整棋組或一台共用裝置。</li>
          <li>試開這堂的示範題，確認棋子和座標能看清楚。</li><li>印好這堂需要的頁面並備紙筆。</li></ul></article>
      </div>
      ${researchNotes()}
    </section>`;
}

function classroom() {
  return `
    <section class="resources">
      <h1>課堂工具</h1>
      <p>對弈與登記沿用教學站上此瀏覽器的棋譜、選手和分數。</p>
      <div class="resource-grid">
        <article class="resource-card"><h2>課堂闖關</h2><p>投影示範或讓學生自己走。每堂備課包也能直接打開指定題號。</p>
          ${openPublic('', '進入課程闖關', true)}</article>
        <article class="resource-card"><h2>收星星</h2><p>三分鐘暖身。投影一盤，讓全班舉手猜最少要走幾步，再請一位學生上來走。第 1、2 堂教完棋子走法就能玩。</p>
          <a class="button button-outline" href="../stars.html" target="_blank" rel="noopener">開始收星星</a></article>
        <article class="resource-card"><h2>雙人棋盤與復盤</h2><p>同一台裝置輪流走棋。可開啟走法提示，賽後找一步回看。</p>
          ${openPublic('8A', '開雙人棋盤', true)}</article>
        <article class="resource-card"><h2>班級登記工具</h2><p>輸入實體對局賽果、選手代號和時間。需要復盤時可以附上 PGN。</p>
          ${openPublic('class-records', '登記平時對局', true)}</article>
      </div>
    </section>`;
}

let stopGuide;
let stopHistory;
let stopLive;
let routeVersion = 0;

function saveTiming(options) {
  Object.assign(timingOptions, options);
  try { localStorage.setItem('chess-explorers:lesson-timing:v1', JSON.stringify(timingOptions)); } catch {}
}

async function route(focus) {
  const version = ++routeVersion;
  pauseDemo();
  stopLive?.();
  stopLive = undefined;
  stopGuide?.();
  stopGuide = undefined;
  stopHistory?.();
  stopHistory = undefined;
  const [key, destination] = location.hash.slice(1).split('/');
  document.body.classList.toggle('is-live', key === 'live');
  if (showPortal(app, key, focus, destination)) return;
  if (key === 'live') {
    if (!app.querySelector('.live-room')) app.innerHTML = '<div class="live-room" role="status">正在準備課堂…</div>';
    try {
      const { startLive } = await import('./live.js?v=night-1');
      if (version === routeVersion) stopLive = startLive(app, timingOptions, saveTiming, diagram);
    } catch (error) {
      console.error(error);
      if (version === routeVersion) {
        document.body.classList.remove('is-live');
        app.innerHTML = '<p role="alert">課堂載入失敗，請重新整理頁面，或<a href="#overview">回備課總覽</a>。</p>';
      }
    }
    return;
  }
  const item = course.lessons.find(({ number }) => key === 'lesson-' + number);
  document.querySelector('.prep-live').href = item ? '#live/' + item.number : '#live';
  const page = ['materials', 'classroom', 'stories', 'guide'].includes(key) ? key : 'overview';
  const historyLesson = /^lesson-[1-8]$/.test(destination ?? '') ? Number(destination.slice(7)) : null;
  const historyStory = /^[0-9]{1,2}$/.test(destination ?? '') ? Number(destination) : null;
  const pages = { materials, classroom, stories: () => renderHistoryLibrary({ storyId: historyStory, lesson: historyLesson }), guide: renderGuide, overview };
  app.innerHTML = item ? renderLesson(item) : pages[page]();
  const opening = app.querySelector('#bilingual-opening');
  if (opening) activateOpening(opening, diagram);
  document.title = (item ? '第 ' + item.number + ' 堂 ' + item.title + '｜' : page === 'guide' ? '使用導覽｜' : '') + '棋盤探險隊教師備課站';
  for (const link of document.querySelectorAll('[data-route]')) {
    if (link.dataset.route === page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (page === 'guide') stopGuide = startGuide(app.querySelector('[data-guide]'));
  if (page === 'stories') stopHistory = startHistoryLibrary(app.querySelector('[data-history-library]'), { renderVisual: renderStoryVisual, activateVisual: activateStoryVisual });
  if (item && (['flow', 'demo-visual'].includes(destination) || (opening && destination === 'bilingual-opening'))) {
    const section = document.getElementById(destination);
    if (section.tagName === 'DETAILS') section.open = true;
    section.scrollIntoView({ block: 'start' });
    section.focus({ preventScroll: true });
  } else if (focus) {
    window.scrollTo(0, 0);
    const title = app.querySelector('[data-route-title]') ?? app.querySelector('h1');
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
}

app.addEventListener('change', (event) => {
  const field = event.target;
  if (field.matches('[data-timing-choice]')) {
    const key = field.dataset.timingChoice;
    timingOptions[key] = key === 'duration' ? Number(field.value) : field.value;
    const number = Number(field.closest('[data-lesson]').dataset.lesson);
    document.getElementById('timing-result').innerHTML = timingResult(number);
    document.getElementById('timing-status').textContent = '已更新 ' + timingOptions.duration + ' 分鐘時間安排';
    saveTiming(timingOptions);
    return;
  }
  if (!field.matches('[data-prep]')) return;
  const number = field.closest('[data-lesson]').dataset.lesson;
  const states = prepLabels.map((_, index) => inputDone(number, index));
  states[Number(field.dataset.prep)] = field.checked;
  prep[number] = states;
  document.getElementById('prep-count').textContent = '備課 ' + prepCount(number) + '/' + prepLabels.length;
  try {
    localStorage.setItem(prepKey, JSON.stringify(prep));
  } catch {
    document.getElementById('prep-status').textContent = '這個瀏覽器目前無法儲存備課進度。';
  }
});

// 只印小抄的狀態用完就收，之後按 Ctrl+P 還是印整頁。
window.addEventListener('afterprint', () => document.body.classList.remove('print-first'));

app.addEventListener('click', (event) => {
  const quiz = event.target.closest('[data-first-quiz], [data-first-peek]');
  if (quiz) {
    if ('firstQuiz' in quiz.dataset) coverAnswers(quiz);
    else peekAnswer(quiz);
    return;
  }
  if (event.target.closest('[data-print-first]')) {
    document.body.classList.add('print-first');
    window.print();
    return;
  }
  const copy = event.target.closest('[data-copy-message]');
  if (copy) { copyMessage(copy); return; }
  const control = event.target.closest('[data-demo-action]');
  if (control) { controlDemo(control); return; }
  const segment = event.target.closest('[data-timeline-row]');
  if (segment) {
    const row = document.getElementById(segment.getAttribute('aria-controls'));
    row.open = true;
    row.querySelector('summary').focus();
    return;
  }
  const link = event.target.closest('[data-section]');
  if (!link) return;
  const section = document.getElementById(link.dataset.section);
  if (section.tagName === 'DETAILS') section.open = true;
  section.focus({ preventScroll: true });
  section.scrollIntoView({ block: 'start' });
});
app.addEventListener('toggle', (event) => {
  if (event.target.id === 'demo-visual' && !event.target.open) pauseDemo(event.target.querySelector('[data-demo]'));
}, true);
document.querySelector('.skip').addEventListener('click', (event) => {
  event.preventDefault();
  document.getElementById('content').focus();
});
window.addEventListener('hashchange', () => route(true));
route(false);
