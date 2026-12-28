import { programFor } from './program.js?v=welcome-1';
import { planLabel, planURL } from './track.js?v=tracks-1';
import { demoMotion } from './demo-motion.js?v=interactive-opening-1';
import { icon } from './3d/icons.js?v=realm-4';

const hello = '嗨，我是羊羊老師！歡迎踏上西洋棋的旅程。今天我們一起來備課囉！先選這一班有幾堂課、每堂多久。我們的目標，是讓孩子自己下一盤棋！';
const voice = '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14"/></svg>';
const play = (label, href) => `<a class="chapter-action" href="${href}">${label}${icon('arrow')}</a>`;
const face = '<span aria-hidden="true" class="guide-portrait"></span>';
const trail = (step) => `<span class="chapter-step">${icon('book')}第零章<span>學習地圖導覽</span><small>${step}</small></span>`;

function choices(name,label,values,current) {
  return `<fieldset><legend>${label}</legend>${values.map(([n,copy]) =>
    `<label><input type="radio" name="${name}" value="${n}" ${n===current?'checked':''}><span>${copy}</span></label>`
  ).join('')}</fieldset>`;
}

function cover(plan) {
  return `<section class="chapter-intro">
    <div class="cover-greeting">嗨，我是羊羊老師！<button type="button" data-speak hidden aria-label="朗讀歡迎詞" title="朗讀歡迎詞">${voice}</button></div>
    <h1 tabindex="-1">歡迎踏上<br><em>西洋棋</em>的旅程</h1>
    <p>今天我們一起來備課囉！這一班怎麼上？</p>
    <div class="class-picker">
      ${choices('count','總堂數',[[8,'8 堂'],[5,'5 堂']],plan.count)}
      ${choices('duration','每堂',[[60,'1 小時'],[90,'1.5 小時']],plan.duration)}
    </div>
    ${play(icon('book')+'第零章・學習地圖導覽',planURL(plan,'#chapter-0'))}
    <span class="speech-status" role="status"></span>
  </section>`;
}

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
  const title = back ? '第零章・學習地圖導覽' : '西洋棋備課之旅';
  document.title = title + '｜棋盤探險隊';
  return `<div class="gate chapter ${back ? 'chapter-inner' : 'chapter-cover'}">
    <header class="gate-head">${brand}
      <nav aria-label="備課導覽">
        ${back ? `<a href="${back[0]}">${icon('left')}${back[1]}</a>` :
          '<a class="gate-arena" href="../arena/" target="_blank" rel="noopener" aria-label="學生對戰站・棋境遠征（另開分頁）">學生對戰站 ↗</a>'}
        <a data-skip-cover href="${back?'#home':planURL(plan,'#home')}">直接進備課站${icon('arrow')}</a>
      </nav>
    </header>
    ${routeMap ? map(plan) : goal ? finishLine(diagram,plan) : cover(plan)}
  </div>`;
}

export function bindChapter(app,plan={count:8,duration:60}) {
  const picker = app.querySelector('.class-picker');
  if (picker) picker.onchange = () => {
    const read = key => Number(picker.querySelector(`input[name="${key}"]:checked`).value);
    const chosen = {count:read('count'),duration:read('duration')};
    app.querySelector('.chapter-action').href = planURL(chosen,'#chapter-0');
    app.querySelector('[data-skip-cover]').href = planURL(chosen,'#home');
  };
  const speak = app.querySelector('[data-speak]');
  let speaking;
  const synth = window.speechSynthesis;
  if (speak && synth && window.SpeechSynthesisUtterance) {
    speak.hidden = false;
    const status = app.querySelector('.speech-status');
    const label = (playing) => {
      speak.title = playing ? '停止朗讀' : '朗讀歡迎詞';
      speak.setAttribute('aria-label',speak.title);
      speak.innerHTML = playing ? '<span aria-hidden="true">■</span>' : voice;
    };
    speak.onclick = () => {
      if (speaking) {
        speaking = null;
        synth.cancel();
        label(false);
        return;
      }
      status.textContent = '';
      const line = new SpeechSynthesisUtterance(hello);
      const voices = synth.getVoices();
      const local = voices.find(v=>/^zh[-_]TW/i.test(v.lang)) || voices.find(v=>/^zh([-_]CN|[-_]Hans|$)/i.test(v.lang));
      if (local) line.voice = local;
      line.lang = local?.lang || 'zh-TW';
      line.rate = .96;
      line.onend = line.onerror = event => {
        if (speaking !== line) return;
        speaking = null;
        label(false);
        if (event.error) status.textContent = '這台裝置暫時無法朗讀，請直接翻開第零章。';
      };
      speaking = line;
      label(true);
      synth.speak(line);
    };
  }
  const stops = app.querySelectorAll('[data-stop]');
  for (const button of stops) button.onclick=()=>{
    for (const other of stops) other.setAttribute('aria-pressed',String(button===other));
    const detail = app.querySelector('#map-detail');
    detail.innerHTML = checkpoint(Number(button.dataset.stop),programFor(plan.count));
    if (detail.getBoundingClientRect().bottom > window.innerHeight) {
      detail.scrollIntoView({block:'nearest',behavior:'instant'});
    }
  };
  const stop = () => {
    if (speaking) {
      speaking=null;
      synth.cancel();
      speak.title = '朗讀歡迎詞';
      speak.setAttribute('aria-label',speak.title);
      speak.innerHTML = voice;
    }
    window.removeEventListener('pagehide',stop);
  };
  window.addEventListener('pagehide',stop,{once:true});
  return stop;
}
