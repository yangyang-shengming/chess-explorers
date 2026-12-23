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

if (globalThis.document?.getElementById('sheets')) start();

function start() {
  const $ = id => document.getElementById(id);
  const list = Object.entries(checks);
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
}
