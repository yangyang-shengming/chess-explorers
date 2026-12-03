const folder = new URL('./assets/pieces/', import.meta.url);

export function pieceArt(color, type) {
  return folder.href + color + type + '.png?v=3';
}
