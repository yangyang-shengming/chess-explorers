import { course } from './course-data.js';
import { plans } from './plans.js?v=night-1';
import { activityGuides } from './activity-guide.js?v=night-1';
import { lessonTiming, gradeBands } from './timing.js?v=night-1';
import { classSizes } from './planner.js?v=night-1';
import { icon } from './3d/icons.js?v=realm-4';
import { labelled, prompts, startBoard } from './opening.js?v=night-1';
import { quizFor, letters } from './story-quiz.js?v=spell-1';
import { chessStories } from '../chess-stories.js?v=history-1';
import { activityPages, liveLink, destination, sceneAt } from './live-model.js?v=night-1';
import { staticBoard, staticScene } from './live-board.js?v=night-1';
import { checks } from './record.js?v=night-1';
import { askFor, liveTitles, pageReply } from './live-scenes.js?v=night-1';
import { setupText } from './live-print.js?v=night-1';
import { sayFor } from './live-say.js?v=night-1';
import { recaps } from '../lesson-recap.js?v=night-1';
import { parentMessage } from './parent-message.js?v=night-1';

const panels = [null, 1, 8, 2, 5, 6, 12, 4, 10];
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
// 大標題換行時，這些詞不拆開。
const together = /你選|發現|自己人|往哪裡走、|往哪裡吃|三種|管住|通過|能同時攻擊|有效/g;
const heading = title => title.split('，').map((part,i,parts) => {
  const phrase = part + (i<parts.length-1 ? '，' : '');
  return phrase.length<=9 ? `<span class="lc-phrase">${phrase}</span>` : phrase.replace(together,'<span class="lc-word">$&</span>');
}).join('');

function switcher(track) {
  return `<div class="lc-track" role="group" aria-label="教室設備">
    <button data-track="screen" aria-pressed="${track==='screen'}">${icon('chart')}大螢幕</button>
    <button data-track="board" aria-pressed="${track==='board'}">${icon('grid')}只有黑板</button>
  </div>`;
}

const printButton = () => button('print', '列印帶課單<span>含教師解答</span>', 'print','lc-print');

// 剛上完課：訊息直接放在眼前，不用回備課包找。
const safe = value => String(value).replace(/[&<>"]/g, mark => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[mark]);
export const afterClass = (lesson, page, note = '') => `<section class="lc-after">
      <h2 tabindex="-1">第 ${lesson.number} 堂上完了，辛苦了！</h2>
      <p>趁還記得，傳給家長。加一句今天看到的好棋，家長會更有感覺。傳到群組時，不寫個別孩子的名字。</p>
      <textarea id="parent-message" rows="10" aria-label="傳給家長的訊息">${parentMessage(lesson, page)}</textarea>
      <div><button type="button" class="lc-btn lc-gold" data-copy-message>複製訊息</button><span role="status"></span></div>
      <h3>記下誰會了</h3>
      <p>今天看一件事：<strong>${checks[lesson.number]}</strong>。自己做得到畫 ○，提醒後做得到畫 △。<a href="./record.html" target="_blank" rel="noopener">印全班學習紀錄</a></p>
      <h3>給下次的自己</h3>
      <p>寫一句就好：哪一段要多留時間？哪句話孩子最有反應？下次開這一堂就看得到。</p>
      <textarea class="lc-note" data-class-note rows="2" aria-label="給下次的自己" placeholder="例如：馬的走法先在地上跳兩次">${safe(note)}</textarea>
    </section>`;

// 投影片裡的題號老師還看不懂，這裡只列要拿到教室的東西。
const bring = lesson => activityGuides[lesson.number].materials.filter(item => !/\d[A-Z]|投影/.test(item)).join('、');

export function lobby(state, saved, finished = '', note = '') {
  const {lesson, track, options} = state;
  const resume = saved ? `<a class="lc-resume" href="${liveLink(saved)}">${icon('restart')}繼續第 ${saved.lesson.number} 堂 · 第 ${saved.index+1} 段 ${icon('right')}</a>` : '';
  return `<div class="lc-setup">
    <header class="lc-head">
      <a href="#home" class="lc-back">${icon('left')}回教師入口</a>
      ${resume}
    </header>
    ${finished}
    <div class="lc-pick">
      <section>
        <div class="lc-kicker">棋盤探險隊</div>
        <h1 tabindex="-1">一鍵上課</h1>
        <p>今天要帶哪一堂？</p>
        <div class="lc-lessons" role="group" aria-label="選擇堂次">${course.lessons.map(l =>
          `<button data-class-no="${l.number}" aria-pressed="${l.number===lesson.number}">
            ${piece(panels[l.number])}<span><small>第 ${num(l.number)} 堂</small><strong>${l.title}</strong></span>
          </button>`).join('')}
        </div>
      </section>
      <section class="lc-settings" aria-label="開課設定">
        <div class="lc-selected"><strong>${lessonName(lesson)}</strong><a href="#lesson-${lesson.number}">備課包 ${icon('right')}</a></div>
        <p>${plans[lesson.number].goal}</p>
        ${note.trim() && !finished ? `<p class="lc-last"><b>上次你寫下</b>${safe(note.trim())}</p>` : ''}
        ${switcher(track)}
        <p class="lc-advice">${track==='screen' ? '<b>這一頁投影給全班看。</b>換段可以用簡報筆。老師要唸的話，印帶課單放在手邊，或用手機開「只有黑板」。' : '<b>這一頁給老師自己看。</b>學生用實體棋。先印帶課單，沒網路也能教。'}</p>
        <p class="lc-bring"><b>先準備</b>${bring(lesson)}。卡片和標記片<a href="./props.html">在這裡印</a></p>
        <div class="lc-conditions">
          ${field('duration','課長',options.duration,[{id:60,label:'60 分鐘'},{id:90,label:'90 分鐘'}])}
          ${field('audience','年級',options.audience,gradeBands.map(g=>({...g,label:g.label.split('（')[0]})))}
          ${field('size','人數',options.size,classSizes)}
        </div>
        <a class="lc-first" href="#lesson-${lesson.number}">${icon('book')}<span><strong>第一次教這堂？</strong>先看五分鐘重點。上課時，每一段都有照著唸的稿子。</span>${icon('right')}</a>
        <a href="${liveLink(state)}" class="lc-btn lc-gold lc-start">${icon('play')}開始上課 ${icon('arrow')}</a>
        ${printButton()}
      </section>
    </div>
  </div>`;
}

function pageStrip(state, row) {
  const pages = activityPages(row,state.track);
  if (pages.length < 2) return '';
  return `<div class="lc-pages" role="group" aria-label="本段題目">${pages.map((p,i)=>{
    const label = p.startsWith('intro') ? ['聊聊棋','象棋','怎麼贏','找國王','找座標'][i] : p.startsWith('story') ? '故事投票' : sceneAt(row,p)?.label ?? p;
    return `<button data-page="${p}" aria-pressed="${state.page===p}">${label}</button>`;
  }).join('')}</div>`;
}

function opener(page, revealed, diagram) {
  const index = Number(page.at(-1)) - 1;
  const prompt = prompts[index];
  return {
    question:prompt.title,
    task: `<p class="lc-en" lang="en">${prompt.question}</p><p>${prompt.direction}</p>`,
    picture:index > 2 ? `<figure class="lc-kings" aria-label="開局的棋盤">${labelled(diagram(revealed ? {...startBoard,...(index === 3 ? {from:'e1',to:'e8'} : {from:'d6'})} : startBoard))}</figure>` : painting([11,0,9][index]),
    answer:revealed ? prompt.answer : '',
    reveal:prompt.reveal,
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

// 每一段都有稿子：先唸第一句，孩子答完再唸第二句。
function script(number, title) {
  const say = sayFor(number,title);
  if (!say) return '';
  return `<h3>照著唸就好</h3><p class="lc-say">${say.start}</p>${say.after ? `<p class="lc-say"><small>${say.opening ? '等孩子回答，再說' : '對完答案，再說'}</small>${say.after}</p>` : ''}`;
}

function blackboard(state, row, puzzle, scene) {
  const { cue, advance } = row;
  return `<div class="lc-script">
    <div class="lc-kicker">黑板提問</div><h1 tabindex="-1">${heading(cue.prompt)}</h1>
    <section><h2>照著唸</h2><p>${sayFor(state.lesson.number,row.title)?.start ?? cue.prompt}</p></section>
    <section><h2>帶活動</h2><p>${cue.physical}</p></section>
    <section><h2>換段時機</h2><p>${advance}</p></section>
    ${button('notes','教師提示與答案','hint')}
  </div>
  <div class="lc-reference">
    ${puzzle ?
      `<div class="lc-paper-grid">${staticBoard(state.page)}</div>
      <section><h2>${state.page}　擺棋圖</h2><p>${setupText(state.page)}</p></section>
      ${pageStrip(state,row)}` : scene ?
      `<div class="lc-paper-grid">${staticScene(scene)}</div>
      <section><h2>${scene.label}　擺棋圖</h2></section>
      ${pageStrip(state,row)}` :
      `<div class="lc-slate">
        ${icon('book')}<h2>${row.title.startsWith('休息') ? '休息提醒' : '帶課提示'}</h2><p>${cue.note}</p>
        <hr><h2>這一班怎麼帶</h2><p>${lessonTiming[state.lesson.number].grade[state.options.audience]}</p>
      </div>`}
  </div>`;
}

export function stage(state, diagram) {
  const { lesson, rows, index, page, revealed, guess, track } = state;
  const row = rows[index];
  const puzzle = exercise(page);
  const scene = sceneAt(row,page);
  if (track==='board') {
    if (scene) return blackboard(state,row,null,scene);
    const id = puzzle?.id || row.cue.ids[0];
    return blackboard({...state,page:id},row,exercise(id));
  }
  const reply = pageReply(lesson.number,row.title,page) || row.cue.reply;
  const isStory = page.startsWith('story');
  const isIntro = page.startsWith('intro');
  const info = isIntro ? opener(page,revealed,diagram) : isStory ? story(page,revealed,guess) : {
    question:row.cue.prompt, task:`<p>${askFor(lesson.number,row.title,page) || row.cue.task}</p>`,
    picture:puzzle || scene ? '<div class="lc-board" data-live-board></div>' :
      painting(row.title.startsWith('休息') ? 7 : index===rows.length-1 ? 10 : panels[lesson.number]),
    answer:revealed ? puzzle ? `${reply ? `<b>${reply}</b><p>${page}：${solution(puzzle)}</p>` : `<b>${solution(puzzle)}</b>`}<p>${puzzle.explain || ''}</p>`
      : scene ? `<b>${scene.answer}</b>` : `<b>${row.cue.reply}</b>` : '',
  };
  const title = isStory ? '故事投票' : isIntro ? '雙語破冰' : puzzle ? `${page}　${liveTitles[page] ?? puzzle.title}` : scene ? scene.label : row.title;
  return `<div class="lc-prompt">
      <div class="lc-kicker">${title}</div>
      <h1 tabindex="-1">${heading(info.question)}</h1>
      ${!revealed ? info.task : ''}
      ${info.answer ? `<div class="lc-answer" role="status">${info.answer}</div>` : ''}
      ${pageStrip(state,row)}
      <div class="lc-actions">
        ${page==='8A' || (page==='task' && !row.cue.reply) ? '' :
          button('reveal',revealed ? info.reveal ? '收起' : '收起解答' : info.reveal || '揭曉解答', 'eye','lc-reveal')}
        ${puzzle && page!=='8A' ? button('realm','魔法 3D','cube') : ''}
        ${puzzle && !['4B','4C','8A'].includes(page) ? button('heat','攻防熱點','heat') : ''}
      </div>
    </div>
    <div class="lc-visual">${info.picture}</div>`;
}

export function navigation(state) {
  const back = destination(state,-1);
  const next = destination(state,1);
  return `<button class="lc-btn" data-run="prev" ${!back?'disabled':''}>${icon('left')}${back?.sameStage?'上一題':'上一段'}</button>
    ${button('next',!next ? '完成課堂 '+icon('flag') : (next.sameStage?'下一題 ':'下一段 ')+icon('right'),'','lc-gold')}`;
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
      <div class="lc-now"><small>第 ${index+1} / ${rows.length} 段<span>　·　${row.from}–${row.end} 分</span></small><strong>${row.title}</strong></div>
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
  const { lesson, options, rows, index, page, track } = state;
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
    body = `<iframe title="${title}" src="./3d/?${src}&live=1#${page}"></iframe>`;
  } else if (key==='outline') {
    body = `<p>${options.duration} 分鐘 · ${gradeBands.find(g=>g.id===options.audience).label} · ${group.label}</p>
      <div class="lc-jump">${rows.map((r,i)=>`<button data-step="${i}" ${i===index?'aria-current="step"':''}>
        <b>${num(i+1)}</b>${r.title}<span>${r.from}–${r.end} 分</span>${icon('right')}</button>`).join('')}</div>
      <p>按 ← → 依序換題、換段。進到一段就開始倒數，點時間可以暫停；回到上過的段落，會接著剩下的時間。時間到時由老師決定何時換段。</p>
      ${printButton()}`;
  } else if (key==='notes') {
    const guide = activityGuides[number];
    body = `${script(number,row.title)}<h3>怎麼帶</h3>${track==='screen' && row.cue.screen ? `<p>大螢幕：${row.cue.screen}</p><p>桌上的棋：${row.cue.physical}</p>` : `<p>${row.cue.physical}</p>`}
      <h3>換段時機</h3><p>${row.advance}</p>
      <details><summary>看教師解答</summary>
        <p>${row.cue.note}</p>${row.cue.ids.map(id => {
          const q = exercise(id);
          return q.answer ? `<p><b>${id}　${solution(q)}</b>　${q.explain||''}</p>` : '';
        }).join('')}</details>
      <details><summary>教具與分組</summary><p>${guide.materials.filter(m=>!m.includes('投影')).join('、')}</p><p>${group.setup}</p><p>${lessonTiming[number].grade[options.audience]}</p></details>
      <p class="lc-notice">共用螢幕時，全班都看得到這裡的內容。</p>`;
  } else {
    body = `<h3>全班一起答</h3><p class="lc-dare">${recaps[number].dare[0]}</p>
      <details><summary>看答案</summary><p>${recaps[number].dare[1]}</p></details>
      <p>請每個人示範一手，說說為什麼這樣走，再和同學一起清點棋子。</p>
      <div class="lc-actions">${button('close','回到課堂','left')}${button('finish','結束並回選課','flag','lc-gold')}</div>`;
  }
  return `<div class="lc-dialog-head"><h2 id="lc-modal-name">${title}${media ? ' · '+page+' 起始局面' : ''}</h2>
    ${button('close',media?'回到課堂':'關閉',media?'left':'close')}</div><div class="lc-inside">${body}</div>`;
}
