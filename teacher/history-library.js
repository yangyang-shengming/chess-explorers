import { chessStories, storyTopics } from '../chess-stories.js?v=history-1';

const featured = chessStories.find(({ id }) => id === 69) ?? chessStories[0];
const topicLabels = new Map(storyTopics.map(({ id, label }) => [id, label]));
const mediaLabels = { video: '影片', image: '圖片', replay: '棋譜' };
const pageSize = 12;

function escapeText(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function matches(story, { topic, lesson, query }) {
  return (!topic || story.topic === topic)
    && (!lesson || story.lessons.includes(lesson))
    && (!query || `${story.id} ${story.question} ${story.answer}`.normalize('NFKC').toLowerCase().includes(query));
}

function choiceOptions(entries, value) {
  return entries.map(({ id, label }) => `<option value="${escapeText(id)}"${String(id) === String(value) ? ' selected' : ''}>${escapeText(label)}</option>`).join('');
}

function externalLinks(entries, media = false) {
  return `<ul class="history-links">
    ${entries.map(({ label, url, kind }) => `<li><a href="${escapeText(url)}" target="_blank" rel="noopener">
      ${media && mediaLabels[kind] ? `<span>${mediaLabels[kind]}　</span>` : ''}${escapeText(label)}</a></li>`).join('')}
  </ul>`;
}

export function renderHistoryLibrary({ storyId, lesson } = {}) {
  const id = chessStories.some((story) => story.id === Number(storyId)) ? Number(storyId) : featured.id;
  const lessonOptions = Array.from({ length: 8 }, (_, index) => ({ id: index + 1, label: `第 ${index + 1} 堂` }));
  return `
    <section class="resources history-library" data-history-library data-story-id="${id}">
      <header class="history-heading">
        <h1>西洋棋故事庫</h1>
        <p>選一則故事，請孩子猜猜看。</p>
      </header>
      <div class="history-filters" role="group" aria-label="篩選故事">
        <label>主題<select data-history-topic><option value="">全部主題</option>${choiceOptions(storyTopics, '')}</select></label>
        <label>堂次<select data-history-lesson><option value="">全部堂次</option>${choiceOptions(lessonOptions, Number(lesson))}</select></label>
        <label class="history-search">搜尋<input type="search" placeholder="例：皇后、太空" data-history-query></label>
      </div>
      <div class="history-stage">
        <div data-history-card></div>
      </div>
      <details class="history-directory">
        <summary>瀏覽題庫 <span data-history-count></span></summary>
        <ul class="history-index" data-history-items></ul>
        <button class="button button-outline history-more" type="button" data-history-action="more">看更多題</button>
      </details>
      <p class="history-status" role="status" data-history-status></p>
      <dialog class="history-projector" aria-labelledby="history-project-question" data-history-projector>
        <div class="history-project-shell">
          <div data-history-projection></div>
          <div class="history-project-controls">
            <button type="button" class="button" data-history-action="project-reveal" aria-expanded="false" aria-controls="history-project-answer">揭曉答案</button>
            <button type="button" class="button button-outline" data-history-action="project-next">下一題</button>
            <button type="button" class="button button-outline" data-history-action="project-close">退出投影</button>
          </div>
        </div>
      </dialog>
    </section>`;
}

function cardHtml(story) {
  const lessons = story.lessons.map((number) => `<a href="#lesson-${number}">第 ${number} 堂</a>`).join('、');
  return `
    <article class="history-card">
      <p class="history-meta"><span>${escapeText(topicLabels.get(story.topic))}</span>${lessons ? `<span class="history-lessons">${lessons}</span>` : ''}</p>
      <h2 tabindex="-1" data-history-question>${escapeText(story.question)}</h2>
      <div class="history-actions">
        <button type="button" class="button" data-history-action="reveal" aria-expanded="false" aria-controls="history-card-answer">揭曉答案</button>
        <button type="button" class="button button-outline" data-history-action="draw">抽一題</button>
        <button type="button" class="button button-outline" data-history-action="project">開啟投影</button>
      </div>
      <div class="history-answer" id="history-card-answer" hidden>
        <p>${escapeText(story.answer)}</p>
        <div data-history-visual></div>
      </div>
      <details class="history-teacher-materials">
        <summary>帶法與素材</summary>
        <h3>口頭或實體棋盤</h3>
        <p>${escapeText(story.activity)}</p>
        ${story.media.length ? `<h3>投影素材</h3>${externalLinks(story.media, true)}` : ''}
        <h3>資料來源</h3>
        ${externalLinks(story.sources)}
        <a class="history-direct-link" href="#stories/${story.id}">這題的連結</a>
      </details>
    </article>`;
}

function projectionHtml(story) {
  return `
    <p class="history-project-topic">${escapeText(topicLabels.get(story.topic))}</p>
    <h2 id="history-project-question">${escapeText(story.question)}</h2>
    <div class="history-project-answer" id="history-project-answer" hidden>
      <p>${escapeText(story.answer)}</p>
      <div data-history-visual></div>
      ${story.media.length ? externalLinks(story.media, true) : ''}
    </div>`;
}

export function startHistoryLibrary(root, { renderVisual, activateVisual } = {}) {
  const topicField = root.querySelector('[data-history-topic]');
  const lessonField = root.querySelector('[data-history-lesson]');
  const queryField = root.querySelector('[data-history-query]');
  const display = root.querySelector('[data-history-card]');
  const index = root.querySelector('[data-history-items]');
  const itemCount = root.querySelector('[data-history-count]');
  const more = root.querySelector('[data-history-action="more"]');
  const status = root.querySelector('[data-history-status]');
  const dialog = root.querySelector('[data-history-projector]');
  const projection = dialog.querySelector('[data-history-projection]');
  const projectReveal = dialog.querySelector('[data-history-action="project-reveal"]');
  const projectNext = dialog.querySelector('[data-history-action="project-next"]');
  let selected;
  let shown = pageSize;
  let filters = [];
  let disposeCardVisual;
  let disposeProjectionVisual;

  function updateIndex() {
    itemCount.textContent = `${filters.length} 則`;
    index.innerHTML = filters.slice(0, shown).map((story) => `
      <li><button type="button" data-history-story="${story.id}"${selected?.id === story.id ? ' aria-current="true"' : ''}>
        ${escapeText(story.question)}
      </button></li>`).join('');
    more.hidden = filters.length <= shown;
  }

  function updateCard(story, { focus = false, address = false } = {}) {
    disposeCardVisual?.();
    disposeCardVisual = undefined;
    selected = story;
    if (story) {
      display.innerHTML = cardHtml(story);
      display.querySelector('[data-history-action="draw"]').disabled = filters.length < 2;
    } else {
      display.innerHTML = '<div class="history-empty"><p>找不到符合條件的題目。</p><button class="button button-outline" type="button" data-history-action="reset">清除條件</button></div>';
    }
    updateIndex();
    if (focus && story) display.querySelector('[data-history-question]').focus();
    if (address && story) window.history.replaceState(null, '', '#stories/' + story.id);
  }

  function syncFilters({ initial = false } = {}) {
    shown = pageSize;
    const criteria = {
      topic: topicField.value,
      lesson: Number(lessonField.value),
      query: queryField.value.trim().normalize('NFKC').toLowerCase(),
    };
    filters = chessStories.filter((story) => matches(story, criteria));
    const wanted = initial ? Number(root.dataset.storyId) : selected?.id;
    updateCard(filters.find(({ id }) => id === wanted) ?? filters[0]);
    status.textContent = `找到 ${filters.length} 則故事`;
  }

  function renderProjection() {
    disposeProjectionVisual?.();
    disposeProjectionVisual = undefined;
    projection.innerHTML = projectionHtml(selected);
    projectReveal.textContent = '揭曉答案';
    projectReveal.setAttribute('aria-expanded', 'false');
    projectNext.disabled = filters.length < 2;
  }

  function toggleAnswer(container, button, isProjecting) {
    const answer = container.querySelector(isProjecting ? '#history-project-answer' : '#history-card-answer');
    answer.hidden = !answer.hidden;
    button.textContent = answer.hidden ? '揭曉答案' : '收起答案';
    button.setAttribute('aria-expanded', String(!answer.hidden));
    const visual = answer.querySelector('[data-history-visual]');
    const dispose = isProjecting ? disposeProjectionVisual : disposeCardVisual;
    dispose?.();
    visual.innerHTML = answer.hidden ? '' : renderVisual?.(selected) ?? '';
    const cleanup = !answer.hidden && visual.children.length ? activateVisual?.(visual, selected) : undefined;
    if (isProjecting) disposeProjectionVisual = cleanup;
    else disposeCardVisual = cleanup;
  }

  function onFilter(event) {
    if (event.target.matches('[data-history-topic], [data-history-lesson], [data-history-query]')) syncFilters();
  }

  function onClose() {
    disposeProjectionVisual?.();
    disposeProjectionVisual = undefined;
    projection.replaceChildren();
    display.querySelector('[data-history-action="project"]')?.focus();
  }

  function onClick(event) {
    const button = event.target.closest('button[data-history-action], button[data-history-story]');
    if (!button || !root.contains(button)) return;
    if (button.hasAttribute('data-history-story')) {
      const story = filters.find(({ id }) => id === Number(button.dataset.historyStory));
      if (story) updateCard(story, { focus: true, address: true });
      return;
    }
    switch (button.dataset.historyAction) {
      case 'reset':
        topicField.value = '';
        lessonField.value = '';
        queryField.value = '';
        syncFilters();
        topicField.focus();
        break;
      case 'more': {
        const firstNew = filters[shown];
        shown += pageSize;
        updateIndex();
        index.querySelector(`[data-history-story="${firstNew?.id}"]`)?.focus();
        break;
      }
      case 'draw': {
        const choices = filters.filter(({ id }) => id !== selected.id);
        if (choices.length) updateCard(choices[Math.floor(Math.random() * choices.length)], { focus: true, address: true });
        break;
      }
      case 'reveal':
        toggleAnswer(display, button, false);
        break;
      case 'project':
        renderProjection();
        dialog.showModal();
        projectReveal.focus();
        break;
      case 'project-reveal':
        toggleAnswer(projection, button, true);
        break;
      case 'project-next': {
        const next = filters[(filters.findIndex(({ id }) => id === selected.id) + 1) % filters.length];
        updateCard(next, { address: true });
        renderProjection();
        projectReveal.focus();
        break;
      }
      case 'project-close':
        dialog.close();
        break;
    }
  }

  root.addEventListener('input', onFilter);
  root.addEventListener('click', onClick);
  dialog.addEventListener('close', onClose);
  syncFilters({ initial: true });
  return () => {
    root.removeEventListener('input', onFilter);
    root.removeEventListener('click', onClick);
    dialog.removeEventListener('close', onClose);
    disposeCardVisual?.();
    disposeProjectionVisual?.();
    if (dialog.open) dialog.close();
  };
}
