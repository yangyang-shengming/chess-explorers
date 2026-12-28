import { openingPart } from './welcome-slide.js?v=welcome-1';
import { icon } from './3d/icons.js?v=realm-4';
import { guessIndex } from './story-quiz.js?v=spell-1';
import { planId } from './track.js?v=tracks-1';
import { activityPages, countdown, destination, liveLink, livePlan } from './live-model.js?v=welcome-1';
import { lobby, panel, shell, stage, navigation } from './live-view.js?v=perf-1';
import { mountLiveBoard } from './live-board.js?v=perf-1';
import { printPack } from './live-print.js?v=welcome-1';

const recent = 'chess-explorers:live-resume:v1';
const room = 'chess-explorers:live-room:v1';
function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function save(key,value) {
  try {
    if (value) localStorage.setItem(key,value);
    else localStorage.removeItem(key);
  } catch { /* Printing and navigation work without storage. */ }
}

const resumeKey = (count, duration) => `${recent}:${planId({count,duration})}`;

// A bookmark from before the four schedules belonged to the eight-lesson
// course. Keep it available only for its original duration.
function resumePlan(count, options) {
  const hash = read(resumeKey(count, options.duration)) ?? (count === 8 ? read(recent) : null);
  if (!hash) return null;
  const saved = livePlan(hash, options, 'screen', count);
  return saved.active && saved.options.duration === options.duration ? saved : null;
}

export function startLive(app, timing, saveTiming, diagram, count = 8) {
  let saved = resumePlan(count, timing);
  const initial = location.hash === '#live' && saved ? '#live/'+saved.lesson.number : location.hash;
  let state = livePlan(initial,timing,read(room),count);
  const events = new AbortController();
  const session = {};
  const $ = selector => app.querySelector(selector);
  const on = (target,name,fn) => target.addEventListener(name,fn,{signal:events.signal});
  const row = () => state.rows[state.index];
  let clock;
  let tick;
  let projected;
  const root = document.createElement('div');
  root.className = 'live-room';
  app.replaceChildren(root);
  document.body.classList.add('is-live');
  document.querySelector('meta[name="theme-color"]').content = '#0b1631';

  // The handout can contain hundreds of diagram elements. Only build them
  // for the print button, browser print (Ctrl+P), or print-media preview.
  const printMedia = window.matchMedia('print');
  function ensurePaper() {
    if (!$('.live-print')) app.insertAdjacentHTML('beforeend',printPack(state));
  }
  function invalidatePaper() {
    $('.live-print')?.remove();
    if (printMedia.matches) ensurePaper();
  }
  on(window,'beforeprint',ensurePaper);
  on(printMedia,'change',() => { if (printMedia.matches) ensurePaper(); });

  function remember() {
    const url = liveLink(state);
    history.replaceState(null,'',url);
    save(resumeKey(count,state.options.duration),url);
  }

  function refreshClock() {
    const secs = clock.remaining();
    const minutes = String(Math.floor(secs/60)).padStart(2,'0');
    const face = secs ? minutes+':'+String(secs%60).padStart(2,'0') : '時間到';
    const el = $('.lc-clock');
    const value = $('[data-clock-value]');
    if (value.textContent!==face) value.textContent=face;
    const action = clock.running ? '暫停' : secs ? '開始' : '重新開始';
    if (el.dataset.status!==action) {
      el.dataset.status=action;
      el.setAttribute('aria-label',action+'本段倒數');
      $('[data-clock-icon]').innerHTML=clock.running ? 'Ⅱ' : icon('play');
    }
    el.classList.toggle('lc-expired',!secs);
    if (!clock.running) clearInterval(tick);
  }

  function openPanel(key) {
    const dialog = $('.lc-modal');
    dialog.dataset.panel=key;
    dialog.innerHTML=panel(state,key);
    dialog.showModal();
    dialog.scrollTop=0;
    dialog.onclose=()=>dialog.replaceChildren();
  }

  function focusPrompt() {
    $('h1')?.focus({preventScroll:true});
    window.scrollTo(0,0);
  }

  function renderStage(restore) {
    const area = $('.lc-stage');
    if (restore && state.track==='screen' && projected) {
      area.replaceWith(projected);
      projected=null;
    } else {
      area.innerHTML=stage(state,diagram);
      const name = $('[data-intro-name]');
      if (name) name.value = session.teacherName ?? '';
      const board = $('[data-live-board]');
      if (board) mountLiveBoard(board,state.page,state.revealed,session);
    }
    const part = $('[data-opening-part]');
    if (part) part.textContent = openingPart(state.page,row().minutes);
    remember();
  }

  function renderSession(restore=false) {
    root.innerHTML=shell(state,!!document.fullscreenElement,document.fullscreenEnabled);
    renderStage(restore);
    refreshClock();
    focusPrompt();
  }

  function go(index,page=state.page) {
    if (!state.rows[index]) return;
    clearInterval(tick);
    projected=null;
    state.page=page;
    state.index=index;
    clock=countdown(row().minutes);
    state.revealed=false;
    state.guess=null;
    renderSession();
  }

  function setup(selector) {
    root.innerHTML=lobby(state,saved);
    if (selector) $(selector)?.focus({preventScroll:true});
    else focusPrompt();
  }

  function switchTrack(track) {
    if (state.track===track) return;
    save(room,track);
    state.track=track;
    if (state.active) {
      // Preserve a tentative move when the projector goes out mid-exercise.
      if (track==='board' && !state.revealed) projected=$('.lc-stage');
      state.revealed=false;
      state.guess=null;
      renderSession(true);
    } else {
      setup(`[data-track="${track}"]`);
    }
  }

  function choosePage(page) {
    if (state.page===page || !activityPages(row()).includes(page)) return;
    projected=null;
    state.page=page;
    state.revealed=false;
    state.guess=null;
    renderStage();
    $('.lc-nav').innerHTML=navigation(state);
    focusPrompt();
  }

  function advance(delta) {
    const dest=destination(state,delta);
    if (!dest) {
      if (delta>0) openPanel('finish');
    } else if (dest.sameStage) choosePage(dest.page);
    else go(dest.index,dest.page);
  }

  function reveal(guess=null) {
    state.revealed=guess!==null || !state.revealed;
    state.guess=guess;
    renderStage();
    $('[data-run="reveal"]')?.focus({preventScroll:true});
  }

  async function fullScreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      const ctrl=$('[data-run="full"]');
      if (ctrl) ctrl.textContent='請按 F11';
    }
  }

  const actions = {
    next:()=>advance(1),
    prev:()=>advance(-1),
    clock:()=>{
      clock.toggle();
      clearInterval(tick);
      if (clock.running) tick=setInterval(refreshClock,250);
      refreshClock();
    },
    reset:()=>{clock.reset();refreshClock();},
    reveal:()=>reveal(),
    print:()=>{
      $('.lc-modal')?.close();
      ensurePaper();
      window.print();
    },
    full:fullScreen,
    close:()=>$('.lc-modal').close(),
    finish:()=>{
      save(resumeKey(count,state.options.duration),null);
      const legacy = count === 8 && read(recent);
      if (legacy && livePlan(legacy).options.duration === state.options.duration) save(recent,null);
      location.hash='live/'+state.lesson.number;
    },
  };

  // A teacher's nickname is for this live session only, never part of a URL or stored on a shared PC.
  on(root,'input',event=>{
    if (event.target.matches('[data-intro-name]')) session.teacherName=event.target.value;
  });

  on(root,'change',event=>{
    const key=event.target.dataset.classSetting;
    if (!key) return;
    const options={...state.options,[key]:key==='duration'?Number(event.target.value):event.target.value};
    state=livePlan('#live/'+state.lesson.number,options,state.track,count);
    saveTiming(options);
    if (key==='duration') {
      saved=resumePlan(count,options);
      setup('[data-class-setting="duration"]');
    } else $('.lc-start').href=liveLink(state);
    invalidatePaper();
  });

  on(root,'click',event=>{
    const ctrl=event.target.closest('button');
    if (!ctrl || ctrl.disabled) return;
    const {run,step,page,guess,track,classNo}=ctrl.dataset;
    if (classNo) {
      state=livePlan('#live/'+classNo,state.options,state.track,count);
      history.replaceState(null,'','#live/'+classNo);
      setup(`[data-class-no="${classNo}"]`);
      invalidatePaper();
    } else if (track) switchTrack(track);
    else if (step!==undefined) {
      $('.lc-modal').close();
      if (+step!==state.index) go(+step,activityPages(state.rows[+step],state.track)[0]);
    } else if (page) choosePage(page);
    else if (guess!==undefined) reveal(+guess);
    else if (run) {
      if (actions[run]) actions[run]();
      else openPanel(run);
    }
  });

  if (state.active) {
    saveTiming(state.options);
    save(room,state.track);
    go(state.index);
    on(document,'keydown',event=>{
      if (event.defaultPrevented || event.repeat || event.ctrlKey || event.altKey || event.metaKey
        || event.target.closest('input,select,textarea,[data-live-board]') || $('.lc-modal').open) return;
      if (state.track==='screen' && state.page.startsWith('story') && guessIndex(event.key)>=0) {
        reveal(guessIndex(event.key));
      } else if (['ArrowRight','ArrowLeft'].includes(event.key)) {
        event.preventDefault();
        actions[event.key==='ArrowRight'?'next':'prev']();
      }
    });
    on(document,'fullscreenchange',()=>{
      const btn=$('[data-run="full"]');
      if (!btn) return;
      const full=!!document.fullscreenElement;
      btn.setAttribute('aria-label',full?'離開全螢幕':'全螢幕');
      btn.innerHTML=icon(full?'shrink':'expand');
    });
  } else setup();
  if (printMedia.matches) ensurePaper();

  document.title=(state.active ? `第 ${state.lesson.number} 堂 ${state.lesson.title}｜` : '')+'一鍵上課｜棋盤探險隊';
  return ()=>{
    events.abort();
    clearInterval(tick);
    document.body.classList.remove('is-live');
  };
}
