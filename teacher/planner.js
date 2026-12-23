export const classSizes = [
  {
    id: 'tiny', label: '1–4 人',
    setup: '一到兩盤。單人由老師扮對手，其他情況每對輪流走棋和驗證。',
    backup: '先請每人說一個理由，再換成新盤。有餘裕就讓孩子自己出題。',
  },
  {
    id: 'small', label: '5–10 人',
    setup: '兩人一副。遇到單數，三人組輪替棋手、對手和驗證者，每題換手。',
    backup: '先讓全組完成第一輪，再讓先完成的組別領變式題。',
  },
  {
    id: 'medium', label: '11–19 人',
    setup: '全班同步看一次示範，每桌先指格再移棋。開始前約定換手訊號。',
    backup: '收每人第一次寫的答案，再抽查幾組的理由。多桌卡在同一步時，全班看一次對照盤。',
  },
  {
    id: 'large', label: '20 人以上',
    setup: '固定兩到三人一組，課前分好棋材料。全班用指格或小紙條同步作答，依口令一起換手。',
    backup: '以每人能交出一個答案為準。先做全班短題，延伸時間不足時，跳過輪站或全班逐組發表。',
  },
];

export const defaultOptions = { duration: 60, audience: 'middle', size: 'small' };

function moveMinutes(from, to, requested) {
  let remaining = Math.min(requested, to.range[1] - to.minutes);
  for (const donor of from) {
    if (remaining <= 0) break;
    if (donor === to) continue;
    const move = Math.min(remaining, donor.minutes - donor.range[0]);
    donor.minutes -= move;
    to.minutes += move;
    remaining -= move;
  }
}

export function buildTimeline(entry, { duration, audience, size }) {
  const band = audience === 'mixed' ? 'middle' : audience;
  const copy = (activity) => ({ ...activity, minutes: activity.gradeMinutes[band] });
  const core = entry.core.map(copy);
  const extension = duration === 90 ? entry.extension.map(copy) : [];
  const start = core[0];
  const exit = core.pop();
  const practice = core[core.length - 1];
  const groupTurn = core[Math.floor(core.length / 2)];
  const laterWork = [...extension].reverse().concat([...core].reverse().slice(0, -1));
  if (audience === 'mixed') moveMinutes(core.slice(2).reverse(), groupTurn, 1);
  if (size === 'tiny') moveMinutes([start, ...extension], practice, 2);
  if (size === 'medium' || size === 'large') {
    const allowance = size === 'large' ? 3 : 1;
    moveMinutes(laterWork, start, allowance);
    moveMinutes(laterWork, exit, allowance);
  }
  let end = 0;
  return [...core, ...extension, exit].map((activity, index) => {
    const from = end;
    end += activity.minutes;
    return {
      ...activity,
      from,
      end,
      extra: index >= core.length && index < core.length + extension.length,
    };
  });
}
