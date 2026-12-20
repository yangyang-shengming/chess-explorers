const steps = [
  {
    mode: 'orbit', name: '3D 全景', scene: panorama,
    text: '看盾牌和<b>白方走棋／黑方走棋</b>，先點棋子再點落點。<br>試走不通的格子，讀一讀原因。換手時棋盤方向不變。<br>拖曳旋轉，雙指或 ＋、－ 縮放。按準星復位，右上角可開全螢幕。',
  },
  {
    mode: 'walk', name: '第一人稱', scene: lookout,
    text: '點 <b>第一人稱</b>，用小地圖或方向鍵換位置，拖曳環顧四周。<br>開啟<b>全場攻擊線</b>後，點小地圖就能查該格的攻防。<br>關閉攻擊線後，切回 <b>3D 全景</b> 或 <b>2D 俯視</b> 走棋。',
  },
  {
    mode: 'flat', name: '2D 俯視', scene: overhead,
    text: '點 <b>2D 俯視</b>，用棋盤邊的字母和數字找白兵。<br>點 <b>e2</b>，再點 <b>e4</b>。前面兩格都空，兵第一步就能衝兩格。<br>走到底線時可選擇升變為皇后、車、主教或馬。',
  },
  {
    mode: 'magic', name: '魔法動畫', scene: magic,
    text: '在自由探索開啟 <b>魔法動畫</b>，點 <b>示範吃子</b> 看六種棋子出招。<br>點 <b>小兵練習</b>，看盾朝前、劍斜刺，再用衝刺教吃過路兵。<br>播放時能暫停、繼續或跳過，示範結束後可按 <b>再看一次</b>。',
  },
  {
    mode: 'history', name: '棋步回放', scene: rewind,
    text: '先走一步，按 <b>上一步</b> 退回，請學生猜下一手。<br>按 <b>下一步</b> 重看原走法。改走別步會清掉後續棋步。<br>按回轉箭頭 <b>重新擺棋</b>，清除這盤的紀錄。',
  },
  {
    mode: 'coverage', name: '全場攻擊線', scene: attacks,
    text: '在任一視角點 <b>顯示全場攻擊線</b>。白方用藍線，黑方用橘線。<br>點棋子看它盯著哪裡，點空格找誰盯著它。再點一次看全場。<br>線也會指向受保護的同伴。要實際下棋，按 <b>回到走棋</b>。',
  },
  {
    mode: 'check', name: '將軍解圍', scene: check,
    text: '在 2D 俯視點 <b>將軍示範</b>，再點 <b>顯示將軍線</b>。<br>白后從 a8 將軍。哪一枚棋能幫黑王擋住攻擊？<br>試把黑后從 <b>d7</b> 移到 <b>d8</b> 或 <b>c8</b>。',
  },
  {
    mode: 'courses', name: '選題教學', scene: courses,
    text: '點 <b>課程地圖</b> 選堂次和題號，例如第 3 堂的 <b>3A</b>。<br>先請學生找出誰在將軍，再按 <b>提示</b> 一起看。<br>要換題，按 <b>上一題</b> 或 <b>下一題</b>。要退棋，按 <b>上一步</b>。',
  },
];

const glyphs = {
  orbit: '<path d="M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5m-9 5v10"/>',
  walk: '<path d="M2 12Q12-4 22 12 12 28 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  flat: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 3v18"/>',
  magic: '<path d="M10 5Q11 12 18 13Q11 14 10 21Q9 14 2 13Q9 12 10 5ZM19 2v6m-3-3h6"/>',
  history: '<path d="M3 4v6h6M4 10a9 9 0 1 1 1 7m7-10v5l4 2"/>',
  coverage: '<path d="M4 4l16 16M4 20 20 4M14 4h6v6m0 4v6h-6"/>',
  check: '<path d="M12 2v6M9 5h6M7 17 4 9l8 2 8-2-3 8ZM6 21h12"/>',
  courses: '<path d="M3 5h3v3H3zM3 15h3v3H3zM10 6h11m-11 10h11"/>',
  back: '<path d="m15 5-7 7 7 7"/>', next: '<path d="m9 5 7 7-7 7"/>',
  play: '<path d="M6 4 19 12 6 20Z" fill="currentColor"/>', pause: '<path d="M8 5v14m8-14v14" stroke-width="4"/>',
};
const icon = name => `<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
  stroke-linecap="round" stroke-linejoin="round">${glyphs[name]}</svg>`;

let serial = 0;
export function mountTour(container, {onTry, initial = 'orbit'} = {}) {
  const id = 'ch-tour-' + ++serial;
  let current = Math.max(0, steps.findIndex(({mode}) => mode === initial));
  let paused = Boolean(container.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  container.innerHTML = `<div class="ch-tour">
    <div class="ch-tour-tabs" role="group" aria-label="導覽步驟">
      ${steps.map(({mode, name}, i) => `<button type="button" data-ch-step="${i}">${icon(mode)}${name}</button>`).join('')}
    </div>
    <div class="ch-tour-window">
      <div class="ch-tour-art" aria-hidden="true"></div>
      <button type="button" class="ch-tour-pause"></button>
    </div>
    <div class="ch-tour-text" aria-live="polite" aria-atomic="true"></div>
    <div class="ch-tour-actions" role="group" aria-label="導覽翻頁">
      <button type="button" class="ch-tour-prev">${icon('back')}上一步</button>
      <span class="ch-tour-count"></span>
      <button type="button" class="ch-tour-next">下一步${icon('next')}</button>
      ${onTry ? `<button type="button" class="ch-tour-try">試試看${icon('next')}</button>` : ''}
    </div>
  </div>`;

  const root = container.firstElementChild;
  const get = name => root.querySelector('.ch-tour-' + name);
  const tabs = root.querySelectorAll('[data-ch-step]');
  function playback() {
    root.classList.toggle('ch-tour-paused', paused);
    const label = paused ? '播放示範' : '暫停示範';
    get('pause').setAttribute('aria-label', label);
    get('pause').title = label;
    get('pause').innerHTML = icon(paused ? 'play' : 'pause');
  }
  function show(index) {
    current = index;
    const step = steps[index];
    tabs.forEach((button, i) => button.setAttribute('aria-current', i === index ? 'step' : 'false'));
    get('prev').disabled = index === 0;
    get('next').disabled = index === steps.length - 1;
    get('count').textContent = (index + 1) + ' / ' + steps.length;
    get('text').innerHTML = step.text;
    get('art').innerHTML = `<svg viewBox="0 0 408 228" xmlns="http://www.w3.org/2000/svg" focusable="false">
      <defs>
        <linearGradient id="${id}-white">
          <stop stop-color="#d69a54"/><stop offset=".25" stop-color="#fff8db"/><stop offset=".48" stop-color="#fffcef"/>
          <stop offset=".82" stop-color="#dfba80"/><stop offset="1" stop-color="#91643e"/>
        </linearGradient>
        <linearGradient id="${id}-black">
          <stop stop-color="#0c142f"/><stop offset=".27" stop-color="#58668b"/><stop offset=".58" stop-color="#1e2953"/>
          <stop offset="1" stop-color="#060d23"/>
        </linearGradient>
      </defs>
      ${step.scene(id)}
    </svg>`;
  }
  // Replace only the illustration and copy so the focused controls stay in place.
  tabs.forEach((button, i) => button.onclick = () => show(i));
  get('prev').onclick = () => show(current - 1);
  get('next').onclick = () => show(current + 1);
  get('pause').onclick = () => { paused = !paused; playback(); };
  if (onTry) get('try').onclick = () => onTry(steps[current].mode);
  playback();
  show(current);
}

// The illustrations share one coordinate system. Place the pieces at
// their feet and the pointing hand at its fingertip.
const at = (x, y, body, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
const animate = (name, body) => `<g class="ch-tour-motion" style="animation-name:ch-tour-${name}">${body}</g>`;
const repeat = (n, draw) => Array.from({length:n}, (_, i) => draw(i)).join('');
const hand = `<g stroke-linejoin="round" transform="scale(.9)">
  <circle r="13" fill="#ffbc4a45" stroke="#ffdb87" stroke-width="2"/>
  <circle r="5" fill="#ffdd92"/>
  <path fill="#fff7dd" stroke="#102342" stroke-width="2" d="M0 20V4a3 3 0 0 1 6 0v10c1-4 6-3 6 0
    2-3 6-2 6 2 4-2 6 1 6 4v5q0 5-4 11H5L-7 22c-2-4 2-7 5-4Z"/>
</g>`;

const crowns = {
  bishop: '<path d="M-8-24Q-17-34 0-49 17-34 8-24Z"/><path d="M8-42 0-33" fill="none" stroke-width="3"/>',
  queen: '<path d="M-10-24l-6-18 10 7 6-13 6 13 10-7-6 18Z"/><circle cy="-48" r="2.6"/><circle cx="-16" cy="-42" r="2.6"/><circle cx="16" cy="-42" r="2.6"/>',
  king: '<path d="M-3-39v-7h-5v-5h5v-5h6v5h5v5H3v7M-9-24l-6-16q7-3 15 3 8-6 15-3L9-24Z"/>',
  pawn: '<circle cy="-31" r="10"/>',
  rook: '<path d="M-10-24l-4-8v-10h7v6h4v-6h6v6h4v-6h7v10l-4 8Z"/>',
  knight: '<path d="M-15-9Q-18-33-1-43l-2-9 10 7 6-1 7 20-5 4-9-5Q1-21 11-10Z"/><circle cx="9" cy="-37" r="2" fill="#2d2030" stroke="none"/>',
};
function piece(id, type, scale, dark = false) {
  return `<g transform="scale(${scale})" fill="url(#${id}-${dark?'black':'white'})" stroke="${dark?'#f9d998':'#503a38'}" stroke-width="1.35" stroke-linejoin="round">
    <ellipse cy="1" rx="20" ry="5" fill="#030b2180" stroke="none"/>
    ${type === 'knight' ? '' : '<path d="M-13-8q7-8 5-17H8Q6-16 13-8Z"/>'}
    ${crowns[type]}
    ${type === 'knight' ? '' : '<rect x="-11" y="-25" width="22" height="4" rx="2" fill="#edba61"/>'}
    <path d="M-16-3Q-16-10-11-10H11Q16-10 16-3V0H-16Z"/>
    <path d="M-15-4h30" stroke="#de9d4d" stroke-width="2.5"/>
  </g>`;
}

function board(size, count = 8, mini = false, rows = count) {
  const side = size * count;
  const tiles = repeat(count * rows, i => {
    const x = i % count, y = Math.floor(i / count);
    return (x + y) % 2 ? `M${x*size} ${y*size}h${size}v${size}h-${size}z` : '';
  });
  return `<rect width="${side}" height="${size * rows}" fill="${mini?'#435b81':'#f4e7c4'}" stroke="#f4ce83" stroke-width="2"/>
    <path d="${tiles}" fill="${mini?'#24385b':'#49728c'}"/>`;
}

function toolbar(mode) {
  return at(39, 180, `<rect width="330" height="42" rx="21" fill="#09152e" stroke="#9fb1ce80"/>
    ${steps.slice(0,3).map(({mode:key,name}, i) => at(4 + 108*i, 4, `
      ${key===mode?'<rect width="106" height="34" rx="17" stroke="#ffce78" fill="#ffba481f"/>':''}
      <g color="${key===mode?'#ffdb90':'#d6e7ff'}">
        ${at(7, 7, icon(key))}
        <text x="64" y="23" font-size="17" fill="currentColor">${name}</text>
      </g>`)).join('')}`);
}

function panorama(id) {
  // Cancel the board's changing tilt and rotation on each upright piece.
  const upright = (name, size, dark) => animate('upright',
    `<g transform="scale(1 2)">${piece(id, name, size, dark)}</g>`);
  const scene = at(204, 94, animate('zoom', `<g transform="scale(1 .5)">${animate('spin', `
    <rect x="-98" y="-98" width="196" height="196" fill="#172344" stroke="#a17646" stroke-width="4" transform="translate(0 12)"/>
    <rect x="-98" y="-98" width="196" height="196" fill="#182f50" stroke="#f4c97e" stroke-width="3"/>
    ${at(-92, -92, board(23))}
    ${at(80.5, -80.5, upright('king', .58, true))}
    ${at(-80.5, 80.5, upright('king', .62))}
    ${animate('route', `<rect x="-23" y="46" width="23" height="23" fill="#ffb62a"/>
      <rect x="-23" y="-46" width="23" height="23" fill="#ffcd5f" stroke="#fff8de" stroke-width="3"/>
      <path d="M-11.5 40v-55" stroke="#243456" stroke-width="4" stroke-dasharray="6 5"/>`)}
    ${at(-11.5, 57.5, animate('rook', upright('rook', .62)))}
  `)}</g>`));
  const touch = '<circle r="10" fill="#ffcf66cc" stroke="#162a52" stroke-width="2"/><circle r="13" fill="none" stroke="#fff7cf" stroke-width="2"/>';
  return `${scene}${toolbar('orbit')}
    ${animate('drag', '<path d="M74 105Q116 125 143 110m-15-3 15 3-6 13" stroke="#ffdb91" fill="none" stroke-width="3" stroke-linecap="round"/>')}
    ${at(204,94,animate('pinch',touch) + '<g transform="scale(-1 1)">' + animate('pinch',touch) + '</g>')}
    ${animate('orbit-hand', hand)}`;
}

function lookout(id) {
  const floor = [85, 90, 98, 113, 139, 172];
  const tiles = repeat(5, row => repeat(40, col => {
    if ((row + col) % 2) return '';
    const y1 = floor[row], y2 = floor[row + 1];
    const point = (x, y) => `${204 + (x - 20) * (y - 72) * 1.4} ${y}`;
    return `M${point(col,y1)}L${point(col+1,y1)}L${point(col+1,y2)}L${point(col,y2)}Z`;
  }));
  const dots = repeat(32, i => {
    const x = (i % 8) * 12 + 6, y = (Math.floor(i/8) + (i < 16 ? 0 : 4)) * 12 + 6;
    return `<circle cx="${x}" cy="${y}" r="3.5" fill="${i < 16?'#0a1125':'#fff8db'}" stroke="#aabbcf" stroke-width=".6"/>`;
  });
  const map = at(33, 61, `<rect x="-6" y="-6" width="108" height="108" rx="6" stroke="#be9962" fill="#081431"/>
    ${board(12,8,true)}${dots}
    ${at(54,66,animate('bearing','<path d="M0 7L-6-6 0-3 6-6Z" fill="#ffcf5a" stroke="#5c3603"/>'))}`);
  return `<path d="M-160 85h728v87H-160Z" fill="#365477"/><path d="${tiles}" fill="#bac8cd"/>
    ${animate('look', at(125,114,piece(id,'rook',1.3)) + at(229, 126,piece(id,'king',1.83))
      + at(343, 150,piece(id,'pawn',2.42)) + at(466, 140,piece(id,'pawn',2.12)))}
    ${map}${toolbar('walk')}
    ${animate('pan', '<path d="M312 74H198m14-12-14 12 14 12" stroke="#ffda80" stroke-width="4" stroke-linecap="round" fill="none"/>')}
    ${animate('walk-hand',hand)}`;
}

function overhead(id) {
  const files = repeat(8,i => `<text x="${i*19 + 9.5}" y="166">${'abcdefgh'[i]}</text>
    <text x="-12" y="${i*19 + 14}">${8-i}</text>`);
  const labels = `<path d="M223 133L236 113H302M204 95H128" fill="none" stroke="#ffe5b8" stroke-width="2" stroke-dasharray="5 5"/>
    <g font-family="Georgia,serif" font-size="24" fill="#ffe1a4">
      <text x="323" y="120">e2</text><text x="82" y="102">e4</text>
    </g>`;
  const ranks = repeat(8, i => (i === 4 ? '' : at(i * 19 + 9.5, 132, piece(id, 'pawn', .39))) +
    at(i * 19 + 9.5, 37, piece(id, 'pawn', .39, true)));
  return `${at(128, 9, `
    <rect x="-3" y="-3" width="158" height="158" fill="#152844" stroke="#f5c16a"/>
    ${board(19)}
    <g font-size="13" fill="#ffdf9c">${files}</g>
    ${ranks}${at(85.5, 18, piece(id, 'king', .31,true))}${at(85.5, 151, piece(id, 'king', .31))}
    ${animate('route', `<rect x="76" y="114" width="19" height="19" fill="#ffd568"/>
      <g fill="#087564" stroke="#ecfff7" stroke-width="1.3"><circle cx="85.5" cy="85.5" r="4.7"/><circle cx="85.5" cy="104.5" r="4.7"/></g>`)}
    ${at(85.5,132,animate('pawn',piece(id,'pawn',.39)))}`)}
    ${labels}${toolbar('flat')}${animate('flat-hand', hand)}`;
}

function magic(id) {
  const sparks = repeat(14, i => {
    const angle = i * Math.PI / 7;
    const length = 36 + (i%3) * 19;
    const x = Math.round(length * Math.cos(angle)), y = Math.round(length * .56 * Math.sin(angle));
    return `<path class="ch-tour-motion" style="animation-name:ch-tour-spark;--ch-x:${x}px;--ch-y:${y}px"
      d="M0 -9L4 0 0 9-4 0Z" fill="${['#ffe7a6','#9bdbff','#c199ff'][i%3]}"/>`;
  });
  // The crop starts on e5, a dark square. Each visible tile is 68 × 31.
  return `<g transform="translate(340 84) scale(-1 ${31/68})">
      <rect x="-3" y="11" width="278" height="272" stroke="#f5cc83" stroke-width="3" fill="#202e52"/>
      ${board(68,4)}
    </g>
    <g fill="#ffdf9c" font-size="15">
      ${repeat(4,i => `<text x="50" y="${105+31*i}">${5-i}</text>
        <text x="${102+68*i}" y="226">${'efgh'[i]}</text>`)}
    </g>
    <path d="M170 162V100H238" fill="none" stroke="#203e6d" stroke-width="3" stroke-dasharray="6 5"/>
    ${at(238,100,animate('victim',piece(id,'pawn',1.04,true)))}
    ${at(170,162,animate('jump',piece(id,'knight',.94)))}
    ${at(238,87,animate('burst','<ellipse cy="12" rx="42" ry="16" fill="#fff5cf60" stroke="#ffcb59" stroke-width="4"/>') + sparks)}
    ${at(67,5,`<rect width="132" height="34" rx="16" fill="#111f40" stroke="#cab891"/>
      ${animate('switch','<rect width="132" height="34" rx="16" fill="#ffbf4533" stroke="#ffda7c" stroke-width="2"/>')}
      <g color="#ffdc91">${at(11,7,icon('magic'))}</g>
      <text x="78" y="23" fill="#ffe09e" font-size="18">魔法動畫</text>
      <rect x="143" width="122" height="34" rx="16" fill="#f9cb84"/>
      <text x="204" y="23" fill="#212341" font-size="18">示範吃子</text>`)}
    ${animate('magic-hand', hand)}`;
}

function control(x, y, label, width, active) {
  return at(x, y, `<rect x="${-width/2}" y="-19" width="${width}" height="38" rx="12" fill="#0d1c38" stroke="#9ebde780"/>
    ${active ? animate(active, `<rect x="${-width/2}" y="-19" width="${width}" height="38" rx="12" fill="#ffbc433d" stroke="#ffda8b" stroke-width="2"/>`) : ''}
    <text y="6.5" font-size="18" fill="#fff0ce">${label}</text>`);
}

function rewind(id) {
  // A close-up of the same pawn move shown in the flat view.
  return `${at(130,10,board(37,4))}
    <g font-size="23" fill="#ffe0a1">
      <text x="94" y="73">e4</text><text x="94" y="147">e2</text>
    </g>
    <path d="M113 65.5H169M113 139.5H169" stroke="#ffe8b7" stroke-width="2" stroke-dasharray="4 4"/>
    ${at(185.5,65.5,animate('rewind',`<rect x="-18" y="-18" width="36" height="36" fill="#ffcf78"/>
      ${at(0,14,piece(id,'pawn',.7))}`))}
    ${control(134,196,'‹　上一步',126,'rewind-back')}
    ${control(274,196,'下一步　›',126,'rewind-next')}
    ${animate('rewind-hand', hand)}`;
}

function attacks(id) {
  const arrow = (x,y,dx,dy,color) => at(x,y,
    `<path transform="rotate(${Math.atan2(dy,dx)*180/Math.PI})" d="M12-2.5H28V-7L38 0 28 7V2.5H12Z"
      fill="${color}" stroke="#fff8e0" stroke-width="1" stroke-linejoin="round"/>`);
  const blue = '#0571bc', orange = '#ca3d10';
  // Two pawns guard one common square. A second tap restores their outer diagonals.
  return `${at(129,10,board(30,5,true))}
    <g font-size="19">
      <text x="67" y="92" fill="#94dcff">白方</text>
      <text x="341" y="92" fill="#ffb775">黑方</text>
      <path d="M44 103h46" stroke="#51b8ff" stroke-width="4"/>
      <path d="M318 103h46" stroke="#ff8545" stroke-width="4"/>
    </g>
    ${at(174,125,piece(id,'pawn',.56))}
    ${at(234,65,piece(id,'pawn',.56,true))}
    ${arrow(174,115,1,-1,blue)}${arrow(234,55,-1,1,orange)}
    ${animate('outer-arrows', arrow(174,115,-1,-1,blue) + arrow(234,55,1,1,orange))}
    ${animate('focused', '<rect x="190" y="71" width="28" height="28" rx="4" fill="#ffe29729" stroke="#ffe297" stroke-width="3"/>')}
    ${control(106,196,'雙方',90)}
    ${control(204,196,'白方',90)}
    ${control(302,196,'黑方',90)}
    ${animate('coverage-hand', hand)}`;
}

function check(id) {
  return `<g fill="#ffd994" font-size="17">
      <text x="51" y="74">8</text><text x="51" y="126">7</text>
      ${repeat(5,i => `<text x="${100+i*52}" y="169">${'abcde'[i]}</text>`)}
    </g>
    ${at(74,42,board(52,5,false,2))}
    ${animate('checking', `<rect x="284" y="44" width="48" height="48" rx="6" fill="#ff583e60" stroke="#b1251b" stroke-width="4"/>
      <path d="M118 65H268V59L283 68 268 77V71H118Z" stroke="#fff3db" fill="#c53219"/>
      <text x="204" y="25" font-size="19" fill="#ffc4a9">黑方被將軍</text>`)}
    ${animate('blocked','<text x="204" y="25" font-size="19" fill="#94f0d8">成功解將</text>')}
    ${at(100,89,piece(id,'queen',.84))}
    ${at(308,90,piece(id,'king',.78,true))}
    ${[100,204,308].map(x=>at(x,137,piece(id,'pawn',.8,true))).join('')}
    ${at(256,141,animate('defend',piece(id,'queen',.84,true)))}
    ${control(204,197,'顯示將軍線',154)}
    ${animate('check-hand', hand)}`;
}

function courses(id) {
  const board3A = `${board(17)}
    ${animate('hint','<rect x="68" width="17" height="119" fill="#ffc34294" stroke="#ffbc37" stroke-width="2"/>')}
    ${at(76.5,16,piece(id,'rook',.35,true))}
    ${at(127.5,16,piece(id,'king',.28,true))}
    ${at(76.5,117,piece(id,'king',.28))}
    ${at(42.5,134,piece(id,'bishop',.3))}`;
  return `<path d="M111 52V133" stroke="#ffe5a5" stroke-dasharray="5 4" stroke-width="2"/>
    ${control(111,32,'課程地圖',134,'map')}
    ${control(111,90,'03　救王小隊',166,'lesson')}
    ${control(111,148,'3A　擋住將軍',166,'exercise')}
    ${at(222,22,board3A)}
    ${control(82,197,'‹　上一題',112)}
    ${control(204,197,'提示',102,'hint')}
    ${control(326,197,'下一題　›',112)}
    ${animate('courses-hand', hand)}`;
}
