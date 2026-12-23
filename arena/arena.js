import {Chess} from '../vendor/chess.js';
import {levels,levelOf,names,num,side} from './levels.js?v=7';
import {createMusic,trackNames} from './music.js?v=7';
import {runAwakening} from './cinema.js?v=1';
import {icon,scenery} from './art.js?v=6';
import {afterword,newDuel,playMove,undoTurn,canUndo,remember,validEntry,unpack,outcome,mistake,retryFrom} from './duel.js?v=night-1';
import {chooseMove,stopEngine} from './engine.js?v=night-1';
import {analyze,keyMoments,lesson,mateRisk} from './review.js?v=night-1';
import {boardInput} from './board.js?v=3';
import {createView} from './view.js?v=night-1';
import {dailyPuzzle,primer,nearMiss,practice,sets,wrapUp} from './daily.js?v=night-1';
import {createGrowth} from './growth.js?v=night-1';
import {createParty,adviceFrom,deeds,tallyMove,earned,goal,opening,companionName,pinMessage,feat} from './companions.js?v=night-1';
import {trainingTask,canTrain,invitation} from './training.js';
import {today,journal,lessonProgress,partyPage,passportPage,passportEntry} from './journal.js?v=night-1';
import {dawn,entrance,acknowledge,legend,epilogue,runOpening,examplePage,demonstrate} from './prologue.js?v=night-1';
import {flatArt} from './figures.js';
import {awakenedKing,bossWin,bossBar,updateBossBar,phasePicker,reveal} from './boss.js?v=5';
import {previewStorage,previewPage,finalMove} from './preview.js?v=night-1';
import {standing,scoreText,scorePage} from './score.js?v=night-1';
import {encode,decode} from './passport.js?v=2';
import {bindReadAloud,spokenText} from '../read-aloud.js?v=night-1';

const $=s=>document.querySelector(s);
const main=$('#content'), modal=$('dialog'), audio=createMusic(), scene=scenery();
const archiveKey='chess-odyssey:games:1';
const resultNames={win:'勝利',loss:'惜敗',draw:'和棋'};
const params=new URLSearchParams(location.search);
const developer=params.get('dev')==='awakening';
const initial=levelOf(Number(params.get('level')));
let shelf=[],level=initial.id,colour='w',mode='lobby',duel,selected,notice='',thinking=false;
let muted=false,playing=false,soundRequest=0,work,review,toastTimer,flip=false,promotion;
let storage,challenge,background,unavailable=false,animation=0,partnerLine='',lastAdvice='';
// Real uses of the chapter idea in the game on the board, and its slips.
const noDeeds=()=>({count:0,recaptures:0,slips:0,last:'',turn:0});
let tally=noDeeds();
const primerKey='chess-odyssey:primer:1';
let closeOpening,guided=false,trial=false,previewFen,film;
let trainingSearch;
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
// 還不太識字的孩子也能聽故事、任務和提醒。唸的時候音樂先停，唸完再接著播。
const readButton='<button class="read-aloud" type="button" aria-label="唸給我聽" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.500h16v10H11l-4.500 4v-4H4zM8 9h8M8 12h5"/></svg><span>唸給我聽</span></button>';
let hush=()=>{};
function readable(words){
  hush();
  const control=main.querySelector('.read-aloud');
  if(!control)return;
  hush=bindReadAloud(control,()=>{
    // 序章會自己往下播，先停在這一幕。
    const film=main.querySelector('[data-cinema=toggle][aria-label="暫停動畫"]');
    film?.click();
    return spokenText(...words());
  },globalThis.speechSynthesis,reading=>{
    if(!playing)return;
    if(reading){soundRequest++;audio.pause()}
    else sound();
  });
}
const wordsIn=(...selectors)=>selectors.map(s=>main.querySelector(s)?.textContent.replace(/\s+/g,' '));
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
      <button data-do="prologue">${icon('book')}遠征序章</button>
      <button data-do="daily">${icon(stats().today?'check':'sun')}每日挑戰</button>
      <button data-do="growth">${icon('chart')}成長紀錄</button>
      <button data-do="party">${icon('party')}遠征夥伴</button>
      <a href="../">${icon('left')}回課程</a>
    </div>`:''}
    <nav aria-label="遊戲工具">
      ${mode==='lobby'?button('guide','新手導覽','compass','nav-guide'):''}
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
  hush();hush=()=>{};
  trainingSearch?.abort();
  endFilm();
  closeOpening?.();closeOpening=null;
  work?.abort();
  background?.abort();
  animation++;
  view.close();
  stopEngine();
  thinking=false;
  selected=review=promotion=challenge=null;
  notice=partnerLine=lastAdvice='';
  tally=noDeeds();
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
      </div>${campfire()}</div>
    </div>
    <section class="roster" aria-labelledby="choose">
      <h2 id="choose">選擇對手</h2>
      <div class="cards">${levels.map(l=>`<button class="card" data-level="${l.id}" aria-label="第 ${l.id} 級 ${l.title}${l.id===10&&party.has(10)?'，可挑戰覺醒魔王':''}" aria-pressed="${level===l.id}">
        ${portrait(l.id)}<b>${num(l.id)}</b>
        ${party.has(l.id)?`<i aria-label="${party.sealed(l.id)?'已成為夥伴，鐘聲印記已敲響':'已成為夥伴'}">${icon(party.sealed(l.id)?'bell':'crown')}</i>`:''}
        <span>${l.title}</span></button>`).join('')}</div>
    </section>
  </section>`;
  updateProfile();
  window.scrollTo(0,0);
  autoReview();
}
// A returning player is met by a companion holding today's one-tap task.
function campfire(){
  const host=party.active||levels.find(l=>party.has(l.id))?.id;
  if(!host)return '';
  const s=stats();
  const drills=s.mistakes.some(m=>m.unsolved);
  const line=!s.today?'今天的鐘還沒響。先解一題再出發？':drills?'上次那盤有一步，我想到更好的走法了。':'今天的鐘敲過了。下一位守關者在等你！';
  return `<div class="campfire">${portrait(host)}<p><strong>${companionName(host)}</strong>「${line}」</p>
    <span>${s.today?'':button('daily','今日挑戰','sun','gold')}${drills?'<button class="btn" data-drill="all">'+icon('sparkle')+'練自己的棋</button>':''}</span></div>`;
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
    <h3>怎麼才算贏？</h3><p>把對方的王「將死」：攻擊他，而且讓他逃不掉、擋不住，也吃不掉你的棋。棋盤下方的分數只比較雙方剩下的棋子（兵 1、馬和主教 3、車 5、皇后 9），領先不等於獲勝。</p>
    ${mode==='lobby'?'<p>'+button('primer','練 3 題一步將死','sparkle')+'</p>':''}
    <h3>怎麼走棋？</h3><p>白棋先走。點自己的棋子，再點圓點移動、點圓環吃子。王被將軍會亮紅燈，先把王救出來！3D 可以拖曳轉視角，吃子時可略過動畫。切到 2D 就能拖曳棋子或用鍵盤走棋。</p>
    <h3>故事從哪裡開始？</h3><p>點「新手導覽」，跟著亮光敲響黎明之鐘，再找橘貓。第一章按「看示範」和「走一步看結果」，就能親手試走和覆盤。</p>
    <h3>怎麼帶夥伴？</h3><p>一般對戰贏一次，守關者就會加入。在獲勝的對局裡真的用出他的棋招，還能敲響鐘聲印記。到「遠征夥伴」選一位同行，輪到你時看看他的提醒。再戰同一位夥伴時，他會回到對面。練習和重試局不計戰績。</p>
    <h3>每天怎麼練？</h3><p>「每日挑戰」每天換一個棋局。「成長紀錄」整理戰績和常犯錯誤，點「練這題」就能重走自己的棋局。資料存在目前的瀏覽器，清除網站資料會一起清除進度。</p>
    <h3>戰後特訓</h3><p>如果這局沒用出第 5 關的捉雙或第 7 關的絕對牽制，結算時可以回到剛才的棋局找機會。沒遇到合適的局面，守關者會出一道練習題。特訓不改戰績，印記留給實戰。</p>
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
  // Arriving by a direct link to a level counts as having met the story too.
  if(!trial){guided=false;acknowledge(storage)}
  duel=game;level=duel.level;mode='play';
  if(!trial&&!duel.awakened)tally=deeds(level,duel.records,duel.player);
  header();
  sound(duel.awakened?'awaken':'start');
  main.innerHTML=`<div class="table"><section class="playing-field" aria-label="棋局">
    <div class="rival">${portrait(level,duel.awakened)}${level===10?bossBar(duel.awakened):'<strong>'+duelName(duel)+'</strong>'}
    <span>${view.buttons()}</span></div>
    <div class="frame" id="grid"></div>
    <div class="player"><i class="stone ${duel.player}"></i>你執${side(duel.player)[0]}棋<button id="score" data-do="score"></button><span id="turn"></span>${tool('flip','翻轉棋盤','flip')}</div>
  </section>
  <section class="hud"><div class="fight-title"><div class="realm">${secondForm?'隱藏挑戰':'LV. '+num(level)}　·　${rival().realm}</div>
    <h1>${rival().title}</h1></div>
    <div class="dashboard">${readButton}
      <div id="message" role="status"></div>
      <div id="companion"></div>
      <div id="moves"></div>
      <div class="actions" id="actions"></div>
    </div></section></div>`;
  window.scrollTo(0,0);
  const ready=render();
  readable(()=>wordsIn('#message p','#companion p:not(.whisper)','#companion .whisper','#companion .seal-rule'));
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
// Light up the four centre squares that the first mission asks for.
function lightCentre(){
  if(mode!=='play'||level!==1||trial||duel.end||tally.turn>=opening||earned(1,tally))return;
  for(const sq of ['d4','e4','d5','e5'])$('#grid [data-square='+sq+']')?.classList.add('goal-square');
}
function render(motion,focus){
  const {game,player,end,records}=duel;
  const last=records.at(-1).move;
  if(level===10)updateBossBar($('.boss-bar'),duel);
  const done=view.draw(game,orientation(),{last,selected,interactive:!end,focus,motion});
  lightCentre();
  const checked=game.isCheck() && !end;
  $('#turn').textContent=turnText();
  $('#turn').className=checked?'alarm':'';
  const gap=standing(game,player).lead;
  const score=$('#score');
  score.textContent=scoreText(gap);
  score.dataset.lead=Math.sign(gap);
  score.setAttribute('aria-label','子力分數：'+scoreText(gap)+'。點一下看怎麼算');
  const finishing=developer&&!end&&!duel.awakened&&game.fen()===previewFen;
  if(finishing&&!selected)$('#grid [data-square=h5]')?.classList.add('cue-square');
  if(finishing&&selected==='h5')$('#grid [data-square=f7]')?.classList.add('cue-square');
  const detail=notice || (end?'用 AI 覆盤，找出這局的關鍵一手。':
    finishing&&!selected?'點亮起的白后（h5），準備將死魔王。':
    finishing&&selected==='h5'?'吃掉 f7 的黑兵，看看魔王的血條！':
    selected ? '已選 '+names[game.get(selected).type]+' '+selected+'，點亮起的格子走棋。':
    duel.practiceFrom===records.length-1?'回到第 '+Math.ceil(records.length/2)+' 回合。試試另一手，原局已保留。':
    last ? side(last.color)+' · '+names[last.piece]+' '+last.from+' → '+last.to :
    trial?'我們來搶棋盤中央的格子。':level===10?'一枚敵棋一格血，將死就歸零！':player==='w'?'你先走。點一枚白棋，再點亮起的格子。':'白棋先走，準備接招！');
  $('#message').innerHTML=`<h2 class="${checked?'alarm':''}">${turnText()}</h2><p>${detail}</p>`;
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
    waiting?'白兵站上中心了，換橘貓走棋。':selected?'點發光的 e4，讓白兵前進兩格，搶下中心。':'先點發光的白兵。它就在白王前面的 e2。';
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
// What the mission panel says about the bell seal in this game.
function progressLabel(){
  const target=goal(level);
  return Math.min(tally.count,target)+' / '+target+
    (level===3?(tally.recaptures?' · 已回吃':' · 還差安全回吃'):'');
}
function missionLine(){
  const l=rival();
  if(duel.awakened)return l.mission;
  if(tally.lastSlip&&tally.slipTurn===tally.turn)return '第 '+tally.turn+' 手 · '+tally.lastSlip+'。'+
    (earned(level,tally)?'已完成的任務仍然算數。':'下一手還有機會！');
  if(earned(level,tally))return '任務完成 · '+tally.last;
  if(level===1&&tally.turn>=opening)return '開局過去了，這局站上中央 '+tally.count+' 次。接下來，把對方的王將死！';
  if(tally.count)return level===1?tally.last+'，第 '+tally.count+' 次了！再 '+(goal(1)-tally.count)+' 次就能敲鐘。':'印記進度 '+progressLabel()+' · '+tally.last;
  return l.mission;
}
function companion(){
  const id=party.active;
  const mentor=id&&id!==level&&!duel.end?id:null;
  const l=rival();
  const done=!duel.awakened&&earned(level,tally);
  const line=missionLine();
  // 第一關還沒有夥伴，由對手橘貓自己提醒。
  const coach=mentor??(level===1&&!trial&&!duel.end?1:null);
  const mine=duel.game.turn()===duel.player;
  if(coach&&mine&&!partnerLine)partnerLine=lastAdvice=adviceFrom(coach,duel.game,lastAdvice);
  const tip=coach&&(mine?partnerLine:'等對方走完，先看他的棋瞄準了誰。');
  const untouched=!duel.awakened&&!tally.count&&!tally.slips&&line===l.mission;
  // 第一關先放橘貓的提醒，手機上不用往下捲就看得到。
  const whisper=tip?`<p class="whisper">${mentor?'':'<b>'+l.title+'</b> '}${tip}</p>`:'';
  $('#companion').innerHTML=`${mentor?'':whisper}<button data-do="party" aria-label="選擇同行夥伴">${mentor?portrait(id):icon('compass')}
    <span>${mentor?companionName(id)+' · 同行中':'本關任務 · '+l.skill}</span>
    ${mentor?`<small class="mission">${done?'✓ ':''}${l.skill}${!done&&tally.count?' '+progressLabel():''}</small>`:''}${icon('right')}</button>
    <p>${line}</p>${mentor?whisper:''}${untouched?`<small class="seal-rule">${icon('bell')}鐘聲印記：${l.seal}</small>`:''}`;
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
  notice='';
  if(selected===sq)selected=null;
  else if(owns(sq)){
    selected=sq;
    if(!game.moves({square:sq}).length)notice=game.isCheck()?'這枚棋無法解將，換別的試試。':pinMessage(game,sq)||'這枚棋暫時沒有路，試試別的棋子。';
  }else if(!selected)notice='先選一枚自己的'+side(duel.player)[0]+'棋。';
  else {
    const from=selected;
    const move=game.moves({square:from,verbose:true}).find(m=>m.to===sq);
    if(move?.promotion){
      promote(from,sq,duel.player);
      return;
    }
    if(move){commit(move);return}
    notice=pinMessage(game,from,sq)||mistake(game,from,sq);
  }
  render(null,keyboard?sq:null);
}
boardInput(main,{tap,canDrag:s=>!trial&&owns(s),drag:(from,to)=>{if(owns(from)){selected=from;tap(to)}},position:orientation});
function commit(input){
  const move=playMove(duel,input);
  selected=null;notice=partnerLine='';hush();
  if(move.color===duel.player&&!trial&&!duel.awakened){
    const had=earned(level,tally);
    const {deed,slip}=tallyMove(tally,level,move,duel.records.at(-2).move);
    if(!duel.end&&(deed||slip))toast(slip?'再看一下 · '+slip:!had&&earned(level,tally)?'任務完成！'+deed:'✓ '+deed);
  }
  save();
  const ticket=++animation;
  const done=render(move);
  if(duel.end){
    modal.close();
    const prize=award();
    Promise.resolve(done).then(()=>{if(ticket===animation)finish(prize)});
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
  const sealed=party.seal(duel,tally);
  // The first companion brings an invitation to try the animated board.
  const magic=won&&party.count===1&&normalView.offer();
  autoReview();
  return {won,sealed,magic};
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
  if(!modal.open)trainingSearch?.abort();
  if(modal.open||!film)return;
  endFilm();
  if(mode==='preview'){
    soundRequest++;audio.pause();playing=false;
  }else if(mode==='play'&&!secondForm&&duel.end&&!muted)sound();
});
function sealNote(sealed){
  if(duel.awakened||trial||duel.practiceFrom!=null)return '';
  const l=levelOf(level);
  const perfect=level===3&&earned(level,tally)&&!tally.slips?'。完美交換！整局沒有漏掉安全回吃，也沒有吃虧。':'';
  if(sealed)return `<p class="achieved bell">${icon('bell')}鐘聲印記敲響了！這局你真的用出「${l.skill}」 · ${tally.last}${perfect}</p>`;
  if(duel.end.result==='win'&&duel.practiceFrom==null&&!party.sealed(level)){
    return `<p class="unsealed">${icon('bell')}還沒敲響印記。下一局贏棋時，試試這件事：${l.seal}。這局進度 ${progressLabel()}。</p>`;
  }
  return tally.count?`<p class="achieved">本局用過「${l.skill}」 ${tally.count} 次 · ${tally.last}${perfect}</p>`:'';
}
function finish({won,sealed,magic}={}){
  const {end,records}=duel;
  if(bossWin(duel)&&!duel.awakened){
    showAwakening(won);
    return;
  }
  audio.effect(end.result);
  const title={win:'挑戰成功！',loss:end.reason==='將死'?'你的王被將死了':'本局惜敗',draw:'和局！不分勝負'}[end.result];
  dialog(won?'你贏了！新夥伴加入':bossWin(duel)?'黑日王冠，屬於你了！':title,`<p>${duelName(duel)} · ${end.reason} · <span class="nowrap">${Math.ceil((records.length-1)/2)} 回合</span> · <span class="nowrap">子力${scoreText(standing(duel.game,duel.player).lead)}</span></p>
   ${bossWin(duel)?'<p class="black-sun">'+icon('crown')+'「這一步，連我都沒看見。王座是你的了。」</p>':''}
   ${duel.awakened&&end.result!=='win'?'<p>主線已通關，隨時能回第 10 級再戰。</p>':''}
   ${afterword(duel)?`<p class="afterword">${afterword(duel)}</p>`:''}
   ${sealNote(sealed)}
   ${trainingOffer(tally.count)}
   ${won?`<div class="joined">${portrait(level)}<strong>${companionName(level)} · <span class="nowrap">鐘聲 ${party.count} / 10</span></strong><p>「${levelOf(level).oath}」</p>
    ${party.active===level?'<strong class="invited">已加入隊伍，下一局見！</strong>':`<button data-ally="${level}" class="btn gold">${icon('party')}帶我同行</button>`}</div>`:''}
   ${end.result==='win'&&duel.practiceFrom==null&&!duel.awakened?nextStory():''}
   ${magic?'<p class="hint">禮物：魔法棋盤打開了，棋子會用 3D 動畫登場。<button data-view="3d" class="btn">下一局用 3D 試試</button></p>':''}
   <div class="end-buttons stay">${end.result==='win'&&level<10
    ?button('next','挑戰下一級','arrow','gold')+button('review','AI 覆盤','chart')+button('again','再來一局','swords')
    :button('review','AI 覆盤','chart','gold')+button('again','再來一局','swords')+button('home',developer?'回試播':'選對手','home')}</div>`);
}

function trainingOffer(count){
  if(!canTrain(duel,count))return '';
  return `<div class="training-offer">${portrait(level)}<div><strong>${companionName(level)}</strong>
    <p>${invitation(level)}</p></div>${button('train','戰後特訓','sparkle')}</div>`;
}

async function train(){
  const control=document.querySelector('[data-do=train]');
  if(!control||control.disabled)return;
  const label=control.innerHTML;
  control.disabled=true;
  control.textContent='尋找棋步…';
  const controller=trainingSearch=new AbortController();
  try{
    const task=await trainingTask(duel,controller.signal);
    if(!controller.signal.aborted&&task)openTask(task);
  }finally{
    control.disabled=false;
    control.innerHTML=label;
  }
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
  $('#phase').textContent=(planned?'建議 · '+note.best:'實際走法')+'　·　子力'+scoreText(standing(position,player).lead);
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
  const training=canTrain(duel);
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
      ${training?button('train','戰後特訓 · '+rival().skill,'sparkle','training-link'):''}
      <div class="actions">
        ${trial?button('firstDuel','正式挑戰橘貓騎士','swords','gold')+button('endTrial','回故事','book'):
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
    const calm=mine.filter(m=>m.kind==='settled').length;
    $('#analysis').textContent=!mine.length?'分析完成 · 這局你還沒走棋':good?
      `分析完成　你的 ${mine.length} 手中有 ${good} 手好棋${calm?`，${calm} 手勝負已明，不評分`:''}`:'分析完成　看看哪一步可以換個走法。';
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
  main.querySelector('.legend-copy .realm')?.insertAdjacentHTML('beforeend',readButton);
  readable(()=>id?wordsIn('.legend-copy h1','.legend-copy h1+p','.lesson-preview strong','.lesson-preview small'):wordsIn('.tale-caption'));
  if(!id)closeOpening=runOpening(main.firstElementChild,{guided,scene,
    sound:(effect,clicked)=>{if(clicked)sound(effect);else audio.effect(effect)}});
  window.scrollTo(0,0);
  if(interacted){
    main.querySelector('h1').focus({preventScroll:true});
    sound(last&&party.count===levels.length?'win':'select');
  }
}
function showGrowth(){
  stop();mode='growth';header();
  main.innerHTML=journal(stats(),party,shelf,lessonProgress());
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
      if(mode==='growth')main.innerHTML=journal(stats(),party,shelf,lessonProgress());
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
// 三題一組。記住剛做過的題目，再來一組時先抽沒看過的。
let practiceTasks=[],practiced=[];
function drillSet(name,quiet){
  practiceTasks=practice(name,practiced);
  practiced=[...practiced,...practiceTasks.map(t=>t.title)].slice(-6);
  openTask(practiceTasks[0],undefined,quiet);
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
  const title=task.set?sets[task.set].title:task.training?'戰後特訓':task.primer!=null?'將死暖身':day?'每日挑戰':'弱點特訓';
  main.innerHTML=`<div class="table task">
    <section class="playing-field">
      <div class="rival"><strong>${title}</strong><span>${view.buttons()}</span>${tool('flip','翻轉棋盤','flip')}</div>
      <div class="frame" id="grid"></div>
      <div class="player"><i class="stone ${game.turn()}"></i>你執${side(game.turn())[0]}棋<span id="task-info"></span></div>
    </section>
    <section class="hud">
      <div class="realm">${task.set?'回家練習　·　第 '+(task.step+1)+' / 3 題':task.training?task.source+'　·　'+rival().skill:task.primer!=null?'出發前暖身　·　第 '+(task.primer+1)+' / 3 題':day?day.replaceAll('-',' / '):'你的對局　·　Lv. '+num(level)}</div>
      <div class="dashboard">${readButton}
        <h2 aria-level="1">${task.title}</h2><p>${task.goal}</p>
        ${task.training?'<small class="training-note">只練這一步，原局戰績和印記不變。</small>':''}
        <div id="feedback" role="status"></div>
        <div id="task-buttons" class="actions"></div>
      </div>
    </section>
  </div>`;
  window.scrollTo(0,0);
  drawTask();
  readable(()=>wordsIn('.dashboard h2','.dashboard h2+p','#feedback'));
}
function drawTask(motion,focus){
  const c=challenge;
  const answer=c.answers[0];
  const arrow={from:answer.slice(0,2),to:answer.slice(2,4)};
  view.draw(c.game,orientation(),{
    last:c.last,interactive:!c.done,selected,focus,motion,arrow:!c.done&&c.hintStep===3?arrow:null
  });
  const status=stats();
  $('#task-info').textContent=c.set?(c.step+1)+' / 3':c.primer!=null?'暖身 '+(c.primer+1)+' / 3':c.day?(status.today?'今日完成 · ':'')+'連續 '+status.streak+' 天':c.done?'已完成':'第 '+(c.attempts+1)+' 次嘗試';
  const hints=['',c.hint,'從 '+arrow.from+' 出發，仔細看能去的格子。','試試 '+arrow.from+' → '+arrow.to+(answer[4]?'，升變成'+names[answer[4]]:'')+'。'];
  const feedback=$('#feedback');
  feedback.className=c.done?'success':notice?'again':'';
  feedback.textContent=c.done?'成功！'+c.explanation+(c.day?' 明天會有新的一題，記得回來敲鐘。':''):
    [notice,hints[c.hintStep]].filter(Boolean).join(' ')||(c.set&&c.step===0&&!c.attempts?sets[c.set].line:'')+'先自己試試看，走一步完成任務。';
  if(c.set&&c.done&&c.step===2)feedback.insertAdjacentHTML('beforeend','<p class="set-end"><strong>三題完成！</strong>'+wrapUp(c.set,practiceTasks)+'</p>');
  const lastPrimer=c.primer===2;
  if(c.set){
    $('#task-buttons').innerHTML=(c.done?c.step===2?button('more-practice','再來三題','undo','gold'):button('next-practice','下一題','right','gold'):
      button('hint',['給我提示','提示起點','看走法','收起提示'][c.hintStep],'sparkle'))+(c.done&&c.step===2?`<a class="btn" href="../">${icon('book')}回課程</a>`:'')+button('home','選個對手','swords');
    return;
  }
  if(c.training){
    $('#task-buttons').innerHTML=(c.done?button('again','再戰一局','swords','gold'):
      button('hint',['給我提示','提示起點','看走法','收起提示'][c.hintStep],'sparkle'))+button('review','原局覆盤','chart');
    return;
  }
  $('#task-buttons').innerHTML=(c.done?
    (c.primer!=null?button(lastPrimer?'begin':'next-primer',lastPrimer?'開始對戰':'下一題',lastPrimer?'swords':'right','gold'):
      c.day?button('repeat','再練一次','undo'):status.mistakes.some(m=>m.unsolved)?button('next-task','下一題','right','gold'):''):
    button('hint',['給我提示','提示起點','看走法','收起提示'][c.hintStep],'sparkle'))+
    (c.primer!=null?(c.done&&lastPrimer?'':button('begin','直接對戰','swords')):button('growth','成長紀錄','chart',c.done&&c.day?'gold':''));
}
function taskTap(sq,keyboard){
  const c=challenge;
  if(c.done||c.busy)return;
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
  if(c.busy)return;
  selected=null;
  if(c.training){
    const deed=feat(c.level,move);
    if(deed)return solveTask(move,deed+'。');
    c.attempts++;
    notice=c.level===7?'再找一條線，把敵棋和王串起來。':'再找兩個對手來不及一起保護的目標。';
    drawTask();
    return;
  }
  if(!c.day&&c.primer==null&&!c.set){
    const risk=mateRisk(move);
    if(risk?.defense){
      c.attempts++;
      notice='小心！這樣對手下一手就能將死你。先看看怎麼守住王。';
      drawTask();
      return;
    }
  }
  if(c.answers.includes(move.from+move.to+(move.promotion||'')))return solveTask(move);
  if(!c.day&&c.primer==null&&!c.set&&c.key!=='mate')return weigh(move);
  c.attempts++;
  notice=nearMiss(move,c.topic??c.key);
  drawTask();
}
// A drill comes from one engine line. Ask the engine about the student's own
// idea too, and accept every move the review itself would call a good one.
async function weigh(move){
  const c=challenge;
  const controller=work=new AbortController();
  c.busy=true;
  $('#feedback').className='';
  $('#feedback').textContent='讓我想想這一步…';
  let verdict='';
  try{
    const board=new Chess(c.fen);
    const played=board.move(move);
    const grades=await analyze([{fen:c.fen},{move:played,fen:board.fen()}],{signal:controller.signal});
    verdict=['top','excellent','good','settled'].includes(grades[1].kind)?'fine':'weak';
  }catch{}
  if(controller.signal.aborted||challenge!==c)return;
  c.busy=false;
  if(verdict==='fine')return solveTask(move,'這一步也是好棋！覆盤推薦的是另一種走法，兩種都可以。');
  c.attempts++;
  // Without the engine nobody can judge the idea, so only say it is legal.
  notice=verdict?'這步合法，不過還有更好的。再找找看。':'這步合法。再找找這次覆盤推薦的走法。';
  drawTask();
}
function solveTask(move,praise){
  const c=challenge;
  c.last=c.game.move(move);
  c.done=true;
  if(praise)c.explanation=praise;
  // 回家練習不計入每日挑戰、錯題和戰績。
  if(c.set)practiceTasks[c.step].own=!c.hinted;
  else if(c.primer!=null){if(c.primer===2)primed(true)}
  else if(c.day)growth.daily(c.day);
  else if(!c.training)growth.solve(c.id);
  audio.effect('win');
  drawTask(c.last);
  if(c.primer==null&&!c.set&&!c.training&&!stats().saved)toast('這次完成紀錄只保留到關閉分頁。');
}
// Winning needs checkmate, and the story teaches it only in chapter ten.
// Offer three mates in one before the very first game. Once is enough.
function primed(done){
  try{
    if(done)storage.setItem(primerKey,'1');
    return storage.getItem(primerKey)==='1';
  }catch{return true}
}
function begin(){
  start(newDuel(level,colour==='random'?(Math.random()<.5?'w':'b'):colour,secondForm));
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
  score:()=>dialog('雙方分數',scorePage(standing(duel.game,duel.player),duel.player,rival().title)),
  primer:()=>openTask(primer()[0]),
  'next-practice':()=>openTask(practiceTasks[challenge.step+1]),
  'more-practice':()=>drillSet(challenge.set),
  'next-primer':()=>openTask(primer()[challenge.primer+1]),
  begin:()=>{primed(true);begin()},
  firstDuel:()=>{
    if(!trial)return;
    endTrial();
    colour='w';
    actions.play();
  },
  passport:()=>dialog('遠征密碼',passportPage(encode({party:party.snapshot(),...growth.carry()}))),
  passportEnter:()=>dialog('輸入遠征密碼',passportEntry()),
  passportCopy:async()=>{
    try{
      await navigator.clipboard.writeText(modal.querySelector('.code').textContent);
      toast('已複製遠征密碼。');
    }catch{toast('這台裝置無法自動複製，請長按密碼來選取。')}
  },
  passportApply:()=>{
    try{
      const carried=decode(modal.querySelector('.code-field').value);
      const membersSaved=party.merge(carried.party);
      const resultsSaved=growth.adopt(carried);
      showGrowth();
      toast(membersSaved&&resultsSaved?'接續成功！夥伴 '+party.count+' 位，鐘聲印記 '+party.seals+' 枚。':
        (!membersSaved&&!resultsSaved?'夥伴與戰績':!membersSaved?'夥伴':'戰績')+'只在這個分頁生效。請保留原密碼。');
    }catch(error){modal.querySelector('.code-error').textContent=error.message}
  },
  daily,train,growth:showGrowth,party:showParty,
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
  hint:()=>{challenge.hintStep=(challenge.hintStep+1)%4;challenge.hinted=true;notice='';drawTask()},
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
    if(developer||secondForm||primed()||stats().games)return begin();
    dialog('出發前，先學會怎麼贏',`<p>西洋棋要「將死」才算贏：攻擊對方的王，而且讓他逃不掉、擋不住，也吃不掉你的棋。</p>
      <p>先練 3 題一步將死，再去挑戰${rival().title}？</p>
      <div class="end-buttons">${button('primer','練 3 題將死','sparkle','gold')}${button('begin','直接對戰','swords')}</div>`);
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
    thinking=false;selected=null;notice=partnerLine='';
    undoTurn(duel);
    growth.invalidate(duel);
    if(!trial&&!duel.awakened)tally=deeds(level,duel.records,duel.player);
    save();render();
  },
  quit:()=>dialog('要認輸嗎？',(developer?'<p>試戰不影響正式戰績。</p>':'<p>這局會記為惜敗。想休息一下，也可以選「保留進度」離開。</p>')+'<div class="end-buttons">'+button('dismiss','繼續下棋','play','gold')+button('home',developer?'回試播':'保留進度','home')+button('resign','確定認輸','flag')+'</div>'),
  resign:()=>{
    if(duel.end)return;
    work?.abort();stopEngine();thinking=false;selected=null;notice='';
    duel.end=outcome(duel.game,duel.player,true);
    save();render();finish(award());
  },
};
document.addEventListener('click',event=>{
  const btn=event.target.closest('button');
  if(!btn || btn.disabled)return;
  const d=btn.dataset;
  if(trial&&!d.square&&!d.ply&&!['music','review','endTrial','firstDuel','advice','prev','next','score','dismiss'].includes(d.do))return;
  if(d.view){
    view.switchTo(d.view==='3d');
    lightCentre();
    const note=btn.closest('.hint');
    if(note)note.textContent='好，下一局用 3D 棋盤。看不清楚時，按棋盤旁的「2D」就能換回來。';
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
    if(mode==='growth')main.innerHTML=journal(stats(),party,shelf,lessonProgress());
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
// A returning player lands on the next guardian, not on the first again.
// A link to the story still opens at chapter one.
if(!params.has('level')&&firstPage!=='story')level=levels.find(l=>!party.has(l.id))?.id??levels.length;
if(developer){
  document.title='魔王覺醒試播｜棋境遠征';
  document.body.dataset.preview='';
  preloadFinale();
  previewHome();
}else if(firstPage==='daily'){
  const day=today();
  openTask(dailyPuzzle(day),day,true);
}else if(sets[firstPage])drillSet(firstPage,true);
else if(firstPage==='growth')showGrowth();
else if(firstPage==='prologue')readChapter(0,false);
else if(firstPage==='guide')readChapter(0,false,true);
else if(firstPage==='story')readChapter(level,false);
else lobby();
