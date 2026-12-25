import { course } from './course-data.js';
import { plans } from './plans.js?v=interactive-opening-1';
import { activityGuides } from './activity-guide.js?v=interactive-opening-1';
import { lessonTiming } from './timing.js?v=interactive-opening-1';
import { liveCue } from './live-content.js?v=live-1';

// Lesson numbers are local to the selected course. Exercise IDs, demonstration
// boards and stories still refer to the original eight teaching packs.
const sources = { 1:[1], 2:[2], 3:[3,4], 4:[5], 5:[8] };

// Retain every existing eighth-lesson stage and page so saved games still
// resume on the right board. Check missed situations on a separate mini-board.
const finalCheck = '自己擺盤、輪流合法走子、被將軍時救王。各自分辨將死與逼和，再回看一手，試另一種走法。';
const checks = {
  '第一輪短對弈': {
    task:'重開一局，各走最多六手。遇將先各想一招救王。沒遇到？另擺白王 e2、黑車 e8、黑王 h8，白走。',
    physical:'白先，各走最多六手。遇將停下，各自試解。沒遇到就另擺白王 e2、黑車 e8、黑王 h8，白走。',
    note:'每人都要救王。補題可走白王到 d2 或 f2 等安全格。原局留一手供復盤。',
    advance:'兩人都能輪流走子、各自解將。',
  },
  '寫關鍵一手與收棋': {
    prompt:'收棋前，你能看出兩盤的差別嗎？',
    task:'寫下剛才的一手和另一種選擇。黑王 h1、白王 f2，輪黑走。白后先放 g3，再改 g2。各自判斷結果。',
    physical:'記一手棋和替代走法。黑王 h1、白王 f2，輪黑走。白后分放 g3、g2，各自寫兩盤結果。',
    note:'g3 逼和，g2 將死。黑方都無路可走，只有後者受將。',
    advance:'每人能說出兩盤結果及理由，再交記錄收棋。',
  },
};
const eighth = {
  ...lessonTiming[8],
  core:lessonTiming[8].core.map(row => {
    if (!checks[row.title]) return row;
    const {advance, ...cue} = checks[row.title];
    return { ...row, advance, action:cue.physical, cue:{ ...liveCue(8,row.title), ...cue } };
  }),
};
const full = {
  count:8, lessons:course.lessons,
  plans:{ ...plans, 8:{...plans[8], check:finalCheck} },
  activityGuides:{ ...activityGuides, 8:{...activityGuides[8], check:finalCheck} },
  lessonTiming:{ ...lessonTiming, 8:eighth },
  sources:Object.fromEntries(course.lessons.map(({number}) => [number,[number]])),
};

function timed(row, [lower, middle, upper], range) {
  return { ...row, minutes: middle, range, gradeMinutes: { lower, middle, upper } };
}

// Preserve the source of each activity for its projection and blackboard cues.
function reuse(source, title, minutes, range) {
  const { core, extension } = lessonTiming[source];
  const original = [...core, ...extension].find(row => row.title === title);
  if (!original) throw new Error(`找不到第 ${source} 堂的「${title}」`);
  const row = { ...original, source };
  return minutes ? timed(row, minutes, range) : row;
}

function task(title, minutes, range, advance, cue) {
  return timed({ title, advance, action: cue.physical, cue: { ids: [], ...cue } }, minutes, range);
}

const setup = {
  ...lessonTiming[2],
  core: [
    reuse(2,'取回車的攻擊線'),
    reuse(2,'找王的安全格'),
    reuse(2,'故事與中央馬示範'),
    reuse(2,'中央與角落馬',[9,7,7],[6,10]),
    reuse(2,'落點分類並換角色',[8,7,9],[6,11]),
    reuse(2,'兵的前進與吃子'),
    task('兩人擺好標準盤',[10,10,10],[8,12],'互查王、后和兵的位置，說出誰先走。',{
      ids:['2H'], prompt:'王和皇后，你們擺對了嗎？',
      task:'一人擺一色，從兩邊的車往中間排。交換座位，找出對方的王和皇后。',
      physical:'先把右下淺格朝自己。兩角放車，接著馬、主教。后站同色，王站旁邊，兵排在前面。換邊重擺。',
      note:'白后 d1、黑后 d8，王在 e 欄。白兵第 2 排、黑兵第 7 排。白方先走。',
    }),
    reuse(2,'獨立馬題與收棋'),
  ],
};

const rescue = {
  core: [
    reuse(3,'找一條直線威脅'),
    reuse(3,'示範先找將軍者',[8,8,7],[6,10]),
    reuse(3,'跟做移王、擋線、吃子',[13,12,12],[10,15]),
    reuse(3,'把攻擊棋換成馬',[7,8,9],[6,10]),
    reuse(4,'示範 4A',[8,8,8],[7,10]),
    reuse(4,'比較 4B、4C 並換位',[11,12,13],[10,15]),
    reuse(4,'新盤個別作答與收棋',[7,7,7],[6,9]),
  ],
  extension: lessonTiming[4].extension.map(row => ({ ...row, source:4 })),
  grade: {
    lower:'一張卡只試一種救王法。圈完王身旁的格子，再問它有沒有受將。',
    middle:'先各走一步救王，換手比對 4B、4C。兩人輪流說出王有沒有受將、黑方還能不能走。',
    upper:'請孩子解釋為何不能擋住馬的將軍，再試替逼和局加一枚可走的兵。',
    mixed:'初學者先指攻擊棋並走一步，熟練者檢查王是否安全。換手再判斷棋局結束了沒。',
  },
};

// In the short course a real opening belongs in the core, even at 60 minutes.
const opening = {
  core: [
    reuse(5,'起始盤點'),
    reuse(5,'易位條件對照'),
    reuse(5,'5B 實做升變'),
    reuse(5,'5C 重演上一步'),
    reuse(5,'5D 找中心格'),
    reuse(5,'開局短局找中心格',[13,12,12],[10,15]),
    reuse(5,'抽題實做與收棋'),
  ],
  extension: [
    reuse(5,'休息'),
    reuse(5,'比較黑兵走一格與兩格'),
    reuse(5,'特殊規則輪站',[8,10,11],[7,13]),
    reuse(5,'重擺口說容易搞混的規則'),
  ],
  grade: {
    lower:'易位拆成先移王、再移車。全盤試下分兩輪，每人先走兩手，換色再試。',
    middle:'三種特殊走法都換手試一次，再從標準盤各走幾手，找出自己控制的一個中心格。',
    upper:'在開局短局中比較兩種出子順序，請同桌核對何時可以易位。',
    mixed:'兩人先各走一手，熟練者等同伴選好落點再核對。換色後由另一人先說理由。',
  },
};

const finalGame = {
  core: [
    reuse(8,'擺盤互查'),
    reuse(8,'示範 8A 與回棋譜',[7,6,5],[4,9]),
    task('結業對局',[21,24,26],[18,29],'兩人輪流合法走子，記下一手留待復盤。',{
      ids:['8A'], prompt:'這一盤，換你自己決定！',
      task:'按「重來」回到開局，白先黑後。遇到將軍，先救自己的王。時間到時保留最後的盤面。',
      physical:'兩人從標準盤開局，老師只協助判定規則。受將時請孩子自己應將。若提早結束，確認結果再換色。',
      note:'記下每人能否自己擺盤、合法輪流走子、遇將解將。未下完的棋留著復盤，不必判勝負。',
    }),
    reuse(8,'同桌復盤再試一種走法',[9,9,9],[7,11]),
    task('換盤獨自救王',[4,4,4],[3,6],'每人走出一步，確認白王已安全。',{
      prompt:'如果這盤輪到你，白王怎麼辦？',
      task:'白王 d2、白主教 b1、黑車 d8、黑王 h8。白走，先各自想一步，再重擺給同伴看。',
      physical:'另擺白王 d2、白主教 b1、黑車 d8、黑王 h8。白走，兩人先各自寫下一手再試。',
      note:'黑車沿 d 欄將軍。白主教可到 d3 擋住，白王也可以移到 c2 等安全格。',
    }),
    task('辨終局，試升變',[5,6,6],[4,8],'能分清將死和逼和，再實做一次升變。',{
      prompt:'只移一格，結果會一樣嗎？',
      task:'黑王 a8、白王 c7，黑走。白后放 b6 和 b7 各判一次。再拿走白后，換白兵 e7，改白走。',
      physical:'黑王 a8、白王 c7，黑走。白后先擺 b6，再改 b7。拿掉后，放白兵 e7，改白走，讓兵升變。',
      note:'b6 逼和，b7 將死。白兵到 e8 可升成后、車、主教或馬。輪到哪方要先說清楚。',
    }),
    reuse(8,'寫關鍵一手與收棋'),
  ],
  extension: lessonTiming[8].extension.map(row => ({ ...row, source:8 })),
  grade: {
    lower:'每隔幾手停一下，問輪到誰、自己的王是否安全。讓每個孩子自己指格和落子。',
    middle:'讓兩人獨立開局。留一手做復盤，再用新局面檢查解將和終局判斷。',
    upper:'自己記下一手。復盤時再走另一手，說說對手多了或少了什麼選擇。',
    mixed:'每人都要獨立走棋。同桌可以協助記錄，等對方落子後再查規則。',
  },
};

const shortTiming = { 1:lessonTiming[1], 2:setup, 3:rescue, 4:opening, 5:finalGame };
const descriptions = {
  2: {
    title:'六子到齊，擺好棋盤', topic:'王、馬、兵與擺盤',
    goal:'練王的安全格、馬的落點和兵的直走斜吃，再和同伴擺好標準盤。',
    check:'從新位置走出一步馬步，示範兵的直走和斜吃，再與同伴互查整盤棋。',
  },
  3: {
    title:'救王與棋局結束', topic:'應將、將死與逼和',
    goal:'王被將軍時試著移王、擋線或吃掉攻擊棋，再看沒有合法走法時，哪一盤是將死。',
    check:'先走一步合法應將。換一盤，說出王有沒有受將、這一方有沒有合法走法，分辨將死與逼和。',
  },
  4: {
    title:'特殊走法與全盤試下', topic:'易位、升變、吃過路兵與開局',
    goal:'輪流做王車易位、升變與吃過路兵，再從標準盤開始試下幾個回合。',
    check:'從標準盤輪流走合法步，再抽一種特殊走法，擺出盤面演一次，說明何時能用。',
  },
  5: {
    title:'結業對局與復盤', topic:'自己下棋和回看',
    goal:'自己擺好棋，輪流走合法步，遇到將軍能應將。停在關鍵一手，說說當時的想法。',
    check:'逐人確認擺盤、合法走子和應將。再分清將死與逼和，示範升變，回看一手並試另一種走法。',
  },
};

function fiveLessons() {
  const compact = {
    count:5, sources, lessonTiming:shortTiming, lessons:[course.lessons[0]],
    plans:{ 1:plans[1] }, activityGuides:{ 1:activityGuides[1] },
  };
  for (let number = 2; number <= 5; number++) {
    const packs = sources[number];
    const [primary] = packs;
    const { title, topic, goal, check } = descriptions[number];
    const exercises = packs.flatMap(n => course.lessons[n-1].exercises);
    if (number === 4) {
      exercises.unshift('2H');
      exercises.push('8A');
    }
    compact.lessons.push({ number, title, topic, intro:goal, exercises });
    const { core, extension } = shortTiming[number];
    const flow = [...core.slice(0,-1), ...extension, core.at(-1)].map(row => [row.minutes, row.title, row.action]);
    compact.plans[number] = {
      ...plans[primary], goal, check, flow,
      steps:packs.flatMap(n => plans[n].steps),
      fixes:packs.flatMap(n => plans[n].fixes),
      materials:packs.flatMap(n => plans[n].materials),
    };
    compact.activityGuides[number] = {
      goal, check,
      activities:packs.flatMap(n => activityGuides[n].activities),
      materials:packs.flatMap(n => activityGuides[n].materials),
    };
  }
  compact.plans[2].steps = [
    ...plans[2].steps.slice(0,3),
    ['小兵怎麼吃','分別用 2F、2G 比較直走和斜吃。把黑兵移走，再問白兵能不能走到同一格。'],
    ['一起擺盤','打開 2H。兩人各擺一色，交換後請同桌核對王、后和兵的位置。'],
    ['90 分鐘延伸','用兩跳送貨練馬步，再讓雙方各擺三枚兵，玩三兵渡河。'],
  ];
  compact.activityGuides[3].materials = [
    '每兩人一副棋盤與棋子','移王、擋線、吃子三種提示卡','圈格用紙筆','3A–3C 與 4A–4C 的擺棋圖',
  ];
  compact.activityGuides[2].activities.unshift({
    title:'兩人合擺一盤棋',
    setup:'每人一色，先看空棋盤的右下角是不是淺格。把兩邊的棋子放在棋盤外。',
    steps:['先把車放在兩角，再從兩邊向中央排馬、主教。','皇后放在同色格，王排在旁邊。接著在前一排放八枚兵。','打開 2H 核對，收起圖後交換棋色，再各擺一次。'],
    scaffold:'先讓孩子指出兩邊的皇后腳下是不是和自己同色，再檢查兩王有沒有在同一欄。',
    extension:'一人閉眼，另一人把兩枚棋子交換位置。請同伴指出哪裡錯了，再動手還原。',
  });
  return compact;
}

const compact = fiveLessons();
export function programFor(count) {
  return count === 5 ? compact : full;
}
