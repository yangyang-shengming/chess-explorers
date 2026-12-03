// Original Staunton-inspired outlines on a 96-unit canvas.
const colors = {
  w: { fill: '#fff9ed', edge: '#756551', detail: '#856747' },
  b: { fill: '#20293a', edge: '#111928', detail: '#718099' },
};

const silhouettes = {
  k: 'M46 8H50Q53 8 53 11V15H58Q61 15 61 18V20Q61 23 58 23H53V28' +
     'C61 24 71 25 74 32C79 42 69 50 61 54V58Q65 59 65 63Q65 66 61 67' +
     'H58C60 72 65 75 70 76Q76 77 76 82V87Q76 89 73 89H23Q20 89 20 87V82' +
     'Q20 77 26 76C31 75 36 72 38 67H35Q31 66 31 63Q31 59 35 58V54' +
     'C27 50 17 42 22 32C25 25 35 24 43 28V23H38Q35 23 35 20V18' +
     'Q35 15 38 15H43V11Q43 8 46 8Z',
  q: 'M18 28C14 26 16 20 20 19C25 18 28 22 27 26Q30 31 35 30L34 23' +
     'C30 21 32 15 36 15C40 15 43 19 41 23Q43 28 46 27V21' +
     'C42 18 44 11 48 11C52 11 54 18 50 21V27Q53 28 55 23' +
     'C53 19 56 15 60 15C64 15 66 21 62 23L61 30Q66 31 69 26' +
     'C68 22 71 18 76 19C80 20 82 26 78 28L68 45Q64 51 59 54' +
     'V58Q63 59 63 63Q63 67 59 67H55C56 72 61 75 67 76Q73 77 73 82V87' +
     'Q73 89 71 89H25Q23 89 23 87V82Q23 77 29 76C35 75 40 72 41 67H37' +
     'Q33 67 33 63Q33 59 37 58V54Q32 51 28 45Z',
  r: 'M24 28Q24 24 28 24H34V32H43V24H53V32H62V24H68Q72 24 72 28V43' +
     'Q72 48 68 51L64 53C64 63 66 71 69 76Q74 77 74 82V87Q74 89 72 89' +
     'H24Q22 89 22 87V82Q22 77 27 76C30 71 32 63 32 53L28 51Q24 48 24 43Z',
  b: 'M44 27C39 24 41 17 46 16C51 14 56 18 55 23Q55 26 52 27' +
     'C57 30 65 36 68 45C72 55 65 61 55 62Q61 62 61 66Q61 69 58 69' +
     'H55Q57 75 64 77H67Q72 78 72 83V87Q72 89 70 89H26Q24 89 24 87V83' +
     'Q24 78 29 77H32Q39 75 41 69H38Q35 69 35 66Q35 62 41 62' +
     'C31 61 24 55 28 45C31 36 39 30 44 27Z',
  n: 'M34 36L39 26Q41 23 44 26L51 30C61 29 72 36 75 46' +
     'C79 58 72 68 66 76H69Q75 77 75 82V87Q75 89 72 89H24Q21 89 21 87V82' +
     'Q21 77 27 76H32C34 67 42 62 51 53L39 55L32 61Q29 64 25 62L18 58' +
     'Q14 56 17 52L27 41Q30 38 34 36Z',
  p: 'M44 54H52L54 62H57Q61 62 61 66Q61 69 58 70H55Q57 75 63 77H65' +
     'Q71 78 71 83V87Q71 89 69 89H27Q25 89 25 87V83Q25 78 31 77H33' +
     'Q39 75 41 70H38Q35 69 35 66Q35 62 39 62H42Z',
};

function fillOutline(context, shape, palette) {
  const outline = new Path2D(shape);
  context.fillStyle = palette.fill;
  context.fill(outline);
  context.strokeStyle = palette.edge;
  context.lineWidth = 2.7;
  context.stroke(outline);
}

function drawMark(context, shape, color, width) {
  context.strokeStyle = color;
  context.lineWidth = width;
  context.stroke(new Path2D(shape));
}

export function drawPiece(canvas, color, type) {
  const context = canvas.getContext('2d');
  const palette = colors[color];
  context.save();
  context.setTransform(canvas.width / 96, 0, 0, canvas.height / 96, 0, 0);
  context.clearRect(0, 0, 96, 96);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  fillOutline(context, silhouettes[type], palette);

  if (type === 'p') {
    fillOutline(context, 'M48 34A12.5 12.5 0 1 1 48 59A12.5 12.5 0 1 1 48 34Z', palette);
  } else if (type === 'q') {
    drawMark(context, 'M35 46H61', palette.detail, 2.9);
  } else if (type === 'b') {
    drawMark(context, 'M48 36V51M42 42H54', palette.detail, 3.7);
    drawMark(context, 'M37 57H59', palette.detail, 2.5);
  } else if (type === 'r') {
    drawMark(context, 'M31 44H65', palette.detail, 2.8);
  } else if (type === 'n') {
    context.beginPath();
    context.arc(40, 42, 2.3, 0, 2 * Math.PI);
    context.fillStyle = palette.detail;
    context.fill();
  }
  context.restore();
}
