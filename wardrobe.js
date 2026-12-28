"use strict";
// All avatar geometry is built locally. Bake each joint's rigid pieces into a
// single coloured mesh so adding piping or embroidery doesn't add draw calls.
const wardrobe = (() => {
  const swatches = {
    skin: ["#ffcfad", "#ffe1c7", "#edac80", "#c27d58", "#85513d", "#603930"],
    hairColor: ["#312638", "#613628", "#a65e37", "#ecb969", "#8a658f", "#b3b9ce", "#223c64", "#db859e"],
    topColor: ["#2462de", "#187875", "#ef6740", "#eb91a9", "#8463da", "#f6bd37", "#fff1d4", "#263151"],
    bottomColor: ["#243254", "#4978ae", "#457361", "#a87550", "#e5d4ac", "#754c8e", "#efb4c2", "#252338"],
    accent: ["#ffaf32", "#2373f1", "#ef563f", "#26ab9e", "#e498c1", "#755dd2", "#fffae9", "#272d45"],
    shoes: ["#2656cb", "#0f8c76", "#e44040", "#ee87a6", "#7255ca", "#ffb020", "#fff8ed", "#20283e"],
  };
  swatches.bagColor = swatches.accent;
  const cuts = {
    hair: ["碎盖", "齐肩发", "高马尾", "双丸子", "中分"],
    top: ["棒球服", "连帽衫", "运动衫"],
    bottom: ["束脚裤", "百褶裙", "短裤"],
    hat: ["不戴", "耳机", "棒球帽", "贝雷帽"],
    glasses: ["无", "圆框", "墨镜"],
    bag: ["不背", "双肩包", "斜挎包"],
  };
  const names = {
    skin: "肤色",
    hair: "发型",
    hairColor: "发色",
    top: "上衣",
    topColor: "上衣颜色",
    bottom: "下装",
    bottomColor: "下装颜色",
    hat: "头饰",
    glasses: "眼镜",
    bag: "背包",
    accent: "头饰颜色",
    shoes: "球鞋",
    bagColor: "背包颜色",
  };
  const presets = [
    ["杭电蓝", 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0],
    ["樱花季", 1, 1, 1, 1, 3, 1, 0, 3, 0, 2, 6, 3],
    ["球场见", 3, 4, 0, 2, 2, 2, 7, 2, 0, 0, 7, 2],
    ["薄荷汽水", 2, 2, 2, 0, 1, 2, 4, 0, 1, 1, 6, 1],
    ["薰衣草", 1, 3, 4, 1, 4, 1, 5, 0, 0, 0, 4, 4],
    ["夜航", 4, 4, 5, 2, 7, 0, 7, 1, 2, 2, 1, 7],
  ].map(([title, ...values]) => ({
    title,
    look: Object.fromEntries(Object.keys(names).map((k, i) => [k, values[i] ?? values[10]])),
  }));
  const storageKey = "hdu.wardrobe.1";
  function read() {
    const saved = { ...presets[0].look };
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey));
      for (const key in saved)
        if (Number.isInteger(stored?.[key]) && (cuts[key] || swatches[key])[stored[key]])
          saved[key] = stored[key];
    } catch {}
    return saved;
  }
  let saved = read(),
    draft,
    studio;
  const suitMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.71, metalness: 0 });
  const ivory = "#fff7e7",
    ink = "#231c30",
    gold = "#ffba41",
    snow = "#fffefe";
  const mix = (a, b, t) => col(a).lerp(col(b), t);
  const power = (v, p) => Math.sign(v) * Math.abs(v) ** p;
  function avatar(look) {
    const {
      skin,
      hairColor: hair,
      topColor: coat,
      bottomColor: pants,
      accent,
      shoes,
      bagColor,
    } = Object.fromEntries(Object.entries(swatches).map(([k, v]) => [k, v[look[k]]]));
    const dark = mix(coat, ink, 0.57),
      seam = look.topColor === 6 ? ink : ivory;
    const batches = new Map();
    function joint(parent, x = 0, y = 0, z = 0) {
      const j = new T.Group();
      j.position.set(x, y, z);
      parent?.add(j);
      return j;
    }
    function add(parent, geo, tint, x = 0, y = 0, z = 0, rz = 0, ry = 0, rx = 0) {
      if (!batches.has(parent)) batches.set(parent, { p: [], n: [], c: [], idx: [] });
      const { p, n, c, idx } = batches.get(parent),
        offset = p.length / 3;
      geo.rotateX(rx);
      geo.rotateY(ry);
      geo.rotateZ(rz);
      geo.translate(x, y, z);
      const { position, normal } = geo.attributes;
      const shade = col(tint);
      for (let i = 0; i < position.count; i++) {
        p.push(position.getX(i), position.getY(i), position.getZ(i));
        n.push(normal.getX(i), normal.getY(i), normal.getZ(i));
        const f = 0.925 + 0.075 * normal.getY(i);
        c.push(shade.r * f, shade.g * f, shade.b * f);
      }
      for (const k of geo.index.array) idx.push(offset + k);
    }
    function grid(rings, segments, vertex) {
      const p = [],
        indices = [];
      for (let j = 0; j <= rings; j++)
        for (let i = 0; i < segments; i++) {
          p.push(...vertex(j / rings, (i * tau) / segments, j));
          if (j) {
            const a = (j - 1) * segments + i,
              b = (j - 1) * segments + ((i + 1) % segments);
            indices.push(a, b, a + segments, b, b + segments, a + segments);
          }
        }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    }
    // Horizontal rings, ordered sole to crown. Optional offsets tailor the silhouette.
    function form(parent, c, x, y, z, rows, N = 20, rz = 0, ry = 0, rx = 0) {
      const geo = grid(rows.length - 1, N, (_, a, i) => {
        const [h, w, d = w, oz = 0, ox = 0] = rows[i];
        return [ox + Math.sin(a) * w, h, oz + Math.cos(a) * d];
      });
      add(parent, geo, c, x, y, z, rz, ry, rx);
    }
    function oval(parent, c, x, y, z, w, h, d, rz = 0, ry = 0, rx = 0, squareness = 1, N = 12) {
      const shape = grid(Math.max(7, Math.floor(N * 0.67)), N, (u, a) => {
        const b = (u - 0.5) * PI,
          r = power(Math.cos(b), squareness);
        return [
          w * 0.5 * r * power(Math.sin(a), squareness),
          h * 0.5 * power(Math.sin(b), squareness),
          d * 0.5 * r * power(Math.cos(a), squareness),
        ];
      });
      add(parent, shape, c, x, y, z, rz, ry, rx);
    }
    function rounded(parent, c, x, y, z, w, h, d, rz = 0, ry = 0, rx = 0) {
      oval(parent, c, x, y, z, w, h, d, rz, ry, rx, 0.44, 16);
    }
    function pipe(parent, c, coords, r, sides = 6) {
      const p = coords.map((v) => new V(...v));
      const line = p.length > 2 ? new T.CatmullRomCurve3(p) : new T.LineCurve3(...p);
      add(parent, new T.TubeGeometry(line, p.length > 2 ? p.length * 3 : 1, r, sides, false), c);
    }
    const g = joint(null),
      pelvis = joint(g, 0, 0.765),
      upper = joint(pelvis),
      face = joint(upper, 0, 0.83, 0.012);
    const pack = joint(upper, 0, 0.293, -0.202),
      charm = joint(pack, -0.178, -0.045, -0.195);
    const legs = [],
      arms = [],
      eyes = [],
      sides = [-1, 1];
    // Soft jaw, full cheeks, blush, curved smile, two-tone irises with catchlights.
    form(
      face,
      skin,
      0,
      0,
      0,
      [
        [-0.322, 0, 0, 0.047],
        [-0.312, 0.102, 0.125, 0.043],
        [-0.284, 0.182, 0.183, 0.041],
        [-0.246, 0.249, 0.236, 0.033],
        [-0.196, 0.302, 0.273, 0.022],
        [-0.136, 0.336, 0.302, 0.013],
        [-0.068, 0.352, 0.319, 0.007],
        [0.02, 0.359, 0.325],
        [0.089, 0.352, 0.315],
        [0.163, 0.327, 0.287],
        [0.247, 0.269, 0.238],
        [0.305, 0.174, 0.166],
        [0.34, 0],
      ],
      40,
    );
    const blush = mix(skin, "#ed5159", 0.5);
    for (const s of sides) {
      oval(face, skin, s * 0.347, -0.088, 0, 0.126, 0.169, 0.119);
      oval(face, blush, s * 0.366, -0.086, 0.04, 0.065, 0.094, 0.049);
      oval(face, blush, s * 0.22, -0.144, 0.242, 0.096, 0.039, 0.013, 0, s * 0.674);
      const eye = joint(face, s * 0.137, -0.061, 0.3005);
      eye.rotation.y = s * 0.36;
      eyes.push(eye);
      oval(eye, ink, 0, 0, 0.002, 0.084, 0.121, 0.033, 0, 0, 0, 0.84, 20);
      oval(eye, "#91503a", 0, -0.024, 0.014, 0.067, 0.063, 0.017);
      oval(eye, "#321f36", 0, 0.006, 0.018, 0.063, 0.079, 0.014);
      oval(eye, "#fbb860", 0.013, -0.037, 0.021, 0.029, 0.013, 0.009, -0.19);
      oval(eye, snow, -0.018, 0.025, 0.024, 0.026, 0.027, 0.009);
      oval(eye, ivory, 0.018, -0.019, 0.025, 0.01, 0.01, 0.006);
      pipe(
        eye,
        ink,
        [
          [-s * 0.031, 0.042, 0.011],
          [0, 0.059, 0.008],
          [s * 0.036, 0.045, 0.012],
          [s * 0.053, 0.05, 0.009],
        ],
        0.007,
      );
      pipe(
        face,
        mix(ink, hair, 0.35),
        [
          [s * 0.075, 0.048, 0.32],
          [s * 0.129, 0.063, 0.304],
          [s * 0.18, 0.053, 0.279],
        ],
        0.01,
      );
      if (look.glasses) {
        const sun = look.glasses === 2;
        const frame = new T.TorusGeometry(0.108, 0.009, 7, 32).scale(1, sun ? 0.72 : 0.94, 1);
        add(face, frame, ink, s * 0.137, -0.058, 0.346, 0, s * 0.19);
        if (sun) {
          oval(face, "#1d2c4c", s * 0.137, -0.058, 0.346, 0.219, 0.16, 0.027, 0, s * 0.19);
          oval(face, "#5e82a1", s * 0.137 - 0.027, -0.034, 0.369, 0.044, 0.012, 0.005, 0.8);
        }
        pipe(
          face,
          ink,
          [
            [s * 0.244, -0.044, 0.322],
            [s * 0.323, -0.015, 0.206],
            [s * 0.359, -0.006, 0.02],
          ],
          0.008,
        );
        oval(face, gold, s * 0.24, -0.045, 0.328, 0.021, 0.021, 0.021);
      }
    }
    if (look.glasses)
      pipe(
        face,
        ink,
        [
          [-0.032, -0.05, 0.365],
          [0, -0.038, 0.372],
          [0.032, -0.05, 0.365],
        ],
        0.009,
      );
    oval(face, mix(skin, "#c04d34", 0.17), 0, -0.116, 0.313, 0.035, 0.023, 0.026);
    pipe(
      face,
      mix("#7a302d", ink, 0.28),
      [
        [-0.052, -0.16, 0.306],
        [-0.025, -0.176, 0.302],
        [0, -0.18, 0.301],
        [0.028, -0.175, 0.303],
        [0.052, -0.156, 0.31],
      ],
      0.008,
    );
    // Tapered, swept hair locks with an elliptical cross section along each spline.
    function lock(base, tone, points, width, depth, axis = [0, 0, 1]) {
      const line = new T.CatmullRomCurve3(points.map((p) => new V(...p)));
      const rows = [];
      for (let j = 0; j <= 10; j++) {
        const t = j / 10,
          mid = line.getPoint(t),
          tangent = line.getTangent(t);
        const side = tangent
            .clone()
            .cross(new V(...axis))
            .normalize(),
          out = side.clone().cross(tangent);
        const f = Math.sin(PI * Math.pow(t, 1.23)) ** 0.62 * (1.1 - 0.28 * t);
        rows.push([mid, side.multiplyScalar(width * f), out.multiplyScalar(depth * f)]);
      }
      add(
        base,
        grid(10, 10, (_, a, i) => {
          const [m, l, o] = rows[i];
          return m.clone().addScaledVector(l, Math.sin(a)).addScaledVector(o, Math.cos(a)).toArray();
        }),
        tone,
      );
    }
    const bob = look.hair === 1,
      parted = look.hair === 4,
      cap = look.hat >= 2;
    const highlight = mix(hair, "#cf98a8", 0.075),
      low = mix(hair, ink, 0.21);
    oval(face, low, 0, 0.058, -0.105, 0.789, 0.707, 0.635, 0, 0, 0, 0.92, 26);
    oval(face, hair, 0, 0.208, -0.019, 0.779, 0.463, 0.716, 0, 0, 0, 0.91, 28);
    if (bob) oval(face, low, 0, -0.11, -0.171, 0.757, 0.514, 0.448, 0, 0, 0, 0.6, 24);
    for (let j = -4; j <= 4; j++) {
      const a = j * 0.338,
        x = Math.sin(a),
        z = -Math.cos(a);
      const end = bob ? -0.389 + 0.018 * Math.abs(j) : -0.29 + 0.015 * Math.abs(j) + Math.sin(j * 3.4) * 0.026;
      lock(
        face,
        j % 3 ? hair : highlight,
        [
          [x * 0.13, 0.368, z * 0.17],
          [x * 0.31, 0.245, z * 0.32 - 0.07],
          [x * 0.374, 0.015, z * 0.365 - 0.056],
          [x * (bob ? 0.37 : 0.286), end, z * (bob ? 0.319 : 0.228) - 0.06],
        ],
        0.108,
        bob ? 0.077 : 0.061,
        [x, 0, z],
      );
    }
    for (const s of sides) {
      lock(
        face,
        hair,
        [
          [s * 0.158, 0.347, 0.112],
          [s * 0.318, 0.21, 0.128],
          [s * 0.332, 0.054, 0.146],
          [s * (bob ? 0.347 : 0.307), bob ? -0.396 : -0.136, 0.121],
        ],
        0.076,
        0.095,
      );
      if (bob)
        lock(
          face,
          highlight,
          [
            [s * 0.242, 0.259, 0.093],
            [s * 0.356, 0.034, 0.06],
            [s * 0.362, -0.25, 0.093],
            [s * 0.301, -0.407, 0.138],
          ],
          0.083,
          0.057,
        );
    }
    const bangs = parted
      ? [-0.34, -0.277, -0.194, 0.165, 0.25, 0.347]
      : [-0.334, -0.261, -0.161, -0.073, 0.063, 0.182, 0.285, 0.342];
    bangs.forEach((x, i) => {
      const side = Math.sign(x),
        y = parted ? 0.123 - Math.abs(x) * 0.37 : 0.058 - 0.59 * x * x + 0.032 * Math.sin(i * 2.5);
      const u = parted ? x * 0.15 : x * 0.46 + 0.084;
      lock(
        face,
        i % 3 === 1 ? highlight : hair,
        [
          [u, 0.359, 0.069],
          [u * 0.59 + x * 0.41, 0.287, 0.25 - 0.44 * x * x],
          [x * 0.85, y + 0.086, 0.352 - x * x * 1.34],
          [x, y, 0.335 - x * x * 1.55],
        ],
        parted ? 0.118 : 0.093,
        0.058,
      );
    });
    if (!cap) {
      lock(
        face,
        hair,
        [
          [-0.036, 0.342, -0.057],
          [0.046, 0.428, -0.032],
          [0.169, 0.463, 0.01],
          [0.207, 0.429, 0.022],
        ],
        0.046,
        0.04,
      );
      lock(
        face,
        highlight,
        [
          [0.03, 0.343, -0.022],
          [-0.043, 0.421, 0],
          [-0.129, 0.43, 0.028],
        ],
        0.035,
        0.034,
      );
    }
    const tail = joint(face, 0, cap ? 0.071 : 0.182, cap ? -0.385 : -0.333);
    if (look.hair === 2) {
      oval(tail, accent, 0, 0, 0, 0.231, 0.223, 0.174);
      lock(
        tail,
        hair,
        [
          [0, 0, 0],
          [0.085, 0.094, -0.159],
          [0.16, -0.085, -0.259],
          [0.201, -0.364, -0.275],
          [0.268, -0.449, -0.351],
        ],
        0.183,
        0.138,
        [1, 0, 0],
      );
      for (const s of sides)
        lock(
          tail,
          highlight,
          [
            [0, 0.025, -0.04],
            [0.129 + s * 0.125, 0.025, -0.181],
            [0.184 + s * 0.115, -0.16, -0.275],
            [0.221 + s * 0.078, -0.354, -0.273],
          ],
          0.066,
          0.051,
          [1, 0, 0],
        );
    }
    if (look.hair === 3)
      for (const s of sides) {
        // Tuck twin buns below the brim when a cap is worn.
        const bun = joint(face, cap ? s * 0.044 : 0, cap ? -0.362 : 0, cap ? -0.048 : 0);
        oval(bun, accent, s * 0.289, 0.273, -0.177, 0.233, 0.186, 0.222);
        oval(bun, hair, s * 0.351, 0.347, -0.202, 0.285, 0.274, 0.289, 0, 0, 0, 0.93, 18);
        oval(bun, highlight, s * 0.373, 0.389, -0.116, 0.207, 0.142, 0.142, s * 0.45);
        for (const k of sides)
          oval(bun, accent, s * 0.367 + k * 0.043, 0.273, -0.034, 0.132, 0.082, 0.069, k * 0.44);
        oval(bun, ivory, s * 0.367, 0.273, 0.003, 0.058, 0.055, 0.037);
      }
    if (look.hat === 1) {
      const band = [];
      for (let i = 0; i <= 12; i++) {
        const a = (i * PI) / 12;
        band.push([0.424 * Math.cos(a), 0.463 * Math.sin(a), -0.045]);
      }
      pipe(face, ink, band, 0.033, 10);
      pipe(
        face,
        ivory,
        band.map(([x, y, z]) => [x * 1.047, y * 1.043, z]),
        0.024,
        10,
      );
      for (const s of sides) {
        oval(face, ink, s * 0.4, -0.047, -0.018, 0.146, 0.27, 0.238, 0, 0, 0, 0.75, 18);
        oval(face, ivory, s * 0.462, -0.047, -0.018, 0.122, 0.257, 0.227, 0, 0, 0, 0.76, 20);
        oval(face, accent, s * 0.516, -0.047, -0.018, 0.028, 0.171, 0.16);
        for (const k of sides) rounded(face, ivory, s * 0.532, -0.047, -0.018 + k * 0.023, 0.01, 0.083, 0.017);
        rounded(face, ivory, s * 0.532, -0.047, -0.018, 0.01, 0.016, 0.06);
      }
    } else if (look.hat === 2) {
      form(
        face,
        accent,
        0,
        0,
        -0.018,
        [
          [0.136, 0],
          [0.132, 0.41, 0.398],
          [0.171, 0.427, 0.415],
          [0.241, 0.417, 0.405],
          [0.348, 0.35, 0.34],
          [0.433, 0.232, 0.226],
          [0.474, 0.123, 0.125],
          [0.489, 0],
        ],
        32,
      );
      oval(face, accent, 0, 0.13, 0.331, 0.704, 0.062, 0.452, 0, 0, 0.11, 0.78, 28);
      oval(face, ivory, 0, 0.489, 0, 0.067, 0.041, 0.067);
      for (const s of sides) {
        rounded(face, ivory, s * 0.038, 0.275, 0.379, 0.03, 0.131, 0.028, 0, 0, -0.49);
        oval(face, ink, s * 0.214, 0.265, -0.35, 0.03, 0.033, 0.015, 0, -s * 0.47);
      }
      rounded(face, ivory, 0, 0.272, 0.382, 0.098, 0.028, 0.027);
      rounded(face, ivory, 0, 0.183, -0.429, 0.186, 0.051, 0.024);
    } else if (look.hat === 3) {
      oval(face, accent, 0.025, 0.323, -0.034, 0.935, 0.375, 0.842, -0.14, 0, -0.14, 0.85, 32);
      oval(face, accent, 0.041, 0.503, -0.016, 0.059, 0.083, 0.059, -0.16);
      oval(face, gold, 0.321, 0.278, 0.286, 0.09, 0.095, 0.039, 0, 0.68);
    }

    const varsity = look.top === 0,
      hoodie = look.top === 1;
    const shorts = look.bottom === 2,
      skirt = look.bottom === 1;
    const sleeve = varsity ? ivory : coat;
    const trim = look.topColor === 5 ? ink : gold;
    const twoTone = mix(pants, ivory, 0.16);
    // Ribbing, fitted shoulders, dropped hems and a folded collar.
    oval(upper, skin, 0, 0.51, 0, 0.189, 0.257, 0.183);
    rounded(pelvis, pants, 0, -0.022, 0, 0.424, 0.141, 0.258);
    form(upper, coat, 0, 0, 0, [
      [0.01, 0],
      [0.016, 0.221, 0.154],
      [0.063, 0.249, 0.18],
      [0.105, 0.266, 0.19],
      [0.187, 0.25, 0.18],
      [0.319, 0.254, 0.176],
      [0.422, 0.268, 0.172],
      [0.482, 0.24, 0.148],
      [0.523, 0.142, 0.118],
      [0.532, 0],
    ]);
    oval(upper, dark, 0, 0.031, 0, 0.487, 0.099, 0.34, 0, 0, 0, 0.52);
    if (!hoodie) oval(upper, seam, 0, 0.027, 0, 0.494, 0.017, 0.347, 0, 0, 0, 0.5);
    if (hoodie) {
      oval(upper, dark, 0, 0.432, -0.136, 0.508, 0.282, 0.242);
      oval(upper, coat, 0, 0.466, -0.14, 0.544, 0.254, 0.272);
      oval(upper, coat, 0, 0.48, 0.057, 0.389, 0.144, 0.291);
      rounded(upper, dark, 0, 0.161, 0.166, 0.322, 0.134, 0.054);
      rounded(upper, coat, 0, 0.165, 0.176, 0.316, 0.126, 0.052);
      for (const s of sides) {
        pipe(
          upper,
          ivory,
          [
            [s * 0.058, 0.486, 0.198],
            [s * 0.061, 0.397, 0.187],
            [s * 0.076, 0.322, 0.195],
          ],
          0.008,
        );
        rounded(upper, gold, s * 0.076, 0.322, 0.195, 0.019, 0.045, 0.02);
      }
    } else if (varsity) {
      oval(upper, dark, 0, 0.499, 0, 0.334, 0.104, 0.299);
      oval(upper, ivory, 0, 0.516, 0, 0.332, 0.022, 0.302);
      pipe(
        upper,
        seam,
        [
          [0, 0.026, 0.169],
          [0, 0.116, 0.191],
          [0, 0.331, 0.176],
          [0, 0.432, 0.171],
          [0, 0.513, 0.143],
        ],
        0.011,
      );
      for (let i = 0; i < 5; i++)
        oval(upper, trim, 0.021, 0.081 + i * 0.084, i < 2 ? 0.191 : 0.177, 0.022, 0.022, 0.014);
      for (const s of sides)
        pipe(
          upper,
          ivory,
          [
            [s * 0.106, 0.118, 0.177],
            [s * 0.171, 0.206, 0.135],
          ],
          0.011,
        );
    } else {
      oval(upper, seam, 0, 0.504, 0, 0.292, 0.081, 0.273);
      for (const y of [0.199, 0.248]) oval(upper, seam, 0, y, 0, 0.517, 0.022, 0.375, 0, 0, 0, 0.88, 24);
    }
    // A varsity letter sewn to the left chest.
    const bx = hoodie ? 0 : 0.098,
      by = hoodie ? 0.275 : 0.355,
      bz = hoodie ? 0.181 : 0.163;
    for (const s of sides) rounded(upper, seam, bx + s * 0.025, by, bz - s * bx * 0.08, 0.016, 0.074, 0.014);
    rounded(upper, seam, bx, by, bz, 0.056, 0.014, 0.015, 0, bx * 1.9);
    let pleats;
    if (skirt) {
      const pleat = grid(5, 64, (u, a, j) => {
        const [y, r] = [
          [-0.275, 0],
          [-0.275, 0.331],
          [-0.25, 0.322],
          [-0.173, 0.312],
          [0.013, 0.237],
          [0.032, 0],
        ][j];
        const f = r * (1 + 0.057 * Math.cos(16 * a));
        return [Math.sin(a) * f, y, 0.776 * Math.cos(a) * f];
      });
      pleats = new T.Mesh(pleat, new T.MeshLambertMaterial({ color: pants, side: T.DoubleSide }));
      pleats.userData.base = pleat.attributes.position.array.slice();
      pelvis.add(pleats);
    }
    for (const s of sides) {
      const hip = joint(pelvis, s * 0.119, -0.003),
        knee = joint(hip, 0, -0.322),
        ankle = joint(knee, 0, -0.323);
      legs.push({ hip, knee, ankle, s });
      ankle.rotation.y = 0.115 * s;
      hip.rotation.z = 0.036 * s;
      if (shorts || skirt) {
        oval(hip, skin, 0, -0.192, 0, 0.176, 0.418, 0.194);
        oval(knee, skin, 0, -0.078, -0.002, 0.169, 0.327, 0.183);
        rounded(hip, pants, 0, -0.09, 0, 0.241, skirt ? 0.285 : 0.344, 0.281, s * 0.035);
        if (shorts) rounded(hip, twoTone, 0, -0.235, 0.002, 0.241, 0.044, 0.278, s * 0.035);
        for (const [y, h, r, c] of [
          [-0.228, 0.226, 0.166, ivory],
          [-0.128, 0.033, 0.177, ivory],
          [-0.166, 0.013, 0.171, shoes],
          [-0.193, 0.014, 0.171, shoes],
        ])
          oval(knee, c, 0, y, 0, r, h, r * 1.056, 0, 0, 0, 0.54);
      } else {
        form(hip, pants, 0, 0, 0, [
          [-0.392, 0],
          [-0.366, 0.089, 0.098],
          [-0.318, 0.107, 0.118],
          [-0.231, 0.119, 0.134],
          [-0.106, 0.123, 0.145],
          [0, 0.119, 0.148],
          [0.064, 0.08, 0.086],
          [0.072, 0],
        ]);
        form(knee, pants, 0, 0, 0, [
          [-0.251, 0],
          [-0.242, 0.089, 0.099],
          [-0.193, 0.108, 0.12],
          [-0.155, 0.105, 0.117],
          [-0.094, 0.112, 0.125],
          [0.012, 0.107, 0.116],
          [0.065, 0.074, 0.091],
          [0.071, 0],
        ]);
        rounded(knee, mix(pants, ink, 0.24), 0, -0.224, 0, 0.184, 0.088, 0.211);
        rounded(knee, ivory, 0, -0.282, 0, 0.158, 0.056, 0.16);
        pipe(
          hip,
          twoTone,
          [
            [s * 0.118, -0.069, 0],
            [s * 0.123, -0.176, 0.003],
            [s * 0.11, -0.311, 0],
          ],
          0.007,
        );
        pipe(
          knee,
          twoTone,
          [
            [s * 0.107, 0.003, 0],
            [s * 0.11, -0.093, 0],
            [s * 0.102, -0.19, 0],
          ],
          0.007,
        );
      }
      // Layered trainers with heel tabs, toe caps and contrasting soles.
      rounded(ankle, shoes, 0, -0.101, 0.053, 0.23, 0.046, 0.363);
      rounded(ankle, ivory, 0, -0.074, 0.057, 0.237, 0.072, 0.368);
      rounded(ankle, shoes, 0, -0.017, 0.029, 0.223, 0.156, 0.317);
      oval(ankle, ivory, 0, -0.023, 0.15, 0.217, 0.102, 0.172, 0, 0, 0, 0.69);
      rounded(ankle, ivory, 0, 0.026, -0.128, 0.077, 0.074, 0.021);
      for (let k = 0; k < 3; k++)
        rounded(ankle, ivory, 0, 0.064 - k * 0.013, 0.068 + k * 0.032, 0.128, 0.015, 0.019);
      for (const v of [-1, 1]) rounded(ankle, ivory, v * 0.11, -0.017, 0.013, 0.011, 0.025, 0.123, 0, 0, 0.27);
      const shoulder = joint(upper, s * 0.254, 0.409, 0),
        elbow = joint(shoulder, 0, -0.223, 0),
        hand = joint(elbow, 0, -0.246, 0.015);
      arms.push({ shoulder, elbow, s, hand });
      oval(shoulder, sleeve, 0, -0.064, 0, 0.212, 0.344, 0.237, 0, 0, 0, 0.78, 18);
      oval(
        elbow,
        hoodie || varsity ? sleeve : skin,
        0,
        -0.059,
        0,
        hoodie ? 0.214 : varsity ? 0.198 : 0.147,
        0.288,
        hoodie ? 0.232 : varsity ? 0.207 : 0.151,
        0,
        0,
        0,
        0.77,
        16,
      );
      if (varsity || hoodie) {
        rounded(elbow, coat, 0, -0.17, 0, 0.174, 0.087, 0.187);
        if (varsity) rounded(elbow, ivory, 0, -0.176, 0, 0.179, 0.019, 0.19);
      }
      if (!hoodie)
        for (const k of [-1, 1]) {
          oval(
            shoulder,
            k < 0 ? trim : varsity ? coat : seam,
            0,
            -0.138 + k * 0.023,
            0,
            0.219,
            0.031,
            0.244,
            0,
            0,
            0,
            0.69,
            20,
          );
        }
      oval(hand, skin, 0, 0, 0, 0.151, 0.172, 0.155, 0, 0, 0, 0.85);
      oval(hand, skin, -s * 0.059, 0.018, 0.047, 0.069, 0.093, 0.062);
    }
    const lining = mix(ink, bagColor, 0.31),
      pocket = mix(bagColor, ivory, 0.21);
    if (look.bag === 1) {
      for (const s of sides) {
        pipe(
          upper,
          lining,
          [
            [s * 0.18, 0.084, -0.135],
            [s * 0.199, 0.209, 0.117],
            [s * 0.165, 0.42, 0.144],
            [s * 0.173, 0.503, 0.072],
            [s * 0.169, 0.493, -0.139],
            [s * 0.158, 0.395, -0.233],
          ],
          0.037,
          9,
        );
        pipe(
          upper,
          bagColor,
          [
            [s * 0.195, 0.182, 0.134],
            [s * 0.173, 0.343, 0.163],
            [s * 0.165, 0.46, 0.141],
            [s * 0.175, 0.521, 0.054],
            [s * 0.169, 0.508, -0.134],
            [s * 0.141, 0.396, -0.236],
          ],
          0.029,
          9,
        );
        rounded(upper, lining, s * 0.18, 0.294, 0.189, 0.071, 0.039, 0.028, s * 0.154);
      }
      pipe(
        pack,
        lining,
        [
          [-0.074, 0.167, -0.046],
          [-0.055, 0.259, -0.056],
          [0.054, 0.259, -0.056],
          [0.074, 0.167, -0.046],
        ],
        0.015,
      );
      rounded(pack, lining, 0, -0.009, -0.013, 0.447, 0.465, 0.192);
      rounded(pack, bagColor, 0, -0.012, -0.064, 0.431, 0.457, 0.216);
      rounded(pack, lining, 0, -0.091, -0.129, 0.36, 0.209, 0.135);
      rounded(pack, pocket, 0, -0.099, -0.151, 0.352, 0.181, 0.129);
      rounded(pack, ivory, 0, -0.062, -0.214, 0.273, 0.016, 0.013);
      rounded(pack, lining, 0.116, -0.083, -0.222, 0.02, 0.059, 0.014, -0.136);
      rounded(pack, ivory, 0, 0.081, -0.173, 0.195, 0.091, 0.016);
      // Back patch reads HDU when seen from behind.
      for (const u of [0.074, 0.039, 0.017, -0.042, -0.075])
        rounded(pack, ink, u, 0.081, -0.185, 0.011, 0.051, 0.009);
      rounded(pack, ink, 0.056, 0.081, -0.185, 0.038, 0.01, 0.009);
      for (const y of [0.059, 0.102]) rounded(pack, ink, 0, y, -0.185, 0.031, 0.01, 0.009);
      rounded(pack, ink, -0.014, 0.08, -0.185, 0.01, 0.04, 0.009);
      rounded(pack, ink, -0.059, 0.059, -0.185, 0.031, 0.01, 0.009);
      oval(pack, ivory, 0.209, -0.101, -0.05, 0.092, 0.202, 0.115, 0, 0, 0, 0.63);
      rounded(pack, coat, 0.209, 0.01, -0.05, 0.069, 0.045, 0.069);
    } else if (look.bag === 2) {
      pipe(
        upper,
        lining,
        [
          [0.188, 0.05, -0.17],
          [-0.163, 0.445, -0.182],
          [-0.162, 0.515, 0.074],
          [-0.112, 0.441, 0.158],
          [0.066, 0.242, 0.193],
          [0.21, 0.044, 0.116],
          [0.215, 0.042, -0.141],
        ],
        0.032,
        8,
      );
      rounded(pack, lining, 0, -0.108, -0.034, 0.47, 0.275, 0.15, 0.18);
      rounded(pack, bagColor, 0, -0.104, -0.063, 0.465, 0.267, 0.17, 0.18);
      rounded(pack, pocket, 0, -0.049, -0.146, 0.452, 0.119, 0.042, 0.18);
      rounded(pack, lining, 0.013, -0.099, -0.172, 0.059, 0.095, 0.023, 0.18);
      rounded(pack, gold, 0.014, -0.103, -0.183, 0.039, 0.04, 0.015, 0.18);
    }
    if (look.bag) {
      pipe(
        charm,
        ink,
        [
          [0, 0, 0],
          [0, -0.101, 0],
        ],
        0.008,
      );
      oval(charm, ivory, 0, -0.138, 0, 0.113, 0.096, 0.083);
      for (const s of sides) {
        oval(charm, ivory, s * 0.035, -0.089, 0, 0.038, 0.084, 0.036, -s * 0.27);
        oval(charm, ink, s * 0.02, -0.133, -0.039, 0.012, 0.015, 0.011);
      }
      oval(charm, "#fc777b", 0, -0.149, -0.041, 0.018, 0.012, 0.008);
    }
    for (const [parent, { p, n, c, idx }] of batches) {
      const model = new T.BufferGeometry();
      for (const [k, data] of [
        ["position", p],
        ["normal", n],
        ["color", c],
      ])
        model.setAttribute(k, new T.Float32BufferAttribute(data, 3));
      model.setIndex(idx);
      parent.add(new T.Mesh(model, suitMat));
    }
    const shadow = new T.Mesh(geo.shadow, shadeMat);
    shadow.position.y = 0.074;
    shadow.scale.set(1.38, 0.8, 0.95);
    g.add(shadow);
    return {
      g,
      pelvis,
      pleats,
      upper,
      face,
      tail,
      eyes,
      legs,
      arms,
      pack,
      charm,
      shadow,
      n: -1,
      step: 0,
      weight: 0,
    };
  }
  function dispose(a) {
    if (!a) return;
    a.g.removeFromParent();
    a.pleats?.material.dispose();
    a.g.traverse((o) => {
      if (o.isMesh && o !== a.shadow) o.geometry.dispose();
    });
  }
  function equip() {
    const next = avatar(saved);
    if (player) {
      next.step = player.step;
      next.weight = player.weight;
      dispose(player);
    }
    player = next;
    world.add(player.g);
  }

  const sections = [
    ["套装"],
    ["外貌", "skin", "hair", "hairColor"],
    ["服装", "top", "topColor", "bottom", "bottomColor", "shoes"],
    ["配饰", "hat", "accent", "glasses", "bag", "bagColor"],
  ];
  // Swing the pleated fabric with each thigh. The front and back hems
  // follow the advancing and retreating leg respectively.
  function drape(a) {
    const cloth = a.pleats;
    if (!cloth) return;
    const pos = cloth.geometry.attributes.position,
      base = cloth.userData.base;
    for (let i = 0; i < pos.count; i++) {
      const x = base[3 * i],
        y = base[3 * i + 1],
        z = base[3 * i + 2];
      const left = a.legs[0].hip.rotation.x,
        right = a.legs[1].hip.rotation.x;
      const f = clamp(0.5 + x * 2.8, 0, 1);
      const swing = (1 - f) * left + f * right;
      const fold = smooth(clamp(0.5 + z * 3.55, 0, 1));
      const lift = clamp(-y * 4.7, 0, 1) * (fold * Math.min(0, swing) + (1 - fold) * Math.max(0, swing));
      pos.setXYZ(i, x, y * Math.cos(lift) - z * Math.sin(lift), y * Math.sin(lift) + z * Math.cos(lift));
    }
    pos.needsUpdate = true;
    cloth.geometry.computeVertexNormals();
  }
  let tab = 0,
    angle = 0,
    running = false,
    turn,
    drag,
    active = false;
  const thumbs = [];
  function buildStudio() {
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(31, 1, 0.1, 20);
    scene.add(new T.HemisphereLight("#fff6ff", "#ffeadb", 1.96));
    function softbox(x, y, z, tone, intensity) {
      const l = new T.DirectionalLight(tone, intensity);
      l.position.set(x, y, z);
      scene.add(l);
    }
    softbox(-3, 5, 4, "#fff2df", 1.87);
    softbox(2, 2, -3, "#d6ecff", 2.48);
    softbox(2, 0, 4, "#e0eeff", 0.45);
    const canvas = renderer.domElement;
    canvas.setAttribute("aria-label", "人物试穿预览，左右拖动旋转");
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      drag = e.clientX;
      turn = null;
    };
    canvas.onpointermove = (e) => {
      if (!canvas.hasPointerCapture(e.pointerId)) return;
      angle += (e.clientX - drag) * 0.016;
      drag = e.clientX;
    };
    return { renderer, scene, cam, canvas, actor: null };
  }
  function mannequin(a, angle, run, t) {
    a.g.rotation.y = angle;
    a.g.position.y = 0;
    pose(a, t * 11, run ? 1 : 0, run ? 1 : 0);
    a.upper.position.y = Math.sin(t * 2.2) * 0.009;
    a.face.rotation.y = 0.052 * Math.sin(t * 1.2);
    a.face.rotation.x -= 0.032;
    a.face.rotation.z = 0.036 * Math.sin(t * 0.85);
    for (const { s, shoulder } of a.arms) {
      shoulder.rotation.z = s * (run ? 0.18 : 0.153);
      if (!run) shoulder.rotation.x += s * 0.148;
    }
    a.charm.rotation.z = 0.21 + 0.29 * Math.sin(t * (run ? 11 : 2.45));
    a.tail.rotation.x = 0.17 * Math.sin(t * (run ? 11 : 2.45));
    a.pelvis.rotation.z = run ? 0 : -0.015;
    a.legs[0].hip.rotation.x -= run ? 0 : 0.117;
    a.legs[1].hip.rotation.x += run ? 0 : 0.053;
    drape(a);
    a.shadow.position.y = 0.006;
  }
  function preview() {
    dispose(studio.actor);
    studio.actor = avatar(draft);
    studio.scene.add(studio.actor.g);
  }
  function draw() {
    if (!active || !panel.open) return;
    const { renderer, cam, scene, actor, canvas } = studio;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const pixel = Math.min(devicePixelRatio * 1.35, 2);
    if (canvas.width !== Math.floor(w * pixel) || canvas.height !== Math.floor(h * pixel))
      renderer.setSize(Math.floor(w * pixel), Math.floor(h * pixel), false);
    cam.aspect = w / h;
    cam.position.set(0, 1.32, Math.max(4.55, 2.31 / cam.aspect));
    cam.lookAt(0, 1, 0);
    cam.updateProjectionMatrix();
    if (turn !== null) angle += shortest(turn - angle) * 0.24;
    mannequin(actor, angle, running, clock);
    renderer.render(scene, cam);
  }
  function portraits() {
    if (thumbs.length) return;
    const { renderer, scene, cam, canvas } = studio;
    renderer.setSize(256, 208, false);
    cam.aspect = 256 / 208;
    cam.position.set(0, 1.68, 2.2);
    cam.lookAt(0, 1.515, 0);
    cam.updateProjectionMatrix();
    for (const { look } of presets) {
      const model = avatar(look);
      scene.add(model.g);
      mannequin(model, -0.22, false, 0);
      for (const eye of model.eyes) eye.scale.y = 1;
      renderer.render(scene, cam);
      const image = document.createElement("canvas");
      image.width = 256;
      image.height = 208;
      image.getContext("2d").drawImage(canvas, 0, 0);
      thumbs.push(image);
      dispose(model);
    }
  }
  function controls() {
    const box = $("#closetChoices");
    box.innerHTML = "";
    document
      .querySelectorAll("#closetTabs button")
      .forEach((b, i) => b.setAttribute("aria-pressed", i === tab));
    if (tab === 0) {
      const grid = document.createElement("div");
      grid.className = "outfits";
      presets.forEach(({ title, look }, i) => {
        const b = document.createElement("button");
        b.innerHTML = "<span>" + title + "</span>";
        b.prepend(thumbs[i]);
        b.dataset.preset = i;
        b.onclick = () => {
          draft = { ...look };
          turn = -0.25;
          changed();
        };
        grid.append(b);
      });
      box.append(grid);
    } else
      for (const key of sections[tab].slice(1)) {
        const line = document.createElement("div");
        line.className = "options";
        const title = document.createElement("strong");
        title.textContent = names[key];
        line.append(title);
        const choices = document.createElement("div");
        const colors = swatches[key];
        (colors || cuts[key]).forEach((value, i) => {
          const b = document.createElement("button");
          b.dataset.item = key;
          b.dataset.value = i;
          if (colors) {
            b.style.setProperty("--tint", value);
            b.className = "dye";
            const label = names[key] + " " + (i + 1);
            b.setAttribute("aria-label", label);
          } else b.textContent = value;
          b.onclick = () => {
            draft[key] = i;
            if (key === "bag" || key === "bagColor") turn = PI + 0.38;
            else if (
              key === "hair" ||
              key === "hat" ||
              key === "accent" ||
              key === "glasses" ||
              key === "top" ||
              key === "skin"
            )
              turn = -0.25;
            changed();
          };
          choices.append(b);
        });
        line.append(choices);
        box.append(line);
      }
    syncChoices();
  }
  function syncChoices() {
    for (const b of document.querySelectorAll("[data-item=bagColor]")) b.disabled = !draft.bag;
    for (const b of document.querySelectorAll("[data-item=accent]"))
      b.disabled = !draft.hat && ![2, 3].includes(draft.hair);
    const preset = presets.findIndex((p) => Object.keys(names).every((key) => draft[key] === p.look[key]));
    $("#outfitName").textContent = presets[preset]?.title || "自由搭配";
    document
      .querySelectorAll("[data-preset]")
      .forEach((b) => b.setAttribute("aria-pressed", +b.dataset.preset === preset));
    document
      .querySelectorAll("[data-item]")
      .forEach((b) => b.setAttribute("aria-pressed", draft[b.dataset.item] === +b.dataset.value));
  }
  function changed() {
    preview();
    syncChoices();
    draw();
  }
  function open() {
    if (!ready || race.active || panel.open) return;
    draft = { ...saved };
    running = false;
    tab = 0;
    angle = -0.28;
    turn = null;
    studio ??= buildStudio();
    portraits();
    modal(
      "我的衣柜",
      `<div id="closet">
 <div id="fitting"><div id="outfitName"></div><div id="stage"></div>
 <div id="mirror"><button id="turnLook" title="转身看背面">${icon("spin")} 转身</button><button id="tryRun" aria-pressed="false">${icon("sprint")} 试跑</button></div>
 </div>
 <div id="rack">
 <div id="closetTabs">${sections.map(([name]) => "<button>" + name + "</button>").join("")}</div>
 <div id="closetChoices"></div>
 <div id="closetActions"><button id="restore">还原</button><button id="shuffle">${icon("dice")} 随机搭配</button><button id="wear">保存搭配</button></div>
 </div></div>`,
    );
    active = true;
    $("#stage").append(studio.canvas);
    $("#closetTabs")
      .querySelectorAll("button")
      .forEach(
        (b, i) =>
          (b.onclick = () => {
            if (i === tab) return;
            tab = i;
            controls();
            $("#closetChoices").scrollTop = 0;
          }),
      );
    $("#tryRun").onclick = () => {
      running = !running;
      $("#tryRun").setAttribute("aria-pressed", running);
      $("#tryRun").innerHTML = icon(running ? "pause" : "sprint") + (running ? " 站立" : " 试跑");
    };
    $("#turnLook").onclick = () => {
      turn = Math.cos(angle) > 0 ? PI + 0.22 : -0.25;
    };
    $("#restore").onclick = () => {
      draft = { ...saved };
      turn = -0.25;
      changed();
    };
    $("#shuffle").onclick = () => {
      for (const k of Object.keys(names))
        draft[k] = Math.floor(Math.random() * (swatches[k] || cuts[k]).length);
      turn = -0.25;
      changed();
    };
    $("#wear").onclick = () => {
      saved = { ...draft };
      equip();
      let note = "搭配已保存";
      try {
        localStorage.setItem(storageKey, JSON.stringify(saved));
      } catch {
        note = "已换装，当前浏览器无法长期保存";
      }
      panel.close();
      toast(note);
    };
    panel.addEventListener(
      "close",
      () => {
        active = false;
        dispose(studio.actor);
        studio.actor = null;
        studio.canvas.remove();
        last = performance.now();
      },
      { once: true },
    );
    controls();
    changed();
  }
  // Keep distant walkers instanced. Nearby students share a small set
  // of detailed outfits and use the same joint animation as the player.
  const peers = [];
  const campusLooks = [
    [0, 0, 0, 0, 0, 2, 0],
    [2, 1, 1, 5, 1, 0, 3],
    [0, 0, 0, 0, 0, 0, 0],
    [1, 1, 0, 2, 1, 0, 0],
    [4, 0, 1, 6, 0, 0, 2],
    [3, 1, 1, 1, 2, 0, 4],
    [2, 0, 1, 4, 0, 0, 3],
    [4, 1, 2, 7, 0, 2, 5],
  ];
  function nearby(students) {
    for (const peer of peers) if (peer) peer.g.visible = false;
    for (const a of students) {
      if (!a.g.visible || a.g.position.distanceToSquared(camera.position) > 144) continue;
      const i = a.n === 26 ? 1 : a.n === 27 ? 2 : a.n % 8;
      if (!peers[i]) {
        const [hair, hairColor, top, topColor, bottom, hat, preset] = campusLooks[i];
        peers[i] = avatar({
          ...presets[preset].look,
          hair,
          hairColor,
          top,
          topColor,
          bottom,
          hat,
          glasses: i === 4 ? 1 : 0,
        });
        world.add(peers[i].g);
        peers[i].g.visible = false;
      }
      const peer = peers[i];
      if (peer.g.visible) continue;
      a.g.visible = false;
      peer.g.visible = true;
      peer.g.position.copy(a.g.position);
      peer.g.scale.copy(a.g.scale);
      peer.g.rotation.copy(a.g.rotation);
      peer.n = a.n;
      pose(peer, a.step, 1, 0);
      for (const { s, shoulder } of peer.arms) shoulder.rotation.z = s * 0.15;
      peer.charm.rotation.z = 0.17 + 0.32 * Math.sin(a.step);
      peer.tail.rotation.x = 0.15 * Math.sin(a.step);
      drape(peer);
    }
  }
  // Network outfits use bounded indices only. No remote colours or assets.
  const fields = Object.keys(names);
  return {
    outfit: () => fields.map((k) => saved[k]),
    validOutfit: (values) =>
      Array.isArray(values) &&
      values.length === fields.length &&
      fields.every(
        (k, i) => Number.isInteger(values[i]) && values[i] >= 0 && values[i] < (cuts[k] || swatches[k]).length,
      ),
    friend: (values) => avatar(Object.fromEntries(fields.map((k, i) => [k, values[i]]))),
    dispose,
    open,
    equip,
    draw,
    drape,
    nearby,
    get active() {
      return active && panel.open;
    },
  };
})();
