import { course } from './course-data.js';
import { plans } from './plans.js?v=interactive-opening-1';
import { demoMotion } from './demo-motion.js?v=interactive-opening-1';
import { icon } from './3d/icons.js?v=realm-4';

const hello = '嗨，我是楊洋老師！歡迎踏上西洋棋的旅程。今天我們一起來備課囉！開始之前，先看看八堂課後，孩子能自己做到什麼吧。';
const voice = '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14"/></svg>';
const play = (label, href) => `<a class="chapter-action" href="${href}">${label}${icon('arrow')}</a>`;
const face = '<span aria-hidden="true" class="guide-portrait"></span>';
const trail = (step) => `<span class="chapter-step">${icon('book')}第零章<span>學習地圖導覽</span><small>${step}</small></span>`;

function cover() {
  return `<section class="chapter-intro">
    <div class="cover-greeting">嗨，我是楊洋老師！<button type="button" data-speak hidden aria-label="朗讀歡迎詞" title="朗讀歡迎詞">${voice}</button></div>
    <h1 tabindex="-1">歡迎踏上<br><em>西洋棋</em>的旅程</h1>
    <p>今天我們一起來備課囉！<br>先看看八堂課後，孩子能自己做到什麼。</p>
    ${play(icon('book')+'第零章・學習地圖導覽','#chapter-0')}
    <span class="speech-status" role="status"></span>
  </section>`;
}

// A concrete example from lesson 8. This board never starts or records a match.
function finishLine(diagram) {
  const [, move] = demoMotion[8].frames;
  return `<section class="chapter-goal">
    <div class="goal-copy">
      ${trail('學習目標')}
      <h1 tabindex="-1">八堂課後，<br>讓孩子自己下棋。</h1>
      <p>兩人擺好棋，輪流走。遇到將軍，知道怎麼救王。下課前，請孩子挑一步棋，說說自己的想法。</p>
      <div class="goal-question">${face}<div><strong>楊洋老師</strong>「這一步，你為什麼這樣走？」</div></div>
    </div>
    <figure class="goal-replay">
      <div class="goal-position" role="img" aria-label="西洋棋起始盤面，白兵從 e2 前進兩格到 e4">${diagram(move, true)}</div>
      <figcaption><span class="goal-child" aria-hidden="true"></span><span>「我想先搶住中心！如果再走一次，我也可以先跳馬。」</span></figcaption>
    </figure>
    <div class="goal-next">${play('看看八堂課怎麼走','#map')}</div>
  </section>`;
}

// Keep titles, destinations and check points tied to the same eight prep packs.
const landmarks = [
  [6, '車、主教、皇后怎麼走'], [8, '王、馬、兵怎麼走'], [5, '將軍時怎麼救王'],
  [4, '分清將死和逼和'], [0, '特殊走法與開局'], [12, '看威脅，找馬叉'],
  [10, '王和皇后合作將死'], [11, '對弈，回看關鍵一步'],
];
function checkpoint(n) {
  return `<div><strong>第 ${n} 堂・${landmarks[n-1][1]}</strong>
    <p>${plans[n].check}</p></div>
    <a href="#lesson-${n}">看第 ${n} 堂備課包${icon('right')}</a>`;
}
function map() {
  return `<section class="chapter-map">
    ${trail('八堂課')}
    <h1 tabindex="-1">從第一步，到第一盤棋</h1>
    <p>點一堂課，看看孩子要練會什麼。</p>
    <div class="map-stops" role="group" aria-label="八堂課的學習地圖">
      ${course.lessons.map(({number:n,title},i) => {
        const [slot, summary] = landmarks[i];
        return `<button type="button" data-stop="${n}" aria-controls="map-detail" aria-pressed="${n===1}">
          <span class="map-medal" style="--art-x:${slot%4*100/3}%;--art-y:${Math.floor(slot/4)*100/3}%"><span>第 ${n} 堂</span></span>
          <span><strong>${title}</strong><small>${summary}</small></span></button>`;
      }).join('')}
    </div>
    <div class="map-bottom"><section id="map-detail" aria-live="polite" aria-atomic="true">${checkpoint(1)}</section>
      ${play('一起備第一堂課','#home/practice')}
    </div>
  </section>`;
}

export const chapterPages = ['','welcome','chapter-0','map'];
export function renderChapter(key, brand, diagram) {
  const goal = key==='chapter-0', routeMap = key==='map';
  const back = routeMap ? ['#chapter-0','學習目標'] : goal ? ['#welcome','回封面'] : null;
  const title = back ? '第零章・學習地圖導覽' : '西洋棋備課之旅';
  document.title = title + '｜棋盤探險隊';
  return `<div class="gate chapter ${back ? 'chapter-inner' : 'chapter-cover'}">
    <header class="gate-head">${brand}
      <nav aria-label="備課導覽">
        ${back ? `<a href="${back[0]}">${icon('left')}${back[1]}</a>` : ''}
        <a href="#home">直接進備課站${icon('arrow')}</a>
      </nav>
    </header>
    ${routeMap ? map() : goal ? finishLine(diagram) : cover()}
  </div>`;
}

export function bindChapter(app) {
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
    detail.innerHTML = checkpoint(Number(button.dataset.stop));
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
