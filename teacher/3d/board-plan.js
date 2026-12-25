import { parsePlan, planId } from '../track.js?v=tracks-1';
import { programFor } from '../program.js?v=tracks-1';

export function boardPlan(search) {
  const plan = parsePlan(search);
  const base = plan ? '../?plan=' + planId(plan) : '../';
  const program = programFor(plan?.count ?? 8);
  const original = programFor(8).lessons;
  // A prep pack can borrow drills from another lesson. The board map and
  // next/previous links list each drill only under its original source.
  const lessons = program.lessons.map(lesson => ({
    ...lesson,
    exercises: program.sources[lesson.number].flatMap(n => original[n - 1].exercises),
  }));
  const ids = lessons.flatMap(lesson => lesson.exercises);
  return {
    lessons,
    entry: plan ? base + '#home' : base,
    title: plan ? `課程地圖 · ${plan.count} 堂` : '課程地圖',
    prep: lesson => base + (lesson?.number ? '#lesson-' + lesson.number : '#overview'),
    lessonFor(id) {
      if (!id) return;
      // Older links can still open an exercise outside this course.
      return lessons.find(lesson => lesson.exercises.includes(id))
        ?? { title: '延伸練習', exercises: [id] };
    },
    adjacent(id, delta) {
      const at = ids.indexOf(id);
      return at < 0 ? undefined : ids[at + delta];
    },
  };
}
