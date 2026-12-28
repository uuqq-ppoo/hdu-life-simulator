"use strict";
// All avatar geometry is built locally. Bake each joint's rigid pieces into a
// single coloured mesh so adding piping or embroidery doesn't add draw calls.
const wardrobe = (() => {
  const swatches = {
    skin: ["#ffdabd", "#ffe1c7", "#edac80", "#c27d58", "#85513d", "#603930"],
    hairColor: [
      "#503444",
      "#804436",
      "#a65e37",
      "#ecb969",
      "#8a658f",
      "#b3b9ce",
      "#223c64",
      "#db859e",
      "#795444",
      "#99654f",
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
    accent: ["#ffba49", "#2373f1", "#ef563f", "#26ab9e", "#e498c1", "#755dd2", "#fffae9", "#272d45", "#fff7f0"],
    shoes: ["#2656cb", "#0f8c76", "#e44040", "#ee87a6", "#7255ca", "#ffb020", "#fff8ed", "#20283e"],
  };
  swatches.bagColor = swatches.accent;
  const cuts = {
    hair: ["蓬松短发", "微卷短发", "高马尾", "双丸子", "中分"],
    top: ["棒球服", "连帽衫", "运动衫", "绒绒开衫"],
    bottom: ["束脚裤", "百褶裙", "短裤", "木耳边裙"],
    hat: ["不戴", "猫耳耳机", "棒球帽", "贝雷帽", "弯檐帽", "兔耳帽"],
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
    ["白桃拿铁", 1, 0, 8, 3, 8, 2, 8, 4, 0, 0, 8, 6],
    ["草莓奶霜", 1, 1, 9, 3, 8, 3, 6, 5, 0, 0, 8, 6],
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
  const suitMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0 });

  // One repeatable fibre texture for every outfit. Mipmaps soften the detail
  // as the camera pulls away. The second channel runs along the hair splines.
  function fabricMap() {
    const size = 256,
      bytes = new Uint8Array(size * size * 4);
    let seed = 37;
    function grain() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed >>> 24;
    }
    for (let x = 0; x < size; x++) {
      const fibre = grain();
      for (let y = 0; y < size; y++) {
        const i = 4 * (x + y * size);
        bytes[i] = grain();
        bytes[i + 1] = fibre;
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
    const varying = "varying vec3 vFinish; varying vec3 vLocal;\n";
    shader.vertexShader =
      varying +
      "attribute vec3 finish;\n" +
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
      if(vFinish.x>1.5){
        vec2 uv=vec2(vLocal.x+.53*vLocal.z,vLocal.y-.72*vLocal.z);
        float lint=texture2D(fibres,uv*1.09).r-.5;
        float loop=texture2D(fibres,uv*.375).b-.5;
        float wool=texture2D(fibres,uv*.127).r-.5;
        float density=vFinish.x>2.5?1.0:.24;
        diffuseColor.rgb*=1.+density*(.48*lint+.35*loop+.096*wool);
      }else if(vFinish.x>.5){
        float along=vFinish.z;
        float across=vFinish.y+.009*sin(7.*along+vFinish.y*12.);
        float fine=texture2D(fibres,vec2(across*.56,along)).g-.5;
        float coarse=texture2D(fibres,vec2(across*.173,along)).g-.5;
        float glint=exp(-pow(abs((vLocal.y-.129-.022*cos(vLocal.x*15.))*31.),2.));
        diffuseColor.rgb*=1.+.67*fine+.35*coarse;
        diffuseColor.rgb+=vec3(.088,.062,.045)*glint*(.8+fine+coarse);
      }
    `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
      float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      if(vFinish.x<-.5){
        outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(1.12,.99,.97),.27);
        outgoingLight+=vec3(.13,.058,.036)*rim;
      }else if(vFinish.x>.5) {
        outgoingLight+=vec3(.135,.103,.085)*rim;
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
  // Paint the iris once per palette. Each eye follows a curved patch on the cheek.
  const eyeMaps = new Map();
  function irisMaterial(tone) {
    if (eyeMaps.has(tone)) return eyeMaps.get(tone);
    const map = canvasTex(384, 320, (c) => {
      const [mid, light] = [
        ["#874536", "#ffa66c"],
        ["#39639b", "#82fafa"],
        ["#784080", "#ffc0dc"],
        ["#206665", "#7ff5bf"],
        ["#b73e3e", "#ff9793"],
      ][tone];

      const dot = (x, y, r, h, fill, angle = 0) => {
        c.fillStyle = fill;
        c.beginPath();
        c.ellipse(x, y, r, h, angle, 0, tau);
        c.fill();
      };
      const path = (d, fill) => {
        c.fillStyle = fill;
        c.fill(new Path2D(d));
      };

      const glass = c.createLinearGradient(0, 34, 0, 291);
      for (const [k, color] of [
        [0, "#2d1819"],
        [0.27, "#46201f"],
        [0.66, mid],
        [1, light],
      ])
        glass.addColorStop(k, color);
      const white = c.createRadialGradient(187, 186, 72, 187, 153, 157);
      white.addColorStop(0, "#fff8f3");
      white.addColorStop(0.76, "#fff5ee");
      white.addColorStop(1, "#ad7970");
      dot(192, 167, 146, 133, white);
      dot(180, 167, 116, 131, "#6c3033");
      dot(180, 167, 108, 125, glass);
      for (let i = -10; i <= 10; i++) {
        const a = i * 0.128;
        dot(180 + 86 * Math.sin(a), 167 + 100 * Math.cos(a), 2 + (i % 3), 11 + (i % 6), "#fff4b840", -a);
      }
      for (let i = -28; i <= 28; i++) {
        const a = i * 0.065,
          r = 89 + 7 * Math.sin(i * 23.32);
        dot(180 + r * Math.sin(a), 165 + r * Math.cos(a), 1.17, 17 + 6 * Math.sin(i * 37), "#ffcbaf39", -a);
      }
      const pupil = c.createRadialGradient(177, 148, 33, 177, 145, 69);
      pupil.addColorStop(0, "#251618");
      pupil.addColorStop(0.85, "#391b18");
      pupil.addColorStop(1, "#4e171580");
      dot(178, 145, 57, 71, pupil);
      const reflection = c.createLinearGradient(0, 50, 0, 193);
      reflection.addColorStop(0, "#fff0dc06");
      reflection.addColorStop(0.7, "#ffdace26");
      reflection.addColorStop(1, "#ffc7bf00");
      dot(174, 119, 102, 71, reflection);
      c.shadowColor = "#fff8ea";
      c.shadowBlur = 13;
      dot(179, 96, 96, 52, "#faf2fc11");
      dot(232, 98, 20, 19, "#ffffff");
      c.shadowBlur = 0;
      dot(245, 89, 8, 9, "#fffbf3");
      dot(102, 202, 8, 8, "#ffffffa8");
      dot(175, 261, 27, 10, "#ffc2af64");
      dot(207, 253, 5, 5, "#fff4dabb");
      path(
        "M37 175 C33 1 266 -46 336 104 Q350 119 365 109 Q361 125 344 130 L351 193 C301 0 73 3 37 175",
        "#53312c",
      );
      for (let i = 0; i < 7; i++) {
        const a = i * 0.147 + 0.51;
        const x = 192 + 154 * Math.sin(a),
          y = 173 - 145 * Math.cos(a);
        path("M" + x + " " + y + "q15 3 21 -14 q-4 18 -21 20", "#713733cc");
      }
      path("M62 81 Q153 -34 290 43 Q154 -20 62 81", "#b46a5b");
      path("M263 49 Q299 67 309 39 Q311 60 302 71 Q319 89 337 69 Q336 88 320 94Z", "#69322d");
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
    let hairWidth = 0,
      shading = "neutral",
      tuckHair = false;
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
      const materialKind =
        shading === "skin"
          ? -1
          : hairWidth
            ? 1
            : shading === "cloth" && tint === coat && look.top === 3 && look.bottom === 3
              ? 3
              : (shading === "cloth" && tint !== skin) || tint === accent || tint === ivory
                ? 2
                : 0;
      for (let i = 0; i < position.count; i++) {
        finish.push(
          materialKind,
          hairWidth * 4 * Math.sin((tau * (i % 14)) / 14),
          hairWidth ? Math.floor(i / 14) / (position.count / 14 - 1) : 0,
        );

        if (tuckHair) {
          const factor = 1 - 0.182 * smooth(clamp((position.getY(i) - 0.193) / 0.113, 0, 1));
          position.setX(i, position.getX(i) * factor);
          position.setZ(i, position.getZ(i) * factor);
        }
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
          const heat = Math.exp(-(((Math.abs(x) - 0.217) / 0.095) ** 2 + ((y + 0.156) / 0.058) ** 2));
          const warm = (0.095 + 0.31 * shade.r) * heat + (1 - Math.max(0, ny)) * 0.043;

          red = warm * (1 - shade.r);
          green = -warm * shade.g;
          blue = -warm * shade.b * 0.51;
          const orbit = Math.exp(-(((Math.abs(x) - 0.149) / 0.109) ** 2 + ((y + 0.031) / 0.081) ** 2));
          const center = Math.exp(-((x / 0.187) ** 2 + ((y + 0.132) / 0.155) ** 2));
          const lipGlow = Math.exp(-((x / 0.057) ** 2 + ((y + 0.176) / 0.023) ** 2));
          f = 1.013 + 0.13 * center - 0.28 * orbit - 0.43 * smooth(clamp((y + 0.016) / 0.121, 0, 1));
          red += 0.076 * orbit + 0.061 * lipGlow;
          green -= shade.g * (0.18 * lipGlow + 0.056 * orbit);
          blue -= shade.b * 0.1 * lipGlow;
        } else if (shading === "hair") {
          const ridge = 0.174 + 0.034 * Math.cos(9 * x - 2 * z);
          const sheen = Math.exp(-(((y - ridge) / 0.057) ** 2)) * (0.78 + 0.22 * Math.sin(55 * x + 50 * z));
          const shine = (0.041 * sheen + 0.013 * Math.max(0, ny)) * (1 - shade.r * 0.7);
          red = shine;
          green = shine * 0.63;
          blue = shine * 0.74;
          f *=
            (0.73 + 0.34 * smooth(clamp((y + 0.19) / 0.41, 0, 1))) *
            (look.hat >= 2 ? 1 - 0.43 * smooth(clamp((y - 0.135) / 0.102, 0, 1)) : 1);
        } else if (shading === "cloth") {
          f *= 0.94 + 0.06 * ny;
          if (parent === upper) {
            f *= 1 - 0.29 * smooth(clamp((y - 0.375) / 0.167, 0, 1));
            if (look.top === 3 && tint !== coat)
              f *= 1 - 0.21 * smooth(clamp((Math.abs(x) - 0.03) / 0.081, 0, 1));
          }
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

    pelvis.scale.set(0.86, 0.78, 0.83);
    face.scale.set(1.21, 1.29, 1.23);
    face.position.y = 0.998;
    shading = "skin";
    // Sample the same cheek profile for the skin, painted eyes and tiny facial details.
    const contour = new T.CatmullRomCurve3(
      [
        [0, -0.317, 0.052],
        [0.139, -0.301, 0.194],
        [0.257, -0.25, 0.281],
        [0.331, -0.178, 0.321],
        [0.357, -0.097, 0.335],
        [0.359, 0.022, 0.333],
        [0.34, 0.126, 0.305],
        [0.276, 0.242, 0.25],
        [0.177, 0.313, 0.159],
        [0, 0.352, 0],
      ].map((p) => new V(...p)),
    );
    const cheeks = contour.getPoints(64).map(({ x, y, z }) => [y, x, z - 0.042, 0.042]);
    cheeks[cheeks.length - 1][2] = 0;
    function surface(x, y) {
      const i = cheeks.findIndex((p) => p[0] >= y),
        a = cheeks[i - 1],
        b = cheeks[i];
      const t = (y - a[0]) / (b[0] - a[0]);
      const w = a[1] * (1 - t) + b[1] * t,
        d = a[2] * (1 - t) + b[2] * t;
      return 0.042 + d * Math.sqrt(Math.max(0, 1 - (x / w) ** 2));
    }
    // Blend the bridge and nose into the cheek mesh for a smooth profile.
    add(
      face,
      grid(cheeks.length - 1, 128, (_, a, i) => {
        const [y, w, d, z] = cheeks[i],
          x = w * Math.sin(a);
        const nose = Math.cos(a) > 0 ? 0.017 * Math.exp(-((x / 0.023) ** 2 + ((y + 0.116) / 0.02) ** 2)) : 0;
        return [x, y, z + d * Math.cos(a) + nose];
      }),
      skin,
    );
    shading = "neutral";
    const blush = mix(skin, "#ff6678", 0.44);
    for (const s of sides) {
      oval(face, skin, s * 0.35, -0.103, 0.064, 0.149, 0.183, 0.126, 0, 0, 0, 1, 24);
      oval(face, blush, s * 0.377, -0.096, 0.111, 0.07, 0.101, 0.041, 0, 0, 0, 1, 20);
      const eye = joint(face, s * 0.146, -0.056, 0);
      eyes.push(eye);
      const patch = new T.PlaneGeometry(0.228, 0.181, 18, 14),
        pos = patch.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        const x = pos.getX(k),
          y = pos.getY(k);
        pos.setXYZ(k, s * x, y, surface(0.146 + x, -0.056 + y) + 0.004);
      }
      const painted = new T.Mesh(patch, irisMaterial([0, 0, 3, 0, 2, 1, 1, 2, 4, 4][look.hairColor]));
      painted.renderOrder = 1;
      eye.add(painted);

      lock(
        face,
        mix(hair, ink, 0.16),
        [
          [0.081, 0.064],
          [0.134, 0.081],
          [0.186, 0.075],
          [0.22, 0.054],
        ].map(([x, y]) => [x * s, y, surface(x, y) + 0.004]),
        0.011,
        0.005,
      );
      for (let i = 0; i < 5; i++) {
        const x = 0.179 + 0.013 * i,
          y = -0.155 + 0.002 * i;
        oval(
          face,
          mix(skin, "#d73037", look.skin < 3 ? 0.52 : 0.23),
          s * x,
          y,
          surface(x, y) + 0.001,
          0.004,
          0.021,
          0.003,
          -s * 0.26,
          s * 0.64,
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

    const lip = look.skin >= 4 ? "#552025" : "#ab4d46";
    for (const s of sides) oval(face, mix(skin, lip, 0.41), s * 0.013, -0.124, 0.341, 0.006, 0.004, 0.006);
    if (look.hair === 1 || look.hair === 3) {
      add(
        face,
        grid(7, 24, (_, a, i) => {
          const h = [-0.204, -0.2, -0.192, -0.178, -0.168, -0.164, -0.161, -0.16][i],
            x = [0, 0.018, 0.031, 0.041, 0.045, 0.044, 0.036, 0][i] * Math.sin(a);
          return [x, h, surface(x, h) + 0.003 + 0.01 * Math.cos(a)];
        }),
        lip,
      );
      oval(face, "#ff9693", 0, -0.189, surface(0, -0.189) + 0.013, 0.055, 0.019, 0.009, 0, 0, -0.36);
    } else {
      const smile = [
        [-0.056, -0.163],
        [-0.044, -0.169],
        [-0.022, -0.17],
        [0.01, -0.17],
        [0.042, -0.169],
        [0.055, -0.163],
      ].map(([x, y]) => [x, y, surface(x, y) + 0.002]);
      pipe(face, lip, smile, 0.0026, 8);
      for (const i of [0, 5]) oval(face, lip, ...smile[i], 0.009, 0.01, 0.01);
    }
    // Tapered, swept hair locks with an elliptical cross section along each spline.
    function lock(base, tone, points, width, depth, axis = [0, 0, 1], strands = 0) {
      const line = new T.CatmullRomCurve3(points.map((p) => new V(...p)));
      const rows = [];
      const steps = points.length > 5 ? 30 : 16;
      for (let j = 0; j <= steps; j++) {
        const t = j / steps,
          mid = line.getPoint(t),
          tangent = line.getTangent(t);
        const side = tangent
            .clone()
            .cross(new V(...axis))
            .normalize(),
          out = side.clone().cross(tangent);
        const f = Math.sin(PI * Math.pow(t, 0.9)) ** 0.67 * (1.14 - 0.35 * t);
        rows.push([mid, side.multiplyScalar(width * f), out.multiplyScalar(depth * f)]);
      }
      hairWidth = shading === "hair" ? width : 0;
      add(
        base,
        grid(steps, 14, (_, a, i) => {
          const [m, l, o] = rows[i];
          return m.clone().addScaledVector(l, Math.sin(a)).addScaledVector(o, Math.cos(a)).toArray();
        }),
        tone,
      );
      hairWidth = 0;
      // Fine ribbons run along the outer surface of each lock, tapering with it.
      for (let k = 0; k < strands; k++) {
        const angle = ((k + 0.5) / strands - 0.5) * 2.31;
        add(
          base,
          grid(steps, 4, (u, a, i) => {
            const [m, l, o] = rows[i],
              b = angle + 0.18 * Math.sin(4 * u + k * 0.17) + 0.018 * Math.sin(a);
            return m
              .clone()
              .addScaledVector(l, Math.sin(b))
              .addScaledVector(o, Math.cos(b) * (1.005 + 0.025 * Math.cos(a)))
              .toArray();
          }),
          k % 3 === 1 ? mix(tone, ink, 0.35) : mix(tone, "#ffdec0", k % 3 ? 0.068 : 0.036),
        );
      }
    }

    // Free tips catch the light just outside the main hair volume.
    function wisp(points, r, tint) {
      const line = new T.CatmullRomCurve3(points.map((p) => new V(...p)));
      const geo = new T.TubeGeometry(line, 30, r, 4, false),
        pos = geo.attributes.position;
      for (let j = 0; j <= 30; j++) {
        const mid = line.getPointAt(j / 30);
        for (let k = 0; k < 5; k++) {
          const i = j * 5 + k,
            p = new V().fromBufferAttribute(pos, i);
          p.lerp(mid, (j / 30) ** 2);
          pos.setXYZ(i, p.x, p.y, p.z);
        }
      }
      add(scalp, geo, tint);
    }
    shading = "hair";
    const bob = look.hair === 1,
      parted = look.hair === 4,
      cap = look.hat >= 2;
    // A cap compresses the hair above the temples, not the face or accessories.
    const scalp = joint(face);

    if (cap) scalp.scale.set(0.962, 0.867, 0.959);
    tuckHair = cap;
    const highlight = mix(hair, "#ffbe98", 0.036),
      low = mix(hair, ink, 0.25);
    const bangs = [0, 0, 1];
    oval(scalp, low, 0, 0.056, -0.09, 0.767, 0.684, 0.63, 0, 0, 0, 0.94, 32);
    oval(scalp, hair, 0, 0.226, -0.013, 0.768, 0.414, 0.701, 0, 0, 0, 0.95, 32);
    // Stagger the curls and smaller flyaways around the nape.
    for (let j = -6; j <= 6; j++) {
      const a = j * 0.252,
        x = Math.sin(a),
        z = -Math.cos(a),
        twist = 0.068 * Math.sin(7.2 * j + 1);
      const h = bob
        ? -0.343 + 0.028 * Math.cos(j * 2.6)
        : -0.24 + 0.015 * Math.abs(j) + 0.024 * Math.sin(j * 2.4);
      const pt = (r, y, d = 0) => [r * x + z * d, y, r * z - 0.049 - x * d];
      const flick = 0.031 * Math.sin(j * 4 + 0.37);
      for (const i of [-1, 1]) {
        const drift = twist + 0.021 * i;
        wisp(
          [
            pt(0.332, 0.088),
            pt(0.408, h + 0.162, drift),
            pt(bob ? 0.468 : 0.388, h + 0.061 + flick, -drift),
            pt(bob ? 0.431 : 0.308, h - 0.048 + flick, drift * 0.5),
            pt(bob ? 0.361 : 0.287, h - 0.032, drift),
          ],
          0.0037,
          i > 0 ? highlight : low,
        );
      }
      const layer = bob
        ? [
            pt(0.305, h + 0.153, twist),
            pt(0.423, h + 0.039, -twist),
            pt(0.387, h - 0.041, -twist * 0.5),
            pt(0.27, h - 0.012, twist),
          ]
        : [pt(0.356, h + 0.123, twist), pt(0.318, h + 0.018, 0.035), pt(0.239, h - 0.04, 0.084)];
      lock(
        scalp,
        j % 3 ? hair : highlight,
        [pt(0.145, 0.395), pt(0.306, 0.25), pt(0.346, 0.044), ...layer],
        0.099,
        0.064,
        [x, 0, z],
        4,
      );
      lock(
        scalp,
        highlight,
        [
          pt(0.327, 0.177),
          pt(0.388, h + 0.189, twist),
          pt(bob ? 0.497 : 0.383, h + 0.025, -twist),
          pt(bob ? 0.365 : 0.409, h - 0.014, -twist - 0.049),
        ],
        bob ? 0.028 : 0.032,
        0.021,
        [x, 0, z],
      );
    }
    for (const s of sides) {
      const sweep = (points, w, d, c = hair, n = 0) =>
        lock(
          scalp,
          c,
          points.map(([x, y, z]) => [s * x, y, z]),
          w,
          d,
          [0.7 * s, 0, 0.73],
          n,
        );
      sweep(
        [
          [0.221, 0.32, 0.16],
          [0.316, 0.18, 0.18],
          [0.355, 0.04, 0.135],
          [0.334, -0.144, 0.167],
        ],
        0.067,
        0.052,
        hair,
        4,
      );
      if (bob) {
        sweep(
          [
            [0.257, 0.156, 0.175],
            [0.395, -0.038, 0.103],
            [0.485, -0.167, 0.038],
            [0.4, -0.276, 0.103],
            [0.343, -0.251, 0.106],
          ],
          0.024,
          0.021,
          highlight,
          3,
        );
        sweep(
          [
            [0.293, 0.217, 0.074],
            [0.356, 0.039, 0.046],
            [0.457, -0.151, 0.044],
            [0.417, -0.299, 0.087],
            [0.297, -0.309, 0.131],
            [0.28, -0.25, 0.127],
          ],
          0.063,
          0.042,
          highlight,
          4,
        );
        sweep(
          [
            [0.353, 0.023, 0.12],
            [0.503, -0.084, 0.053],
            [0.514, -0.184, 0.009],
            [0.407, -0.235, 0.045],
            [0.393, -0.188, 0.041],
          ],
          0.012,
          0.011,
        );
        sweep(
          [
            [0.29, 0.131, 0.201],
            [0.356, 0.027, 0.177],
            [0.331, -0.083, 0.166],
            [0.298, -0.172, 0.215],
            [0.319, -0.25, 0.192],
          ],
          0.019,
          0.016,
          highlight,
        );
      } else {
        for (let j = 0; j < 4; j++) {
          const h = 0.163 - 0.062 * j,
            z = 0.081 - j * 0.062;
          sweep(
            [
              [0.253, 0.325, z],
              [0.345, h + 0.063, z + 0.018],
              [0.398, h - 0.028, z],
              [0.459 + 0.029 * Math.sin(j * 4), h - 0.003, z - 0.037],
            ],
            0.018,
            0.017,
            j % 2 ? hair : highlight,
            2,
          );
        }
      }
    }
    for (const s of sides) {
      for (let i = 0; i < 6; i++) {
        const wiggle = 0.029 * Math.cos(i * 4 + s),
          h = 0.173 - i * 0.033;
        const fly = bob
          ? [
              [0.31, 0.138, 0.133],
              [0.413, 0.02 + wiggle, 0.136],
              [0.523 + wiggle, -0.078 - i * 0.03, 0.08],
              [0.493 + wiggle, -0.238 - i * 0.019, 0.107],
              [0.394, -0.309, 0.155],
              [0.389 + wiggle, -0.222, 0.123],
            ]
          : [
              [0.26, 0.25, 0.202],
              [0.341, h + 0.037, 0.206],
              [0.398 + wiggle, h - 0.038, 0.141],
              [0.481 + wiggle, h - 0.01, 0.098],
            ];
        wisp(
          fly.map(([x, y, z]) => [x * s, y, z - 0.015 * i]),
          0.0028 + i * 0.0004,
          i % 3 ? highlight : low,
        );
      }
    }
    // The fringe changes direction at the part, with finer wisps framing the eyes.
    const part = parted ? 0 : bob ? -0.032 : 0.072;
    function curl(x, tip, h, width, layer = 0, threads = 7) {
      const front = 0.351 - 1.13 * x * x + layer;
      lock(
        scalp,
        layer > 0 ? highlight : hair,
        [
          [part + x * 0.2, 0.374, 0.158],
          [0.59 * x + part * 0.59, 0.279, front - 0.052],
          [x, 0.178, front],
          [x * 0.73 + tip * 0.27, h + 0.049, front + 0.005],
          [tip, h, 0.346 - 1.14 * tip * tip + layer],
        ],
        width,
        width * 0.56,
        bangs,
        threads,
      );
      if (threads > 3 && Math.abs(x) < 0.23)
        for (const k of [-1, 1]) {
          const drift = width * k * 0.71;
          wisp(
            [
              [x * 0.61, 0.288, front - 0.052],
              [x + drift, 0.179, front + 0.031],
              [tip * 0.24 + x * 0.76 + drift, h + 0.061, front + 0.052],
              [tip + drift * 0.52, h - 0.009, front + 0.021],
              [tip + drift * 0.52 + 0.023, h - 0.012, front],
            ],
            0.003,
            k === 1 ? highlight : low,
          );
        }
    }
    for (const side of sides) {
      curl(side * 0.321, side * 0.365, -0.032, 0.077);
      curl(side * 0.254, side * 0.338, 0.016, 0.088);
      curl(side * 0.213, side * 0.305, 0.042, 0.063, 0.018);
      curl(side * 0.269, side * 0.374, 0.019, 0.019, 0.045, 2);
      curl(side * 0.291, side * 0.453, 0.089, 0.018, 0.034, 1);
      curl(side * 0.24, side * 0.339, -0.016, 0.018, 0.028, 1);
      curl(side * 0.171, side * 0.239, 0.042, 0.022, 0.009, 1);
    }
    if (parted) {
      for (const s of sides) curl(s * 0.119, s * 0.233, 0.074, 0.09);
    } else if (bob) {
      curl(0.107, 0.176, 0.071, 0.081);
      curl(-0.141, -0.189, 0.021, 0.079);
      curl(0.039, 0.009, 0.032, 0.085, 0.005);
      curl(-0.061, -0.032, 0.024, 0.081, 0.017);
      curl(0.099, 0.063, 0.018, 0.015, 0.018, 1);
      curl(-0.079, -0.069, 0.017, 0.021, 0.047, 1);
      curl(0.055, 0.012, 0.039, 0.011, 0.044, 1);
    } else {
      curl(-0.136, -0.23, 0.069, 0.091);
      curl(0.153, 0.253, 0.071, 0.076);
      curl(-0.058, 0.021, 0.006, 0.092, 0.005);
      curl(0.039, 0.081, 0.028, 0.056, 0.012);
      curl(-0.076, -0.202, 0.105, 0.047, 0.037, 4);
      curl(-0.012, 0.084, 0.005, 0.022, 0.039, 2);
      curl(-0.098, -0.044, -0.01, 0.011, 0.039, 1);
      curl(0.032, 0.112, 0.019, 0.01, 0.032, 1);
      curl(0.135, 0.262, 0.048, 0.017, 0.045, 1);
    }
    if (!cap)
      lock(
        scalp,
        hair,
        [
          [-0.032, 0.364, 0.083],
          [0.021, 0.474, 0.109],
          [0.124, 0.511, 0.136],
          [0.178, 0.481, 0.145],
          [0.16, 0.453, 0.137],
        ],
        0.023,
        0.019,
      );
    shading = "neutral";
    tuckHair = false;
    function bow(base, x, y, z, size, rot, turn = 0) {
      const ribbon = joint(base, x, y, z);
      ribbon.rotation.set(0, turn, rot);
      ribbon.scale.setScalar(size);
      for (const s of sides) {
        rounded(ribbon, "#f496a8", s * 0.036, 0, 0, 0.065, 0.067, 0.029, s * 0.16);
        oval(ribbon, "#ffd1db", s * 0.032, 0.006, 0.016, 0.041, 0.012, 0.008, s * 0.23);
        oval(ribbon, "#ffacb7", s * 0.023, -0.046, -0.006, 0.031, 0.116, 0.021, s * 0.39, 0, 0, 0.59);
      }
      oval(ribbon, "#ffc8cd", 0, 0, 0.01, 0.04, 0.042, 0.032);
    }
    if (bob) for (const s of sides) bow(scalp, s * 0.35, 0.079, 0.29, 1.08, -s * 0.28, s * 0.65);
    shading = "hair";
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
        const bun = joint(
          face,
          cap ? s * 0.044 : 0,
          cap ? -0.362 : look.hat === 1 ? -0.124 : 0,
          cap ? -0.048 : 0,
        );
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
      pipe(face, ivory, band, 0.04, 12);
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

        oval(face, mix(accent, ivory, 0.53), s * 0.41, -0.047, -0.018, 0.153, 0.279, 0.251, 0, 0, 0, 0.75, 20);
        oval(face, ivory, s * 0.465, -0.047, -0.018, 0.126, 0.263, 0.234, 0, 0, 0, 0.78, 22);
        oval(face, accent, s * 0.516, -0.047, -0.018, 0.036, 0.193, 0.178);
        oval(face, ivory, s * 0.535, -0.064, -0.018, 0.016, 0.064, 0.091);
        for (let k = -1; k <= 1; k++)
          oval(face, ivory, s * 0.531, -0.01 - 0.017 * Math.abs(k), -0.018 + k * 0.049, 0.017, 0.037, 0.032);
        const cusp = joint(face, s * 0.29, 0.349, 0.003);
        cusp.rotation.z = -s * 0.572;
        const insert = [
          [0, 0],
          [0.005, 0.129, 0.048],
          [0.034, 0.13, 0.059],
          [0.087, 0.102, 0.052],
          [0.164, 0.048, 0.036],
          [0.18, 0.025, 0.022],
          [0.183, 0],
        ];
        form(cusp, ivory, 0, 0, 0, insert, 24);
        for (const k of sides) {
          form(
            cusp,
            k === 1 ? "#ff9bac" : accent,
            0,
            0.033,
            k * 0.041,
            insert.map(([y, w, d = 0]) => [0.65 * y, 0.63 * w, 0.42 * d]),
            20,
          );
        }
      }
    } else if (look.hat === 2 || look.hat === 4) {
      // Curved baseball brim and stitched panels.
      const plain = look.hat === 4;
      const capRows = [
        [0.123, 0, 0],
        [0.126, 0.451, 0.453],
        [0.151, 0.455, 0.457],
        [0.254, 0.444, 0.445],
        [0.363, 0.386, 0.38],
        [0.457, 0.285, 0.285],
        [0.511, 0.157, 0.154],
        [0.53, 0, 0],
      ];
      const thread = mix(accent, ink, 0.16);
      form(face, accent, 0, 0, -0.014, capRows, 48, 0, 0, -0.196);
      const visor = (u, t) => {
        const x = 0.398 * Math.sin(t),
          r = Math.cos(t),
          y = 0.144 + r * r * 0.128;
        return [x, y + 0.022 * u - 0.014 * Math.sin(PI * u), 0.167 + r * (0.166 + 0.259 * u)];
      };

      const edge = [];
      for (let i = 0; i <= 32; i++) edge.push(visor(1, PI * (i / 32 - 0.5)));
      const shell = grid(32, 16, (u, a) => {
        const [x, y, z] = visor(0.5 + 0.5 * Math.cos(a), PI * (u - 0.5));
        return [x, y - 0.013 * Math.sin(a), z];
      });
      add(face, shell, accent);
      pipe(face, thread, edge, 0.004);
      for (let i = 1; i < 51; i++) {
        const a = PI * (i / 52 - 0.5),
          [x, y, z] = visor(0.885, a);
        oval(face, thread, x, y - 0.013, z, 0.012, 0.004, 0.004, 0, a, 0, 1, 6);
      }
      oval(face, accent, 0, 0.517, -0.116, 0.069, 0.034, 0.069);
      for (let i = 0; i < 6; i++) {
        const a = ((i + 0.5) * PI) / 3;
        pipe(
          face,
          thread,
          capRows
            .slice(2)
            .map(([h, w, d]) => [
              w * Math.sin(a),
              h * 0.981 + 0.195 * d * Math.cos(a),
              -0.014 + 0.981 * d * Math.cos(a) - 0.195 * h,
            ]),
          0.0029,
        );
      }
      rounded(face, thread, 0, 0.087, -0.491, 0.229, 0.069, 0.025);
      rounded(face, accent, 0.009, 0.087, -0.506, 0.213, 0.041, 0.019);
      if (!plain) {
        for (const s of sides) rounded(face, ivory, s * 0.038, 0.354, 0.364, 0.029, 0.12, 0.021, 0, 0, -0.49);
        rounded(face, ivory, 0, 0.35, 0.364, 0.094, 0.024, 0.024);
      }
    } else if (look.hat >= 3) {
      oval(face, accent, 0.022, 0.305, -0.045, 0.943, 0.454, 0.897, -0.11, 0, -0.315, 0.78, 40);
      oval(face, accent, 0.043, 0.504, -0.104, 0.057, 0.069, 0.059, -0.16);
      if (look.hat === 5) {
        const pin = joint(face, 0.272, 0.338, 0.341);
        pin.rotation.set(0, 0.61, -0.36);
        for (const s of sides) {
          oval(pin, accent, s * 0.062, 0.095, 0, 0.087, 0.217, 0.064, -s * 0.24);
          oval(pin, "#ffbdc7", s * 0.062, 0.097, 0.023, 0.045, 0.148, 0.027, -s * 0.24);
        }
        bow(pin, 0, 0.011, 0.033, 1.18, 0.04);
      } else {
        const flower = joint(face, 0.31, 0.277, 0.339);
        flower.rotation.y = 0.74;
        for (let k = 0; k < 5; k++) {
          const a = (k * tau) / 5;
          oval(flower, "#ff8ea5", 0.034 * Math.sin(a), 0.034 * Math.cos(a), 0, 0.054, 0.084, 0.037, -a);
        }
        oval(flower, gold, 0, 0, 0.017, 0.055, 0.055, 0.031);
      }
    }

    const varsity = look.top === 0,
      hoodie = look.top === 1,
      fleece = look.top === 3;
    const shorts = look.bottom === 2,
      skirt = look.bottom === 1 || look.bottom === 3;
    const sleeve = varsity ? ivory : coat;
    const trim = look.topColor === 5 ? ink : gold;
    const twoTone = mix(pants, ivory, 0.16);
    shading = "cloth";
    // Ribbing, fitted shoulders, dropped hems and a folded collar.
    oval(upper, skin, 0, 0.577, 0, 0.19, 0.245, 0.183);
    rounded(pelvis, pants, 0, -0.022, 0, 0.424, 0.141, 0.258);
    if (fleece) {
      const hem = mix(coat, "#85634e", 0.21),
        lace = "#fff9f3";
      // Shirt, folded lapels, lined hood and two padded front panels.
      oval(upper, lace, 0, 0.249, 0, 0.459, 0.597, 0.348, 0, 0, 0, 0.61, 24);
      oval(upper, hem, 0, 0.436, -0.134, 0.552, 0.321, 0.314);
      oval(upper, coat, 0, 0.454, -0.161, 0.55, 0.303, 0.302);
      oval(upper, coat, 0, 0.246, -0.078, 0.548, 0.537, 0.289, 0, 0, 0, 0.64, 24);
      for (let j = 0; j < 5; j++) {
        oval(upper, hem, 0, 0.063 + j * 0.081, 0.175, 0.024, 0.024, 0.013);
        oval(upper, lace, 0, 0.064 + j * 0.081, 0.182, 0.017, 0.017, 0.009);
      }
      for (const s of sides) {
        oval(upper, coat, s * 0.188, 0.234, 0.037, 0.215, 0.576, 0.334, -s * 0.053, 0, 0, 0.6, 24);
        const edge = [
          [s * 0.09, -0.018, 0.156],
          [s * 0.107, 0.161, 0.191],
          [s * 0.124, 0.362, 0.19],
          [s * 0.168, 0.512, 0.113],
          [s * 0.23, 0.512, -0.026],
          [s * 0.164, 0.548, -0.219],
          [0, 0.559, -0.227],
        ];
        if (look.bottom !== 3) {
          const zip = new T.CatmullRomCurve3(edge.slice(0, 4).map((p) => new V(...p)));
          for (let k = 0; k < 28; k++) {
            const { x, y, z } = zip.getPointAt(k / 30);
            oval(upper, hem, x - s * 0.02, y, z + 0.036, 0.011, 0.009, 0.01, 0, 0, 0, 1, 6);
          }
          add(upper, new T.TorusGeometry(0.017, 0.004, 5, 16), hem, s * 0.083, -0.037, 0.198);
        }
        pipe(upper, hem, edge, 0.027, 9);
        pipe(
          upper,
          coat,
          edge.map(([x, y, z]) => [x, y + 0.008, z + 0.012]),
          0.027,
          9,
        );
        oval(upper, lace, s * 0.074, 0.477, 0.151, 0.119, 0.152, 0.042, s * 0.44, 0, 0, 0.58);
        oval(upper, hem, s * 0.183, -0.008, 0.044, 0.201, 0.07, 0.306, 0, 0, 0, 0.61);
        pipe(
          upper,
          hem,
          [
            [s * 0.172, 0.087, 0.203],
            [s * 0.234, 0.154, 0.191],
          ],
          0.009,
        );
        if (look.bottom === 3) {
          for (let k = 0; k < 7; k++)
            oval(
              upper,
              lace,
              s * (0.051 + k * 0.03),
              0.415 + 0.024 * Math.sin((PI * k) / 6),
              0.185 - k * 0.004,
              0.044,
              0.045,
              0.029,
            );
        } else {
          pipe(
            upper,
            lace,
            [
              [s * 0.147, 0.493, 0.183],
              [s * 0.162, 0.386, 0.214],
              [s * 0.179, 0.311, 0.209],
            ],
            0.006,
          );
          oval(upper, hem, s * 0.179, 0.302, 0.211, 0.018, 0.044, 0.021);
        }
      }
      if (look.bottom === 3) bow(upper, 0, 0.429, 0.185, 0.74, 0.02);
    } else {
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
    }
    let pleats;
    if (skirt) {
      const frill = look.bottom === 3;
      const pleat = grid(7, 96, (u, a, j) => {
        const [y, r] = [
          [-0.275, 0],
          [-0.275, frill ? 0.373 : 0.331],
          [-0.233, frill ? 0.363 : 0.322],
          [-0.206, frill ? 0.316 : 0.317],
          [-0.201, 0.315],
          [-0.173, 0.312],
          [0.013, 0.237],
          [0.032, 0],
        ][j];
        const scallop = frill && j < 4;
        const f = r * (1 + 0.059 * Math.cos(16 * a) + (scallop ? 0.028 * Math.sin(24 * a) : 0));
        return [Math.sin(a) * f, y + (scallop ? 0.012 * Math.sin(16 * a) : 0), 0.776 * Math.cos(a) * f];
      });
      const dyes = [];
      for (let i = 0; i < pleat.attributes.position.count; i++) {
        const row = Math.floor(i / 96);
        dyes.push(
          ...mix(
            pants,
            frill && row === 3 ? ink : ivory,
            frill ? [0.17, 0.31, 0.23, 0.19, 0.036, 0, 0.13, 0][row] : 0,
          ).toArray(),
        );
      }
      pleat.setAttribute("color", new T.Float32BufferAttribute(dyes, 3));
      pleats = new T.Mesh(pleat, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
      pleats.userData.base = pleat.attributes.position.array.slice();
      pelvis.add(pleats);
    }
    for (const s of sides) {
      const hip = joint(pelvis, s * 0.119, -0.003),
        knee = joint(hip, 0, -0.322),
        ankle = joint(knee, 0, -0.323);
      hip.scale.y = 0.935;
      ankle.scale.set(1.06, 1.09, 1.09);
      legs.push({ hip, knee, ankle, s });
      ankle.rotation.y = 0.115 * s;
      hip.rotation.z = 0.036 * s;
      if (shorts || skirt) {
        oval(hip, skin, 0, -0.192, 0, 0.176, 0.418, 0.194);
        oval(knee, skin, 0, -0.078, -0.002, 0.169, 0.327, 0.183);
        rounded(hip, pants, 0, -0.09, 0, 0.241, skirt ? 0.285 : 0.344, 0.281, s * 0.035);
        if (look.bottom === 3) {
          for (let k = 0; k < 14; k++) {
            const a = (k * tau) / 14;
            oval(
              knee,
              ivory,
              0.088 * Math.sin(a),
              -0.127,
              0.088 * Math.cos(a),
              0.054,
              0.051,
              0.046,
              0,
              0,
              0,
              1,
              7,
            );
          }
          bow(ankle, 0, 0.069, 0.113, 0.45, 0);
        }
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
      rounded(ankle, fleece ? ivory : trim, 0, 0.008, -0.151, 0.069, 0.033, 0.014);
      rounded(ankle, ivory, 0, 0.026, -0.128, 0.077, 0.074, 0.021);
      for (let k = 0; k < 3; k++)
        rounded(
          ankle,
          fleece ? "#b2a39c" : ivory,
          0,
          0.069 - k * 0.017,
          0.068 + k * 0.033,
          0.132,
          0.016,
          0.02,
          k % 2 ? 0.07 : -0.07,
        );
      if (fleece)
        for (const v of sides) {
          pipe(
            ankle,
            "#b2a39c",
            [
              [0, 0.083, 0.088],
              [v * 0.056, 0.103, 0.087],
              [v * 0.059, 0.083, 0.119],
              [0, 0.083, 0.088],
              [v * 0.052, 0.045, 0.143],
            ],
            0.007,
          );
        }
      for (const v of [-1, 1]) rounded(ankle, ivory, v * 0.11, -0.017, 0.013, 0.011, 0.025, 0.123, 0, 0, 0.27);
      const shoulder = joint(upper, s * (fleece ? 0.316 : 0.273), 0.409, 0),
        elbow = joint(shoulder, 0, -0.223, 0),
        hand = joint(elbow, 0, -0.246, 0.015);
      shoulder.scale.set(1.07, 0.91, 1.07);
      arms.push({ shoulder, elbow, s, hand });
      if (fleece) {
        const elastic = mix(coat, "#835d53", 0.19);
        // The folds expand out from the cuff and die away at the upper arm.
        function puff(parent, center, height, width, folds) {
          const cloth = grid(24, 36, (u, a) => {
            const y = (u - 0.5) * PI,
              lip = Math.sin(PI * u);
            const wrinkle = 0.029 * Math.sin(9 * a + 3 * u) + 0.024 * Math.cos(5 * a - 6 * u);
            const cut = folds
              ? 0.077 * Math.sin(32 * u + 1.23 * Math.sin(a * 3)) * Math.exp(-(((u - 0.31) / 0.2) ** 2))
              : 0;
            const radius = width * lip ** 0.84 * (1 + wrinkle + cut);
            return [
              Math.sin(a) * radius,
              center + height * 0.5 * power(Math.sin(y), 0.84),
              Math.cos(a) * radius * 1.04,
            ];
          });
          add(parent, cloth, coat);
        }
        puff(shoulder, -0.089, 0.427, 0.136, false);
        puff(elbow, -0.058, 0.347, 0.142, true);
        rounded(elbow, elastic, 0, -0.2, 0, 0.203, 0.083, 0.213);
        for (let k = 0; k < 15; k++) {
          const a = (k * tau) / 15;
          oval(elbow, coat, 0.095 * Math.cos(a), -0.203, 0.1 * Math.sin(a), 0.026, 0.073, 0.027);
        }
      } else {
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
      }
      oval(hand, skin, 0, 0.003, 0, 0.134, 0.128, 0.132, 0, 0, 0, 0.85);
      for (let i = 0; i < 4; i++)
        oval(hand, skin, -0.012, -0.038, 0.045 - 0.031 * i, 0.091, 0.103 - 0.009 * i, 0.042);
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
      // A plush rabbit tucked in the bag, visible while running.
      oval(pack, ivory, 0, 0.059, -0.179, 0.309, 0.206, 0.127, 0, 0, 0, 0.9, 22);
      for (const s of sides) {
        oval(pack, ivory, s * 0.077, 0.17, -0.183, 0.084, 0.16, 0.061, -s * 0.25);
        oval(pack, "#ff9fac", s * 0.078, 0.18, -0.205, 0.039, 0.095, 0.023, -s * 0.25);
        oval(pack, ink, s * 0.054, 0.063, -0.239, 0.023, 0.031, 0.015);
        oval(pack, snow, s * 0.054 + 0.003, 0.069, -0.247, 0.006, 0.007, 0.004);
        oval(pack, "#ff9797", s * 0.089, 0.039, -0.229, 0.045, 0.023, 0.013);
        oval(pack, ivory, s * 0.1, -0.028, -0.227, 0.068, 0.068, 0.056);
      }
      oval(pack, "#854b49", 0, 0.045, -0.242, 0.023, 0.016, 0.012);
      const label = joint(pack, 0, -0.206, -0.067);
      label.scale.set(0.87, 0.75, 0.87);
      rounded(label, ivory, 0, 0.081, -0.173, 0.195, 0.091, 0.016);
      // Back patch reads HDU when seen from behind.
      for (const u of [0.074, 0.039, 0.017, -0.042, -0.075])
        rounded(label, ink, u, 0.081, -0.185, 0.011, 0.051, 0.009);
      rounded(label, ink, 0.056, 0.081, -0.185, 0.038, 0.01, 0.009);
      for (const y of [0.059, 0.102]) rounded(label, ink, 0, y, -0.185, 0.031, 0.01, 0.009);
      rounded(label, ink, -0.014, 0.08, -0.185, 0.01, 0.04, 0.009);
      rounded(label, ink, -0.059, 0.059, -0.185, 0.031, 0.01, 0.009);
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

    // A takeaway cup sits in the palm only in the relaxed standing pose.
    const cup = fleece ? joint(arms[0].hand, 0.079, -0.023, -0.017) : null;
    if (cup) {
      const kraft = "#e1bfa3",
        cocoa = "#875c48";
      form(
        cup,
        kraft,
        0,
        0,
        0,
        [
          [-0.111, 0],
          [-0.11, 0.079, 0.079],
          [0.1, 0.099, 0.099],
          [0.104, 0],
        ],
        28,
      );
      form(
        cup,
        snow,
        0,
        0,
        0,
        [
          [0.091, 0],
          [0.092, 0.106, 0.106],
          [0.106, 0.107, 0.107],
          [0.111, 0.098, 0.098],
          [0.132, 0.093, 0.093],
          [0.133, 0],
        ],
        28,
      );
      oval(cup, ivory, 0, -0.106, 0, 0.162, 0.017, 0.162);
      for (const s of sides) {
        oval(cup, cocoa, s * 0.025, 0.029, 0.088, 0.011, 0.016, 0.009);
        oval(cup, "#f18377", s * 0.039, 0.013, 0.082, 0.018, 0.008, 0.009);
      }
      pipe(
        cup,
        cocoa,
        [
          [-0.018, 0.011, 0.088],
          [0, 0.001, 0.091],
          [0.018, 0.011, 0.088],
        ],
        0.004,
      );
      for (let i = 0; i < 3; i++) oval(cup, skin, -0.065, 0.016 - 0.027 * i, 0.054, 0.078, 0.032, 0.042, -0.06);
    }
    for (const [parent, { p, n, c, finish, idx }] of batches) {
      const model = new T.BufferGeometry();
      for (const [k, data] of [
        ["position", p],
        ["normal", n],
        ["color", c],
        ["finish", finish],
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
      cup,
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
  function drape(a, resting = false) {
    if (a.cup) {
      const { shoulder, elbow } = a.arms[0];
      a.cup.visible = resting;
      if (resting) {
        shoulder.rotation.set(-0.5, 0, -0.18);
        elbow.rotation.x = -1.69;
        a.cup.rotation.set(2.19, 0.08, -0.086);
        a.face.rotation.z += 0.084;
      }
    }
    // Fit the foot soles after all animation layers, including slide and land.
    const movingLow = a.pelvis.position.y < 0.6;
    a.pelvis.position.y = 0.612 + (a.pelvis.position.y - 0.765) * 0.78;
    let floor = Infinity;
    for (const { ankle } of a.legs) {
      ankle.updateWorldMatrix(true, false);
      const m = ankle.matrixWorld.elements;
      const dy = m[13] - a.g.position.y;
      const low = dy - 0.126 * m[5] - 0.102 * Math.abs(m[1]) + Math.min(-0.091 * m[9], 0.202 * m[9]);
      floor = Math.min(floor, low);
    }
    const lift = Math.max(0, (0.039 - floor) / a.g.scale.y);
    a.pelvis.position.y += lift;
    a.pack.position.z = movingLow ? -0.177 : -0.221;
    a.pack.rotation.x = movingLow ? 0.19 : 0;
    if (movingLow) {
      a.pack.scale.y = 0.83;
      a.pack.position.y = 0.251;
      a.tail.rotation.x = 0.48;
    } else a.pack.scale.y = 1;
    a.face.rotation.x = clamp(a.face.rotation.x, -0.41, 0.68);

    // Let each side of the hem follow its thigh as the legs swing.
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
    a.upper.position.y = Math.sin(t * 2.2) * 0.009;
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
    a.legs[0].hip.rotation.x -= run ? 0 : 0.117;
    a.legs[1].hip.rotation.x += run ? 0 : 0.053;
    if (!run) a.legs[1].hip.rotation.z = 0.115;
    else a.legs[1].hip.rotation.z = 0.036;
    drape(a, !run);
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
      cam.position.set(0, 1.49, Math.max(2.51, 2.12 / cam.aspect));
      cam.lookAt(0, 1.438, 0);
    } else {
      cam.position.set(0, 1.25, Math.max(4.64, 2.63 / cam.aspect));
      cam.lookAt(0, 1.047, 0);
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
    cam.position.set(0, 1.65, 2.28);
    cam.lookAt(0, 1.45, 0);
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
    [0, 0, 0, 0, 0, 2, 2],
    [2, 1, 1, 5, 1, 0, 5],
    [0, 0, 0, 0, 0, 0, 2],
    [1, 1, 0, 2, 1, 0, 2],
    [4, 0, 1, 6, 0, 0, 4],
    [3, 1, 1, 1, 2, 0, 6],
    [2, 0, 1, 4, 0, 0, 5],
    [4, 1, 2, 7, 0, 2, 7],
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
