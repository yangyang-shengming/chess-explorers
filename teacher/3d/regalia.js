// Accessories for the Staunton set in pieces.js. All dimensions below are
// thousandths of a square, with the front at -Z in the piece's local frame.
export function createRegalia(T) {
  const { PI, sin, cos } = Math;
  const tau = 2 * PI;
  const catalog = new Map();
  // Eye centre [height, forward depth, half-spacing, half-width, yaw].
  const gaze = {
    p: [674, 195, 93, 66, .46], n: [973, 184, 121, 49, .68],
    r: [705, 266, 114, 78, .39], b: [848, 202, 86, 57, .4],
    q: [913, 210, 88, 61, .4], k: [945, 227, 95, 66, .42],
  };
  const metal = (color, metalness, roughness, emissive = 0) =>
    new T.MeshStandardMaterial({
      color, metalness, roughness, emissive, vertexColors: true, side: T.DoubleSide,
    });
  const gilding = metal(0xffc363, .43, .29, 0x1b0a00);
  // Neutral enamel shares the metal inlay batch on both sets. Compensate
  // for the gold base here so the whites never borrow the gems' glow.
  const goldTint = gilding.color.toArray();
  const enamel = new T.Color(0xe1e7ee).toArray().map((v, i) => v / goldTint[i]);
  const catchlight = enamel.map(v => v * 2);
  const palettes = {
    w: {
      gold: gilding, plate: metal(0xffedc9, .13, .29),
      silk: metal(0x1377ab, .18, .35), gem: metal(0x87ffff, .16, .15, 0x008bbe),
    },
    b: {
      gold: gilding, plate: metal(0x293957, .22, .31),
      silk: metal(0x962957, .18, .35), gem: metal(0xff95c9, .16, .15, 0xdd1b52),
    },
  };

  // Batch by finish. The optional motion is baked into a relative morph
  // target, so instances can move independently without touching shared data.
  function batch(parts) {
    const positions = [], normals = [], shades = [], indices = [], deltas = [];
    const animated = parts.some(p => p.motion);
    const rigged = parts.some(p => p.joint);
    const joints = [], weights = [];
    for (const { geometry, shade, motion, joint } of parts) {
      const { position, normal } = geometry.attributes;
      const [red, green, blue] = Array.isArray(shade) ? shade : [shade, shade, shade];
      const start = positions.length / 3;
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
        positions.push(x / 1000, y / 1000, z / 1000);
        normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
        shades.push(red, green, blue);
        if (rigged) {
          joints.push(joint, 0, 0, 0);
          weights.push(1, 0, 0, 0);
        }
        if (animated) {
          const [dx, dy, dz] = motion ? motion(x, y, z) : [0, 0, 0];
          deltas.push(dx / 1000, dy / 1000, dz / 1000);
        }
      }
      const index = geometry.index;
      for (let i = 0; i < (index ? index.count : position.count); i++) {
        indices.push(start + (index ? index.getX(i) : i));
      }
    }
    const result = new T.BufferGeometry();
    result.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    result.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
    result.setAttribute('color', new T.Float32BufferAttribute(shades, 3));
    result.setIndex(indices);
    if (rigged) {
      result.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4));
      result.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
    }
    if (animated) {
      result.morphTargetsRelative = true;
      result.morphAttributes.position = [new T.Float32BufferAttribute(deltas, 3)];
    }
    result.computeBoundingSphere();
    return result;
  }

  const polar = (radius, y, angle) => [-radius * sin(angle), y, -radius * cos(angle)];
  function surface(cols, rows, point) {
    const positions = [], indices = [];
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= cols; j++) {
        positions.push(...point(j / cols, i / rows));
        if (!i || !j) continue;
        const a = i * (cols + 1) + j, b = a - cols - 1;
        indices.push(b - 1, b, a, b - 1, a, a - 1);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }

  function forge(type, distant) {
    const parts = { plate: [], gold: [], silk: [], gem: [] };
    let motion, joint = 0;
    function add(finish, geometry, shade = 1) {
      parts[finish].push({ geometry, shade, motion, joint });
    }
    function pipe(points, r = 7, finish = 'gold', steps = 10) {
      const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
      add(finish, new T.TubeGeometry(path, distant ? Math.ceil(steps*.6) : steps, r, distant ? 4 : 5));
    }
    function ring(r, y, width = 9, finish = 'gold') {
      add(finish, new T.TorusGeometry(r, width, distant ? 4 : 6, distant ? 20 : 32).rotateX(PI / 2).translate(0, y, 0));
    }
    function band(profile, finish = 'gold', shade = 1) {
      add(finish, new T.LatheGeometry(profile.map(p => new T.Vector2(...p)), distant ? 20 : 32), shade);
    }
    function stone(finish, center, radii, angle = 0, shade = 1) {
      add(finish, new T.OctahedronGeometry(1).scale(...radii).rotateY(angle).translate(...center), shade);
    }
    function stud(finish, center, radii, angle = 0, shade = 1) {
      const small = distant && Math.max(...radii) < 120;
      add(finish, new T.SphereGeometry(1, small ? 8 : 12, small ? 4 : 8).scale(...radii).rotateY(angle).translate(...center), shade);
    }
    // Raised star with alternating long and short points and a cut jewel.
    function star([x, y, z], size, angle = 0) {
      function point(u, v, depth) {
        return [x + u * cos(angle) - depth * sin(angle), y + v, z - u * sin(angle) - depth * cos(angle)];
      }
      const rim = Array.from({ length: 16 }, (_, i) => {
        const r = size * (i % 2 ? .31 : i % 4 ? .62 : 1);
        return point(r * sin(i * PI / 8), r * cos(i * PI / 8), 0);
      });
      const faces = rim.flatMap((v, i) => [...v, ...rim[(i + 1) % 16], ...point(0, 0, .44 * size)]);
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(faces, 3));
      g.computeVertexNormals();
      add('gold', g);
      stone('gem', point(0, 0, .36 * size), [size * .28, size * .42, size * .23], angle);
    }
    // A swept, ridged blade. The end points and the bend follow the anatomy
    // of the horse or the opposing curves of the bishop's wings.
    function blade(finish, root, tip, bend, width, face, shade = 1) {
      add(finish, surface(distant ? 6 : 8, distant ? 5 : 8, (u, t) => {
        const f = Math.pow(sin(PI * t), .69) * (1.32 - .78 * t);
        return root.map((v, i) => v + (tip[i] - v) * t + bend[i] * 4 * t * (1 - t)
          + f * (width[i] * cos(tau * u) + face[i] * sin(tau * u)));
      }), shade);
    }

    function mask() {
      const [height, depth, spacing, width, yaw] = gaze[type];
      const horse = type === 'n', tower = type === 'r';
      const angle = horse ? -.08 : .045;
      const size = width * (horse ? .49 : .39);
      for (const side of [-1, 1]) {
        const pt = (u, v, z) => [
          side * (spacing + width * u * cos(yaw) + (z - 17) * sin(yaw)),
          height + v * size + angle * width * u,
          -depth + width * u * sin(yaw) - (z - 17) * cos(yaw),
        ];
        // Fit the iris under a relaxed upper lid. Keep the pupil round,
        // even though the aperture is much wider than it is tall.
        const aperture = .89;
        const lid = x => Math.max(0, 1 - (x / aperture) ** 2) ** .58;
        const turn = -side * yaw;
        stud('plate', pt(0, 0, -19), [width * 1.32, size * 1.63, 33], turn, .022);
        add('plate', surface(distant ? 8 : 16, distant ? 2 : 4, (u, v) => {
          const f = 2 * u - 1, t = 2 * v - 1;
          return pt(1.21 * f, 1.31 * t * (1 - f * f) ** .58, 16 + 6 * (1 - f * f) * (1 - t * t));
        }), .01);
        const aim = horse ? -.04 : -.13;
        const lens = (finish, shade, offset, radius) => {
          add(finish, surface(distant ? 10 : 24, distant ? 2 : 5, (u, v) => {
            const f = 2 * u - 1;
            const x = radius ? aim + 1.14 * radius * size / width * f : aperture * f;
            const edge = lid(x);
            let low = -.86 * edge, high = .67 * edge;
            if (radius) {
              const arc = radius * Math.sqrt(1 - f * f);
              low = Math.max(low, .12 - arc);
              high = Math.min(high, .12 + arc);
            }
            const y = low + v * (high - low);
            return pt(x, y, offset + 5 * (1 - x * x - y * y));
          }), shade);
        };
        lens('gold', enamel, 23);
        lens('plate', .02, 25, 1.02);
        lens('silk', [.58, 1.24, 1.6], 27, .92);
        lens('plate', .009, 29, .60);
        // Catchlights sit on the same side of both pupils.
        const glint = size * .14;
        stud('gold', pt(aim + side * .085, .28, 34), [glint, glint, 2], turn, catchlight);
        const brow = [pt(-1.29, .85, 17), pt(-.51, 1.09, 27),
          pt(.46, 1.15, 27), pt(1.32, .99, 7)];
        pipe(brow, horse ? 7 : 9, 'gold', 12);
        pipe([pt(-1.16, -.43, 12), pt(-.38, -1.16, 18), pt(.64, -1.09, 16),
          pt(1.27, -.45, 5)], 5, 'gold', 10);
        if (!horse && type !== 'p') {
          const base = pt(-.58, -.99, 3);
          blade('plate', base, pt(-.19, -3.48, -3), pt(.31, -1.14, 9).map((n, i) => n - base[i]),
            [side * width * .84, 0, width * .26], [0, 0, 13]);
        }
      }
      if (!horse && type !== 'p') {
        const front = -depth - (tower ? 35 : 26);
        blade('gold', [0, height + 51, front], [0, height - 91, front + 16],
          [0, 0, -18], [25, 0, 0], [0, 0, 16]);
        stone('silk', [0, height + 33, front - 13], [15, 34, 16]);
      }
    }

    function sentinel() {
      // Flaring sallet, gold brow, two cheek guards and a dark visor slot.
      band([[188, 703], [207, 715], [203, 742], [186, 783], [154, 822],
        [116, 846], [62, 864], [0, 870]], 'plate');
      band([[185, 700], [215, 709], [216, 722], [206, 729], [193, 729]]);
      // Tuck the visor inside the rising cheek rims along their entire arc.
      add('plate', surface(32, 2, (u, v) => {
        const a = (u - .5) * 3.4;
        const lower = 622 + 17 * Math.abs(a);
        return polar(196 + 3 * v, lower + (710 - lower) * v, a);
      }), .008);
      for (const side of [-1, 1]) {
        add('plate', surface(10, 4, (u, v) => {
          const angle = .07 + u * 1.87, h = 499 + 85 * u;
          return polar(149 + 59 * v + 8 * sin(PI * v), h + (633 + 32 * u - h) * v, side * angle);
        }));
        pipe([[16 * side, 634, -210], [94 * side, 642, -185],
          [164 * side, 649, -130], [201 * side, 659, -49]], 7);
        stud('gold', [side * 191, 678, 12], [35, 59, 59]);
        stone('silk', [side * 220, 678, 12], [18, 45, 43]);
        stone('gem', [side * 234, 678, 12], [10, 26, 20]);
        // Shoulder lames overlap the collar, leaving the pawn's waist visible.
        stud('plate', [side * 165, 417, 0], [92, 62, 113]);
        pipe([[147 * side, 409, -108], [235 * side, 407, -72],
          [255 * side, 407, 0], [235 * side, 407, 72], [147 * side, 409, 108]], 7);
      }
      blade('gold', [0, 495, -147], [0, 750, -195], [0, 0, -39], [23, 0, 0], [0, 0, 18]);
      star([0, 744, -209], 50);
      stud('gold', [0, 396, -142], [78, 81, 43]);
      stud('silk', [0, 396, -158], [66, 69, 36]);
      star([0, 396, -194], 67);
      stud('gold', [0, 621, 174], [52, 52, 20]);
      star([0, 621, 193], 58, PI);

      // A ribbed horsehair fan sweeps back from the ridge of the helmet.
      motion = (x, y, z) => {
        const lift = Math.max(0, Math.hypot(y - 666, z) - 211);
        return [x * .18, -.42 * lift, .66 * lift];
      };
      const crest = (u, v, side) => {
        const a = 1.93 * u - .77;
        const r = 193 + v * (134 - 23 * u + 6 * cos(24 * PI * u));
        const w = 19 + 20 * v + 4 * cos(24 * PI * u);
        return [side * w, 666 + r * cos(a) + 18 * v * u, r * sin(a) + 46 * v];
      };
      for (const side of [-1, 1]) {
        add('silk', surface(distant ? 24 : 48, distant ? 2 : 3, (u, v) => crest(u, v, side)));
        add('silk', surface(3, 2, (u, v) => crest((side + 1) / 2, u, v * 2 - 1)), .8);
      }
      add('silk', surface(distant ? 24 : 48, 2, (u, v) => crest(u, 1, v * 2 - 1)), 1.33);
      motion = null;
      pipe([[0, 756, -188], [0, 835, -124], [0, 864, 0], [0, 837, 114], [0, 770, 181]], 21);
      infantry();
    }

    function infantry() {
      // Replace the pedestal with a cuirass and belt. The head and gorget
      // retain the proportions and silhouette of the original turned pawn.
      parts.body = [];
      parts.belt = [];
      stud('body', [0, 666, 0], [186, 186, 186]);
      band([[0, 213], [98, 213], [147, 228], [151, 254], [135, 286],
        [124, 310], [138, 377], [153, 409], [185, 443], [190, 461],
        [172, 481], [97, 502], [89, 520], [0, 520]], 'body');
      band([[116, 275], [144, 275], [148, 281], [148, 311],
        [139, 319], [110, 319], [116, 275]], 'belt');
      band([[149, 285], [150, 304]], 'silk');
      stone('gold', [0, 294, -146], [53, 42, 18]);
      stone('silk', [0, 294, -159], [32, 25, 14]);

      function spar(a, b, r1, r2, finish, shade) {
        const axis = new T.Vector3(...b).sub(new T.Vector3(...a));
        const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.clone().normalize());
        const g = new T.CylinderGeometry(r2, r1, axis.length(), 10);
        add(finish, g.applyQuaternion(q).translate(...a.map((n, i) => (n + b[i]) / 2)), shade);
      }
      for (const side of [-1, 1]) {
        const id = side < 0 ? 1 : 7;
        const x = side * 94;
        joint = id;
        spar([x, 265, 12], [x, 165, -52], 61, 48, 'plate', .17);
        stud('silk', [x, 220, -32], [67, 52, 63]);
        joint = id + 1;
        spar([x, 165, -52], [x, 62, 12], 65, 45, 'plate');
        stud('plate', [x, 165, -52], [65, 56, 55]);
        stone('gold', [x, 168, -99], [42, 42, 18]);
        stone('silk', [x, 168, -111], [25, 25, 11]);
        spar([x, 82, 0], [x, 69, 8], 56, 54, 'gold');
        joint = id + 2;
        stud('plate', [x, 46, -25], [73, 44, 110]);
        add('plate', new T.CylinderGeometry(1, 1, 22, 16).scale(74, 1, 111)
          .translate(x, 11, -25), .13);
        add('gold', new T.CylinderGeometry(1, 1, 8, 16).scale(74, 1, 111)
          .translate(x, 24, -25));
        stud('plate', [x, 58, 12], [57, 44, 63]);

        joint = id + 3;
        spar([side * 201, 417, 0], [side * 235, 295, 12], 56, 48, 'plate', .26);
        joint = id + 4;
        stud('plate', [235 * side, 295, 12], [59, 62, 61]);
        spar([235 * side, 295, 12], [245 * side, 283, -130], 63, 48, 'plate');
        spar([242 * side, 285, -91], [245 * side, 283, -114], 58, 54, 'gold');
        joint = id + 5;
        stud('plate', [245 * side, 283, -130], [56, 58, 51], 0, .61);
        for (let j = 0; j < 3; j++) {
          stud('plate', [side * 279, 255 + j * 26, -148], [26, 14, 30]);
        }
      }

      // The right gauntlet holds a double-edged blade, the left a domed
      // buckler. Both are modelled in bind position, including their fittings.
      joint = 6;
      spar([-245, 186, -130], [-245, 363, -130], 17, 17, 'gold');
      stone('gold', [-245, 188, -130], [31, 34, 31]);
      stone('gem', [-245, 188, -151], [17, 18, 14]);
      pipe([[-342, 372, -130], [-302, 355, -130], [-245, 363, -130],
        [-188, 355, -130], [-148, 372, -130]], 16);
      const steel = new T.CylinderGeometry(0, 1, 376, 4).scale(48, 1, 20).translate(-245, 736 - 188, -130);
      add('plate', steel, 1.38);
      stone('gold', [-245, 368, -130], [48, 66, 30]);
      stone('gem', [-245, 365, -154], [23, 33, 14]);
      blade('gem', [-245, 386, -150], [-245, 701, -132], [0, 0, 0], [9, 0, 0], [0, 0, 4]);
      joint = 12;
      stud('gold', [254, 288, -195], [138, 143, 31]);
      stud('silk', [254, 288, -207], [124, 130, 36]);
      add('gold', new T.TorusGeometry(106, 6, 5, 24).translate(254, 288, -229));
      star([254, 288, -245], 110);
      for (let j = 0; j < 8; j++) {
        const a = (j + .5) * PI / 4;
        stone('gold', [254 + 82 * cos(a), 288 + 82 * sin(a), -239], [8, 10, 8]);
      }
    }

    function fortress() {
      band([[212, 273], [225, 291], [225, 315], [212, 326]]);
      ring(313, 792, 12);
      ring(186, 881, 10);
      for (let j = 0; j < 6; j++) {
        const a = j * PI / 3;
        // Pointed windows are recessed into the gaps between buttresses.
        for (const [finish, r, width, y0, h, shade] of [
          ['gold', 214, .235, 352, 234, 1], ['plate', 217, .166, 367, 201, .014],
          ['gem', 219, .065, 392, 143, 1],
        ]) {
          add(finish, surface(6, 1, (u, v) => polar(r,
            y0 + v * (h - Math.abs(u - .5) * h * .41), a + width * (2 * u - 1))), shade);
        }
        const b = a + PI / 6;
        const base = polar(209, 432, b);
        add('plate', new T.CylinderGeometry(35, 63, 338, 6).rotateY(b).translate(...base));
        stone('gold', polar(221, 597, b), [45, 73, 45], b);
        stone('gem', polar(249, 594, b), [19, 35, 17], b);
        // The original six crenellations lie on the X axis.
        add('gold', surface(8, 2, (u, v) => polar(v === 1 ? 296 : 315,
          v === 0 ? 1018 : 1046, b + (u - .5) * .625)));
        stone('gold', polar(310, 927, b), [49, 70, 20], b);
        stone('silk', polar(324, 927, b), [29, 44, 17], b);
      }
      band([[0, 834], [175, 834], [183, 845]], 'silk', .65);
      motion = (x, y, z) => [x * .17, 204 + .17 * (y - 991), z * .17];
      stone('gem', [0, 985, 0], [103, 155, 103], PI / 4);
      ring(114, 981, 9);
      for (let j = 0; j < 4; j++) stone('gold', polar(118, 981, j * PI / 2), [21, 50, 21]);
    }

    function courser() {
      // The chamfron curves from the poll down the nasal bridge.
      blade('gold', [0, 1081, -34], [0, 831, -394], [0, 53, -13],
        [97, 0, 0], [0, 24, -17]);
      blade('silk', [0, 1087, -44], [0, 849, -384], [0, 65, -15],
        [78, 0, 0], [0, 19, -13]);
      stone('gem', [0, 1037, -232], [31, 45, 43]);
      for (const side of [-1, 1]) {
        const at = (x, y, z) => [x * side, y, z];
        pipe([at(0, 1067, -199), at(93, 1043, -139), at(144, 968, -73),
          at(155, 892, -10), at(132, 800, 76), at(70, 777, 235)], 13);
        pipe([at(0, 906, -343), at(77, 861, -320), at(108, 780, -290), at(66, 701, -254)], 13);
        pipe([at(103, 789, -299), at(123, 793, -170), at(161, 847, -55), at(142, 956, -43)], 10);
        pipe([at(104, 789, -299), at(151, 618, -195), at(195, 559, -63),
          at(172, 575, 90), at(127, 648, 193)], 8);
        stud('gold', at(149, 882, -31), [26, 75, 75]);
        stud('silk', at(165, 882, -31), [23, 60, 60]);
        star(at(190, 882, -31), 61, -side * PI / 2);
        // Overlapping flight feathers on the shoulder guards.
        motion = (x, y) => {
          const f = Math.max(0, y - 389) / 505;
          return [side * 115 * f, 44 * f, -80 * f];
        };
        for (let j = 0; j < 4; j++) {
          const root = at(175, 389 + j * 9, -44 + j * 17);
          const tip = at(210 + j * 10, 897 - j * 87, 283 + j * 18);
          const bend = at(51, 15, -87);
          blade('plate', root, tip, bend, [0, -42, 54], at(29, 0, 0), 1 - j * .085);
          blade('gold', root, tip, at(77, 15, -87), [0, -9, 11], at(9, 0, 0));
        }
        motion = null;
        stud('gold', at(181, 423, -56), [47, 101, 83]);
        stud('silk', at(198, 423, -56), [40, 84, 68]);
        star(at(237, 423, -56), 76, -side * PI / 2);
      }
    }

    function mantle(height, width, pleats) {
      // Widen the opening below the clasp. The lower hem rises at the sides
      // and trails behind the piece, where it catches the most motion.
      const drape = (u, v, lift = 0) => {
        const gap = .52 + .44 * v;
        const angle = gap + u * (tau - 2 * gap);
        const hem = 262 + 63 * cos(angle) + 14 * cos(pleats * tau * u);
        const r = width * (.73 + .36 * v - .12 * sin(v * PI))
          + (9 + 16 * v) * cos(pleats * tau * u) + 21 * sin(2 * PI * v) + lift;
        return polar(r, height + (hem - height) * v, angle);
      };
      motion = (x, y, z) => {
        const weight = Math.max(0, (height - y) / (height - 175)) ** 2;
        return [x * .145 * weight, (89 + .095 * z) * weight, 53 * weight];
      };
      const folds = pleats * (distant ? 4 : 8);
      add('silk', surface(folds, distant ? 6 : 12, drape));
      add('gold', surface(folds, 1, (u, v) => drape(u, .958 + .042 * v, 3)));
      for (const u of [0, 1]) pipe(Array.from({ length: 9 }, (_, i) => drape(u, i / 8, 2)), 10, 'gold', 15);
      for (let i = 1; i < pleats; i++) {
        const a = .92 + i / pleats * (tau - 1.84);
        stone('gold', drape(i / pleats, .88, 6), [15, 36, 13], a);
      }
      star(drape(.5, .29, 3), 98, PI);
      motion = null;
      // The high collar joins the two front panels to the turned shaft.
      const left = drape(0, 0), right = drape(1, 0);
      pipe([left, [-94, height - 36, -213], [0, height - 68, -225],
        [94, height - 36, -213], right], 12);
      for (const p of [left, right]) stud('gold', p, [26, 32, 25]);
      stud('silk', [0, height - 69, -208], [59, 64, 31]);
      star([0, height - 69, -239], 87);
    }

    function oracle() {
      mantle(737, 266, 8);
      band([[175, 872], [196, 897], [201, 919], [197, 922]]);
      stone('gem', [0, 906, -201], [23, 42, 19]);
      ring(46, 1236, 9);
      // An open aureole behind the mitre keeps the original diagonal cleft.
      add('gold', new T.TorusGeometry(224, 8, 5, 40).translate(0, 1090, 89));
      for (const s of [-1, 1]) {
        const stole = (u, t, offset = 0) => polar(134 + 41 * (1 - t) ** 3 + 91 * t ** 3 + offset,
          717 - 380 * t, s * (.25 + .4 * u));
        add('silk', surface(5, 10, stole));
        add('gold', surface(1, 10, (u, t) => stole(.74 + .13 * u, t, 2)));
        add('gold', surface(5, 1, (u, t) => stole(u, .94 + .04 * t, 2)));
        stone('gem', [s * 171, 1233, 89], [19, 38, 19]);
        motion = (x, y) => {
          const f = Math.max(0, y - 668) / 518;
          return [s * 62 * f, -32 * f, -107 * f];
        };
        for (let j = 0; j < 4; j++) {
          const root = [s * 168, 630 + 22 * j, 18];
          const tip = [s * (348 + 16 * j), 1186 - j * 99, 135];
          const bend = s * (25 + j * 17);
          blade('plate', root, tip, [bend, 0, -12], [54, -26, 0], [0, 0, 32], 1 - j * .06);
          for (const d of [-1, 1]) {
            blade('gold', root, tip, [bend, 0, -12 + 30 * d], [11, -6, 0], [0, 0, 8]);
          }
        }
        motion = null;
        stud('plate', [s * 226, 687, -9], [87, 80, 89]);
        star([s * 244, 694, -94], 60);
      }
    }

    function royal(king) {
      const y = king ? 855 : 826;
      mantle(y, king ? 334 : 311, 10);
      // Scalloped pauldrons protect the head of each pleat.
      for (let j = 0; j <= 10; j++) {
        const a = .69 + j / 10 * (tau - 1.38);
        const r = king ? 255 : 222;
        const h = y - 124 + 30 * cos(2 * a);
        const root = polar(r - 77, y + 34, a), tip = polar(r + 55, h, a);
        const width = [cos(a), 0, -sin(a)];
        blade('plate', root, tip, polar(56, 22, a), width.map(k => 80 * k), polar(30, 0, a));
        blade('gold', root, tip, polar(83, 23, a), width.map(k => 13 * k), polar(9, 0, a));
      }
      ring(king ? 203 : 186, y + 73, 12);
      if (king) {
        // Overlapping breastplates are cut in chevrons below the clasp.
        for (let j = 0; j < 4; j++) {
          const cuirass = (u, v, offset = 0) => {
            const t = (j + v) / 4, a = 2 * u - 1;
            const r = 165 + 49 * (1 - t) ** 3 + 56 * t ** 3 + 13 * v + offset;
            return polar(r, 844 - 421 * t + 61 * (a * a - 1), a * .84);
          };
          add('plate', surface(12, 3, cuirass));
          add('gold', surface(12, 1, (u, v) => cuirass(u, .91 + .09 * v, 2)));
        }
        ring(210, 1010, 14);
        for (let i = 0; i < 8; i++) {
          const a = (i + .5) * tau / 8;
          pipe([[197, 1024], [241, 1109], [254, 1152], [213, 1205],
            [107, 1243]].map(([r, y]) => polar(r, y, a)), 11);
          stone('gold', polar(286, 1149, a - PI / 8), [43, 66, 25], a - PI / 8);
          stone('silk', polar(301, 1149, a - PI / 8), [26, 43, 16], a - PI / 8);
        }
        for (const a of [0, PI]) {
          const z = -50 * cos(a);
          star([0, 1442, z], 109, a);
          pipe([[0, 1276, z], [0, 1354, z], [0, 1410, z]], 9);
        }
      } else {
        for (const side of [-1, 1]) {
          pipe([[side * 101, 811, -174], [side * 91, 687, -147],
            [side * 38, 569, -144], [0, 545, -159]], 7);
        }
        stone('gold', [0, 529, -160], [40, 76, 22]);
        stone('gem', [0, 529, -174], [25, 53, 18]);
        band([[168, 959], [187, 980], [196, 995], [186, 1005]]);
        ring(65, 1322, 9);
        for (let i = 0; i < 8; i++) {
          const a = i * tau / 8;
          pipe([[184, 988], [211, 1065], [243, 1197], [273, 1338]].map(([r, y]) => polar(r, y, a)), 10);
          stone('gold', polar(228, 1116, a), [31, 68, 23], a);
          stone('gem', polar(246, 1116, a), [19, 42, 21], a);
          stud('gold', polar(260, 1344, a), [47, 47, 47]);
          stone('silk', polar(301, 1344, a), [27, 32, 14], a);
        }
        ring(73, 1395, 9);
        stone('gem', [0, 1467, 0], [36, 57, 36]);
      }
    }

    ({ p: sentinel, r: fortress, n: courser, b: oracle, q: () => royal(false), k: () => royal(true) })[type]();
    motion = null;
    joint = 0;
    mask();
    return Object.entries(parts).map(([finish, items]) => [finish, batch(items)]);
  }

  function infantryRig(meshes, piece) {
    // All the armour shares a single set of rigid joints. Matrices map bind
    // positions to the current pose in piece-local space, independently of
    // where the camera or the move animation has placed the parent group.
    const bones = Array.from({ length: 13 }, () => new T.Bone());
    const rig = new T.Skeleton(bones, bones.map(() => new T.Matrix4()));
    for (const bone of bones) {
      bone.matrixAutoUpdate = false;
      meshes[0].add(bone);
    }
    for (const mesh of meshes) {
      mesh.bind(rig, new T.Matrix4());
      mesh.boundingSphere = new T.Sphere(new T.Vector3(0, .5, 0), 1);
    }
    function pivot(id, a, y, z, targetY = y, targetZ = z, dx = 0) {
      const c = cos(a), s = sin(a);
      const bone = bones[id];
      bone.matrix.makeRotationX(a).setPosition(dx / 1000, (targetY - c * y + s * z) / 1000,
        (targetZ - s * y - c * z) / 1000);
      bone.matrixWorldNeedsUpdate = true;
    }
    const angle = (y, z) => Math.atan2(z, y);
    const smooth = t => t * t * (3 - 2 * t);
    const ease = (t,a,b) => smooth(Math.max(0,Math.min(1,(t-a)/(b-a))));
    const limb2 = 108 ** 2 + 64 ** 2;
    const armor = piece.children.filter(m => m.isMesh && !m.isSkinnedMesh);
    const twist = new T.Matrix4();
    function turnHand(id, yaw, x, z) {
      const c = cos(yaw), s = sin(yaw);
      twist.makeRotationY(yaw).setPosition(((1-c)*x-s*z)/1000,0,((1-c)*z+s*x)/1000);
      bones[id].matrix.premultiply(twist);
    }
    // The emissive point follows the actual sword even during a turn.
    piece.userData.bladePoint = (p,tip) => p.set(-.245,tip ? .736 : .37,-.13)
      .applyMatrix4(bones[6].matrix).applyQuaternion(piece.quaternion).add(piece.position);
    return (phase, action, gait, breath=0) => {
      const walk = phase > 0 && phase < 1 ? sin(tau * phase) : 0;
      const run = gait?.run ?? 0;
      const brace = ease(action,.28,.38)*(1-ease(action,.43,.56));
      const thrust = ease(action,.45,.62)*(1-ease(action,.66,.8));
      const aim = ease(action,.36,.50)*(1-ease(action,.70,.85));
      const hipY = 273 + 10*breath + run*(-42+29*Math.abs(gait?.lift??0)) - 19*brace - 22*thrust;
      const tilt = .037*breath - .31*run + .06*brace - .13*thrust;
      pivot(0,tilt,273,12,hipY,12);
      // The torso, helm and both arms tilt as one, independently of the
      // inverse kinematics below the belt. Boots stay on the floor.
      for (const mesh of armor) {
        mesh.rotation.x=tilt;
        mesh.position.setFromMatrixPosition(bones[0].matrix);
      }
      for (const side of [-1, 1]) {
        const id = side < 0 ? 1 : 7;
        // Solve the two equal leg links from the desired sole position. The
        // stance foot stays on y=0 while its partner clears the ground.
        const step = side * (gait?.reach ?? walk);
        const lift = gait ? Math.max(0, side * gait.lift) : Math.max(0, step) ** 2;
        const ankleY = 57 + (92 + 44*run) * lift;
        const ankleZ = 12 + (gait?.side ? (gait.side===side ? gait.swingZ : gait.stanceZ) : -(gait ? 125 : 78)*step);
        const dy = ankleY - hipY, dz = ankleZ - 12;
        const length2 = dy * dy + dz * dz;
        const bend = Math.sqrt(Math.max(0, limb2 / length2 - .25));
        const ky = hipY + dy / 2 - dz * bend, kz = 12 + dz / 2 + dy * bend;
        pivot(id, angle(ky - hipY, kz - 12) - angle(-108, -64), 273, 12,hipY,12);
        pivot(id + 1, angle(ankleY - ky, ankleZ - kz) - angle(-108, 64), 165, -52, ky, kz);
        const toe = -.10 + run*(1.1*(gait?.progress??0) - .92);
        pivot(id + 2, toe * lift, 57, 12, ankleY, ankleZ);

        const sword = side < 0;
        const swing = -(.34+.36*run) * step * (1-aim);
        const upper = swing + (sword ? -.65*aim + 2.12*thrust : .89*brace - .47*thrust);
        const fore = .65*swing + .16*run + (sword ? 1.18*aim - .52*thrust : .52*brace - .26*thrust);
        const wrist = sword ? .12*swing - 1.44*aim : .14*swing;
        const ey = 417 - 122 * cos(upper) - 12 * sin(upper);
        const ez = -122 * sin(upper) + 12 * cos(upper);
        const hy = ey - 12 * cos(fore) + 142 * sin(fore);
        const hz = ez - 12 * sin(fore) - 142 * cos(fore);
        const reach = sword ? 56 * thrust : -54 * brace;
        pivot(id + 3, upper, 417, 0, 417, 0, reach * .45);
        pivot(id + 4, fore, 295, 12, ey, ez, reach);
        pivot(id + 5, wrist, 283, -130, hy, hz, reach);
        if (sword && aim) {
          turnHand(id+5,-.43*aim,-245+reach,hz);
        } else if (!sword && brace) {
          // Tuck the elbow, keeping the face of the buckler square
          // to the blocked file rather than turning it edge-on.
          const yaw=1.13*brace;
          turnHand(id+4,yaw,235+reach,ez);
          turnHand(id+5,-yaw,245+reach,hz);
          turnHand(id+5,yaw,235+reach,ez);
        }
        for (let i=id+3;i<=id+5;i++) bones[i].matrix.premultiply(bones[0].matrix);
      }
    };
  }

  return function decorate(piece, type, color) {
    function shapes(distant) {
      const key = distant ? type + '-far' : type;
      if (!catalog.has(key)) catalog.set(key, forge(type, distant));
      return catalog.get(key);
    }
    piece.userData.eyeHeight = gaze[type][0] / 1000;
    piece.userData.eyeDepth = gaze[type][1] / 1000;
    const moving = [], rigged = [];
    for (const [finish, form] of shapes(piece.userData.distant)) {
      if (finish === 'body' || finish === 'belt') {
        piece.children[finish === 'body' ? 0 : 1].geometry = form;
        continue;
      }
      const Mesh = form.attributes.skinIndex ? T.SkinnedMesh : T.Mesh;
      const mesh = new Mesh(form, palettes[color][finish]);
      mesh.name = finish;
      mesh.castShadow = mesh.receiveShadow = true;
      if (mesh.isSkinnedMesh) rigged.push(mesh);
      if (mesh.morphTargetInfluences) moving.push(mesh);
      piece.add(mesh);
    }
    // Only the tessellation changes. Keep the same meshes, skeleton, morph
    // weights and materials when the camera moves in for a close-up.
    const setBody = piece.userData.setDetail;
    const layers = new Map(piece.children.slice(2).map(mesh => [mesh.name,mesh]));
    layers.set('body', piece.children[0]);
    layers.set('belt', piece.children[1]);
    piece.userData.setDetail = distant => {
      if (type !== 'p') setBody(distant);
      for (const [finish, form] of shapes(distant)) layers.get(finish).geometry = form;
      piece.userData.distant = distant;
    };
    const articulate = rigged.length ? infantryRig(rigged,piece) : null;
    if (articulate) piece.userData.breathe = amount => articulate(0,0,null,amount);
    let phase = 0, action = 0, gait;
    piece.userData.stride = (t, feet) => {
      phase = t;
      gait = feet;
      articulate?.(phase, action, gait);
    };
    piece.userData.pose = t => {
      action = t;
      articulate?.(phase, action, gait);
      const u = t < .62 ? t / .62 : (1 - t) / .38;
      const weight = u * u * (3 - 2 * u);
      for (const mesh of moving) mesh.morphTargetInfluences[0] = weight;
    };
    return piece;
  };
}
