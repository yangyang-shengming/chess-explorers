const steps = [
  {
    mode: 'orbit', name: '3D 全景', scene: panorama,
    text: '點下方的 <b>3D 全景</b>。單指拖曳轉方向，雙指開合縮放。<br>要走棋，先點自己的棋子，再點要去的格子。',
  },
  {
    mode: 'walk', name: '第一人稱', scene: lookout,
    text: '點下方的 <b>第一人稱</b>，再點左下角小地圖換位置。<br>拖曳畫面看看四周。想回到棋盤上方，就點 <b>3D 全景</b>。',
  },
  {
    mode: 'flat', name: '2D 俯視', scene: overhead,
    text: '點下方的 <b>2D 俯視</b>，從正上方看棋盤。<br>看圖找白兵。先點 <b>e2</b>，再點 <b>e4</b>，白兵就往前走兩格。',
  },
  {
    mode: 'magic', name: '魔法動畫', scene: magic,
    text: '在自由探索的 3D 全景，點上方的 <b>魔法動畫</b> 開關特效。<br>開啟後點 <b>示範吃子</b>，看白馬跳到 g5 吃掉黑兵！',
  },
];

const glyphs = {
  orbit: '<path d="M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5m-9 5v10"/>',
  walk: '<path d="M2 12Q12-4 22 12 12 28 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  flat: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 3v18"/>',
  magic: '<path d="M10 5Q11 12 18 13Q11 14 10 21Q9 14 2 13Q9 12 10 5ZM19 2v6m-3-3h6"/>',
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
    <div class="ch-tour-actions">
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

// The four illustrations share one coordinate system. Place the pieces at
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

function board(size, count = 8, mini = false) {
  const side = size * count;
  const tiles = repeat(count * count, i => {
    const x = i % count, y = Math.floor(i / count);
    return (x + y) % 2 ? `M${x*size} ${y*size}h${size}v${size}h-${size}z` : '';
  });
  return `<rect width="${side}" height="${side}" fill="${mini?'#435b81':'#f4e7c4'}" stroke="#f4ce83" stroke-width="2"/>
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
  const labels = `<path d="M223 133L236 113H302M204 95H128" stroke="#ffe5b8" stroke-width="2" stroke-dasharray="5 5"/>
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
