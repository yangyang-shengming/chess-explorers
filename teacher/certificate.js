// 八堂上完的證書。名字只留在這個畫面，不存進瀏覽器。
import { course } from './course-data.js';
import { pieceArt } from '../piece-art.js?v=pieces-4';

// 每堂一枚棋、一句「我會」。做到了由老師蓋章，不預先打勾。
export const skills = {
  1: ['r', '讓車、主教和皇后走到想去的格子'],
  2: ['n', '跳馬，也知道兵怎麼走、怎麼吃'],
  3: ['k', '在國王被將軍時，想辦法救他'],
  4: ['q', '分辨將死和逼和'],
  5: ['p', '王車易位，也會讓兵升變'],
  6: ['n', '找出馬叉，一次攻擊兩枚棋'],
  7: ['q', '用皇后和國王一起收尾'],
  8: ['b', '和同學下一盤，再回頭看自己的棋'],
};

// 班級名單常帶座號，也有「Smith, John」這種寫法。貼上好幾行時，一行就是一個人。
export const namesFrom = (text) => {
  const lines = text.trim().split('\n'), clean = (name) => name.replace(/^\s*\d+\s*[.．、,，)）:：]?/, '').trim();
  return lines.flatMap((line) => clean(line).split(lines.length > 1 ? /[，、]/ : /[,，、]/)).map(clean).filter(Boolean).slice(0, 40);
};
const safe = (value) => String(value).replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);

export function certificate({ name = '', group = '', when = '' }) {
  return `<article class="ce-page"><header><small>棋盤探險隊${group ? '　' + safe(group) : ''}</small><h2>西洋棋小棋手證書</h2>
      <p class="ce-name"><strong>${safe(name)}</strong>走完八堂西洋棋課。蓋了章的，就是現在會的：</p></header>
    <ol>${course.lessons.map(({ number }) => `<li><i aria-hidden="true"></i><img src="${pieceArt('b', skills[number][0])}" alt=""><span>${skills[number][1].split(/(?<=，)/).map((part) => `<b>${part}</b>`).join('')}</span></li>`).join('')}</ol>
    <footer><p class="ce-word">老師想對你說：</p><p><span>${safe(when) || '　　年　　月　　日'}</span><span>老師 <u></u></span></p></footer></article>`;
}

if (typeof document !== 'undefined') {
  const $ = (selector) => document.querySelector(selector), now = new Date();
  $('#date').value = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  const show = () => {
    const names = namesFrom($('#names').value), [year, month, day] = $('#date').value.split('-').map(Number);
    const shared = { group: $('#group').value.trim(), when: year ? `${year} 年 ${month} 月 ${day} 日` : '' };
    $('#pages').innerHTML = (names.length ? names : ['']).map((name) => certificate({ ...shared, name })).join('');
    $('#print').textContent = names.length > 1 ? `列印 ${names.length} 張` : names.length ? '列印這一張' : '列印空白證書';
  };
  $('#tools').oninput = show;
  $('#tools').onsubmit = (event) => { event.preventDefault(); print(); };
  show();
}
