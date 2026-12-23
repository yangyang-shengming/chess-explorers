import { course } from './course-data.js';
import { gradeBands, lessonTiming } from './timing.js?v=night-1';
import { buildTimeline, classSizes, defaultOptions } from './planner.js?v=night-1';
import { liveCue } from './live-content.js?v=night-1';

const find = (list, id, fallback) => list.some(item => item.id === id) ? id : fallback;

// A shared link can pin the class conditions, so that the same stage is still
// the same activity on a teacher's phone, laptop or a different classroom PC.
export function livePlan(hash, defaults = defaultOptions, equipment = 'screen') {
  const [, n, mode, step, page, config] = hash.split('/');
  const lesson = course.lessons.find(item => String(item.number) === n) ?? course.lessons[0];
  const [duration, audience, size] = (config ?? '').split('-');
  const options = {
    duration: ['60','90'].includes(duration) ? Number(duration) : defaults.duration,
    audience: find(gradeBands, audience, defaults.audience),
    size: find(classSizes, size, defaults.size),
  };
  const track = (mode === 'screen' || mode === 'board' ? mode : equipment) === 'board' ? 'board' : 'screen';
  const rows = buildTimeline(lessonTiming[lesson.number], options).map(row => ({
    ...row, cue: liveCue(lesson.number, row.title),
  }));
  const index = rows[Number(step) - 1] ? Number(step) - 1 : 0;
  const pages = activityPages(rows[index],track);
  return {
    lesson, rows, options, track, index,
    page: pages.includes(page) ? page : pages[0],
    active: ['go','screen','board'].includes(mode),
  };
}

const scenePages = row => row.cue.scenes.map((_, i) => 'scene' + (i + 1));
export const sceneAt = (row, page) => row.cue.scenes[page.startsWith('scene') ? Number(page.slice(5)) - 1 : -1];

export function activityPages(row,track='screen') {
  if (track==='board') {
    const boards = [...row.cue.ids, ...scenePages(row)];
    return boards.length ? boards : [activityPages(row)[0]];
  }
  if (row.title === '雙語破冰與找國王') return ['intro1', 'intro2', 'intro3', 'intro4', 'intro5'];
  if (row.title === '皇后比較古今走法') return ['story19', ...row.cue.ids];
  if (row.title === '故事與中央馬示範') return ['story35', ...row.cue.ids];
  const pages = [...row.cue.ids, ...scenePages(row)];
  return pages.length ? pages : ['task'];
}

// One printed cue groups verbal prompts. Only separate diagrams require a
// page change on the physical track.
export function destination(state, delta) {
  const { rows, index, track, page } = state;
  const pages = row => activityPages(row,track);
  const current = pages(rows[index]);
  const next = Math.max(0, current.indexOf(page)) + delta;
  if (current[next]) return { index, page: current[next], sameStage: true };
  const target = rows[index+delta];
  if (target) return { index: index+delta, page: pages(target).at(delta>0 ? 0 : -1), sameStage: false };
  return null;
}

export function liveLink({ lesson, track, index, page, options }) {
  const { duration, audience, size } = options;
  return `#live/${lesson.number}/${track}/${index+1}/${page}/${duration}-${audience}-${size}`;
}

// kept 是上次留下的進度：until 還在跑，left 是停住時剩下的時間。
export function countdown(minutes, now = Date.now, kept = null) {
  let balance = kept?.left ?? minutes * 60000;
  let deadline = kept?.until ?? null;
  function remaining() {
    if (deadline !== null) {
      balance = Math.max(0, deadline - now());
      if (!balance) deadline = null;
    }
    return Math.ceil(balance / 1000);
  }
  return {
    remaining,
    get running() { return deadline !== null; },
    keep() { remaining(); return deadline === null ? { left: balance } : { until: deadline }; },
    reset() { deadline = null; balance = minutes * 60000; },
    toggle() {
      if (deadline !== null) { remaining(); deadline = null; }
      else {
        if (!balance) balance = minutes * 60000;
        deadline = now() + balance;
      }
    },
  };
}
