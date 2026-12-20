// One world unit per square. White sits at +Z. All stone faces lie at Y = 0.
export function createBoard(THREE) {
  const board = new THREE.Group();
  board.name = 'Chessboard';

  function add(name, surfaces, material) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(surfaces.positions, 3));
    if (surfaces.colors.length) geometry.setAttribute('color', new THREE.Float32BufferAttribute(surfaces.colors, 3));
    if (surfaces.uv.length) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(surfaces.uv, 2));
    geometry.setIndex(surfaces.indices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.receiveShadow = true;
    board.add(mesh);
  }

  const { lacquer, brass } = frame(THREE);
  add('Midnight lacquer', lacquer, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.47, metalness: 0.08,
  }));
  add('Gilt moulding', brass, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.29, metalness: 0.32, emissive: 0x311906,
  }));
  add('Inlaid stone', squares(THREE), new THREE.MeshStandardMaterial({
    map: stoneTexture(THREE), vertexColors: true, roughness: 0.82,
  }));
  const labels = coordinates(THREE);
  add('Files, ranks and compass roses', labels.faces, new THREE.MeshBasicMaterial({
    map: labels.map, transparent: true, depthWrite: false, toneMapped: false,
  }));
  return board;
}

// Hard edges between facets, with all faces of each material in one draw.
class Surfaces {
  positions = [];
  colors = [];
  uv = [];
  indices = [];

  quad(points, color, uv, shade) {
    const i = this.positions.length / 3;
    this.indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
    for (const p of points) {
      this.positions.push(...p);
      if (color) {
        const light = shade ? shade(p[0], p[2]) : 1;
        this.colors.push(color.r * light, color.g * light, color.b * light);
      }
    }
    if (uv) this.uv.push(...uv);
  }
}

function squares(THREE) {
  const stone = new Surfaces();
  const ivory = new THREE.Color(0xe6d9c2);
  const blue = new THREE.Color(0x255570);
  // Let the ivory pieces stand out along the home ranks, even in full light.
  const falloff = (x, z) => 1 - 0.008 * (x*x + z*z);
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const x = col - 3.5, z = row - 3.5;
      const tile = (row + col) % 2 ? blue : ivory;
      const variation = 0.97 + 0.03 * Math.sin(row * 17 + col * 3.7);
      const color = tile.clone().multiplyScalar(variation);
      // Offset each slice through a continuous field to avoid repeating veins.
      const u = ((13 * col + 23 * row) % 47) / 64;
      const v = ((19 * col + 7 * row) % 47) / 64;
      const uv = [u,v, u,v+0.25, u+0.25,v+0.25, u+0.25,v];
      const corners = (r, y) => [[x-r,y,z-r], [x-r,y,z+r], [x+r,y,z+r], [x+r,y,z-r]];
      const face = corners(0.486, 0), base = corners(0.4975, -0.009);
      stone.quad(face, color, uv, falloff);
      const lip = color.clone().multiplyScalar(0.85);
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4;
        stone.quad([face[k], base[k], base[j], face[j]], lip, uv, falloff);
      }
    }
  }
  return stone;
}

// A small, deterministic value-noise field. Broad mineral bands bend around
// finer grains. Its narrow luminance range keeps the squares easy to read.
function stoneTexture(THREE) {
  const size = 512;
  const data = new Uint8Array(size * size * 4);
  const seeds = new Float32Array(256 * 256);
  let state = 81;
  for (let i = 0; i < seeds.length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    seeds[i] = state / 4294967296 - 0.5;
  }
  function noise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const i = (ix & 255) + ((iy & 255) << 8);
    const dx = x - ix, dy = y - iy;
    const a = dx * dx * (3 - 2 * dx), b = dy * dy * (3 - 2 * dy);
    const top = seeds[i] * (1 - a) + seeds[(i + 1) & 65535] * a;
    const bottom = seeds[(i + 256) & 65535] * (1 - a) + seeds[(i + 257) & 65535] * a;
    return top * (1 - b) + bottom * b;
  }
  for (let y = 0, i = 0; y < size; y++) {
    for (let x = 0; x < size; x++, i += 4) {
      const u = x / 60, v = y / 60;
      const clouds = noise(u, v) + 0.33 * noise(3*u, 3*v) + 0.11 * noise(10*u, 10*v);
      const grain = noise(22*u, 22*v);
      const bands = noise(u, (v + u * 0.55 + clouds + grain * 0.045) * 3);
      const vein = Math.max(0, 1 - Math.abs(bands) * 23);
      const tone = Math.min(255, 247 + clouds * 9 + bands * 5 + grain * 4 - vein * 7);
      data[i] = data[i+1] = data[i+2] = tone;
      data[i+3] = 255;
    }
  }
  const map = new THREE.DataTexture(data, size, size);
  map.colorSpace = THREE.SRGBColorSpace;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// Sweep a turned profile around a square with clipped, rounded corners.
function frame(THREE) {
  const lacquer = new Surfaces(), brass = new Surfaces();
  lacquer.quad([[-4,-0.009,-4], [-4,-0.009,4], [4,-0.009,4], [4,-0.009,-4]], new THREE.Color(0x122238));
  const ring = (r, y) => {
    const points = [];
    const radius = Math.max(0, r - 4.21);
    for (let k = 0; k < 4; k++) {
      const x = (k === 0 || k === 3 ? 1 : -1) * (r - radius);
      const z = (k < 2 ? 1 : -1) * (r - radius);
      for (let j = 0; j <= (radius ? 6 : 0); j++) {
        const angle = (k + j / 6) * Math.PI / 2;
        points.push([x + radius * Math.cos(angle), y, z + radius * Math.sin(angle)]);
      }
    }
    return points;
  };
  let previous = ring(4, -0.009);
  function band(r, y, hex, target = lacquer) {
    const next = ring(r, y);
    const color = new THREE.Color(hex);
    const count = Math.max(previous.length, next.length);
    const at = (ring, i) => ring[Math.floor(i * ring.length / count)];
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      target.quad([at(previous, i), at(previous, j), at(next, j), at(next, i)], color);
    }
    previous = next;
  }
  band(4.011, -0.003, 0x0e192d);
  band(4.020,  0,     0xa86123, brass);
  band(4.045,  0,     0xffd98a, brass);
  band(4.055, -0.006, 0xbe803a, brass);
  band(4.075, -0.006, 0x111e35);
  band(4.328, -0.006, 0x1c304c);
  band(4.340, -0.006, 0xe1a758, brass);
  band(4.364, -0.006, 0x13203c);
  band(4.379,  0,     0xefbb69, brass);
  band(4.397, -0.012, 0xffdf92, brass);
  band(4.412, -0.036, 0xcf883e, brass);
  band(4.412, -0.066, 0x9b5c28, brass);
  band(4.401, -0.085, 0x734024, brass);
  band(4.393, -0.098, 0x0e192e);
  band(4.393, -0.131, 0x213a5c);
  band(4.366, -0.156, 0x14243c);
  band(4.356, -0.166, 0x0a192b);
  band(4.356, -0.263, 0x1b304d);
  band(4.374, -0.278, 0x355071);
  band(4.389, -0.285, 0xefd183, brass);
  band(4.389, -0.314, 0xcf8736, brass);
  band(4.366, -0.326, 0x875225, brass);
  band(4.366, -0.351, 0x122139);
  band(4.316, -0.391, 0x0c172c);
  band(0,     -0.391, 0x0c172c);
  return { lacquer, brass };
}

// Share a small glyph atlas instead of a large transparent board-sized map.
function coordinates(THREE) {
  const faces = new Surfaces();
  const canvas = document.createElement('canvas');
  const cell = 128;
  canvas.width = 9 * cell;
  canvas.height = 2 * cell;
  const ctx = canvas.getContext('2d');
  const chars = 'abcdefgh12345678';
  ctx.font = 'bold 106px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  for (let i = 0; i < chars.length; i++) {
    const x = (i % 8 + 0.5) * cell, y = (Math.floor(i / 8) + 0.5) * cell;
    const m = ctx.measureText(chars[i]);
    const baseline = y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    const gold = ctx.createLinearGradient(0, y - 36, 0, y + 36);
    gold.addColorStop(0, '#fff8d5');
    gold.addColorStop(1, '#f7c46d');
    ctx.fillStyle = gold;
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#f2c27b';
    ctx.strokeText(chars[i], x, baseline);
    ctx.fillText(chars[i], x, baseline);
  }
  ctx.translate(8.5 * cell, cell / 2);
  ctx.strokeStyle = '#edbc67';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = i % 2 ? '#ffeba9' : '#daa758';
    ctx.beginPath();
    ctx.moveTo(-10, 8);
    ctx.lineTo(0, i % 2 ? 58 : 34);
    ctx.lineTo(10, 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#8bf6ff';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, 2 * Math.PI);
  ctx.fill();

  function stamp(x, z, glyph, dir) {
    const left = (glyph === 16 ? 8 : glyph % 8) / 9;
    const bottom = glyph >= 8 && glyph < 16 ? 0 : 0.5;
    const right = left + 1 / 9, top = bottom + 0.5;
    const r = (glyph === 16 ? 0.152 : 0.174) * dir, y = -0.003;
    faces.quad([[x-r,y,z-r], [x-r,y,z+r], [x+r,y,z+r], [x+r,y,z-r]], null,
      [left,top, left,bottom, right,bottom, right,top]);
  }
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      stamp(i - 3.5, dir * 4.192, i, dir);
      stamp(-dir * 4.192, 3.5 - i, i + 8, dir);
    }
    for (const side of [-1, 1]) stamp(dir * 4.192, side * 4.192, 16, dir);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return { faces, map };
}
