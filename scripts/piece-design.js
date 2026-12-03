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
  q: 'M18 29Q16 26 18 24Q21 22 23 25L31 37L33 21Q33 17 36 17Q39 17 40 21' +
     'L44 34L45 17Q45 13 48 13Q51 13 51 17L52 34L56 21Q57 17 60 17Q63 17 63 21' +
     'L65 37L73 25Q75 22 78 24Q80 26 78 29L68 48Q66 55 59 58' +
     'Q62 59 62 63Q62 66 58 67H55C56 72 61 75 67 76Q73 77 73 82V87' +
     'Q73 89 71 89H25Q23 89 23 87V82Q23 77 29 76C35 75 40 72 41 67H38' +
     'Q34 66 34 63Q34 59 37 58Q30 55 28 48Z',
  r: 'M23 36Q23 33 26 33H34V40H43V33H53V40H62V33H70Q73 33 73 36V48' +
     'Q73 53 68 55L65 57C65 67 66 71 69 76Q75 77 75 82V87Q75 89 72 89' +
     'H24Q21 89 21 87V82Q21 77 27 76C30 71 31 67 31 57L28 55Q23 53 23 48Z',
  b: 'M44 22Q48 19 52 22C57 26 61 29 64 33L54 39Q51 41 53 44' +
     'Q55 47 58 45L68 39C74 47 70 55 61 58C59 59 57 59 55 60V62' +
     'H58Q61 62 61 65Q61 68 58 68H55Q57 73 64 77H67Q72 78 72 83V87' +
     'Q72 89 70 89H26Q24 89 24 87V83Q24 78 29 77H32Q39 73 41 68H38' +
     'Q35 68 35 65Q35 62 38 62H41V60C30 59 24 54 25 46C26 38 35 29 44 22Z',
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
  } else if (type === 'b') {
    drawMark(context, 'M42 35V48M37 40.5H47', palette.detail, 3.6);
  } else if (type === 'n') {
    context.beginPath();
    context.arc(40, 42, 2.3, 0, 2 * Math.PI);
    context.fillStyle = palette.detail;
    context.fill();
  }
  context.restore();
}
