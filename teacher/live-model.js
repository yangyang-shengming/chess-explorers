import { openingTitle } from './welcome-slide.js?v=welcome-1';
import { programFor } from './program.js?v=welcome-1';
import { gradeBands } from './timing.js?v=welcome-1';
import { buildTimeline, classSizes, defaultOptions } from './planner.js?v=2';
import { liveCue } from './live-content.js?v=welcome-1';

const find = (list, id, fallback) => list.some(item => item.id === id) ? id : fallback;

// A shared link can pin the class conditions, so that the same stage is still
// the same activity on a teacher's phone, laptop or a different classroom PC.
export function livePlan(hash, defaults = defaultOptions, equipment = 'screen', count = 8) {
  const [, n, mode, step, page, config] = hash.split('/');
  const program = programFor(count);
  const lesson = program.lessons.find(item => String(item.number) === n) ?? program.lessons[0];
  const [duration, audience, size] = (config ?? '').split('-');
  const options = {
    duration: ['60','90'].includes(duration) ? Number(duration) : defaults.duration,
    audience: find(gradeBands, audience, defaults.audience),
    size: find(classSizes, size, defaults.size),
  };
  const track = (mode === 'screen' || mode === 'board' ? mode : equipment) === 'board' ? 'board' : 'screen';
  // One short-course lesson can use activities from different original packs.
  const rows = buildTimeline(program.lessonTiming[lesson.number], options).map(row => ({
    ...row, cue: row.cue ?? liveCue(row.source ?? program.sources[lesson.number][0], row.title),
  }));
  const index = rows[Number(step) - 1] ? Number(step) - 1 : 0;
  const pages = activityPages(rows[index],track);
  return {
    count: program.count, lesson, rows, options, track, index,
    page: pages.includes(page) ? page : pages[0],
    active: ['go','screen','board'].includes(mode),
  };
}

export function activityPages(row,track='screen') {
  if (row.title === openingTitle) return ['welcome', 'intro1', 'intro2', 'intro3', 'intro4', 'handout'];
  if (track==='board') return row.cue.ids.length ? row.cue.ids : [activityPages(row)[0]];
  if (row.title === '皇后比較古今走法') return ['story19', ...row.cue.ids];
  if (row.title === '故事與中央馬示範') return ['story35', ...row.cue.ids];
  return row.cue.ids.length ? row.cue.ids : ['task'];
}

// The opening keeps the same pages across equipment changes. Other paper
// activities group verbal prompts and advance one diagram at a time.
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

export function countdown(minutes, now = Date.now) {
  let balance = minutes * 60000;
  let deadline = null;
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
