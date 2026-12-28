import {exercises} from '../../course.js?v=realm-1';
import {boardPlan} from './board-plan.js?v=tracks-1';
import {flatArt as pieceArt} from './flat-pieces.js?v=realm-4';
import {Position, checkExample} from './position.js?v=realm-5.1';
import {icon} from './icons.js?v=realm-7';
import {startTour} from './tour.js?v=tracks-1';
import {boardSteps} from './board-tour.js?v=tracks-1';
import {lookouts} from './lookouts.js?v=realm-5.4';

import {coverage,heatmap,heatLegend,pawnReach} from './coverage.js?v=realm-8';
import {demonstrations,titles} from './demonstrations.js?v=realm-5';
import {pawnLessons,pawnMistake,captions} from './field.js?v=realm-5.1';
import {pawnStrike} from './motion.js?v=realm-9';

const $ = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const names = {k:'國王',q:'皇后',n:'馬',p:'兵',r:'車',b:'主教'};
const side = color => color==='w'?'白':'黑';
let sessions = new Map();
let tourHash, endTour;
const buttons = all('[data-mode]');
const params=new URLSearchParams(location.search);
const plan=boardPlan(location.search);
$('.brand').href=plan.entry;
const startView=['flat','walk'].includes(params.get('view'))?params.get('view'):'orbit';
let demoKey=Object.hasOwn(demonstrations,params.get('piece'))?params.get('piece'):'n';
let demoExercise=demonstrations[demoKey];
let lens=false, inspected, filter='both', practice; // false | 'lines' | 'heat'
const checkSession=-3;
let model, exercise, index, lesson, world, loading, hint=false, mode=startView, fallback=false;
let magic=params.get('fx')==='1', demo=false, previous='#start', returnState;
let checkingExample=false, showThreat=false;
const viewpoint = () => model.complete || model.lastMove ? undefined : lookouts[exercise?.id ?? practice?.id];
for (const el of all('[data-icon]')) el.outerHTML=icon(el.dataset.icon);
for (const el of all('dialog .close')) el.onclick=()=>el.closest('dialog').close();

function go(id) {
  if (!tourHash) {location.hash=id;return;}
  tourHash='#'+id;
  route();
}
function route() {
  const hash=tourHash || location.hash;
  if (!hash) return location.replace(plan.entry);
  lens=false;inspected=null;
  const leavingDemo=demo && hash!=='#demo';
  if (!demo && model && hash==='#demo') returnState={mode,magic};
  demo=hash==='#demo';
  checkingExample=hash==='#check';
  practice=pawnLessons.find(item=>hash==='#'+item.id);
  showThreat=false;
  index=checkingExample?checkSession:demo?-2:exercises.findIndex(p=>p.id===hash.slice(1));
  exercise=exercises[index];
  if (practice) index=practice.id;
  lesson=plan.lessonFor(exercise?.id);
  if (demo) {
    model=new Position(demoExercise);
    magic=!fallback;
    $('#leaveDemo').href=previous;
  } else {
    previous=practice?'#'+practice.id:exercise?'#'+exercise.id:checkingExample?'#check':'#start';
    if (!sessions.has(index)) sessions.set(index,new Position(practice ?? (checkingExample?checkExample:exercise)));
    model=sessions.get(index);
  }
  hint=false;
  routeControls();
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
function routeControls() {
  $('#library').close();
  document.body.classList.toggle('lesson',!!lesson);
  document.body.classList.toggle('practice',!!practice);
  $('#practice').hidden=!practice;
  for (const b of all('[data-drill]')) b.setAttribute('aria-pressed',String(b.dataset.drill===practice?.id));
  $('#home').classList.toggle('active',!lesson && !demo);
  $('#courses').classList.toggle('active',!!lesson);
  $('#classic').href=plan.prep(lesson);
  $('#lessonNav').hidden=!lesson;
  if (lesson) {
    $('#prev').disabled=!plan.adjacent(exercise.id,-1);
    $('#forward').disabled=!plan.adjacent(exercise.id,1);
    $('#pick').textContent='選題 '+(lesson.exercises.indexOf(exercise.id)+1)+' / '+lesson.exercises.length;
  }
}
function playDemo() {
  if (!demo) return;
  lens=false;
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
  if (demo) playDemo(); else go('demo');
}
const warning = danger => side(danger.color)+'王被'+(danger.mate?'將死':'將軍');
function describeAttack(danger) {
  const attackers=danger.attackers.map(square=>{
    const {color,type}=model.chess.get(square);
    return square+' 的'+side(color)+(type==='q'?'后':names[type]);
  });
  const attack=attackers.join('和')+'正在攻擊 '+danger.king+'。\n';
  if (danger.mate) return attack+side(danger.color==='w'?'b':'w')+'方獲勝。';
  if (model.selected===danger.king && !model.targets.length) return '國王沒有安全的落點。\n哪枚棋能幫忙解將？';
  return attack+'輪到'+side(danger.color)+'方解將。';
}
function headings(danger=model.visibleDanger) {
  const flat=mode==='flat';
  const free=!demo && !lesson;
  const drawThreat=free && flat && !!danger;
  document.body.classList.toggle('under-attack',!!danger);
  $('#magic').hidden=fallback;
  $('#magic').setAttribute('aria-pressed',String(magic && !flat));
  document.body.classList.toggle('enchanted',magic && !flat);
  $('.chapter span').textContent=lesson?(lesson.number?'第 '+lesson.number+' 堂':lesson.title)+'　·　'+exercise.id:
    demo?(demoKey==='n'?'吃子示範　·　6B':'魔法示範'):checkingExample?'將軍示範':practice?'小兵練習':flat?'2D 互動教室':magic?'3D 魔法對戰':'3D 互動教室';
  const color=model.chess.turn(), turn=side(color)+'方走棋';
  document.body.dataset.turn=color;
  $('#standard').hidden=!free || model.complete;
  const crest=$('#standard img');
  if (crest.src!==pieceArt(color,'k')) crest.src=pieceArt(color,'k');
  $('h1').textContent=exercise?.title || (demo?titles[demoKey]:danger?warning(danger):model.complete?'對局結束':turn);
  document.title=(lens?$('#'+lens).textContent:$('h1').textContent)+'｜棋盤探險隊';
  const failed=!!model.attempt;
  const report=failed || (free && model.confirmedMove);
  $('#feedback').hidden=!report;
  $('#feedback').classList.toggle('illegal',failed);
  if (report) {
    const {from,to}=failed?{from:model.selected,to:model.attempt}:model.lastMove;
    $('#feedback').textContent=(failed?'這步走不了':'這步合法')+'　'+from+' → '+to;
  }
  if (demo) $('#question').textContent=model.complete?
    (demoKey==='n'?'白馬吃掉 g5 的黑兵。現在牠同時攻擊哪兩枚棋？':demoExercise.success):
    '點 '+demoExercise.solution.from+'，再點 '+demoExercise.solution.to+'，也可以按「再看一次」。';
  else if (free) {
    const question=$('#question');
    const instruction='點一枚'+side(model.chess.turn())+'棋，再點綠色落點。';
    if (danger && (danger.mate || !model.message)) {
      question.textContent=describeAttack(danger);
    } else if (model.message) question.textContent=model.message;
    else if (model.selected && !model.targets.length) question.textContent='這枚棋沒有合法落點。點一下想去的格子，看看原因。';
    else if (practice && !model.lastMove) question.textContent=practice.prompt;
    else if (model.escapedCheck) question.textContent='成功解將！\n'+instruction;
    else question.textContent=model.selected?'點綠色落點走棋。\n也可以試試別格，看看能不能走。':
      instruction+'\n'+(magic?'試試小兵的衝刺和斜刺。':'點「攻擊線與熱點圖」看誰在保護誰。');
  }
  $('#demoChoices').hidden=!demo;
  for (const option of all('[data-sample]')) option.setAttribute('aria-pressed',String(option.dataset.sample===demoKey));
  $('#coverage').hidden=!!exercise?.choice && !model.complete;
  $('#walkCoverage').hidden=$('#coverage').hidden || !!lens;
  $('#coverage').classList.toggle('gold',free && !danger && (flat || !!practice));
  $('#example').hidden=!free || !flat || checkingExample || !!practice || !!danger;
  $('#leaveExample').hidden=!checkingExample && !practice;
  $('#threat').hidden=!drawThreat;
  $('#threat').setAttribute('aria-pressed',String(showThreat));
  $('#threat span').textContent=showThreat?'隱藏將軍線':'顯示將軍線';
  $('#preview').hidden=demo || !!lesson || !magic || flat || !!practice;
  $('#leaveDemo').hidden=$('#replay').hidden=!demo;
  $('#enter').hidden=demo || !$('#next').hidden || fallback || drawThreat || flat && free || !!practice;
  $('#enter').classList.toggle('gold', $('#preview').hidden);
}
// Draw from the edge of each attacker to the king, leaving both silhouettes clear.
function drawAttacks(danger) {
  const layer=$('#arrows');
  layer.replaceChildren();
  if (!danger || !showThreat) return;
  const center=s=>[50+100*'abcdefgh'.indexOf(s[0]),50+100*(8-Number(s[1]))];
  const [kx,ky]=center(danger.king);
  for (const from of danger.attackers) {
    const [x,y]=center(from);
    const length=Math.hypot(kx-x,ky-y);
    const tip=length-36, head=tip-17;
    const arrow=document.createElementNS(layer.namespaceURI,'path');
    arrow.setAttribute('transform','translate('+x+' '+y+') rotate('+Math.atan2(ky-y,kx-x)*180/Math.PI+')');
    arrow.setAttribute('d','M36 -5H'+head+'V-14L'+tip+' 0 '+head+' 14V5H36Z');
    layer.append(arrow);
  }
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
  if (model.attempt) result.set(model.attempt,'illegal');
  return result;
}
function updateGuide() {
  const walk=mode==='walk';
  $('#guide').innerHTML=icon('drag')+(lens==='heat'?
    (walk?'點小地圖看攻擊線':'空格上每個圓點代表一枚棋子　·　點格看攻擊線'):lens?
    (walk?'拖曳看向地面，點小地圖查攻防':'往下拖拉高視角　·　點格看攻防'):
    (walk?'拖曳環顧　·　點棋格或按方向鍵移動':'拖曳旋轉　·　點棋走一步'));
  $('#map').setAttribute('aria-label',lens?'點格子查攻防':'點格子換位置');
}

function showCoverage(map) {
  const heating=!!map.heat;
  for (const b of all('#lensMode button')) b.setAttribute('aria-pressed',String(b.id===lens));
  for (const b of all('[data-side]')) b.setAttribute('aria-pressed',String(b.dataset.side===filter));
  const key=$('#heatKey');
  key.hidden=!heating;
  $('#heatHelp').hidden=!heating;
  $('#lensHelp').hidden=heating;
  const panel=$('#inspector');
  if (!heating) {panel.textContent=map.summary;return;}
  if (key.dataset.filter!==filter) {
    key.dataset.filter=filter;
    key.replaceChildren(...heatLegend(filter).map(([label,colors])=>{
      const item=document.createElement('span');
      const bar=document.createElement('i');
      for (const color of colors) {
        const swatch=document.createElement('i');
        swatch.style.backgroundColor=color;
        bar.append(swatch);
      }
      item.append(bar,label);
      return item;
    }));
  }
  if (!inspected) {
    panel.textContent=(filter==='both'?'顏色越深，雙方差距越大。':'顏色越深，盯著這格的'+side(filter)+'棋越多。')+
      '\n點格看攻擊線，再點一次收起。';
    return;
  }
  const occupant=model.chess.get(inspected);
  const items=map.controls.get(inspected) || [];
  const {w=0,b=0}=map.heat.get(inspected) || {};
  const title=document.createElement('strong');
  title.textContent=inspected+(occupant?' '+side(occupant.color)+names[occupant.type]:' 空格');
  if (filter==='both') title.textContent+='　'+(!items.length?'無人控制':w===b?'雙方平手':(w>b?'白':'黑')+'方多 '+Math.abs(w-b)+' 枚');
  panel.replaceChildren(title);
  for (const color of filter==='both'?['w','b']:[filter]) {
    const sources=items.filter(p=>p.color===color);
    const row=document.createElement('div');
    row.className='heatRow '+color;
    const count=document.createElement('b');
    count.textContent=side(color)+'方 '+sources.length+' 枚';
    const pieces=document.createElement('span');
    const role=occupant?(occupant.color===color?'保護':'攻擊')+' · ':'';
    pieces.textContent=sources.length?role+sources.map(p=>names[p.type]+'\u00a0'+p.from).join('、'):'—';
    row.append(count,pieces);
    panel.append(row);
  }
}

const cells = [];
function setAttributeIfChanged(element, name, value) {
  if (element.getAttribute(name) !== value) element.setAttribute(name, value);
}
const heatStyles = new WeakMap();
function paintHeat(tile,dot,cell) {
  const key = cell && [cell.fill,cell.w,cell.b].join('/');
  if (heatStyles.get(tile) === key) return;
  heatStyles.set(tile,key);
  tile.style.backgroundColor=dot.style.backgroundColor=cell?.fill || '';
  tile.querySelector('.heatCount')?.remove();
  if (!cell) return;
  const badge=document.createElement('span');
  badge.className='heatCount';
  badge.setAttribute('aria-hidden','true');
  for (const color of ['w','b']) {
    if (!cell[color]) continue;
    const count=document.createElement('b');
    count.className=color;
    count.textContent=cell[color];
    badge.append(count);
  }
  tile.append(badge);
}

// Keep the numbers visible beside a long ray instead of covering its shaft.
// Only counters on the path up to the selected square need to move.
function placeHeatCounts(map) {
  for (const path of map.controls.get(map.focus) || []) {
    const dx=map.focus.charCodeAt(0)-path.from.charCodeAt(0);
    const rank=Number(map.focus[1])-Number(path.from[1]);
    const edge=!dx?'right':!rank?'bottom':dx*rank<0?'lower-left':'lower-right';
    for (const s of path.squares) {
      if (s===map.focus) break;
      $('#flat [data-square="'+s+'"] .heatCount').classList.add(edge);
    }
  }
}

function refresh(animate=false) {
  const danger=model.visibleDanger;
  if (exercise?.choice && !model.complete) lens=false;
  $('#brief').hidden=!!lens;
  $('#lens').hidden=!lens;
  document.body.classList.toggle('inspecting',!!lens);
  document.body.classList.toggle('heating',lens==='heat');
  updateGuide();
  if (!danger) showThreat=false;
  if (lesson) $('#question').textContent=hint?model.hint.text:model.message ||
    (danger && exercise.match?describeAttack(danger):model.objective);
  $('#notice').textContent=!lens && demo && !model.complete?model.message:'';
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
  $('#next').hidden=!(lesson && model.complete && plan.adjacent(exercise.id,1));
  $('#forward').hidden=!$('#next').hidden;
  headings(danger);
  const observe=lens==='heat'?heatmap:coverage;
  const map=lens?observe(model.chess,filter,inspected):
    !showThreat && pawnMistake(model)?pawnReach(model.chess,model.selected):null;
  if (map) $('#arrows').innerHTML=map.svg; else drawAttacks(danger);
  $('#mapArrows').innerHTML=map?.heat?map.svg:'';
  if (lens) showCoverage(map);
  $('#undo').disabled=!model.canUndo;
  $('#redo').disabled=!model.canRedo;
  $('#restart').disabled=!model.canUndo && !model.canRedo && !model.selected && !model.message;
  $('#turn').textContent=danger?warning(danger):model.complete?'已完成':side(model.chess.turn())+'方走棋';
  $('#turn').classList.toggle('black',model.chess.turn()==='b');
  $('#turn').classList.toggle('done',model.complete);
  const highlights=lens?new Map():lights();
  const passed=!lens && !lesson && model.passedSquare;
  for (const {tile,dot,s} of cells) {
    const checked=s===danger?.king;
    const classes=[tile.dataset.base,highlights.get(s),checked && 'in-check',
      lens && s===inspected && 'inspected',s===passed && 'passed'].filter(Boolean).join(' ');
    if (tile.className!==classes) tile.className=classes;
    const p=model.chess.get(s);
    const cell=map?.heat?.get(s);
    let label=s+(p?' '+side(p.color)+names[p.type]:' 空格')+(checked?(danger.mate?'，將死':'，被將軍'):'');
    if (map?.heat) {
      if (filter!=='b') label+='，白方 '+(cell?.w || 0)+' 枚';
      if (filter!=='w') label+='，黑方 '+(cell?.b || 0)+' 枚';
    }
    const seen=map?.controls.get(s);
    setAttributeIfChanged(tile,'aria-label',label+(s===passed?'，過路兵攔截格':'')+(highlights.get(s)==='illegal'?'，這步走不了':
      seen?'，受 '+seen.map(p=>p.from).join('、')+' 控制':highlights.get(s)==='legal'?'，可以走':''));
    setAttributeIfChanged(tile,'aria-pressed',String(lens?s===inspected:model.selected===s||model.marks.includes(s)));
    const art = tile.querySelector('img');
    if (!p) art?.remove();
    else if (art?.src!==pieceArt(p.color,p.type)) {
      const img=new Image();
      img.src=pieceArt(p.color,p.type);
      img.alt='';
      if (art) art.replaceWith(img); else tile.append(img);
    }
    paintHeat(tile,dot,cell);
    dot.classList.toggle('in-check',checked);
    dot.classList.toggle('focused',lens && s===inspected);
    if (lens) setAttributeIfChanged(dot,'aria-pressed',String(s===inspected));
    else dot.removeAttribute('aria-pressed');
    setAttributeIfChanged(dot,'aria-label',(lens?'查看 ':'站到 ')+label);
    if (p) setAttributeIfChanged(dot,'data-color',p.color);
    else dot.removeAttribute('data-color');
  }
  if (map?.heat && inspected) placeHeatCounts(map);
  world?.update(model,highlights,animate,viewpoint(),magic,demo && demoKey,{map,lens,passed});
}

function tap(square, promotion) {
  if (lens) {inspected=inspected===square?null:square;refresh();return;}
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
    tile.innerHTML=(file==='a'||file==='h'?'<small class="rank '+file+'">'+rank+'</small>':'')+
      (rank===1||rank===8?'<small class="file r'+rank+'">'+file+'</small>':'');
    const dot=tile.cloneNode();
    cells.push({tile,dot,s});
    tile.onclick=()=>tap(s);
    dot.onclick=()=>lens?tap(s):world?.relocate(s);
    $('#flat').append(tile);
    $('#map').append(dot);
  }
}
function onWalk({square,bearing}) {
  const p=model.chess.get(square);
  $('#location').textContent=square+' · '+(p?side(p.color)+(p.type==='k'?'王':names[p.type])+'視角':lens?'所在位置':'點格子換位置');
  const v=viewpoint();
  const prompt=!model.selected && v?.[0]===square ? v[2] : '';
  $('#walkPrompt').hidden=!!lens || !prompt;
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
  updateGuide();
  world?.change(mode,reset);
  if (!world && mode!=='flat') loading ??= ensureWorld();
}
function problem() {
  onFilm(null);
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
  $('#pawnLesson').hidden=!!chapter;
  $('#chapters').hidden=!!chapter;
  $('#exercises').hidden=!chapter;
  $('#all').hidden=!chapter;
  $('#chapterTitle').textContent=chapter?chapter.title:plan.title;
  $('#prepare').href=plan.prep(chapter);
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
for (const l of plan.lessons) {
  const b=document.createElement('button');
  b.innerHTML='<b>0'+l.number+'</b><span>'+l.title+'<small>'+l.topic+'</small></span>'+icon('right');
  b.onclick=()=>openMap(l);
  $('#chapters').append(b);
}
function openLens(kind='lines') {
  if (exercise?.choice && !model.complete) return;
  lens=kind;
  inspected=null;
  filter='both';
  refresh();
}
function closeLens() {
  lens=false;
  refresh();
}
$('#coverage').onclick=$('#walkCoverage').onclick=()=>openLens();
for (const b of all('#lensMode button')) b.onclick=()=>{lens=b.id;refresh()};
$('#leaveLens').onclick=closeLens;
$('#home').onclick=()=>{if (lens) closeLens()};
for (const b of all('[data-side]')) b.onclick=()=>{filter=b.dataset.side;refresh()};
for (const item of pawnLessons) {
  const button=document.createElement('button');
  button.textContent=item.name;
  button.dataset.drill=item.id;
  button.onclick=()=>{
    sessions.delete(item.id);
    if (practice===item) route(); else go(item.id);
  };
  $('#practice').append(button);
}
for (const [key,label] of Object.entries({walk:'衝兩格',p:'兵',r:'車',n:'馬',b:'主教',q:'皇后',k:'國王'})) {
  const b=document.createElement('button');
  b.dataset.sample=key;
  b.textContent=label;
  b.title=titles[key];
  b.onclick=()=>{demoKey=key;demoExercise=demonstrations[key];playDemo()};
  $('#demoChoices').append(b);
}

function onFilm(frame,paused=false) {
  const film=$('#film');
  if (!!frame===film.hidden) {
    film.hidden=!frame;
    document.body.classList.toggle('filming',!!frame);
    $('header').inert=$('main').inert=$('footer').inert=!!frame;
  }
  if (!frame) return;
  const {player,victim,type,t}=frame;
  const who=p=>side(p.name[0])+names[p.name[1]];
  const [headline,explain]=captions(frame);
  let title=headline,sub=who(player)+'　'+frame.from+' → '+frame.to;
  if (victim) {
    if (type==='p' && t>=pawnStrike && !frame.enPassant) title='斜刺'+frame.flank+'前方';
    sub=who(player)+'  ×  '+who(victim);
  } else if (frame.sprint) {
    const midway=frame.from[0]+((Number(frame.from[1])+Number(frame.to[1]))/2);
    sub=who(player)+'　'+frame.from+' → '+midway+' → '+frame.to;
  }
  if ($('#filmLesson').textContent!==explain) $('#filmLesson').textContent=explain;
  if ($('#filmTitle small').textContent!==sub) $('#filmTitle small').textContent=sub;
  if ($('#filmTitle strong').textContent!==title) $('#filmTitle strong').textContent=title;
  const label=paused?'繼續':'暫停';
  if ($('#pauseFilm').textContent!==label) $('#pauseFilm').textContent=label;
  $('#filmTrack').style.transform='scaleX('+frame.played+')';
}
$('#pauseFilm').onclick=()=>world?.pause();
$('#skipFilm').onclick=()=>world?.skip();
$('#courses').onclick=()=>openMap();
$('#threat').onclick=()=>{showThreat=!showThreat;refresh()};
$('#example').onclick=()=>{sessions.delete(checkSession)};
$('#preview').onclick=startDemo;
$('#replay').onclick=playDemo;
$('#magic').onclick=()=>{
  magic=mode==='flat' || !magic;
  if (mode==='flat') change('orbit');
  refresh();
};
// The guide runs on the real controls, in a private set of Positions. Retain
// object identities so undo, redo, unfinished exercises and selections survive.
function guideBoard() {
  if (tourHash) return;
  const saved={sessions,model,exercise,index,lesson,practice,hint,mode,magic,demo,
    demoKey,demoExercise,previous,returnState,checkingExample,showThreat,lens,inspected,filter};
  const camera=world?.cameraState();
  const scroll={left:scrollX,top:scrollY,behavior:'instant'};
  const full=!!document.fullscreenElement;
  function cleanUp() {
    world?.skip();
    for (const d of all('dialog[open]')) d.close();
  }
  function prepare(view='flat') {
    cleanUp();
    sessions=new Map();
    tourHash='#start';
    demo=false;
    demoKey='n';
    demoExercise=demonstrations[demoKey];
    returnState=undefined;
    magic=false;
    mode=fallback?'flat':view;
    route();
    change(mode,true);
  }
  endTour=startTour(boardSteps({prepare,first:mode,ready:()=>loading,fallback,full,lessons:plan.lessons}),{
    onNavigate:hash=>go(hash.slice(1)),
    onExit() {
      cleanUp();
      endTour=tourHash=undefined;
      ({sessions,model,exercise,index,lesson,practice,hint,mode,magic,demo,
        demoKey,demoExercise,previous,returnState,checkingExample,showThreat,lens,inspected,filter}=saved);
      if (fallback) {mode='flat';magic=false;}
      $('#leaveDemo').href=previous;
      routeControls();
      refresh();
      change(mode);
      if (camera) world?.restoreCamera(camera);
      if (!full && document.fullscreenElement) document.exitFullscreen();
      window.scrollTo(scroll);
      $('#help').focus({preventScroll:true});
    },
  });
}
$('#help').onclick=guideBoard;
$('#all').onclick=()=>openMap();
$('#pick').onclick=()=>openMap(lesson);
$('#prev').onclick=()=>go(plan.adjacent(exercise.id,-1));
$('#forward').onclick=$('#next').onclick=()=>go(plan.adjacent(exercise.id,1));
$('#hint').onclick=()=>{hint=!hint;refresh()};
$('#undo').onclick=()=>{hint=false;inspected=null;model.undo();refresh()};
$('#redo').onclick=()=>{hint=false;inspected=null;model.redo();refresh(!lens)};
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
$('#restart').onclick=()=>model.canUndo || model.canRedo?$('#reset').showModal():restart();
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
window.addEventListener('hashchange',()=>{endTour?.();route()});
window.addEventListener('keydown',e=>{
  if (tourHash || e.altKey || e.ctrlKey || e.metaKey || $('dialog[open]')) return;
  if (!$('#film').hidden) {
    if (e.key==='Escape') world?.skip();
    if (e.code==='Space' && e.target.tagName!=='BUTTON') {e.preventDefault();world?.pause();}
    return;
  }
  if (lens && e.key==='Escape') return closeLens();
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
if (['1','heat'].includes(params.get('coverage')) && !demo) openLens(params.get('coverage')==='heat'?'heat':'lines');
if (params.get('tour')==='1' && !demo) {
  const url=new URL(location.href);
  url.searchParams.delete('tour');
  history.replaceState(history.state,'',url);
  guideBoard();
}
async function ensureWorld() {
  try {
    const {createWorld}=await import('./world.js?v=perf-1');
    // During the camera lesson a drag may end as a tap. Keep the demo position intact.
    const pick=square=>{if (!tourHash) tap(square)};
    world=await createWorld($('#world'),$('#stage'),pick,onWalk,problem,onFilm);
    refresh();
    if (mode!=='orbit') change(mode);
    if (demo) playDemo();
  } catch (error) {
    console.warn('無法啟動立體棋盤',error);
    problem();
  }
}
