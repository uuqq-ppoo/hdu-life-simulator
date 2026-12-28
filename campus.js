"use strict";
// Keep decorative variation independent of the layout and walking routes.
let gardenSeed = 235;
function variation() {
  gardenSeed = (gardenSeed * 16807) % 2147483647;
  return gardenSeed / 2147483647;
}
const sample = (a) => a[Math.floor(variation() * a.length)];
const artMaterials = {},
  lamps = [],
  flowerBeds = [];
function fabric(w, h, draw) {
  const tex = canvasTex(w, h, draw);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  return tex;
}
function decorPlane(x, y, z, w, h, mat, rotation = 0) {
  const m = mesh(new T.PlaneGeometry(w, h), mat, x, y, z);
  m.rotation.y = rotation;
  m.receiveShadow = true;
  return m;
}
function greenery() {
  const grass = fabric(512, 512, (g, w, h) => {
    g.fillStyle = "#87bc6b";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 19000; i++) {
      const r = i < 900 ? variation() * 28 : 1 + variation() * 2;
      g.fillStyle = i < 900 ? sample(["#386c4a0d", "#deee740c"]) : sample(["#3c814b33", "#e9ee8350"]);
      g.beginPath();
      g.ellipse(w * variation(), h * variation(), r, r * 0.64, variation() * 3, 0, tau);
      g.fill();
    }
  });
  grass.repeat.set(46, 46);
  flat(0, -0.004, 0, 950, 950, new T.MeshLambertMaterial({ map: grass }));
  // Silhouettes of overlapping leaf sprays soften the edges of the solid canopy.
  const leaves = canvasTex(256, 256, (g) => {
    for (let j = 0; j < 550; j++) {
      const a = variation() * tau,
        r = Math.sqrt(variation()) * (90 + 14 * Math.cos(5 * a));
      const x = 128 + r * Math.cos(a),
        y = 129 + r * Math.sin(a);
      g.fillStyle = sample(["#ceebde", "#b6cef0", "#ffffff", "#e5f9cb", "#eef3e2"]);
      g.beginPath();
      g.ellipse(x, y, 4 + variation() * 5, 6 + variation() * 9, a + variation() * 0.97, 0, tau);
      g.fill();
    }
  });
  geo.leafy = new T.PlaneGeometry(1, 1);
  artMaterials.leafy = new T.MeshLambertMaterial({ map: leaves, side: T.DoubleSide, alphaTest: 0.5 });
  const coating = fabric(256, 256, (g) => {
    g.fillStyle = "#e5eee4";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = sample(["#ffffff65", "#e4ffeb6b", "#e9fff395", "#96a7ad2e"]);
      g.beginPath();
      g.ellipse(
        variation() * 256,
        variation() * 256,
        2 + 5 * variation(),
        2 + 8 * variation(),
        variation() * 3,
        0,
        tau,
      );
      g.fill();
    }
  });
  geo.crown = geo.leaf;
  geo.bloom = new T.SphereGeometry(0.5, 8, 6);
  artMaterials.bloom = new T.MeshLambertMaterial({ map: coating });
  geo.blossoms = new T.SphereGeometry(0.5, 6, 4);
  artMaterials.blossoms = artMaterials.bloom;
  artMaterials.crown = new T.MeshLambertMaterial({ map: coating });
  for (const [x, z, h, pink, colour, thin] of trees) {
    if (Math.abs(x) > 165 || Math.abs(z) > 195) continue;
    if (thin) {
      for (let j = 1; j <= 4; j++)
        put(
          "crown",
          x,
          h * (0.325 + 0.135 * j),
          z,
          h * (0.55 - 0.095 * j),
          h * 0.421,
          h * (0.55 - 0.095 * j),
          col(colour).multiplyScalar(0.82 + j * 0.11),
        );
      for (let j = 0; j < 16; j++) {
        const r = h * (0.16 - j * 0.006),
          a = j * 2.4;
        put(
          "leafy",
          x + Math.sin(a) * r,
          h * (0.38 + 0.032 * j),
          z + Math.cos(a) * r,
          h * (0.37 - j * 0.01),
          h * 0.33,
          1,
          colour,
          a,
        );
      }
      continue;
    }
    const detailed = Math.abs(x) < 38 || z > 65 || Math.abs(z + 105) < 18;
    const count = detailed ? 29 : 10;
    for (let k = 0; k < count; k++) {
      const a = k * 2.39996 + x,
        top = variation(),
        b = pink ? 0.56 + top * 0.32 : 0.525 + top * 0.434;
      const r = h * (0.32 + 0.093 * variation() - 0.17 * top * top) * (pink ? 0.91 : 1);
      const scale = h * (0.217 + variation() * 0.143);
      const tint = col(pink ? sample(["#ffa5b7", "#ffd2d5", "#ffc3c9", "#ff9fb2"]) : colour);
      if (!pink) tint.lerp(col("#afda55"), top * 0.25);
      const u = x + r * Math.sin(a),
        v = z + r * Math.cos(a);
      const tilt = new T.Quaternion().setFromEuler(
        new T.Euler(-0.13 - variation() * 0.41, a, variation() * 3, "YXZ"),
      );
      if (pink && k % 2 === 0) {
        put(
          "blossoms",
          u,
          h * b,
          v,
          scale * 0.86,
          scale * 0.61,
          scale * 0.79,
          tint.multiplyScalar(0.79 + top * 0.41),
          a,
        );
      } else if (!pink || k % 3 === 0) {
        put(
          "leafy",
          u,
          h * b,
          v,
          scale * (pink ? 0.69 : 1),
          scale * (pink ? 0.57 : 0.88),
          1,
          tint.multiplyScalar(0.79 + top * 0.39),
          tilt,
        );
      }
      if (k % 12 === 0 && detailed && !pink) {
        const start = new V(x, h * 0.32, z),
          mid = new V(x + (u - x) * 0.52, h * 0.48, z + (v - z) * 0.52);
        bar(start, mid, 0.145, "#76503d");
        bar(mid, new V(u, h * b, v), 0.094, "#805338");
      }
    }
    if (detailed && Math.abs(x) > 10 && Math.abs(z + 100) > 4) {
      for (let s = 0; s < 4; s++) {
        const a = s * 2.4,
          R = 0.7 + variation() * 0.7;
        put(
          "rock",
          x + R * Math.sin(a),
          0.37,
          z + R * Math.cos(a),
          1.68,
          0.8 + variation() * 0.69,
          1.47,
          sample(["#5da348", "#40955e", "#7fb447"]),
          a,
        );
      }
    }
  }
  for (let j = 0; j < 410; j++) {
    const a = variation() * tau,
      r = variation() * 8.5;
    const x = (j % 2 ? 1 : -1) * (14 + Math.cos(a) * r),
      z = (j % 3 ? 138 : 156) + r * Math.sin(a);
    put(
      "rock",
      x,
      0.088,
      z,
      0.083 + variation() * 0.096,
      0.023,
      0.073,
      sample(["#ffc0bd", "#f58d9f", "#ffe3d5"]),
      a,
    );
  }
  const blooms = canvasTex(256, 192, (g) => {
    for (let j = 0; j < 98; j++) {
      const x = variation() * 256,
        y = 47 + variation() * 145;
      g.fillStyle = sample(["#427646", "#579044", "#6d9a34", "#96c340"]);
      g.beginPath();
      g.ellipse(x, y, 6, 20, variation() * PI, 0, tau);
      g.fill();
    }
    for (let j = 0; j < 36; j++) {
      const x = 12 + variation() * 232,
        y = 16 + variation() * 126;
      const color = sample(["#ff8797", "#ffb1ba", "#fff2d7", "#fffcea", "#ff5774", "#ffcf61"]);
      for (let k = 0; k < 5; k++) {
        g.fillStyle = color;
        g.beginPath();
        g.arc(x + 6 * Math.cos((k * tau) / 5), y + 6 * Math.sin((k * tau) / 5), 5, 0, tau);
        g.fill();
      }
      g.fillStyle = "#ffcc52";
      g.beginPath();
      g.arc(x, y, 3, 0, tau);
      g.fill();
    }
  });
  geo.flowers = geo.leafy;
  artMaterials.flowers = new T.MeshLambertMaterial({ map: blooms, alphaTest: 0.48, side: T.DoubleSide });
  for (const [x, z, w, d] of flowerBeds) {
    for (let i = 0.52; i < w; i += 0.91)
      for (let j = 0.52; j < d; j += 0.92) {
        const u = x - w * 0.5 + i + variation() * 0.21,
          v = z - d * 0.5 + j + variation() * 0.2;
        for (let a of [0, 1.58])
          put(
            "flowers",
            u,
            0.89 + variation() * 0.16,
            v,
            1.21,
            0.5 + variation() * 0.27,
            1,
            white,
            a + variation() * 0.36,
          );
      }
  }
}
function stonework() {
  const tileMap = fabric(1024, 1024, (g, w, h) => {
    g.fillStyle = "#a19e99";
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 16; j++)
      for (let i = -1; i < 8; i++) {
        const x = i * 128 + (j % 2) * 64,
          y = j * 64;
        g.fillStyle = sample(["#dddcd3", "#dedbd2", "#e3dfd7", "#e4dfd6", "#dbd9d2", "#d4d4ce"]);
        g.fillRect(x, y, 127, 63);
        g.fillStyle = "#ffffff83";
        g.fillRect(x, y, 127, 1);
        g.fillRect(x, y, 1, 63);
        g.fillStyle = "#4c473f1b";
        g.fillRect(x, y + 62, 127, 1);
      }
    for (let i = 0; i < 59000; i++) {
      g.fillStyle = i % 2 ? "#fff9f238" : "#6c615f16";
      g.fillRect(w * variation(), h * variation(), 1 + variation() * 2, 1 + variation() * 2);
    }
  });
  tile.image = tileMap.image;
  tile.needsUpdate = true;
  const mosaic = canvasTex(1024, 1024, (g) => {
    g.translate(512, 512);
    for (let i = 0; i < 96; i++) {
      g.rotate(tau / 96);
      for (let [a, b, c] of [
        [248, 312, "#b4a99a"],
        [318, 388, "#e5d8bb"],
        [392, 403, "#be9562"],
        [405, 469, "#84939e"],
        [471, 481, "#ceaa71"],
        [484, 509, "#afa297"],
      ]) {
        g.beginPath();
        g.arc(0, 0, b, 0, tau / 96 - 0.002);
        g.arc(0, 0, a, tau / 96 - 0.002, 0, true);
        g.closePath();
        g.fillStyle = c;
        g.fill();
      }
      if (i % 3 === 0) {
        g.fillStyle = "#f6dc9e";
        g.beginPath();
        g.moveTo(413, 0);
        g.lineTo(438, 13);
        g.lineTo(464, 0);
        g.lineTo(438, -13);
        g.fill();
      }
    }
  });
  flat(0, 0.093, 9, 26, 26, new T.MeshLambertMaterial({ map: mosaic, alphaTest: 0.45 }));
  for (const s of [-1, 1]) {
    for (const z of [144, 83, 42, -23]) {
      const len = z === 144 ? 72 : z === 83 ? 28 : z === 42 ? 38 : 38;
      const x = z === 144 ? 11.9 : 8.15;
      box(x * s, 0.069, z, 0.46, 0.023, len, "#75808a");
      box((x - 0.37) * s, 0.069, z, 0.078, 0.024, len, "#b59a79");
    }
  }
}
function entrance() {
  const X = 33,
    z = 104;
  const copper = "#b8563e",
    cream = "#f8dec0",
    clay = "#e78661";
  for (let s of [-1, 1]) {
    box(X, 28.8, z, 5.42, 0.22, 2.63, copper);
    box(X + 2.47 * s, 22.2, z + 1.21, 0.13, 12.88, 0.11, clay);
    box(X + 2.81 * s, 10.87, z + 2.94, 0.105, 21.7, 0.1, clay);
    for (let j = 0; j < 8; j++) {
      box(X + s * 2.35, 3.4 + j * 2.36, z + 2.924, 0.41, 1.21, 0.048, copper);
      box(X + s * 2.35, 3.4 + j * 2.36, z + 2.96, 0.21, 1.05, 0.047, "#724437");
      box(X + s * 2.35, 2.88 + j * 2.36, z + 3, 0.33, 0.07, 0.14, cream);
    }
    box(X + s * 1.68, 17.1, z + 1.55, 0.22, 4.15, 1.22, white);
    box(X, 22.75, z + s * 1.29, 5.24, 0.105, 0.16, copper);
    for (let j = 0; j < 16; j++) box(X, 16 + j * 0.82, z + s * 1.201, 5.2, 0.025, 0.024, "#c86e49");
    const rim = mesh(
      new T.TorusGeometry(1.97, 0.101, 6, 56),
      new T.MeshLambertMaterial({ color: "#fff6d3" }),
      X,
      25.75,
      z + s * 1.25,
    );
    rim.castShadow = true;
  }
  for (let i = -2; i <= 2; i++) box(X + i * 0.62, 17.4, z + 1.24, 0.26, 4.6, 0.19, "#75473c");
  for (let j = 0; j <= 8; j++) box(10.55 + j * 2.61, 1.72, 110.684, 0.025, 3.21, 0.016, "#713d33");
  box(21, 3.48, 110, 21.44, 0.135, 1.61, "#fff3d4");
  for (let x of [-15, 15]) {
    for (let i of [-1, 1])
      for (let j of [-1, 1]) box(x + i * 1.134, 1.88, 104 + 1.51 * j, 0.095, 1.5, 0.11, white);
    box(x, 2.75, 104, 2.72, 0.18, 3.56, white);
    box(x, 1.86, 105.57, 0.073, 1.43, 0.085, white);
    box(x, 1.1, 104, 2.45, 0.14, 3.2, ink);
  }
  const fabricMap = canvasTex(256, 720, (g, w, h) => {
    let grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#163e91");
    grad.addColorStop(0.6, "#226fd9");
    grad.addColorStop(1, "#37b9ce");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.moveTo(37, 142);
    g.lineTo(219, 70);
    g.lineTo(155, 228);
    g.lineTo(115, 168);
    g.lineTo(192, 94);
    g.lineTo(95, 161);
    g.closePath();
    g.fill();
    g.textAlign = "center";
    g.font = "bold 84px Arial";
    g.fillText("HDU", 128, 323, 226);
    g.font = "45px Arial";
    g.fillText("1 9 5 6", 128, 393);
    for (let j = 0; j < 15; j++) {
      g.beginPath();
      g.moveTo(0, 469 + j * 14);
      g.bezierCurveTo(130, 685 + j * 9, 159, 400 + j * 23, w, 521 + j * 10);
      g.strokeStyle = "#bdfdffb0";
      g.lineWidth = 3;
      g.stroke();
    }
  });
  const flag = new T.MeshLambertMaterial({ map: fabricMap, side: T.DoubleSide });
  const cloth = new T.PlaneGeometry(1.04, 3.1, 8, 16);
  const coords = cloth.attributes.position;
  for (let i = 0; i < coords.count; i++) {
    const u = coords.getX(i) + 0.52,
      v = coords.getY(i) + 1.55;
    coords.setZ(i, 0.118 * Math.sin((v * PI) / 3.1) * Math.sin(u * 8 + v * 1.65));
  }
  cloth.computeVertexNormals();
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      if (s === 1 && i < 2) continue;
      const x = s * (i === 0 ? 14.65 : i === 1 ? 13.9 : 12.52),
        z = [143, 122, 91, 55, 31][i];
      const direction = -s;
      cyl(x, 3.38, z, 0.133, 6.76, 0.133, ink);
      for (let y of [3.38, 6.54]) box(x + direction * 0.59, y, z, 1.38, 0.079, 0.076, ink);
      put("ball", x, 6.81, z, 0.24, 0.24, 0.24, "#d5a655");
      mesh(cloth, flag, x + direction * 0.62, 4.96, z).receiveShadow = true;
      for (const y of [3.38, 6.54]) {
        for (const at of [0.18, 1.04]) cyl(x + direction * at, y, z, 0.082, 0.22, 0.091, "#e6bb68");
        put("ball", x + direction * 1.29, y, z, 0.13, 0.13, 0.13, "#edc278");
      }
    }
}

function square() {
  const z = 9;
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3 + PI;
    const place = (r, y, w, h, d, c, u = 0) =>
      box(Math.sin(a) * r + Math.cos(a) * u, y, z + Math.cos(a) * r - Math.sin(a) * u, w, h, d, c, a);
    place(4.34, 1.68, 2.07, 2, 2.04, "#bd855f");
    for (let s of [-1, 1]) place(5.17, 7.78, 0.15, 10.8, 0.26, "#ffe0ae", s * 0.73);
    place(5.19, 7.92, 1.19, 9.86, 0.093, "#c38762");
    for (let j = 0; j < 10; j++) {
      const v = j * 0.94 + 3.42;
      place(5.28, v, 0.76, 0.115, 0.12, "#efc89e");
      place(5.28, v + 0.22, 0.135, 0.47, 0.12, "#f4c195", j % 2 ? -0.33 : 0.33);
      place(5.28, v + 0.44, 0.36, 0.122, 0.12, "#ffdfa8");
    }
    place(4.34, 13.69, 1.91, 0.31, 1.94, "#bf8265");
    place(4.34, 13.89, 1.82, 0.11, 1.83, "#ffe9c0");
  }
  for (let i = 0; i < 48; i++) {
    const a = (i * tau) / 48;
    for (let y of [11.54, 12.87])
      box(Math.sin(a) * 4.22, y, z + Math.cos(a) * 4.22, 0.57, 0.115, 0.71, "#d1a368", a);
  }
  put("ball", 0, 18.08, z, 0.32, 0.32, 0.32, "#ffcc72");
  for (let s of [-1, 1])
    for (let d of [-1, 1]) {
      box(s * 11.5, 0.5, z + d * 8, 4.2, 0.95, 3.4, "#b5997a");
      box(s * 11.5, 1, z + d * 8, 4.42, 0.16, 3.62, stone);
      put("crown", s * 11.5, 1.2, z + d * 8, 3.6, 2, 3.16, "#579552");
      obstacle(s * 11.5, z + d * 8, 4.3, 3.54, false, 1.95);
    }
}
function buildingDetails() {
  // Floor bands, projecting sun shades, recessed doorways and roof parapets.
  const labels = landmarks.filter((l) => l[6] === "school" || l[6] === "star");
  for (const { x, z, w, d, h } of blocks) {
    if (w < 25 || x === 0 || x === -109 || x === -128 || diningHalls.some((l) => l[1] === x && l[3] === z))
      continue;
    const width = w - 0.5,
      depth = d - 0.5,
      front = z + depth * 0.5,
      dorm = z < -120;
    const sign = labels.find((l) => Math.abs(l[1] - x) < 6 && Math.abs(l[3] - z) < 6);
    const trim = dorm ? "#bc7754" : "#e6e8df",
      windowFrame = "#33536b";
    for (let s of [-1, 1]) {
      box(x, h + 0.81, z + (s * depth) / 2, width, 0.56, 0.23, trim);
      box(x + (s * width) / 2, h + 0.81, z, 0.23, 0.56, depth, trim);
      box(x + s * 2.81, h * 0.5, front + 0.48, 0.36, h + 0.9, 0.44, trim);
      box(x + s * 1.22, 1.63, front + 0.69, 0.1, 3.22, 0.14, white);
      box(x + s * 0.21, 1.56, front + 0.78, 0.048, 0.51, 0.07, "#d2ae68");
    }
    box(x, 1.8, front + 0.69, 0.1, 3.6, 0.14, white);
    box(x, 2.77, front + 0.69, 5.2, 0.106, 0.11, white);
    box(x, 3.55, front + 2.94, 8.1, 0.17, 0.27, windowFrame);
    for (let i = 0; i < 3; i++)
      box(x, 0.08 + i * 0.11, front + 2.58 - 0.46 * i, 8 - i * 0.37, 0.15, 0.83, stone);
    if (dorm) {
      for (let k = 1; k <= 5; k++)
        for (let s of [-1, 1]) {
          box(x + s * 9, 3.32 * k + 0.46, front + 0.54, 10.4, 0.83, 0.16, "#98b6b7");
          box(x + s * 9, 3.32 * k + 0.88, front + 0.54, 10.58, 0.079, 0.19, white);
        }
      continue;
    }
    for (let y = 3.32; y < h - 0.5; y += 3.32) {
      box(x, y + 0.18, front + 0.4, width + 0.15, 0.15, 0.74, white);
      box(x, y - 0.115, front + 0.32, width, 0.1, 0.55, "#8e9fa4");
    }
    if (x === 105 || x === -110) {
      for (let j = -19; j <= 19; j++)
        if (Math.abs(j) > 3)
          box(
            x + (j * width) / 40,
            h * 0.53,
            front + 0.83,
            0.22,
            h * 0.96,
            0.9,
            x === 105 ? "#d97e4f" : "#e4d6bc",
          );
    }
    if (sign?.[7]) academicEntrance(sign, x, h, front, width);
    if (sign) {
      const lettering = canvasTex(768, 116, (g, w, h) => {
        g.fillStyle = "#204878";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#ffce77";
        g.fillRect(0, 0, 19, h);
        g.fillStyle = "#ffffff";
        g.textAlign = "center";
        g.font = '600 75px "PingFang SC","Microsoft YaHei",sans-serif';
        g.fillText(sign[0].includes("·") ? sign[0] : sign[0].split("").join(" "), w / 2, 84, w - 67);
      });
      box(x, 4.27, front + 2.71, 6.5, 1.03, 0.49, white);
      decorPlane(x, 4.27, front + 2.976, 6.4, 0.92, new T.MeshBasicMaterial({ map: lettering }));
    }
  }
  // Library arcade with stone tile joints, ribbed glass and circular central window.
  for (let i = -6; i <= 6; i++) {
    const x = i * 2.9,
      z = -61 + 2.95 * (i / 6) ** 2,
      a = -i * 0.055;
    function rib(u, y, f, w, h, d, c) {
      box(x + Math.cos(a) * u + Math.sin(a) * f, y, z - Math.sin(a) * u + Math.cos(a) * f, w, h, d, c, a);
    }
    for (let j = 1; j < 9; j++) {
      const y = 3.12 * j + 1.36;
      rib(0, y - 0.86, 0.31, 2.96, 0.128, 0.39, "#f4d3ad");
      rib(0, y + 0.824, 0.29, 2.99, 0.127, 0.25, "#ad795c");
      rib(0, y + 0.206, 0.23, 2.97, 0.068, 0.098, "#94bcc2");
      for (let u of [-1.23, -0.4, 0.4, 1.23]) rib(u, y, 0.26, 0.041, 1.6, 0.08, "#88a6ae");
      for (let k = 1; k <= 2; k++) rib(0, y + 0.83 + k * 0.45, 0.126, 3, 0.026, 0.08, "#c59070");
    }
    if (Math.abs(i) > 1) rib(0, 14, 0.18, 0.045, 27.7, 0.109, "#b67c58");
  }
  mesh(new T.CircleGeometry(2.12, 48), new T.MeshLambertMaterial({ color: "#345169" }), 0, 24.5, -59.15);
  const ring = mesh(
    new T.TorusGeometry(2.17, 0.226, 8, 56),
    new T.MeshLambertMaterial({ color: "#f2cea8" }),
    0,
    24.5,
    -59.05,
  );
  ring.castShadow = true;
  for (let j = -2; j <= 2; j++) {
    const q = 2 * Math.sqrt(4.3 - (j * 0.69) ** 2);
    box(j * 0.69, 24.5, -59.07, 0.065, q, 0.067, "#94b0b6");
    box(0, 24.5 + j * 0.69, -59.07, q, 0.064, 0.067, "#94b0b6");
  }
  box(0, 7.88, -57.91, 16.58, 0.24, 3.68, "#ffe5be");
  box(0, 5.27, -57.91, 16.2, 0.13, 3.54, "#ac775f");
  box(0, 3.85, -58.55, 14.2, 0.13, 0.17, "#9aaeb0");
  for (let j = -3; j <= 3; j++) box(j * 2 + 0.96, 2.27, -58.48, 0.092, 3.01, 0.186, "#b1bbc1");
  for (let s of [-1, 1]) {
    box(s * 7.39, 2.68, -56.86, 0.86, 5.37, 1.05, "#ecc39e");
    for (let i = 0; i < 2; i++) {
      const u = s * (8.95 + i * 4.33);
      box(u, 0.46, -54.75, 3.86, 0.92, 2.04, "#b58e74");
      put("crown", u, 1.01, -54.75, 3.96, 1.46, 2.23, "#57864b");
    }
  }
  // A radial frame around the gym's glazed drum.
  for (let j = 0; j < 56; j++) {
    const a = (tau * j) / 56;
    for (let y of [1.27, 4.52, 7.75, 10.86]) {
      box(-109 + Math.sin(a) * 21.05, y, -78 + Math.cos(a) * 20.05, 2.47, 0.165, 0.24, "#ebefe6", a);
    }
    box(-109 + Math.sin(a) * 21.02, 6, -78 + Math.cos(a) * 20.04, 0.087, 11.35, 0.135, "#557e8f", a);
  }
  for (let s of [-1, 1]) {
    box(-109 + 4 * s, 2.52, -56, 0.56, 5.02, 0.52, white);
  }
  box(-109, 5, -56, 10.5, 0.47, 5.8, white);
  box(-109, 2.15, -57.7, 8.62, 4.29, 1.42, ink);
}

// Render a small mirrored view through the water plane. Distort its projected UVs in the lake shader.
const reflection = {
  camera: new T.PerspectiveCamera(),
  plane: new T.Plane(new V(0, 1, 0), -0.104),
  view: new T.Matrix4(),
  frustum: new T.Frustum(),
  bounds: new T.Box3(new V(37, 0.1, 74), new V(109, 0.11, 130)),
  previous: new T.Matrix4(),
  day: -1,
  last: -1,
};
function lakeMaterial() {
  const rt = (reflection.target = new T.WebGLRenderTarget(innerWidth < 740 ? 400 : 704, 400));
  waterUniforms.mirror = { value: rt.texture };
  waterUniforms.reflectedView = { value: reflection.view };
  return new T.ShaderMaterial({
    uniforms: waterUniforms,
    vertexShader: `
   uniform mat4 reflectedView;
   varying vec4 mirrorP;
   varying vec3 pos;
   void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    pos=p.xyz;mirrorP=reflectedView*p;
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
    fragmentShader: `
   varying vec4 mirrorP;
   varying vec3 pos;
   uniform sampler2D mirror;
   uniform float time,shine;
   uniform vec3 tint;
   void main(){
    vec2 p=pos.xz;
    float t=time*.77;
    float a=sin(p.y*5.8+sin(p.x*1.5+t)*1.1+t*1.2)+sin(p.y*3.6+sin(p.x*1.7-t)*.75-t);
    float b=sin(p.x*3.4+p.y*4.3+t*.61+sin(p.x+p.y*.3-t*1.5)*2.);
    float wave=sin(p.x*6.+p.y*9.+sin(p.x*2.+t*1.1)+t);
    vec2 uv=mirrorP.xy/max(.0001,mirrorP.w)*.5+.5;
    vec2 shift=vec2(b+.34*wave, a+.5*wave)*vec2(.003,.006);
    vec3 reflected=texture2D(mirror,clamp(uv+shift,.002,.998)).rgb;
    vec3 ray=normalize(cameraPosition-pos);
    float edge=smoothstep(.74,1.,length((p-vec2(73.,102.))/vec2(36.,28.)));
    float fresnel=.23+.43*pow(1.-abs(ray.y),3.);
    vec3 shallow=vec3(.28,.91,.76)*shine;
    vec3 base=mix(tint,shallow,.32*edge)*(.93+a*.052+b*.023);
    vec3 rgb=mix(base,reflected,fresnel);
    rgb+=vec3(smoothstep(3.03,3.67,a+b+wave)*.76*shine);
    gl_FragColor=vec4(rgb,1.);
    #include <colorspace_fragment>
   }`,
  });
}
function lakeView() {
  const r = reflection,
    m = r.camera;
  if (camera.position.y <= 0.107) return;
  const vp = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  if (!r.frustum.setFromProjectionMatrix(vp).intersectsBox(r.bounds)) return;
  const nearLake = r.bounds.distanceToPoint(camera.position) < 90;
  if (r.day === dayIndex && clock - r.last < (vp.equals(r.previous) ? 0.6 : nearLake ? 0.085 : 0.28)) return;
  r.day = dayIndex;
  r.last = clock;
  r.previous.copy(vp);
  m.position.copy(camera.position);
  m.position.y = 0.208 - m.position.y;
  const forward = camera.getWorldDirection(new V());
  forward.y *= -1;
  m.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
  m.up.y *= -1;
  m.lookAt(forward.add(m.position));
  m.updateMatrixWorld(true);
  m.projectionMatrix.copy(camera.projectionMatrix);
  // Oblique near clipping keeps roads and grass underneath the mirror out of the render.
  const plane = r.plane.clone().applyMatrix4(m.matrixWorldInverse);
  const cp = new T.Vector4(...plane.normal.toArray(), plane.constant);
  const q = new T.Vector4(Math.sign(cp.x), Math.sign(cp.y), 1, 1).applyMatrix4(camera.projectionMatrixInverse);
  cp.multiplyScalar(2 / cp.dot(q));
  const e = m.projectionMatrix.elements;
  e[2] = cp.x;
  e[6] = cp.y;
  e[10] = cp.z + 1;
  e[14] = cp.w;
  m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
  r.view.multiplyMatrices(m.projectionMatrix, m.matrixWorldInverse);
  r.surface.visible = false;
  sky.dome.position.copy(m.position);
  renderer.setRenderTarget(r.target);
  renderer.render(world, m);
  renderer.setRenderTarget(null);
  sky.dome.position.copy(point);
  r.surface.visible = true;
}
function shore() {
  // Stone promenade and lotus clusters.
  const ring = mesh(
    new T.RingGeometry(1, 1.123, 112),
    new T.MeshLambertMaterial({ color: "#dfcead" }),
    73,
    0.057,
    102,
  );
  ring.scale.set(37.24, 29.27, 1);
  ring.rotation.x = -PI / 2;
  ring.receiveShadow = true;
  for (let i = 0; i < 128; i++) {
    const a = (i * tau) / 128;
    const at = (r) => new V(73 + 37.24 * r * Math.cos(a), 0.067, 102 + 29.27 * r * Math.sin(a));
    bar(at(1), at(1.123), 0.031, "#b8ad96");
  }
  for (let j = 0; j < 12; j++) {
    const angle = (j * tau) / 12;
    for (let i = 0; i < 15; i++) {
      const a = angle + (variation() - 0.5) * 0.28,
        r = 0.78 + variation() * 0.21;
      const x = 73 + 36 * r * Math.cos(a),
        z = 102 + 28 * r * Math.sin(a);
      cyl(
        x,
        0.147 + variation() * 0.022,
        z,
        0.56 + variation() * 0.59,
        0.023,
        0.8,
        sample(["#49865d", "#80ae51", "#5ca04f"]),
      );
      if (i % 4 === 0) {
        cyl(x, 0.31, z, 0.036, 0.34, 0.036, "#358368");
        for (let k = 0; k < 6; k++)
          put(
            "rock",
            x + 0.13 * Math.cos((k * PI) / 3),
            0.46,
            z + 0.13 * Math.sin((k * PI) / 3),
            0.2,
            0.31,
            0.2,
            k % 2 ? "#ffb0c1" : "#ffe1de",
            k,
          );
        put("rock", x, 0.54, z, 0.16, 0.16, 0.16, "#f8c054");
      }
    }
  }
  // Open timber pergola with a shaded bench along the far bank.
  const x = 112,
    z = 119,
    a = -0.53;
  const post = (u, y, v, w, h, d, c) =>
    box(x + u * Math.cos(a) + v * Math.sin(a), y, z - u * Math.sin(a) + v * Math.cos(a), w, h, d, c, a);
  for (let j = -17; j <= 17; j++) post(0, 0.075, j * 0.35, 5, 0.14, 0.338, "#c78756");
  for (let s of [-1, 1]) {
    for (let j = -1; j <= 1; j++) post(1.97 * s, 2.14, 5.1 * j, 0.27, 4.17, 0.27, "#915b3f");
    post(1.97 * s, 4.13, 0, 0.27, 0.37, 12.71, "#814128");
  }
  for (let j = -13; j <= 13; j++) post(0, 4.42, j * 0.5, 5.56, 0.25, 0.177, "#ab714e");
  for (let j = -1; j <= 1; j++) post(1.31, 0.61, j * 3.45, 0.83, 0.155, 3.42, "#8e5139");
  for (let j = 0; j < 7; j++) post(1.31, 0.34, (j - 3) * 1.62, 0.46, 0.6, 0.26, "#563d36");
  for (const [u, v] of [
    [48, 129],
    [64, 139],
    [99, 132],
    [116, 98],
    [113, 81],
    [80, 66],
    [56, 77],
  ]) {
    const h = 7 + variation() * 3;
    cyl(u, h * 0.32, v, 0.49, h * 0.64, 0.49, "#6c4c37");
    obstacle(u, v, 0.46, 0.46, false, h);
    trees.push([u, v, h, false]);
    shade(u, v, 11, 9);
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10;
      const X = u + Math.sin(a) * 2.26,
        Z = v + Math.cos(a) * 2.26,
        Y = h * (0.72 + 0.12 * variation());
      bar(new V(u, h * 0.4, v), new V(X, Y, Z), 0.18, "#684831", "c");
      put("crown", X, Y, Z, 4.39, 3.75, 4.77, "#77b753", a);
      for (let j = 0; j < 8; j++) {
        const q = a + (variation() - 0.5) * 1.31,
          r = 3.27 + variation(),
          H = 2.74 + variation() * 2.55;
        for (let k = 0; k < 3; k++)
          put(
            "leafy",
            u + r * Math.sin(q),
            Y - 0.32 - H * 0.27 * k,
            v + r * Math.cos(q),
            1.14 - k * 0.24,
            H * 0.65,
            1,
            sample(["#8bb846", "#96bf54", "#639b46", "#73ae4d"]),
            q + k * 0.47,
          );
      }
    }
  }
}
function campusLighting() {
  const glowTex = canvasTex(128, 128, (g) => {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let [i, c] of [
      [0, "#fff2d2"],
      [0.23, "#ffdc9288"],
      [0.63, "#ffbb5830"],
      [1, "#ffb76100"],
    ])
      grad.addColorStop(i, c);
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  });
  const pool = new T.MeshBasicMaterial({
    map: glowTex,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const glowMat = new T.SpriteMaterial({
    map: glowTex,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const planes = new T.InstancedMesh(geo.shadow, pool, lamps.length);
  lamps.forEach(([x, z], i) => {
    planes.setMatrixAt(i, new T.Matrix4().makeScale(9, 1, 9).setPosition(x, 0.117, z));
    const halo = new T.Sprite(glowMat);
    halo.position.set(x, 4.57, z);
    halo.scale.set(3.6, 3.6, 1);
    world.add(halo);
  });
  world.add(planes);
  artMaterials.pools = pool;
  artMaterials.halos = glowMat;
}
function campusDetails() {
  for (let s of [-1, 1])
    for (let i = 0; i < 2; i++) {
      const x = s > 0 ? (i ? 22.7 : 23.4) : i ? -18.6 : -18.2,
        z = i ? 154 : s > 0 ? 137 : 132;
      tree(x, z, i ? 12.8 : 11.6, true);
      obstacle(x, z, 0.61, 0.61, false, 12);
    }
  campusGardens();
  greenery();
  entrance();
  square();
  buildingDetails();
  shopPlaques();
  shore();
  campusLighting();
  accentLights();
  bikeRacks();
}

function campusGardens() {
  // A pair of curved planting beds marks the pedestrian axis behind the main gate.
  for (let s of [-1, 1]) {
    for (let j = 0; j < 30; j++) {
      const t = j / 29,
        x = s * (21 + 46 * t),
        z = 88 + 5.3 * Math.sin(PI * t),
        r = -s * 0.34 * Math.cos(PI * t);
      for (let k of [-1, 1]) {
        box(x, 0.21, z + k * 2.2, 1.81, 0.39, 0.26, "#d8c7b5", r);
        put("crown", x, 0.55, z + k * 1.5, 2.45, 1.36, 1.82, k < 0 ? "#4c9b5d" : "#9ecb51", r);
        put("flowers", x + 0.24, 0.97, z + k * 1.69, 1.96, 0.56, 1, white, r);
      }
      if (j % 7 === 1) put("crown", x, 1.18, z, 3.35, 2.88, 3.35, "#438853");
      if (s > 0 && j >= 6) break;
    }
    for (let z of [62, -1]) {
      const x = s === 1 ? 47 : -48;
      surface(x, z, 7.5, z > 0 ? 19 : 20, white, 0.056);
      for (let k of [-1, 1]) {
        for (let j = 0; j < 10; j++) {
          put(
            "crown",
            x + k * 5.6,
            0.49,
            z + j * 1.31 - 6.2,
            2.3,
            1.26,
            2.22,
            sample(["#619e46", "#679f51", "#54965b"]),
            j,
          );
          put("flowers", x + k * 5.6, 1.03, z + j * 1.31 - 6.2, 1.72, 0.48, 1, white, PI / 2);
        }
        lamp(x + k * 4.5, z + 3);
      }
    }
    for (let i = 0; i < 9; i++) {
      const x = s * (30 + i * 4.8),
        z = 61.7;
      if (Math.abs(Math.abs(x) - 48) < 7) continue;
      for (let j = 0; j < 4; j++) put("crown", x + j * 0.97, 0.6, z, 2.29, 1.8, 2.37, "#489359", j);
    }
  }
}
function accentLights() {
  geo.trim = geo.b;
  artMaterials.trim = new T.MeshLambertMaterial({ color: "#e44529" });
  for (let i = 0; i < 30; i++) {
    const edge = (t) => new V(-40 + 73 * t, 7.1 + 6.3 * t * t * t + 1.2 * (1 - t) ** 4, 106.68);
    bar(edge(i / 30), edge((i + 1) / 30), 0.114, "#ffffff", "trim");
  }
  geo.lining = geo.b;
  artMaterials.lining = new T.MeshLambertMaterial({ color: "#ecd4b1" });
  for (let s of [-1, 1]) {
    put("lining", 33 + s * 1.67, 8.1, 106.14, 0.124, 15.53, 0.087, white);
    put("lining", 33 + s * 2.56, 25.53, 105.29, 0.065, 6.21, 0.074, white);
    put("lining", 7.46 * s, 2.75, -56.28, 0.139, 5.11, 0.135, white);
  }
  put("lining", 33, 28.81, 105.36, 5.48, 0.07, 0.086, white);
  put("lining", 0, 5.3, -56.075, 16.18, 0.119, 0.089, white);
  put("lining", 21, 3.42, 110.84, 21.22, 0.05, 0.067, white);
  for (let j = 0; j < 13; j++)
    put("lining", -34 + j * 5.2, 7.086 + 6.3 * ((6 + j * 5.2) / 73) ** 3, 106.7, 0.27, 0.24, 0.24, white);
}

function bikeRacks() {
  geo.tyre = new T.TorusGeometry(0.335, 0.023, 5, 20);
  artMaterials.tyre = lit;
  const black = "#2b3742";
  function bike(x, z, r, c) {
    const pos = (u, h, d = 0) =>
      new V(x + u * Math.cos(r) + d * Math.sin(r), h, z - u * Math.sin(r) + d * Math.cos(r));
    const a = pos(-0.525, 0.42),
      b = pos(0.525, 0.42),
      crank = pos(-0.085, 0.38),
      saddle = pos(-0.193, 0.938),
      top = pos(0.367, 0.889);
    for (let u of [-0.525, 0.525]) {
      const q = pos(u, 0.42);
      put("tyre", q.x, 0.42, q.z, 1, 1, 1, black, r);
      for (let j = 0; j < 6; j++) {
        const l = 0.331 * Math.cos((j * PI) / 6),
          h = 0.331 * Math.sin((j * PI) / 6);
        bar(pos(u + l, 0.42 + h), pos(u - l, 0.42 - h), 0.009, "#ccd3d3");
      }
    }
    for (let [u, v] of [
      [a, crank],
      [crank, saddle],
      [a, saddle],
      [saddle, top],
      [top, crank],
      [top, b],
    ])
      bar(u, v, 0.045, c);
    bar(top, pos(0.41, 1.107), 0.034, black);
    bar(pos(0.41, 1.107, -0.268), pos(0.41, 1.107, 0.268), 0.043, black);
    put("rock", saddle.x, 1.001, saddle.z, 0.31, 0.103, 0.162, black, r);
    const q = pos(0.63, 0.922);
    box(q.x, 0.922, q.z, 0.283, 0.177, 0.319, "#4e6878", r);
    shade(x, z, 2.1, 1.4);
  }
  for (const [x, z, r, n] of [
    [-20.5, 116, -0.58, 4],
    [33, 57.2, -0.79, 4],
    [-32, 56.3, 0.91, 5],
    [26, -48, 0.77, 4],
    [-25, -48, -0.66, 3],
    [19, -120, -0.53, 6],
    [94, 62, -0.9, 5],
  ]) {
    for (let j = 0; j < n; j++)
      bike(
        x + j * 1.3,
        z + variation() * 0.18,
        r + variation() * 0.3,
        sample(["#1bbadb", "#204e83", "#f9b12a", "#67c8c6"]),
      );
    obstacle(x + (n - 1) * 0.65, z, n * 1.3, 1.42, false, 1.22);
  }
}

// Large wall numbers stay legible when a floating marker is hidden by the roof.
function facadeSign(x, y, z, w, h, text, bg, colour = "#fff") {
  const map = canvasTex(768, Math.round((768 * h) / w), (ctx, W, H) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = colour;
    ctx.font = "bold " + Math.round(H * 0.69) + 'px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(text, W / 2, H * 0.53, W * 0.9);
  });
  decorPlane(x, y, z, w, h, new T.MeshBasicMaterial({ map }));
}
function academicEntrance(place, x, h, front, width) {
  const n = place[7],
    colour = n === 11 ? "#174987" : n === 4 ? "#9c4a32" : n % 2 ? "#196969" : "#38567a";
  const bay = x - width / 2 + 3;
  box(bay, h * 0.5, front + 0.88, 4, h + 1.5, 1.28, stone);
  box(bay, h * 0.5, front + 1.55, 3.4, h + 0.74, 0.12, colour);
  facadeSign(bay, h - 2.18, front + 1.63, 3.4, 3.17, String(n).padStart(2, "0"), colour);
  for (const s of [-1, 1]) {
    box(x + s * 3.67, 1.8, front + 2.45, 0.28, 3.6, 0.28, white);
    box(x + s * 3.67, 0.35, front + 2.45, 0.48, 0.7, 0.48, stone);
    obstacle(x + s * 3.67, front + 2.45, 0.35, 0.35, false, 3.6);
  }
  if (n === 4 || n === 11 || n === 8) {
    for (let j = 0; j < 12; j++)
      box(
        x + 4 + (j * (width / 2 - 5)) / 11,
        h * 0.52,
        front + 0.93,
        0.17,
        h - 0.4,
        1,
        n === 4 ? "#b97042" : white,
      );
    box(x, h + 0.89, front + 0.48, width + 1.5, 0.42, 3.2, white);
  }
  if (n === 11) {
    box(x, 6.22, front + 1.29, 10.1, 1.64, 0.51, white);
    facadeSign(x, 6.22, front + 1.56, 9.9, 1.44, "圣 光 机 联 合 学 院", colour, "#ffdfa2");
  }
}
function diningHall([name, x, , z, , , , number, levels]) {
  const floors = levels.split("　"),
    h = floors.length * 4,
    f = z + 6;
  const accent = number === 1 ? "#b5512f" : number === 3 ? "#176457" : "#315487";
  obstacle(x, z, 31, 12.6, true, h + 0.6);
  box(x, h / 2, z, 30, h, 12, "#f3d8b0");
  for (let i = 0; i < 4; i++) {
    const r = (i * PI) / 2;
    wallFace(
      x + Math.sin(r) * (i % 2 ? 15.03 : 6.03),
      h / 2,
      z + Math.cos(r) * (i % 2 ? 15.03 : 6.03),
      i % 2 ? 12 : 30,
      h,
      floors.length,
      2,
      r,
    );
  }
  for (let j = 1; j <= floors.length; j++) {
    box(x, 4 * j - 0.23, z, 31, 0.46, 13.7, white);
    box(x, 4 * j - 0.4, f + 0.88, 31, 0.19, 0.1, accent);
    box(x, 4 * j - 1.9, f + 0.1, 30, 0.11, 0.17, "#fce4b6");
    if (number === 1 && j === 3) {
      box(x + 9, 10, f + 0.48, 10.5, 1.97, 0.28, white);
      facadeSign(x + 9, 10, f + 0.64, 10.26, 1.76, "3F   健 身 房", "#174269", "#fff1ab");
      for (let i = -3; i <= 0; i++) {
        const u = x + i * 3.67;
        box(u + 1.7, 9.86, f + 0.49, 2.5, 0.125, 0.125, "#f5eada");
        for (let side of [-1, 1]) {
          box(u + 1.7 + side * 0.96, 9.86, f + 0.49, 0.34, 0.98, 0.22, "#f5eada");
          box(u + 1.7 + side * 1.26, 9.86, f + 0.49, 0.18, 0.59, 0.21, "#f5eada");
        }
      }
    } else facadeSign(x + 10, 4 * j - 2.04, f + 0.41, 6.15, 1.18, floors[j - 1], accent);
  }
  for (let i = -4; i <= 4; i++) {
    box(x + i * 3.67, h / 2, f + 0.17, 0.23, h, 0.4, white);
    if (Math.abs(i) >= 2) box(x + i * 3.67, 1.87, f + 2.37, 0.29, 3.74, 0.36, "#945432");
  }
  box(x, h + 0.12, z, 29, 0.26, 11.8, "#93acb4");
  box(x, h + 0.48, z - 1, 13, 0.8, 6, stone);
  box(x, h + 0.91, z - 1, 14, 0.17, 6.6, white);
  box(x, 3.44, f + 1.6, 31, 0.33, 3.5, accent);
  box(x, 3.22, f + 1.6, 31, 0.115, 3.5, "#e8bd84");
  box(x, 4.24, f + 3.17, 10, 1.59, 0.55, "#fff2da");
  facadeSign(
    x,
    4.24,
    f + 3.46,
    9.8,
    1.41,
    number === 5 ? "第五餐厅 · 第六餐厅" : floors[0].slice(3).split("").join(" "),
    accent,
  );
  surface(x, z + 10, 31, 8, "#fff0da", 0.05);
  for (let s of [-1, 1]) {
    for (let j = 0; j < 3; j++) box(x + s * (0.14 + j * 1.4), 1.6, f + 0.22, 0.09, 3.2, 0.13, white);
    box(x + s * 0.26, 1.37, f + 0.31, 0.09, 0.72, 0.11, "#fcd679");
    const u = x + s * 10,
      v = f + 4.5;
    cyl(u, 1.39, v, 0.09, 2.78, 0.09, ink);
    cyl(u, 0.82, v, 1.84, 0.14, 1.84, "#fff3d3");
    for (let k of [-1, 1]) {
      cyl(u + 1.31 * k, 0.28, v, 0.27, 0.56, 0.27, ink);
      cyl(u + 1.31 * k, 0.57, v, 0.68, 0.12, 0.68, accent);
    }
    put("cone", u, 2.88, v, 4.4, 0.93, 4.4, number === 3 ? "#efa249" : "#e66544");
    cyl(u, 2.42, v, 4.4, 0.13, 4.4, "#fff8e8");
    obstacle(u, v, 3.45, 1.9, false, 3.31);
    bed(x + 6 * s, f + 4.6, 3, 1.4);
    tree(x + 14 * s, f + 8, 7, s > 0);
  }
}

// Window displays are painted onto one texture per shop instead of hundreds of meshes.
function shopDisplay(shop) {
  const fruit = shop.name.includes("水果"),
    market = shop.width > 10 || shop.name.includes("超市") || shop.name === "7-Eleven";
  return canvasTex(768, 256, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#173a54");
    bg.addColorStop(1, "#557781");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) {
      g.fillStyle = "#ffe89f";
      g.fillRect(45 + 148 * i, 9, 85, 5);
    }
    const colours = fruit
      ? ["#fdc252", "#db5841", "#bfd467", "#8daa57"]
      : ["#e09e69", "#f2d490", "#67b1be", "#f47a67", "#add199"];
    for (let s of [0, 1]) {
      const u = 14 + s * 505;
      for (let j = 0; j < (market ? 4 : 2); j++) {
        const v = 205 - j * 43;
        g.fillStyle = "#e2b37f";
        g.fillRect(u, v, 234, 6);
        for (let k = 0; k < 12; k++) {
          const x = u + k * 19.5 + 10;
          g.fillStyle = colours[(k * 3 + j * 7 + s) % 5];
          if (fruit) {
            g.beginPath();
            g.arc(x, v - 11, 10, 0, tau);
            g.fill();
          } else {
            g.fillRect(x - 7, v - 28, 14, 27);
            g.fillStyle = "#fff7d8";
            g.fillRect(x - 7, v - 20, 14, 7);
          }
        }
      }
      if (!market) {
        g.fillStyle = "#f6ead2";
        g.fillRect(u + 4, 41, 219, 62);
        g.textAlign = "center";
        g.fillStyle = shop.color;
        g.font = "bold 28px sans-serif";
        g.fillText(shop.name === "益禾堂" ? (s ? "现制茶饮" : "烤奶") : shop.type, u + 114, 82, 200);
      }
    }
    for (let x = 0; x < w; x += 128) {
      g.fillStyle = "#c5e9ff22";
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + 109, 0);
      g.lineTo(x, 178);
      g.fill();
      g.fillStyle = "#a9bfcb";
      g.fillRect(x, 0, 5, h);
    }
    g.fillStyle = "#ffe4b4";
    g.fillRect(266, 104, 236, 9);
  });
}
function buildShops() {
  surface(106, -127, 23, 12, "#fff4de", 0.045);
  surface(-56, -179, 78, 9, "#fff4de", 0.044);
  surface(40, -179, 29, 9, "#fff4de", 0.044);
  surface(-99, -11, 33, 13, white, 0.049);
  surface(-85, -12, 12, 7, white, 0.052);
  for (const entry of shops) {
    if (!entry.width) continue;
    const [, x, , z] = landmarks[entry.dest],
      f = z + 4,
      w = entry.width;
    if (entry.name === "益禾堂") teaCounter(x, f);
    obstacle(x, z, w, 8.2, true, 5.85);
    box(x, 2.74, z, w - 0.02, 5.48, 8, "#f4e0c2");
    box(x, 5.49, z, w, 0.3, 8.9, white);
    box(x, 5.69, z, w - 0.41, 0.16, 7.85, "#586979");
    box(x, 5.97, z - 1.5, 3.9, 0.58, 2.6, stone);
    const glass = new T.MeshBasicMaterial({ map: shopDisplay(entry) });
    const bays = w > 15 ? 3 : 1;
    for (let k = 0; k < bays; k++) {
      const u = x + ((k - (bays - 1) / 2) * w) / bays;
      decorPlane(u, 1.86, f + 0.03, w / bays - 0.53, 3.4, glass);
      for (const s of [-1, 1]) {
        box(u + 0.13 * s, 1.52, f + 0.14, 0.055, 0.68, 0.09, "#ffd996");
        box(u + (s * (w / bays - 0.41)) / 2, 1.89, f + 0.08, 0.34, 3.78, 0.39, white);
      }
    }
    box(x, 4.46, f + 0.2, w - 0.28, 1.58, 0.36, entry.color);
    facadeSign(x, 4.47, f + 0.403, Math.min(9.68, w - 0.31), 1.51, entry.name, entry.color);
    const n = 2 * Math.round(w * 0.73) + 1;
    for (let i = 0; i < n; i++) {
      const u = x + ((i - (n - 1) / 2) * (w - 0.2)) / n,
        fabric = i % 2 ? "#fff3dc" : entry.color;
      box(u, 3.54, f + 0.91, (w - 0.2) / n, 0.14, 1.94, fabric);
      box(u, 3.39, f + 1.82, (w - 0.2) / n, 0.3, 0.1, fabric);
    }
    for (let s of [-1, 1]) {
      const u = x + s * (w / 2 - 1.28);
      cyl(u, 0.43, f + 1.33, 1.02, 0.78, 1.02, "#db9f72");
      put("crown", u, 1.06, f + 1.33, 1.17, 1.27, 1.17, "#609441");
      obstacle(u, f + 1.33, 1, 1, false, 1.6);
    }
    box(x, 0.11, f + 0.48, w - 0.2, 0.15, 1.1, stone);
  }
  for (const x of [-94, -74, -54, -34, -20, 26, 54]) lamp(x, -180);
  for (const x of [-40, 40]) {
    // Dormitory number facing the shops across the lane.
    const tex = canvasTex(384, 116, (g, w, h) => {
      g.fillStyle = "#1a5377";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#fff";
      g.textAlign = "center";
      g.font = "bold 74px sans-serif";
      g.fillText(x < 0 ? "8 号楼" : "14 号楼", 192, 85);
    });
    decorPlane(x, 4.6, -166.72, 4.9, 1.47, new T.MeshBasicMaterial({ map: tex }), PI);
  }
}
function shopPlaques() {
  // Directory plaques are placed on the host building, including for upper-floor shops.
  for (const site of shopSites) {
    if (site.entries[0].width || site.entries[0].facility) continue;
    const [, x, , z] = site.pin;
    const host = blocks.find((b) => b.x === x && b.z === z);
    const face = host ? z + host.d / 2 + (site.pin[6] === "food" ? 4.05 : 1.1) : -59.1;
    const u = x + (x === 0 ? 10 : x === 105 ? 8 : -9);
    const names = site.entries.filter((e) => !e.facility).map((e) => e.name);
    const dining = site.pin[6] === "food";
    const y = dining ? 5.52 : 2.24;
    if (dining) for (const side of [-1, 1]) box(u + side * 2.7, 4, face, 0.11, 1.62, 0.11, ink);
    box(u, y, face, 6.5, 2.17, 0.15, "#fdf4df");
    facadeSign(u, y + 0.39, face + 0.09, 6.26, 0.97, site.name + " · 店铺", "#674090");
    facadeSign(u, y - 0.56, face + 0.09, 6.26, 0.88, names.join("  /  "), "#fff7e8", "#473655");
  }
}

// A takeaway counter and tea cups distinguish the new shop from a general store.
function teaCounter(x, f) {
  const moss = "#145c46",
    cream = "#fff1d2";
  box(x + 2.72, 0.59, f + 0.5, 3.5, 1.18, 0.86, "#bd8853");
  for (let i = 0; i < 17; i++) box(x + 1.12 + i * 0.2, 0.59, f + 0.95, 0.07, 1.13, 0.07, "#e3ba81");
  box(x + 2.72, 1.22, f + 0.52, 3.64, 0.13, 1.05, cream);
  obstacle(x + 2.72, f + 0.54, 3.6, 1.12, false, 1.4);
  for (const [i, color] of ["#ce9562", "#b8d18b", "#efa960"].entries()) {
    const u = x + 1.53 + i * 0.47;
    cyl(u, 1.49, f + 0.66, 0.27, 0.41, 0.27, color);
    cyl(u, 1.71, f + 0.66, 0.32, 0.055, 0.32, cream);
    cyl(u, 1.82, f + 0.66, 0.037, 0.22, 0.037, moss);
    cyl(u, 1.48, f + 0.66, 0.28, 0.13, 0.28, moss);
  }
  facadeSign(x + 3.25, 2.46, f + 0.12, 1.64, 0.55, "取 餐", moss, cream);
  const u = x - 2.65;
  box(u, 0.83, f + 2.3, 1.44, 1.6, 0.18, "#a5673f");
  facadeSign(u, 1.02, f + 2.41, 1.29, 0.93, "烤奶", moss, cream);
  box(u, 0.39, f + 2.41, 1.15, 0.085, 0.04, "#ffc852");
  for (const side of [-1, 1]) box(u + 0.6 * side, 0.41, f + 2.02, 0.085, 0.81, 0.08, "#a5673f");
  obstacle(u, f + 2.2, 1.45, 0.6, false, 1.7);
}

// The north-west track sits on the roof. Its street entrance faces south.
function fitnessCenter(track) {
  const x = -128,
    z = -159,
    f = z + 31,
    navy = "#1d4060",
    blue = "#13788a",
    rim = "#ecf5ed";
  obstacle(x, z, 42, 62, true, 12.2);
  surface(x, -118.4, 44, 20, white, 0.047);
  box(x, 5.8, z - 2, 41.8, 11.6, 58, navy);
  flat(x, 12.16, z, 41.7, 61.9, new T.MeshLambertMaterial({ map: track }));
  const glass = new T.MeshLambertMaterial({
    color: "#70c6e6",
    opacity: 0.24,
    transparent: true,
    depthWrite: false,
  });
  for (const s of [-1, 1]) {
    box(x + 20.8 * s, 6, z, 0.4, 12, 62, rim);
    for (let j = -29; j < 30; j += 3) box(x + 21 * s, 6, z + j, 0.38, 12, 0.29, "#b6d3da");
    box(x, 12.76, z + 30.97 * s, 42, 0.12, 0.1, navy);
    box(x + 20.85 * s, 12.76, z, 0.1, 0.12, 62, navy);
    for (let j = -20; j <= 20; j += 2) box(x + j, 12.45, z + 30.97 * s, 0.09, 0.76, 0.09, navy);
    for (let j = -30; j <= 30; j += 2) box(x + 20.85 * s, 12.45, z + j, 0.09, 0.76, 0.09, navy);
  }
  for (let j = 0; j <= 3; j++) {
    box(x, j * 4, z, 42.5, 0.29, 62.6, rim);
    box(x, j * 4 - 0.21, f + 0.24, 42.5, 0.16, 0.34, blue);
  }
  for (let j = -7; j <= 7; j++) {
    box(x + 2.94 * j, 6, f, 0.2, 12, 0.28, rim);
    if (j === 7) continue;
    const u = x + 2.94 * j + 1.47;
    for (let level = 0; level < 3; level++) {
      box(u, level * 4 + 2, f - 3.94, 2.94, 3.74, 0.16, level === 0 ? "#317789" : "#386782");
      decorPlane(u, level * 4 + 2, f, 2.81, 3.69, glass);
      box(u, level * 4 + 3.21, f + 0.07, 2.94, 0.09, 0.13, rim);
      put("glow", u, level * 4 + 3.54, f - 1.77, 2.16, 0.08, 0.23, "#ffedc6");
    }
    if (Math.abs(u - x) > 5) {
      // Treadmill decks, rails and consoles in the second-floor windows.
      box(u, 4.38, f - 1.92, 1.4, 0.28, 2.51, "#202e42");
      for (const s of [-1, 1]) {
        bar(new V(u + s * 0.56, 4.47, f - 1.33), new V(u + s * 0.56, 5.9, f - 0.77), 0.122, rim);
        box(u + s * 0.56, 5.48, f - 1.3, 0.13, 0.13, 0.81, "#efa044");
      }
      box(u, 5.96, f - 0.76, 1.37, 0.63, 0.19, navy);
      box(u, 5.96, f - 0.64, 0.74, 0.29, 0.06, "#70d6cf");
    }
  }
  box(x, 4.23, f + 1.34, 18.4, 0.47, 3.83, rim);
  box(x, 5.26, f + 3.07, 18.1, 1.95, 0.46, navy);
  facadeSign(x, 5.26, f + 3.32, 17.86, 1.86, "杭 电 游 泳 健 身 中 心", navy);
  facadeSign(x + 13.6, 6.11, f + 0.26, 6.6, 1.45, "2F  健身房", blue);
  facadeSign(x - 11.76, 2.06, f + 0.26, 6.8, 1.45, "1F  游泳馆", blue);
  for (const s of [-1, 1]) {
    box(x + s * 7.7, 2.1, f + 2.8, 0.55, 4.2, 0.55, rim);
    obstacle(x + s * 7.7, f + 2.8, 0.58, 0.58, false, 4.2);
    box(x + s * 0.23, 1.62, f + 0.27, 0.08, 0.83, 0.08, "#efc06c");
    bed(x + s * 13.73, f + 4.87, 8.7, 1.87);
    bench(x + s * 13.73, f + 6.42);
    lamp(x + s * 18.76, f + 5.1);
  }
  for (let i = 0; i < 3; i++) box(x, 0.1 + i * 0.1, f + 2.95 - i * 0.72, 14 - i * 0.5, 0.18, 0.87, stone);
}

// A freestanding, bevelled letter installation on the south walk.
let drifts;
function springAvenue() {
  const x = -13.06,
    z = 150.38;
  const face = new T.MeshLambertMaterial({ color: "#2875ec", emissive: "#092467" }),
    edge = new T.MeshLambertMaterial({ color: "#fbfaf1" });
  const letter = (path, offset) => {
    const g = new T.ExtrudeGeometry(path, {
      depth: 0.39,
      bevelThickness: 0.045,
      bevelSize: 0.045,
      bevelSegments: 3,
    });
    const m = mesh(g, [face, edge], x + offset * 0.88, 0.59, z - 0.21);
    m.scale.set(0.88, 0.88, 1);
    m.castShadow = m.receiveShadow = true;
  };
  const H = new T.Shape();
  H.moveTo(0, 0);
  for (const [u, v] of [
    [0, 2.1],
    [0.46, 2.1],
    [0.46, 1.3],
    [1.15, 1.3],
    [1.15, 2.1],
    [1.61, 2.1],
    [1.61, 0],
    [1.15, 0],
    [1.15, 0.85],
    [0.46, 0.85],
    [0.46, 0],
  ])
    H.lineTo(u, v);
  letter(H, -2.72);
  const D = new T.Shape();
  D.moveTo(0, 0);
  D.lineTo(0, 2.1);
  D.lineTo(0.76, 2.1);
  D.bezierCurveTo(2.1, 2.1, 2.1, 0, 0.76, 0);
  const hole = new T.Path();
  hole.moveTo(0.48, 0.44);
  hole.lineTo(0.71, 0.44);
  hole.bezierCurveTo(1.46, 0.44, 1.46, 1.66, 0.71, 1.66);
  hole.lineTo(0.48, 1.66);
  D.holes.push(hole);
  letter(D, -0.86);
  const U = new T.Shape();
  U.moveTo(0, 2.1);
  U.lineTo(0, 0.81);
  U.bezierCurveTo(0, -0.34, 1.66, -0.34, 1.66, 0.81);
  U.lineTo(1.66, 2.1);
  U.lineTo(1.18, 2.1);
  U.lineTo(1.18, 0.81);
  U.bezierCurveTo(1.18, 0.25, 0.48, 0.25, 0.48, 0.81);
  U.lineTo(0.48, 2.1);
  letter(U, 1.11);
  box(x, 0.26, z, 6.61, 0.43, 1.46, "#c7a388");
  box(x, 0.48, z, 6.78, 0.12, 1.64, "#fff2d4");
  box(x, 0.36, z + 0.73, 6.6, 0.038, 0.04, "#965132");
  obstacle(x, z, 6.74, 1.52, false, 2.8);
  shade(x, z, 10, 3.6);
  for (let i = 0; i < 22; i++) {
    const u = x - 3.15 + i * 0.3;
    put("crown", u, 0.26, z + 0.92, 0.78, 0.49, 0.72, sample(["#84bd41", "#417a47", "#84aa35"]));
    put("flowers", u, 0.485, z + 1, 0.66, 0.38, 1, white, i * 0.71);
  }
  // Slender branches and sprays of blossom break up the edge of the canopies.
  for (const [u, v, h, pink] of trees) {
    if (!pink || Math.abs(u) > 35 || v < 0 || v > 180) continue;
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4 + v;
      const at = (r, y, da = 0) => new V(u + Math.cos(a + da) * h * r, h * y, v + Math.sin(a + da) * h * r);
      const fork = at(0.22, 0.49 + 0.04 * Math.sin(i));
      bar(at(0, 0.27), fork, 0.149, "#764738", "c");
      for (const s of [-1, 1]) {
        const tip = at(0.36 + 0.09 * variation(), 0.505 + variation() * 0.15, s * 0.24);
        bar(fork, tip, 0.076, "#905747", "c");
        for (let k = 0; k < 3; k++) {
          const w = 0.65 + variation() * 0.87;
          put(
            "blossoms",
            tip.x + variation() - 0.5,
            tip.y + variation() - 0.39,
            tip.z + variation() - 0.5,
            w,
            w * 0.82,
            w,
            sample(["#ffb5c9", "#ffd7db", "#ff98b2", "#ffd0dc"]),
            a,
          );
        }
      }
    }
  }
  // Petal trails are one instanced draw, independent of the camera and movement.
  const petal = new T.CircleGeometry(0.5, 7);
  const mat = new T.MeshBasicMaterial({ side: T.DoubleSide });
  drifts = new T.InstancedMesh(petal, mat, 610);
  drifts.frustumCulled = false;
  drifts.userData.petals = [];
  for (let i = 0; i < drifts.count; i++) {
    const falling = i < 420;
    const px = (variation() - 0.5) * 37,
      pz = i % 3 === 0 ? 25 + variation() * 110 : 129 + variation() * 45;
    const size = 0.037 + variation() * 0.095;
    drifts.setColorAt(i, col(sample(["#ffe4eb", "#ffb1c7", "#fff4ed", "#ff9cb8"])));
    if (falling) drifts.userData.petals.push({ px, pz, size, speed: 0.52 + variation() * 0.63 });
    else {
      dummy.position.set(px, 0.083, pz);
      dummy.scale.set(size, 0.56 * size, 1);
      dummy.rotation.set(-PI / 2, 0, px);
      dummy.updateMatrix();
      drifts.setMatrixAt(i, dummy.matrix);
    }
  }
  world.add(drifts);
}
function springWind(t) {
  const petals = drifts.userData.petals;
  for (let i = 0; i < petals.length; i++) {
    const { px, pz, size, speed } = petals[i],
      a = i + t * speed;
    const y = 10 - ((i * 4.253 + t * speed) % 10);
    dummy.position.set(px + 1.39 * Math.sin(a) - y * 0.47, y, pz + 0.87 * Math.cos(a * 1.55));
    dummy.rotation.set(a * 2.2, 1.18 * Math.cos(3 * a), a * 0.77);
    dummy.scale.set(size, size * 0.62, 1);
    dummy.updateMatrix();
    drifts.setMatrixAt(i, dummy.matrix);
  }
  drifts.instanceMatrix.needsUpdate = true;
}

// Project the animated skeleton onto the pavement. This keeps the sun shadow
// moving without rebuilding the 4096px campus shadow map every frame.
let runnerShadow;
function initRunnerShadow() {
  const mask = canvasTex(128, 128, () => {});
  mask.generateMipmaps = false;
  mask.minFilter = T.LinearFilter;
  runnerShadow = flat(
    0,
    0.111,
    0,
    5,
    5,
    new T.MeshBasicMaterial({
      map: mask,
      transparent: true,
      depthWrite: false,
      color: "#252948",
      opacity: 0.26,
    }),
  );
  runnerShadow.renderOrder = -1;
}
function castRunnerShadow() {
  runnerShadow.visible = player.g.visible && dayIndex !== 2;
  if (!runnerShadow.visible) return;
  const a = player,
    m = runnerShadow.material,
    sun = light.position;
  const dx = -sun.x / sun.y,
    dz = -sun.z / sun.y;
  const offset = jumpState.y + 1;
  runnerShadow.position.set(point.x + dx * offset, 0.111, point.z + dz * offset);
  const side = dayIndex ? 8 : 5;
  runnerShadow.scale.set(side / 5, side / 5, 1);
  m.opacity = (dayIndex ? 0.18 : 0.26) * (1 - jumpState.y * 0.14);
  const g = m.map.image.getContext("2d");
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, 128, 128);
  g.translate(64, 64);
  g.scale(128 / side, 128 / side);
  g.strokeStyle = "white";
  g.lineCap = g.lineJoin = "round";
  function line(w, ...joints) {
    g.lineWidth = w;
    g.beginPath();
    for (const joint of joints) {
      const mat = joint.matrixWorld.elements,
        h = mat[13] - 0.055 - offset;
      g.lineTo(mat[12] - point.x + dx * h, mat[14] - point.z + dz * h);
    }
    g.stroke();
  }
  line(0.48, a.pelvis, a.pack, a.face);
  line(0.56, a.face, a.face);
  for (const leg of a.legs) line(0.214, leg.hip, leg.knee, leg.ankle);
  for (const arm of a.arms) line(0.169, arm.shoulder, arm.elbow, arm.hand);
  m.map.needsUpdate = true;
}
