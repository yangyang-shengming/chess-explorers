// Keep the class picker and greeting independent of lesson, book and board data.
import { parsePlan, planURL } from './track.js?v=tracks-1';
import { icon } from './3d/icons.js?v=realm-4';

const crest = `<svg viewBox="0 0 48 54" width="43" height="48" fill="currentColor" aria-hidden="true">
  <path d="M24 1 45 9v16Q45 42 24 53 3 42 3 25V9Zm0 2L5 10v15q0 15 19 26 19-11 19-26V10Z" fill-rule="evenodd"/>
  <path d="M19 8l5 4C37 12 40 25 36 36H14c0-7 10-10 11-16-2 4-6 3-10 7l-4-3 9-11Zm0 10 4-1-1-1-3 1Zm10-2c6 5 2 12 5 17 1-7 1-13-5-17Z" fill-rule="evenodd"/>
  <path d="M14 38h22l-3 3H17Z"/></svg>`;

export const portalBrand = picker => `<a href="${picker ? '#home' : '#welcome'}" class="gate-brand">${crest}<span>棋盤探險隊<small>CHESS EXPLORERS</small></span></a>`;

const hello = '嗨，我是羊羊老師！歡迎踏上西洋棋的旅程。今天我們一起來備課囉！先選這一班有幾堂課、每堂多久。我們的目標，是讓孩子自己下一盤棋！';
const voice = '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14"/></svg>';
export const play = (label, href) => `<a class="chapter-action" href="${href}">${label}${icon('arrow')}</a>`;

function choices(name,label,values,current) {
  return `<fieldset><legend>${label}</legend>${values.map(([n,copy]) =>
    `<label><input type="radio" name="${name}" value="${n}" ${n===current?'checked':''}><span>${copy}</span></label>`
  ).join('')}</fieldset>`;
}

export function cover(plan) {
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

export function chapterLayout(brand,plan,back,content) {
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
    ${content}
  </div>`;
}

export function bindWelcome(app) {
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

export function startWelcome(app) {
  let plan = parsePlan(location.search);
  if (!plan) {
    let duration;
    try { duration = JSON.parse(localStorage.getItem('chess-explorers:lesson-timing:v1'))?.duration; } catch {}
    plan = {count:8, duration:duration === 90 ? 90 : 60};
  }
  document.body.classList.add('at-gate');
  document.querySelector('meta[name="theme-color"]').content = '#0b1631';
  app.innerHTML = chapterLayout(portalBrand(false),plan,null,cover(plan));
  return bindWelcome(app);
}
