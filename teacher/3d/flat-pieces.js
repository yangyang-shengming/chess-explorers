// Projection set. Every mark is a path in the same 100-unit coordinate system.
// Use a solid silhouette and a few cut lines so the colours stay distinct at 36 px.
const pieces = {
  k: `
    <path d="M46 4H54V13H65V21H54V33H46V21H35V13H46Z"/>
    <path d="M27 60C22 54 12 47 12 39C12 26 29 24 41 35Q50 22 59 35C71 24 88 26 88 39C88 47 78 54 73 60L70 66Q68 74 78 81Q84 82 84 88V92H16V88Q16 82 22 81Q32 74 30 66Z"/>
    <path d="M29 58Q50 51 71 58M31 67Q50 61 69 67M24 81Q50 72 76 81" class="cut"/>
    <path d="M28 37Q37 38 41 48M72 37Q63 38 59 48" class="cut"/>
    <path d="M50 35 55 43 50 51 45 43Z" class="gem"/>
  `,
  q: `
    <path d="M15 29Q27 40 29 37L32 22Q40 37 43 37L50 16L57 37Q60 37 68 22L71 37Q73 40 85 29L71 59L69 65Q68 74 77 80Q82 82 82 87V91H18V87Q18 82 23 80Q32 74 31 65L29 59Z"/>
    <circle cx="14" cy="27" r="4.8"/><circle cx="31" cy="18" r="4.8"/>
    <circle cx="50" cy="12" r="5"/><circle cx="69" cy="18" r="4.8"/><circle cx="86" cy="27" r="4.8"/>
    <path d="M30 55Q50 49 70 55M32 64Q50 58 68 64M26 80Q50 72 74 80" class="cut"/>
  `,
  b: `
    <path d="M45 28A7 7 0 1 1 55 28C69 41 79 52 65 65L61 68Q62 75 75 79Q82 80 82 87V91H18V87Q18 80 25 79Q38 75 39 68L35 65C21 52 31 41 45 28Z"/>
    <path d="M60 38 48 50M37 61Q50 57 63 61M39 69Q50 66 61 69M27 80Q50 75 73 80" class="cut"/>
  `,
  n: `
    <path d="M19 91V86Q19 80 25 78C26 65 49 57 50 45L39 48 30 59Q26 63 21 60L13 54Q9 51 13 46L29 28 35 12 45 21Q51 18 56 15L57 22C79 28 88 52 75 78Q81 80 81 86V91Z"/>
    <path d="M57 31Q77 45 65 70M26 79H74" class="cut"/>
    <path d="M31 38 39 33Q38 42 31 38ZM18 52l4-4 1 3-4 3Z" class="mark"/>
  `,
  r: `
    <path d="M20 19H33V30H43V19H57V30H67V19H80V43L70 51L73 76Q82 79 82 86V91H18V86Q18 79 27 76L30 51 20 43Z"/>
    <path d="M24 42H76M32 51H68M28 76H72" class="cut"/>
  `,
  p: `
    <path d="M40 54A16 16 0 1 1 60 54Q69 60 63 65L60 66Q61 73 70 78Q77 80 77 87V91H23V87Q23 80 30 78Q39 73 40 66L37 65Q31 60 40 54Z"/>
    <path d="M39 63Q50 60 61 63M31 79Q50 74 69 79" class="cut"/>
  `,
};

const cache = new Map();
export function flatArt(color,type) {
  const key=color+type;
  if (!cache.has(key)) {
    const [fill,edge,line,gold]=color==='w'
      ? ['#fffdf6','#252e42','#424959','#c0832e']
      : ['#1b2233','#0d1422','#8e9eb1','#ffd58a'];
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <style>
        .cut { fill:none;stroke:${line};stroke-width:3.6 }
        .mark { fill:${line};stroke:none }
        .gem { fill:${gold};stroke:none }
      </style>
      <g fill="${fill}" stroke="${edge}" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round">
        ${pieces[type]}
      </g>
    </svg>`;
    cache.set(key,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg));
  }
  return cache.get(key);
}
