import { flatArt } from './3d/flat-pieces.js?v=realm-4';

export const rules = ['講話要舉手', '上課要坐好', '要愛惜教材'];
export const openingTitle = '認識老師、猜棋局與領棋具';

// The first eight minutes stay together even when the group needs extra time for sets.
export function openingPart(page, minutes) {
  if (page === 'welcome') return '0–3 分 自我介紹與班規';
  if (page === 'handout') return `8–${minutes} 分 發棋具`;
  return '3–8 分 猜棋局';
}

export function openingSchedule(minutes = 10) {
  return ['welcome','intro1','handout'].map(page => openingPart(page,minutes)).join('　');
}

export function ruleList() {
  return `<ol class="first-rules">${rules.map((rule,i) =>
    `<li><b>0${i+1}</b> ${rule}</li>`).join('')}</ol>`;
}

function title(text, live) {
  return live ? `<h1 tabindex="-1">${text}</h1>`
    : `<h3 id="opening-prompt-title" tabindex="-1">${text}</h3>`;
}

export function welcomeSlide(live = false) {
  return `<div class="first-sheet">
    <div>
      ${title('老師的自我介紹', live)}
      <label class="first-name">我是<input data-intro-name aria-label="老師的稱呼（可留白）" autocomplete="off" maxlength="6" spellcheck="false">老師</label>
    </div>
    <div class="first-code"><strong>班規</strong>${ruleList()}</div>
  </div>`;
}

export function handoutSlide(live = false) {
  return `<div class="first-sheet first-sets">
    <div>
      ${title('一起領棋具', live)}
      <p>每組一副棋，先把棋盤攤開。</p>
      <p>右下角是淺色格嗎？</p>
      <p>只拿出一枚<strong>白車</strong>，其他棋子留在盒裡。</p>
    </div>
    <figure><img src="${flatArt('w','r')}" alt="頂端有城牆形狀的白車"><figcaption>白車</figcaption></figure>
  </div>`;
}
