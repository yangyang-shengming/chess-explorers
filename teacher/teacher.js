import { prepare, anticipate } from './sections.js?v=perf-1';
import { course } from './course-data.js';
import { programFor } from './program.js?v=welcome-1';
import { parsePlan, planId, planLabel, planURL, boardURL, storyLessons } from './track.js?v=tracks-1';
import { prepLabels } from './plans.js?v=welcome-1';
import { gradeBands, timingNotes } from './timing.js?v=welcome-1';
import { buildTimeline, classSizes, defaultOptions } from './planner.js?v=2';
import { teachingResearch } from './activity-guide.js?v=interactive-opening-1';
import { stories } from './stories.js?v=2';
import { demoMotion } from './demo-motion.js?v=interactive-opening-1';
import { openingSchedule } from './welcome-slide.js?v=welcome-1';
import { renderOpening, activateOpening } from './opening.js?v=welcome-1';
import { pieceArt } from '../piece-art.js?v=pieces-4';
import { showPortal } from './portal.js?v=perf-1';
import { practice } from './practice.js?v=tracks-1';

const publicSite = new URL('../', import.meta.url).href;
const selection = parsePlan(location.search);
const program = programFor(selection?.count);
const { lessons, plans, activityGuides, lessonTiming, count } = program;
const currentPlan = () => ({ count, duration: timingOptions.duration });
const prepKey = () => 'chess-explorers:teacher-prep:v1:' + planId(currentPlan());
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
// Existing checklists belonged to the original eight-lesson course.
try {
  const legacy = localStorage.getItem('chess-explorers:teacher-prep:v1');
  const key = 'chess-explorers:teacher-prep:v1:8x'+timingOptions.duration;
  if (legacy && !localStorage.getItem('chess-explorers:teacher-prep:migrated')) {
    if (!localStorage.getItem(key)) localStorage.setItem(key,legacy);
    localStorage.setItem('chess-explorers:teacher-prep:migrated','1');
  }
} catch { /* Storage can be disabled on a shared classroom device. */ }
const initialDuration = timingOptions.duration;
if (selection) timingOptions.duration = selection.duration;
function loadPrep() {
  prep = {};
  try {
    const stored = JSON.parse(localStorage.getItem(prepKey()));
    if (stored && typeof stored === 'object') prep = stored;
  } catch { /* The checklist is usable without storage. */ }
}
loadPrep();
const planSwitch = () => `<a class="plan-switch" href="#welcome"><span data-plan-label>${planLabel(currentPlan())}</span> · 更換班型</a>`;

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
    // Static thumbnails share a CSS checkerboard. Only demo boards need 64 named tiles.
    if (!isDemo && piece === '.' && square !== focus && square !== from && square !== to && !marks.includes(square)) return '';
    const type = piece.toLowerCase();
    const image = piece === '.' ? '' : `<img class="diagram-piece${isDemo ? ' demo-glyph' : ''}" src="${pieceArt(piece === type ? 'b' : 'w', type)}" alt="" aria-hidden="true">`;
    const classes = [
      from === square ? 'move-from' : '',
      to === square ? 'move-to' : '',
      marks.includes(square) ? 'move-mark' : '',
      (row + column) % 2 ? 'dark' : '',
      focus === square ? 'focus' : '',
    ].join(' ');
    return `<span class="${classes}"${isDemo ? ` data-square="${square}"` : ` style="grid-area:${row+1}/${column+1}"`}>${image}</span>`;
  }).join('')}</div>`;
}

function openPublic(id, label, outlined = false) {
  return `<a class="button${outlined ? ' button-outline' : ''}" href="${publicSite}${id ? '#' + id : ''}" target="_blank" rel="noopener">${text(label)}</a>`;
}

function openRealm(id = '') {
  return `<a class="button realm-link" href="${id ? boardURL('./3d/#' + id,currentPlan()) : '#boards'}">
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
  const ready = lessons.filter(({ number }) => prepCount(number) === prepLabels.length).length;
  const next = lessons.find(({ number }) => prepCount(number) < prepLabels.length) ?? lessons[0];
  return `
    <section class="hero">
      <div>
        ${planSwitch()}
        <h1>${count===5?'五':'八'}堂西洋棋備課包</h1>
        <p>${count===5 ? '前四堂學走法、救王和開局，第五堂自己下棋。' : '從基本走法練到馬叉和殘局，第八堂自己下棋。'}點一堂課，依年級和人數調整時間。</p>
        <div class="button-row guide-entry"><a class="button" href="#live">一鍵上課</a>${openRealm()}<a class="button button-outline" href="#guide">看導覽動畫</a></div>
        <div class="hero-total"><span>已備好 ${ready} / ${lessons.length} 堂</span>
          <progress aria-label="整學期備課進度" value="${ready}" max="${lessons.length}"></progress></div>
      </div>
      <section class="continue">
        <div><span class="meta">第 ${next.number} 堂</span><h2>${text(next.title)}</h2>
          <a class="button" href="#lesson-${next.number}">${ready === lessons.length ? '重看備課包' : '開始備課'}</a></div>
        ${diagram(exercises.get(plans[next.number].demo))}
      </section>
    </section>
    <section aria-labelledby="schedule">
      <h2 class="section-heading" id="schedule">本學期課表</h2>
      <div class="lesson-grid">${lessons.map(lessonCard).join('')}</div>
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
    else if (number !== 1 && index <= (demoRounds[program.sources[number][0]] ?? 1)) phase = 'teach';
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
              ${number === 1 && phase === 'warmup' ? `<p><strong>${openingSchedule(end)}</strong></p>` : ''}
              <p>${text(action)}</p>
              <p><strong>換段時機</strong>　${text(advance)}</p>
              ${number === 1 && phase === 'warmup' ? '<button type="button" class="button button-outline" data-section="bilingual-opening">看開場與發教材流程</button>' : ''}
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
    <p class="story-lessons">適用 ${storyLessons(story,program).map((number) => `<a href="#lesson-${number}">第 ${number} 堂</a>`).join('、')}${story.id === 20 ? '延伸' : ''}</p>
    <p>${text(story.talk)}</p>
    <p><strong>接成活動</strong>　${text(story.activity)}</p>
    <p class="sources">${story.sources.map(({ label, url }) => `<a href="${text(url)}" target="_blank" rel="noopener">${text(label)}</a>`).join(' ')}</p>
  </details>`;
}

function lessonActivities(number, guide) {
  const related = stories.filter((story) => storyLessons(story,program).includes(number));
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


function loadDemos(section) {
  const slot = section.querySelector('[data-demo-list]');
  if (!slot || slot.hasChildNodes()) return;
  const number = section.closest('[data-lesson]').dataset.lesson;
  slot.innerHTML = program.sources[number].map(demoView).join('');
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

let demoTimer = 0, playingDemo;

function pauseDemo() {
  window.clearInterval(demoTimer);
  demoTimer = 0;
  if (playingDemo) playingDemo.querySelector('[data-demo-action="play"]').textContent = '播放';
  playingDemo = null;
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
    pauseDemo();
    selectDemoFrame(view, index + (control.dataset.demoAction === 'next' ? 1 : -1));
    return;
  }
  const wasPlaying = playingDemo === view;
  pauseDemo();
  if (wasPlaying) return;
  playingDemo = view;
  if (index === count - 1) selectDemoFrame(view, 0, false);
  control.textContent = '暫停';
  demoTimer = window.setInterval(() => {
    const next = Number(view.dataset.frame) + 1;
    selectDemoFrame(view, next);
    if (next >= count - 1) pauseDemo();
  }, 2600);
}

function renderLesson(lesson) {
  const { number, title, exercises: ids } = lesson;
  const plan = plans[number];
  const guide = activityGuides[number];
  const entries = ids.map((id) => exercises.get(id));
  return `
    <article class="lesson-page" data-lesson="${number}">
      <div class="lesson-return"><a class="breadcrumb" href="#overview">回備課總覽</a>${planSwitch()}</div>
      <header class="lesson-heading">
        <div>
          <div class="meta">第 ${number} 堂</div>
          <h1>${text(title)}</h1>
          <p>${text(guide.goal)}</p>
          <div class="button-row">
            <a class="button" href="#live/${number}/go">一鍵上課</a>
            <button type="button" class="button button-outline" data-section="demo-visual">看棋步示範</button>
            ${openRealm(plan.demo)}
            ${openPublic(plan.demo, number === count ? '開雙人棋盤' : '開學生題目 ' + plan.demo, true)}
            ${number === count ? openPublic('class-records', '登記平時對局', true) : ''}
          </div>
        </div>
        <figure>${diagram(exercises.get(plan.demo))}</figure>
      </header>
      ${number === 1 ? renderOpening(diagram, buildTimeline(lessonTiming[1], timingOptions)[0].minutes) : ''}
      ${planner(number)}
      <details class="panel page-section prep-disclosure" id="demo-visual" tabindex="-1">
        <summary>動畫棋盤</summary>
        <div data-demo-list></div>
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
        <p><strong>要拿什麼</strong>　${guide.materials.map(text).join('、')}</p>
        <p><strong>帶課時留意</strong>　${text(plan.caution)}</p>
      </details>
      ${lessonActivities(number, guide)}
      <details class="panel page-section prep-disclosure">
        <summary>常見卡關與加深練習</summary>
        <dl class="fixes">${plan.fixes.map(([issue, response]) => `<div><dt>${text(issue)}</dt><dd>${text(response)}</dd></div>`).join('')}</dl>
        <div class="levels">
          <div><h3>需要多一點時間</h3><p>${text(plan.basic)}</p></div>
          <div><h3>提早完成</h3><p>${text(plan.extra)}</p></div>
          <div><h3>下課前</h3><p>記下孩子能獨立做到的一手，清點棋具及學習單。</p></div>
        </div>
      </details>
      <details class="panel page-section prep-disclosure answers">
        <summary>題目與教師答案</summary>
        ${count===5 ? '<p>題號沿用共用教材。例如 8A 是雙人棋盤，這一班在第五堂用它對弈。</p>' : ''}
        ${entries.map((exercise) => `
          <details>
            <summary>${text(exercise.id + ' ' + exercise.title)}</summary>
            ${exercise.answer ? `<p class="answer-value">${text(exercise.answer)}</p>` : '<p class="answer-value">觀察擺棋、應將與復盤的說明。</p>'}
            ${exercise.explain ? `<p>${text(exercise.explain)}</p>` : ''}
            <a href="${boardURL('./3d/#'+text(exercise.id),currentPlan())}">3D 示範這一題</a>　<a href="${publicSite}#${text(exercise.id)}" target="_blank" rel="noopener">打開學生題目</a>
          </details>`).join('')}
      </details>
      <nav class="pager" aria-label="切換備課包">
        ${number > 1 ? `<a class="button button-outline" href="#lesson-${number - 1}">第 ${number - 1} 堂</a>` : '<a class="button button-outline" href="#overview">備課總覽</a>'}
        ${number < lessons.length ? `<a class="button" href="#lesson-${number + 1}">第 ${number + 1} 堂</a>` : ''}
      </nav>
    </article>`;
}

function materials() {
  return `
    <section class="resources">
      <h1>共用教材</h1>
      <p>講義題號對應公開教學站，可搭配實體棋盤或投影。${count===5 ? '五堂班沿用原題號，馬叉 6A、6B 可留作課後挑戰。' : ''}</p>
      <div class="resource-grid">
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
let stopPractice;
let routeVersion = 0;

function saveTiming(options) {
  const previousKey = prepKey();
  Object.assign(timingOptions, options);
  const plan = currentPlan();
  if (previousKey !== prepKey()) {
    loadPrep();
    history.replaceState(history.state,'',planURL(plan,location.hash));
    for (const label of app.querySelectorAll('[data-plan-label]')) label.textContent = planLabel(plan);
    for (const link of app.querySelectorAll('a[href^="./3d/"]')) {
      const url = new URL(link.href);
      url.searchParams.set('plan',planId(plan));
      link.setAttribute('href','./3d/'+url.search+url.hash);
    }
    const number = app.querySelector('[data-lesson]')?.dataset.lesson;
    if (number) {
      for (const box of app.querySelectorAll('[data-prep]')) box.checked = inputDone(number,box.dataset.prep);
      document.getElementById('prep-count').textContent = '備課 ' + prepCount(number) + '/' + prepLabels.length;
    }
  }
  try { localStorage.setItem('chess-explorers:lesson-timing:v1', JSON.stringify(timingOptions)); } catch {}
}

async function route(focus) {
  const version = ++routeVersion;
  const [key, destination] = location.hash.slice(1).split('/');
  // Keep the last screen visible if a route needs another network round-trip.
  const waiting = setTimeout(() => {
    if (version === routeVersion) app.setAttribute('aria-busy','true');
  }, 180);
  let section;
  try {
    section = await prepare(key);
  } catch (error) {
    if (version !== routeVersion) return;
    console.error(error);
    section = null;
  } finally {
    clearTimeout(waiting);
    if (version === routeVersion) app.removeAttribute('aria-busy');
  }
  if (version !== routeVersion) return;
  stopPractice?.();
  stopPractice = undefined;
  pauseDemo();
  stopLive?.();
  stopLive = undefined;
  stopGuide?.();
  stopGuide = undefined;
  stopHistory?.();
  stopHistory = undefined;
  document.body.classList.toggle('is-live', !!section && key === 'live');
  if (!section) {
    document.body.classList.remove('at-gate');
    app.innerHTML = '<p role="alert">載入失敗，請重新整理頁面，或<a href="#overview">回備課總覽</a>。</p>';
    return;
  }
  const { renderGuide, startGuide, renderHistoryLibrary, startHistoryLibrary, renderStoryVisual, activateStoryVisual } = section;
  // Warm the next likely step only after the current view has painted.
  if (!navigator.connection?.saveData && ['home','overview'].includes(key)) {
    const warm = () => {
      if (version === routeVersion) prepare(key === 'home' ? 'stories' : 'lesson-1').catch(() => {});
    };
    if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout:1200 });
    else setTimeout(warm, 300);
  }
  if (showPortal(app, key, focus, destination, diagram,currentPlan())) {
    if (key === 'home' && destination === 'practice') stopPractice = practice(app, key);
    return;
  }
  if (key === 'live') {
    if (!app.querySelector('.live-room')) app.innerHTML = '<div class="live-room" role="status">正在準備課堂…</div>';
    try {
      const { startLive } = section;
      if (version === routeVersion) {
        stopLive = startLive(app, timingOptions, saveTiming, diagram,count);
        if (location.hash === '#live/1/practice') stopPractice = practice(app, key);
      }
    } catch (error) {
      console.error(error);
      if (version === routeVersion) {
        document.body.classList.remove('is-live');
        app.innerHTML = '<p role="alert">課堂載入失敗，請重新整理頁面，或<a href="#overview">回備課總覽</a>。</p>';
      }
    }
    return;
  }
  const item = lessons.find(({ number }) => key === 'lesson-' + number);
  document.querySelector('.prep-live').href = item ? '#live/' + item.number : '#live';
  const page = ['materials', 'classroom', 'stories', 'guide'].includes(key) ? key : 'overview';
  const historyLesson = lessons.find(l => 'lesson-' + l.number === destination)?.number;
  const historyStory = /^[0-9]{1,2}$/.test(destination ?? '') ? Number(destination) : null;
  const pages = { materials, classroom, stories: () => renderHistoryLibrary({ storyId: historyStory, lesson: historyLesson, program }), guide: () => renderGuide(currentPlan()), overview };
  app.innerHTML = item ? renderLesson(item) : pages[page]();
  const opening = app.querySelector('#bilingual-opening');
  if (opening) activateOpening(opening, diagram);
  document.title = (item ? '第 ' + item.number + ' 堂 ' + item.title + '｜' : page === 'guide' ? '使用導覽｜' : '') + '棋盤探險隊教師備課站';
  for (const link of document.querySelectorAll('[data-route]')) {
    if (link.dataset.route === page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (page === 'guide') stopGuide = startGuide(app.querySelector('[data-guide]'),currentPlan());
  if (page === 'stories') stopHistory = startHistoryLibrary(app.querySelector('[data-history-library]'), { renderVisual: renderStoryVisual, activateVisual: activateStoryVisual, program });
  if (item && (['flow', 'demo-visual'].includes(destination) || (opening && destination === 'bilingual-opening'))) {
    const section = document.getElementById(destination);
    if (section.id === 'demo-visual') loadDemos(section);
    if (section.tagName === 'DETAILS') section.open = true;
    section.scrollIntoView({ block: 'start' });
    section.focus({ preventScroll: true });
  } else if (focus) {
    window.scrollTo(0, 0);
    const title = app.querySelector('[data-route-title]') ?? app.querySelector('h1');
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
  if (destination === 'practice' && ['overview','lesson-1'].includes(key)) stopPractice = practice(app, key);
}

app.addEventListener('change', (event) => {
  const field = event.target;
  if (field.matches('[data-timing-choice]')) {
    const key = field.dataset.timingChoice;
    saveTiming({[key]: key === 'duration' ? Number(field.value) : field.value});
    const number = Number(field.closest('[data-lesson]').dataset.lesson);
    document.getElementById('timing-result').innerHTML = timingResult(number);
    if (number === 1) {
      app.querySelector('[data-opening-schedule]').textContent = openingSchedule(buildTimeline(lessonTiming[1], timingOptions)[0].minutes);
    }
    document.getElementById('timing-status').textContent = '已更新 ' + timingOptions.duration + ' 分鐘時間安排';
    return;
  }
  if (!field.matches('[data-prep]')) return;
  const number = field.closest('[data-lesson]').dataset.lesson;
  const states = prepLabels.map((_, index) => inputDone(number, index));
  states[Number(field.dataset.prep)] = field.checked;
  prep[number] = states;
  document.getElementById('prep-count').textContent = '備課 ' + prepCount(number) + '/' + prepLabels.length;
  try {
    localStorage.setItem(prepKey(), JSON.stringify(prep));
  } catch {
    document.getElementById('prep-status').textContent = '這個瀏覽器目前無法儲存備課進度。';
  }
});

app.addEventListener('click', (event) => {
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
  if (section.id === 'demo-visual') loadDemos(section);
  if (section.tagName === 'DETAILS') section.open = true;
  section.focus({ preventScroll: true });
  section.scrollIntoView({ block: 'start' });
});
app.addEventListener('toggle', (event) => {
  if (event.target.id === 'demo-visual') {
    if (event.target.open) loadDemos(event.target);
    else pauseDemo();
  }
}, true);
for (const name of ['pointerover','pointerdown','focusin']) {
  document.addEventListener(name, anticipate, { passive:true });
}
// A time change in the planner uses replaceState. Back/Forward may then
// restore a different query without loading a new document.
window.addEventListener('popstate', () => {
  const restored = parsePlan(location.search);
  if ((restored?.count ?? 8) !== count) {
    location.reload();
    return;
  }
  const duration = restored?.duration ?? initialDuration;
  if (duration !== timingOptions.duration) {
    timingOptions.duration = duration;
    loadPrep();
    route(true);
  }
});
window.addEventListener('hashchange', () => route(true));
route(false);
