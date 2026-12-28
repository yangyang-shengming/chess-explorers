import { programFor } from './program.js?v=welcome-1';
import { planLabel } from './track.js?v=tracks-1';
import { demoMotion } from './demo-motion.js?v=interactive-opening-1';
import { icon } from './3d/icons.js?v=realm-4';

import { play, cover, chapterLayout, bindWelcome } from './welcome.js?v=perf-1';

const face = '<span aria-hidden="true" class="guide-portrait"></span>';
const trail = (step) => `<span class="chapter-step">${icon('book')}第零章<span>學習地圖導覽</span><small>${step}</small></span>`;

// Both versions end at the same real game. The example never records a match.
function finishLine(diagram,plan) {
  const count = plan.count === 5 ? '五' : '八';
  const [, move] = demoMotion[8].frames;
  return `<section class="chapter-goal">
    <div class="goal-copy">
      ${trail(planLabel(plan))}
      <h1 tabindex="-1">${count}堂課後，<br>讓孩子自己下棋。</h1>
      <p>兩人自己擺好棋，白方先走，輪流按規則下棋。被將軍時能救王，也能分辨將死和逼和。<br>下完後，請孩子挑一步棋，說說自己的想法。</p>
      <div class="goal-question">${face}<div><strong>羊羊老師</strong>「這一步，你為什麼這樣走？」</div></div>
    </div>
    <figure class="goal-replay">
      <div class="goal-position" role="img" aria-label="西洋棋起始盤面，白兵從 e2 前進兩格到 e4">${diagram(move, true)}</div>
      <figcaption><span class="goal-child" aria-hidden="true"></span><span>「我想先搶住中心！如果再走一次，我也可以先跳馬。」</span></figcaption>
    </figure>
    <div class="goal-next">${play('看看'+count+'堂課怎麼走','#map')}</div>
  </section>`;
}

// Keep the art aligned with the subject, even when the class numbers change.
const landmarks = [
  [6, '車、主教、皇后怎麼走'], [8, '王、馬、兵怎麼走'], [5, '將軍時怎麼救王'],
  [4, '分清將死和逼和'], [0, '特殊走法與開局'], [12, '看威脅，找馬叉'],
  [10, '王和皇后合作將死'], [11, '對弈，回看關鍵一步'],
];
function landmark(program,n) {
  if (program.count === 5 && n === 2) return [8,'王、馬、兵與擺盤'];
  if (program.count === 5 && n === 3) return [5,'救王，分清將死和逼和'];
  if (program.count === 5 && n === 4) return [0,'特殊走法，從開局試下'];
  return landmarks[program.sources[n][0]-1];
}
function checkpoint(n,program) {
  return `<div><strong>第 ${n} 堂・${landmark(program,n)[1]}</strong>
    <p>${program.plans[n].check}</p></div>
    <a href="#lesson-${n}">看第 ${n} 堂備課包${icon('right')}</a>`;
}
function map(plan) {
  const program = programFor(plan.count);
  return `<section class="chapter-map">
    ${trail(planLabel(plan))}
    <h1 tabindex="-1">從第一步，到第一盤棋</h1>
    <p><span>${plan.count===5 ? '第 4 堂試下，第 5 堂自己對弈。' : '加練馬叉和王、后收尾，第 8 堂自己對弈。'}</span><span>${plan.duration===90 ? '多 30 分鐘換手練習。點堂次看重點。':'點一堂課，看看孩子要練會什麼。'}</span></p>
    <div class="map-stops" data-count="${plan.count}" role="group" aria-label="${planLabel(plan)}的學習地圖">
      ${program.lessons.map(({number:n,title}) => {
        const [slot, summary] = landmark(program,n);
        return `<button type="button" data-stop="${n}" aria-controls="map-detail" aria-pressed="${n===1}">
          <span class="map-medal" style="--art-x:${slot%4*100/3}%;--art-y:${Math.floor(slot/4)*100/3}%"><span>第 ${n} 堂</span></span>
          <span><strong>${title}</strong><small>${summary}</small></span></button>`;
      }).join('')}
    </div>
    <div class="map-bottom"><section id="map-detail" aria-live="polite" aria-atomic="true">${checkpoint(1,program)}</section>
      ${play('一起備第一堂課','#home/practice')}
    </div>
  </section>`;
}

export const chapterPages = ['','welcome','chapter-0','map'];
export function renderChapter(key, brand, diagram, plan={count:8,duration:60}) {
  const goal = key==='chapter-0', routeMap = key==='map';
  const back = routeMap ? ['#chapter-0','學習目標'] : goal ? ['#welcome','回封面'] : null;
  const content = routeMap ? map(plan) : goal ? finishLine(diagram,plan) : cover(plan);
  return chapterLayout(brand,plan,back,content);
}

export function bindChapter(app,plan={count:8,duration:60}) {
  if (app.querySelector('.class-picker')) return bindWelcome(app);
  const stops = app.querySelectorAll('[data-stop]');
  for (const button of stops) button.onclick=()=>{
    for (const other of stops) other.setAttribute('aria-pressed',String(button===other));
    const detail = app.querySelector('#map-detail');
    detail.innerHTML = checkpoint(Number(button.dataset.stop),programFor(plan.count));
    if (detail.getBoundingClientRect().bottom > window.innerHeight) {
      detail.scrollIntoView({block:'nearest',behavior:'instant'});
    }
  };
}
