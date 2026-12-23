import { firstTime } from './first-time.js?v=night-1';

// 全班學習紀錄：每堂只看一件事。名字手寫，不存進瀏覽器。
export const checks = {
  1: '說出車、主教、皇后怎麼走',
  2: '幫馬找出三個落點',
  3: '國王被將軍，救得回來',
  4: '分出將死和逼和',
  5: '演一次王車易位',
  6: '找到一步，同時攻擊兩枚棋',
  7: '說出誰在保護皇后',
  8: '指一步棋，說當時在想什麼',
};

const list = Object.entries(checks);

// 寫給一位家長：先說做得到的，再說提醒後做得到的。
export const letterTo = (marks, page) => {
  const pick = kind => list.filter(([no]) => marks[no] === kind);
  const yes = pick('yes'), help = pick('help');
  if (!yes.length && !help.length) return '';
  const { home } = firstTime[(help[0] || list.at(-1))[0]];
  const lines = rows => rows.map(([, can]) => '・' + can).join('\n');
  return ['您好，跟您分享孩子在西洋棋課的學習。',
    yes.length && '現在自己做得到：\n' + lines(yes),
    help.length && '提醒一下就做得到：\n' + lines(help),
    `回家可以一起玩：${home.text}\n${new URL(home.href, page).href}`].filter(Boolean).join('\n\n');
};

if (globalThis.document?.getElementById('sheets')) start();

function start() {
  const $ = id => document.getElementById(id);
  const size = 20;
  const sheet = rows => `<article class="rc-sheet"><header><h2>西洋棋課　全班學習紀錄</h2><p>班級＿＿＿＿＿＿　老師＿＿＿＿＿＿　開始日期＿＿＿＿＿</p></header>
    <table><thead><tr><th class="who"><b>名字</b></th>${list.map(([no, can]) => `<th><b>${no}</b>${can}</th>`).join('')}<th class="more"><b>想記住的事</b></th></tr></thead>
    <tbody>${`<tr>${'<td></td>'.repeat(10)}</tr>`.repeat(rows)}</tbody></table>
    <div class="rc-key"><b>○</b>自己做得到　　<b>△</b>提醒後做得到　　<b>空白</b>還沒看到，下一堂先請他<br>跟家長說的時候，先說 ○，再說 △：「他自己找到馬叉。國王被將軍時，提醒他先看誰在攻擊，他就救回來了。」</div></article>`;
  function draw() {
    const kids = Math.min(60, Math.max(1, Math.round(Number($('kids').value)) || 12));
    $('sheets').innerHTML = Array.from({length: Math.ceil(kids / size)}, (_, i) => sheet(Math.min(size, kids > size ? size : Math.max(kids + 2, 10)))).join('');
  }
  try { $('kids').value = JSON.parse(localStorage.getItem('chess-explorers:prep:v1'))?.kids || 12; } catch { /* 沒算過開課準備 */ }
  $('kids').oninput = draw;
  $('print').onclick = () => print();
  draw();
  // 一次寫一位孩子。選了什麼不會存起來。
  $('picks').innerHTML = list.map(([no, can]) => `<fieldset><legend>${no}　${can}</legend>${[['yes', '○ 自己會'], ['help', '△ 提醒後會'], ['', '還沒看到']].map(([value, text]) => `<label><input type="radio" name="p${no}" value="${value}"${value ? '' : ' checked'}>${text}</label>`).join('')}</fieldset>`).join('');
  $('picks').onchange = () => {
    const marks = Object.fromEntries(list.map(([no]) => [no, document.querySelector(`[name=p${no}]:checked`).value]));
    $('message').value = letterTo(marks, location.href);
    $('copied').textContent = '';
  };
  $('copy').onclick = async () => {
    const box = $('message');
    if (!box.value.trim()) { $('copied').textContent = '先在上面點一項。'; return; }
    try { await navigator.clipboard.writeText(box.value); $('copied').textContent = '複製好了，貼給那一位家長。'; }
    catch { box.focus(); box.select(); $('copied').textContent = '文字已經選好，長按或按 Ctrl+C 複製。'; }
  };
}
