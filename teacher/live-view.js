import { course } from './course-data.js';
import { programFor } from './program.js?v=welcome-1';
import { planId, planLabel } from './track.js?v=tracks-1';
import { gradeBands } from './timing.js?v=welcome-1';
import { classSizes } from './planner.js?v=2';
import { icon } from './3d/icons.js?v=realm-4';
import { welcomeSlide, handoutSlide, openingPart, openingSchedule, openingTitle, ruleList } from './welcome-slide.js?v=welcome-1';
import { prompts, comparePositions } from './opening.js?v=welcome-1';
import { quizFor, letters } from './story-quiz.js?v=spell-1';
import { chessStories } from '../chess-stories.js?v=history-1';
import { activityPages, liveLink, destination } from './live-model.js?v=welcome-1';
import { staticBoard } from './live-board.js?v=live-1';
import { setupText } from './live-print.js?v=welcome-1';

const panels = [null, 1, 8, 2, 5, 6, 12, 4, 10];
const lessonArt = (count, n) => panels[programFor(count).sources[n][0]];
const num = value => String(value).padStart(2,'0');
const piece = slot => `<span aria-hidden="true" class="lc-art" style="--col:${slot%4};--row:${Math.floor(slot/4)}"></span>`;
const button = (key, label, glyph='', cls='') => `<button type="button" class="lc-btn ${cls}" data-run="${key}">${glyph ? icon(glyph) : ''}${label}</button>`;
const field = (key, label, value, choices) => `<label>${label}<select data-class-setting="${key}">${choices.map(c=>
  `<option value="${c.id}"${value === c.id ? ' selected' : ''}>${c.label}</option>`).join('')}</select></label>`;
const lessonName = l => `第 ${l.number} 堂　${l.title}`;
const exercise = id => course.exercises.find(e => e.id === id);
function solution(q) {
  if (q.id==='2A') return '例如 '+q.answer;
  if (q.id==='3C') return '白王可以走到 '+q.answer.replaceAll('e2 到 ','').replaceAll('；','、');
  return q.answer;
}
const heading = title => title.split('，').map((part,i,parts) => {
  const phrase = part + (i<parts.length-1 ? '，' : '');
  return phrase.length<=9 ? `<span class="lc-phrase">${phrase}</span>` : phrase;
}).join('');

function switcher(track) {
  return `<div class="lc-track" role="group" aria-label="教室設備">
    <button data-track="screen" aria-pressed="${track==='screen'}">${icon('chart')}大螢幕</button>
    <button data-track="board" aria-pressed="${track==='board'}">${icon('grid')}只有黑板</button>
  </div>`;
}

const printButton = () => button('print', '列印帶課單<span>含教師解答</span>', 'print','lc-print');

export function lobby(state, saved) {
  const {count, lesson, track, options} = state;
  const {lessons, plans} = programFor(count);
  const resume = saved ? `<a class="lc-resume" href="${liveLink(saved)}">${icon('restart')}繼續第 ${saved.lesson.number} 堂 · 第 ${saved.index+1} 段 ${icon('right')}</a>` : '';
  return `<div class="lc-setup">
    <header class="lc-head">
      <a href="#home" class="lc-back">${icon('left')}回教師入口</a>
      ${resume}
    </header>
    <div class="lc-pick">
      <section>
        <div class="lc-kicker">棋盤探險隊</div>
        <h1 tabindex="-1">一鍵上課</h1>
        <p class="lc-program"><span>${planLabel({count, duration:options.duration})}</span><a href="#welcome" class="lc-back">更換班型${icon('right')}</a></p>
        <div class="lc-lessons" role="group" aria-label="選擇堂次">${lessons.map(l =>
          `<button data-class-no="${l.number}" aria-pressed="${l.number===lesson.number}">
            ${piece(lessonArt(count,l.number))}<span><small>第 ${num(l.number)} 堂</small><strong>${l.title}</strong></span>
          </button>`).join('')}
        </div>
      </section>
      <section class="lc-settings" aria-label="開課設定">
        <div class="lc-selected"><strong>${lessonName(lesson)}</strong><a href="#lesson-${lesson.number}">備課包 ${icon('right')}</a></div>
        <p>${plans[lesson.number].goal}</p>
        ${switcher(track)}
        <p class="lc-advice">${track==='screen' ? '全班一起看大字提問，直接在棋盤上試走。' : '老師看口令，學生用實體棋。先印帶課單，沒網路也能教。'}</p>
        <div class="lc-conditions">
          ${field('duration','課長',options.duration,[{id:60,label:'60 分鐘'},{id:90,label:'90 分鐘'}])}
          ${field('audience','年級',options.audience,gradeBands.map(g=>({...g,label:g.label.split('（')[0]})))}
          ${field('size','人數',options.size,classSizes)}
        </div>
        <a href="${liveLink(state)}" class="lc-btn lc-gold lc-start">${icon('play')}開始上課 ${icon('arrow')}</a>
        ${printButton()}
      </section>
    </div>
  </div>`;
}

function pageStrip(state, row) {
  const pages = activityPages(row,state.track);
  if (pages.length < 2) return '';
  return `<div class="lc-pages" role="group" aria-label="本段題目">${pages.map(p=>{
    const label = ({welcome:'老師與班規',intro1:'聊聊棋',intro2:'象棋',intro3:'怎麼贏',intro4:'猜棋局',handout:'領棋具'})[p]
      ?? (p.startsWith('story') ? '故事投票' : p);
    return `<button data-page="${p}" aria-pressed="${state.page===p}">${label}</button>`;
  }).join('')}</div>`;
}

function opener(page, revealed, diagram) {
  const index = Number(page.at(-1)) - 1;
  const prompt = prompts[index];
  const compare = index === 3;
  return {
    question:prompt.title,
    task: `<p class="lc-en" lang="en">${prompt.question}</p><p>${prompt.direction}</p>`,
    picture:compare ? `<div class="lc-pair">${comparePositions.map(p=>`<figure aria-label="${p.pieces}">${diagram(p)}<figcaption>${p.label}</figcaption></figure>`).join('')}</div>` : painting([11,0,9][index]),
    answer:revealed ? prompt.answer : '',
  };
}

const painting = slot => `<div class="lc-painting">${piece(slot)}</div>`;

function story(page, revealed, guess) {
  const id = Number(page.slice(5));
  const quiz = quizFor(chessStories.find(s=>s.id===id));
  const choices = quiz.options.map((line,i)=>`<button data-guess="${i}"><b>${letters[i]}</b>${line}</button>`).join('');
  return {
    question:quiz.prompt,
    task:`<div class="lc-vote">${choices}</div>`,
    picture:painting(id===19 ? 4 : 8),
    answer: revealed ? `<b>${guess!=null && guess!==quiz.correct ? '猜了 '+letters[guess]+'　' : ''}答案 ${letters[quiz.correct]} · ${quiz.options[quiz.correct]}</b><p>${quiz.explanation}</p>` : '',
  };
}

function openingBoard(state, row) {
  const { page } = state;
  const greeting = page === 'welcome';
  const prompt = page.startsWith('intro') ? prompts[Number(page.at(-1))-1] : null;
  const topic = greeting ? '老師的自我介紹' : prompt?.title ?? '發棋具';
  const cue = greeting ? '寫下稱呼和班規。請玩過棋的孩子舉手。'
    : prompt?.teacher ?? '每組領一副棋。請一人攤開棋盤，另一人找出一枚白車。其餘棋子等老師點名再拿。';
  const ready = greeting ? '孩子能舉手發言，就開始猜題。'
    : prompt ? (page === 'intro4' ? '聽完孩子的理由，才請各組領棋具。' : '聽一個答案，就繼續下一題。') : row.advance;
  return `<div class="lc-script lc-first-coach">
    <div class="lc-kicker">黑板口令</div>
    <h1 tabindex="-1">${topic}</h1>
    <p>${cue}</p>
    ${greeting ? `<section><h2>班規</h2>${ruleList()}</section>` : ''}
    <section><h2>換段時機</h2><p>${ready}</p></section>
    ${pageStrip(state,row)}
  </div>
  <div class="lc-reference"><div class="lc-slate">
    ${prompt ? `<h2>${page === 'intro4' ? '老師擺棋' : prompt.question}</h2>
      <p>${page === 'intro4' ? row.cue.physical : prompt.direction}</p><hr>
      <h2>教師解答</h2>${page === 'intro4' ? `<p>${row.cue.note}</p>` : prompt.answer}`
      : `<h2>${greeting ? '先把棋盒留在老師這裡' : '領好後，指給同桌看'}</h2>
        <p>${greeting ? '只用示範盤猜題。猜完再請每組派一人領棋具。' : '哪一格是右下角的淺色格？白車能沿哪條直線走？'}</p>
        <hr><h2>接下來的教材</h2><p>獨立作答需要記錄時再發紙筆。清點收棋後再發回家講義。</p>`}
  </div></div>`;
}

function blackboard(state, row, puzzle) {
  const { cue, advance } = row;
  return `<div class="lc-script">
    <div class="lc-kicker">黑板提問</div><h1 tabindex="-1">${heading(cue.prompt)}</h1>
    ${state.lesson.number===state.count ? '' : `<p>${cue.task}</p>`}
    <section><h2>帶活動</h2><p>${cue.physical}</p></section>
    <section><h2>換段時機</h2><p>${advance}</p></section>
    ${button('notes','教師提示與答案','hint')}
  </div>
  <div class="lc-reference">
    ${puzzle ?
      `<div class="lc-paper-grid">${staticBoard(state.page)}</div>
      <section><h2>${state.page}　擺棋圖</h2><p>${setupText(state.page)}</p></section>
      ${pageStrip(state,row)}` :
      `<div class="lc-slate">
        ${icon('book')}<h2>${row.title.startsWith('休息') ? '休息提醒' : '帶課提示'}</h2><p>${cue.note}</p>
        <hr><h2>這一班怎麼帶</h2><p>${programFor(state.count).lessonTiming[state.lesson.number].grade[state.options.audience]}</p>
      </div>`}
  </div>`;
}

export function stage(state, diagram) {
  const { lesson, rows, index, page, revealed, guess, track } = state;
  const row = rows[index];
  const puzzle = exercise(page);
  if (row.title === openingTitle) {
    if (track === 'board') return openingBoard(state,row);
    if (page === 'welcome' || page === 'handout') {
      return `<div class="lc-prompt lc-first">${page === 'welcome' ? welcomeSlide(true) : handoutSlide(true)}${pageStrip(state,row)}</div>`;
    }
  }
  if (track==='board') {
    const id = puzzle?.id || row.cue.ids[0];
    return blackboard({...state,page:id},row,exercise(id));
  }
  const isStory = page.startsWith('story');
  const isIntro = page.startsWith('intro');
  const info = isIntro ? opener(page,revealed,diagram) : isStory ? story(page,revealed,guess) : {
    question:row.cue.prompt, task:`<p>${row.cue.task}</p>`,
    picture:puzzle ? '<div class="lc-board" data-live-board></div>' :
      painting(row.title.startsWith('休息') ? 7 : index===rows.length-1 ? 10 : lessonArt(state.count,lesson.number)),
    answer:revealed ? puzzle ? `<b>${solution(puzzle)}</b><p>${puzzle.explain || ''}</p>` : row.cue.note : '',
  };
  const title = isStory ? '故事投票' : isIntro ? '雙語破冰' : puzzle ? `${page}　${puzzle.title}` : row.title;
  return `<div class="lc-prompt">
      <div class="lc-kicker">${title}</div>
      <h1 tabindex="-1">${heading(info.question)}</h1>
      ${!revealed ? info.task : ''}
      ${info.answer ? `<div class="lc-answer" role="status">${info.answer}</div>` : ''}
      ${pageStrip(state,row)}
      <div class="lc-actions">
        ${page==='8A' || row.title.startsWith('休息') ? '' :
          button('reveal',revealed ? '收起解答' : '揭曉解答', 'eye','lc-reveal')}
        ${puzzle && page!=='8A' ? button('realm','魔法 3D','cube') : ''}
        ${puzzle && !['4B','4C','8A'].includes(page) ? button('heat','攻防熱點','heat') : ''}
      </div>
    </div>
    <div class="lc-visual">${info.picture}</div>`;
}

export function navigation(state) {
  const back = destination(state,-1);
  const next = destination(state,1);
  const forward = state.page === 'welcome' ? '開始聊棋' : next?.page === 'handout' ? '發棋具'
    : state.page === 'handout' ? '開始走車' : next?.sameStage ? '下一題' : '下一段';
  return `<button class="lc-btn" data-run="prev" ${!back?'disabled':''}>${icon('left')}${back?.page === 'welcome' ? '回開場' : back?.page === 'handout' ? '領棋具' : back?.sameStage?'上一題':'上一段'}</button>
    ${button('next',!next ? '完成課堂 '+icon('flag') : forward+' '+icon('right'),'','lc-gold')}`;
}

export function shell(state, full, allowFull) {
  const {lesson, track, rows, index} = state;
  const row = rows[index];
  return `<div class="lc-session" data-equipment="${track}">
    <header class="lc-head">
      <div class="lc-course"><a href="#live/${lesson.number}" class="lc-back">${icon('left')}選課</a><strong>${lessonName(lesson)}</strong></div>
      ${switcher(track)}
      <div class="lc-tools">
        ${button('outline','課堂流程','book')}
        ${allowFull ? `<button class="lc-btn" data-run="full" aria-label="${full?'離開全螢幕':'全螢幕'}">${icon(full?'shrink':'expand')}</button>` : ''}
      </div>
    </header>
    <nav class="lc-progress" aria-label="切換段落">${rows.map((r,i)=>`<button data-step="${i}" title="${r.title} · ${r.minutes} 分" aria-label="第 ${i+1} 段 ${r.title}" ${i===index ? 'aria-current="step"' : ''} class="${i<index ? 'lc-past' : ''}"></button>`).join('')}</nav>
    <div class="lc-stage"></div>
    <footer class="lc-foot">
      <div class="lc-now"><small>第 ${index+1} / ${rows.length} 段<span>　·　${row.from}–${row.end} 分</span></small><strong>${row.title === openingTitle ? `<span data-opening-part>${openingPart(state.page,row.minutes)}</span>` : row.title}</strong></div>
      <div class="lc-controls">
        <button class="lc-btn lc-clock" data-run="clock" title="按一下開始或暫停倒數"><span data-clock-icon></span><span data-clock-value></span></button>
        <button class="lc-btn" data-run="reset" aria-label="重設本段倒數" title="重設本段倒數">${icon('restart')}</button>
        ${track==='screen' ? button('notes','帶課提示','hint') : printButton()}
      </div>
      <div class="lc-nav">${navigation(state)}</div>
    </footer>
    <dialog class="lc-modal" aria-labelledby="lc-modal-name"></dialog>
  </div>`;
}

export function panel(state, key) {
  const { lesson, options, rows, index, page } = state;
  const plan = {count:state.count,duration:options.duration};
  const {plans, activityGuides, lessonTiming} = programFor(state.count);
  const { number } = lesson;
  const row = rows[index];
  const group = classSizes.find(c=>c.id===options.size);
  const title = {
    outline:lessonName(lesson), notes:'帶課提示', realm:'魔法 3D', heat:'攻防熱點', finish:'今天學會了什麼？',
  }[key];
  const media = key==='realm'||key==='heat';
  let body;
  if (media) {
    const src = key==='heat' ? 'view=flat&coverage=heat' : 'fx=1';
    body = `<iframe title="${title}" src="./3d/?plan=${planId(plan)}&${src}&live=1#${page}"></iframe>`;
  } else if (key==='outline') {
    body = `<p>${planLabel(plan)} · ${gradeBands.find(g=>g.id===options.audience).label} · ${group.label}</p>
      <div class="lc-jump">${rows.map((r,i)=>`<button data-step="${i}" ${i===index?'aria-current="step"':''}>
        <b>${num(i+1)}</b>${r.title}<span>${r.from}–${r.end} 分</span>${icon('right')}</button>`).join('')}</div>
      <p>按 ← → 依序換題、換段。點時間開始或暫停倒數，時間到時由老師決定何時換段。</p>
      ${printButton()}`;
  } else if (key==='notes') {
    const guide = activityGuides[number];
    body = `${row.title === openingTitle ? `<h3>開場順序</h3><p>${openingSchedule(row.minutes)}</p>
      <p>名字可以留白。請玩過棋的孩子舉手，練習第一條班規。課前分好棋具，猜完才請每組派一人領。先拿棋盤和一枚白車，其他棋子聽到名字才拿。</p>
      <p>獨立作答時視需要發紙筆，清點收棋後再發回家講義。</p>` : ''}
      <h3>怎麼帶</h3><p>${row.cue.physical}</p>
      <h3>換段時機</h3><p>${row.advance}</p>
      <details><summary>看教師解答</summary>
        <p>${row.cue.note}</p>${row.cue.ids.map(id => {
          const q = exercise(id);
          return q.answer ? `<p><b>${id}　${solution(q)}</b>　${q.explain||''}</p>` : '';
        }).join('')}</details>
      <details><summary>教具與分組</summary><p>${guide.materials.filter(m=>!m.includes('投影')).join('、')}</p><p>${group.setup}</p><p>${lessonTiming[number].grade[options.audience]}</p></details>
      <p class="lc-notice">共用螢幕時，全班都看得到這裡的內容。</p>`;
  } else {
    body = `<h3>${lessonName(lesson)}</h3><p>${plans[number].goal}</p>
      <p>${number===state.count ? '兩人能自己擺棋、輪流合法走子、遇將救王嗎？請每人分辨一次將死和逼和，再回到剛才的一手，說說理由，換一種走法試試。' : '請每個人示範一手，說說為什麼這樣走，再和同學一起清點棋子。'}</p>
      <div class="lc-actions">${button('close','回到課堂','left')}${button('finish','結束並回選課','flag','lc-gold')}</div>`;
  }
  return `<div class="lc-dialog-head"><h2 id="lc-modal-name">${title}${media ? ' · '+page+' 起始局面' : ''}</h2>
    ${button('close',media?'回到課堂':'關閉',media?'left':'close')}</div><div class="lc-inside">${body}</div>`;
}
