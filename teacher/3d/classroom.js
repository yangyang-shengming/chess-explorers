import {exercises, lessons} from '../../course.js?v=realm-1';
import {pieceArt} from '../../piece-art.js?v=pieces-4';
import {Position} from './position.js?v=realm-1';
import {icon} from './icons.js?v=realm-2';
import {mountTour} from './tour.js?v=realm-2';
import {lookouts} from './lookouts.js?v=realm-1';

const $ = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const names = {k:'國王',q:'皇后',n:'馬',p:'兵',r:'車',b:'主教'};
const side = color => color==='w'?'白':'黑';
const startTitle = $('h1').textContent;
const startIntro = $('#question').innerHTML;
const sessions = new Map();
const buttons = all('[data-mode]');
const params=new URLSearchParams(location.search);
const startView=['flat','walk'].includes(params.get('view'))?params.get('view'):'orbit';
const demoExercise=exercises.find(p=>p.id==='6B');
let model, exercise, index, lesson, world, loading, hint=false, mode=startView, fallback=false;
let magic=params.get('fx')==='1', demo=false, previous='#start', returnState;
const viewpoint = () => model.complete || model.lastMove ? undefined : lookouts[exercise?.id];
for (const el of all('[data-icon]')) el.outerHTML=icon(el.dataset.icon);
for (const el of all('dialog .close')) el.onclick=()=>el.closest('dialog').close();

function route() {
  if (!location.hash) return location.replace('../');
  const leavingDemo=demo && location.hash!=='#demo';
  if (!demo && model && location.hash==='#demo') returnState={mode,magic};
  demo=location.hash==='#demo';
  index=demo?-2:exercises.findIndex(p=>p.id===location.hash.slice(1));
  exercise=exercises[index];
  lesson=lessons.find(l=>l.exercises.includes(exercise?.id));
  if (demo) {
    model=new Position(demoExercise);
    magic=!fallback;
    $('#leaveDemo').href=previous;
  } else {
    previous=exercise?'#'+exercise.id:'#start';
    if (!sessions.has(index)) sessions.set(index,new Position(exercise));
    model=sessions.get(index);
  }
  hint=false;
  $('#library').close();
  document.body.classList.toggle('lesson',!!lesson);
  $('#home').classList.toggle('active',!lesson && !demo);
  $('#courses').classList.toggle('active',!!lesson);
  $('#classic').href=lesson?'../#lesson-'+lesson.number:'../#overview';
  $('#lessonNav').hidden=!lesson;
  if (lesson) {
    $('#prev').disabled=index===0;
    $('#forward').disabled=index===exercises.length-1;
    $('#pick').textContent='選題 '+(lesson.exercises.indexOf(exercise.id)+1)+' / '+lesson.exercises.length;
  }
  if (demo && !fallback) mode='orbit';
  else if (leavingDemo && returnState && !fallback) {
    magic=returnState.magic;
    mode=returnState.mode;
    returnState=undefined;
  } else if (world && mode==='walk') change('orbit');
  refresh();
  if (demo) {
    change(mode);
    if (world || fallback) playDemo();
  } else if (leavingDemo) change(mode,true);
}
function playDemo() {
  if (!demo) return;
  magic=!fallback;
  model=new Position(demoExercise);
  refresh();
  change(fallback?'flat':'orbit',true);
  const {from,to}=demoExercise.solution;
  model.tap(from);
  model.tap(to);
  refresh(true);
}
function startDemo() {
  if (demo) playDemo(); else location.hash='demo';
}
function headings() {
  const flat=mode==='flat';
  $('#magic').hidden=fallback;
  $('#magic').setAttribute('aria-pressed',String(magic && !flat));
  document.body.classList.toggle('enchanted',magic && !flat);
  $('.chapter span').textContent=lesson?'第 '+lesson.number+' 堂　·　'+exercise.id:
    demo?'吃子示範　·　6B':flat?'2D 互動教室':magic?'3D 魔法動畫':'3D 互動教室';
  $('h1').textContent=exercise?.title || (demo?'白馬出擊':flat?'俯視棋盤':magic?'魔法對戰':startTitle);
  document.title=$('h1').textContent+'｜棋盤探險隊';
  if (demo) $('#question').textContent=model.complete?
    '白馬吃掉 g5 的黑兵。現在牠同時攻擊哪兩枚棋？':'點白馬，再點 g5 的黑兵。';
  else if (!lesson) $('#question').innerHTML=flat?'點一枚白棋，再點綠色落點。<br>也可以從課程地圖選題。':
    magic?'點一枚白棋，再點綠色落點。<br>試試看，吃子時會發生什麼事？':startIntro;
  $('#preview').hidden=demo || !!lesson || !magic || flat;
  $('#leaveDemo').hidden=$('#replay').hidden=!demo;
  $('#enter').hidden=demo || !$('#next').hidden || fallback;
  $('#enter').classList.toggle('gold', $('#preview').hidden);
}
function lights() {
  const result=new Map();
  if (model.lastMove) {
    result.set(model.lastMove.from,'last');
    result.set(model.lastMove.to,'last');
  }
  if (!model.complete && exercise?.target) result.set(exercise.target,'lit');
  if (hint) for (const s of model.hint?.squares??[]) result.set(s,'lit');
  for (const s of model.marks) result.set(s,'marked');
  if (!lesson || exercise.match || hint) {
    for (const s of model.targets) result.set(s,'legal');
  }
  if (model.selected) result.set(model.selected,'selected');
  return result;
}
function refresh(animate=false) {
  if (lesson) $('#question').textContent=hint?model.hint.text:model.message || model.objective;
  $('#notice').textContent=lesson || (demo && model.complete)?'':model.message;
  $('#notice').hidden=mode==='walk';
  $('#guide').hidden=!!$('#notice').textContent && mode!=='walk';
  $('#answers').replaceChildren();
  if (!model.complete && exercise?.choice) {
    for (const {value,label} of exercise.choice.options) {
      const b=document.createElement('button');
      b.textContent=label;
      b.onclick=()=>{hint=false;model.answer(value);refresh()};
      $('#answers').append(b);
    }
  }
  $('#hint').hidden=demo || !model.hint || model.complete;
  $('#hint').setAttribute('aria-pressed',String(hint));
  $('#hint').innerHTML=icon('hint')+(hint?'回題目':'提示');
  $('#next').hidden=!(lesson && model.complete && index<exercises.length-1);
  $('#forward').hidden=!$('#next').hidden;
  headings();
  $('#undo').disabled=!model.canUndo;
  $('#restart').disabled=!model.canUndo && !model.selected && !model.message;
  $('#turn').textContent=model.complete?'已完成':side(model.chess.turn())+'方走棋';
  $('#turn').classList.toggle('black',model.chess.turn()==='b');
  const highlights=lights();
  for (const tile of all('#flat button')) {
    const s=tile.dataset.square;
    tile.className=tile.dataset.base+' '+(highlights.get(s) || '');
    const p=model.chess.get(s);
    const label=s+(p?' '+side(p.color)+names[p.type]:' 空格');
    tile.setAttribute('aria-label',label+(highlights.get(s)==='legal'?'，可以走':''));
    tile.setAttribute('aria-pressed',String(model.selected===s||model.marks.includes(s)));
    const art = tile.querySelector('img');
    if (!p) art?.remove();
    else if (art?.src!==pieceArt(p.color,p.type)) {
      const img=new Image();
      img.src=pieceArt(p.color,p.type);
      img.alt='';
      if (art) art.replaceWith(img); else tile.append(img);
    }
    const dot=$('#map [data-square="'+s+'"]');
    dot.setAttribute('aria-label','站到 '+label);
    if (p) dot.dataset.color=p.color; else delete dot.dataset.color;
  }
  world?.update(model,highlights,animate,viewpoint(),magic,demo);
}

function tap(square, promotion) {
  if (model.chess.get(square)?.color!==model.chess.turn() || exercise?.mark) hint=false;
  if (model.tap(square,promotion)==='promote') {
    const choices=$('.choices');
    choices.replaceChildren();
    for (const type of ['q','r','b','n']) {
      const b=document.createElement('button');
      b.innerHTML='<img alt="" src="'+pieceArt(model.chess.turn(),type)+'">'+names[type];
      b.onclick=()=>{$('#promotion').close(); tap(square,type)};
      choices.append(b);
    }
    $('#promotion').showModal();
    return;
  }
  if (model.message) hint=false;
  refresh(true);
}
function setupSquares() {
  for (let i=0; i<64; i++) {
    const file='abcdefgh'[i%8],rank=8-Math.floor(i/8),s=file+rank;
    const tile=document.createElement('button');
    tile.dataset.square=s;
    tile.dataset.base=tile.className=(i%8+rank)%2?'dark':'';
    tile.innerHTML=(file==='a'?'<small class="rank">'+rank+'</small>':'')+
      (rank===1?'<small class="file">'+file+'</small>':'');
    const dot=tile.cloneNode();
    tile.onclick=()=>tap(s);
    dot.onclick=()=>world?.relocate(s);
    $('#flat').append(tile);
    $('#map').append(dot);
  }
}
function onWalk({square,bearing}) {
  const p=model.chess.get(square);
  $('#location').textContent=square+' · '+(p?side(p.color)+(p.type==='k'?'王':names[p.type])+'視角':'點格子換位置');
  const v=viewpoint();
  const prompt=!model.selected && v?.[0]===square ? v[2] : '';
  $('#walkPrompt').hidden=!prompt;
  $('#walkPrompt').textContent=prompt;
  $('#map .current')?.classList.remove('current');
  $('#map [data-square="'+square+'"]').classList.add('current');
  $('#map').style.setProperty('--bearing',bearing+'rad');
}
function change(view,reset=false) {
  if (fallback && view!=='flat') return;
  mode=view;
  headings();
  document.body.dataset.view=view;
  $('#flat').hidden=view!=='flat';
  $('#world').hidden=view==='flat';
  $('#walkPanel').hidden=view!=='walk';
  $('#notice').hidden=view==='walk';
  $('#guide').hidden=!!$('#notice').textContent && view!=='walk';
  for (const b of buttons) b.setAttribute('aria-pressed',String(b.dataset.mode===view));
  $('#guide').innerHTML=icon('drag')+(view==='walk'?'拖曳環顧　·　點棋格或按方向鍵移動':'拖曳旋轉　·　點棋走一步');
  world?.change(mode,reset);
  if (!world && mode!=='flat') ensureWorld();
}
function problem() {
  fallback=true;
  world=null;
  magic=false;
  for(const b of buttons) b.hidden=b.dataset.mode!=='flat';
  $('[data-mode="flat"]').textContent='此裝置以 2D 俯視顯示';
  change('flat');
  refresh();
  if (demo && !model.complete) playDemo();
}
function openMap(chapter) {
  $('#chapters').hidden=!!chapter;
  $('#exercises').hidden=!chapter;
  $('#all').hidden=!chapter;
  $('#chapterTitle').textContent=chapter?chapter.title:'課程地圖';
  $('#prepare').href=chapter?'../#lesson-'+chapter.number:'../#overview';
  if (chapter) {
    $('#exercises').replaceChildren();
    for (const id of chapter.exercises) {
      const a=document.createElement('a');
      a.href='#'+id;
      a.innerHTML='<b>'+id+'</b>'+exercises.find(p=>p.id===id).title+icon('right');
      a.onclick=()=>$('#library').close();
      $('#exercises').append(a);
    }
  }
  if (!$('#library').open) $('#library').showModal();
  $(chapter?'#exercises a':'#chapters button').focus();
}
for (const l of lessons) {
  const b=document.createElement('button');
  b.innerHTML='<b>0'+l.number+'</b><span>'+l.title+'<small>'+l.topic+'</small></span>'+icon('right');
  b.onclick=()=>openMap(l);
  $('#chapters').append(b);
}
$('#courses').onclick=()=>openMap();
$('#preview').onclick=startDemo;
$('#replay').onclick=playDemo;
$('#magic').onclick=()=>{
  magic=mode==='flat' || !magic;
  if (mode==='flat') change('orbit');
  refresh();
};
$('#help').onclick=()=>{
  const dialog=$('#instructions');
  mountTour($('#steps'), {
    initial:mode==='orbit' && magic?'magic':mode,
    onTry(view) {
      dialog.close();
      if (fallback) return change('flat');
      if (view==='magic') return startDemo();
      change(view);
    },
  });
  dialog.showModal();
};
$('#all').onclick=()=>openMap();
$('#pick').onclick=()=>openMap(lesson);
$('#prev').onclick=()=>location.hash=exercises[index-1].id;
$('#forward').onclick=$('#next').onclick=()=>location.hash=exercises[index+1].id;
$('#hint').onclick=()=>{hint=!hint;refresh()};
$('#undo').onclick=()=>{hint=false;model.undo();refresh()};
function restart() {
  $('#reset').close();
  if (demo) {
    model=new Position(demoExercise);
    refresh();
    return;
  }
  sessions.delete(index);
  route();
}
$('#restart').onclick=()=>model.canUndo?$('#reset').showModal():restart();
$('#confirm').onclick=restart;
$('#enter').onclick=()=>change('walk');
for (const b of buttons) b.onclick=()=>change(b.dataset.mode);
$('#out').onclick=()=>world?.zoom(1/1.15);
$('#in').onclick=()=>world?.zoom(1.15);
$('#center').onclick=()=>change(mode,true);
$('#screen').hidden=!document.fullscreenEnabled;
$('#screen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
document.addEventListener('fullscreenchange',()=>{
  const full=!!document.fullscreenElement;
  $('#screen').innerHTML=icon(full?'shrink':'expand');
  $('#screen').title=full?'離開全螢幕':'全螢幕';
  $('#screen').setAttribute('aria-label',$('#screen').title);
});
window.addEventListener('hashchange',route);
window.addEventListener('keydown',e=>{
  if (e.altKey || e.ctrlKey || e.metaKey || $('dialog[open]')) return;
  const dir=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.key);
  if (mode==='walk') {
    if (e.key==='Escape') return change('orbit');
    const key=dir<0?['w','d','s','a'].indexOf(e.key.toLowerCase()):dir;
    if (key>=0) {e.preventDefault(); world?.step(key)}
  } else if (mode==='flat' && dir>=0 && $('#flat').contains(e.target)) {
    e.preventDefault();
    const cells=[...all('#flat button')],i=cells.indexOf(e.target);
    if (dir===1 && i%8===7 || dir===3 && i%8===0) return;
    cells[i+[-8,1,8,-1][dir]]?.focus();
  }
});

setupSquares();
route();
change(mode);
async function ensureWorld() {
  if (loading || fallback) return;
  loading=true;
  try {
    const {createWorld}=await import('./world.js?v=realm-2');
    world=await createWorld($('#world'),$('#stage'),tap,onWalk,problem);
    world.update(model,lights(),false,viewpoint(),magic,demo);
    if (mode!=='orbit') change(mode);
    if (demo) playDemo();
  } catch (error) {
    console.warn('無法啟動立體棋盤',error);
    problem();
  } finally {
    loading=false;
  }
}
