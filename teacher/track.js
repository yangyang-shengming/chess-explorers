// The URL identifies the class. Different tabs can prepare different versions.
export function parsePlan(search) {
  const match = /^(5|8)x(60|90)$/.exec(new URLSearchParams(search).get('plan'));
  return match ? { count: Number(match[1]), duration: Number(match[2]) } : null;
}

export const planId = ({count,duration}) => `${count}x${duration}`;
export const planLabel = ({count,duration}) => `${count} 堂 × ${duration} 分鐘`;

export function planURL(plan, hash, search = globalThis.location?.search) {
  const params = new URLSearchParams(search);
  params.set('plan',planId(plan));
  return '?' + params + hash;
}

export function boardURL(href, plan) {
  if (!plan) return href;
  const [base,hash] = href.split('#');
  return base + (base.includes('?') ? '&' : '?') + 'plan=' + planId(plan) + '#' + hash;
}

// Keep the original puzzle and story IDs even when two lessons are combined.
export function storyLessons(story, program) {
  if (!program || program.count === 8) return story.lessons;
  return program.lessons.map(l=>l.number).filter(n =>
    program.sources[n].some(source=>story.lessons.includes(source)));
}
