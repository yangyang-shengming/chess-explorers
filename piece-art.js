const folder = new URL('./assets/pieces/', import.meta.url);

export function pieceArt(color, type) {
  const redrawn = type === 'r' || type === 'b' || type === 'q';
  return folder.href + color + type + (redrawn ? '.png?v=4' : '.png?v=3');
}
