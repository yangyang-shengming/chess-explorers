// Model the paper as short, hinged strips of equal length. A fingertip lifts
// the outside edge first. The bend disappears when the page lies flat again.
export function bendPage(progress, count, width, direction) {
  const sweep = Math.PI * progress;
  const bend = .81 * Math.sin(sweep);
  const step = width / count;
  let x = 0, z = 0;
  return Array.from({ length:count }, (_, i) => {
    const angle = sweep + bend * ((2*i + 1) / count - 1);
    const start = { x: direction*x, z, angle: -direction*angle };
    x += step * Math.cos(angle);
    z += step * Math.sin(angle);
    return start;
  });
}

function layer(parent, className) {
  const el = document.createElement('div');
  el.className = className;
  el.inert = true;
  el.setAttribute('aria-hidden', 'true');
  parent.append(el);
  return el;
}

// A printed page is a temporary, non-interactive copy. Leave the live controls
// and focus targets on the new spread, even during a rapid sequence of turns.
function print(page) {
  const copy = page.cloneNode(true);
  for (const el of copy.querySelectorAll('[id],[data-route-title],[data-history-question],[data-guess],[data-history-action]')) {
    el.removeAttribute('id');
    el.removeAttribute('data-route-title');
    el.removeAttribute('data-history-question');
    el.removeAttribute('data-guess');
    el.removeAttribute('data-history-action');
  }
  return copy;
}

export function bookMotion(display) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reader = display.closest('.reading-room');
  const nav = reader.querySelector('.page-nav');
  const animations = [];
  const layers = [];
  let cleanup;
  const animate = (el, frames, duration, delay = 0, easing = 'linear') => {
    const animation = el.animate(frames, { duration, delay, easing, fill:'both' });
    animations.push(animation);
    return animation;
  };
  function finish() {
    window.removeEventListener('resize', finish);
    for (const a of animations.splice(0)) a.cancel();
    for (const el of layers.splice(0)) el.remove();
    cleanup?.();
    cleanup = null;
    display.classList.remove('book-in-motion');
  }
  function until(last) {
    window.addEventListener('resize', finish, { once:true });
    last.finished.then(() => { if (animations.includes(last)) finish(); }, () => {});
  }
  const enabled = () => !reduced.matches && !!display.animate;
  function sparks(parent, n, delay, duration, distance) {
    const field = layer(parent, 'magic-dust');
    layers.push(field);
    for (let i = 0; i < n; i++) {
      const star = document.createElement('i');
      const angle = i * 2.4;
      const dx = Math.cos(angle) * distance * (.5 + (i%7)/12);
      const dy = Math.sin(angle) * distance * .52 - distance * .23;
      field.append(star);
      animate(star, [
        {transform:'translate(0,0) scale(0)',opacity:0},
        {transform:`translate(${dx*.44}px,${dy*.4}px) scale(1.1) rotate(40deg)`,opacity:1,offset:.33},
        {transform:`translate(${dx}px,${dy}px) scale(.18) rotate(140deg)`,opacity:0},
      ], duration, delay + i % 5 * 23, 'ease-out');
    }
  }

  // Move the shelf out of the layout before measuring the spread. Toggling
  // display:none and showing it again would recreate every animated cover.
  function depart(source, shelf) {
    if (!source || !enabled()) return;
    const origin = source.querySelector('.binding').getBoundingClientRect();
    if (!origin.width) return;
    shelf.classList.add('departing');
    shelf.inert = true;
    source.style.visibility = 'hidden';
    return origin;
  }

  function open(source, origin, shelf) {
    if (!origin) return;
    const book = display.firstElementChild;
    const left = book.firstElementChild;
    const {x,y,width,height} = book.getBoundingClientRect();
    const single = left.offsetWidth > width * .8;
    const pageWidth = single ? width : width/2;
    const spine = single ? x : x + pageWidth;
    const fromX = origin.left - spine;
    const fromY = origin.top + origin.height/2 - (y + height/2);
    const floatHeight = Math.min(height * .97, innerHeight * .69, pageWidth * 1.55);
    const floatWidth = floatHeight * .68;
    const lift = Math.min(50, innerHeight * .063);
    const middle = innerWidth/2 - spine - floatWidth/2;
    const tilt = fromX < -origin.width/2 ? 1 : -1;
    const pose = (dx, dy, w, h, yaw, roll, pitch) =>
      `translate3d(${dx}px,${dy}px,0) rotateZ(${roll}deg) rotateX(${pitch}deg) rotateY(${yaw}deg) scale(${w/pageWidth},${h/height})`;

    display.classList.add('book-in-motion');
    book.classList.add('unbinding');
    book.classList.toggle('single-leaf', single);
    cleanup = () => {
      shelf.hidden = true;
      shelf.inert = false;
      shelf.classList.remove('departing');
      source.style.removeProperty('visibility');
      book.classList.remove('unbinding', 'single-leaf');
    };
    animate(shelf, [{opacity:1},{opacity:0}], 510, 65, 'ease-in');
    const navArrival = animate(nav, [{opacity:0},{opacity:1}], 285, 1080);
    const cover = layer(book, 'flying-cover');
    for (const prop of ['--x','--y']) cover.style.setProperty(prop,source.style.getPropertyValue(prop));
    cover.style.setProperty('--fit',height/(1.5 * pageWidth));
    cover.append(source.querySelector('.cover').cloneNode(true));
    layers.push(cover);
    // Leave a short spray of gold over the spot the chosen book just vacated.
    const trail = layer(display, 'book-trail');
    layers.push(trail);
    trail.style.left = origin.left + origin.width/2 - x + 'px';
    trail.style.top = origin.top + origin.height*.7 - y + 'px';
    sparks(trail, 15, 40, 620, origin.width*.85);
    const travel = [
      {transform:pose(fromX, fromY, origin.width, origin.height, -5, 0, -2),easing:'ease-out'},
      {transform:pose(fromX*.85+middle*.15, fromY*.7-lift, origin.width*1.19, origin.height*1.19, -14*tilt, 6*tilt, 4),offset:.16,easing:'ease-in-out'},
      {transform:pose(middle,-lift*.6,floatWidth,floatHeight,10*tilt,-3*tilt,6),offset:.46,easing:'ease-in-out'},
      {transform:pose(0,0,pageWidth,height,0,0,0)},
    ];
    animate(book, travel, 1230);
    // The rigid front board opens ahead of the lighter endsheets.
    const swing = [{transform:'rotateY(0deg)'},{transform:'rotateY(-180deg)'}];
    const swingCurve = 'cubic-bezier(.42,.04,.2,1)';
    animate(cover, swing, 650, 485, swingCurve);
    for (let i = 0; i < 3; i++) {
      const sheet = layer(book, 'flyleaf');
      layers.push(sheet);
      animate(sheet, swing, 650, 540 + 42*i, swingCurve);
    }
    if (!single) animate(left, [
      {transform:'rotateY(180deg)'},{transform:'rotateY(0deg)'},
    ], 650, 485, swingCurve);
    const glow = layer(display, 'spine-glow');
    layers.push(glow);
    animate(glow, [{opacity:0},{opacity:.94},{opacity:0}], 625, 605);
    sparks(display, 30, 612, 640, Math.min(width*.54, height*.99));
    until(navArrival);
  }

  function turn(previous, backward) {
    if (!enabled() || !previous) return;
    const next = display.firstElementChild;
    const width = next.getBoundingClientRect().width;
    const single = next.firstElementChild.offsetWidth > width * .8;
    const sign = backward ? -1 : 1;
    const w = single ? width : width/2;
    // Each strip needs its own print on both faces. Scale the number of
    // hinges to the projected width instead of printing 24 pages on a laptop.
    const count = Math.max(5, Math.min(single ? 8 : 12, Math.ceil(w / 106)));
    const step = w/count;
    const thickness = 1.35; // overlap prevents subpixel gaps on a projector
    const duration = 645;
    const front = print(single ? previous : previous.children[backward ? 0 : 1]);
    const back = single ? null : print(next.children[backward ? 1 : 0]);
    display.classList.add('book-in-motion');
    const frame = layer(display, 'turn-frame' + (backward ? ' backward' : '') + (single ? ' single-leaf' : ''));
    layers.push(frame);
    frame.dataset.topic = previous.dataset.topic;
    const revealed = previous.classList.contains('revealed');
    if (!single) {
      const holder = layer(frame, 'resting-page' + (revealed ? ' revealed' : ''));
      const fixed = print(previous.children[backward ? 1 : 0]);
      holder.append(fixed);
    }
    const shadow = layer(frame,'turn-shadow');
    animate(shadow,[{opacity:0},{opacity:.65,offset:.45},{opacity:0}],duration);
    const leaf = layer(frame,'paper-bend');
    const frames = Array.from({length:33}, (_, i) => bendPage(.5 - .5*Math.cos(Math.PI*i/32), count, w, sign));
    const faces = [];
    for (let i = 0; i < count; i++) {
      const part = layer(leaf,'paper-strip');
      part.style.width = step + thickness + 'px';
      for (const [isBack, page] of [[false,front],[true,back]]) {
        const face = layer(part, isBack ? 'verso' : 'recto');
        if (isBack) face.dataset.topic = next.dataset.topic;
        else if (revealed) face.classList.add('revealed');
        if (!page) continue;
        const copy = page.cloneNode(true);
        copy.style.width = w+'px';
        const offset = (isBack !== backward) ? w - (i+1)*step - thickness : i*step;
        copy.style.left = -offset + 'px';
        face.append(copy);
      }
      faces.push(part);
    }
    for (const [i, part] of faces.entries()) {
      const path = frames.map(row => {
        const {x,z,angle} = row[i];
        return {transform:`translate3d(${x}px,0,${z}px) rotateY(${angle}rad)`};
      });
      const motion = animate(part, path, duration);
      if (!i) until(motion);
    }
  }

  function reveal(answer) {
    if (!enabled()) return;
    const target = answer.querySelector('.solution');
    sparks(target, 16, 10, 550, target.offsetWidth*.54);
    until(animate(target, [{transform:'scale(.87)'},{transform:'scale(1.04)',offset:.32},{transform:'scale(1)'}], 670, 0, 'ease-out'));
  }
  return { depart, open, turn, reveal, finish };
}
