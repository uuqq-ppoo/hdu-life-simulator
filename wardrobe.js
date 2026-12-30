"use strict";
// All avatar geometry is built locally. Bake each joint's rigid pieces into a
// single coloured mesh so adding piping or embroidery doesn't add draw calls.
const wardrobe = (() => {
  // Keep the original slot names and indices for saved outfits and network packets.
  const swatches = {
    skin: ["#fff3d9", "#fffaf0", "#ffe0ad", "#ffc9b4", "#e5f6ff", "#e5ffd8"],
    hairColor: [
      "#ffbf38",
      "#ff97ac",
      "#64dfbb",
      "#ff9052",
      "#b598f7",
      "#a3c4ed",
      "#4260a6",
      "#fff0cf",
      "#ffd161",
      "#ff9fbc",
    ],
    topColor: [
      "#407fe9",
      "#187875",
      "#ef6740",
      "#ff9fb6",
      "#8463da",
      "#f6bd37",
      "#fff1d4",
      "#263151",
      "#fff9f6",
    ],
    bottomColor: [
      "#243254",
      "#4978ae",
      "#457361",
      "#a87550",
      "#e5d4ac",
      "#754c8e",
      "#efb4c2",
      "#252338",
      "#fff9f6",
    ],
    accent: [
      "#ffba49",
      "#2373f1",
      "#ef563f",
      "#26ab9e",
      "#e498c1",
      "#755dd2",
      "#fffae9",
      "#272d45",
      "#fff7f0",
    ],
    shoes: ["#2656cb", "#0f8c76", "#e44040", "#ee87a6", "#7255ca", "#ffb020", "#fff8ed", "#20283e"],
  };
  swatches.bagColor = swatches.accent;
  const cuts = {
    hair: ["飞羽", "垂耳", "小鳍", "圆耳", "小花"],
    top: ["棒球服", "连帽衫", "运动衫", "绒绒开衫"],
    bottom: ["束脚裤", "百褶裙", "短裤", "木耳边裙"],
    hat: ["嫩芽", "猫耳耳机", "棒球帽", "贝雷帽", "弯檐帽", "兔耳帽"],
    glasses: ["无", "圆框", "墨镜"],
    bag: ["不背", "飞翼书包", "斜挎包"],
  };
  const names = {
    skin: "脸颊底色",
    hair: "蛋壳造型",
    hairColor: "蛋壳颜色",
    top: "上衣",
    topColor: "上衣颜色",
    bottom: "下装",
    bottomColor: "下装颜色",
    hat: "头饰",
    glasses: "眼镜",
    bag: "背包",
    accent: "帽子或嫩芽颜色",
    shoes: "球鞋",
    bagColor: "背包颜色",
  };
  const presets = [
    ["杭电小飞蛋", 0, 0, 0, 0, 0, 0, 0, 4, 0, 1, 1, 0, 0],
    ["草莓奶霜", 1, 1, 9, 3, 8, 3, 6, 5, 0, 0, 8, 6],
    ["蓝莓电波", 4, 2, 5, 1, 0, 2, 0, 1, 0, 1, 6, 0, 1],
    ["樱花布丁", 1, 4, 1, 1, 3, 1, 6, 3, 0, 2, 6, 3],
    ["橘子汽水", 2, 0, 3, 2, 2, 2, 7, 2, 0, 0, 7, 2],
    ["薄荷新芽", 5, 2, 2, 0, 1, 2, 4, 0, 1, 1, 3, 1, 6],
    ["芋泥熊熊", 1, 3, 4, 1, 4, 1, 5, 0, 0, 0, 0, 4],
    ["夜航星", 4, 4, 6, 2, 7, 0, 7, 1, 2, 2, 1, 7],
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
  const suitMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, metalness: 0 });

  // One repeatable fibre texture for every outfit. Mipmaps soften the detail
  // as the camera pulls away.
  function fabricMap() {
    const size = 256,
      bytes = new Uint8Array(size * size * 4);
    let seed = 37;
    function grain() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed >>> 24;
    }
    for (let x = 0; x < size; x++) {
      for (let y = 0; y < size; y++) {
        const i = 4 * (x + y * size);
        bytes[i] = grain();
        bytes[i + 1] = grain();
        bytes[i + 2] = grain();
        bytes[i + 3] = 255;
      }
    }
    const tex = new T.DataTexture(bytes, size, size);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.generateMipmaps = true;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.magFilter = T.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }
  const fibres = fabricMap();
  suitMat.onBeforeCompile = (shader) => {
    shader.uniforms.fibres = { value: fibres };
    const varying = "varying float vFinish; varying vec3 vLocal;\n";
    shader.vertexShader =
      varying +
      "attribute float finish;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n vFinish=finish;vLocal=position;",
      );
    shader.fragmentShader =
      varying +
      "uniform sampler2D fibres;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
      if(vFinish>1.5){
        vec2 uv=vec2(vLocal.x+.53*vLocal.z,vLocal.y-.72*vLocal.z);
        float lint=texture2D(fibres,uv*1.09).r-.5;
        float loop=texture2D(fibres,uv*.375).b-.5;
        float wool=texture2D(fibres,uv*.127).r-.5;
        float density=vFinish>2.5?1.0:.24;
        diffuseColor.rgb*=1.+density*(.48*lint+.35*loop+.096*wool);
      }
    `,
        )
        .replace(
          "#include <opaque_fragment>",
          `

      // Camera-space softboxes keep the vinyl readable under the campus lights.
      vec3 viewDir=normalize(vViewPosition);
      float rim=pow(1.-clamp(dot(normal,viewDir),0.,1.),3.);
      vec3 reflected=reflect(-viewDir,normal);
      float soft=pow(max(0.,dot(reflected,normalize(vec3(-.68,.89,.74)))),6.);
      float key=pow(max(0.,dot(reflected,normalize(vec3(-.59,.85,.62)))),38.);
      float fill=pow(max(0.,dot(reflected,normalize(vec3(.88,.6,.28)))),16.);
      if(vFinish< -2.5){
        outgoingLight+=vec3(.27,.31,.39)*key+vec3(.11,.13,.18)*fill;
      }else if(vFinish< -1.5){
        outgoingLight=outgoingLight*(.92+.11*normal.y)+(.15*soft+.31*key+.18*fill)*vec3(1.,.92,.79);
        outgoingLight+=rim*vec3(.24,.22,.16);
      }else if(vFinish<-.5){
        outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(1.12,.99,.97),.25);
        outgoingLight+=vec3(.13,.058,.036)*rim+.064*soft+.04*key;
      }else if(vFinish>.5) {
        outgoingLight+=vec3(.135,.103,.085)*rim+.072*soft+.038*fill;
      }
      #include <opaque_fragment>
    `,
        );
  };
  const ivory = "#fff7e7",
    ink = "#231c30",
    gold = "#ffba41",
    snow = "#fffefe";
  const mix = (a, b, t) => col(a).lerp(col(b), t);
  const power = (v, p) => Math.sign(v) * Math.abs(v) ** p;
  function outfitColors(look) {
    return Object.fromEntries(Object.entries(swatches).map(([k, v]) => [k, v[look[k]]]));
  }
  // Use the same shell and outfit palette at both levels of detail.
  function studentLook(n) {
    return presets[n === 26 ? 5 : n === 27 ? 0 : n % presets.length].look;
  }
  function studentPalette(n) {
    const look = studentLook(n);
    return { ...look, ...outfitColors(look) };
  }
  function avatar(look) {
    const {
      skin,
      hairColor: shell,
      topColor: coat,
      bottomColor: pants,
      accent,
      shoes,
      bagColor,
    } = outfitColors(look);
    const batches = new Map();
    function joint(parent, x = 0, y = 0, z = 0) {
      const j = new T.Group();
      j.position.set(x, y, z);
      parent?.add(j);
      return j;
    }
    let shading = 0;
    function add(parent, geo, tint, x = 0, y = 0, z = 0, rz = 0, ry = 0, rx = 0) {
      if (!batches.has(parent)) batches.set(parent, { p: [], n: [], c: [], finish: [], idx: [] });
      const { p, n, c, finish, idx } = batches.get(parent),
        offset = p.length / 3;
      geo.rotateX(rx);
      geo.rotateY(ry);
      geo.rotateZ(rz);
      geo.translate(x, y, z);
      const { position, normal } = geo.attributes;
      const shade = col(tint);
      for (let i = 0; i < position.count; i++) {
        finish.push(shading);
        p.push(position.getX(i), position.getY(i), position.getZ(i));
        n.push(normal.getX(i), normal.getY(i), normal.getZ(i));
        const ny = normal.getY(i),
          y = position.getY(i),
          x = position.getX(i);
        let light = 0.92 + 0.1 * ny;
        if (shading === -2) {
          const capShade = look.hat >= 2 ? 0.38 * smooth(clamp((y - 0.295) / 0.155, 0, 1)) : 0;
          light *= 1 - capShade - 0.16 * (1 - smooth(clamp((y + 0.22) / 0.14, 0, 1)));
        }
        if (shading === -3) {
          const tintBase = col(tint).lerp(col("#ad673c"), 0.78 * smooth(clamp((-y + 0.005) / 0.087, 0, 1)));
          c.push(tintBase.r, tintBase.g, tintBase.b);
          continue;
        }
        if (shading === -1) {
          const blush = Math.exp(-(((Math.abs(x) - 0.302) / 0.104) ** 2 + ((y - 0.009) / 0.067) ** 2));
          light *=
            1 -
            0.21 * smooth(clamp((y - 0.246) / 0.16, 0, 1)) -
            0.11 * smooth(clamp((-y - 0.13) / 0.08, 0, 1));
          if (parent === face)
            light *=
              1 - 0.23 * smooth(clamp((Math.hypot(x / 0.491, (y - 0.093) / 0.322) - 0.85) / 0.15, 0, 1));
          c.push(
            shade.r * light + 0.04 * blush,
            shade.g * light * (1 - blush * 0.44),
            shade.b * light * (1 - blush * 0.215),
          );
        } else c.push(shade.r * light, shade.g * light, shade.b * light);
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
    // The face, clothes and hat share a single egg-shaped torso.
    const g = joint(null),
      pelvis = joint(g, 0, 0.905),
      upper = joint(pelvis),
      face = joint(upper);
    const pack = joint(face, 0, -0.11, -0.48),
      charm = joint(pack, -0.235, 0.026, -0.18),
      tail = joint(face, 0, 0.611, 0);
    const legs = [],
      arms = [],
      eyes = [],
      sides = [-1, 1];
    const cream = "#fff8eb",
      pink = "#ff8694",
      cocoa = "#392130",
      rim = mix(shell, ink, 0.2);
    const skirt = look.bottom % 2 === 1,
      fluffy = look.top === 3;
    function radius(y) {
      const t = y / 0.718;
      return 0.589 * Math.sqrt(Math.max(0, 1 - t * t)) * (1 - 0.026 * t);
    }
    function surface(x, y) {
      return 0.91 * Math.sqrt(Math.max(0, radius(y) ** 2 - x * x));
    }
    function belt(parent, color, rows, wave = 0) {
      add(
        parent,
        grid(rows.length - 1, 64, (_, a, i) => {
          const [y, gap, ruffle = 0] = rows[i],
            r = radius(y) + gap + ruffle * Math.cos(14 * a);
          return [r * Math.sin(a), y + wave * ruffle * Math.sin(14 * a), 0.91 * r * Math.cos(a)];
        }),
        color,
      );
    }
    function badge(parent, x, y, z, size, color = cream) {
      for (let i = 0; i < 5; i++) {
        const a = (i * tau) / 5;
        oval(
          parent,
          color,
          x + 0.37 * size * Math.sin(a),
          y + 0.37 * size * Math.cos(a),
          z,
          0.71 * size,
          1.22 * size,
          0.46 * size,
          -a,
        );
      }
      oval(parent, gold, x, y, z + 0.19 * size, 0.66 * size, 0.66 * size, 0.29 * size);
    }
    function letter(parent, x, y, z, size, color) {
      for (const s of sides)
        rounded(parent, color, x + s * 0.31 * size, y, z, 0.235 * size, size, 0.15 * size);
      rounded(parent, color, x, y, z, 0.72 * size, 0.22 * size, 0.14 * size);
    }
    function bow(parent, x, y, z, size, rot = 0) {
      for (const s of sides) {
        oval(
          parent,
          pink,
          x + s * size * 0.49,
          y,
          z,
          size * 0.97,
          size * 0.94,
          size * 0.49,
          rot + s * 0.23,
          0,
          0,
          0.62,
          16,
        );
        oval(
          parent,
          "#ffccd7",
          x + s * size * 0.44,
          y + 0.08 * size,
          z + 0.25 * size,
          size * 0.44,
          size * 0.145,
          size * 0.047,
          rot + s * 0.28,
        );
      }
      oval(parent, "#ffadb9", x, y, z + 0.13 * size, 0.6 * size, 0.63 * size, 0.54 * size);
    }
    shading = -2;
    add(
      face,
      grid(50, 80, (u, a) => {
        const y = 0.718 * Math.sin((u - 0.5) * PI),
          r = radius(y);
        return [Math.sin(a) * r, y, 0.91 * r * Math.cos(a)];
      }),
      shell,
    );
    // A curved inset follows the shell, with a soft raised seam around it.
    function mask(a, k) {
      const x = 0.493 * Math.sin(a) * k * (1 - 0.104 * k * Math.cos(a)),
        y = 0.093 + 0.321 * k * Math.cos(a);
      return [x, y, surface(x, y) + 0.014 + 0.017 * (1 - k * k)];
    }
    shading = -1;
    add(
      face,
      grid(28, 80, (u, a) => mask(a, u)),
      skin,
    );
    shading = 0;
    const seamLine = Array.from({ length: 65 }, (_, i) => mask((tau * i) / 64, 1));
    pipe(face, rim, seamLine, 0.015, 8);
    pipe(
      face,
      mix(shell, ivory, 0.26),
      seamLine.map(([x, y, z]) => [x, y, z + 0.01]),
      0.012,
      8,
    );
    // A little four-point sparkle, like the campus evening lights.
    function spark(parent, x, y, z, size, color) {
      add(
        parent,
        grid(8, 40, (u, a) => {
          const b = (u - 0.5) * PI;
          const r = size * (0.686 + 0.314 * Math.cos(a * 4)) * Math.cos(b);
          return [r * Math.sin(a), r * Math.cos(a), -size * 0.29 * Math.sin(b)];
        }),
        color,
        x,
        y,
        z,
      );
    }
    const expression = look.hair;
    for (const s of sides) {
      const eye = joint(face, s * 0.197, 0.102, surface(0.197, 0.102) + 0.031);
      eye.rotation.y = s * 0.337;
      eyes.push(eye);
      const wink = (expression === 4 && s === 1) || expression === 3;
      if (wink) {
        pipe(
          eye,
          cocoa,
          [
            [-0.059, -0.008, 0],
            [-0.03, 0.018, 0.012],
            [0.0, 0.029, 0.014],
            [0.03, 0.018, 0.012],
            [0.059, -0.008, 0],
          ],
          0.016,
          9,
        );
        for (const k of sides) oval(eye, cocoa, k * 0.059, -0.008, 0, 0.032, 0.032, 0.032);
      } else {
        shading = -3;
        oval(eye, cocoa, 0, 0, 0, 0.146, 0.199, 0.075, 0, 0, 0, 0.855, 32);
        shading = 0;
        oval(eye, "#ffbe50", 0.007, -0.064, 0.03, 0.057, 0.026, 0.011, 0.21);
        oval(eye, snow, -0.021, 0.042, 0.036, 0.049, 0.05, 0.011);
        spark(eye, 0.024, 0.008, 0.039, 0.019, cream);
        oval(eye, ivory, -0.035, -0.037, 0.032, 0.014, 0.014, 0.008);
      }
      const cheek = joint(face, s * 0.31, 0.005, surface(0.31, 0.005) + 0.019);
      cheek.rotation.y = 0.535 * s;
      oval(cheek, "#ff9198", 0, 0, 0, 0.156, 0.071, 0.024, 0, 0, 0, 0.94, 24);
      oval(cheek, snow, -0.047, 0.014, 0.01, 0.014, 0.01, 0.007);
      for (const k of sides) oval(cheek, "#ffdde2", 0.025 * k, 0.003, 0.013, 0.012, 0.032, 0.008, -0.37);
      if (look.glasses) {
        const frame = joint(face, s * 0.2, 0.088, 0.54);
        frame.rotation.y = s * 0.34;
        const dark = look.glasses === 2;
        add(frame, new T.TorusGeometry(0.151, 0.013, 8, 36).scale(1, dark ? 0.75 : 0.94, 1), ink);
        if (dark) {
          oval(frame, "#242342", 0, 0, 0, 0.308, 0.231, 0.031);
          for (const k of [0, 1])
            rounded(frame, "#8087ac", -0.059 + k * 0.05, 0.026, 0.017, 0.022, 0.112, 0.009, -0.58);
        }
        pipe(
          frame,
          ink,
          [
            [s * 0.147, 0, 0],
            [s * 0.22, 0.012, -0.124],
            [s * 0.312, 0.045, -0.32],
          ],
          0.012,
        );
      }
    }
    if (look.glasses)
      pipe(
        face,
        ink,
        [
          [-0.06, 0.094, 0.592],
          [0, 0.113, 0.607],
          [0.06, 0.094, 0.592],
        ],
        0.012,
      );
    const lip = "#6c2f36";
    if (expression === 1 || expression === 3) {
      oval(face, lip, 0, 0.032, 0.564, 0.123, 0.078, 0.024, 0, 0, 0, 0.81, 20);
      oval(face, "#ff8996", 0, 0.015, 0.576, 0.082, 0.037, 0.014);
    } else if (expression === 2) {
      for (const s of sides)
        pipe(
          face,
          lip,
          [
            [0, 0.058, 0.568],
            [s * 0.032, 0.035, 0.568],
            [s * 0.064, 0.054, 0.562],
          ],
          0.009,
        );
    } else {
      pipe(
        face,
        lip,
        [
          [-0.057, 0.056, 0.565],
          [-0.03, 0.034, 0.567],
          [0, 0.029, 0.569],
          [0.03, 0.034, 0.567],
          [0.057, 0.056, 0.565],
        ],
        0.01,
        8,
      );
      for (const s of sides) oval(face, lip, s * 0.057, 0.056, 0.565, 0.02, 0.02, 0.02);
    }
    // Small silhouettes at the temples distinguish the five shell styles.
    shading = 2;
    for (const s of sides) {
      if (expression === 0) {
        for (let j = 0; j < 3; j++)
          oval(
            face,
            cream,
            s * (0.544 - j * 0.008),
            0.282 - j * 0.055,
            0.044,
            0.204 - j * 0.028,
            0.096,
            0.125,
            s * (0.54 - 0.14 * j),
          );
      } else if (expression === 1) {
        oval(face, shell, s * 0.54, 0.177, 0.011, 0.228, 0.353, 0.249, s * 0.21, 0, 0, 0.85, 22);
        oval(face, mix(shell, pink, 0.43), s * 0.567, 0.136, 0.118, 0.119, 0.183, 0.036, s * 0.21);
        if (s === 1) bow(face, 0.513, 0.273, 0.208, 0.092, 0.22);
      } else if (expression === 2) {
        for (let j = 0; j < 3; j++)
          oval(
            face,
            j === 1 ? cream : rim,
            s * (0.526 - 0.013 * j),
            0.179 + j * 0.055,
            0.075,
            0.194,
            0.076,
            0.134,
            s * 0.49,
          );
      } else if (expression === 3) {
        oval(face, shell, s * 0.408, 0.458, -0.065, 0.334, 0.338, 0.218, 0, 0, 0, 1, 24);
        oval(face, mix(ivory, pink, 0.44), s * 0.415, 0.472, 0.03, 0.197, 0.197, 0.056);
      } else {
        oval(face, shell, s * 0.523, 0.201, -0.058, 0.234, 0.321, 0.238, -s * 0.44);
        badge(face, s * 0.558, 0.191, 0.063, 0.063);
      }
    }
    // Hats ride on a springy joint so they tip with each step.
    const cap = look.hat === 2 || look.hat === 4;
    if (cap) {
      const piping = mix(accent, cream, 0.24);
      form(
        tail,
        accent,
        0,
        0,
        -0.025,
        [
          [-0.193, 0],
          [-0.186, 0.494, 0.462],
          [-0.152, 0.498, 0.471],
          [-0.06, 0.477, 0.45],
          [0.036, 0.419, 0.392],
          [0.111, 0.335, 0.312],
          [0.168, 0.2, 0.195],
          [0.197, 0],
        ],
        42,
      );
      for (let j = 0; j < 6; j++) {
        const a = ((j + 0.5) * tau) / 6;
        pipe(
          tail,
          piping,
          [
            [-0.151, 0.498, 0.471],
            [-0.06, 0.478, 0.451],
            [0.036, 0.42, 0.393],
            [0.111, 0.337, 0.314],
            [0.168, 0.202, 0.197],
            [0.196, 0.012, 0.014],
          ].map(([y, w, d]) => [w * Math.sin(a), y, d * Math.cos(a) - 0.025]),
          0.004,
        );
        const r = mix(accent, ink, 0.52);
        oval(tail, r, 0.386 * Math.sin(a), 0.067, 0.36 * Math.cos(a) - 0.025, 0.029, 0.027, 0.029);
      }
      oval(tail, accent, 0, -0.162, 0.327, 0.997, 0.071, 0.551, 0, 0, -0.061, 0.73, 36);
      const line = Array.from({ length: 39 }, (_, i) => {
        const a = PI * (i / 38 - 0.5);
        return [0.495 * Math.sin(a), -0.152 + 0.016 * Math.cos(a), 0.327 + 0.273 * Math.cos(a)];
      });
      pipe(tail, mix(accent, ivory, 0.45), line, 0.008);
      oval(tail, ivory, 0, 0.192, -0.025, 0.094, 0.048, 0.094);
      for (let j = 1; j < 34; j++) {
        const a = PI * (j / 34 - 0.5);
        oval(
          tail,
          cream,
          0.465 * Math.sin(a),
          -0.19 + 0.016 * Math.cos(a),
          0.327 + 0.248 * Math.cos(a),
          0.014,
          0.007,
          0.006,
          0,
          a,
        );
      }
      const patch = joint(tail, 0, -0.027, 0.413);
      patch.rotation.x = -0.51;
      oval(patch, gold, 0, 0, -0.002, 0.286, 0.211, 0.041, 0, 0, 0, 0.67, 26);
      oval(patch, cream, 0, 0, 0.01, 0.252, 0.18, 0.04, 0, 0, 0, 0.67, 26);
      letter(patch, 0, 0, 0.038, 0.126, look.accent >= 6 ? ink : accent);
      rounded(tail, ivory, 0, -0.129, -0.487, 0.238, 0.052, 0.028);
      for (let i = -2; i <= 2; i++)
        oval(tail, mix(accent, ink, 0.48), i * 0.038, -0.129, -0.503, 0.013, 0.013, 0.009);
      rounded(tail, gold, 0.089, -0.129, -0.505, 0.022, 0.058, 0.02);
      if (look.hat === 4) {
        const pin = joint(tail, 0.288, -0.062, 0.34);
        pin.rotation.y = 0.69;
        spark(pin, 0, 0, 0, 0.085, gold);
        spark(pin, 0.063, 0.061, 0.006, 0.036, ivory);
      }
    } else if (look.hat === 1) {
      const band = Array.from({ length: 29 }, (_, j) => [
        0.598 * Math.cos((j * PI) / 28),
        -0.536 + 0.677 * Math.sin((j * PI) / 28),
        0.006,
      ]);
      pipe(tail, accent, band, 0.042, 10);
      for (const s of sides) {
        const ear = joint(tail, s * 0.346, -0.017, 0.021);
        ear.rotation.z = -s * 0.47;
        form(ear, accent, 0, 0, 0, [
          [0, 0],
          [0.012, 0.146, 0.074],
          [0.052, 0.152, 0.079],
          [0.18, 0.064, 0.044],
          [0.201, 0.028, 0.028],
          [0.205, 0],
        ]);
        for (const k of sides) oval(ear, pink, 0, 0.087, 0.071 * k, 0.144, 0.114, 0.021);
        oval(face, accent, s * 0.615, 0.084, 0.042, 0.177, 0.306, 0.306, 0, 0, 0, 0.72, 20);
        oval(face, ivory, s * 0.687, 0.084, 0.042, 0.058, 0.226, 0.223);
        const disc = joint(face, s * 0.715, 0.084, 0.042);
        disc.rotation.y = (s * PI) / 2;
        add(disc, new T.TorusGeometry(0.084, 0.007, 8, 32), gold);
        spark(disc, 0, 0, 0.009, 0.061, look.accent === 6 ? "#87bbff" : accent);
      }
    } else if (look.hat === 3 || look.hat === 5) {
      oval(tail, accent, 0.036, -0.057, -0.051, 1.119, 0.454, 1.009, -0.102, 0, -0.125, 0.821, 40);
      oval(tail, accent, 0.084, 0.166, -0.071, 0.067, 0.082, 0.079, -0.22);
      if (look.hat === 5) {
        for (const s of sides) {
          oval(tail, accent, s * 0.171, 0.235, 0.074, 0.164, 0.451, 0.151, -s * 0.228, 0, 0, 1, 24);
          oval(tail, pink, s * 0.177, 0.272, 0.135, 0.091, 0.261, 0.053, -s * 0.228);
        }
        bow(tail, 0.323, 0.031, 0.397, 0.096);
      } else badge(tail, 0.329, -0.033, 0.409, 0.107);
    } else {
      pipe(
        tail,
        accent,
        [
          [0, 0.072, 0],
          [0, 0.166, 0.006],
          [0.044, 0.23, 0.017],
        ],
        0.023,
      );
      oval(tail, accent, -0.084, 0.18, 0, 0.221, 0.105, 0.119, -0.473);
      oval(tail, mix(accent, ivory, 0.22), 0.102, 0.232, 0.01, 0.259, 0.121, 0.117, 0.593);
    }
    // Layered hems and soft collars wrap the lower third of the shell.
    shading = fluffy ? 3 : 2;
    belt(face, pants, [
      [-0.73, 0],
      [-0.716, 0.078],
      [-0.69, 0.023],
      [-0.66, 0.029],
      [-0.62, 0.033],
      [-0.5, 0.037],
      [-0.421, 0.033],
      [-0.419, -0.009],
    ]);
    if (!skirt)
      belt(face, mix(pants, ivory, 0.34), [
        [-0.599, -0.01],
        [-0.597, 0.036],
        [-0.571, 0.038],
        [-0.57, -0.01],
      ]);
    if (look.bottom === 0) {
      for (const s of sides) rounded(face, pants, 0.229 * s, -0.603, 0.008, 0.368, 0.19, 0.374);
    }
    let pleats = null;
    if (skirt) {
      pleats = joint(face);
      const k = look.bottom === 3 ? 0.043 : 0.024;
      belt(
        pleats,
        pants,
        [
          [-0.591, -0.019],
          [-0.581, 0.199, k],
          [-0.546, 0.152, k],
          [-0.496, 0.089, 0.015],
          [-0.416, 0.029, 0.008],
          [-0.391, 0],
        ],
        0.49,
      );
      belt(
        pleats,
        mix(pants, ivory, 0.52),
        [
          [-0.58, 0.201, k],
          [-0.557, 0.173, k],
        ],
        0.49,
      );
    }
    belt(face, coat, [
      [-0.48, 0],
      [-0.47, 0.049],
      [-0.417, 0.06],
      [-0.349, 0.046],
      [-0.228, 0.046],
      [-0.184, 0.026],
      [-0.182, -0.013],
    ]);
    belt(face, mix(coat, ink, 0.14), [
      [-0.47, 0.05],
      [-0.44, 0.059],
    ]);
    const collar = look.top === 2 ? mix(coat, ink, 0.2) : look.top === 1 ? coat : cream;
    belt(face, collar, [
      [-0.271, 0.029],
      [-0.264, 0.056],
      [-0.226, 0.069],
      [-0.192, 0.058],
      [-0.172, 0.034],
      [-0.183, -0.011],
    ]);
    if (look.top === 0) {
      belt(face, cream, [
        [-0.416, 0.064],
        [-0.398, 0.061],
      ]);
      const patch = joint(face, 0.161, -0.334, surface(0.161, -0.334) + 0.054);
      patch.rotation.set(0.346, 0.269, 0);
      letter(patch, 0, 0, 0, 0.102, ivory);
      for (let j = 0; j < 3; j++) {
        const y = -0.296 - j * 0.059;
        oval(face, ivory, 0, y, surface(0, y) + 0.048, 0.031, 0.031, 0.025);
      }
    } else if (look.top === 1) {
      for (const s of sides)
        pipe(
          face,
          ivory,
          [
            [s * 0.06, -0.218, 0.588],
            [s * 0.077, -0.301, 0.565],
            [s * 0.105, -0.374, 0.537],
          ],
          0.012,
        );
      oval(face, coat, 0, -0.133, -0.513, 0.621, 0.325, 0.249);
    } else if (look.top === 2) {
      for (const y of [-0.33, -0.373])
        belt(face, ivory, [
          [y, 0.052],
          [y + 0.018, 0.052],
        ]);
    } else bow(face, 0, -0.246, 0.606, 0.099);
    const wings = [];
    if (look.bag) {
      const trim = mix(bagColor, ink, 0.23);
      if (look.bag === 1) {
        for (const s of sides)
          pipe(
            face,
            bagColor,
            [
              [s * 0.385, -0.423, 0.378],
              [s * 0.424, -0.214, 0.424],
              [s * 0.541, -0.073, 0.245],
              [s * 0.549, 0.028, -0.217],
              [s * 0.291, -0.019, -0.486],
            ],
            0.038,
            9,
          );
        rounded(pack, trim, 0, 0, -0.044, 0.611, 0.608, 0.201);
        rounded(pack, bagColor, 0, 0.007, -0.114, 0.599, 0.596, 0.211);
        rounded(pack, trim, 0, -0.099, -0.201, 0.506, 0.268, 0.137);
        rounded(pack, mix(bagColor, ivory, 0.29), 0, -0.09, -0.226, 0.491, 0.237, 0.117);
        rounded(pack, cream, 0, -0.044, -0.287, 0.37, 0.017, 0.014);
        rounded(pack, ink, 0.149, -0.068, -0.299, 0.018, 0.061, 0.017, -0.17);
        // The reverse side carries a stitched HDU patch and articulated wings.
        rounded(pack, ivory, 0, 0.142, -0.225, 0.354, 0.129, 0.032);
        letter(pack, 0.103, 0.142, -0.248, 0.078, ink);
        pipe(
          pack,
          ink,
          [
            [0.029, 0.103, -0.247],
            [0.029, 0.18, -0.247],
            [0, 0.18, -0.247],
            [-0.025, 0.165, -0.247],
            [-0.025, 0.124, -0.247],
            [0, 0.103, -0.247],
            [0.029, 0.103, -0.247],
          ],
          0.009,
        );
        pipe(
          pack,
          ink,
          [
            [-0.074, 0.18, -0.247],
            [-0.074, 0.12, -0.247],
            [-0.103, 0.104, -0.247],
            [-0.132, 0.12, -0.247],
            [-0.132, 0.18, -0.247],
          ],
          0.009,
        );
        for (let j = -6; j <= 6; j++) rounded(pack, cream, j * 0.027, -0.161, -0.278, 0.015, 0.007, 0.01);
        for (const s of sides) {
          const wing = joint(pack, s * 0.264, 0.028, -0.143);
          wings.push({ s, wing });
          for (let j = 0; j < 3; j++) {
            const size = 0.331 - j * 0.053;
            oval(
              wing,
              j === 1 ? "#ffefd4" : cream,
              s * (0.122 - 0.02 * j),
              0.073 - 0.095 * j,
              0,
              size,
              0.117,
              0.128,
              s * (0.68 - 0.32 * j),
              0,
              0,
              0.93,
              18,
            );
          }
          oval(wing, gold, 0, 0.001, -0.056, 0.103, 0.103, 0.053);
          spark(wing, 0, 0.001, -0.087, 0.036, cream);
          const clip = joint(face, s * 0.428, -0.326, 0.434);
          clip.rotation.y = s * 0.754;
          rounded(clip, trim, 0, 0, 0, 0.106, 0.074, 0.041);
          rounded(clip, ivory, 0, 0, 0.022, 0.068, 0.032, 0.018);
        }
        pipe(
          pack,
          trim,
          [
            [-0.098, 0.268, -0.04],
            [-0.066, 0.36, -0.044],
            [0.066, 0.36, -0.044],
            [0.098, 0.268, -0.04],
          ],
          0.027,
        );
      } else {
        const strap = Array.from({ length: 25 }, (_, i) => {
          const t = i / 24,
            a = -0.97 + t * 3.8,
            y = -0.178 - 0.196 * Math.sin(PI * t);
          return [(radius(y) + 0.073) * Math.sin(a), y, 0.91 * (radius(y) + 0.074) * Math.cos(a)];
        });
        pipe(face, bagColor, strap, 0.034, 9);
        rounded(pack, bagColor, 0, -0.173, -0.106, 0.645, 0.318, 0.192, 0.18);
        rounded(pack, mix(bagColor, cream, 0.29), 0, -0.118, -0.203, 0.606, 0.152, 0.069, 0.18);
        oval(pack, gold, 0, -0.169, -0.245, 0.073, 0.079, 0.022);
      }
      pipe(
        charm,
        ink,
        [
          [0, 0, -0.066],
          [0, -0.155, -0.119],
        ],
        0.009,
      );
      badge(charm, 0, -0.188, -0.121, 0.075);
    }
    for (const s of sides) {
      const shoulder = joint(upper, 0.554 * s, -0.094, 0.026),
        elbow = joint(shoulder, 0, -0.106, 0),
        hand = joint(elbow, 0, -0.126, 0);
      arms.push({ s, shoulder, elbow, hand });
      oval(shoulder, coat, 0, -0.063, 0, 0.227, 0.251, 0.239, 0, 0, 0, 0.89, 20);
      oval(elbow, cream, 0, -0.024, 0, 0.217, 0.094, 0.231);
      shading = -1;
      oval(hand, skin, 0, 0, 0, 0.223, 0.252, 0.225, 0, 0, 0, 0.91, 20);
      oval(hand, skin, -s * 0.072, 0.018, 0.083, 0.111, 0.109, 0.093);
      shading = 2;
      const hip = joint(pelvis, s * 0.223, -0.466, 0),
        knee = joint(hip, 0, -0.131, 0),
        ankle = joint(knee, 0, -0.127, 0.013);
      legs.push({ s, hip, knee, ankle });
      oval(knee, cream, 0, -0.036, 0, 0.189, 0.205, 0.201);
      oval(ankle, ivory, 0, -0.058, 0.046, 0.356, 0.129, 0.452, 0, 0, 0, 0.681, 24);
      oval(ankle, shoes, 0, 0.003, 0.052, 0.356, 0.199, 0.441, 0, 0, 0, 0.791, 24);
      oval(ankle, ivory, 0, -0.004, 0.197, 0.305, 0.13, 0.179, 0, 0, 0, 0.82, 18);
      for (let k = 0; k < 2; k++)
        rounded(ankle, ivory, 0, 0.093 - k * 0.018, 0.104 + k * 0.044, 0.158, 0.022, 0.031);
      rounded(ankle, ivory, 0, 0.025, -0.159, 0.082, 0.085, 0.029);
      for (const k of sides) {
        rounded(ankle, ivory, s * 0.174, -0.005, 0.012 + k * 0.03, 0.015, 0.078, 0.026, 0, 0, -0.37);
        oval(ankle, mix(shoes, ink, 0.23), k * 0.057, -0.013, 0.282, 0.013, 0.013, 0.011);
      }
      oval(ankle, shoes, 0, 0.026, -0.174, 0.04, 0.04, 0.014);
      ankle.rotation.y = 0.12 * s;
    }
    const cup = fluffy ? joint(arms[0].hand, 0.054, -0.111, -0.028) : null;
    if (cup) {
      form(
        cup,
        "#deb898",
        0,
        0,
        0,
        [
          [-0.127, 0],
          [-0.12, 0.086],
          [0.101, 0.106],
          [0.109, 0],
        ],
        26,
      );
      oval(cup, skin, -0.091, -0.047, 0.034, 0.107, 0.137, 0.143);
      oval(cup, skin, -0.076, -0.026, 0.086, 0.068, 0.059, 0.056);
      oval(cup, snow, 0, 0.116, 0, 0.237, 0.055, 0.237, 0, 0, 0, 0.42, 20);
      for (const s of sides) oval(cup, ink, s * 0.029, 0.019, 0.095, 0.011, 0.021, 0.01);
      pipe(
        cup,
        cocoa,
        [
          [-0.019, -0.006, 0.097],
          [0, -0.019, 0.099],
          [0.019, -0.006, 0.097],
        ],
        0.005,
      );
    }

    for (const [parent, { p, n, c, finish, idx }] of batches) {
      const model = new T.BufferGeometry();
      for (const [k, data] of [
        ["position", p],
        ["normal", n],
        ["color", c],
        ["finish", finish],
      ])
        model.setAttribute(k, new T.Float32BufferAttribute(data, k === "finish" ? 1 : 3));
      model.setIndex(idx);
      parent.add(new T.Mesh(model, suitMat));
    }
    const shadow = new T.Mesh(geo.shadow, shadeMat);
    shadow.position.y = 0.074;
    shadow.scale.set(1.63, 0.8, 1.24);
    g.add(shadow);
    return {
      g,
      pelvis,
      pleats,
      wings,
      cup,
      upper,
      face,
      tail,
      cap,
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

    a.g.traverse((o) => {
      if (o.isMesh && o !== a.shadow) {
        o.geometry.dispose();
        if (o.parent === a.streaks || o.parent === a.sparks) o.material.dispose();
      }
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
  // Pose the single soft shell after applying the common walk, jump and slide.
  function drape(a, resting = false) {
    const { upper, face, legs, pelvis, arms } = a;
    for (const { shoulder } of arms) {
      shoulder.position.y = -0.094;
      shoulder.scale.y = 1;
    }
    if (a.recoiling) pelvis.rotation.set(0, 0, 0);
    pelvis.rotation.x = 0;
    const landing = a === player ? Math.sin((PI * jumpState.landing) / 0.19) : 0;
    const flight = Math.min(1, Math.max(0, 0.074 - a.shadow.position.y));
    const slide = smooth(clamp((0.69 - pelvis.position.y) / 0.34, 0, 1));
    const stride = clamp(legs[1].hip.rotation.x - legs[0].hip.rotation.x, -1, 1);
    const roll = 0.095 * stride * (1 - slide);
    pelvis.position.y = 0.886 + (pelvis.position.y - 0.765) * 0.54 + 0.023 * Math.abs(stride);
    upper.rotation.x = upper.rotation.x * 0.56 - 0.08 * slide;
    upper.rotation.z += roll;
    const stretch = (0.05 * flight - 0.123 * landing - 0.041 * Math.abs(stride)) * (1 - slide);
    // Equal shell radii on all axes, including the side view. Keep limbs outside the scaling joint.
    upper.scale.set(
      1.12 + 0.025 * slide - stretch * 0.49,
      0.92 - 0.36 * slide + stretch,
      1.23 - stretch * 0.38,
    );
    upper.position.y = 0.19 * stretch + 0.009 * Math.sin(clock * 2.1 + a.n) * (1 - Math.abs(stride));
    for (const { s, wing } of a.wings) {
      wing.rotation.z =
        s * (0.03 + 0.098 * Math.sin(clock * 3.8) + 0.29 * Math.abs(stride) + 0.56 * flight + 0.16 * landing);
    }
    face.rotation.x = clamp(face.rotation.x * 0.49, -0.13, 0.16);
    face.rotation.y *= 0.64;
    face.rotation.z *= 0.76;
    a.pack.position.y = -0.107 + Math.abs(stride) * 0.018;
    a.tail.rotation.x = clamp(a.tail.rotation.x * 0.23, -0.05, 0.05);
    a.tail.rotation.z = -roll * 0.51;
    a.tail.position.y = 0.611 + 0.019 * Math.abs(stride) + 0.045 * landing;
    if (a.pleats) a.pleats.rotation.y = 0.12 * stride;
    for (const { shoulder, s } of arms) {
      shoulder.rotation.z += s * 0.375;
      shoulder.rotation.x *= 1.41;
      shoulder.rotation.z += s * (0.17 * Math.abs(stride) + 0.21 * landing);
    }
    if (a.cup) {
      a.cup.visible = resting;
      if (resting) {
        const { shoulder, elbow } = arms[0];
        shoulder.rotation.set(-1.58, 0, -0.19);
        elbow.rotation.x = -0.27;
        a.cup.rotation.set(1.85, 0, 0);
        face.rotation.z += 0.066;
      }
    }
    let minFoot = Infinity;
    for (const { hip, knee, ankle, s } of legs) {
      hip.rotation.x *= 1.2;
      hip.rotation.z = 0.058 * s;
      knee.rotation.x *= 0.79;
      ankle.rotation.x = -0.79 * (hip.rotation.x + knee.rotation.x);
      ankle.updateWorldMatrix(true, false);
      const m = ankle.matrixWorld.elements;
      const low =
        m[13] -
        a.g.position.y -
        0.058 * m[5] +
        0.046 * m[9] -
        Math.hypot(0.176 * m[1], 0.064 * m[5], 0.224 * m[9]);
      minFoot = Math.min(minFoot, low);
    }
    // Plant the support shoe on each step without cancelling jump height.
    const correction = (0.044 - minFoot) / a.g.scale.y;
    pelvis.position.y += Math.max(correction, -0.075 * (1 - slide));
  }
  // The spinning joint carries the outfit. Streaks and sparks stay aligned with travel.
  function roll(a, seconds, impact, bounce = null) {
    a.recoiling = !!bounce;
    if (a.streaks) a.streaks.visible = false;
    if (a.sparks) a.sparks.visible = false;
    if (!seconds && !impact && !a.rolling && !bounce) return;
    a.rolling = !!seconds;
    const phase = 1 - seconds / dashDuration;
    const tuck = smooth(clamp(Math.min(seconds, dashDuration - seconds) / 0.105, 0, 1));
    for (const { hip } of a.legs) hip.scale.setScalar(1 - tuck * 0.84);
    for (const { shoulder } of a.arms) shoulder.scale.setScalar(1 - tuck * 0.76);
    a.tail.position.y += tuck * ((a.cap ? 0.603 : 0.59) - a.tail.position.y);
    a.tail.rotation.x *= 1 - tuck;
    a.tail.scale.y = 1 - tuck * (a.cap ? 0.04 : 0.53);
    a.pack.position.z = -0.48 + tuck * 0.17;
    a.pack.scale.setScalar(1 - tuck * 0.48);
    if (seconds) {
      a.pelvis.rotation.x = phase * tau * 11;
      a.pelvis.position.y += (0.793 - a.pelvis.position.y) * tuck;
      a.upper.rotation.set(0, 0, 0);
      a.face.rotation.set(0, 0, 0);
      a.upper.scale.set(1.12, 0.92, 1.23);
      if (!a.streaks) {
        a.streaks = new T.Group();
        a.g.add(a.streaks);
        for (let i = 0; i < 9; i++) {
          const arc = new T.Mesh(
            new T.TorusGeometry(0.793, i % 2 ? 0.012 : 0.021, 5, 23, 1.58),
            new T.MeshBasicMaterial({
              color: i % 2 ? 0xffea89 : 0x9bfbff,
              transparent: true,
              opacity: 0.86,
              depthWrite: false,
            }),
          );
          arc.position.y = 0.82;
          arc.rotation.order = "YXZ";
          a.streaks.add(arc);
        }
      }
      a.streaks.visible = true;
      a.streaks.children.forEach((arc, i) => {
        if (i < 3) {
          arc.rotation.set(0, PI / 2 + (i - 1) * 0.49, -phase * 55 + i * 2.1);
          arc.scale.setScalar(tuck);
        } else {
          const q = (phase * 10 + (i - 3) / 6) % 1;
          arc.rotation.set(0, 0, 3.95 + (i % 2 ? -1 : 1) * 1.82 + q * 0.38);
          arc.position.z = -q * 2.2;
          arc.scale.setScalar((0.9 + q * 0.38) * tuck);
          arc.material.opacity = (1 - q) * 0.87;
        }
      });
    }
    if (bounce) {
      const { age, duration, x, z, force } = bounce;
      const t = age - squashTime;
      const p = clamp(t / duration, 0, 1);
      const lift = Math.sin(PI * p);
      const squash =
        Math.max(0, 1 - Math.abs(t + 0.016) / 0.06) + 0.65 * Math.max(0, 1 - Math.abs(t - duration) / 0.077);
      a.upper.scale.set(1.12 + squash * 0.2, 0.92 - squash * 0.27 + lift * 0.08, 1.23 + squash * 0.19);
      a.pelvis.position.y -= squash * 0.145;
      // The spin axis is perpendicular to the impulse in the avatar's local frame.
      const angle = Math.atan2(x, z) - a.g.rotation.y;
      const turn = force >= 8 ? tau * smooth(p) : 0.94 * lift;
      a.pelvis.quaternion.setFromAxisAngle(new V(Math.cos(angle), 0, -Math.sin(angle)), turn);
      for (const arm of a.arms) arm.shoulder.rotation.z = arm.s * (0.63 + 1.36 * lift);
      for (const eye of a.eyes) eye.scale.y *= 1 - 0.92 * clamp(squash * 1.4, 0, 1);
      a.shadow.scale.set(1.62 - 0.21 * bounce.y, 0.8, 1.21 - 0.16 * bounce.y);
    }
    if (impact) {
      const p = 1 - impact / 0.42;
      a.upper.rotation.z += Math.sin(p * tau) * 0.38 * (1 - p);
      if (!a.sparks) {
        a.sparks = new T.Group();
        a.g.add(a.sparks);
        for (let i = 0; i < 10; i++) {
          a.sparks.add(
            new T.Mesh(
              new T.OctahedronGeometry(1),
              new T.MeshBasicMaterial({ color: i % 2 ? 0xffba22 : 0xfffaad }),
            ),
          );
        }
      }
      a.sparks.visible = true;
      a.sparks.children.forEach((spark, i) => {
        const b = (tau * i) / 10;
        const d = 0.63 + 0.84 * p;
        spark.position.set(Math.sin(b) * d, 1.07 + Math.cos(b) * 0.83 * d + 0.39 * Math.sin(p * PI), -0.4);
        spark.scale.set(0.1 * (1 - p), 0.28 * (1 - p), 0.1 * (1 - p));
        spark.rotation.z = -b;
      });
    }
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
    scene.add(new T.HemisphereLight("#fff6ff", "#ffeadb", 1.72));
    function softbox(x, y, z, tone, intensity) {
      const l = new T.DirectionalLight(tone, intensity);
      l.position.set(x, y, z);
      scene.add(l);
    }
    softbox(-3, 4, 4, "#fff2df", 1.28);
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
    a.face.rotation.y = 0.052 * Math.sin(t * 1.2);
    a.face.rotation.x -= 0.025;
    a.face.rotation.z = 0.062 + 0.036 * Math.sin(t * 0.85);
    for (const { s, shoulder } of a.arms) {
      shoulder.rotation.z = s * (run ? 0.18 : 0.153);
      if (!run) shoulder.rotation.x += s * 0.148;
    }
    a.charm.rotation.z = 0.21 + 0.29 * Math.sin(t * (run ? 11 : 2.45));
    a.tail.rotation.x = 0.17 * Math.sin(t * (run ? 11 : 2.45));
    a.pelvis.rotation.z = run ? 0 : -0.015;
    // A short wave when standing in the wardrobe.
    const wave = Math.max(0, Math.cos(1.21 * t - 0.92)) ** 4;
    if (!run) {
      a.arms[1].shoulder.rotation.z += wave * (1.87 + 0.29 * Math.sin(t * 13));
      a.face.rotation.z += 0.067 * wave;
    }
    a.legs[0].hip.rotation.x -= run ? 0 : 0.117;
    a.legs[1].hip.rotation.x += run ? 0 : 0.053;
    drape(a, !run);
    a.shadow.position.y = 0.046;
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
      cam.position.set(0, 1.25, Math.max(2.78, 2.68 / cam.aspect));
      cam.lookAt(0, 1.015, 0);
    } else {
      cam.position.set(0, 1.21, Math.max(4.14, 3.15 / cam.aspect));
      cam.lookAt(0, 0.905, 0);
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
    cam.position.set(0, 1.37, 2.92);
    cam.lookAt(0, 1.066, 0);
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
    angle = -0.17;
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
  // Keep distant walkers instanced. Build nearby walkers lazily so two matching outfits can stand together.
  const peers = [];
  function nearby(students) {
    for (const peer of peers) if (peer) peer.g.visible = false;
    for (const a of students) {
      if (!a.g.visible || a.g.position.distanceToSquared(camera.position) > (a.reaction ? 484 : 144))
        continue;
      const i = a.n;
      if (!peers[i]) {
        peers[i] = avatar(studentLook(i));
        world.add(peers[i].g);
        peers[i].g.visible = false;
      }
      const peer = peers[i];

      a.g.visible = false;
      peer.g.visible = true;
      peer.g.position.copy(a.g.position);
      peer.g.scale.copy(a.g.scale);
      peer.g.rotation.copy(a.g.rotation);
      peer.n = a.n;
      pose(peer, a.step, 1, 0);
      const nearby = peer.g.position.distanceToSquared(point) < 14;
      const wave = nearby ? Math.max(0, Math.cos(1.32 * clock + i)) ** 4 : 0;
      for (const { s, shoulder } of peer.arms)
        shoulder.rotation.z = s * 0.15 + (s === 1 ? wave * (1.86 + 0.27 * Math.sin(clock * 13)) : 0);
      peer.charm.rotation.z = 0.17 + 0.32 * Math.sin(a.step);
      peer.tail.rotation.x = 0.15 * Math.sin(a.step);
      const b = a.reaction;
      peer.shadow.position.y = 0.074 - (b?.y || 0) / a.g.scale.y;
      drape(peer);
      if (b && b.age < squashTime + b.duration + b.hop) roll(peer, 0, Math.max(0, 0.42 - b.age), b);
      else if (peer.recoiling) {
        roll(peer, 0, 0);
        peer.shadow.scale.set(1.63, 0.8, 1.24);
      }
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
        (k, i) =>
          Number.isInteger(values[i]) && values[i] >= 0 && values[i] < (cuts[k] || swatches[k]).length,
      ),
    friend: (values) => avatar(Object.fromEntries(fields.map((k, i) => [k, values[i]]))),
    dispose,
    open,
    equip,
    draw,
    drape,
    roll,
    nearby,
    studentPalette,
    get active() {
      return active && panel.open;
    },
  };
})();
