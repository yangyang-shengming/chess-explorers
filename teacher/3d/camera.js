const files = 'abcdefgh';
export function point(square) {
  return {x:files.indexOf(square[0])-3.5, z:4.5-Number(square[1])};
}
export function squareAt(x, z) {
  if (x < -4 || x >= 4 || z < -4 || z >= 4) return null;
  return files[Math.floor(x+4)] + (8 - Math.floor(z+4));
}
export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
export const home = () => ({angle:-.48, elevation:.57, zoom:1});

// Fit the rim and the tops of the tallest pieces, even on a narrow projector.
// Uniform zoom is applied after fitting so rotating never clips the corners at 1×.
export function panorama({angle, elevation, zoom}, area, width, height) {
  const sx = Math.sin(angle), cx = Math.cos(angle);
  const sy = Math.sin(elevation), cy = Math.cos(elevation);
  const fov = 32, lens = height / (2*Math.tan(fov * Math.PI / 360));
  const corners = [];
  for (const signX of [-1, 1]) for (const signZ of [-1, 1]) {
    for (const [size, y] of [[4.42,-.4],[4.42,0],[3.75,1.52]]) {
      const x = size*signX, z = size*signZ, forward = sx*x + cx*z;
      corners.push({x:cx*x - sx*z, y:cy*y - sy*forward, depth:cy*forward + sy*y});
    }
  }
  function bounds(d) {
    const xs = corners.map(p => p.x * lens / (d-p.depth));
    const ys = corners.map(p => p.y * lens / (d-p.depth));
    return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  }
  let near = 7, far = Math.max(200, lens * 16 / Math.max(1,Math.min(area.width,area.height)));
  for (let i=0; i<15; i++) {
    const d = (near+far)/2, [l,r,b,t] = bounds(d);
    if (r-l > area.width || t-b > area.height) near = d; else far = d;
  }
  const [l,r,b,t] = bounds(far);
  const d = far / zoom;
  return {
    position:[sx*cy*d, sy*d, cx*cy*d], look:[0,0,0], fov,
    offsetX:width/2 - area.left - area.width/2 + (l+r)/2,
    offsetY:height/2 - area.top - area.height/2 - (t+b)/2,
  };
}

export function walkHome(chess, selected, lookout) {
  const square = selected || lookout?.[0] || 'e3';
  const {x,z} = point(square);
  let bearing = Math.atan2(-x,z);
  let pitch=-.12, shift=0;
  if (!selected) {
    if (lookout) {
      const target = point(lookout[1]);
      bearing = Math.atan2(target.x-x,z-target.z);
      pitch = chess.get(lookout[1]) ? -.08 : -.25;
    } else if (chess.get('e1') && chess.get('d1')) {
      // Lean into the gap between the pawns to frame the white royal pair.
      shift=-.32;
      bearing=Math.atan2(-x-shift,z-3.5);
      pitch=.025;
    } else {
      const near=chess.board().flat().filter(p=>p && p.square!==square)
        .map(p=>point(p.square)).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
      bearing=Math.atan2(near.x-x,z-near.z);
    }
  }
  return {square,bearing,pitch,shift};
}

export function eye({square,bearing,pitch,shift=0}, aspect) {
  const p = point(square), x=p.x+shift, z=p.z, y=.69;
  return {
    position:[x,y,z],look:[x+Math.sin(bearing), y+Math.tan(pitch), z-Math.cos(bearing)],
    fov:clamp(68/Math.min(1,aspect), 68, 94),offsetX:0,offsetY:0,
  };
}

export function step(walker, direction) {
  const {x,z} = point(walker.square);
  const heading = Math.round(walker.bearing/(Math.PI/2)) * Math.PI/2 + direction * Math.PI/2;
  return squareAt(x+Math.sin(heading), z-Math.cos(heading)) ?? walker.square;
}
