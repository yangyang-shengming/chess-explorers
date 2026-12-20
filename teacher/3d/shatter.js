const tau = 2 * Math.PI;
const clamp = x => Math.max(0, Math.min(1, x));
function smooth(x) {
  x = clamp(x);
  return x * x * (3 - 2 * x);
}

// Each cell cuts across both the turned body and its metal inlay. The cuts
// follow the original triangles, so the intact silhouette is exact at t=0.
function fracture(T, layers) {
  // On the walking sentinel the helmet and plume sit above the base mesh.
  const bounds = new T.Box3();
  const height = Math.max(...layers.map(layer=>bounds.setFromBufferAttribute(layer.geometry.attributes.position).max.y));
  const cells = [];
  const rows = Math.ceil(height / .3) + 1;
  for (let row = 0; row < rows; row++) {
    const n = row === 0 ? 7 : row === rows - 1 ? 5 : 4;
    const r = row === 0 ? .196 : .118;
    for (let j = 0; j < n; j++) {
      const angle = tau * j / n + row * 1.03;
      const y = .105 + (height - .20) * row / (rows - 1) + .036 * Math.sin(angle * 2.3);
      cells.push({ x: r * Math.cos(angle), y, z: r * Math.sin(angle) });
    }
  }

  const points = [], normals = [], colors = [], indices = [], palettes = [];
  const geometry = new T.BufferGeometry();
  function slice(source, layer) {
    const {position: p, normal, color} = source.attributes;
    const index = source.index?.array;
    const start = colors.length;
    // Armour, capes and jewels are thin shells on the solid piece. Cut
    // these across the same cells without adding solid interior wedges.
    const solid = layer < 2;
    // A lathe seam or a bevel can have two normals at the same point. Weld
    // only for boundary detection, preserving the sculpture's shading.
    const weld = new Map(), ids = new Uint32Array(p.count);
    for (let i = 0; solid && i < p.count; i++) {
      const key = Math.round(p.getX(i) * 10000) * 4294967296 +
        Math.round(p.getY(i) * 10000) * 65536 + Math.round(p.getZ(i) * 10000);
      if (!weld.has(key)) weld.set(key, i);
      ids[i] = weld.get(key);
    }
    const faces = cells.map(() => []);
    for (let i = 0; i < (index?.length ?? p.count); i += 3) {
      const a = index ? index[i] : i, b = index ? index[i+1] : i+1, c = index ? index[i+2] : i+2;
      if (solid && (ids[a] === ids[b] || ids[b] === ids[c] || ids[c] === ids[a])) continue;
      const x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3;
      const y = (p.getY(a) + p.getY(b) + p.getY(c)) / 3;
      const z = (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3;
      let best = Infinity, cut = 0;
      for (let j = 0; j < cells.length; j++) {
        const o = cells[j];
        const d = (x-o.x)**2 + (y-o.y)**2 + (z-o.z)**2;
        if (d < best) { best = d; cut = j; }
      }
      faces[cut].push(a, b, c);
    }
    const a = new T.Vector3(), b = new T.Vector3(), face = new T.Vector3();
    cells.forEach((cell, j) => {
      const triangles = faces[j], first = points.length / 3;
      const vertices = new Map(), edges = new Map();
      function edge(x, y) {
        if (!edges.delete(y * p.count + x)) edges.set(x * p.count + y, true);
      }
      for (let i = 0; i < triangles.length; i++) {
        const k = triangles[i];
        if (!vertices.has(k)) {
          vertices.set(k, points.length / 3);
          points.push(p.getX(k)-cell.x, p.getY(k)-cell.y, p.getZ(k)-cell.z);
          normals.push(normal.getX(k), normal.getY(k), normal.getZ(k));
          if (color) colors.push(color.getX(k), color.getY(k), color.getZ(k));
          else colors.push(1, 1, 1);
        }
        indices.push(vertices.get(k));
        if (solid) edge(ids[k], ids[triangles[i % 3 === 2 ? i-2 : i+1]]);
      }
      // Close every exposed edge with a flat triangular facet leading to an
      // interior point. Keep the brass shallow so it hugs the broken wood.
      const inset = layer === 0 ? .68 : .10;
      const core = new T.Vector3(-cell.x * inset, 0, -cell.z * inset);
      for (const key of edges.keys()) {
        const x = Math.floor(key / p.count), y = key % p.count;
        a.set(p.getX(y)-cell.x, p.getY(y)-cell.y, p.getZ(y)-cell.z);
        b.set(p.getX(x)-cell.x, p.getY(x)-cell.y, p.getZ(x)-cell.z);
        const k = points.length / 3;
        points.push(a.x,a.y,a.z, b.x,b.y,b.z, core.x,core.y,core.z);
        face.crossVectors(b.sub(a), a.sub(core)).negate().normalize();
        for (let n = 0; n < 3; n++) {
          normals.push(face.x, face.y, face.z);
          colors.push(.69, .57, .47);
        }
        indices.push(k, k+1, k+2);
      }
      if (points.length > first * 3) cell.spans.push([first * 3, points.length]);
    });
    palettes.push({ layer, start, end: colors.length });
  }
  for (const cell of cells) cell.spans = [];
  // Batch the six enchanted finishes into the same two draws as the classic set.
  for (const metal of [false,true]) {
    const start = indices.length;
    layers.forEach((node,i) => {
      const polished = i === 1 || node.name === 'gold' || node.name === 'gem';
      if (polished === metal) slice(node.geometry, i);
    });
    if (indices.length > start) geometry.addGroup(start, indices.length - start, Number(metal));
  }
  for (const key of ['position','normal']) {
    geometry.setAttribute(key, new T.BufferAttribute(new Float32Array(points.length), 3).setUsage(T.DynamicDrawUsage));
  }
  geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(colors.length), 3));
  geometry.setIndex(indices);
  return { geometry, height, cells, palettes, shades: new Float32Array(colors),
    points: new Float32Array(points), normals: new Float32Array(normals) };
}

const gravity = 15;
function launch(T, cell, victim, dx, dz) {
  const origin = new T.Vector3(cell.x, cell.y, cell.z).multiply(victim.scale).applyQuaternion(victim.quaternion);
  const angle = Math.atan2(origin.z, origin.x) + (Math.random() - .5) * .89;
  const speed = 1.77 + Math.random() * 1.59;
  const vy = 2.1 + Math.random() * 2.63;
  const floor = Math.min(origin.y, .105);
  const impact = Math.sqrt(vy * vy + 2 * gravity * (origin.y - floor));
  const land = (vy + impact) / gravity;
  return {
    cell, origin, center: new T.Vector3(), floor, land, vy,
    vx: speed * Math.cos(angle) + dx * 1.13,
    vz: speed * Math.sin(angle) + dz * 1.13,
    bounce: impact * (.24 + .13 * Math.random()),
    axis: new T.Vector3().randomDirection(), spin: (5 + Math.random() * 11),
    melt: .67 + Math.random() * .23,
  };
}

// Evaluate the full trajectory at absolute time. No frame-rate-dependent
// integration, even when an older projector skips part of the impact.
function flight(part, t, at) {
  const {origin, center, vy, vx, vz, floor, land, bounce} = part;
  let travel = t, h = origin.y + t * (vy - gravity * .5 * t);
  const after = t - land;
  if (after > 0) {
    const hop = 2 * bounce / gravity;
    const next = Math.max(0, after - hop);
    if (Math.max(Math.abs(at.x + origin.x + vx * land), Math.abs(at.z + origin.z + vz * land)) < 4.36) {
      travel = land + Math.min(after, hop) * .51 + Math.min(next, .15) * .19;
      h = floor + (after < hop ? after * (bounce - gravity * .5 * after) :
        Math.max(0, next * (bounce * .26 - gravity * .5 * next)));
      const edge = Math.max(Math.abs(at.x + origin.x + vx * travel), Math.abs(at.z + origin.z + vz * travel));
      if (edge > 4.36) h -= 4 * (edge-4.36);
    }
  }
  center.set(origin.x + vx * travel, h, origin.z + vz * travel);
  return travel;
}

// One instanced ribbon system for the white-hot flare, darting sparks,
// four-point glints and fine dust. Orient the tails in camera space.
function sparkField(T) {
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0], 3));
  geometry.setIndex([0,1,2, 0,2,3]);
  for (const key of ['head','tail','tint']) {
    geometry.setAttribute(key, new T.InstancedBufferAttribute(new Float32Array(256 * 4), 4).setUsage(T.DynamicDrawUsage));
  }
  const shader = new T.ShaderMaterial({
    // Partially additive: warm sparks retain their colour on an ivory square.
    transparent: true, depthWrite: false, blending: T.CustomBlending,
    blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `
      attribute vec4 head, tail, tint;
      varying vec2 p;
      varying vec4 ink;
      varying float kind;
      void main() {
        p = position.xy;
        kind = tail.w;
        ink = tint;
        if (kind < -.5) {
          vec3 floorPoint = head.xyz + head.w * vec3(p.x,0.,-p.y);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(floorPoint,1.);
          return;
        }
        vec4 h = modelViewMatrix * vec4(head.xyz, 1.);
        vec2 d = h.xy - (modelViewMatrix * vec4(tail.xyz, 1.)).xy;
        vec2 along = length(d) > .001 ? normalize(d) : vec2(0.,1.);
        h.xy += .5 * (p.y - 1.) * d + head.w * (along * p.y + vec2(along.y,-along.x) * p.x);
        if (kind > 2.5) h.z += .46;
        gl_Position = projectionMatrix * h;
      }`,
    fragmentShader: `
      varying vec2 p;
      varying vec4 ink;
      varying float kind;
      void main() {
        float d = length(p);
        float light = 1. - smoothstep(.12, 1., d);
        if (kind > 1.5) {
          float rays = pow(max(0., 1.-min(abs(p.x),abs(p.y))), 24.) * max(0.,1.-d);
          light = light * .32 + rays + 1.3 * exp(-23. * d*d);
          if (kind > 2.5) light += .45 * exp(-6. * d*d);
        } else if (kind > .5) {
          float t = p.y * .5 + .5;
          light = t * (1.-smoothstep(.67,1.,p.y)) * exp(-4. * p.x*p.x / (.12+t));
        }
        float alpha = ink.a * light;
        gl_FragColor = vec4(ink.rgb * alpha, (kind < -.5 ? 1. : .46) * alpha);
      }`,
  });
  const mesh = new T.Mesh(geometry, shader);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  const {head, tail, tint} = geometry.attributes;
  let count = 0;
  function emit(kind, x,y,z, size, alpha, color, u=x,v=y,w=z) {
    if (alpha <= 0 || size <= 0 || y < .005) return;
    head.setXYZW(count, x,y,z, size);
    tail.setXYZW(count, u,v,w, kind);
    tint.setXYZW(count++, ...color, alpha);
  }
  function finish() {
    geometry.instanceCount = count;
    head.needsUpdate = tail.needsUpdate = tint.needsUpdate = true;
    count = 0;
  }
  return { mesh, emit, finish };
}

function shockwave(T) {
  const ring = new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2), new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { strength: {value: 1} },
    vertexShader: `
      varying vec2 p;
      void main() {
        p = uv * 2. - 1.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float strength;
      varying vec2 p;
      void main() {
        float r = length(p);
        float a = atan(p.y, p.x);
        float d = abs(r - .82);
        float mainRing = 1. - smoothstep(.006,.024, d);
        float orbit = (1. - smoothstep(.001,.013,abs(r - .68))) * smoothstep(-.65,.3,cos(a * 8.));
        float stars = 1. - smoothstep(.85,1.1, abs(sin(4.*a))*4. + d * 7.);
        float glow = .5 * exp(-d * 13.);
        vec3 gold = mix(vec3(1.,.48,.08),vec3(1.,.96,.68),mainRing + stars);
        vec3 color = mix(gold, vec3(.32,.91,1.), orbit);
        gl_FragColor = vec4(color, strength * clamp(mainRing + orbit + stars + glow, 0., 1.));
      }`,
  }));
  ring.position.y = .027;
  ring.renderOrder = 5;
  return ring;
}

const honey = [1,.48,.08], sunlight = [1,.84,.41], frost = [.26,.84,1], shadow = [.025,.035,.085];
function shower(dx, dz) {
  return Array.from({length: 144}, (_, i) => {
    const angle = Math.random() * tau;
    const dust = i >= 74;
    const speed = dust ? .5 + Math.random() * 1.88 : 3 + Math.random() * 6.4;
    return {
      kind: dust ? 0 : i < 52 ? 1 : 2, color: i % 6 === 0 ? frost : i % 3 ? honey : sunlight,
      delay: Math.random() * (dust ? .26 : .055), life: dust ? .57 + Math.random() * .44 : .34 + Math.random() * .41,
      vx: Math.cos(angle) * speed + .72 * dx, vz: Math.sin(angle) * speed + .72 * dz,
      vy: dust ? Math.random() * 2.28 : -1.4 + Math.random() * 8.0,
      size: (.64 + Math.random() * .66) * (dust ? .034 : i < 52 ? .048 : .132),
    };
  });
}

export function createShatter(THREE) {
  const T = THREE, group = new T.Group();
  const cache = new WeakMap();
  const solids = [0,1].map(metal => new T.MeshStandardMaterial({
    vertexColors: true, transparent: true, side: T.DoubleSide, forceSinglePass: true,
    metalness: metal ? .44 : .04, roughness: metal ? .29 : .34,
  }));
  const shards = new T.Mesh(new T.BufferGeometry(), solids);
  shards.frustumCulled = false;
  shards.renderOrder = 3;
  const sparks = sparkField(T), ring = shockwave(T);
  group.name = 'Celestial capture';
  group.add(shards, ring, sparks.mesh);
  group.visible = false;
  const attitude = new T.Quaternion(), rotation = new T.Quaternion(), matrix = new T.Matrix4();
  const scale = new T.Vector3();
  let shape, parts, flecks;

  function burst(victim, dx, dz) {
    const layers = victim.children;
    const key = (layers[2] || layers[0]).geometry;
    shape = cache.get(key);
    if (!shape) {
      shape = fracture(T, layers);
      cache.set(key, shape);
    }
    shards.geometry = shape.geometry;
    // The models share geometry across teams. Reapply the captured team's
    // palette only on impact, without modifying the live piece's materials.
    const tint = shape.geometry.attributes.color;
    for (const {layer, start, end} of shape.palettes) {
      const {color, emissive} = layers[layer].material;
      const r = color.r + (emissive?.r || 0), g = color.g + (emissive?.g || 0), b = color.b + (emissive?.b || 0);
      for (let i = start; i < end; i += 3) {
        tint.array[i] = shape.shades[i] * r;
        tint.array[i+1] = shape.shades[i+1] * g;
        tint.array[i+2] = shape.shades[i+2] * b;
      }
    }
    tint.needsUpdate = true;
    attitude.copy(victim.quaternion);
    scale.copy(victim.scale);
    group.position.copy(victim.position);
    parts = shape.cells.map(cell => launch(T, cell, victim, dx, dz));
    flecks = shower(dx, dz);
    group.visible = true;
    update(0);
  }

  function update(seconds) {
    if (!group.visible) return;
    // Fit the flight, rebound and fading embers inside the impact shot.
    if (seconds >= .88) return clear();
    const t = Math.max(0,seconds) * 1.35 / .88;
    const {points, normals, geometry, height} = shape;
    const {position, normal} = geometry.attributes;
    const pos = position.array, norm = normal.array;
    for (const part of parts) {
      const {cell, center, axis, spin, melt} = part;
      const time = flight(part, t, group.position);
      rotation.setFromAxisAngle(axis, spin * time).multiply(attitude);
      const m = matrix.makeRotationFromQuaternion(rotation).elements;
      const size = 1 - smooth((t - melt) / .29);
      let bottom = Infinity;
      for (const [start,end] of cell.spans) {
        for (let i = start; i < end; i += 3) {
          const x = points[i] * scale.x, y = points[i+1] * scale.y, z = points[i+2] * scale.z;
          pos[i] = center.x + size * (m[0]*x + m[4]*y + m[8]*z);
          pos[i+1] = center.y + size * (m[1]*x + m[5]*y + m[9]*z);
          pos[i+2] = center.z + size * (m[2]*x + m[6]*y + m[10]*z);
          bottom = Math.min(bottom, pos[i+1]);
          const nx = normals[i], ny = normals[i+1], nz = normals[i+2];
          norm[i] = m[0]*nx + m[4]*ny + m[8]*nz;
          norm[i+1] = m[1]*nx + m[5]*ny + m[9]*nz;
          norm[i+2] = m[2]*nx + m[6]*ny + m[10]*nz;
        }
      }
      // Use the lowest rotated vertex for contact, including thin crown tips.
      if (Math.max(Math.abs(group.position.x + center.x), Math.abs(group.position.z + center.z)) < 4.36) {
        const contact = bottom < 0 ? 1 : 1 - smooth((center.y - part.floor) / .10);
        if (contact && Number.isFinite(bottom)) {
          for (const [start,end] of cell.spans) {
            for (let i = start+1; i < end; i += 3) pos[i] -= contact * bottom;
          }
        }
        sparks.emit(-1, center.x, .012, center.z, .23 * size + .12 * center.y,
          .44 * size * smooth(t / .2) / (1 + 4 * center.y), shadow);
      }
      const age = t - melt;
      if (age > 0 && age < .45 && center.y > 0) {
        const light = Math.sin(age / .45 * Math.PI);
        sparks.emit(2, center.x + axis.x * age * .6, center.y + age, center.z + axis.z * age,
          .117 * light, light, sunlight);
        sparks.emit(0, center.x - axis.z * age, center.y + age * 1.54, center.z + axis.x * age,
          .04 * light, light, honey);
      }
    }
    position.needsUpdate = normal.needsUpdate = true;
    shards.visible = t < 1.18;
    for (const mat of solids) {
      mat.emissive.setRGB(1,.35,.046);
      mat.emissiveIntensity = .43 * (1 - smooth(t / .135)) + smooth((t - .75) / .42);
      mat.opacity = 1 - smooth((t - .86) / .32);
    }
    const wave = clamp(t / .54);
    ring.visible = wave < 1;
    ring.material.uniforms.strength.value = 1 - smooth(wave);
    ring.scale.setScalar(.19 + 1.77 * (1 - (1-wave)**3));
    ring.rotation.y = t * 1.46;
    const h = height * .51;
    sparks.emit(3,0,h,0, .87 + .48 * smooth(t / .22), 1 - smooth(t / .255), sunlight);
    // The flash breaks into long, narrow rays before the falling debris.
    for (let i=0; i<12 && t<.21; i++) {
      const a=tau*i/12, radius=(.16+t*5)*(i%2 ? .7 : 1);
      const x=radius*Math.cos(a), y=h+radius*Math.sin(a), z=radius*.46*Math.sin(3*a);
      sparks.emit(1,x,y,z,.065,1-smooth(t/.21),i%3 ? honey : frost,x*.16,h,z*.16);
    }
    for (const spark of flecks) {
      const {kind, delay, life, size, vx, vy, vz, color} = spark;
      const a = t - delay;
      if (a < 0 || a > life) continue;
      const before = Math.max(0, a - .109);
      const drag = kind ? 1.15 : .54;
      const travel = a / (1 + a * drag), tail = kind === 1 ? before / (1 + before * drag) : travel;
      const gravity = kind ? 5.9 : 1.1;
      const y = h + a * (vy - gravity * a);
      const opacity = 1 - smooth((a/life - .4) / .6);
      sparks.emit(kind, vx*travel, y, vz*travel, size, opacity, color,
        vx*tail, kind === 1 ? h + before * (vy - gravity * before) : y, vz*tail);
    }
    sparks.finish();
  }

  function clear() {
    group.visible = false;
    shape = parts = flecks = null;
  }
  return {group, burst, update, clear};
}
