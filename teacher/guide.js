import { scenesFor } from './guide-scenes.js?v=welcome-1';

const sceneDuration = 4600;

export function renderGuide(plan) {
  const guideScenes = scenesFor(plan);
  return `
    <section class="resources guide-page">
      <h1>教師站使用導覽</h1>
      <p>第一次來嗎？<a href="#welcome">跟羊羊老師從第零章開始</a>，或播放下方的備課示範。</p>
      <div class="guide-tour" data-guide>
        <div class="guide-tabs" role="group" aria-label="選擇導覽段落">
          ${guideScenes.map(({ label }, index) => `<button type="button" class="guide-tab" data-scene="${index}" aria-pressed="false">${label}</button>`).join('')}
        </div>
        <div class="guide-card">
          <div class="guide-copy">
            <p class="guide-count"></p>
            <h2></h2>
            <p class="guide-caption"></p>
            <a class="button button-outline guide-link"></a>
          </div>
          <div class="guide-visual" aria-hidden="true"></div>
        </div>
        <div class="guide-tools">
          <div class="guide-controls">
            <button type="button" class="button button-outline" data-guide-action="previous">上一段</button>
            <button type="button" class="button" data-guide-action="play">播放導覽</button>
            <button type="button" class="button button-outline" data-guide-action="next">下一段</button>
          </div>
          <p class="guide-status" role="status"></p>
        </div>
      </div>
    </section>`;
}

export function startGuide(tour,plan) {
  const guideScenes = scenesFor(plan);
  const visual = tour.querySelector('.guide-visual');
  const title = tour.querySelector('h2');
  const caption = tour.querySelector('.guide-caption');
  const count = tour.querySelector('.guide-count');
  const link = tour.querySelector('.guide-link');
  const tabs = [...tour.querySelectorAll('.guide-tab')];
  const status = tour.querySelector('.guide-status');
  const previous = tour.querySelector('[data-guide-action="previous"]');
  const next = tour.querySelector('[data-guide-action="next"]');
  const play = tour.querySelector('[data-guide-action="play"]');
  let current = 0;
  let timer;
  let finished = false;
  let endsAt = 0;
  let remaining = sceneDuration;

  function updateScene(index, animate = false) {
    current = index;
    remaining = sceneDuration;
    tour.dataset.currentScene = String(index);
    const scene = guideScenes[index];
    title.textContent = scene.title;
    caption.textContent = scene.caption;
    count.textContent = `${index + 1} / ${guideScenes.length}`;
    link.href = scene.link;
    link.textContent = scene.labelLink;
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === index)));
    previous.disabled = index === 0;
    next.disabled = index === guideScenes.length - 1;
    visual.classList.remove('is-playing', 'is-paused');
    visual.innerHTML = scene.visual;
    if (animate) visual.classList.add('is-playing');
    status.textContent = '第 ' + (index + 1) + ' 段　' + scene.label;
  }

  function halt(label) {
    window.clearTimeout(timer);
    timer = undefined;
    play.textContent = label;
  }

  function schedule() {
    endsAt = performance.now() + remaining;
    timer = window.setTimeout(() => {
      if (current < guideScenes.length - 1) {
        updateScene(current + 1, true);
        schedule();
      } else {
        finished = true;
        halt('重播導覽');
      }
    }, remaining);
  }

  function handleClick(event) {
    const button = event.target.closest('button');
    if (!button) return;
    const action = button.dataset.guideAction;
    if (action === 'play') {
      if (timer) {
        remaining = Math.max(0, endsAt - performance.now());
        visual.classList.add('is-paused');
        halt('繼續導覽');
      } else {
        if (finished) updateScene(0);
        finished = false;
        visual.classList.add('is-playing');
        visual.classList.remove('is-paused');
        play.textContent = '暫停';
        schedule();
      }
      return;
    }
    const index = button.hasAttribute('data-scene') ? Number(button.dataset.scene)
      : current + (action === 'next' ? 1 : -1);
    if (!guideScenes[index]) return;
    finished = false;
    halt('播放導覽');
    updateScene(index, true);
  }

  tour.addEventListener('click', handleClick);
  updateScene(0);
  return () => {
    halt('播放導覽');
    tour.removeEventListener('click', handleClick);
  };
}
