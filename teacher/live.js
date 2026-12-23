import { icon } from './3d/icons.js?v=realm-4';
import { guessIndex } from './story-quiz.js?v=spell-1';
import { activityPages, countdown, destination, liveLink, livePlan, sceneAt } from './live-model.js?v=night-1';
import { afterClass, lobby, panel, shell, stage, navigation } from './live-view.js?v=night-1';
import { mountLiveBoard, mountScene } from './live-board.js?v=night-1';
import { printPack } from './live-print.js?v=night-1';

const recent = 'chess-explorers:live-resume:v1';
const room = 'chess-explorers:live-room:v1';
const clocks = 'chess-explorers:live-clocks:v1';
// 給下次的自己：每一堂一句，只存在這台裝置。
const notes = 'chess-explorers:live-notes:v1';
let finished = 0;
function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function save(key,value) {
  try {
    if (value) localStorage.setItem(key,value);
    else localStorage.removeItem(key);
  } catch { /* Printing and navigation work without storage. */ }
}

export function startLive(app, timing, saveTiming, diagram) {
  const saved = livePlan(read(recent) ?? '', timing);
  const initial = location.hash === '#live' && saved.active ? '#live/'+saved.lesson.number : location.hash;
  let state = livePlan(initial,timing,read(room));
  // 只有剛下課那一次顯示給家長的訊息，換堂或再開同一堂就收起來。
  let justDone = finished;
  finished = 0;
  const events = new AbortController();
  const session = {};
  const $ = selector => app.querySelector(selector);
  const on = (target,name,fn) => target.addEventListener(name,fn,{signal:events.signal});
  const row = () => state.rows[state.index];
  let clock;
  let tick;
  // 每一段剩多少時間都記著，換段或重新整理都接得回來。三小時沒動，就當作下一班。
  const course = [state.lesson.number,...Object.values(state.options)].join('-');
  let kept = {};
  try {
    const last = JSON.parse(read(clocks));
    if (last?.course===course && Date.now()-last.at<108e5 && location.hash.split('/')[3]) kept=last.kept;
  } catch { /* 沒有紀錄就從頭計時 */ }
  function keepClock(leaving=false) {
    const running=clock.running;
    if (leaving && running) clock.toggle();
    kept[state.index]={...clock.keep(),resume:running};
    save(clocks,JSON.stringify({course,at:Date.now(),kept}));
  }
  let projected;
  const root = document.createElement('div');
  root.className = 'live-room';
  app.replaceChildren(root);
  document.body.classList.add('is-live');
  document.querySelector('meta[name="theme-color"]').content = '#0b1631';

  function renderPaper() {
    $('.live-print')?.remove();
    app.insertAdjacentHTML('beforeend',printPack(state));
  }

  function remember() {
    const url = liveLink(state);
    history.replaceState(null,'',url);
    save(recent,url);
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
      const board = $('[data-live-board]');
      const scene = sceneAt(row(),state.page);
      if (board && scene) mountScene(board,scene,session);
      else if (board) mountLiveBoard(board,state.page,state.revealed,session);
    }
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
    if (clock) keepClock(true);
    state.page=page;
    state.index=index;
    const was=kept[index];
    clock=countdown(row().minutes,Date.now,was);
    if (!was || (was.resume && !clock.running && clock.remaining())) clock.toggle();
    if (clock.running) tick=setInterval(refreshClock,250);
    keepClock();
    state.revealed=false;
    state.guess=null;
    renderSession();
  }

  function noteFor(number,text) {
    let all={};
    try { all=JSON.parse(read(notes)) ?? {}; } catch { /* 沒寫過 */ }
    if (text!==undefined) save(notes,JSON.stringify({...all,[number]:text}));
    return String(all[number] ?? '');
  }

  function setup(selector) {
    const done=justDone===state.lesson.number;
    root.innerHTML=lobby(state,saved.active && !done?saved:null,done?afterClass(state.lesson,location.href,noteFor(state.lesson.number)):'',noteFor(state.lesson.number));
    if (done && !selector) $('.lc-after h2').focus();
    else if (selector) $(selector)?.focus({preventScroll:true});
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
      keepClock();
      refreshClock();
    },
    reset:()=>{
      const running=clock.running;
      clock.reset();
      if (running) clock.toggle();
      keepClock();
      refreshClock();
    },
    reveal:()=>reveal(),
    print:()=>{
      $('.lc-modal')?.close();
      window.print();
    },
    full:fullScreen,
    close:()=>$('.lc-modal').close(),
    finish:()=>{
      save(recent,null);
      save(clocks,null);
      finished=state.lesson.number;
      location.hash='live/'+state.lesson.number;
    },
  };

  on(root,'change',event=>{
    const key=event.target.dataset.classSetting;
    if (!key) return;
    const options={...state.options,[key]:key==='duration'?Number(event.target.value):event.target.value};
    state=livePlan('#live/'+state.lesson.number,options,state.track);
    saveTiming(options);
    $('.lc-start').href=liveLink(state);
    renderPaper();
  });

  on(root,'input',event=>{
    if (event.target.matches('[data-class-note]')) noteFor(state.lesson.number,event.target.value);
  });

  on(root,'click',event=>{
    if (event.target.closest('.lc-start')) save(clocks,null);
    const ctrl=event.target.closest('button');
    if (!ctrl || ctrl.disabled) return;
    const {run,step,page,guess,track,classNo}=ctrl.dataset;
    if (classNo) {
      justDone=0;
      state=livePlan('#live/'+classNo,state.options,state.track);
      history.replaceState(null,'','#live/'+classNo);
      setup(`[data-class-no="${classNo}"]`);
      renderPaper();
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
        || event.target.closest('input,select,textarea')) return;
      // 簡報筆送出 PageDown 和 PageUp。剛點過棋盤也要能換段，視窗開著就先關掉視窗，老師不用走回電腦。
      const clicker = state.track==='screen' && {PageDown:'next', PageUp:'prev'}[event.key];
      if (clicker) {
        event.preventDefault();
        actions[$('.lc-modal').open ? 'close' : clicker]();
        return;
      }
      if ($('.lc-modal').open || event.target.closest('[data-live-board]')) return;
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
  renderPaper();

  document.title=(state.active ? `第 ${state.lesson.number} 堂 ${state.lesson.title}｜` : '')+'一鍵上課｜棋盤探險隊';
  return ()=>{
    events.abort();
    clearInterval(tick);
    document.body.classList.remove('is-live');
  };
}
