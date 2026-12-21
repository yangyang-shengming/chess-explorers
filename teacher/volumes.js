import { chessStories, storyTopics } from '../chess-stories.js?v=history-1';
import { storyTitles } from './story-titles.js?v=library-1';
import { quizFor } from './story-quiz.js?v=spell-1';

// The leading story in each volume introduces the illustration on its cover.
const covers = {
  origins: ['古棋奇旅', 1],
  rules: ['棋規魔法', 19],
  people: ['棋壇傳奇', 35],
  science: ['棋盤宇宙', 69],
};

export const volumes = storyTopics.map(({ id, label }, slot) => {
  const [name, first] = covers[id];
  const stories = chessStories.filter(s => s.topic === id);
  return { id, label, name, slot, stories: [...stories.filter(s => s.id === first), ...stories.filter(s => s.id !== first)] };
});

// Story IDs in reading order. Skip unused tiles so each sheet keeps its grid.
const plates = {
  chapters: [1,3,13,10, 19,18,22,31, 35,38,42,45, 54,57,60,69],
  artifacts: [0,4,5,0, 0,0,9,11, 0,0,15,0, 0,20,21,23, 24,25,26,27],
  tournaments: [28,29,30,32, 33,34,36,37, 39,40,41,43, 44,46,47,48, 49,50,51,52],
  inventions: [53,0,56,58, 59,61,62,63, 64,65,66,67, 68],
  mysteries: [2,6,7, 8,12,14, 16,17,55],
};
export const illustration = new Map();
for (const [sheet, ids] of Object.entries(plates)) {
  const cols = sheet === 'mysteries' ? 3 : 4;
  const rows = Math.ceil(ids.length / cols);
  ids.forEach((id, i) => {
    if (id) illustration.set(id, {sheet, rows, cols, x:i%cols, y:Math.floor(i/cols)});
  });
}

export function findStories({ topic, lesson, query = '' } = {}) {
  const term = query.trim().normalize('NFKC').toLowerCase();
  return chessStories.filter(s =>
    (!topic || s.topic === topic) && (!lesson || s.lessons.includes(Number(lesson)))
    && (!term || (term.startsWith('#') ? Number(term.slice(1)) === s.id
      : [s.id, storyTitles[s.id], s.question, quizFor(s).prompt, s.answer].join(' ').normalize('NFKC').toLowerCase().includes(term))));
}

export function turnPage(stories, current, direction) {
  const index = stories.findIndex(s => s.id === current.id);
  return stories[(index + direction + stories.length) % stories.length];
}

export function drawStory(stories, current) {
  const pool = stories.filter(s => s.id !== current?.id);
  return pool[Math.floor(Math.random() * pool.length)] ?? stories[0];
}
