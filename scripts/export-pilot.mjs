// 把試教路線輸出成一份 JSON，給管理研發頁使用。用法：node scripts/export-pilot.mjs > chess-plan.json
import { version, plans, sizes, ages, gates, lessons, changes, promises, hypotheses } from '../teacher/pilot/route.js';
import { walkthrough, worked } from '../teacher/pilot/schedule.js';

const brief = ({ title, goal, board }) => ({ title, goal, ...(board ? { board } : {}) });

const plan = {
  version, plans, sizes, ages, gates, changes, promises, hypotheses,
  lessons: lessons.map(({ n, stage, title, en, pieces, pack, hook, gate, gateIds, seen, challenge, cutFirst, catchUp, segments }) => ({
    n, stage, title, en, pieces, pack: Boolean(pack), hook, gate, gateIds, seen, challenge, cutFirst, catchUp,
    segments: Object.fromEntries(Object.entries(segments).map(([key, segment]) => [key, brief(segment)])),
  })),
  worked: worked.map(({ id, title, setting, how, options }) => ({ id, title, setting, how, ...walkthrough(options) })),
};

process.stdout.write(JSON.stringify(plan, null, 2) + '\n');
