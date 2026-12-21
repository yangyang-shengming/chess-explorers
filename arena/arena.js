import {Chess} from '../vendor/chess.js';
import {levels,levelOf,names,num,side} from './levels.js';
import {createMusic,trackNames} from './music.js';
import {icon,scenery} from './art.js';
import {newDuel,playMove,undoTurn,canUndo,remember,validEntry,unpack,outcome,mistake,retryFrom} from './duel.js';
import {chooseMove,stopEngine} from './engine.js';
import {analyze,keyMoments,lesson} from './review.js';
import {board,boardInput,animateMove} from './board.js';
import {flatArt} from './figures.js';

const $=s=>document.querySelector(s);
const main=$('#content'), modal=$('dialog'), audio=createMusic(), scene=scenery();
const archiveKey='chess-odyssey:games:1';
const resultNames={win:'勝利',loss:'惜敗',draw:'和棋'};
const initial=levelOf(Number(new URLSearchParams(location.search).get('level')));
let shelf=[],level=initial.id,colour='w',mode='lobby',duel,selected,notice='',thinking=false;
let muted=false,playing=false,soundRequest=0,work,review,toastTimer,flip=false,promotion;
try {
  muted=localStorage.getItem('chess-odyssey:mute')==='1';
  const data=JSON.parse(localStorage.getItem(archiveKey));
  if(Array.isArray(data))shelf=data.filter(validEntry).slice(0,20);
} catch {}
function toast(line) {
  const box=$('#toast');
  box.textContent=line;box.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>box.classList.remove('show'),3400);
}
function save() {
  shelf=remember(shelf,duel);
  try {localStorage.setItem(archiveKey,JSON.stringify(shelf))}
  catch {toast('裝置無法儲存，這局只保留到關掉分頁。')}
}
const button=(key,title,glyph='',cls='',disabled=false)=>`<button data-do="${key}" class="btn ${cls}" ${disabled?'disabled':''}>${glyph?icon(glyph):''}${title}</button>`;
const tool=(key,label,glyph,disabled=false)=>`<button class="tool" data-do="${key}" aria-label="${label}" title="${label}" ${disabled?'disabled':''}>${icon(glyph)}</button>`;
const portrait=id=>`<img class="portrait" alt="" src="art/face-${id}.webp">`;
function dialog(title,body){
  modal.innerHTML=`<div class="modal-head"><h2 id="dialog-title">${title}</h2>${tool('dismiss','關閉','close')}</div>${body}`;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
function soundButton(){
  const control=$('#music');
  if(!control)return;
  const title=playing?trackNames[level-1]:'開啟音樂';
  control.setAttribute('aria-pressed',String(playing));
  control.setAttribute('aria-label',playing?'關閉音樂 · '+title:'開啟音樂');
  control.innerHTML=icon(playing?'sound':'mute')+'<span>'+title+'</span>';
}
async function sound(effect){
  if(muted)return;
  const id=++soundRequest;
  const ok=await audio.play(level);
  if(id!==soundRequest)return;
  playing=ok;
  soundButton();
  if(!ok)toast('暫時無法播放，請再按一次音樂鍵。');
  else if(effect)audio.effect(effect);
}
function toggleMusic(){
  muted=playing;
  try{localStorage.setItem('chess-odyssey:mute',muted?'1':'0')}catch{}
  if(muted){
    soundRequest++;
    playing=false;audio.pause();soundButton();
  } else sound();
}
function header(){
  document.body.dataset.mode=mode;
  scene(levelOf(level));
  $('#top').innerHTML=`<div class="brand"><img src="crest.svg" alt=""><div>棋境遠征<small>CHESS ODYSSEY</small></div></div>
    <nav aria-label="遊戲工具">
      <button id="music" class="btn" data-do="music"></button>
      ${mode==='lobby'?button('history','<span>對局紀錄</span>','history','history'):button('home','<span>選對手</span>','home','home')}
      ${tool('help','遊戲說明','help')}
    </nav>`;
  $('#top .history')?.setAttribute('aria-label','對局紀錄');
  $('#top .home')?.setAttribute('aria-label','選對手');
  soundButton();
}
function stop(){
  work?.abort();
  stopEngine();
  thinking=false;
  selected=review=promotion=null;
  notice='';
  flip=false;
  modal.close();
  $('#toast').classList.remove('show');
}
function lobby(){
  stop();
  duel=null;
  mode='lobby';
  header();
  const resume=shelf.find(entry=>!entry.result);
  main.innerHTML=`<section class="lobby" aria-label="選擇 AI 對手">
    <div class="hero"><div class="hero-copy">
      <div id="profile" aria-live="polite"></div>
      <div class="pick" role="group" aria-label="選擇棋色">
      ${[['w','白棋先手'],['b','黑棋後手'],['random','隨機']].map(([c,label])=>
        `<button data-color="${c}" aria-pressed="${colour===c}">${c==='random'?icon('random'):'<i class="stone '+c+'"></i>'}${label}</button>`).join('')}
      </div>
      <div class="start-row">
        <button class="play" data-do="play">${icon('swords')}開始對戰 ${icon('arrow')}</button>
        ${resume?`<button data-resume="${resume.id}" class="resume">${icon('play')}繼續上局<small>Lv. ${num(resume.level)}</small></button>`:''}
      </div></div>
    </div>
    <section class="roster" aria-labelledby="choose">
      <h2 id="choose">選擇對手</h2>
      <div class="cards">${levels.map(l=>`<button class="card" data-level="${l.id}" aria-label="第 ${l.id} 級 ${l.title}" aria-pressed="${level===l.id}">
        ${portrait(l.id)}<b>${num(l.id)}</b>
        ${shelf.some(r=>r.level===l.id&&r.result==='win')?'<i aria-label="曾經獲勝">'+icon('crown')+'</i>':''}
        <span>${l.title}</span></button>`).join('')}</div>
    </section>
  </section>`;
  updateProfile();
  window.scrollTo(0,0);
}
function updateProfile(){
  const l=levelOf(level);
  scene(l);
  $('#profile').innerHTML=`<div class="realm"><strong>LV. ${num(level)}</strong> <i></i> ${l.realm}</div>
    <h1>${l.title}</h1>
    <p>「${l.quote}」</p>`;
  for(const card of main.querySelectorAll('[data-level]'))card.setAttribute('aria-pressed',String(level===+card.dataset.level));
  soundButton();
}
function history(){
  const date=new Intl.DateTimeFormat('zh-TW',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
  const list=shelf.map(entry=>`<div class="entry">
    ${portrait(entry.level)}
    <div><strong>Lv. ${num(entry.level)}　${levelOf(entry.level).title}</strong>
    <small>${date.format(entry.id)} · ${side(entry.player)} · ${entry.practiceFrom!=null?'重試 · ':''}${resultNames[entry.result]||'未完'}</small></div>
    <div class="row">
    ${entry.result?'':`<button class="btn" data-resume="${entry.id}">繼續</button>`}
    ${entry.moves.length?`<button class="btn gold" data-open="${entry.id}">覆盤</button>`:'<small>尚未走棋</small>'}</div>
  </div>`).join('');
  dialog('對局紀錄',`<p>保留這台裝置最近 20 局，可以接著下，也可以請 AI 覆盤。</p>
    ${list||'<p class="empty">還沒有棋譜。先挑個對手，走出第一步吧！</p>'}`);
}
function help(){
  const l=levelOf(level);
  dialog('遠征指南',`<div class="hint"><strong>Lv. ${num(level)}　${l.name} · ${l.realm}</strong><p>${l.tip}</p></div>
    <h3>怎麼走棋？</h3><p>白棋先走。點自己的棋子，再點圓點移動、點圓環吃子。也可以拖曳。王被將軍會亮紅燈，先把王救出來！</p>
    <h3>怎麼再試一次？</h3><p>按「悔棋」回到你出手前。回「選對手」會保留棋譜，在「對局紀錄」可以繼續。</p>
    <h3>怎麼看懂覆盤？</h3><p>走完第一步就能按「AI 覆盤」。選自己的棋步，按「建議走法」或「看最佳路線」看綠色箭頭。按「從這手重試」就能開新局練習，原局會保留在對局紀錄。分析在這台裝置上進行，結果供練習參考。</p>
    <h3>音樂與操作</h3><p>選關或開始對戰就會播放該關原創曲。按喇叭切換聲音。鍵盤可用方向鍵選格、Enter 落子，覆盤按左右鍵換步。</p>
    <details><summary>棋力與授權</summary><p>前四級使用入門策略，後六級及覆盤使用 Stockfish 19 Lite。等級代表遊戲難度，沒有對應正式積分。</p>
    <a href="../vendor/stockfish/Copying.txt" target="_blank" rel="noopener">GPLv3</a> · <a href="../vendor/stockfish/stockfish.js-v19.0.1-source.tar.gz" download>Stockfish.js 原始碼</a> · <a href="../vendor/stockfish/nn-61e7af4bb97d.nnue" download>評估網路</a> · <a href="../vendor/chess-LICENSE.txt" target="_blank" rel="noopener">chess.js</a></details>`);
}
function start(game){
  stop();
  duel=game;level=duel.level;mode='play';
  header();
  sound('start');
  main.innerHTML=`<div class="table"><section class="playing-field" aria-label="棋局">
    <div class="rival">${portrait(level)}<strong>Lv. ${num(level)}　${levelOf(level).title}</strong>
    <span><i class="stone ${duel.player==='w'?'b':'w'}"></i> AI 對手</span></div>
    <div class="frame" id="grid"></div>
    <div class="player"><i class="stone ${duel.player}"></i>你執${side(duel.player)[0]}棋<span id="turn"></span>${tool('flip','翻轉棋盤','flip')}</div>
  </section>
  <section class="hud"><div class="fight-title"><div class="realm">LV. ${num(level)}　·　${levelOf(level).realm}</div>
    <h1>${levelOf(level).title}</h1></div>
    <div class="dashboard">
      <div id="message" role="status"></div>
      <div id="moves"></div>
      <div class="actions" id="actions"></div>
    </div></section></div>`;
  window.scrollTo(0,0);
  render();
  if (duel.game.turn()!==duel.player) aiTurn();
}
function orientation(){return flip?(duel.player==='w'?'b':'w'):duel.player}
function turnText(){
  const {game,end,player}=duel;
  if(end)return resultNames[end.result]+' · '+end.reason;
  if(game.turn()!==player)return game.isCheck()?'將軍！對手在想…':'對手思考中…';
  return game.isCheck()?'被將軍！先救王':'輪到你了';
}
function moves(records,index,clickable){
  if(records.length===1)return '<small>棋譜會記在這裡</small>';
  const tag=clickable?'button':'span';
  return records.slice(1).map(({move},i)=>`${i%2?'':'<small>'+(i/2+1)+'.</small>'}<${tag} class="ply ${i+1===index?'active':''}" ${clickable?'data-ply="'+(i+1)+'"':''}>${move.san}</${tag}>`).join('');
}
function render(motion,focus){
  const {game,player,end,records}=duel;
  const last=records.at(-1).move;
  const grid=$('#grid');
  const active=document.activeElement?.dataset.square;
  grid.innerHTML=board(game,orientation(),{last,selected,interactive:!end,focus:focus||active});
  if(focus||active)grid.querySelector('[tabindex="0"]')?.focus({preventScroll:true});
  animateMove(grid,motion,orientation());
  const checked=game.isCheck() && !end;
  $('#turn').textContent=turnText();
  $('#turn').className=checked?'alarm':'';
  const detail=notice || (end?'用 AI 覆盤，找出這局的關鍵一手。':
    selected ? '已選 '+names[game.get(selected).type]+' '+selected+'，點亮起的格子走棋。':
    duel.practiceFrom===records.length-1?'回到第 '+Math.ceil(records.length/2)+' 回合。試試另一手，原局已保留。':
    last ? side(last.color)+' · '+names[last.piece]+' '+last.from+' → '+last.to :
    player==='w'?'試著點一枚兵或馬，再點落點。':'白棋先走，準備接招！');
  $('#message').innerHTML=`<h2 class="${checked?'alarm':''}">${turnText()}</h2><p>${detail}</p>`;
  const log=$('#moves');
  log.innerHTML=moves(records,records.length-1,false);
  log.scrollTop=log.scrollHeight;
  $('#actions').innerHTML=`${end?button('again','再來一局','swords'):button('undo','悔棋','undo','',!canUndo(duel))}
    ${button('review','AI 覆盤','chart','gold',records.length<2)}
    ${end?button('home','選對手','home'):button('quit','認輸','flag','',records.length<2)}`;
}
function playable(){return mode==='play' && !duel.end && !thinking && duel.game.turn()===duel.player}
function owns(sq){return playable() && duel.game.get(sq)?.color===duel.player}
function tap(sq,keyboard){
  if(!playable())return;
  const game=duel.game;
  notice='';
  if(selected===sq)selected=null;
  else if(owns(sq)){
    selected=sq;
    if(!game.moves({square:sq}).length)notice=game.isCheck()?'這枚棋無法解將，換別的試試。':'這枚棋暫時沒有路，試試別的棋子。';
  }else if(!selected)notice='先選一枚自己的'+side(duel.player)[0]+'棋。';
  else {
    const from=selected;
    const move=game.moves({square:from,verbose:true}).find(m=>m.to===sq);
    if(move?.promotion){
      promotion={from,to:sq};
      dialog('兵升變！選一枚新棋',`<div class="promote">${[...'qrbn'].map(p=>`<button data-promote="${p}"><img alt="" src="${flatArt(duel.player,p)}">${names[p]}</button>`).join('')}</div>`);
      return;
    }
    if(move){commit(move);return}
    notice=mistake(game,from,sq);
  }
  render(null,keyboard?sq:null);
}
boardInput(main,{tap,canDrag:owns,drag:(from,to)=>{if(owns(from)){selected=from;tap(to)}},position:orientation});
function commit(input){
  const move=playMove(duel,input);
  selected=null;notice='';
  save();
  render(move);
  if(duel.end){finish();return}
  audio.effect(duel.game.isCheck()?'check':move.captured?'capture':'move');
  if(duel.game.turn()!==duel.player) aiTurn();
}
async function aiTurn(){
  thinking=true;
  const controller=work=new AbortController();
  try {
    const [move]=await Promise.all([
      chooseMove(duel.game,level,{signal:controller.signal,onFallback:()=>toast('棋力引擎暫時無法使用，這一步由第 4 級代打。')}),
      new Promise(resolve=>setTimeout(resolve,540)),
    ]);
    if(controller.signal.aborted)return;
    thinking=false;
    if(move)commit(move);
  }catch(error){
    if(controller.signal.aborted)return;
    thinking=false;
    console.error(error);
    dialog('對手暫時停下來了',button('retry','再試一次','play','gold')+button('home','回選對手','home'));
  }
}
function finish(){
  const {end,records}=duel;
  audio.effect(end.result);
  const title={win:'挑戰成功！',loss:end.reason==='將死'?'你的王被將死了':'本局惜敗',draw:'平分秋色'}[end.result];
  dialog(title,`<p>Lv. ${num(level)}　${levelOf(level).title} · ${end.reason} · <span class="nowrap">${Math.ceil((records.length-1)/2)} 回合</span></p>
   <div class="end-buttons">${button('review','AI 覆盤','chart','gold')}${button('again','再來一局','swords')}
   ${end.result==='win' && level<10?button('next','挑戰下一級','arrow'):button('home','選對手','home')}</div>`);
}

function renderReview(){
  const {records,player}=duel;
  const {index,grades,advice}=review;
  const note=lesson(records,index,grades[index]);
  const planned=advice && note.from;
  const current=records[planned?index-1:index];
  const position=new Chess(current.fen);
  const n=records.length-1;
  const who=records[index].move.color===player?'你':'對手';
  $('#grid').innerHTML=board(position,orientation(),{last:planned?null:current.move,arrow:planned?note:null});
  $('#step').textContent='第 '+Math.ceil(index/2)+' 回合 · '+who+'執'+side(records[index].move.color)[0]+'棋';
  $('#prev').disabled=index<=1;
  $('#next').disabled=index>=n;
  $('#seek').value=index;
  $('#coach').innerHTML=`<div class="assessment">
    <b class="grade ${note.kind}">${note.label}</b><strong>${note.actual}</strong>
  </div>
  <p>${note.comment}</p>
  ${note.best?`<button class="suggest" data-do="advice" aria-pressed="${!!planned}">
    ${icon(planned?'undo':'sparkle')}<span>${planned?'看實際走法':note.actual===note.best?'看最佳路線':'建議走法'} <b>${planned?note.actual:note.best}</b></span>${icon('right')}</button>`:''}`;
  $('#phase').textContent=planned?'建議 · '+note.best:'實際走法';
  $('#practice').hidden=who!=='你';
  const strip=$('#review-list');
  strip.querySelector('.active')?.classList.remove('active');
  const cell=strip.querySelector('[data-ply="'+index+'"]');
  cell.classList.add('active');
  strip.scrollLeft=cell.offsetLeft-strip.clientWidth/2;
}
function navigate(index){
  if(mode!=='review' || index<1 || index>=duel.records.length)return;
  review.interacted=true;
  review.index=index;
  review.advice=false;
  renderReview();
}
async function beginReview(game){
  if(game.records.length<=1)return;
  stop();
  mode='review';duel=game;level=game.level;
  const {records,player}=duel;
  const n=records.length-1;
  review={index:Math.max(1,records.findIndex(r=>r.move?.color===player)),grades:[null],advice:false,interacted:false};
  const controller=work=new AbortController();
  header();
  if(playing)sound();
  main.innerHTML=`<div class="table review"><section class="playing-field">
    <div class="rival"><strong id="step"></strong><span id="phase"></span>${tool('flip','翻轉棋盤','flip')}</div>
    <div class="frame" id="grid"></div>
    <div class="scrubber">
      <button class="tool" id="prev" data-do="prev" aria-label="上一步">${icon('left')}</button>
      <input id="seek" type="range" aria-label="跳至棋步" min="1" max="${n}">
      <button class="tool" id="next" data-do="next" aria-label="下一步">${icon('right')}</button>
    </div>
  </section>
  <section class="hud"><div class="review-title"><span class="realm">LV. ${num(level)}　·　${levelOf(level).title}</span><h1>AI 覆盤</h1></div>
    <div class="dashboard">
      <div id="analysis" role="status">棋力引擎啟動中…</div>
      <div id="coach" aria-live="polite"></div>
      <div id="moments"></div>
      <div id="review-list">${moves(records,review.index,true)}</div>
      <div class="actions">
        <button id="practice" data-do="practice" class="btn">${icon('undo')}從這手重試</button>
        ${duel.end?button('again','再戰一局','swords','gold'):button('return','繼續對戰','play','gold')}
      </div>
    </div></section></div>`;
  $('#seek').addEventListener('input',e=>navigate(+e.target.value));
  window.scrollTo(0,0);
  renderReview();
  try {
    const grades=await analyze(records,{signal:controller.signal,onMove(grade,i,total){
      if(controller.signal.aborted)return;
      review.grades[i]=grade;
      $('#analysis').innerHTML='分析中　'+i+' / '+total+'<progress value="'+i+'" max="'+total+'"></progress>';
      if(i===review.index)renderReview();
    }});
    if(controller.signal.aborted)return;
    review.grades=grades;
    const moments=keyMoments(records,grades,player);
    const mine=grades.filter((g,i)=>g && records[i].move.color===player);
    const good=mine.filter(m=>['top','excellent','good'].includes(m.kind)).length;
    $('#analysis').textContent=!mine.length?'分析完成 · 這局你還沒走棋':good?
      `分析完成　你的 ${mine.length} 手中有 ${good} 手好棋`:'分析完成　看看哪一步可以換個走法。';
    if(moments.length){
      $('#moments').innerHTML='<strong>值得重看</strong>'+moments.map(i=>`<button class="jump" data-ply="${i}">第 ${Math.ceil(i/2)} 回合</button>`).join('');
      if(!review.interacted)review.index=moments[0];
    }
    renderReview();
  }catch(error){
    if(controller.signal.aborted)return;
    $('#analysis').innerHTML='分析中斷，可先回看棋譜。'+button('review','重試','flip');
    console.warn(error);
  }
}
const actions={
  home:lobby,help,history,music:toggleMusic,dismiss:()=>modal.close(),
  play:()=>start(newDuel(level,colour==='random'?(Math.random()<.5?'w':'b'):colour)),
  again:()=>start(newDuel(level,duel.player)),
  next:()=>mode==='review'?navigate(review.index+1):start(newDuel(level+1,duel.player)),
  prev:()=>navigate(review.index-1),
  return:()=>start(duel),
  retry:()=>{modal.close();aiTurn()},
  review:()=>beginReview(duel),
  practice:()=>start(retryFrom(duel,review.index)),
  advice:()=>{review.advice=!review.advice;review.interacted=true;renderReview()},
  flip:()=>{flip=!flip;mode==='review'?renderReview():render()},
  undo:()=>{
    if(!canUndo(duel))return;
    work?.abort();
    thinking=false;selected=null;notice='';
    undoTurn(duel);
    save();render();
  },
  quit:()=>dialog('要認輸嗎？','<p>這局會記為惜敗。想休息一下，也可以選「保留進度」離開。</p><div class="end-buttons">'+button('dismiss','繼續下棋','play','gold')+button('home','保留進度','home')+button('resign','確定認輸','flag')+'</div>'),
  resign:()=>{
    stop();
    duel.end=outcome(duel.game,duel.player,true);
    save();render();finish();
  },
};
document.addEventListener('click',event=>{
  const btn=event.target.closest('button');
  if(!btn || btn.disabled)return;
  const d=btn.dataset;
  if(d.level){
    level=+d.level;
    updateProfile();
    sound('select');
  }else if(d.color){
    colour=d.color;
    for(const el of main.querySelectorAll('[data-color]'))el.setAttribute('aria-pressed',String(el===btn));
    audio.effect('select');
  }else if(d.resume || d.open){
    try{
      const game=unpack(shelf.find(g=>g.id===Number(d.resume||d.open)));
      if(d.resume)start(game);else beginReview(game);
    }catch{modal.close();toast('這份棋譜無法讀取，請改選其他對局。')}
  }else if(d.promote && playable() && promotion){
    modal.close();
    const step={...promotion,promotion:d.promote};
    promotion=null;
    commit(step);
  }else if(d.ply)navigate(+d.ply);
  else if(Object.hasOwn(actions,d.do)) actions[d.do]();
});
document.addEventListener('keydown',e=>{
  if(modal.open || e.metaKey || e.ctrlKey || e.altKey || e.target.matches('input'))return;
  if(mode==='review' && ['ArrowRight','ArrowLeft'].includes(e.key)){
    e.preventDefault();
    navigate(review.index+(e.key==='ArrowRight'?1:-1));
  }else if(mode==='play' && e.key==='Escape' && selected){
    selected=null;notice='';render();
  }else if(mode==='lobby' && ['ArrowRight','ArrowLeft'].includes(e.key)){
    e.preventDefault();
    level=(level-1+(e.key==='ArrowRight'?1:9))%10+1;
    updateProfile();
    main.querySelector('[data-level="'+level+'"]').focus({preventScroll:true});
    sound('select');
  }
});
lobby();
