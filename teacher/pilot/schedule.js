// 依班況排出一堂課的時間軸。規則都是試教起點，見 route.js 的 hypotheses。
import { lessons, sizes, ages, plans, gates, promises, numberIn } from './route.js';

// 預設開在八堂班：開班最多的版本。
export const defaults = { plan: 'eight', duration: 60, size: 'small', age: 'mixed', gear: 'projector' };

// 基準：60 分 = 6 開場＋23＋23 核心＋8 收課；90 分再加 5 休息＋25 第三段。
const BASE = { open: 6, core1: 23, core2: 23, rest: 5, play: 25, close: 8 };
const SIZE_SHIFT = { tiny: { open: -1, close: -2 }, small: { open: 0, close: 0 }, medium: { open: 1, close: 1 }, large: { open: 2, close: 2 } };
const FIRST_LESSON_OPEN = 4; // 第 1 堂的自介、班規和發棋

export function minutesFor(lessonNumber, { duration, size }) {
  const shift = SIZE_SHIFT[size] ?? SIZE_SHIFT.small;
  const open = BASE.open + shift.open + (lessonNumber === 1 ? FIRST_LESSON_OPEN : 0);
  const close = BASE.close + shift.close;
  const extra = duration === 90 ? BASE.rest + BASE.play : 0;
  const cores = duration - extra - open - close;
  const core1 = Math.floor(cores / 2);
  const result = { open, core1, core2: cores - core1, close };
  if (duration === 90) { result.rest = BASE.rest; result.play = BASE.play; }
  return result;
}

// 把一段核心的分鐘照比例分給各輪，總和不變，每輪至少兩分鐘。
export function splitRounds(rounds, total) {
  const weight = rounds.reduce((sum, [w]) => sum + w, 0);
  const raw = rounds.map(([w]) => (w / weight) * total);
  const minutes = raw.map((value) => Math.max(2, Math.floor(value)));
  let left = total - minutes.reduce((sum, value) => sum + value, 0);
  const order = raw.map((value, index) => [value - Math.floor(value), index]).sort((a, b) => b[0] - a[0]);
  for (let step = 0; left !== 0 && step < 200; step += 1) {
    const index = order[step % order.length][1];
    if (left > 0) { minutes[index] += 1; left -= 1; } else if (minutes[index] > 2) { minutes[index] -= 1; left += 1; }
  }
  return rounds.map(([, kind, text], index) => ({ kind, text, minutes: minutes[index] }));
}

// 什麼班況要直接採用精簡版（route.js 每堂的 cutFirst）。
export function needsTrim({ duration, size, age }) {
  return duration === 60 && (size === 'large' || age === 'lower');
}

// 90 分鐘的第三段做什麼：預設對弈，卡關多就補練。
const PLAY_RULE = '收第二段時看一眼：三桌以上還沒做完 ★，這一段就改補練；否則照原訂對弈。';

export function buildSchedule(lessonNumber, options) {
  const lesson = lessons.find(({ n }) => n === lessonNumber);
  if (!lesson) throw new Error('沒有第 ' + lessonNumber + ' 堂');
  const minutes = minutesFor(lessonNumber, options);
  const size = sizes.find(({ id }) => id === options.size);
  const age = ages.find(({ id }) => id === options.age);
  const trim = needsTrim(options);
  const { open, core1, core2, play, close } = lesson.segments;
  const rows = [
    { key: 'open', phase: '引起動機', ...open, minutes: minutes.open },
    { key: 'core1', phase: '發展活動', ...core1, minutes: minutes.core1, rounds: splitRounds(core1.rounds, minutes.core1) },
    { key: 'core2', phase: '發展活動', ...core2, minutes: minutes.core2, rounds: splitRounds(core2.rounds, minutes.core2) },
  ];
  if (options.duration === 90) {
    rows.push({ key: 'rest', phase: '休息', title: '休息與換桌', minutes: minutes.rest, goal: '喝水、上廁所。棋留在桌上，回來依升降桌換位。' });
    rows.push({ key: 'play', phase: '對弈時段', ...play, minutes: minutes.play, rule: PLAY_RULE });
  }
  rows.push({ key: 'close', phase: '總結活動', ...close, minutes: minutes.close });
  let clock = 0;
  for (const row of rows) { row.from = clock; clock += row.minutes; row.end = clock; }
  return {
    lesson, rows, total: clock, trim: trim ? lesson.cutFirst : '',
    grouping: size.grouping, check: size.check, shift: size.shift, boards: size.boards,
    round: age.round, ageNote: age.note,
  };
}

export function promiseFor({ plan, duration }) {
  return promises.find((entry) => entry.plan === plan && entry.duration === duration)?.text ?? '';
}

// 一個班型的全程摘要：每堂的分鐘、關卡和驗收方式。管理研發頁的「實排範例」用這個。
export function walkthrough(options) {
  const plan = plans.find(({ id }) => id === options.plan);
  return {
    options, label: plan.label, promise: promiseFor(options),
    lessons: plan.lessons.map((number) => {
      const schedule = buildSchedule(number, options);
      return {
        n: number, no: numberIn(plan.id, number), title: schedule.lesson.title, gate: schedule.lesson.gate, trim: schedule.trim,
        checkpoint: plan.checkpoints.find(([lessonId]) => lessonId === number)?.[1] ?? '',
        rows: schedule.rows.map(({ key, phase, title, minutes, from, end }) => ({ key, phase, title, minutes, from, end })),
        gates: gates.filter(({ seenIn }) => seenIn.some(([n]) => n === number))
          .map(({ name, seenIn }) => name + '：' + seenIn.find(([n]) => n === number)[1]),
      };
    }),
  };
}

// 交接指定要實際排出來的兩個班。
export const worked = [
  {
    id: 'eight-medium', title: '八堂 × 60 分鐘 × 中班',
    options: { plan: 'eight', duration: 60, size: 'medium', age: 'mixed', gear: 'projector' },
    setting: '先假設 12 人、二到五年級混齡、一位老師、6 副棋、每週一堂 60 分鐘、有投影。實際的課長和人數確認後再換，時間會跟著重排。',
    how: [
      ['分組', '六桌固定桌號，每桌一位小隊長領棋和收棋。練習段小的先走、大的當檢查員；對局段用升降桌換對手。'],
      ['每週一堂', '開場固定做「上堂一題」：擺上週的出口卡再走一次，同時看得出誰忘了。請假回來的孩子，開場時由棋伴用補課卡帶五分鐘。'],
      ['三個節點', '第 3 堂收課驗解將，沒過的名字記下來。第 5 堂三關正式驗收，整堂只對局和驗收。第 8 堂友誼賽，每人重擺一個關鍵局面。'],
      ['何時改活動', '每段到分鐘就換。三桌以上卡同一個錯：Hands up!，全班重看一次示範再回原桌。八成的桌做完 ★ 就進下一輪，其餘在下一堂開場補一題。'],
      ['時間', '每堂開場 7 分、兩段核心各 22 分、收課 9 分；第一堂開場 11 分，核心各 20 分。'],
      ['怎麼確認', '每桌擺出口卡，老師繞一圈看盤面，只記還沒過的名字，下一堂開場補驗。第 5 堂三關正式驗收後，第 6–8 堂改記每堂的今日關卡。'],
    ],
  },
  {
    id: 'camp-large-mixed', title: '五天 × 60 分鐘 × 大班混齡',
    options: { plan: 'camp', duration: 60, size: 'large', age: 'mixed', gear: 'board' },
    setting: '以 24 人、一到六年級、一位老師加一位隨班老師、12 副棋、沒有投影來排。',
    how: [
      ['分組', '第一天依年級排座位：高年級配低年級成 12 組棋伴，桌號 1–12，每桌一位小隊長負責領棋和收棋。練習段小的先走、大的當檢查員；對局段用升降桌，兩三局後程度相近的會坐在一起。人數是單數時，多的一位加入三人桌輪流當裁判。'],
      ['助手', '隨班老師拿助手卡：發卡收卡、計時擺盤、巡雙號桌。規則爭議一律舉手交給主教老師。'],
      ['何時改活動', '每段到分鐘就換。三桌以上卡同一個錯：Hands up!，全班重看三十秒示範再回原桌。八成的桌做完 ★ 就進下一輪，其餘在下一堂開場補一題。秩序鬆掉時，起立做兩分鐘人體棋子再坐下。'],
      ['時間', '每堂開場 8 分、兩段核心各 21 分、收課 10 分；第一天開場 12 分，核心各 19 分。全程採用每堂的精簡版。'],
      ['怎麼確認', '擺盤：第 3、4 天開場合擺計時，第 5 天各擺一邊正式驗。合法走子：第 1、2 天出口卡巡桌，第 4 天看第一盤，第 5 天檢核站。解將：第 3 天出口卡，單號桌當天驗、雙號桌隔天開場驗，第 5 天檢核站把每個人補齊。檢核表只記還沒過的名字。'],
    ],
  },
  {
    id: 'course-small', title: '十堂 × 90 分鐘 × 小班',
    options: { plan: 'course', duration: 90, size: 'small', age: 'middle', gear: 'projector' },
    setting: '以 6 人、中年級為主、一位老師、3 副棋、每週一堂、有投影來排。',
    how: [
      ['分組', '兩人一副，每堂換棋伴，十堂下來每個人都和所有人下過。有人請假變成單數時，組三人桌輪流當棋手、對手、裁判，或由老師下場。'],
      ['每週一堂', '開場固定做「上堂一題」：擺上週的出口卡再走一次，同時看得出誰忘了。請假回來的孩子，開場時由棋伴用補課卡帶五分鐘。'],
      ['何時改活動', '人少，以完成為準：全部的桌做完 ★ 就往 ★★ 走，不必等到分鐘。第三段預設是對弈時段；收第二段時還有人沒過今日關卡，就改成補練。'],
      ['時間', '每堂開場 6 分、兩段核心各 23 分、休息 5 分、對弈時段 25 分、收課 8 分；第一堂開場 10 分，核心各 21 分。'],
      ['怎麼確認', '每堂收課逐人在老師面前走一步，當場打勾。第 3–5 堂開場逐人看擺盤。第 5 堂三關正式驗收後，第 6–10 堂改記每堂的今日關卡。對弈時段的勝負可以登記到班內對局庫，第 10 堂用它排友誼賽對戰表。'],
    ],
  },
];
