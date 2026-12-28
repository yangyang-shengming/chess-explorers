import { storyLessons } from './track.js?v=tracks-1';
import { chessStories } from '../chess-stories.js?v=history-1';
import { icon } from './3d/icons.js?v=realm-7';
import { storyTitles } from './story-titles.js?v=library-1';
import { volumes, illustration, findStories, turnPage, drawStory } from './volumes.js?v=spell-1';
import { quizFor, letters, guessIndex } from './story-quiz.js?v=spell-1';
import { bookMotion } from './book-motion.js?v=perf-1';
import { bookAudio } from './book-audio.js?v=spell-1';

const mediaLabels = { video: '影片', image: '圖片', replay: '棋譜' };
const glyph = (path) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const search = glyph('<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>');
const speaker = enabled => glyph('<path d="M3 9h4l5-4v14l-5-4H3Z"/>' +
  (enabled ? '<path d="M15 9q3 3 0 6M18 6q6 6 0 12"/>' : '<path d="m16 10 5 5m0-5-5 5"/>'));
const ornament = '<span class="gilt" aria-hidden="true">✦</span>';
const volumeFor = story => volumes.find(v => v.id === story.topic);

function escapeText(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function externalLinks(entries, media = false) {
  return `<ul class="history-links">
    ${entries.map(({ label, url, kind }) => `<li><a href="${escapeText(url)}" target="_blank" rel="noopener noreferrer">
      ${media && mediaLabels[kind] ? `<span>${mediaLabels[kind]}　</span>` : ''}${escapeText(label)}</a></li>`).join('')}
  </ul>`;
}

function volumeButton({ id, name, slot, stories, label }) {
  return `<button class="volume" type="button" data-volume="${id}" style="--x:${slot%2*100}%;--y:${Math.floor(slot/2)*100}%"
    aria-label="${name}，${label}，${stories.length} 則故事">
    <span class="binding"><span class="cover">
      <strong>${name}</strong>
      <span class="book-count">${stories.length} 則故事</span>
    </span></span>
  </button>`;
}

function button(action, label, symbol = '', style = '', extra = '') {
  return `<button type="button" class="lib-button ${style}" data-history-action="${action}" ${extra}>${symbol}${label}</button>`;
}

export function renderHistoryLibrary({ storyId, lesson, program } = {}) {
  const id = chessStories.find(s => s.id === Number(storyId))?.id;
  const lessonOptions = Array.from({ length: program?.count ?? 8 }, (_, i) =>
    `<option value="${i+1}"${i+1 === lesson ? ' selected' : ''}>第 ${i+1} 堂</option>`);
  return `<section class="history-library" data-history-library data-story-id="${id ?? ''}">
    <div class="stardust" aria-hidden="true">${Array.from({length: 16}, (_, n) => `<i style="left:${9+n*37%83}%;top:${11+n*13%68}%;animation-delay:-${n*.7}s"></i>`).join('')}</div>
    <header class="library-bar">
      <a class="lib-button" data-home href="#home">${icon('left')}回入口</a>
      ${button('shelf','回書櫃',icon('left'),'','hidden')}
      <nav aria-label="故事庫工具">
        ${button('catalog','找故事',search)}
        ${button('notes','老師筆記',icon('book'),'','hidden')}
        ${button('project','開啟投影',icon('chart'),'','hidden')}
        ${button('sound','',speaker(true),'sound-button','aria-label="音效" aria-pressed="true" title="關閉音效"')}
        ${button('screen','',icon('expand'),'screen-button','aria-label="全螢幕" title="全螢幕" hidden')}
      </nav>
    </header>
    <div class="library-shelf" data-shelf>
      <header>
        <h1 tabindex="-1" data-route-title>魔法故事書櫃</h1>
        <p>選一本書，揭開西洋棋的祕密</p>
      </header>
      <div class="volumes">${volumes.map(volumeButton).join('')}</div>
      <div class="shuffle-wrap">${button('surprise','隨機翻一頁',icon('magic'),'gold-button')}</div>
    </div>
    <div class="reading-room" data-reader hidden>
      <div class="book-space" data-history-card></div>
      <nav class="page-nav" aria-label="翻頁">
        ${button('previous','上一頁',icon('left'))}
        <span data-page-number></span>
        ${button('next','下一頁',icon('right'),'next-page')}
        ${button('draw','隨機翻頁',icon('magic'))}
        ${button('project-close','退出投影',icon('shrink'),'','hidden')}
      </nav>
    </div>
    <dialog class="library-panel" data-catalog aria-labelledby="catalog-title">
      <header><h2 id="catalog-title">找故事</h2>${button('close','',icon('close'),'','aria-label="關閉目錄"')}</header>
      <div class="history-filters">
        <label>主題<select data-history-topic><option value="">全部主題</option>${volumes.map(v =>
          `<option value="${v.id}">${v.name} · ${v.label}</option>`).join('')}</select></label>
        <label>堂次<select data-history-lesson><option value="">全部堂次</option>${lessonOptions.join('')}</select></label>
        <label>搜尋<input type="search" placeholder="皇后、太空、題號…" data-history-query></label>
      </div>
      <div class="catalog-tools">
        <span role="status" data-history-count></span>
        ${button('reset','清除條件')}${button('pick','抽一題',icon('magic'))}
      </div>
      <ol class="history-index" data-history-items></ol>
    </dialog>
    <dialog class="library-panel" data-notes aria-labelledby="notes-title">
      <header><h2 id="notes-title">老師筆記</h2>${button('close','',icon('close'),'','aria-label="關閉筆記"')}</header>
      <div class="notes-content"></div>
    </dialog>
    <dialog class="history-projector" data-history-projector aria-label="故事投影"></dialog>
  </section>`;
}

export function spread(story) {
  const volume = volumeFor(story);
  const { prompt, options } = quizFor(story);
  const { sheet, rows, cols, x, y } = illustration.get(story.id);
  return `<article class="spread" data-topic="${story.topic}">
    <div class="folio illustration-page">
      <figure>
        <div class="plate" style="--art:url(./${sheet}.webp);--cols:${cols};--rows:${rows};--px:${x};--py:${y}" aria-hidden="true"></div>
        <figcaption>${escapeText(storyTitles[story.id])}</figcaption>
      </figure>
      <div data-history-visual></div>
    </div>
    <div class="folio question-page">
      <div class="running-title">${ornament}${volume.name}${ornament}</div>
      <h2 tabindex="-1" id="story-prompt" data-history-question>${escapeText(prompt)}</h2>
      <div class="guesses" role="group" aria-labelledby="story-prompt">
        ${options.map((option, i) => `<button type="button" class="guess" data-guess="${i}" aria-label="${letters[i]} ${escapeText(option)}" aria-keyshortcuts="${letters[i]} ${i+1}">
          <span class="guess-letter">${letters[i]}</span><span>${escapeText(option)}</span>
        </button>`).join('')}
      </div>
      <div class="history-answer" tabindex="-1" hidden></div>
      ${button('retry','再猜一次',icon('undo'),'reveal-button','hidden')}
    </div>
  </article>`;
}

export function result(story, guess) {
  const { correct, options, explanation } = quizFor(story);
  const reaction = guess === correct ? '猜對了！' : `你們選了 ${letters[guess]}，答案是`;
  return `<div class="verdict">${ornament}${reaction}${ornament}</div>
    <strong class="solution"><span class="guess-letter">${letters[correct]}</span>${escapeText(options[correct])}</strong>
    <p>${escapeText(explanation)}</p>`;
}

function teacherNotes(story,program) {
  const lessons = storyLessons(story,program).map(n => `<a href="#lesson-${n}">第 ${n} 堂</a>`).join('、');
  return `<h3>${escapeText(story.question)}</h3>
    <p>邀請全班比出一、二或三根手指。點選 A、B、C 或按數字鍵 1、2、3 揭曉故事，按 ←、→ 翻頁。</p>
    <p>${lessons || '延伸故事'}</p><p>${escapeText(story.activity)}</p>
    <p class="art-note">書頁插畫用來引導猜題。介紹史實或示範走法時，請搭配原始資料或棋盤圖解。</p>
    ${story.media.length ? `<h3>投影素材</h3>${externalLinks(story.media, true)}` : ''}
    <h3>資料來源</h3>${externalLinks(story.sources)}
    <a class="history-direct-link" href="#stories/${story.id}">這題的連結</a>`;
}

export function startHistoryLibrary(root, { renderVisual, activateVisual, program } = {}) {
  const get = selector => root.querySelector(selector);
  const action = name => get(`[data-history-action="${name}"]`);
  const shelf = get('[data-shelf]');
  const reader = get('[data-reader]');
  const display = get('[data-history-card]');
  const projector = get('[data-history-projector]');
  const catalog = get('[data-catalog]');
  const notes = get('[data-notes]');
  const topic = get('[data-history-topic]');
  const lesson = get('[data-history-lesson]');
  const query = get('[data-history-query]');
  const index = get('[data-history-items]');
  const sound = action('sound');
  const audio = bookAudio();
  const motion = bookMotion(display);
  let current;
  let chapters;
  let matches;
  let disposeVisual;
  let returnTo;
  let prepared, nextImage;
  const canWarm = !navigator.connection?.saveData;
  // The four opening pages share a single illustration sheet. Let the browser
  // lay out one real page while the class is looking at the book covers.
  function primeOpening() {
    if (!canWarm || current || !root.isConnected || catalog.open || prepared) return;
    prepared = volumes[0].stories[0];
    display.innerHTML = spread(prepared);
    reader.inert = true;
    reader.classList.add('primed');
  }

  function warmNext() {
    if (!canWarm || !current || chapters.length < 2) return;
    const {sheet} = illustration.get(turnPage(chapters,current,1).id);
    if (sheet === illustration.get(current.id).sheet || nextImage?.dataset.sheet === sheet) return;
    nextImage = new Image();
    nextImage.fetchPriority = 'low';
    nextImage.dataset.sheet = sheet;
    nextImage.src = './' + sheet + '.webp';
    nextImage.decode?.().catch(() => {});
  }
  document.body.classList.add('in-library');
  document.querySelector('meta[name="theme-color"]').content = '#0b1831';
  document.title = '魔法故事書櫃｜棋盤探險隊';

  function browsing(on, flying = false) {
    shelf.hidden = !on && !flying;
    get('[data-home]').hidden = !on;
    reader.hidden = action('shelf').hidden = action('notes').hidden = action('project').hidden = on;
    root.classList.toggle('reading', !on);
  }

  function showAnswer(guess) {
    motion.finish();
    const open = guess !== undefined;
    const answer = get('.history-answer');
    const visual = get('[data-history-visual]');
    disposeVisual?.();
    disposeVisual = undefined;
    get('.guesses').hidden = open;
    answer.hidden = !open;
    action('retry').hidden = !open;
    get('.spread').classList.toggle('revealed', open);
    answer.innerHTML = open ? result(current, guess) : '';
    visual.innerHTML = open ? renderVisual?.(current) ?? '' : '';
    get('figure').hidden = !!visual.children.length;
    if (visual.children.length) disposeVisual = activateVisual?.(visual, current);
    if (open && projector.open && current.media.length) {
      answer.insertAdjacentHTML('beforeend', externalLinks(current.media, true));
    }
    if (open) {
      answer.focus({preventScroll:true});
      audio.play(guess === quizFor(current).correct ? 'correct' : 'discover');
      motion.reveal(answer);
      if (answer.getBoundingClientRect().top < 0 || answer.getBoundingClientRect().bottom > window.innerHeight) {
        answer.scrollIntoView({block:'center'});
      }
    }
  }

  function read(story, collection, { initial = false, backward = false } = {}) {
    motion.finish();
    disposeVisual?.();
    disposeVisual = undefined;
    const entering = !current;
    const previous = display.firstElementChild;
    const source = entering && !initial && get(`[data-volume="${story.topic}"]`);
    const origin = motion.depart(source, shelf);
    current = story;
    chapters = collection;
    if (prepared !== story) display.innerHTML = spread(story);
    prepared = undefined;
    reader.inert = false;
    reader.classList.remove('primed');
    browsing(false, !!origin);
    const question = get('[data-history-question]');
    get('h1').removeAttribute('data-route-title');
    question.setAttribute('data-route-title', '');
    get('[data-page-number]').textContent = `${chapters.indexOf(current)+1} / ${chapters.length}`;
    for (const name of ['previous','next','draw']) action(name).disabled = chapters.length < 2;
    document.title = storyTitles[current.id] + '｜魔法故事書櫃';
    if (!initial) {
      if (entering && location.hash === '#stories' && !document.fullscreenElement)
        window.history.pushState({ fromShelf:true }, '', '#stories/' + current.id);
      else window.history.replaceState(window.history.state, '', '#stories/' + current.id);
      question.focus({preventScroll:true});
    }
    if (projector.open) projector.scrollTop = 0;
    else scrollToTop();
    if (!initial) {
      audio.play(entering ? 'open' : 'turn');
      if (entering) motion.open(source, origin, shelf);
      else motion.turn(previous, backward);
    }
    warmNext();
  }

  function scrollToTop() {
    if (document.fullscreenElement === root) root.scrollTop = 0;
    else window.scrollTo(0,0);
  }

  function shelve() {
    motion.finish();
    // Reuse the shelf's history entry instead of accumulating duplicate hashes.
    if (window.history.state?.fromShelf && !document.fullscreenElement) {
      window.history.back();
      return;
    }
    disposeVisual?.();
    disposeVisual = undefined;
    current = undefined;
    display.replaceChildren();
    browsing(true);
    clearFilters();
    window.history.replaceState(null,'','#stories');
    document.title = '魔法故事書櫃｜棋盤探險隊';
    get('h1').setAttribute('data-route-title','');
    (returnTo ?? get('h1')).focus({preventScroll:true});
    scrollToTop();
  }

  function updateCatalog() {
    matches = findStories({topic:topic.value,query:query.value});
    if (lesson.value) matches = matches.filter(story=>storyLessons(story,program).includes(Number(lesson.value)));
    index.innerHTML = matches.map(s => `<li><button type="button" data-history-story="${s.id}"
      ${s===current ? 'aria-current="true"' : ''}><span>${String(s.id).padStart(2,'0')}</span>
      <span><strong>${escapeText(storyTitles[s.id])}</strong>${escapeText(quizFor(s).prompt)}</span></button></li>`).join('');
    get('[data-history-count]').textContent = matches.length ? `${matches.length} 則故事` : '找不到故事';
    action('pick').disabled = matches.length === 0;
    index.scrollTop = 0;
  }

  function selectMatch(story) {
    if (!story) return;
    catalog.close();
    read(story, matches);
  }

  function openCatalog() {
    updateCatalog();
    catalog.showModal();
    index.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'});
  }

  function clearFilters() {
    topic.value = lesson.value = query.value = '';
  }

  // Move one live spread into the dialog so the interactive board and
  // the filtered reading order are identical in both views.
  function project() {
    showAnswer();
    projector.append(reader);
    action('project-close').before(sound);
    action('project-close').hidden = false;
    projector.showModal();
    get('[data-history-question]').focus({preventScroll:true});
  }

  function endProjection() {
    if (projector.open) return;
    action('project-close').hidden = true;
    action('screen').before(sound);
    catalog.before(reader);
    showAnswer();
    action('project').focus();
  }

  function syncSound() {
    sound.hidden = !audio.available;
    sound.setAttribute('aria-pressed',String(audio.enabled));
    sound.title = audio.enabled ? '關閉音效' : '開啟音效';
    sound.innerHTML = speaker(audio.enabled);
  }

  function syncScreen() {
    const label = document.fullscreenElement ? '退出全螢幕' : '全螢幕';
    const toggle = action('screen');
    toggle.hidden = !document.fullscreenEnabled;
    toggle.innerHTML = icon(document.fullscreenElement ? 'shrink' : 'expand');
    toggle.title = label;
    toggle.setAttribute('aria-label',label);
  }

  function onClick(event) {
    const button = event.target.closest('button');
    if (!button) {
      if (event.target.closest('.history-direct-link')) notes.close();
      return;
    }
    if (button === sound) {
      audio.toggle();
      syncSound();
      return;
    }
    if (button.hasAttribute('data-guess')) {
      if (!get('.guesses').hidden) showAnswer(Number(button.dataset.guess));
      return;
    }
    if (!current) returnTo = button.closest('dialog') ? action('catalog') : button;
    const volume = volumes.find(v => v.id === button.dataset.volume);
    if (volume) {
      clearFilters();
      topic.value = volume.id;
      read(volume.stories[0], volume.stories);
      return;
    }
    if (button.dataset.historyStory) {
      selectMatch(matches.find(s => s.id === Number(button.dataset.historyStory)));
      return;
    }
    switch (button.dataset.historyAction) {
      case 'shelf': shelve(); break;
      case 'catalog': openCatalog(); break;
      case 'close': button.closest('dialog').close(); break;
      case 'reset': clearFilters(); updateCatalog(); topic.focus(); break;
      case 'pick': selectMatch(drawStory(matches, current)); break;
      case 'surprise': clearFilters(); read(drawStory(chessStories), chessStories); break;
      case 'notes':
        get('.notes-content').innerHTML = teacherNotes(current,program);
        notes.showModal();
        break;
      case 'project': project(); break;
      case 'project-close': projector.close(); break;
      case 'retry':
        showAnswer();
        get('[data-history-question]').focus({preventScroll:true});
        get('.guesses').scrollIntoView({block:'nearest'});
        break;
      case 'previous': read(turnPage(chapters, current, -1), chapters, { backward:true }); break;
      case 'next': read(turnPage(chapters, current, 1), chapters); break;
      case 'draw': read(drawStory(chapters, current), chapters); break;
      case 'screen':
        (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen()).catch(syncScreen);
        break;
    }
  }

  function onKey(event) {
    if (!current || notes.open || catalog.open || event.altKey || event.ctrlKey || event.metaKey || event.isComposing || event.repeat) return;
    const guess = guessIndex(event.key);
    if (guess >= 0 && !get('.guesses').hidden) {
      event.preventDefault();
      showAnswer(guess);
      return;
    }
    const name = {ArrowLeft:'previous', ArrowRight:'next'}[event.key];
    if (name) { event.preventDefault(); action(name).click(); }
    if (event.key === 'Escape' && !projector.open && !document.fullscreenElement) shelve();
  }

  root.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  document.addEventListener('fullscreenchange', syncScreen);
  projector.addEventListener('close', endProjection);
  catalog.addEventListener('input', updateCatalog);
  syncScreen();
  syncSound();
  const requested = chessStories.find(s => s.id === Number(root.dataset.storyId));
  if (requested) {
    topic.value = requested.topic;
    read(requested, volumeFor(requested).stories, { initial:true });
  } else if (lesson.value) openCatalog();
  else if ('requestIdleCallback' in window) requestIdleCallback(primeOpening);
  else setTimeout(primeOpening, 350);
  return () => {
    nextImage = undefined;
    motion.finish();
    audio.close();
    root.removeEventListener('click', onClick);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('fullscreenchange', syncScreen);
    projector.removeEventListener('close', endProjection);
    catalog.removeEventListener('input', updateCatalog);
    disposeVisual?.();
    for (const panel of root.querySelectorAll('dialog[open]')) panel.close();
    document.body.classList.remove('in-library');
  };
}
