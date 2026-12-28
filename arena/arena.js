import {Chess} from '../vendor/chess.js';
import {levels,levelOf,names,num,side} from './levels.js?v=5';
import {createMusic,trackNames} from './music.js?v=7';
import {runAwakening} from './cinema.js?v=1';
import {icon,scenery} from './art.js?v=5';
import {newDuel,playMove,undoTurn,canUndo,remember,validEntry,unpack,outcome,mistake,retryFrom} from './duel.js?v=5';
import {chooseMove,stopEngine} from './engine.js?v=5';
import {analyze,keyMoments,lesson} from './review.js';
import {boardInput} from './board.js?v=4';
import {createView} from './view.js?v=5';
import {dailyPuzzle} from './daily.js?v=3';
import {createGrowth} from './growth.js?v=5';
import {createParty,adviceFrom,feat,companionName,pinMessage} from './companions.js?v=5';
import {today,journal,partyPage} from './journal.js?v=5';
import {dawn,entrance,acknowledge,legend,epilogue,runOpening,examplePage,demonstrate} from './prologue.js?v=6';
import {flatArt} from './figures.js';
import {awakenedKing,bossWin,bossBar,updateBossBar,phasePicker,reveal} from './boss.js?v=3';
import {previewStorage,previewPage,finalMove} from './preview.js?v=1';

const $=s=>document.querySelector(s);
const main=$('#content'), modal=$('dialog'), audio=createMusic(), scene=scenery();
const archiveKey='chess-odyssey:games:1';
const resultNames={win:'勝利',loss:'惜敗',draw:'和棋'};
// 八種棋共用的學生入口。
const gamesHome='https://yangyang-shengming.github.io/board-hub/';
const params=new URLSearchParams(location.search);
const developer=params.get('dev')==='awakening';
const initial=levelOf(Number(params.get('level')));
let shelf=[],level=initial.id,colour='w',mode='lobby',duel,selected,notice='',thinking=false;
let muted=false,playing=false,soundRequest=0,work,review,toastTimer,flip=false,promotion;
let storage,challenge,background,unavailable=false,animation=0,skillMoment='',partnerLine='';
let closeOpening,guided=false,trial=false,previewFen,film;
try {
  storage=developer?previewStorage():localStorage;
  muted=storage.getItem('chess-odyssey:mute')==='1';
  const data=JSON.parse(storage.getItem(archiveKey));
  if(Array.isArray(data))shelf=data.filter(validEntry).slice(0,20);
} catch {}
const growth=createGrowth(storage),party=createParty(storage,shelf);
let secondForm=false;
const rival=()=>secondForm?awakenedKing:levelOf(level);
const duelName=g=>g.awakened?'覺醒魔王':'Lv. '+num(g.level)+'　'+levelOf(g.level).title;
function setScene(){
  document.body.toggleAttribute('data-awakened',secondForm);
  scene(mode==='prologue'?dawn:rival());
}
growth.seed(shelf);
const normalView=createView({tap,toast,storage});
let view=normalView;
const stats=()=>growth.snapshot(today());
function toast(line) {
  const box=$('#toast');
  box.textContent=line;box.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>box.classList.remove('show'),3400);
}
function save() {
  if(trial)return;
  try {
    const latest=JSON.parse(storage.getItem(archiveKey));
    if(Array.isArray(latest))shelf=latest.filter(validEntry).slice(0,20);
  }catch{}
  shelf=remember(shelf,duel);
  try {storage.setItem(archiveKey,JSON.stringify(shelf))}
  catch {toast('裝置無法儲存，這局只保留到關掉分頁。')}
}
const button=(key,title,glyph='',cls='',disabled=false)=>`<button data-do="${key}" class="btn ${cls}" ${disabled?'disabled':''}>${glyph?icon(glyph):''}${title}</button>`;
const tool=(key,label,glyph,disabled=false)=>`<button class="tool" data-do="${key}" aria-label="${label}" title="${label}" ${disabled?'disabled':''}>${icon(glyph)}</button>`;
const portrait=(id,awake=false)=>`<img class="portrait" alt="" src="art/face-${awake?'awakened':levelOf(id).art}.webp">`;
function dialog(title,body){
  if(film){
    endFilm();
    if(playing)sound();
  }
  modal.innerHTML=`<div class="modal-head"><h2 id="dialog-title">${title}</h2>${tool('dismiss','關閉','close')}</div>${body}`;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
function musicArt(){
  if(mode==='prologue')return 1;
  if(secondForm||film)return 11;
  return levelOf(level).art;
}
function soundButton(){
  const title=playing?trackNames[musicArt()-1]:'開啟音樂';
  for(const control of document.querySelectorAll('[data-do=music]')){
    control.setAttribute('aria-pressed',String(playing));
    control.setAttribute('aria-label',playing?(film&&!film.ready?'關閉音樂':'關閉音樂 · '+title):'開啟音樂');
    control.innerHTML=icon(playing?'sound':'mute')+'<span>'+title+'</span>';
  }
}
async function sound(effect,options){
  if(muted)return;
  const id=++soundRequest;
  const ok=await audio.play(musicArt(),options);
  if(id!==soundRequest)return;
  playing=ok;
  soundButton();
  if(!ok)toast('暫時無法播放，請再按一次音樂鍵。');
  else if(effect)audio.effect(effect);
}
function toggleMusic(){
  muted=playing;
  try{storage.setItem('chess-odyssey:mute',muted?'1':'0')}catch{}
  if(muted){
    soundRequest++;
    playing=false;audio.pause();soundButton();
  } else if(film&&!film.ready)sound(null,{restart:true,cinematic:true,elapsedSeconds:film.elapsed()});
  else sound(null,film?{restart:true}:undefined);
}
function header(){
  document.body.dataset.mode=mode;
  document.body.toggleAttribute('data-trial',trial);
  const reading=mode==='story'||mode==='prologue';
  if(mode!=='lobby')secondForm=(mode==='play'||mode==='review')&&duel.awakened;
  setScene();
  if(developer){
    $('#top').innerHTML=`<div class="brand"><img src="crest.svg" alt=""><div>開發者模式<small>不影響正式存檔</small></div></div>
      <nav aria-label="試播工具">
        ${mode==='preview'?'':'<button id="music" class="btn" data-do="music"></button>'+button('home','回試播','left')}
        <a class="btn" href="?level=10">回正式版</a>
      </nav>`;
    soundButton();
    return;
  }
  $('#top').innerHTML=`<div class="brand"><img src="crest.svg" alt=""><div>棋境遠征<small>CHESS ODYSSEY</small></div></div>
    ${mode==='lobby'?`<div class="journey-nav">
      <button data-do="games">${icon('left')}回到選棋</button>
      <button data-do="prologue">${icon('book')}遠征序章</button>
      <button data-do="daily">${icon(stats().today?'check':'sun')}每日挑戰</button>
      <button data-do="growth">${icon('chart')}成長紀錄</button>
      <button data-do="party">${icon('party')}遠征夥伴</button>
    </div>`:''}
    <nav aria-label="遊戲工具">
      ${mode==='lobby'?button('guide','新手導覽','compass','nav-guide'):''}
      ${mode==='prologue'?'<button class="btn back-cover" data-do="games" aria-label="回到選棋">'+icon('left')+'<span>回到選棋</span></button>':''}
      ${mode==='story'?'<button class="btn back-cover" data-do="prologue" aria-label="回序章">'+icon('book')+'<span>回序章</span></button>':''}
      <button id="music" class="btn" data-do="music"></button>
      ${trial?button('endTrial','回故事','left','skip'):reading?`<button data-do="home" class="btn skip">直接選對手 ${icon('arrow')}</button>`:
        (mode==='lobby'?button('history','<span>對局紀錄</span>','history','history'):button('home','<span>選對手</span>','home','home'))+
        tool('help','遊戲說明','help')}
    </nav>`;
  $('#top .history')?.setAttribute('aria-label','對局紀錄');
  $('#top .home')?.setAttribute('aria-label','選對手');
  soundButton();
}
function stop(){
  endFilm();
  closeOpening?.();closeOpening=null;
  work?.abort();
  background?.abort();
  animation++;
  view.close();
  stopEngine();
  thinking=false;
  selected=review=promotion=challenge=null;
  notice=partnerLine=skillMoment='';
  flip=false;
  modal.close();
  $('#toast').classList.remove('show');
}
function previewHome(){
  stop();
  soundRequest++;audio.pause();playing=false;
  mode='preview';level=10;duel=null;
  header();
  main.innerHTML=previewPage();
  window.scrollTo(0,0);
}
function lobby(){
  if(developer)return previewHome();
  guided=false;
  stop();
  duel=null;
  mode='lobby';
  header();
  const resume=shelf.find(entry=>!entry.result&&(!entry.awakened||party.has(10)));
  main.innerHTML=`<section class="lobby" aria-label="選擇 AI 對手">
    <div class="hero"><div class="hero-copy">
      <div id="profile" aria-live="polite"></div>
      <div class="pick" role="group" aria-label="選擇棋色">
      ${[['w','白棋先手'],['b','黑棋後手'],['random','隨機']].map(([c,label])=>
        `<button data-color="${c}" aria-pressed="${colour===c}">${c==='random'?icon('random'):'<i class="stone '+c+'"></i>'}${label}</button>`).join('')}
      </div>
      <div class="start-row">
        <button class="play" data-do="play">${icon('swords')}<span>開始對戰</span>${icon('arrow')}</button>
        ${resume?`<button data-resume="${resume.id}" class="resume">${icon('play')}繼續上局<small>${resume.awakened?'覺醒魔王':'Lv. '+num(resume.level)}</small></button>`:''}
      </div></div>
    </div>
    <section class="roster" aria-labelledby="choose">
      <h2 id="choose">選擇對手</h2>
      <div class="cards">${levels.map(l=>`<button class="card" data-level="${l.id}" aria-label="第 ${l.id} 級 ${l.title}${l.id===10&&party.has(10)?'，可挑戰覺醒魔王':''}" aria-pressed="${level===l.id}">
        ${portrait(l.id)}<b>${num(l.id)}</b>
        ${party.has(l.id)?'<i aria-label="已成為夥伴">'+icon('crown')+'</i>':''}
        <span>${l.title}</span></button>`).join('')}</div>
    </section>
  </section>`;
  updateProfile();
  window.scrollTo(0,0);
  autoReview();
}
function updateProfile(){
  const l=rival();
  setScene();
  $('#profile').innerHTML=`<div class="realm"><strong>${secondForm?'隱藏挑戰':'LV. '+num(level)}</strong> <i></i> ${l.realm}</div>
    <h1>${l.title}</h1>
    <p>「${l.quote}」</p>
    ${secondForm?'<div class="boss-limit">最高棋力 · 每手約 3 秒 · 不計入主線</div>':`<div class="chapter-actions">
      <button data-do="story">${icon('book')}${l.chapter}${icon('right')}</button>
      <span>${l.skill}</span>
    </div>`}
    ${level===10&&party.has(10)?phasePicker(secondForm,party.defeatedAwakened):''}`;
  $('.play span').textContent=secondForm?'挑戰覺醒魔王':'開始對戰';
  const boss=main.querySelector('[data-level="10"]');
  boss.querySelector('img').src='art/face-'+(secondForm?'awakened':'10')+'.webp';
  boss.querySelector('span').textContent=secondForm?'覺醒魔王':'終極魔王';
  for(const card of main.querySelectorAll('[data-level]'))card.setAttribute('aria-pressed',String(level===+card.dataset.level));
  soundButton();
}
function history(){
  const date=new Intl.DateTimeFormat('zh-TW',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
  const list=shelf.map(entry=>`<div class="entry">
    ${portrait(entry.level,entry.awakened)}
    <div><strong>${duelName(entry)}</strong>
    <small>${date.format(entry.id)} · ${side(entry.player)} · ${entry.practiceFrom!=null?'重試 · ':''}${resultNames[entry.result]||'未完'}</small></div>
    <div class="row">
    ${entry.result?'':`<button class="btn" data-resume="${entry.id}">繼續</button>`}
    ${entry.moves.length?`<button class="btn gold" data-open="${entry.id}">覆盤</button>`:'<small>尚未走棋</small>'}</div>
  </div>`).join('');
  dialog('對局紀錄',`<p>保留這台裝置最近 20 局，可以接著下，也可以請 AI 覆盤。</p>
    ${list||'<p class="empty">還沒有棋譜。先挑個對手，走出第一步吧！</p>'}`);
}
function help(){
  const l=rival();
  dialog('遠征指南',`<div class="hint"><strong>${secondForm?'覺醒魔王':'Lv. '+num(level)}　${l.name} · ${l.realm}</strong><p>${l.tip}</p>
    ${level===10?'<p>每枚敵棋代表一格血量。只要將死對方，血條就會歸零，不必吃光他的棋子。</p>':''}
    ${party.has(10)?'<p>已解鎖覺醒戰。回到第 10 級就能切換形態，勝負不影響主線進度。</p>':''}</div>
    <h3>怎麼走棋？</h3><p>白棋先走。點自己的棋子，再點圓點移動、點圓環吃子。王被將軍會亮紅燈，先把王救出來！3D 可以拖曳轉視角，吃子時可略過動畫。切到 2D 就能拖曳棋子或用鍵盤走棋。</p>
    <h3>故事從哪裡開始？</h3><p>點「新手導覽」，跟著亮光敲響黎明之鐘，再找橘貓。第一章按「看示範」和「走一步看結果」，就能親手試走和覆盤。</p>
    <h3>怎麼帶夥伴？</h3><p>一般對戰贏一次，守關者就會加入。到「遠征夥伴」選一位同行，輪到你時看看他的提醒。再戰同一位夥伴時，他會回到對面。練習和重試局不計戰績。</p>
    <h3>每天怎麼練？</h3><p>「每日挑戰」每天換一個棋局。「成長紀錄」整理戰績和常犯錯誤，點「練這題」就能重走自己的棋局。資料存在目前的瀏覽器，清除網站資料會一起清除進度。</p>
    <h3>怎麼再試一次？</h3><p>按「悔棋」回到你出手前。回「選對手」會保留棋譜，在「對局紀錄」可以繼續。</p>
    <h3>怎麼看懂覆盤？</h3><p>走完第一步就能按「AI 覆盤」。選自己的棋步，按「建議走法」或「看最佳路線」看綠色箭頭。按「從這手重試」就能開新局練習，原局會保留在對局紀錄。分析在這台裝置上進行，結果供練習參考。</p>
    <h3>音樂與操作</h3><p>選關或開始對戰就會播放該關原創曲。按喇叭切換聲音。鍵盤可用方向鍵選格、Enter 落子，覆盤按左右鍵換步。</p>
    <details><summary>棋力與授權</summary><p>主線十級從練習走法開始，逐步加強吃子、回吃與防守。AI 覆盤與最高棋力挑戰使用 Stockfish 19 Lite。等級代表遊戲難度，沒有對應正式積分。</p>
    <a href="../vendor/stockfish/Copying.txt" target="_blank" rel="noopener">GPLv3</a> · <a href="../vendor/stockfish/stockfish.js-v19.0.1-source.tar.gz" download>Stockfish.js 原始碼</a> · <a href="../vendor/stockfish/nn-61e7af4bb97d.nnue" download>評估網路</a> · <a href="../vendor/chess-LICENSE.txt" target="_blank" rel="noopener">chess.js</a></details>`);
}
function start(game){
  if(game.awakened&&!party.has(10))return toast('先在正式對戰中打贏第 10 級。');
  if(game.level===10&&!game.awakened)preloadFinale();
  stop();
  if(!trial)guided=false;
  duel=game;level=duel.level;mode='play';
  for(const {move} of duel.records.slice(1))if(move.color===duel.player&&!skillMoment)skillMoment=feat(level,move);
  header();
  sound(duel.awakened?'awaken':'start');
  main.innerHTML=`<div class="table"><section class="playing-field" aria-label="棋局">
    <div class="rival">${portrait(level,duel.awakened)}${level===10?bossBar(duel.awakened):'<strong>'+duelName(duel)+'</strong>'}
    <span>${view.buttons()}</span></div>
    <div class="frame" id="grid"></div>
    <div class="player"><i class="stone ${duel.player}"></i>你執${side(duel.player)[0]}棋<span id="turn"></span>${tool('flip','翻轉棋盤','flip')}</div>
  </section>
  <section class="hud"><div class="fight-title"><div class="realm">${secondForm?'隱藏挑戰':'LV. '+num(level)}　·　${rival().realm}</div>
    <h1>${rival().title}</h1></div>
    <div class="dashboard">
      <div id="message" role="status"></div>
      <div id="companion"></div>
      <div id="moves"></div>
      <div class="actions" id="actions"></div>
    </div></section></div>`;
  window.scrollTo(0,0);
  const ready=render();
  if (duel.game.turn()!==duel.player) aiTurn(ready);
}
function orientation(){
  const player=mode==='task'?challenge.side:duel.player;
  return flip?(player==='w'?'b':'w'):player;
}
function turnText(){
  const {game,end,player}=duel;
  if(end)return resultNames[end.result]+' · '+end.reason;
  if(game.turn()!==player)return game.isCheck()?'將軍！對手在想…':duel.awakened?'魔王全力推演中…':'對手思考中…';
  return game.isCheck()?'被將軍！先救王':'輪到你了';
}
function moves(records,index,clickable){
  if(records.length===1)return '<small>棋譜會記在這裡</small>';
  const tag=clickable?'button':'span';
  return records.slice(1).map(({move},i)=>`${i%2?'':'<small>'+(i/2+1)+'.</small>'}<${tag} class="ply ${i+1===index?'active':''}" ${clickable?'data-ply="'+(i+1)+'"':''}>${move.san}</${tag}>`).join('');
}
function render(motion,focus,selection){
  const {game,player,end,records}=duel;
  const last=records.at(-1).move;
  if(level===10&&!selection)updateBossBar($('.boss-bar'),duel);
  const done=view.draw(game,orientation(),{last,selected,interactive:!end,focus,motion,...selection});
  const checked=game.isCheck() && !end;
  $('#turn').textContent=turnText();
  $('#turn').className=checked?'alarm':'';
  const finishing=developer&&!end&&!duel.awakened&&game.fen()===previewFen;
  if(finishing&&!selected)$('#grid [data-square=h5]')?.classList.add('cue-square');
  if(finishing&&selected==='h5')$('#grid [data-square=f7]')?.classList.add('cue-square');
  const detail=notice || (end?'用 AI 覆盤，找出這局的關鍵一手。':
    finishing&&!selected?'點亮起的白后（h5），準備將死魔王。':
    finishing&&selected==='h5'?'吃掉 f7 的黑兵，看看魔王的血條！':
    selected ? '已選 '+names[game.get(selected).type]+' '+selected+'，點亮起的格子走棋。':
    duel.practiceFrom===records.length-1?'回到第 '+Math.ceil(records.length/2)+' 回合。試試另一手，原局已保留。':
    last ? side(last.color)+' · '+names[last.piece]+' '+last.from+' → '+last.to :
    trial?'我們來搶棋盤中央的格子。':level===10?'一枚敵棋一格血，將死就歸零！':player==='w'?'點棋再點落點。3D 拖曳轉視角，2D 可拖棋。':'白棋先走，準備接招！');
  $('#message').innerHTML=`<h2 class="${checked?'alarm':''}">${turnText()}</h2><p>${detail}</p>`;
  if(selection)return done;
  const log=$('#moves');
  log.innerHTML=moves(records,records.length-1,false);
  log.scrollTop=log.scrollHeight;
  $('#actions').innerHTML=`${end?button('again','再來一局','swords'):button('undo','悔棋','undo','',!canUndo(duel))}
    ${button('review','AI 覆盤','chart','gold',records.length<2)}
    ${end?button('home',developer?'回試播':'選對手','home'):button('quit','認輸','flag','',records.length<2)}`;
  if(trial)guideMove();else companion();
  return done;
}
// Reuse the actual board, move rules, opponent and analysis. Keep this short
// lesson out of the archive, recruit list, growth stats and camera preferences.
function guideMove(){
  const ready=duel.records.length>2;
  const waiting=duel.records.length===2;
  const square=selected?'e4':'e2';
  const hint=ready?'橘貓回了一手！點發光的「AI 覆盤」，看看剛才那一步。':
    waiting?'白兵站上中心了，換橘貓走棋。':selected?'點發光的 e4，讓白兵前進兩格，搶下中心。':'先點發光的白兵。牠就在白王前面的 e2。';
  $('#companion').innerHTML='<strong>橘貓帶路 · 練習不計戰績</strong><p>'+hint+'</p>';
  const reviewButton=$('#actions [data-do=review]');
  reviewButton.disabled=!ready;
  const target=ready?reviewButton:waiting?null:$('#grid [data-square="'+square+'"]');
  if(target){
    target.classList.add('lit');
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'nearest',behavior:'instant'});
  }
}
function endTrial(){
  if(!trial)return;
  stop();
  trial=false;
  view=normalView;
  readChapter(1);
}
function companion(){
  const id=party.active;
  const mentor=id&&id!==level&&!duel.end?id:null;
  const l=rival();
  let line=skillMoment?'達成 · '+skillMoment:l.mission;
  if(mentor&&duel.game.turn()===duel.player){
    partnerLine ||= adviceFrom(id,duel.game);
    line=partnerLine;
  }
  $('#companion').innerHTML=`<button data-do="party" aria-label="選擇同行夥伴">${mentor?portrait(id):icon('compass')}
    <span>${mentor?companionName(id)+' · 同行中':'本關任務 · '+l.skill}</span>
    ${mentor?`<small class="mission">${skillMoment?'✓ ':''}${l.skill}</small>`:''}${icon('right')}</button>
    <p>${line}</p>`;
}
function playable(){return mode==='play' && !duel.end && !thinking && duel.game.turn()===duel.player}
function owns(sq){return mode==='task'?(!challenge.done&&challenge.game.get(sq)?.color===challenge.game.turn()):playable() && duel.game.get(sq)?.color===duel.player}
function tap(sq,keyboard){
  if(mode==='task')return taskTap(sq,keyboard);
  if(!playable())return;
  if(trial&&(duel.records.length>1||sq!==(selected?'e4':'e2'))){
    toast(duel.records.length>1?'點「AI 覆盤」看看第一步。':'試試發光的 '+(selected?'e4':'e2')+'。');
    return;
  }
  const game=duel.game;
  let targets;
  notice='';
  if(selected===sq)selected=null;
  else if(owns(sq)){
    selected=sq;
    targets=game.moves({square:sq,verbose:true});
    if(!targets.length)notice=game.isCheck()?'這枚棋無法解將，換別的試試。':pinMessage(game,sq)||'這枚棋暫時沒有路，試試別的棋子。';
  }else if(!selected)notice='先選一枚自己的'+side(duel.player)[0]+'棋。';
  else {
    const from=selected;
    targets=game.moves({square:from,verbose:true});
    const move=targets.find(m=>m.to===sq);
    if(move?.promotion){
      promote(from,sq,duel.player);
      return;
    }
    if(move){commit(move);return}
    notice=pinMessage(game,from,sq)||mistake(game,from,sq);
  }
  render(null,keyboard?sq:null,trial||developer?null:{selectionOnly:true,targets});
}
boardInput(main,{tap,canDrag:s=>!trial&&owns(s),drag:(from,to)=>{if(owns(from)){selected=from;tap(to)}},position:orientation});
function commit(input){
  const move=playMove(duel,input);
  selected=null;notice=partnerLine='';
  if(move.color===duel.player&&!skillMoment)skillMoment=feat(level,move);
  save();
  const ticket=++animation;
  const done=render(move);
  if(duel.end){
    modal.close();
    const won=award();
    Promise.resolve(done).then(()=>{if(ticket===animation)finish(won)});
    return;
  }
  audio.effect(duel.game.isCheck()?'check':move.captured?'capture':'move');
  if(duel.game.turn()!==duel.player) aiTurn(done);
}
async function aiTurn(done){
  thinking=true;
  const controller=work=new AbortController();
  try {
    const [move]=await Promise.all([
      // A recruit must be earned against the selected difficulty. Keep the
      // current game available to retry instead of awarding a substitute win.
      chooseMove(duel.game,level,{signal:controller.signal,awakened:duel.awakened}),
      new Promise(resolve=>setTimeout(resolve,540)),
      done,
    ]);
    if(controller.signal.aborted)return;
    thinking=false;
    if(move)commit(move);
  }catch(error){
    if(controller.signal.aborted)return;
    thinking=false;
    console.error(error);
    dialog('對手暫時停下來了','<p>這步棋沒有算完。可重試這一步，或回選單玩主線十關。</p><div class="end-buttons">'+button('retry','再試一次','play','gold')+button('home','回選對手','home')+'</div>');
    $('#message').innerHTML='<p>對手暫停出招，請重試這一步。</p>'+button('retry','再試一次','play','gold');
  }
}
function award(){
  growth.record(duel);
  const won=party.enlist(duel);
  autoReview();
  return won;
}
function preloadFinale(){
  for(const art of ['dawn','awakened'])new Image().src='art/'+art+'.webp';
}
function endFilm(){
  if(!film)return;
  film.stop();
  film=null;
  modal.replaceChildren();
}
function showAwakening(won){
  endFilm();
  const controls=developer?button('preview','重播動畫','undo')+button('backPreview','回試播','left'):
    button('review','AI 覆盤','chart')+button('home','稍後再戰','home')+nextStory();
  modal.innerHTML=reveal(won,party,developer,controls);
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
  film=runAwakening(modal.querySelector('.reveal'),soundButton);
  soundButton();
  sound(null,{restart:true,cinematic:true});
}
modal.addEventListener('close',()=>{
  if(modal.open||!film)return;
  endFilm();
  if(mode==='preview'){
    soundRequest++;audio.pause();playing=false;
  }else if(mode==='play'&&!secondForm&&duel.end&&!muted)sound();
});
function finish(won){
  const {end,records}=duel;
  if(bossWin(duel)&&!duel.awakened){
    showAwakening(won);
    return;
  }
  audio.effect(end.result);
  const title={win:'挑戰成功！',loss:end.reason==='將死'?'你的王被將死了':'本局惜敗',draw:'平分秋色'}[end.result];
  dialog(won?'新夥伴加入！':bossWin(duel)?'黑日王冠，屬於你了！':title,`<p>${duelName(duel)} · ${end.reason} · <span class="nowrap">${Math.ceil((records.length-1)/2)} 回合</span></p>
   ${bossWin(duel)?'<p class="black-sun">'+icon('crown')+'「這一步，連我都沒看見。王座是你的了。」</p>':''}
   ${duel.awakened&&end.result!=='win'?'<p>主線已通關，隨時能回第 10 級再戰。</p>':''}
   ${skillMoment?`<p class="achieved">本局用過「${levelOf(level).skill}」 · ${skillMoment}</p>`:''}
   ${won?`<div class="joined">${portrait(level)}<strong>${companionName(level)} · 鐘聲 ${party.count} / 10</strong><p>「${levelOf(level).oath}」</p>
    ${party.active===level?'<strong class="invited">已加入隊伍，下一局見！</strong>':`<button data-ally="${level}" class="btn gold">${icon('party')}帶我同行</button>`}</div>`:''}
   ${end.result==='win'&&duel.practiceFrom==null&&!duel.awakened?nextStory():''}
   <div class="end-buttons">${button('review','AI 覆盤','chart','gold')}${button('again','再來一局','swords')}
   ${end.result==='win' && level<10?button('next','挑戰下一級','arrow'):button('home',developer?'回試播':'選對手','home')}</div>`);
}

function nextStory(){
  if(party.count===levels.length)return button('party','讀終章 · 黎明再臨','book','continue-story');
  const next=level<levels.length?level+1:levels.find(l=>!party.has(l.id)).id;
  return `<button class="btn continue-story" data-chapter="${next}">${icon('book')}讀第 ${next} 章 · ${levelOf(next).chapter}${icon('right')}</button>`;
}

function renderReview(motion){
  const {records,player}=duel;
  const {index,grades,advice}=review;
  const note=lesson(records,index,grades[index]);
  const planned=advice && note.from;
  const current=records[planned?index-1:index];
  const position=new Chess(current.fen);
  const n=records.length-1;
  const who=records[index].move.color===player?'你':'對手';
  view.draw(position,orientation(),{last:planned?null:current.move,arrow:planned?note:null,motion});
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
  if(!trial)$('#practice').hidden=who!=='你';
  const strip=$('#review-list');
  strip.querySelector('.active')?.classList.remove('active');
  const cell=strip.querySelector('[data-ply="'+index+'"]');
  cell.classList.add('active');
  strip.scrollLeft=cell.offsetLeft-strip.clientWidth/2;
}
function navigate(index){
  if(mode!=='review' || index<1 || index>=duel.records.length)return;
  review.interacted=true;
  const next=index===review.index+1&&!review.advice;
  review.index=index;
  review.advice=false;
  renderReview(next?duel.records[index].move:null);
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
    <div class="rival"><strong id="step"></strong><span>${view.buttons()}</span>${tool('flip','翻轉棋盤','flip')}</div>
    <div class="frame" id="grid"></div>
    <div class="scrubber">
      <button class="tool" id="prev" data-do="prev" aria-label="上一步">${icon('left')}</button>
      <input id="seek" type="range" aria-label="跳至棋步" min="1" max="${n}">
      <button class="tool" id="next" data-do="next" aria-label="下一步">${icon('right')}</button>
    </div>
  </section>
  <section class="hud"><div class="review-title"><span class="realm">${duelName(duel)}</span><h1>AI 覆盤</h1></div>
    <div class="dashboard">
      <div id="analysis" role="status">棋力引擎啟動中…</div>
      <div id="phase"></div>
      <div id="coach" aria-live="polite"></div>
      <div id="moments"></div>
      <div id="review-list">${moves(records,review.index,true)}</div>
      <div class="actions">
        ${trial?button('endTrial','回故事，找下一位夥伴','book','gold'):
          `<button id="practice" data-do="practice" class="btn">${icon('undo')}從這手重試</button>`+
          (duel.end?button('again','再戰一局','swords','gold'):button('return','繼續對戰','play','gold'))}
      </div>
    </div></section></div>`;
  $('#seek').addEventListener('input',e=>navigate(+e.target.value));
  window.scrollTo(0,0);
  renderReview();
  if(trial)$('#analysis').scrollIntoView({block:'nearest'});
  try {
    const grades=await analyze(records,{signal:controller.signal,onMove(grade,i,total){
      if(controller.signal.aborted)return;
      review.grades[i]=grade;
      $('#analysis').innerHTML='分析中　'+i+' / '+total+'<progress value="'+i+'" max="'+total+'"></progress>';
      if(i===review.index)renderReview();
    }});
    if(controller.signal.aborted)return;
    review.grades=grades;
    unavailable=false;
    if(!trial)growth.review(duel,grades);
    const moments=keyMoments(records,grades,player);
    const mine=grades.filter((g,i)=>g && records[i].move.color===player);
    const good=mine.filter(m=>['top','excellent','good'].includes(m.kind)).length;
    $('#analysis').textContent=!mine.length?'分析完成 · 這局你還沒走棋':good?
      `分析完成　你的 ${mine.length} 手中有 ${good} 手好棋`:'分析完成　看看哪一步可以換個走法。';
    if(moments.length){
      $('#moments').innerHTML='<strong>值得重看</strong>'+moments.map(i=>`<button class="jump" data-ply="${i}">第 ${Math.ceil(i/2)} 回合</button>`).join('');
      if(!review.interacted)review.index=moments[0];
    }
    if(!trial&&duel.practiceFrom==null&&!duel.awakened)$('#analysis').insertAdjacentHTML('beforeend','<button data-do="growth">成長紀錄 ›</button>');
    renderReview();
  }catch(error){
    if(controller.signal.aborted)return;
    $('#analysis').innerHTML='分析中斷，可先回看棋譜。'+button('review','重試','flip');
    console.warn(error);
  }
}
function showParty(){dialog('遠征夥伴　'+party.count+' / 10',partyPage(party,mode==='play'&&!duel.end?level:null))}
function readChapter(id,interacted=true,guide=guided){
  if(interacted&&mode==='prologue')acknowledge(storage);
  stop();
  guided=guide;
  duel=null;
  const last=id>levels.length;
  mode=id&&!last?'story':'prologue';
  if(id&&!last)level=id;
  header();
  main.innerHTML=last?epilogue(party):legend(id,party,guided);
  if(!id)closeOpening=runOpening(main.firstElementChild,{guided,scene,
    sound:(effect,clicked)=>{if(clicked)sound(effect);else audio.effect(effect)}});
  window.scrollTo(0,0);
  if(interacted){
    main.querySelector('h1').focus({preventScroll:true});
    sound(last?'win':'select');
  }
}
function showGrowth(){
  stop();mode='growth';header();
  main.innerHTML=journal(stats(),party,shelf);
  window.scrollTo(0,0);
  autoReview();
}
// Run only one local analysis after play stops. Do not compete with a live opponent.
async function autoReview(){
  background?.abort();
  const controller=background=new AbortController();
  const report=line=>{if($('#auto-state'))$('#auto-state').textContent=line};
  if(unavailable){report('自動覆盤暫停，可從對局紀錄手動重試。');return}
  for(const entry of shelf.filter(growth.needsReview)){
    if(controller.signal.aborted)return;
    let game;
    try{game=unpack(entry)}catch{continue}
    try{
      report('正在這台裝置上覆盤…');
      const grades=await analyze(game.records,{signal:controller.signal,onMove(_,i,n){
        if(!controller.signal.aborted)report('正在覆盤　'+i+' / '+n);
      }});
      if(controller.signal.aborted)return;
      growth.review(game,grades);
      if(mode==='growth')main.innerHTML=journal(stats(),party,shelf);
    }catch{
      if(controller.signal.aborted)return;
      unavailable=true;
      report('分析暫時中斷，可從對局紀錄手動重試。');
      return;
    }
  }
}
function promote(from,to,color){
  promotion={from,to};
  dialog('兵升變！選一枚新棋',`<div class="promote">${[...'qrbn'].map(p=>`<button data-promote="${p}"><img alt="" src="${flatArt(color,p)}">${names[p]}</button>`).join('')}</div>`);
}
function daily(){
  const day=today();
  openTask(dailyPuzzle(day),day);
}
function drill(key,exclude){
  const puzzle=growth.puzzle(key==='all'?undefined:key,exclude);
  if(!puzzle||(exclude&&puzzle.solved)){showGrowth();toast('這一輪練完了，下一局再來挑戰！');return}
  openTask(puzzle);
}
function openTask(task,day,quiet=false){
  stop();
  mode='task';
  const game=new Chess(task.fen);
  challenge={...task,day,game,side:game.turn(),done:false,hintStep:0,attempts:0};
  if(task.level)level=task.level;
  header();
  if(!quiet)sound('select');
  const title=day?'每日挑戰':'弱點特訓';
  main.innerHTML=`<div class="table task">
    <section class="playing-field">
      <div class="rival"><strong>${title}</strong><span>${view.buttons()}</span>${tool('flip','翻轉棋盤','flip')}</div>
      <div class="frame" id="grid"></div>
      <div class="player"><i class="stone ${game.turn()}"></i>你執${side(game.turn())[0]}棋<span id="task-info"></span></div>
    </section>
    <section class="hud">
      <div class="realm">${day?day.replaceAll('-',' / '):'你的對局　·　Lv. '+num(level)}</div>
      <div class="dashboard">
        <h2>${task.title}</h2><p>${task.goal}</p>
        <div id="feedback" role="status"></div>
        <div id="task-buttons" class="actions"></div>
      </div>
    </section>
  </div>`;
  window.scrollTo(0,0);
  drawTask();
}
function drawTask(motion,focus){
  const c=challenge;
  const answer=c.answers[0];
  const arrow={from:answer.slice(0,2),to:answer.slice(2,4)};
  view.draw(c.game,orientation(),{
    last:c.last,interactive:!c.done,selected,focus,motion,arrow:!c.done&&c.hintStep===3?arrow:null
  });
  const status=stats();
  $('#task-info').textContent=c.day?(status.today?'今日完成 · ':'')+'連續 '+status.streak+' 天':c.done?'已完成':'第 '+(c.attempts+1)+' 次嘗試';
  const hints=['',c.hint,'從 '+arrow.from+' 出發，仔細看能去的格子。','試試 '+arrow.from+' → '+arrow.to+(answer[4]?'，升變成'+names[answer[4]]:'')+'。'];
  const feedback=$('#feedback');
  feedback.className=c.done?'success':notice?'again':'';
  feedback.textContent=c.done?'成功！'+c.explanation:
    [notice,hints[c.hintStep]].filter(Boolean).join(' ')||'先自己試試看，走一步完成任務。';
  $('#task-buttons').innerHTML=(c.done?
    (c.day?button('repeat','再練一次','undo'):status.mistakes.some(m=>m.unsolved)?button('next-task','下一題','right','gold'):''):
    button('hint',['給我提示','提示起點','看走法','收起提示'][c.hintStep],'sparkle'))+
    button('growth','成長紀錄','chart',c.done&&c.day?'gold':'');
}
function taskTap(sq,keyboard){
  const c=challenge;
  if(c.done)return;
  notice='';
  if(selected===sq)selected=null;
  else if(owns(sq))selected=sq;
  else if(!selected)notice='先點一枚'+side(c.side)+'的棋。';
  else{
    const move=c.game.moves({square:selected,verbose:true}).find(m=>m.to===sq);
    if(move?.promotion)return promote(selected,sq,c.side);
    if(move)return tryTask(move);
    notice=pinMessage(c.game,selected,sq)||mistake(c.game,selected,sq);
  }
  drawTask(null,keyboard?sq:null);
}
function tryTask(move){
  const c=challenge;
  selected=null;
  const lan=move.from+move.to+(move.promotion||'');
  if(!c.answers.includes(lan)){
    c.attempts++;
    notice=c.day?'這步可以走，還沒達成任務。試試別的走法。':'這步合法。再找找這次覆盤推薦的走法。';
    drawTask();
    return;
  }
  c.last=c.game.move(move);
  c.done=true;
  if(c.day)growth.daily(c.day);
  else growth.solve(c.id);
  audio.effect('win');
  drawTask(c.last);
  if(!stats().saved)toast('這次完成紀錄只保留到關閉分頁。');
}
function selectRival(id,awake=false){
  const switching=document.activeElement?.closest('.phases');
  level=id;
  secondForm=awake&&level===10&&party.has(10);
  updateProfile();
  if(switching)main.querySelector('.phases [aria-pressed=true]')?.focus({preventScroll:true});
  sound(secondForm?'awaken':'select');
}
const actions={
  games:()=>{location.href=gamesHome},
  skipReveal:()=>{
    if(!film||film.ready)return;
    film.skip();
    sound(null,{restart:true});
  },
  backPreview:()=>previewHome(),
  preview:()=>{
    if(!developer)return;
    if(!modal.open){
      muted=false;
      duel=finalMove();
      playMove(duel,'Qxf7#');
      party.enlist(duel);
    }
    showAwakening(true);
  },
  lastMove:()=>{
    if(!developer)return;
    const position=finalMove();
    previewFen=position.game.fen();
    start(position);
  },
  daily,growth:showGrowth,party:showParty,
  prologue:()=>readChapter(0,true,false),story:()=>readChapter(level),
  guide:()=>readChapter(0,true,true),ending:()=>readChapter(levels.length+1),
  tryMove:()=>{
    trial=true;
    view=createView({tap,toast,flatOnly:true});
    start(newDuel(1,'w'));
  },
  endTrial,
  example:()=>{
    dialog(levelOf(level).skill,examplePage(level));
    demonstrate(modal,level,false);
  },
  demonstrate:()=>demonstrate(modal,level,modal.querySelector('[data-do="demonstrate"]').dataset.after!=='true'),
  repeat:daily,
  hint:()=>{challenge.hintStep=(challenge.hintStep+1)%4;notice='';drawTask()},
  'next-task':()=>drill('all',challenge.id),
  home:()=>{
    if(mode==='prologue'||mode==='story')acknowledge(storage);
    lobby();
    if(playing)sound();
  },
  help,history,music:toggleMusic,dismiss:()=>modal.close(),
  normal:()=>selectRival(10),
  ascend:()=>selectRival(10,true),
  duelBoss:()=>start(newDuel(10,duel.player,true)),
  play:()=>{
    if(mode==='story')acknowledge(storage);
    start(newDuel(level,colour==='random'?(Math.random()<.5?'w':'b'):colour,secondForm));
  },
  again:()=>start(newDuel(level,duel.player,duel.awakened)),
  next:()=>mode==='review'?navigate(review.index+1):start(newDuel(level+1,duel.player)),
  prev:()=>navigate(review.index-1),
  return:()=>start(duel),
  retry:()=>{modal.close();aiTurn();render()},
  review:()=>beginReview(duel),
  practice:()=>start(retryFrom(duel,review.index)),
  advice:()=>{review.advice=!review.advice;review.interacted=true;renderReview()},
  flip:()=>{flip=!flip;mode==='review'?renderReview():mode==='task'?drawTask():render()},
  undo:()=>{
    if(!canUndo(duel))return;
    work?.abort();
    thinking=false;selected=null;notice=partnerLine=skillMoment='';
    undoTurn(duel);
    growth.invalidate(duel);
    for(const {move} of duel.records.slice(1))if(move.color===duel.player&&!skillMoment)skillMoment=feat(level,move);
    save();render();
  },
  quit:()=>dialog('要認輸嗎？',(developer?'<p>試戰不影響正式戰績。</p>':'<p>這局會記為惜敗。想休息一下，也可以選「保留進度」離開。</p>')+'<div class="end-buttons">'+button('dismiss','繼續下棋','play','gold')+button('home',developer?'回試播':'保留進度','home')+button('resign','確定認輸','flag')+'</div>'),
  resign:()=>{
    if(duel.end)return;
    work?.abort();stopEngine();thinking=false;selected=null;notice='';
    duel.end=outcome(duel.game,duel.player,true);
    save();render();award();finish();
  },
};
document.addEventListener('click',event=>{
  const btn=event.target.closest('button');
  if(!btn || btn.disabled)return;
  const d=btn.dataset;
  if(trial&&!d.square&&!d.ply&&!['music','review','endTrial','advice','prev','next'].includes(d.do))return;
  if(d.view){
    view.switchTo(d.view==='3d');
  }else if(d.drill){
    drill(d.drill);
  }else if(d.ally){
    const id=+d.ally||null;
    const saved=party.choose(id);
    partnerLine='';
    if(mode==='play'&&duel.end&&btn.closest('.joined')){
      btn.replaceWith('已選擇同行，下次對戰見！');
      return;
    }
    modal.close();
    if(mode==='play')companion();
    if(mode==='growth')main.innerHTML=journal(stats(),party,shelf);
    toast(!saved?'無法儲存，暫時只在這個分頁同行。':id?companionName(id)+' 加入遠征！':'夥伴回營地休息了。');
  }else if(d.chapter){
    readChapter(+d.chapter);
  }else if(d.challenge){
    level=+d.challenge;secondForm=false;lobby();sound('select');
  }else if(d.level){
    selectRival(+d.level,secondForm);
  }else if(d.color){
    colour=d.color;
    for(const el of main.querySelectorAll('[data-color]'))el.setAttribute('aria-pressed',String(el===btn));
    audio.effect('select');
  }else if(d.resume || d.open){
    try{
      const game=unpack(shelf.find(g=>g.id===Number(d.resume||d.open)));
      if(d.resume)start(game);else beginReview(game);
    }catch{modal.close();toast('這份棋譜無法讀取，請改選其他對局。')}
  }else if(d.promote && (playable()||mode==='task') && promotion){
    modal.close();
    const step={...promotion,promotion:d.promote};
    promotion=null;
    if(mode==='task')tryTask(step);else commit(step);
  }else if(d.ply)navigate(+d.ply);
  else if(Object.hasOwn(actions,d.do)) actions[d.do]();
});
document.addEventListener('keydown',e=>{
  if(modal.open || e.metaKey || e.ctrlKey || e.altKey || e.target.matches('input'))return;
  if(trial&&e.key==='Escape'){endTrial();return}
  if(mode==='story'||mode==='prologue'){
    if(e.key==='Escape')actions.home();
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();
      const current=mode==='story'?level:main.querySelector('.finale')?levels.length+1:0;
      const next=current+(e.key==='ArrowRight'?1:-1);
      if(next>=0&&next<=levels.length+1)readChapter(next);
    }
  }else if(mode==='review' && ['ArrowRight','ArrowLeft'].includes(e.key)){
    e.preventDefault();
    navigate(review.index+(e.key==='ArrowRight'?1:-1));
  }else if(mode==='task' && e.key==='Escape' && selected){
    selected=null;notice='';drawTask();
  }else if(mode==='play' && e.key==='Escape' && selected){
    selected=null;notice='';render();
  }else if(mode==='lobby' && ['ArrowRight','ArrowLeft'].includes(e.key)){
    e.preventDefault();
    selectRival((level-1+(e.key==='ArrowRight'?1:9))%10+1);
    main.querySelector('[data-level="'+level+'"]').focus({preventScroll:true});
  }
});
const firstPage=entrance(params,storage);
if(developer){
  document.title='魔王覺醒試播｜棋境遠征';
  document.body.dataset.preview='';
  preloadFinale();
  previewHome();
}else if(firstPage==='daily'){
  const day=today();
  openTask(dailyPuzzle(day),day,true);
}else if(firstPage==='growth')showGrowth();
else if(firstPage==='prologue')readChapter(0,false);
else if(firstPage==='guide')readChapter(0,false,true);
else if(firstPage==='story')readChapter(level,false);
else lobby();
