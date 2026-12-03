const folder = new URL('./assets/pieces/', import.meta.url);

export function pieceArt(color, type) {
  const updated = type === 'b' || type === 'q';
  return folder.href + color + type + (updated ? '.png?v=2' : '.png');
}
