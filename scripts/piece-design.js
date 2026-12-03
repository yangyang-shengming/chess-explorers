// Original shapes for the Chess Explorers pieces. All coordinates use a 96-unit canvas.
const colors = {
  w: { fill: '#fff8e5', edge: '#88744f', accent: '#e9d5ab', detail: '#a88754' },
  b: { fill: '#202a40', edge: '#111a2c', accent: '#34425c', detail: '#576582' },
};

const silhouettes = {
  k: 'M44 8H52Q55 8 55 11V19H63Q66 19 66 22V30Q66 33 63 33H55V40' +
     'C64 36 74 41 74 51C74 57 70 62 65 65L68 75H73Q80 75 80 82V89' +
     'H16V82Q16 75 23 75H28L31 65C26 62 22 57 22 51C22 41 32 36 41 40V33' +
     'H33Q30 33 30 30V22Q30 19 33 19H41V11Q41 8 44 8Z',
  q: 'M19 34Q15 32 17 28Q19 23 24 25L34 42Q36 45 39 41L44 21' +
     'Q45 17 48 17Q51 17 52 21L57 41Q60 45 62 42L72 25Q77 23 79 28' +
     'Q81 32 77 34L67 55Q64 63 64 68L68 75H73Q80 75 80 82V89H16V82' +
     'Q16 75 23 75H28L32 68Q32 63 29 55Z',
  r: 'M24 23H34Q37 23 37 26V33H42V26Q42 23 45 23H51Q54 23 54 26' +
     'V33H59V26Q59 23 62 23H72Q75 23 75 26V44Q75 48 71 51L66 55' +
     'V70L70 75H73Q80 75 80 82V89H16V82Q16 75 23 75H26L30 70V55' +
     'L25 51Q21 48 21 44V26Q21 23 24 23Z',
  b: 'M46 16Q48 14 50 16C60 24 70 34 70 46C70 56 64 63 57 66' +
     'L63 75H70Q77 75 77 82V89H19V82Q19 75 26 75H33L39 66' +
     'C32 63 26 56 26 46C26 34 36 24 46 16Z',
  n: 'M36 27L42 13Q44 10 47 13L56 20C68 20 76 31 76 44' +
     'C76 55 72 65 66 75H73Q80 75 80 82V89H16V82Q16 75 23 75H27' +
     'C28 62 37 54 47 48L38 50L30 57Q26 61 21 58L15 54Q11 51 14 46' +
     'L26 32Q30 28 36 27Z',
  p: 'M48 27C59 27 67 35 67 46C67 53 63 59 57 63' +
     'L62 74H65Q73 74 73 82V89H23V82Q23 74 31 74H34L39 63' +
     'C33 59 29 53 29 46C29 35 37 27 48 27Z',
};

function stroke(context, path, color, width) {
  context.strokeStyle = color;
  context.lineWidth = width;
  context.stroke(new Path2D(path));
}

function dot(context, x, y, radius, color, edge) {
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fillStyle = color;
  context.fill();
  if (edge) {
    context.strokeStyle = edge;
    context.lineWidth = 1.9;
    context.stroke();
  }
}

export function drawPiece(canvas, color, type) {
  const context = canvas.getContext('2d');
  const palette = colors[color];
  const body = new Path2D(silhouettes[type]);
  context.save();
  context.setTransform(canvas.width / 96, 0, 0, canvas.height / 96, 0, 0);
  context.clearRect(0, 0, 96, 96);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.fillStyle = palette.fill;
  context.fill(body);
  context.lineWidth = 2.7;
  context.strokeStyle = palette.edge;
  context.stroke(body);

  const baseLeft = type === 'p' ? 30 : 25;
  stroke(context, 'M' + baseLeft + ' 82.5H' + (96 - baseLeft), palette.accent, 4);

  switch (type) {
    case 'k':
      stroke(context, 'M34 55Q48 61 62 55', palette.accent, 4);
      break;
    case 'q':
      dot(context, 23, 29, 5.4, palette.fill, palette.edge);
      dot(context, 48, 17, 5.4, palette.fill, palette.edge);
      dot(context, 73, 29, 5.4, palette.fill, palette.edge);
      stroke(context, 'M34 55H62', palette.accent, 4);
      break;
    case 'r':
      stroke(context, 'M29 44H67', palette.accent, 4);
      break;
    case 'b':
      stroke(context, 'M58 30L46 43', palette.detail, 3.7);
      stroke(context, 'M35 55Q48 62 61 55', palette.accent, 4);
      break;
    case 'n':
      stroke(context, 'M59 27C72 38 68 58 59 70', palette.accent, 5);
      dot(context, 43, 36, 3, palette.detail);
      dot(context, 22, 49, 1.9, palette.detail);
      break;
    case 'p':
      stroke(context, 'M41 64H55', palette.accent, 3.8);
      break;
  }
  context.restore();
}
