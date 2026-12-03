import { chessStories, storyTopics } from './chess-stories.js?v=history-1';
import { activateStoryVisual, renderStoryVisual } from './story-visuals.js?v=history-1';

const storiesById = new Map(chessStories.map((story) => [story.id, story]));
const topicLabels = new Map(storyTopics.map(({ id, label }) => [id, label]));
const mediaKinds = { video: '影片', image: '圖像', replay: '可動棋譜' };
const greetingStory = storiesById.get(69) ?? chessStories[0];

function makeLink({ label, url }, prefix = '') {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = prefix && !label.includes(prefix) ? prefix + '　' + label : label;
  return link;
}

function resourceList(links, labelFor) {
  const list = document.createElement('ul');
  for (const link of links) {
    const row = document.createElement('li');
    row.append(makeLink(link, labelFor?.(link)));
    list.append(row);
  }
  return list;
}

export function bindStoryLibrary(root) {
  const heading = root.querySelector('h3');
  const topic = root.querySelector('select');
  const tag = root.querySelector('.history-topic');
  const answer = root.querySelector('.history-answer');
  const answerText = root.querySelector('.history-answer-text');
  const activity = root.querySelector('.history-activity');
  const extras = root.querySelector('.history-extras');
  const reveal = root.querySelector('.history-reveal');
  const surprise = root.querySelector('.history-surprise');
  const query = root.querySelector('input[type=search]');
  const list = root.querySelector('.history-index');
  const chooser = root.querySelector('.history-chooser');
  let current;
  let stopVisual;

  for (const { id, label } of storyTopics) {
    const option = document.createElement('option');
    option.value = id;
    option.textContent = label;
    topic.append(option);
  }

  function visibleStories() {
    return topic.value ? chessStories.filter((story) => story.topic === topic.value) : chessStories;
  }

  function paintIndex() {
    const keyword = query.value.trim().toLocaleLowerCase('zh-Hant').replace(/^#/, '');
    const matches = visibleStories().filter((story) => {
      const searchable = [story.question, story.answer].join(' ').toLocaleLowerCase('zh-Hant');
      return !keyword || String(story.id) === keyword || searchable.includes(keyword);
    });
    list.replaceChildren(...matches.map((story) => {
      const row = document.createElement('li');
      const link = document.createElement('a');
      link.href = '#history-' + story.id;
      link.textContent = story.id + '　' + story.question;
      if (story === current) link.setAttribute('aria-current', 'true');
      row.append(link);
      return row;
    }));
    root.querySelector('.history-no-results').hidden = matches.length > 0;
  }

  function showAnswer(open) {
    stopVisual?.();
    stopVisual = undefined;
    answer.hidden = !open;
    reveal.setAttribute('aria-expanded', String(open));
    reveal.textContent = open ? '收起答案' : '看答案';
    if (!open) {
      extras.replaceChildren();
      return;
    }

    answerText.textContent = current.answer;
    activity.hidden = !current.activity;
    activity.querySelector('p').textContent = current.activity;
    const visual = renderStoryVisual(current);
    if (visual) {
      const visualRoot = document.createElement('div');
      visualRoot.className = 'history-visual';
      visualRoot.innerHTML = visual;
      extras.append(visualRoot);
      stopVisual = activateStoryVisual(visualRoot, current);
    }
    if (current.media.length) {
      const media = document.createElement('div');
      const mediaHeading = document.createElement('h4');
      mediaHeading.textContent = '看圖、影片或棋譜';
      media.append(mediaHeading, resourceList(current.media, ({ kind }) => mediaKinds[kind]));
      extras.append(media);
    }
    if (current.sources.length) {
      const sourceDetails = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = '資料來源';
      sourceDetails.append(summary, resourceList(current.sources));
      extras.append(sourceDetails);
    }
  }

  function pick(story, { writeHash = false, focus = false } = {}) {
    current = story;
    tag.textContent = '第 ' + story.id + ' 題　' + (topicLabels.get(story.topic) ?? '');
    heading.textContent = story.question;
    showAnswer(false);
    paintIndex();
    if (writeHash) history.replaceState(null, '', '#history-' + story.id);
    if (focus) heading.focus();
  }

  function open(id, { focus = false } = {}) {
    const requested = storiesById.get(Number(id));
    const story = requested ?? greetingStory;
    if (topic.value && topic.value !== story.topic) topic.value = '';
    if (requested) chooser.open = false;
    pick(story, { focus });
  }

  reveal.addEventListener('click', () => showAnswer(answer.hidden));
  surprise.addEventListener('click', () => {
    const candidates = visibleStories().filter((story) => story !== current);
    const next = candidates[Math.floor(Math.random() * candidates.length)];
    if (next) pick(next, { writeHash: true, focus: true });
  });
  topic.addEventListener('change', () => {
    const next = visibleStories()[0];
    if (next && topic.value && current.topic !== topic.value) pick(next, { writeHash: true });
    else paintIndex();
  });
  query.addEventListener('input', paintIndex);
  list.addEventListener('click', (event) => {
    if (event.target.closest('a')?.getAttribute('aria-current') !== 'true') return;
    event.preventDefault();
    chooser.open = false;
    heading.focus({ preventScroll: true });
  });
  return { open, leave: () => showAnswer(false) };
}
