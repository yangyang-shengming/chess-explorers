// Accessories for the Staunton set in pieces.js. All dimensions below are
// thousandths of a square, with the front at -Z in the piece's local frame.
export function createRegalia(T) {
  const { PI, sin, cos } = Math;
  const tau = 2 * PI;
  const catalog = new Map();
  const metal = (color, metalness, roughness, emissive = 0) =>
    new T.MeshStandardMaterial({
      color, metalness, roughness, emissive, vertexColors: true, side: T.DoubleSide,
    });
  const gilding = metal(0xffc363, .43, .29, 0x1b0a00);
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
    for (const { geometry, shade, motion } of parts) {
      const { position, normal } = geometry.attributes;
      const start = positions.length / 3;
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
        positions.push(x / 1000, y / 1000, z / 1000);
        normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
        shades.push(shade, shade, shade);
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

  function forge(type) {
    const parts = { plate: [], gold: [], silk: [], gem: [] };
    let motion;
    function add(finish, geometry, shade = 1) {
      parts[finish].push({ geometry, shade, motion });
    }
    function pipe(points, r = 7, finish = 'gold', steps = 10) {
      const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
      add(finish, new T.TubeGeometry(path, steps, r, 5));
    }
    function ring(r, y, width = 9, finish = 'gold') {
      add(finish, new T.TorusGeometry(r, width, 6, 32).rotateX(PI / 2).translate(0, y, 0));
    }
    function band(profile, finish = 'gold', shade = 1) {
      add(finish, new T.LatheGeometry(profile.map(p => new T.Vector2(...p)), 32), shade);
    }
    function stone(finish, center, radii, angle = 0, shade = 1) {
      add(finish, new T.OctahedronGeometry(1).scale(...radii).rotateY(angle).translate(...center), shade);
    }
    function stud(finish, center, radii, angle = 0, shade = 1) {
      add(finish, new T.SphereGeometry(1, 12, 8).scale(...radii).rotateY(angle).translate(...center), shade);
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
      add(finish, surface(8, 8, (u, t) => {
        const f = Math.pow(sin(PI * t), .69) * (1.32 - .78 * t);
        return root.map((v, i) => v + (tip[i] - v) * t + bend[i] * 4 * t * (1 - t)
          + f * (width[i] * cos(tau * u) + face[i] * sin(tau * u)));
      }), shade);
    }

    function sentinel() {
      // Flaring sallet, gold brow, two cheek guards and a dark visor slot.
      band([[188, 703], [207, 715], [203, 742], [186, 783], [154, 822],
        [116, 846], [62, 864], [0, 870]], 'plate');
      band([[185, 700], [215, 709], [216, 722], [206, 729], [193, 729]]);
      add('plate', surface(20, 2, (u, v) => polar(199, 603 + 106 * v + 8 * Math.abs(u - .5),
        (u - .5) * 3.4)), .008);
      for (const side of [-1, 1]) {
        add('gem', surface(8, 1, (u, v) => polar(201, 651 + u * 32 + 18 * v,
          side * (.11 + .96 * u))));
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
        add('silk', surface(48, 3, (u, v) => crest(u, v, side)));
        add('silk', surface(3, 2, (u, v) => crest((side + 1) / 2, u, v * 2 - 1)), .8);
      }
      add('silk', surface(48, 2, (u, v) => crest(u, 1, v * 2 - 1)), 1.33);
      motion = null;
      pipe([[0, 756, -188], [0, 835, -124], [0, 864, 0], [0, 837, 114], [0, 770, 181]], 21);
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
      add('silk', surface(pleats * 8, 12, drape));
      add('gold', surface(pleats * 8, 1, (u, v) => drape(u, .958 + .042 * v, 3)));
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
    return Object.entries(parts).map(([finish, items]) => [finish, batch(items)]);
  }

  return function decorate(piece, type, color) {
    if (!catalog.has(type)) catalog.set(type, forge(type));
    const moving = [];
    for (const [finish, form] of catalog.get(type)) {
      const mesh = new T.Mesh(form, palettes[color][finish]);
      mesh.name = finish;
      mesh.castShadow = mesh.receiveShadow = true;
      if (mesh.morphTargetInfluences) moving.push(mesh);
      piece.add(mesh);
    }
    piece.userData.pose = t => {
      const u = t < .62 ? t / .62 : (1 - t) / .38;
      const weight = u * u * (3 - 2 * u);
      for (const mesh of moving) mesh.morphTargetInfluences[0] = weight;
    };
    return piece;
  };
}
