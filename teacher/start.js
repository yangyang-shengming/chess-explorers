import { course } from './course-data.js';
import { firstTime } from './first-time.js?v=night-1';

// 從零開始：八堂的重點直接讀各堂小抄，改小抄，這裡就跟著變。
const box = document.getElementById('lines');
const lines = course.lessons.map(({number, title}) => ({no: number, title, href: './#lesson-' + number, line: firstTime[number].line}));
box.innerHTML = lines.map(({no, title, href, line}) => `<li><a href="${href}">${no}　${title}</a><button type="button">點一下，看那一句</button><span hidden>${line}</span></li>`).join('');
box.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  button.nextElementSibling.hidden = false;
  button.remove();
});
let done = [];
try { done = JSON.parse(localStorage.getItem('chess-explorers:start:v1')) || []; } catch { /* 第一次來 */ }
document.querySelectorAll('[data-id]').forEach(input => {
  input.checked = done.includes(input.dataset.id);
  input.onchange = () => { try { localStorage.setItem('chess-explorers:start:v1', JSON.stringify([...document.querySelectorAll('[data-id]:checked')].map(({dataset}) => dataset.id))); } catch { /* 存不了也能看 */ } };
});
document.getElementById('print').onclick = () => print();
