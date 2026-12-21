import {Chess} from '../vendor/chess.js';
import {levels,levelOf,num} from './levels.js?v=3';
import {icon} from './art.js?v=3';
import {companionName} from './companions.js?v=3';
import {examples} from './examples.js';
import {board,animateMove} from './board.js?v=3';

export const dawn={id:0,art:'dawn',gold:'#ffdb92',light:'#ffd781'};
const seenKey='chess-odyssey:prologue:1';

// Keep bookmarked chapters, specific opponents and practice links independent
// of the first visit. A reload before leaving the opening does not dismiss it.
export function entrance(params,storage){
  const page=params.get('page');
  if(['story','prologue','daily','growth','lobby'].includes(page))return page;
  if(params.has('level'))return 'lobby';
  try{if(storage?.getItem(seenKey)==='1')return 'lobby'}catch{}
  return 'prologue';
}
export function acknowledge(storage){
  try{storage?.setItem(seenKey,'1')}catch{}
}

function opening(){
  return `<div class="legend-copy opening">
    <div class="realm">${icon('book')}遠征序章<i></i></div>
    <h1 tabindex="-1">黎明之鐘</h1>
    <p>從前，太陽聽到第十聲鐘響才會起床。<br>一夜之間，鐘裂了，十道鐘聲躲進十枚棋子。</p>
    <p>第九十九個夜晚，橘貓騎士捧著白馬來敲門。<br>「第一聲在這裡！要跟我一起找回太陽嗎？」</p>
    <button class="play" data-chapter="1">翻開第一章 ${icon('arrow')}</button>
  </div>`;
}

function chapter(l){
  const id=l.id;
  return `<div class="legend-copy chapter">
    <div class="realm">第 ${num(id)} 章<i></i>${l.chapter}</div>
    <h1 tabindex="-1">${companionName(id)}</h1>
    <p>${l.story}</p>
    <button class="lesson-preview" data-do="example">
      <strong>${l.skill}</strong><span>${icon('play')}看示範</span>
      <small>${l.mission}</small>
    </button>
    <div class="leaf-controls">
      <button data-chapter="${id-1}">${icon('left')}${id===1?'序章':'上一章'}</button>
      <button class="play" data-do="play">${icon('swords')}挑戰本關</button>
      ${id===levels.length?`<button data-chapter="0">回序章${icon('book')}</button>`:`<button data-chapter="${id+1}">下一章${icon('right')}</button>`}
    </div>
  </div>`;
}

export function legend(id,party){
  const route=levels.map(l=>{
    const name=companionName(l.id);
    const joined=party.has(l.id);
    return `<button data-chapter="${l.id}" ${id===l.id?'aria-current="step"':''}
      aria-label="第 ${l.id} 章 ${name}，${l.skill}${joined?'，已加入隊伍':''}">
      <span class="seal"><img alt="" src="art/face-${l.art}.webp"><b>${num(l.id)}</b>${joined?icon('crown'):''}</span>
      <strong>${name}</strong><span class="specialty">${l.skill}</span>
    </button>`;
  }).join('');
  return `<section class="legend">
    <div class="legend-stage" aria-live="polite">${id?chapter(levelOf(id)):opening()}</div>
    <section class="trail" aria-labelledby="trail-title">
      <h2 id="trail-title">十位守關者 ${icon('sparkle')} 十大棋招</h2>
      <p>點頭像看故事、學棋招。<span>打贏守關者，就能邀他帶著鐘聲同行。</span></p>
      <div class="waypoints">${route}</div>
    </section>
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
  trigger.dataset.after=String(after);
  trigger.innerHTML=after?icon('undo')+'回到走前':icon('play')+'走一步看結果';
}
