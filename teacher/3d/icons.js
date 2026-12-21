// Local line icons keep the projection controls available without a font service.
const icons = {
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4 2.8c-1 .4-1 1.2-1 2M12 17v.2"/>',
  magic: '<path d="m10 4 2.2 6.5L19 13l-6.8 2.3L10 22l-2.3-6.7L1 13l6.7-2.5ZM19 1v6M16 4h6"/>',
  chart: '<rect x="3" y="5" width="18" height="13" rx="2"/><path d="M12 18v4M8 22h8M7 14l4-4 3 2 3-3"/>',
  print: '<path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 13h12v8H6ZM17 10.5h1"/>',
  flag: '<path d="M5 22V3c6-4 9 4 16 0v10c-7 4-10-4-16 0"/>',
  compass: '<circle cx="12" cy="12" r="10"/><path d="m17 7-3 7-7 3 3-7Z"/>',
  play: '<path d="m6 4 13 8-13 8Z"/>',
  walk: '<path d="M5 18l5-2m-4 5 5-2M4 15C1 9 2 5 5 5c3 0 4 5 4 8zm11-1 4 1m-4 2 3 1m-4-7c0-4 2-9 5-9s4 5 1 11z"/>',
  book: '<path d="M12 6C9 4 5 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-3-1-7-1-10 1v14"/>',
  cube: '<path d="M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5m-9 5v10"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 3v18"/>',
  coverage: '<path d="M4 4l16 16M4 20 20 4M14 4h6v6M14 20h6v-6"/>',
  heat: '<g stroke="none" fill="currentColor"><path opacity=".45" d="M2 2h6v6H2zM16 9h6v6h-6zM9 16h6v6H9z"/><path opacity=".72" d="M9 2h6v6H9zM2 9h6v6H2zM16 16h6v6h-6z"/><path d="M16 2h6v6h-6zM9 9h6v6H9zM2 16h6v6H2z"/></g>',
  eye: '<path d="M2 12Q12-4 22 12 12 28 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  expand: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  shrink: '<path d="M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  center: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="1"/><path d="M12 2v4M12 18v4M2 12h4m12 0h4"/>',
  plus: '<path d="M4 12h16M12 4v16"/>',
  minus: '<path d="M4 12h16"/>',
  undo: '<path d="M8 5 3 10l5 5M3 10h12a6 6 0 0 1 0 12h-4" transform="translate(0 -1)"/>',
  restart: '<path d="M3 4v6h6M3 10a9 9 0 1 1 1 7"/>',
  arrow: '<path d="M3 12h17m-6-6 6 6-6 6"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  hint: '<path d="M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4"/>',
  drag: '<path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3"/>',
};
export function icon(name) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';
}
