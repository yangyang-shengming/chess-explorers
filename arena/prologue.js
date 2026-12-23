import {Chess} from '../vendor/chess.js';
import {levels,levelOf,num} from './levels.js?v=7';
import {icon} from './art.js?v=6';
import {companionName} from './companions.js?v=night-1';
import {examples} from './examples.js';
import {board,animateMove} from './board.js?v=3';
import {playChimes} from './chimes.js';

export const dawn={id:0,art:'dawn',gold:'#ffdb92',light:'#ffd781'};
const seenKey='chess-odyssey:prologue:2';

// Keep bookmarked chapters, specific opponents and practice links independent
// of the first visit. A reload before leaving the opening does not dismiss it.
export function entrance(params,storage){
  const page=params.get('page');
  if(['story','prologue','guide','daily','growth','lobby','rescue','mates'].includes(page))return page;
  if(params.has('level'))return 'lobby';
  try{if(storage?.getItem(seenKey)==='1')return 'lobby'}catch{}
  return 'prologue';
}
export function acknowledge(storage){
  try{storage?.setItem(seenKey,'1')}catch{}
}

export const acts=[
  {name:'鐘樓之夜',action:'敲響大鐘',lines:['清晨，太陽聽滿十聲鐘響才肯起床。','這天，一道黑影沿著鐘繩，偷偷爬上了鐘樓……']},
  {name:'十道金光',action:'誰在敲門？',lines:['喀嚓！黑影撞裂了大鐘，太陽再也沒升起。','十道鐘聲飛進十枚棋子，由十位守關者保管。']},
  {name:'橘貓來訪',action:'翻開第一章',lines:['第九十九個夜晚，橘貓騎士捧著白馬來敲門。','「一人教你一招。贏了我，我就帶著鐘聲陪你走！」']},
];
const lines=i=>acts[i].lines.map(line=>`<p>${line}</p>`).join('');
function opening(guided){
  return `<div class="legend-copy opening">
    <div class="realm">${icon(guided?'compass':'book')}${guided?'新手導覽':'遠征序章'}<i></i></div>
    <h1 tabindex="-1">黎明之鐘</h1>
    <div class="tale-tabs" role="group" aria-label="選擇序幕">
      ${acts.map((a,i)=>`<button data-act="${i}">${a.name}</button>`).join('')}
      <button data-cinema="toggle" aria-label="暫停動畫">${icon('pause')}</button>
    </div>
    <div class="tale-caption" aria-live="polite" aria-atomic="true">${lines(0)}</div>
    <div class="tale-actions">
      <button class="play" data-chapter="1">翻開第一章 ${icon('arrow')}</button>
      <button class="guide-link" data-do="${guided?'prologue':'guide'}">${icon(guided?'close':'compass')}${guided?'結束導覽':'新手導覽'}</button>
    </div>
  </div>
  <button class="tale-star" data-cinema="advance"><i>${icon('sparkle')}</i><span>敲響大鐘</span></button>`;
}

// The animated prologue and the tap-through version share a single timeline.
export function runOpening(root,{guided,scene,sound}){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const controller=new AbortController();
  const {signal}=controller;
  const find=s=>root.querySelector(s);
  const caption=find('.tale-caption'),toggle=find('[data-cinema=toggle]');
  const star=find('.tale-star'),primary=find('.opening .play');
  const route=find('.waypoints button'),hint=find('.trail p');
  let current=0,automatic=!guided&&!reduced.matches,timer,clearLight;
  function schedule(){
    clearTimeout(timer);
    const last=current===acts.length-1;
    const running=automatic&&!last;
    toggle.setAttribute('aria-label',last?'重播序章':running?'暫停動畫':'自動播放');
    toggle.innerHTML=icon(last?'undo':running?'pause':'play');
    root.classList.toggle('rolling',running&&!document.hidden);
    if(running&&!document.hidden)timer=setTimeout(()=>show(current+1),6500);
  }
  function show(i,clicked=false){
    clearLight?.();
    current=i;
    const last=i===2;
    const hadFocus=star===document.activeElement;
    root.dataset.act=i;
    scene(last?levelOf(1):dawn);
    for(const tab of root.querySelectorAll('[data-act]'))tab.setAttribute('aria-pressed',String(+tab.dataset.act===i));
    caption.innerHTML=lines(i);
    star.hidden=last;
    star.querySelector('span').textContent=acts[i].action;
    primary.classList.toggle('lit',last);
    route.classList.toggle('beacon',last);
    hint.innerHTML=last?'點發光的橘貓騎士，學會第一招。<span>集齊十道鐘聲，讓太陽回來！</span>':
      guided?'跟著亮光點「'+acts[i].action+'」，讓故事繼續。':'點亮光讓故事繼續，或選一位守關者看他的故事。';
    if(guided){
      if(last){primary.dataset.chapter='1';delete primary.dataset.cinema}
      else{delete primary.dataset.chapter;primary.dataset.cinema='advance'}
      primary.innerHTML=acts[i].action+' '+icon('arrow');
    }
    if(last&&hadFocus)primary.focus({preventScroll:true});
    if(i===1)clearLight=playChimes(root);
    if(clicked||i>0)sound(i===1?'chimes':i===2?'knock':'select',clicked);
    schedule();
  }
  root.addEventListener('click',e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    if(btn.dataset.act!=null){automatic=false;show(+btn.dataset.act,true)}
    else if(btn.dataset.cinema==='advance'&&current<acts.length-1){
      // This same button becomes the chapter link on the last beat.
      e.stopPropagation();
      show(current+1,true);
    }
    else if(btn===toggle){
      if(current===2){automatic=!guided&&!reduced.matches;show(0,true)}
      else{automatic=!automatic;schedule()}
    }
  },{signal});
  document.addEventListener('visibilitychange',schedule,{signal});
  reduced.addEventListener('change',()=>{if(reduced.matches){automatic=false;schedule()}},{signal});
  show(0);
  return ()=>{controller.abort();clearTimeout(timer);clearLight?.()};
}

const clues=[
  '松果滾進森林了！','跟著金色鷹羽走。','聽，遠處有齒輪聲。','城門外傳來狼嚎！',
  '閃電劈中了鐘槌！','橋下的晶洞在發光。','穿過晶洞，前面是冰宮。','誰在冰門後求救？','是誰抓住了魔王？',
];
function trailHint(id,party){
  if(!id)return '點守關者的頭像，看看他會教你哪一招。';
  if(id===levels.length)return party.count===levels.length?'點「讀終章」看看十聲鐘響後，王國發生了什麼事。':
    '終章還鎖著。十位守關者都成為夥伴，第十聲鐘才會響。';
  return clues[id-1]+'<span>點發光的「'+companionName(id+1)+'」讀下一章。</span>';
}

// newcomer：還沒有夥伴的孩子，先跟著橘貓走一步，再正式對戰。
function chapter(l,guided,newcomer){
  const id=l.id;
  return `<div class="legend-copy chapter">
    <div class="realm">${guided?'故事導覽 '+num(id)+' / 10':'第 '+num(id)+' 章'}<i></i>${l.chapter}</div>
    <h1 tabindex="-1">${companionName(id)}</h1>
    <p>${l.story}</p>
    <div class="lesson-row"><button class="lesson-preview" data-do="example">
      <strong>${l.skill}</strong><span>${icon('play')}看示範</span>
      <small>${l.mission}</small>
    </button>${id===1?newcomer?`<button class="try-first" data-do="play">${icon('swords')}直接挑戰</button>`:
      `<button class="try-first" data-do="tryMove">${icon('compass')}試走一手</button>`:''}</div>
    <div class="leaf-controls">
      <button data-chapter="${id-1}">${icon('left')}${id===1?'序章':'上一章'}</button>
      ${id===1&&newcomer?`<button class="play" data-do="tryMove">${icon('compass')}跟橘貓走第一步</button>`:`<button class="play" data-do="play">${icon('swords')}挑戰本關</button>`}
      ${id===levels.length?`<button class="ending-link" data-do="ending">讀終章${icon('book')}</button>`:`<button data-chapter="${id+1}">下一章${icon('right')}</button>`}
    </div>
  </div>`;
}

export function legend(id,party,guided=false){
  const route=levels.map(l=>{
    const name=companionName(l.id);
    const joined=party.has(l.id);
    return `<button data-chapter="${l.id}" ${id===l.id?'aria-current="step"':''} ${id&&id<10&&id+1===l.id?'class="beacon"':''}
      aria-label="第 ${l.id} 章 ${name}，${l.skill}${joined?'，已加入隊伍':''}${party.sealed(l.id)?'，鐘聲印記已敲響':''}">
      <span class="seal"><img alt="" src="art/face-${l.art}.webp"><b>${num(l.id)}</b>${joined?icon(party.sealed(l.id)?'bell':'crown'):''}</span>
      <strong>${name}</strong><span class="specialty">${l.skill}</span>
    </button>`;
  }).join('');
  return `<section class="legend${guided?' guided':''}">
    <div class="legend-stage">${id?chapter(levelOf(id),guided,!party.count):opening(guided)}</div>
    <section class="trail" aria-labelledby="trail-title">
      <h2 id="trail-title">十位守關者 ${icon('sparkle')} 十大棋招</h2>
      <p>${trailHint(id,party)}</p>
      <div class="waypoints">${route}</div>
    </section>
  </section>`;
}

// The ending is the reward for the tenth companion. Until then the last page
// only shows how far the bell still is.
export function epilogue(party){
  const next=levels.find(l=>!party.has(l.id));
  if(next)return `<section class="legend finale sealed">
    <div class="legend-stage"><div class="legend-copy chapter">
      <div class="realm">${icon('book')} 遠征終章<i></i>還沒打開</div>
      <h1 tabindex="-1">第十聲還沒響</h1>
      <p>終章鎖在鐘樓最高的地方。十位守關者都成為夥伴，第十聲鐘才會響，太陽才會醒來。</p>
      <p>現在有 ${party.count} 位夥伴同行。下一位是${companionName(next.id)}。</p>
      <div class="tale-actions"><button class="play" data-challenge="${next.id}">挑戰${companionName(next.id)} ${icon('arrow')}</button>
      <button class="guide-link" data-chapter="10">${icon('left')}回第十章</button></div>
    </div></div>
    <section class="trail"><h2>你的遠征 ${icon('sparkle')} 夥伴 ${party.count} / 10</h2>
      <p>打贏一場正式對戰，就能邀請那位守關者加入隊伍。</p>
      <button class="btn" data-do="party">${icon('party')}查看遠征夥伴</button></section>
  </section>`;
  return `<section class="legend finale">
    <div class="legend-stage"><div class="legend-copy chapter">
      <div class="realm">${icon('sun')} 遠征終章<i></i>第 100 個早晨</div>
      <h1 tabindex="-1">黎明再臨</h1>
      <p>最後一步，將死！纏著鐘槌的黑影碎了。魔王攤開手，交出第十聲。十位夥伴把棋子放回鐘下，第一束陽光越過村莊。</p>
      <p>橘貓瞇起眼睛。「太陽起床了。明天，換你來敲鐘，好嗎？」</p>
      <div class="tale-actions"><button class="play" data-do="home">選對手出發 ${icon('arrow')}</button>
      <button class="guide-link" data-chapter="10">${icon('left')}回第十章</button></div>
    </div></div>
    <section class="trail"><h2>你的遠征 ${icon('sparkle')} 夥伴 ${party.count} / 10</h2>
      <p>打贏一場正式對戰，就能邀請那位守關者加入隊伍。</p>
      <button class="btn" data-do="party">${icon('party')}查看遠征夥伴</button></section>
  </section>`;
}

// The sample has its own rules instance. It never starts the AI or writes a game.
export function examplePage(id){
  return `<section class="example">
    <p>${levelOf(id).mission}</p>
    <div class="sample-board"></div>
    <p class="sample-line" aria-live="polite"></p>
    <div class="end-buttons">
      <button class="btn" data-do="dismiss">回到故事</button>
      ${id===1?'<button class="btn try-move" data-do="tryMove" hidden>親手試走</button>':''}
      <button class="btn gold" data-do="demonstrate"></button>
    </div>
  </section>`;
}
export function demonstrate(root,id,after){
  const sample=examples[id-1];
  const game=new Chess(sample.fen);
  const move=game.move(sample.move);
  if(!after)game.undo();
  const box=root.querySelector('.sample-board');
  box.innerHTML=board(game,'w',after?{
    last:move,arrow:sample.arrows.map(([from,to,kind])=>({from,to,blocked:kind==='blocked'})),
  }:{last:{from:move.from}});
  if(after)animateMove(box,move,'w');
  root.querySelector('.sample-line').textContent=after?sample.after:sample.before;
  const trigger=root.querySelector('[data-do="demonstrate"]');
  const trial=root.querySelector('.try-move');
  if(trial&&id===1)trial.hidden=!after;
  trigger.dataset.after=String(after);
  trigger.innerHTML=after?icon('undo')+'回到走前':icon('play')+'走一步看結果';
}
