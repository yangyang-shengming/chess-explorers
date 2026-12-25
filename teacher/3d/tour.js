// Only the frame and its annotation are painted here. The highlighted control
// still receives the original click, including inside a native modal dialog.
const clamp = (n, min, max) => Math.max(min, Math.min(n, max));

export function positionNote(rect, width, height, vw, vh, preferBelow=false) {
  const edge = 10, gap = 23;
  const cx = rect.left + rect.width/2, cy = rect.top + rect.height/2;
  const above = rect.top, below = vh - rect.bottom;
  const vertical = below>=above ? 'below' : 'above';
  const horizontal = vw-rect.right>=rect.left ? 'right' : 'left';
  const freeY = Math.max(above,below)-height, freeX = Math.max(rect.left,vw-rect.right)-width;
  // Keep the message above a confirm/continue button readable on short screens.
  let side = freeY>=gap+edge || freeY>=freeX ? vertical : horizontal;
  if (preferBelow) {
    if (below>=height+gap+edge) side='below';
    else if (freeX>=gap+edge) side=horizontal;
  }
  const x = side==='left' ? rect.left-width-gap : side==='right' ? rect.right+gap : cx-width/2;
  const y = side==='above' ? rect.top-height-gap : side==='below' ? rect.bottom+gap : cy-height/2;
  const left = clamp(x,edge,vw-width-edge), top = clamp(y,edge,vh-height-edge);
  const pointer = side==='left'||side==='right'
    ? clamp(cy-top,18,height-18) : clamp(cx-left,18,width-18);
  return {left,top,side,pointer};
}

export function startTour(steps, {onExit, onNavigate, mentor=false}={}) {
  const origin = document.activeElement;
  const layer = document.createElement('div');
  layer.className = 'coach-layer';
  layer.innerHTML = '<div class="coach-halo" aria-hidden="true"></div>'+
    '<div class="coach-note" role="region" aria-label="新手導覽">'+
      '<div class="coach-top"><select aria-label="跳到導覽單元"></select><span class="coach-count"></span>'+
      '<button class="coach-stop" type="button" title="結束導覽 (Esc)" aria-label="結束導覽">×</button></div>'+
      '<div id="coach-copy" aria-live="polite" aria-atomic="true"><strong></strong><p></p></div>'+
      '<button class="coach-next" type="button"></button>'+
    '</div>';
  const find = selector => layer.querySelector(selector);
  const halo = find('.coach-halo'), note = find('.coach-note');
  const menu = find('select'), next = find('.coach-next'), stop = find('.coach-stop');
  if (mentor) {
    layer.classList.add('coach-mentor');
    find('.coach-top').insertAdjacentHTML('afterbegin','<span class="guide-portrait" aria-hidden="true"></span><span class="coach-chapter">羊羊老師<small>第零章・試備課</small></span>');
    menu.hidden = true;
    note.insertAdjacentHTML('beforeend','<a href="#tour" hidden>繼續認識其他工具 →</a>');
  }
  const more = find('a');
  const groups = [...new Set(steps.map(step=>step.group || '新手導覽'))];
  for (const group of groups) menu.add(new Option(group, group));
  menu.disabled = groups.length===1;

  const controller = new AbortController();
  const {signal} = controller;
  let target, index, pending = false, frame, description, lastBounds;
  function release() {
    cancelAnimationFrame(frame);
    lastBounds = undefined;
    if (!target) return;
    if (description) target.setAttribute('aria-describedby',description);
    else target.removeAttribute('aria-describedby');
    target = null;
  }
  function end(completed=false) {
    if (signal.aborted) return;
    controller.abort();
    release();
    layer.remove();
    onExit?.(completed);
    if (origin?.isConnected) origin.focus({preventScroll:true});
  }
  function visible(el) {
    return el && !el.disabled && !el.closest('[inert]') && el.getClientRects().length &&
      getComputedStyle(el).visibility==='visible';
  }
  function align() {
    if (pending || signal.aborted) return;
    // A film can finish by itself. A projection screen can change size mid-step.
    if (!visible(target)) return show(index+1);
    const r = target.getBoundingClientRect();
    frame=requestAnimationFrame(align);
    const bounds=[r.left,r.top,r.width,r.height,note.offsetWidth,note.offsetHeight,layer.clientWidth,layer.clientHeight];
    if (lastBounds && bounds.every((value,i)=>lastBounds[i]===value)) return;
    lastBounds=bounds;
    const pad = r.width<60 ? 3 : 6;
    Object.assign(halo.style, {
      left:r.left-pad+'px', top:r.top-pad+'px',
      width:r.width+2*pad+'px', height:r.height+2*pad+'px',
      borderRadius:Math.min(17,r.height*.23)+'px',
    });
    const pos = positionNote(r,note.offsetWidth,note.offsetHeight,layer.clientWidth,layer.clientHeight,steps[index].below);
    note.style.left = pos.left+'px';
    note.style.top = pos.top+'px';
    note.dataset.side = pos.side;
    note.style.setProperty('--tip',pos.pointer+'px');
  }
  function show(i,jump=false) {
    release();
    if (signal.aborted) return;
    pending=false;
    for (index=i; index<steps.length; index++) {
      const step=steps[index];
      step.before?.({jump});
      const el = document.querySelector(step.target);
      if (!visible(el)) continue;
      target=el;
      description=target.getAttribute('aria-describedby');
      target.setAttribute('aria-describedby',((description || '')+' coach-copy').trim());
      const host = target.closest('dialog[open]') || document.body;
      if (layer.parentNode!==host) host.append(layer);
      menu.value = step.group || '新手導覽';
      const chapter = steps.filter(other=>other.group===step.group);
      find('.coach-count').textContent=step.progress || (chapter.indexOf(step)+1)+' / '+chapter.length;
      find('strong').textContent=step.title;
      find('p').textContent=step.text;
      next.hidden=!step.info && !step.optional;
      next.textContent=step.nextLabel || (index===steps.length-1?'完成導覽':'繼續導覽 →');
      if (more) more.hidden=!step.more;
      layer.classList.toggle('coach-read',!!step.info || !!step.below);
      target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
      const control = step.choices ? target.querySelector(step.choices) : target;
      (step.info ? next : control).focus({preventScroll:true});
      align();
      return;
    }
    end(true);
  }
  function advance() {
    if (pending || !target) return;
    pending=true;
    const step=steps[index];
    const hash = target.getAttribute('href');
    // Wait until the normal control has changed the page, not just pointer-down.
    setTimeout(async()=>{
      if (signal.aborted) return;
      if (!step.info && hash?.startsWith('#')) onNavigate?.(hash);
      await step.after?.();
      if (!signal.aborted) show(index+1);
    },0);
  }
  const block = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  document.addEventListener('click',e=>{
    if (layer.contains(e.target)) return;
    if (pending || !target?.contains(e.target)) return block(e);
    if (steps[index].choices && !e.target.closest(steps[index].choices)) return block(e);
    if (steps[index].info) block(e);
    else if (onNavigate && target.getAttribute('href')?.startsWith('#')) e.preventDefault();
    advance();
  },{capture:true,signal});
  // WebGL picks on pointer-up, before the browser dispatches click.
  document.addEventListener('pointerdown',e=>{
    if (steps[index]?.drag && e.target.matches(steps[index].drag)) return;
    if (!layer.contains(e.target) && !target?.contains(e.target)) e.stopImmediatePropagation();
  },{capture:true,signal});
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape') {block(e);end();return;}
    if (e.key!=='Tab' || !target) return;
    const choices = steps[index].choices;
    const targets = choices ? [...target.querySelectorAll(choices)] : [target];
    const controls = [...(steps[index].info ? [] : targets),next,more,menu,stop].filter(el=>el && !el.hidden && !el.disabled);
    const n=controls.indexOf(document.activeElement);
    block(e);
    controls[(n+(e.shiftKey?-1:1)+controls.length)%controls.length].focus({preventScroll:true});
  },{capture:true,signal});
  document.addEventListener('cancel',e=>{block(e);end()},{capture:true,signal});
  stop.onclick=()=>end();
  next.onclick=advance;
  menu.onchange=()=>{
    if (!pending) show(steps.findIndex(step=>step.group===menu.value),true);
  };
  show(0,true);
  return ()=>end();
}
