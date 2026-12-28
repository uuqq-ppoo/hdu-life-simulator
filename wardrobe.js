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
  const suitMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.59, metalness: 0 });
  const ivory = "#fff7e7",
    ink = "#231c30",
    gold = "#ffba41",
    snow = "#fffefe";
  const mix = (a, b, t) => col(a).lerp(col(b), t);
  const power = (v, p) => Math.sign(v) * Math.abs(v) ** p;
  // Paint the iris once per palette. Each eye follows a curved patch on the cheek.
  const eyeMaps = new Map();
  function irisMaterial(tone) {
    if (eyeMaps.has(tone)) return eyeMaps.get(tone);
    const map = canvasTex(384, 320, (c) => {
      const [mid, light] = [
        ["#774330", "#ffbc62"],
        ["#39639b", "#82fafa"],
        ["#784080", "#ffc0dc"],
        ["#206665", "#7ff5bf"],
      ][tone];
      function oval(x, y, w, h, fill, rot = 0) {
        c.fillStyle = fill;
        c.beginPath();
        c.ellipse(x, y, w, h, rot, 0, tau);
        c.fill();
      }
      function gradient(y, h, stops) {
        const g = c.createLinearGradient(0, y, 0, y + h);
        for (const [p, col] of stops) g.addColorStop(p, col);
        return g;
      }
      const border = new Path2D(
        "M41 148 C72 43 222 7 313 97 Q336 122 330 159 C323 262 261 285 179 283 Q66 281 41 148Z",
      );
      c.save();
      c.clip(border);
      c.fillStyle = gradient(64, 205, [
        [0, "#967c91"],
        [0.44, "#fffbf5"],
        [1, "#fff7ed"],
      ]);
      c.fillRect(0, 0, 384, 320);
      oval(182, 151, 107, 135, "#2a172c");
      oval(
        182,
        149,
        94,
        122,
        gradient(70, 204, [
          [0, "#171026"],
          [0.38, "#322439"],
          [0.72, mid],
          [1, light],
        ]),
      );
      c.globalAlpha = 0.38;
      for (let i = 0; i < 19; i++) {
        const a = (i - 9) * 0.136;
        oval(182 + 72 * Math.sin(a), 158 + 94 * Math.cos(a), 2.1, 12 + 5 * Math.sin(i * 2), light, -a);
      }
      c.globalAlpha = 1;
      oval(183, 138, 57, 85, "#21182e");
      oval(177, 122, 40, 47, "#151124");
      oval(149, 111, 32, 24, "#fffefd", -0.48);
      oval(220, 207, 13, 11, "#fff8c6");
      oval(240, 188, 5, 6, "#fff7d6");
      oval(215, 96, 13, 8, "#9eacd8", 0.19);
      oval(107, 179, 8, 9, "#fffafc");
      c.restore();
      c.fillStyle = "#2b1c30";
      c.fill(
        new Path2D(
          "M36 161 C45 55 195 -8 298 65 Q335 91 361 56 Q363 83 341 104 Q353 111 372 97 Q361 129 332 138 C289 46 108 38 36 161Z",
        ),
      );
      c.fill(new Path2D("M235 276 Q310 258 326 188 Q328 264 235 276Z"));
    });
    const mat = new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      alphaTest: 0.08,
      side: T.DoubleSide,
    });
    eyeMaps.set(tone, mat);
    return mat;
  }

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
    let shading = "neutral";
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
        const x = position.getX(i),
          y = position.getY(i),
          z = position.getZ(i);
        const ny = normal.getY(i);
        let f = 0.91 + 0.09 * ny,
          red = 0,
          green = 0,
          blue = 0;
        if (shading === "skin") {
          const heat = Math.exp(-(((Math.abs(x) - 0.207) / 0.075) ** 2 + ((y + 0.138) / 0.042) ** 2));
          const warm = 0.3 * heat + (1 - Math.max(0, ny)) * 0.043;
          f *= 1 - 0.36 * smooth(clamp((y - 0.03) / 0.15, 0, 1));
          red = warm * (1 - shade.r);
          green = -warm * shade.g;
          blue = -warm * shade.b * 0.57;
        } else if (shading === "hair") {
          const ridge = 0.171 + 0.038 * Math.cos(x * 12 + z * 4) + 0.026 * x;
          const sheen = Math.exp(-(((y - ridge) / 0.055) ** 2)) * (0.67 + 0.33 * Math.sin(x * 154 + z * 66));
          const fleck = Math.exp(-(((y - ridge + 0.014) / 0.018) ** 2)) * Math.max(0, Math.cos(x * 91 + z * 92));
          const shine = (0.061 * sheen + 0.046 * fleck + 0.019 * Math.max(0, ny)) * (1 - shade.r * 0.75);
          red = shine;
          green = shine * 0.81;
          blue = shine * 1.2;
          f *= 0.69 + 0.38 * smooth(clamp((y + 0.22) / 0.4, 0, 1));
        } else if (shading === "cloth") {
          f *= 0.86 + 0.14 * clamp((y + 0.07) * 5, 0, 1);
        }
        c.push(shade.r * f + red, shade.g * f + green, shade.b * f + blue);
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
    pelvis.scale.x = 0.92;
    face.scale.set(0.921, 0.865, 0.862);
    face.position.y = 0.864;
    shading = "skin";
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
      80,
    );
    shading = "neutral";
    const blush = mix(skin, "#ed5159", 0.5);
    for (const s of sides) {
      oval(face, skin, s * 0.347, -0.088, 0, 0.126, 0.169, 0.119);
      oval(face, blush, s * 0.366, -0.086, 0.04, 0.065, 0.094, 0.049);
      const eye = joint(face, s * 0.139, -0.061, 0);
      eyes.push(eye);
      const patch = new T.PlaneGeometry(0.216, 0.163, 16, 12),
        pos = patch.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        const x = pos.getX(k),
          y = pos.getY(k),
          u = 0.139 + x,
          v = y - 0.061;
        const z = 0.334 - 0.99 * u * u - 0.96 * u ** 4 - 0.718 * v * v - 0.011 * Math.max(0, -v - 0.09);
        pos.setXYZ(k, s * x, y, z);
      }
      const painted = new T.Mesh(patch, irisMaterial([0, 0, 3, 0, 2, 1, 1, 2][look.hairColor]));
      painted.renderOrder = 1;
      eye.add(painted);
      lock(
        face,
        mix(ink, hair, 0.24),
        [
          [s * 0.064, 0.063, 0.329],
          [s * 0.129, 0.081, 0.307],
          [s * 0.183, 0.081, 0.291],
          [s * 0.22, 0.063, 0.279],
        ],
        0.012,
        0.007,
      );
      for (let i = 0; i < 3; i++) {
        const u = 0.194 + 0.024 * i;
        oval(
          face,
          mix(skin, "#d4645f", 0.59),
          s * u,
          -0.149 + 0.006 * i,
          0.313 - u * u * 1.47,
          0.008,
          0.023,
          0.007,
          -s * 0.46,
          s * 0.76,
        );
      }

      if (look.glasses) {
        const sun = look.glasses === 2;
        const frame = new T.TorusGeometry(0.115, 0.007, 7, 32).scale(1, sun ? 0.72 : 0.94, 1);
        add(face, frame, ink, s * 0.137, -0.058, 0.346, 0, s * 0.19);
        if (sun) {
          oval(face, "#1d2c4c", s * 0.137, -0.058, 0.346, 0.232, 0.173, 0.027, 0, s * 0.19);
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
    shading = "hair";
    const bob = look.hair === 1,
      parted = look.hair === 4,
      cap = look.hat >= 2;
    // A cap compresses the hair above the temples, not the face or accessories.
    const scalp = joint(face);
    if (cap) scalp.scale.set(0.951, 0.868, 0.935);
    const highlight = mix(hair, "#cf98a8", 0.047),
      low = mix(hair, ink, 0.28);
    oval(scalp, low, 0, 0.058, -0.105, 0.789, 0.707, 0.635, 0, 0, 0, 0.92, 26);
    oval(scalp, hair, 0, 0.208, -0.019, 0.779, 0.463, 0.716, 0, 0, 0, 0.91, 28);
    if (bob) oval(scalp, low, 0, -0.11, -0.171, 0.757, 0.514, 0.448, 0, 0, 0, 0.6, 24);
    for (let j = -7; j <= 7; j++) {
      const a = j * 0.212,
        x = Math.sin(a),
        z = -Math.cos(a);
      const end = bob ? -0.389 + 0.018 * Math.abs(j) : -0.29 + 0.015 * Math.abs(j) + Math.sin(j * 2.3) * 0.046;
      lock(
        scalp,
        j % 3 ? hair : highlight,
        [
          [x * 0.13, 0.368, z * 0.17],
          [x * 0.31, 0.245, z * 0.32 - 0.07],
          [x * 0.374, 0.015, z * 0.365 - 0.056],
          [x * (bob ? 0.37 : 0.286), end, z * (bob ? 0.319 : 0.228) - 0.06],
        ],
        0.078,
        bob ? 0.071 : 0.057,
        [x, 0, z],
      );
    }
    for (const s of sides) {
      lock(
        scalp,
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
          scalp,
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
    // Individually swept, overlapping ribbons converge on the part.
    const part = parted ? -0.018 : 0.127;
    const fringe = parted
      ? [-0.341, -0.307, -0.259, -0.18, -0.119, 0.087, 0.154, 0.239, 0.305, 0.349]
      : [-0.35, -0.313, -0.263, -0.215, -0.146, -0.071, -0.018, 0.052, 0.102, 0.172, 0.245, 0.32, 0.347];
    fringe.forEach((x, i) => {
      const s = x < part ? -1 : 1;
      const y = parted
        ? 0.166 - 0.42 * Math.abs(x) + 0.017 * Math.cos(i)
        : 0.123 - 0.84 * x * x + 0.031 * Math.cos(i * 2.52) - 0.013 * (i % 3);
      const u = part * 0.86 + x * 0.14;
      const xx = x * 0.88 + u * 0.12;
      const offset = i % 2 ? 0.011 : 0;
      const tip = 0.367 - x * x * 1.33 + offset;
      const controls = [
        [u, 0.367, 0.084],
        [u * 0.57 + x * 0.43, 0.324 - 0.19 * x * x, 0.251 - 0.48 * x * x],
        [xx, 0.184 + 0.02 * Math.cos(i * 2.52), 0.35 - xx * xx * 1.27 + offset],
        [x + 0.016 * s, y + 0.049, 0.365 - x * x * 1.27 + offset],
        [x - 0.019 * s, y - 0.012, tip],
      ];
      lock(scalp, i % 3 === 0 ? highlight : hair, controls, parted ? 0.081 : 0.062, 0.037, [x * 1.9, 0, 1]);
      if (i % 2 === 1) {
        lock(
          scalp,
          mix(hair, highlight, 0.7),
          [
            [xx, 0.198, 0.369 - xx * xx * 1.24],
            [x + 0.022 * s, y + 0.045, tip + 0.012],
            [x + 0.016 * s, y - 0.031, tip + 0.008],
          ],
          0.011,
          0.008,
          [x * 1.9, 0, 1],
        );
      }
    });
    for (const s of sides) {
      // Short flyaways silhouette the sides, longer layered locks on the back.
      for (let j = 0; j < 4; j++) {
        const z = -0.048 - j * 0.069;
        lock(
          scalp,
          j % 2 ? low : hair,
          [
            [s * 0.243, 0.27, z * 0.69],
            [s * (0.368 - 0.009 * j), 0.11, z],
            [s * (0.384 - 0.014 * j), -0.046, z - 0.021],
            [s * (0.425 - 0.027 * j), -0.163 - 0.021 * j, z - 0.055],
          ],
          0.062,
          0.036,
          [s, 0, -0.32],
        );
      }
      if (!cap)
        for (let j = 0; j < 3; j++) {
          lock(
            scalp,
            j === 1 ? highlight : hair,
            [
              [part, 0.39, -0.04],
              [s * 0.13, 0.403, 0.067 - j * 0.122],
              [s * 0.288, 0.301, 0.116 - j * 0.145],
              [s * 0.362, 0.19, 0.155 - j * 0.18],
            ],
            0.078,
            0.04,
            [s * 0.56, 1, 0],
          );
        }
    }
    if ((bob || look.hair === 2 || look.hair === 3) && !cap) {
      const pin = joint(scalp, -0.292, 0.076, 0.251);
      pin.rotation.y = -0.77;
      for (let i = 0; i < 5; i++) {
        const a = (tau * i) / 5;
        oval(
          pin,
          i % 2 ? ivory : "#ffcad6",
          0.026 * Math.sin(a),
          0.026 * Math.cos(a),
          0.021,
          0.038,
          0.053,
          0.019,
          -a,
        );
      }
      oval(pin, gold, 0, 0, 0.034, 0.035, 0.035, 0.018);
    }

    if (!cap) {
      lock(
        scalp,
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
        scalp,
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
    shading = "neutral";
    if (look.hat === 1) {
      const band = [];
      for (let i = 0; i <= 12; i++) {
        const a = (i * PI) / 12;
        band.push([0.424 * Math.cos(a), 0.463 * Math.sin(a), -0.045]);
      }
      pipe(face, ink, band, 0.04, 12);
      pipe(
        face,
        accent,
        band.map(([x, y, z]) => [x * 1.037, y * 1.023, z - 0.031]),
        0.012,
        8,
      );
      pipe(
        face,
        ivory,
        band.map(([x, y, z]) => [x * 1.047, y * 1.043, z]),
        0.024,
        10,
      );
      for (const s of sides) {
        const ear = joint(face, s * 0.469, -0.047, -0.018);
        add(ear, new T.TorusGeometry(0.109, 0.009, 6, 28), accent, s * 0.028, 0, 0, 0, PI * 0.5);
        for (let i = 0; i < 4; i++)
          rounded(face, ink, s * 0.471, -0.065 + i * 0.017, -0.129, 0.026, 0.007, 0.009);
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
      for (let k = 0; k < 6; k++) {
        const a = (k * PI) / 3;
        pipe(
          face,
          mix(accent, ivory, 0.19),
          [
            [0.415, 0.154],
            [0.419, 0.24],
            [0.351, 0.349],
            [0.236, 0.435],
            [0.123, 0.476],
            [0, 0.49],
          ].map(([r, h]) => [Math.sin(a) * r, h, -0.018 + Math.cos(a) * r * 0.975]),
          0.004,
        );
      }
      for (const s of sides) {
        rounded(face, ivory, s * 0.038, 0.275, 0.379, 0.03, 0.131, 0.028, 0, 0, -0.49);
        oval(face, ink, s * 0.214, 0.265, -0.35, 0.03, 0.033, 0.015, 0, -s * 0.47);
      }
      rounded(face, ivory, 0, 0.272, 0.382, 0.098, 0.028, 0.027);
      rounded(face, ivory, 0, 0.183, -0.429, 0.186, 0.051, 0.024);
    } else if (look.hat === 3) {
      oval(face, accent, 0.025, 0.323, -0.034, 0.935, 0.375, 0.842, -0.14, 0, -0.14, 0.85, 32);
      oval(face, accent, 0.041, 0.503, -0.016, 0.059, 0.083, 0.059, -0.16);
      const flower = joint(face, 0.308, 0.257, 0.302);
      flower.rotation.y = 0.68;
      for (let k = 0; k < 5; k++) {
        const a = (k * tau) / 5;
        oval(flower, "#ff8ea5", 0.034 * Math.sin(a), 0.034 * Math.cos(a), 0, 0.054, 0.084, 0.037, -a);
      }
      oval(flower, gold, 0, 0, 0.017, 0.055, 0.055, 0.031);
    }

    const varsity = look.top === 0,
      hoodie = look.top === 1;
    const shorts = look.bottom === 2,
      skirt = look.bottom === 1;
    const sleeve = varsity ? ivory : coat;
    const trim = look.topColor === 5 ? ink : gold;
    const twoTone = mix(pants, ivory, 0.16);
    shading = "cloth";
    // Ribbing, fitted shoulders, dropped hems and a folded collar.
    oval(upper, skin, 0, 0.577, 0, 0.19, 0.245, 0.183);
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
      oval(upper, seam, 0, 0.528, 0, 0.323, 0.064, 0.281);
      oval(upper, coat, 0, 0.547, 0, 0.285, 0.039, 0.256);
      for (const y of [0.199, 0.248]) oval(upper, seam, 0, y, 0, 0.517, 0.022, 0.375, 0, 0, 0, 0.88, 24);
    }
    // A varsity letter sewn to the left chest.
    const bx = hoodie ? 0 : 0.098,
      by = hoodie ? 0.275 : 0.355,
      bz = hoodie ? 0.181 : 0.163;
    for (const s of sides) rounded(upper, seam, bx + s * 0.025, by, bz - s * bx * 0.08, 0.016, 0.074, 0.014);
    rounded(upper, seam, bx, by, bz, 0.056, 0.014, 0.015, 0, bx * 1.9);
    for (const s of sides) {
      if (varsity) {
        // Folded stand collar, contrasting piping and enamel press studs.
        pipe(
          upper,
          coat,
          [
            [s * 0.014, 0.48, 0.163],
            [s * 0.116, 0.538, 0.126],
            [s * 0.146, 0.549, -0.015],
            [s * 0.084, 0.538, -0.112],
            [0, 0.539, -0.131],
          ],
          0.026,
        );
        pipe(
          upper,
          ivory,
          [
            [s * 0.022, 0.493, 0.184],
            [s * 0.117, 0.557, 0.146],
            [s * 0.159, 0.567, -0.025],
            [0, 0.556, -0.144],
          ],
          0.008,
        );
        pipe(
          upper,
          trim,
          [
            [s * 0.029, 0.055, 0.175],
            [s * 0.114, 0.057, 0.156],
            [s * 0.204, 0.057, 0.101],
            [s * 0.246, 0.057, 0],
          ],
          0.006,
        );
        pipe(
          upper,
          dark,
          [
            [s * 0.117, 0.111, 0.178],
            [s * 0.181, 0.2, 0.137],
          ],
          0.009,
        );
      }
      if (hoodie) {
        pipe(
          upper,
          ivory,
          [
            [s * 0.044, 0.541, 0.181],
            [s * 0.158, 0.557, 0.105],
            [s * 0.193, 0.564, -0.079],
            [s * 0.066, 0.576, -0.207],
          ],
          0.022,
        );
        oval(upper, ink, s * 0.059, 0.484, 0.196, 0.036, 0.034, 0.019);
      }
      if (look.bag === 1)
        pipe(
          upper,
          mix(bagColor, ivory, 0.3),
          [
            [s * 0.189, 0.192, 0.161],
            [s * 0.171, 0.34, 0.19],
            [s * 0.165, 0.456, 0.163],
          ],
          0.007,
        );
    }
    if (varsity) {
      for (let j = 0; j < 5; j++)
        oval(upper, ivory, 0.018, 0.088 + j * 0.083, j < 2 ? 0.201 : 0.186, 0.019, 0.018, 0.013);
      for (let j = 0; j < 3; j++)
        oval(upper, trim, -0.077 - 0.022 * j, 0.35 + 0.014 * j, 0.172 - 0.008 * j, 0.014, 0.034, 0.012, -0.52);
    }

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
      hip.scale.y = 1.105;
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
        const pocket = mix(pants, ink, 0.17);
        rounded(hip, pocket, s * 0.112, -0.183, -0.015, 0.042, 0.164, 0.211, 0, 0, 0.09);
        rounded(hip, twoTone, s * 0.132, -0.136, -0.011, 0.018, 0.028, 0.214, 0, 0, 0.07);
        rounded(hip, trim, s * 0.144, -0.155, -0.055, 0.013, 0.052, 0.022);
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
      for (let j = 0; j < 3; j++) {
        rounded(ankle, shoes, 0, -0.121, -0.067 + j * 0.096, 0.178, 0.017, 0.056);
        rounded(ankle, ivory, s * 0.113, -0.021, 0.089 - j * 0.039, 0.017, 0.062, 0.018, 0, 0, 0.6);
      }
      rounded(ankle, shoes, 0, -0.101, 0.053, 0.23, 0.046, 0.363);
      rounded(ankle, ivory, 0, -0.074, 0.057, 0.237, 0.072, 0.368);
      rounded(ankle, shoes, 0, -0.017, 0.029, 0.223, 0.156, 0.317);
      oval(ankle, ivory, 0, -0.023, 0.15, 0.217, 0.102, 0.172, 0, 0, 0, 0.69);
      rounded(ankle, mix(shoes, ink, 0.27), 0, -0.013, -0.13, 0.182, 0.062, 0.023);
      rounded(ankle, trim, 0, 0.008, -0.151, 0.069, 0.033, 0.014);
      rounded(ankle, ivory, 0, 0.026, -0.128, 0.077, 0.074, 0.021);
      for (let k = 0; k < 3; k++)
        rounded(ankle, ivory, 0, 0.064 - k * 0.013, 0.068 + k * 0.032, 0.128, 0.015, 0.019);
      for (const v of [-1, 1]) rounded(ankle, ivory, v * 0.11, -0.017, 0.013, 0.011, 0.025, 0.123, 0, 0, 0.27);
      const shoulder = joint(upper, s * 0.273, 0.409, 0),
        elbow = joint(shoulder, 0, -0.223, 0),
        hand = joint(elbow, 0, -0.246, 0.015);
      shoulder.scale.y = 1.072;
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
    shading = "neutral";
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
      for (const side of sides) {
        const seam = mix(bagColor, ivory, 0.44);
        pipe(
          pack,
          seam,
          [
            [side * 0.176, -0.154, -0.102],
            [side * 0.193, 0.082, -0.113],
            [side * 0.135, 0.191, -0.119],
            [side * 0.044, 0.2, -0.13],
          ],
          0.008,
        );
        rounded(pack, lining, side * 0.178, 0.014, -0.148, 0.039, 0.075, 0.014, side * 0.12);
        rounded(pack, gold, side * 0.18, 0.011, -0.157, 0.024, 0.03, 0.012, side * 0.12);
      }
      rounded(pack, lining, 0, -0.009, -0.013, 0.447, 0.465, 0.192);
      rounded(pack, bagColor, 0, -0.012, -0.064, 0.431, 0.457, 0.216);
      rounded(pack, lining, 0, -0.091, -0.129, 0.36, 0.209, 0.135);
      rounded(pack, pocket, 0, -0.099, -0.151, 0.352, 0.181, 0.129);
      for (let k = -5; k <= 5; k++) rounded(pack, ivory, k * 0.023, -0.156, -0.207, 0.013, 0.004, 0.006);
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
      // Back pocket zip, enamel campus-mountain patch, stitching and pull cord.
      const tab = joint(pack, -0.073, -0.112, -0.217);
      oval(tab, ink, 0, 0, 0, 0.096, 0.063, 0.014);
      oval(tab, ivory, 0, 0, -0.006, 0.088, 0.055, 0.01);
      oval(tab, coat, 0, 0, -0.01, 0.078, 0.047, 0.009);
      pipe(
        tab,
        ivory,
        [
          [-0.026, -0.009, -0.016],
          [-0.012, 0.011, -0.016],
          [0.003, -0.005, -0.016],
          [0.013, 0.007, -0.016],
          [0.024, -0.01, -0.016],
        ],
        0.003,
      );
      oval(tab, gold, 0.017, 0.011, -0.017, 0.011, 0.011, 0.005);
      pipe(
        pack,
        lining,
        [
          [0.117, -0.081, -0.231],
          [0.116, -0.128, -0.237],
          [0.103, -0.114, -0.234],
          [0.11, -0.082, -0.229],
        ],
        0.005,
      );
      for (const side of sides) {
        pipe(
          pack,
          lining,
          [
            [side * 0.184, -0.17, -0.134],
            [side * 0.191, 0.021, -0.142],
            [side * 0.139, 0.176, -0.133],
            [side * 0.044, 0.202, -0.134],
          ],
          0.007,
        );
        oval(pack, gold, side * 0.156, 0.075, -0.155, 0.024, 0.025, 0.021);
      }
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
    // Fit the foot soles after all animation layers, including slide and land.
    const movingLow = a.pelvis.position.y < 0.6;
    a.pelvis.position.y += movingLow ? 0.045 : 0.084;
    let floor = Infinity;
    for (const { hip, knee, ankle } of a.legs) {
      ankle.updateWorldMatrix(true, false);
      const m = ankle.matrixWorld.elements;
      const dy = m[13] - a.g.position.y;
      const low = dy - 0.127 * m[5] - 0.095 * Math.abs(m[1]) + Math.min(-0.091 * m[9], 0.202 * m[9]);
      floor = Math.min(floor, low);
    }
    const lift = Math.max(0, (0.036 - floor) / a.g.scale.y);
    a.pelvis.position.y += lift;
    a.pack.position.z = movingLow ? -0.177 : -0.221;
    a.pack.rotation.x = movingLow ? 0.19 : 0;
    if (movingLow) {
      a.pack.scale.y = 0.83;
      a.pack.position.y = 0.251;
      a.tail.rotation.x = 0.48;
    } else a.pack.scale.y = 1;
    a.face.rotation.x = clamp(a.face.rotation.x, -0.41, 0.68);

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
    closeup = false,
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
    softbox(-3, 4, 4, "#fff2df", 1.57);
    softbox(2, 3, -3, "#bfdcff", 2.7);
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
    const pixel = Math.min(Math.max(devicePixelRatio * 1.35, 1.8), 2.5);
    if (canvas.width !== Math.floor(w * pixel) || canvas.height !== Math.floor(h * pixel))
      renderer.setSize(Math.floor(w * pixel), Math.floor(h * pixel), false);
    cam.aspect = w / h;
    if (closeup) {
      cam.position.set(0, 1.84, Math.max(2.51, 2.13 / cam.aspect));
      cam.lookAt(0, 1.61, 0);
    } else {
      cam.position.set(0, 1.36, Math.max(4.77, 2.35 / cam.aspect));
      cam.lookAt(0, 1.073, 0);
    }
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
    cam.position.set(0, 1.79, 2.24);
    cam.lookAt(0, 1.624, 0);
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
    document.querySelectorAll("#closetTabs button").forEach((b, i) => b.setAttribute("aria-pressed", i === tab));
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
    closeup = false;
    tab = 0;
    angle = -0.28;
    turn = null;
    studio ??= buildStudio();
    portraits();
    modal(
      "我的衣柜",
      `<div id="closet">
 <div id="fitting"><div id="outfitName"></div><div id="stage"></div>
 <button id="portrait" aria-pressed="false">看细节</button><div id="mirror"><button id="turnLook" title="转身看背面">${icon("spin")} 转身</button><button id="tryRun" aria-pressed="false">${icon("sprint")} 试跑</button></div>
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
    $("#portrait").onclick = () => {
      closeup = !closeup;
      $("#portrait").textContent = closeup ? "看全身" : "看细节";
      $("#portrait").setAttribute("aria-pressed", closeup);
      $("#fitting").classList.toggle("detail", closeup);
    };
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
      for (const k of Object.keys(names)) draft[k] = Math.floor(Math.random() * (swatches[k] || cuts[k]).length);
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
