// Enable styles in document order, including when two routes load concurrently.
const loading = new WeakMap();
function stylesheet(link) {
  if (!loading.has(link)) {
    loading.set(link, new Promise((resolve, reject) => {
      link.onload = () => resolve();
      link.onerror = () => {
        loading.delete(link);
        link.removeAttribute('href');
        reject(new Error(link.dataset.src));
      };
      link.href = link.dataset.src;
    }));
  }
  return loading.get(link);
}

const loaders = {
  guide: () => import('./guide.js?v=welcome-1'),
  stories: async () => {
    const [library, visuals] = await Promise.all([
      import('./history-library.js?v=perf-1'),
      import('../story-visuals.js?v=pieces-4'),
    ]);
    return { ...library, ...visuals };
  },
  live: () => import('./live.js?v=perf-1'),
};
const sections = new Map();
export function prepare(key) {
  const section = Object.hasOwn(loaders,key) || key === 'lesson-1' ? key : 'main';
  if (!sections.has(section)) {
    const styles = Array.from(document.querySelectorAll('link[data-for]'))
      .filter(link => link.dataset.for.split(' ').some(name => name === section || name === 'main'));
    const ready = Promise.all([loaders[section]?.(), ...styles.map(stylesheet)])
      .then(([module]) => module ?? {})
      .catch(error => { sections.delete(section); throw error; });
    sections.set(section,ready);
  }
  return sections.get(section);
}

// Keyboard focus, touch or hover can start the next section before activation.
export function anticipate(event) {
  if (navigator.connection?.saveData) return;
  const href = event.target.closest('a')?.getAttribute('href');
  if (!href?.startsWith('#')) return;
  const key = href.slice(1).split('/')[0];
  if (Object.hasOwn(loaders,key) || key === 'lesson-1') prepare(key).catch(() => {});
}
