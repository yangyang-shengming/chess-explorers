// Profiles are drawn in thousandths of a square. Y is the turning axis.
export function createPieces(THREE, overview = false) {
  const {
    BufferGeometry, Float32BufferAttribute, ExtrudeGeometry, Group, LatheGeometry,
    CatmullRomCurve3, Mesh, MeshStandardMaterial, Shape, SphereGeometry, TubeGeometry, Vector2, Vector3,
  } = THREE;
  const { PI, sin, cos } = Math;
  const tau = 2 * PI;
  const forms = new Map();
  const finish = {
    w: new MeshStandardMaterial({ color: 0xffefd2, roughness: .34, vertexColors: true }),
    b: new MeshStandardMaterial({ color: 0x222d42, roughness: .32, vertexColors: true }),
    brass: new MeshStandardMaterial({ color: 0xd2a05a, metalness: .52, roughness: .29 }),
  };

  // Keep the turned wood and the inlay in separate indexed meshes. A new
  // instance only needs its own transforms, even when a pawn is promoted.
  function join(parts, shaded) {
    const positions = [], normals = [], colors = [], indices = [];
    for (const [geometry, value] of parts) {
      const { position, normal } = geometry.attributes;
      const offset = positions.length / 3;
      for (let i = 0; i < position.count; i++) {
        positions.push(position.getX(i) / 1000, position.getY(i) / 1000, position.getZ(i) / 1000);
        normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
        if (shaded) colors.push(value, value, value);
      }
      const index = geometry.index;
      const count = index ? index.count : position.count;
      for (let i = 0; i < count; i++) indices.push(offset + (index ? index.getX(i) : i));
    }
    const mesh = new BufferGeometry();
    mesh.setAttribute('position', new Float32BufferAttribute(positions, 3));
    mesh.setAttribute('normal', new Float32BufferAttribute(normals, 3));
    if (shaded) mesh.setAttribute('color', new Float32BufferAttribute(colors, 3));
    mesh.setIndex(indices);
    mesh.computeBoundingSphere();
    return mesh;
  }

  // Join successive cross-sections. Open sections are used for the cut mitre.
  function loft(rows, segments, point, closed = true) {
    const positions = [], indices = [];
    const stride = closed ? segments : segments + 1;
    function distance(a, b) {
      const i = a * 3, j = b * 3;
      return Math.hypot(positions[i] - positions[j], positions[i + 1] - positions[j + 1],
        positions[i + 2] - positions[j + 2]);
    }
    rows.forEach((row, i) => {
      for (let j = 0; j < stride; j++) positions.push(...point(row, j / segments));
      if (!i) return;
      for (let j = 0; j < segments; j++) {
        const a = (i - 1) * stride + j;
        const b = (i - 1) * stride + (j + 1) % stride;
        // Use the shorter diagonal where an arc tapers to a point.
        if (!closed && distance(a, b + stride) < distance(b, a + stride)) {
          indices.push(a, a + stride, b + stride, a, b + stride, b);
        } else {
          indices.push(a, a + stride, b, b, a + stride, b + stride);
        }
      }
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  function carve(type, distant) {
    const body = [], metal = [];
    const wood = (geometry, shade = 1) => body.push([geometry, shade]);
    const gold = geometry => metal.push([geometry, 1]);
    const turn = (profile, add = wood, segments = distant ? 20 : 40) =>
      add(new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), segments));
    const oval = (x, y, z, w, h = w, d = w, angle = 0) =>
      new SphereGeometry(1, w > 100 ? (distant ? 16 : 32) : (distant ? 8 : 16),
        w > 100 ? (distant ? 10 : 20) : (distant ? 5 : 10))
        .scale(w, h, d).rotateX(angle).translate(x, y, z);
    const band = (r, y, h = 15) => turn([
      [r - 8, y - h / 2], [r - 2, y - h / 2], [r, y - h / 2 + 3],
      [r, y + h / 2 - 3], [r - 2, y + h / 2], [r - 8, y + h / 2],
    ], gold);
    const bevel = (shape, depth, size) => new ExtrudeGeometry(shape, {
      depth, bevelSegments: distant ? 1 : 3, bevelThickness: size, bevelSize: size, curveSegments: distant ? 3 : 5,
    });

    const radius = { p: 282, r: 345, n: 345, b: 332, q: 362, k: 383 }[type];
    if (!radius) throw new RangeError(`Unknown chess piece: ${type}`);
    const s = radius / 360;
    turn([
      [0, 0], [323, 0], [336, 2], [345, 8], [349, 16], [349, 27], [346, 33],
      [332, 38], [330, 43], [342, 46], [355, 56], [360, 69], [360, 81],
      [356, 92], [346, 103], [326, 113], [323, 118], [323, 143], [328, 149],
      [331, 156], [328, 166], [319, 176], [297, 188], [270, 198], [262, 205],
      [264, 212], [274, 218], [276, 226], [271, 235], [259, 240], [0, 240],
    ].map(([r, y]) => [r * s, y * s]));
    band(327 * s, 130 * s, 16 * s);

    function stem(r, y) {
      const low = 236 * s;
      const span = y - low;
      turn([
        [0, low], [256 * s, low], [252 * s, low + .048 * span],
        [r + .71 * (245 * s - r), low + .14 * span],
        [r + .38 * (245 * s - r), low + .28 * span],
        [r + .16 * (245 * s - r), low + .45 * span],
        [r + 3, low + .62 * span], [r, low + .75 * span],
        [r + 3, low + .87 * span], [r + 14, y - 7], [r + 20, y + 5],
      ]);
    }

    function collar(r, y) {
      turn([
        [0, y - 5], [.53 * r, y - 5], [.67 * r, y + 3], [.85 * r, y + 19],
        [r - 12, y + 27], [r - 3, y + 34], [r, y + 43], [r - 3, y + 54],
        [r - 15, y + 62], [.79 * r, y + 68], [.70 * r, y + 76], [.69 * r, y + 96],
        [.78 * r, y + 103], [.81 * r, y + 111], [.80 * r, y + 121],
        [.76 * r, y + 128], [0, y + 128],
      ]);
      band(.71 * r, y + 86, 13);
    }

    function pawn() {
      stem(103, 424);
      turn([
        [0, 419], [119, 419], [146, 433], [172, 439], [187, 451], [190, 462],
        [186, 474], [174, 483], [144, 491], [110, 496], [94, 522], [0, 522],
      ]);
      wood(oval(0, 666, 0, 186));
    }

    function rook() {
      turn([
        [0, 225], [245, 225], [247, 241], [244, 257], [231, 272],
        [220, 280], [215, 292], [207, 385], [203, 500], [203, 609],
        [206, 634], [217, 643], [234, 649], [239, 658], [239, 672],
        [237, 692], [252, 708], [284, 728], [304, 747], [310, 760],
        [310, 775], [305, 782], [298, 786], [298, 796], [306, 801],
        [310, 810], [310, 877], [305, 883], [195, 883], [188, 878],
        [188, 834], [181, 827], [0, 827],
      ]);
      band(242, 682);
      const arc = PI / 10;
      for (let i = 0; i < 6; i++) {
        const shape = new Shape();
        shape.absarc(0, 0, 299, -arc, arc, false);
        shape.absarc(0, 0, 199, arc, -arc, true);
        shape.closePath();
        wood(bevel(shape, 157, 11).rotateX(-PI / 2).rotateY(i * tau / 6).translate(0, 879, 0));
      }
    }

    function bishop() {
      stem(112, 694);
      collar(224, 694);
      const y0 = 978, r0 = 198;
      turn([
        [0, 816], [102, 816], [134, 832], [165, 855], [184, 881],
        [194, 912], [198, 941], [r0, y0],
      ], wood, 64);
      // Slice both sides of the dome at x = slope * (y - y0) ± half.
      // Extra rings hit the two places where the saw exits the curved surface.
      const slope = 1.04, half = r0 * sin(PI / 16), segments = 28;
      const profile = [[y0, r0], [1007, 194], [1040, 183], [1079, 164],
        [1117, 141], [1151, 116], [1187, 86], [1223, 56], [1249, 37], [1257, 0]];
      for (const side of [-1, 1]) {
        const rows = [];
        const offset = y => slope * (y - y0) + side * half;
        for (const [y, r] of profile) {
          const prev = rows.at(-1);
          if (prev && prev[1] > offset(prev[0]) && r <= offset(y)) {
            const gap = prev[1] - offset(prev[0]);
            const edge = prev[0] + (y - prev[0]) * gap / (gap + offset(y) - r);
            const near = edge - (edge - prev[0]) / 4;
            const radius = offset(near) + gap / 4;
            rows.push([near, radius, Math.acos(offset(near) / radius)]);
            rows.push([edge, offset(edge), 0]);
            if (side === 1) break;
          }
          rows.push([y, r, r ? Math.acos(Math.min(1, offset(y) / r)) : 0]);
        }
        const dome = loft(rows, segments, ([y, r, a], t) => {
          const angle = side < 0 ? a + (tau - 2 * a) * t : a * (2 * t - 1);
          return [r * cos(angle), y, r * sin(angle)];
        }, false);
        // Keep the normals tangential to the original turned surface, even
        // where the rows contract to one point at the tip of the incision.
        const { position, normal } = dome.attributes;
        rows.forEach(([, r], i) => {
          const below = rows[i - 1] ?? rows[i], above = rows[i + 1] ?? rows[i];
          const tilt = i ? (below[1] - above[1]) / (above[0] - below[0]) : 0;
          const first = i * (segments + 1);
          for (let j = first; j <= first + segments; j++) {
            normal.setXYZ(j, position.getX(j), r ? r * tilt : 1, position.getZ(j));
          }
        });
        dome.normalizeNormals();
        wood(dome);
        wood(loft(rows.filter(([y, r]) => r >= offset(y)), 1, ([y, r, a], t) =>
          [offset(y), y, side * (1 - 2 * t) * r * sin(a)], false), .38);
      }
      const floor = [-2, -1, 0, 1, 2].map(i => r0 * sin(i * PI / 32));
      wood(loft(floor, 1, (x, t) =>
        [x, y0, (1 - 2 * t) * Math.sqrt(r0 * r0 - x * x)], false), .36);
      wood(oval(0, 1280, 0, 66));
    }

    function queen() {
      stem(116, 793);
      collar(241, 793);
      turn([
        [0, 916], [141, 916], [148, 929], [162, 956], [185, 983],
        [196, 990], [201, 1000], [201, 1008], [193, 1021], [190, 1045],
        [175, 1083], [153, 1121], [133, 1162], [114, 1210], [99, 1258],
        [85, 1290], [58, 1313], [41, 1320], [39, 1352], [0, 1352],
      ]);
      const points = 8;
      // A hollow coronet with a continuous scalloped rim and rolled edges.
      wood(loft([
        [181, 0, 993, 0], [195, 0, 1025, 0], [215, 19, 1081, 88],
        [220, 56, 1117, 199], [216, 58, 1125, 215], [192, 52, 1125, 215],
        [187, 50, 1118, 198], [171, 15, 1062, 77], [157, 0, 995, 0],
      ], distant ? 64 : 128, ([r, spread, y, rise], t) => {
        const angle = tau * t;
        const peak = (1 - Math.abs(sin(angle * points / 2))) ** 1.6;
        const radius = r + spread * peak;
        return [radius * cos(angle), y + rise * peak, radius * sin(angle)];
      }));
      for (let i = 0; i < points; i++) {
        const a = tau * i / points;
        wood(oval(260 * cos(a), 1344, 260 * sin(a), 43));
      }
      wood(oval(0, 1395, 0, 79));
    }

    function king() {
      stem(139, 819);
      collar(262, 819);
      turn([
        [0, 944], [163, 944], [163, 968], [175, 983], [199, 993],
        [204, 1002], [205, 1012], [199, 1021], [187, 1027], [0, 1027],
      ]);
      // The king has a broad, eight-lobed closed crown under a single cross.
      wood(loft([
        [178, 1017, 0], [194, 1036, 4], [228, 1064, 11], [255, 1097, 17],
        [269, 1127, 19], [271, 1157, 20], [263, 1183, 19], [241, 1205, 16],
        [207, 1221, 12], [148, 1234, 6], [92, 1237, 0], [0, 1237, 0],
      ], distant ? 48 : 80, ([r, y, relief], t) => {
        const a = tau * t;
        const radius = r + relief * cos(8 * a);
        return [radius * cos(a), y, radius * sin(a)];
      }));
      turn([[0, 1232], [111, 1232], [119, 1241], [117, 1255],
        [105, 1263], [84, 1268], [69, 1286], [0, 1286]]);
      const cross = new Shape([
        [-48, 1272], [-35, 1409], [-146, 1396], [-146, 1488],
        [-35, 1475], [-47, 1580], [47, 1580], [35, 1475],
        [146, 1488], [146, 1396], [35, 1409], [48, 1272],
      ].map(([x, y]) => new Vector2(x, y)));
      wood(bevel(cross, 78, 12).translate(0, 0, -39));
    }

    function knight() {
      turn([[0, 220], [228, 220], [233, 235], [245, 245], [252, 259],
        [247, 271], [227, 282], [0, 282]]);
      // Horizontal sections of the neck, with the breast curving back into
      // the throat. Each row is [height, rear, front, half-width].
      function sections(rows, center = 0, segments = 24) {
        return loft(rows, distant ? Math.max(8,segments/2) : segments, ([y, rear, front, width, lean = 0], t) =>
          [center + lean + width * cos(tau * t), y, ((front - rear) * sin(tau * t) - front - rear) / 2]);
      }
      wood(sections([
        [271, -217, 223, 215], [302, -210, 219, 213], [349, -197, 192, 191],
        [404, -200, 136, 162], [463, -216, 72, 139], [531, -232, 12, 122],
        [590, -244, -14, 119], [652, -252, -21, 122], [717, -251, -7, 128],
        [780, -243, 34, 133], [842, -222, 85, 136], [899, -193, 114, 136],
        [957, -148, 123, 130], [1006, -102, 113, 120], [1042, -50, 89, 94],
        [1068, 1, 65, 65], [1075, 28, 28, 0],
      ]));
      // Turn the cross-sections to follow the sloping bridge of the nose.
      wood(loft([
        [-70, 971, 75, 91], [-17, 967, 113, 119], [39, 943, 145, 146],
        [85, 920, 146, 158], [121, 900, 131, 153], [157, 878, 109, 125],
        [193, 853, 92, 99], [234, 825, 85, 89], [270, 800, 90, 92],
        [303, 777, 104, 102], [332, 756, 100, 104], [356, 739, 89, 95],
        [373, 727, 72, 76], [387, 717, 44, 49], [393, 713, 0, 0],
      ], distant ? 12 : 24, ([forward, y, width, height], t) => {
        const reach = height * sin(tau * t);
        return [width * cos(tau * t), y + .819 * reach, -forward - .574 * reach];
      }));
      // A raised crest and overlapping, swept-back locks of mane.
      wood(sections([
        [305, -202, -171, 28], [458, -268, -171, 66], [655, -315, -202, 78],
        [776, -318, -191, 85], [903, -270, -137, 84], [1001, -185, -59, 81],
        [1068, -102, 15, 71], [1091, -36, 51, 60], [1095, 17, 17, 0],
      ], 0, 16), .85);
      for (const [y, reach, root] of [[345, 252, 184], [429, 291, 210], [518, 326, 228],
        [609, 345, 234], [700, 344, 225], [786, 324, 201], [861, 282, 153],
        [931, 223, 102], [986, 161, 48]]) {
        wood(sections([
          [y, -reach, -reach, 0], [y + 37, -reach - 3, -root, 58],
          [y + 86, -reach + 19, -root + 47, 85], [y + 124, -root + 15, -root + 80, 67],
          [y + 136, -root + 51, -root + 51, 0],
        ], 0, 14));
      }
      for (const side of [-1, 1]) {
        wood(sections([
          [1008, -41, 88, 45], [1056, -53, 87, 52], [1110, -56, 58, 45, 7 * side],
          [1162, -41, 42, 30, 19 * side], [1210, -8, 31, 14, 29 * side],
          [1225, 17, 17, 0, 32 * side],
        ], side * 77, 16));
        wood(oval(side * 90, 1136, -49, 21, 61, 11, .34), .32);
        wood(oval(side * 88, 874, -33, 65, 117, 103, -.31));
        wood(oval(side * 102, 993, -127, 36, 22, 58, .47));
        wood(oval(side * 120, 970, -145, 17, 18, 30, .15), .09);
        gold(oval(side * 134, 976, -153, 6, 7, 7));
        wood(oval(side * 91, 771, -351, 11, 13, 25, .69), .09);
      }
      const lip = [[93, 740, -277], [94, 726, -311], [85, 716, -340],
        [70, 712, -362], [43, 710, -382]];
      const mouth = new CatmullRomCurve3([
        ...lip, [0, 713, -393], ...lip.reverse().map(([x, y, z]) => [-x, y, z]),
      ].map(p => new Vector3(...p)));
      wood(new TubeGeometry(mouth, distant ? 12 : 24, 5, distant ? 4 : 6), .29);
    }

    ({ p: pawn, r: rook, n: knight, b: bishop, q: queen, k: king })[type]();
    return [join(body, true), join(metal, false)];
  }

  return function piece(type, color) {
    function shapes(distant) {
      const key = distant ? type + '-far' : type;
      if (!forms.has(key)) forms.set(key, carve(type, distant));
      return forms.get(key);
    }
    const [form, inlay] = shapes(overview);
    const group = new Group();
    group.name = color + type;
    const sculpture = new Mesh(form, finish[color]);
    const trim = new Mesh(inlay, finish.brass);
    sculpture.castShadow = sculpture.receiveShadow = true;
    trim.castShadow = trim.receiveShadow = true;
    group.add(sculpture, trim);
    group.userData.distant = overview;
    group.userData.setDetail = distant => {
      [sculpture.geometry, trim.geometry] = shapes(distant);
      group.userData.distant = distant;
    };
    if (color === 'b') group.rotation.y = PI;
    return group;
  };
}

// Use the projected size of one square in *rendered* pixels. At 128 px
// a 20-sided base differs from the full profile by less than 0.7 px.
// Leave a small dead band so breathing and camera drift don't toggle detail.
export function fitDetail(models, camera, height, frame) {
  const focal = height * camera.projectionMatrix.elements[5] / 2;
  for (const piece of models.values()) {
    if (!piece.visible) continue;
    const data = piece.userData;
    const size = focal / camera.position.distanceTo(piece.position);
    const distant = piece !== frame?.player && size < (data.distant ? 128 : 110);
    if (data.distant !== distant) data.setDetail(distant);
  }
  // A captured piece and a promoting pawn are temporarily outside models.
  if (frame) {
    if (frame.victim?.userData.distant) frame.victim.userData.setDetail(false);
    if (frame.player.userData.distant) frame.player.userData.setDetail(false);
  }
}
