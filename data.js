"use strict";
// Positions are in our compact model, X east, Z south. [name, focus x/y/z, walk x/z, icon, building number?, details?]
const landmarks = [
  ["南大门", 29, 28, 104, -8, 160, "gate"],
  ["问鼎广场", 0, 18, 9, 1, 41, "tower"],
  ["图书馆", 0, 33, -62, -6, -18, "book"],
  ["月雅湖", 74, 4, 105, 41, 81, "lake"],
  ["一教 · 信仁楼", 47, 18, 46, 47, 74, "school", 1],
  ["六教 · 信诚楼", -52, 18, -59, -55, -42.5, "school", 6],
  ["体育馆", -109, 19, -78, -89, -34, "ball"],
  ["东田径场", 114, 4, -25, 91, 1, "flag"],
  ["学生活动中心", 105, 16, -78, 85, -49, "star"],
  ["生活区", 0, 19, -158, 0, -108, "home"],
  ["七教 · 信博楼", 52, 18, -59, 49, -42.5, "school", 7],
  ["行政楼", -109, 21, 54, -84, 81, "school"],
  ["二教 · 信义楼", -48, 18, 46, -48, 74, "school", 2],
  ["三教 · 信理楼", 48, 18, -18, 48, 9, "school", 3],
  ["四教 · 信智楼", -48, 18, -18, -48, 9, "school", 4],
  ["八教 · 信远楼", -72, 12, -88, -78, -73, "school", 8],
  ["九教 · 力行楼", 137, 18, 52, 131, 75, "school", 9],
  ["十教 · 笃学楼", 104, 15, 52, 109, 72, "school", 10],
  ["十一教 · 求新楼", 137, 18, 21, 134, 41, "school", 11, "圣光机联合学院"],
  ["十二教 · 守正楼", 104, 15, 21, 101, 41, "school", 12],
  ["一餐", -80, 14, -137, -83, -114, "food", 1, "1F 第一餐厅　2F 清真餐厅　3F 健身房"],
  ["三餐", 80, 14, -137, 74, -114, "food", 3, "1F 第三餐厅　2F 美食城　3F 教职工餐厅"],
  ["五餐 · 六餐", 120, 10, -185, 117, -162, "food", 5, "1F 第五餐厅　2F 第六餐厅"],
  ["一餐健身房", -71, 13, -132, -73, -114, "gym", null, "生活区 · 一餐三楼"],
  ["游泳健身中心", -128, 14, -155, -130, -111, "gym", null, "西北田径场 · 南门"],
];
const diningHalls = landmarks.filter((l) => l[6] === "food");

// A pin represents a street or host building. Individual storefronts on the street
// have separate walking positions. Never invent a doorway for an unlocated listing.
const shops = [];
function shopFront(name, x, z, color, type, width = 10) {
  const dest = landmarks.length;
  landmarks.push([name, x, 5.3, z, x - 1.7, z + 15.5, "shop"]);
  return { name, dest, color, type, width };
}
const shopSites = [
  {
    name: "8 号楼北侧",
    entries: [
      shopFront("奶茶店", -87, -190, "#ad5069", "茶饮"),
      shopFront("7-Eleven", -77, -190, "#086e57", "便利店"),
      shopFront("小吃店", -67, -190, "#b54b25", "小吃"),
      shopFront("水果店", -57, -190, "#477b31", "鲜果"),
      shopFront("卤味店", -47, -190, "#9b3632", "熟食"),
      shopFront("教育超市", -37, -190, "#225d93", "日用百货"),
      shopFront("水果捞", -27, -190, "#bc6142", "甜品"),
    ],
  },
  { name: "14 号楼", entries: [shopFront("教育超市", 40, -190, "#225d93", "日用百货", 23)] },
  {
    name: "一餐",
    entries: [
      { name: "1956 茶餐厅", dest: 20, type: "一楼档口" },
      { name: "五味盖饭", dest: 20, type: "一楼档口" },
      { name: "面食", dest: 20, type: "一楼档口" },
      { name: "一餐健身房", dest: 23, type: "三楼", facility: true },
    ],
  },
  {
    name: "三餐",
    entries: [{ name: "饮料站", dest: 21, type: "二楼美食城" }],
  },
  { name: "图书馆", entries: [{ name: "芸香咖啡", dest: 2, type: "六楼" }] },
  {
    name: "七教",
    entries: [
      { name: "云怡阁休闲吧", dest: 10, type: "南楼三层 · 饮品小吃" },
      { name: "杭电图文工作室", dest: 10, type: "打印复印" },
    ],
  },
  { name: "学生活动中心", entries: [{ name: "杭电图文工作室", dest: 8, type: "学活 · 打印复印" }] },
  { name: "教学区", entries: [shopFront("师生驿站", -107, -23, "#156f74", "教超 · 位置示意", 22)] },
  {
    name: "三餐门口",
    entries: [
      shopFront("益禾堂", 111, -137, "#13664c", "奶茶 · 水果店旁"),
      shopFront("水果店", 101, -137, "#58883c", "鲜果"),
    ],
  },
  { name: "西北田径场", entries: [{ name: "游泳健身中心", dest: 24, type: "健身房 · 南门", facility: true }] },
];
// The coffee listing is near the 8th dormitory supermarket, not a verified unit number.
const street = shopSites[0];
const market = street.entries.find((e) => e.name === "教育超市");
street.entries.push({ name: "瑞幸咖啡", dest: market.dest, type: "教超附近（示意）", nearby: true });
for (const site of shopSites) {
  const mid = site.entries[Math.floor((site.entries.length - 1) / 2)];
  site.pin = landmarks[mid.dest];
  site.letter = String.fromCharCode(65 + shopSites.indexOf(site));
  site.entries.forEach((entry) => shops.push({ ...entry, site }));
}
const otherShops = [
  { area: "生活区", names: ["文小二快餐（两家）", "1956 西点房", "打印店", "眼镜店"] },
  { area: "校内", names: ["理发店", "花房咖啡", "杭电文创", "手机电脑维修", "药店"] },
];

const T = THREE,
  V = T.Vector3,
  PI = Math.PI,
  tau = 2 * PI;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
  smooth = (t) => t * t * (3 - 2 * t);
let seed = 2018;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
const pick = (a) => a[Math.floor(rand() * a.length)];
const world = new T.Scene(),
  camera = new T.PerspectiveCamera(52, 1, 0.18, 950);
const geo = {
  b: new T.BoxGeometry(),
  c: new T.CylinderGeometry(0.5, 0.5, 1, 12),
  leaf: new T.DodecahedronGeometry(0.5, 0),
  rock: new T.IcosahedronGeometry(0.5, 0),
  cone: new T.ConeGeometry(0.5, 1, 10),
  disk: new T.CylinderGeometry(0.5, 0.5, 1, 72),
};
const batch = {},
  dummy = new T.Object3D(),
  lit = new T.MeshLambertMaterial(),
  glow = new T.MeshBasicMaterial();
const walls = [],
  blocks = [],
  lights = [],
  signs = [],
  peds = [],
  birds = [],
  windows = [],
  trees = [];
const col = (x) => new T.Color(x);
function put(type, x, y, z, w, h, d, color, rot = 0) {
  const o = dummy;
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  if (typeof rot === "number") o.rotation.set(0, rot, 0);
  else o.quaternion.copy(rot);
  o.updateMatrix();
  (batch[type] ??= []).push([o.matrix.clone(), col(color)]);
}
function box(x, y, z, w, h, d, c, r = 0) {
  put("b", x, y, z, w, h, d, c, r);
}
function cyl(x, y, z, w, h, d, c) {
  put("c", x, y, z, w, h, d, c);
}
function bar(a, b, size, color, kind = "b") {
  const v = b.clone().sub(a),
    mid = a.clone().lerp(b, 0.5);
  put(
    kind,
    mid.x,
    mid.y,
    mid.z,
    size,
    v.length(),
    size,
    color,
    new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), v.normalize()),
  );
}
function mesh(g, m, x, y, z) {
  const ob = new T.Mesh(g, m);
  ob.position.set(x, y, z);
  world.add(ob);
  return ob;
}
function flush(parent = world) {
  for (const [type, parts] of Object.entries(batch)) {
    const g = geo[type] || geo.b;
    const material = type === "glow" ? glow : artMaterials[type] || lit;
    // Separate the larger instance batches into neighborhoods for frustum culling.
    const areas = new Map();
    for (const part of parts) {
      const a = part[0].elements;
      const k = parts.length < 650 ? 0 : Math.floor(a[12] / 110) * 100 + Math.floor(a[14] / 110);
      if (!areas.has(k)) areas.set(k, []);
      areas.get(k).push(part);
    }
    for (const group of areas.values()) {
      const m = new T.InstancedMesh(g, material, group.length);
      group.forEach(([mat, c], i) => {
        m.setMatrixAt(i, mat);
        m.setColorAt(i, c);
      });
      m.castShadow = !["glow", "leafy", "flowers", "trim", "lining"].includes(type);
      m.receiveShadow = !["glow", "leafy", "flowers"].includes(type);
      parent.add(m);
    }
    parts.length = 0;
  }
}
function obstacle(x, z, w, d, show = true, h = 5) {
  const b = { x, z, w, d, h };
  walls.push(b);
  if (show) blocks.push(b);
}
function canvasTex(w, h, fn) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  fn(c.getContext("2d"), w, h);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function flat(x, y, z, w, d, mat) {
  let m = mesh(new T.PlaneGeometry(w, d), mat, x, y, z);
  m.rotation.x = -PI / 2;
  m.receiveShadow = true;
  return m;
}
const tile = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#c6c3b9";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      g.fillStyle = pick(["#eee7db", "#e7e3d9", "#ede9e2", "#e9e4de"]);
      g.fillRect(i * 64, j * 64, 63, 63);
    }
  for (let i = 0; i < 40000; i++) {
    g.fillStyle = rand() < 0.5 ? "#65617616" : "#fffffc44";
    g.fillRect(rand() * w, rand() * h, 2, 2);
  }
});
function surface(x, z, w, d, color, y = 0.025) {
  const tex = tile.clone();
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(w / 15, d / 15);
  flat(x, y, z, w, d, new T.MeshLambertMaterial({ color, map: tex }));
}
const contact = canvasTex(128, 128, (g) => {
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "#1429319e");
  grad.addColorStop(0.52, "#19313648");
  grad.addColorStop(1, "#243a4100");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
});
const shadeMat = new T.MeshBasicMaterial({ map: contact, transparent: true, depthWrite: false });
const shades = [];
function shade(x, z, w, d) {
  shades.push([x, z, w, d]);
}
function addShades() {
  const g = new T.PlaneGeometry(1, 1);
  g.rotateX(-PI / 2);
  const sh = new T.InstancedMesh(g, shadeMat, shades.length);
  shades.forEach(([x, z, w, d], i) =>
    sh.setMatrixAt(i, new T.Matrix4().makeScale(w, 1, d).setPosition(x, 0.101, z)),
  );
  world.add(sh);
}
function label(str, x, y, z, w, h, opts = {}) {
  const tex = canvasTex(1536, 224, (g, W, H) => {
    g.font = opts.font || '173px HDU, "Kaiti SC", serif';
    g.textBaseline = "middle";
    g.textAlign = "center";
    g.fillStyle = opts.color || "#fff9dc";
    g.shadowColor = "#51271c";
    g.shadowOffsetY = 4;
    g.shadowBlur = 6;
    for (let i = 0; i < str.length; i++)
      g.fillText(str[i], ((i + 0.5) * W) / str.length, H * 0.53, W / str.length);
  });
  const m = mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
    x,
    y,
    z,
  );
  m.rotation.y = opts.rot || 0;
  signs.push(m);
}
const white = "#fffaf0",
  stone = "#e1d2bb",
  brick = "#cb6951",
  ink = "#29475d",
  red = "#e4342b";
function gate() {
  const z = 104,
    X = 33;
  // The truss follows a rising curve and is braced on all three faces.
  const p = (i, j) => {
    let t = i / 30;
    return new V(
      -40 + 73 * t,
      7.1 + 6.3 * t * t * t + 1.2 * (1 - t) ** 4 + (j === 2 ? 2.25 : 0),
      z + [2.55, -2.55, 0][j],
    );
  };
  for (let i = 0; i <= 30; i++)
    for (let j = 0; j < 3; j++) {
      const a = p(i, j),
        b = p(i, (j + 1) % 3);
      bar(a, b, 0.115, red);
      if (i < 30) {
        bar(a, p(i + 1, j), 0.26, red);
        bar(a, p(i + 1, (j + 1) % 3), 0.115, "#ed4b36");
      }
    }
  for (const x of [-21, 20]) {
    const y = p(((x + 40) / 73) * 30, 0).y;
    for (let i = -1; i <= 1; i++)
      for (const s of [-1, 1]) {
        const u = x + i * 1.9,
          v = z + s * 1.65;
        cyl(u, y / 2, v, 0.84, y, 0.84, white);
        cyl(u, 0.45, v, 1.02, 0.9, 1.02, "#b4b3ad");
        cyl(u, y - 0.35, v, 1.1, 0.45, 1.1, white);
      }
    box(x, y - 0.21, z, 6, 0.45, 5.9, stone);
    obstacle(x, z, 4.8, 4, false);
  }
  for (const s of [-1, 1]) {
    box(X + s * 2.35, 10.9, z, 1, 21.8, 5.8, brick);
    for (let k = 1; k <= 21; k++) box(X + s * 2.35, k, z, 0.995, 0.042, 5.84, "#ad5440");
  }
  box(X, 22, z, 5.2, 13.5, 2.4, "#e17b57");
  box(X, 7.6, z, 3.8, 15.2, 3.2, "#466c86");
  for (let k = 0; k < 18; k++) box(X, 0.8 * k + 1, z + 1.75, 4, 0.15, 0.43, white);
  for (let s of [-1, 1]) box(X + s * 1.7, 8, z + 2, 0.18, 16, 0.25, white);
  obstacle(X, z, 6.2, 6, true, 29);
  const clockTex = canvasTex(512, 512, (g) => {
    g.translate(256, 256);
    g.fillStyle = "#f7faf5";
    g.beginPath();
    g.arc(0, 0, 248, 0, tau);
    g.fill();
    g.strokeStyle = "#19448c";
    g.lineWidth = 18;
    g.stroke();
    g.fillStyle = "#22467d";
    for (let i = 0; i < 60; i++) {
      g.rotate(tau / 60);
      g.fillRect(-4, -219, i % 5 === 0 ? 13 : 6, i % 5 === 0 ? 36 : 14);
    }
    g.lineWidth = 14;
    g.beginPath();
    g.moveTo(-105, -76);
    g.lineTo(0, 0);
    g.lineTo(135, -94);
    g.stroke();
  });
  for (let s of [-1, 1]) {
    let fa = mesh(
      new T.PlaneGeometry(3.7, 3.7),
      new T.MeshBasicMaterial({ map: clockTex, transparent: true }),
      X,
      25.75,
      z + s * 1.22,
    );
    fa.rotation.y = s === 1 ? 0 : PI;
  }
  // Stone name wall on the east side of the approach.
  box(21, 1.68, z + 6, 21, 3.36, 1.35, "#9b503e");
  box(21, 0.22, z + 6, 21.8, 0.44, 2, stone);
  box(21, 3.34, z + 6, 21.2, 0.15, 1.55, "#e2b394");
  obstacle(21, z + 6, 21, 1.6, false);
  label("杭州电子科技大学", 21, 2.05, z + 6.71, 18.8, 2.25);
  for (let s of [-1, 1]) {
    box(15 * s, 0.17, z, 3, 0.32, 13, "#bcafa5");
    box(15 * s, 1.55, z, 2.3, 2.68, 3, "#eee6d9");
    box(15 * s, 1.87, z, 2.35, 1.44, 3.05, "#608095");
    box(15 * s, 3, z, 2.85, 0.3, 3.65, ink);
    obstacle(15 * s, z, 2.6, 3.6, false);
  }
}
function gatePosts() {
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      cyl(s * (2 + i * 1.64), 0.56, 102, 0.29, 1.1, 0.29, ink);
      cyl(s * (2 + i * 1.64), 0.89, 102, 0.3, 0.17, 0.3, white);
    }
  }
}
function monument() {
  const z = 9;
  for (let i = 0; i < 4; i++) put("disk", 0, i * 0.17 + 0.1, z, 14 - i * 0.86, 0.18, 14 - i * 0.86, stone);
  for (let i = 0; i < 3; i++) {
    const a = (tau * i) / 3 + PI,
      x = Math.sin(a) * 4.35,
      b = z + Math.cos(a) * 4.35;
    box(x, 7, b, 1.65, 13.8, 1.6, "#edbf94", a);
    cyl(x, 13.85, b, 1.7, 1.12, 1.7, "#e7ae80");
    box(x, 1.65, b, 1.9, 2, 1.95, "#ca916a", a);
    for (let j = 0; j < 8; j++) box(x, 2 + j * 1.4, b, 1.69, 0.07, 1.64, "#ca9067", a);
  }
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * tau;
    box(Math.sin(a) * 4.2, 12.2, z + Math.cos(a) * 4.2, 0.77, 1.36, 0.52, "#805039", a);
    box(Math.sin(a) * 4.49, 12.2, z + Math.cos(a) * 4.49, 0.31, 0.44, 0.1, "#e7bf70", a);
  }
  cyl(0, 9, z, 0.15, 18, 0.15, white);
  obstacle(0, z, 7, 7, false);
}
const facadeTextures = [];
const windowMasks = [];
function facade(kind) {
  windowMasks[kind] = fabric(1024, 1024, (g, w, h) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        if (variation() < 0.43) continue;
        const d = kind === 2 ? 0 : kind === 1 ? 13 : 7;
        for (let k = 0; k < 3; k++) {
          g.fillStyle = sample(["#ffe4aa", "#f5cd8c", "#fff8e3", "#967559", "#685343"]);
          const w = (128 - d * 2) / 3;
          g.fillRect(128 * i + d + k * w + 4, 128 * j + 17, w - 6, kind === 2 ? 111 : 74);
        }
      }
  });
  const map = canvasTex(1024, 1024, (g, W, H) => {
    const n = 8;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        let x = i * 128,
          y = j * 128;
        g.fillStyle = kind === 0 ? "#b85d4e" : kind === 1 ? "#e8dac4" : "#879fb2";
        g.fillRect(x, y, 128, 128);
        for (let b = 0; b < 15; b++) {
          g.fillStyle = "#451b2a1c";
          g.fillRect(x, y + b * 9, 128, 1);
        }
        const d = kind === 2 ? 0 : kind === 1 ? 13 : 7,
          h = kind === 2 ? 120 : 82;
        g.fillStyle = "#553f3e";
        g.fillRect(x + d, y + 11, 128 - d * 2, h + 2);
        const gr = g.createLinearGradient(0, y, 0, y + h);
        gr.addColorStop(0, pick(["#305269", "#386078", "#4d7589"]));
        gr.addColorStop(1, pick(["#7fadc5", "#96bdcb", "#55768c", "#5c8ba4"]));
        g.fillStyle = gr;
        g.fillRect(x + d + 4, y + 17, 120 - d * 2, h - 5);
        if (rand() < 0.35) {
          g.fillStyle = "#fff6de85";
          g.fillRect(x + d + 4, y + 17, 35, h - 6);
        }
        g.fillStyle = "#092e484d";
        g.fillRect(x + d + 3, y + 15, 122 - 2 * d, 8);
        g.fillStyle = "#edffff21";
        g.beginPath();
        g.moveTo(x + 42, y + 23);
        g.lineTo(x + 60, y + 23);
        g.lineTo(x + 31, y + 79);
        g.lineTo(x + 18, y + 79);
        g.fill();
        g.fillStyle = "#e9ebdf";
        g.fillRect(x + d, y + 12, 3, h);
        for (let m = 1; m <= 2; m++) g.fillRect(x + d + ((128 - d * 2) * m) / 3, y + 14, 2, h - 4);
        g.fillRect(x + d, y + 34, 128 - 2 * d, 2);
        g.fillRect(x, y + 11 + h, 128, 6);
      }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}
function wallFace(x, y, z, w, h, n, kind, r = 0) {
  const map = (facadeTextures[kind] ??= facade(kind)).clone();
  map.repeat.set(Math.max(2, Math.round(w / 3.5)) / 8, n / 8);
  const emissiveMap = windowMasks[kind].clone();
  emissiveMap.repeat.copy(map.repeat);
  const mat = new T.MeshLambertMaterial({ map, emissiveMap });
  const m = mesh(new T.PlaneGeometry(w, h), mat, x, y, z);
  m.rotation.y = r;
  m.receiveShadow = true;
  windows.push(mat);
}
function school(x, z, w, d, n, kind = 0) {
  const h = n * 3.32,
    base = kind === 0 ? brick : stone;
  obstacle(x, z, w + 0.5, d + 0.5, true, h);
  box(x, h / 2, z, w, h, d, base);
  for (let i = 0; i < 4; i++) {
    const r = (i * PI) / 2;
    wallFace(
      x + Math.sin(r) * (w / 2 + 0.03),
      h / 2,
      z + Math.cos(r) * (d / 2 + 0.03),
      i % 2 ? d : w,
      h,
      n,
      kind,
      r,
    );
  }
  for (const s of [-1, 1]) {
    for (const p of [-1, 1]) box(x + s * (w / 2 - 0.5), h / 2, z + (p * d) / 2, 1.35, h, 0.65, white);
    for (let u = 0; u <= 3; u++) box(x + s * (w * 0.17 + u * w * 0.08), h / 2, z + d / 2, 0.28, h, 0.38, white);
  }
  for (let i = 1; i < n; i++) box(x, i * 3.32, z, w + 0.46, 0.23, d + 0.46, white);
  box(x, h + 0.25, z, w + 1, 0.52, d + 1, white);
  box(x, h + 0.56, z, w - 0.4, 0.14, d - 0.4, "#b0b6b8");
  box(x, h * 0.5, z + d * 0.5, 6, h + 1, 0.92, white);
  wallFace(x, h * 0.5, z + d * 0.5 + 0.48, 4.5, h, n, 2);
  box(x, 3.7, z + d * 0.5 + 1.25, 8, 0.35, 3.75, white);
  box(x, 1.85, z + d * 0.5 + 0.6, 5.2, 3.7, 0.1, ink);
  for (const s of [-1, 1]) cyl(x + 3.2 * s, 1.85, z + d / 2 + 2.4, 0.39, 3.7, 0.39, stone);
  for (let i = 0; i < 3; i++) box(x + w * 0.23 - i * 3, h + 1.35, z, 2.6, 1.5, 3.3, "#d6d6ce");
  box(x - w * 0.3, h + 1.5, z - 1, 6, 2, 5, base);
  shade(x, z, w * 1.6, d * 2.4);
}
function library() {
  const z = -69;
  obstacle(0, z + 10, 37.5, 3, false);
  obstacle(0, z + 12, 16, 2, false);
  for (const s of [-1, 1]) school(22 * s, z - 6, 16, 16, 3, 1);
  obstacle(0, z, 36, 19, true, 29);
  box(0, 14, z - 1, 36, 28, 16, "#dca786");
  for (let i = -6; i <= 6; i++) {
    const x = i * 2.9,
      b = z + 8 + 2.95 * (i / 6) ** 2,
      a = -i * 0.055;
    box(x, 14, b - 2, 3.1, 28, 4.2, "#e4b592", a);
    for (let j = 1; j < 9; j++) box(x, 3.12 * j + 1.36, b + 0.14, 3, 1.61, 0.16, "#375971", a);
    for (const s of [-1, 1]) box(x + s * 0.82, 14.34, b + 0.235, 0.09, 21.82, 0.14, "#dbb393", a);
    if (Math.abs(i) > 4 || Math.abs(i) < 2) box(x, 14, b + 0.32, 0.65, 28, 0.55, "#e9bc99", a);
    box(x, 28, b + 0.09, 3.1, 0.6, 1.2, stone, a);
  }
  for (let s of [-1, 1]) {
    box(18.65 * s, 14, -61.6, 2.8, 29.5, 6.9, "#e1ad82");
    for (let i = 0; i < 16; i++) box(18.65 * s, 1 + i * 1.77, -58.1, 2.82, 0.065, 0.12, "#c38d69");
  }
  for (let k = -3; k <= 3; k++) box(k * 2.8, 14.5, -60.08, 0.43, 27.5, 1.75, "#edc599");
  box(0, 3, z + 9.9, 15, 6, 0.6, ink);
  for (let i = -3; i <= 3; i++) box(i * 2, 3, z + 10.4, 0.38, 6, 0.38, stone);
  box(0, 6.5, z + 11, 16, 2.5, 3.2, "#e7be9b");
  label("图书馆", 0, 6.57, z + 12.7, 7, 2.38);
  for (let i = -1; i <= 1; i += 2) box(i * 7.45, 2.9, z + 12, 0.97, 5.8, 1, stone);
  for (let i = 0; i < 7; i++) box(0, 0.105 * i, z + 14 - i * 0.5, 16 - i * 0.19, 0.2, 0.58, stone);
  for (let i = -1; i <= 1; i += 2) wallFace(i * 18.04, 14, z - 1, 16, 28, 8, 1, (i * PI) / 2);
  wallFace(0, 14, z - 9.05, 36, 28, 8, 1, PI);
}

const waterUniforms = { time: { value: 0 }, tint: { value: col("#36bdd4") }, shine: { value: 1 } };
function lake() {
  const water = lakeMaterial();
  function ellipse(w, d, mat, y) {
    const m = mesh(new T.CircleGeometry(1, 112), mat, 73, y, 102);
    if (mat === water) reflection.surface = m;
    m.scale.set(w, d, 1);
    m.rotation.x = -PI / 2;
    m.receiveShadow = true;
  }
  ellipse(37.4, 29.4, new T.MeshLambertMaterial({ color: "#efdac0" }), 0.091);
  ellipse(36, 28, water, 0.104);
  for (let i = 0; i < 66; i++) {
    let a = (tau * i) / 66,
      x = 73 + 37 * Math.sin(a),
      z = 102 + 29 * Math.cos(a);
    cyl(x, 0.6, z, 0.21, 1.04, 0.21, stone);
    let p = new V(x, 1, z),
      q = new V(73 + 37 * Math.sin(a + tau / 66), 1, 102 + 29 * Math.cos(a + tau / 66));
    bar(p, q, 0.12, "#fff5d9");
    bar(p.add(new V(0, -0.55, 0)), q.add(new V(0, -0.55, 0)), 0.07, "#fff5d9");
  }
  for (let i = 0; i < 65; i++) {
    let a = rand() * tau,
      r = 0.78 + rand() * 0.18,
      x = 73 + 36 * r * Math.cos(a),
      z = 102 + 28 * r * Math.sin(a);
    cyl(x, 0.13, z, 1.1, 0.04, 0.88, "#5baf62");
    if (rand() < 0.45) put("leaf", x, 0.29, z, 0.47, 0.38, 0.47, "#ffe2ec");
  }
  // Eastern stream
  box(75, 0.039, 8, 3, 0.05, 107, "#52bace");
  for (let z of [-28, 9, 38, 57]) {
    box(75, 0.124, z, 8, 0.18, 5, stone);
    for (let s of [-1, 1]) box(75, 0.73, z + s * 2.5, 8, 0.92, 0.22, stone);
  }
}
function stadium() {
  const x = 114,
    z = -25;
  const tex = canvasTex(1024, 1560, (g, w, h) => {
    g.fillStyle = "#82bf61";
    g.fillRect(0, 0, w, h);
    g.lineWidth = 4;
    const rim = (s, c) => {
      g.beginPath();
      g.roundRect(s, s, w - 2 * s, h - 2 * s, 510 - s);
      g.fillStyle = c;
      g.fill();
      g.strokeStyle = "white";
      g.stroke();
    };
    for (let j = 0; j <= 6; j++) rim(28 + j * 29, j === 6 ? "#66b55b" : "#ed8261");
    g.strokeRect(219, 410, 586, 740);
    g.strokeRect(370, 410, 284, 124);
    g.strokeRect(370, 1026, 284, 124);
    g.strokeRect(219, 779, 586, 2);
    g.beginPath();
    g.arc(512, 780, 99, 0, tau);
    g.stroke();
  });
  fitnessCenter(tex);
  flat(x, 0.12, z, 50, 71, new T.MeshLambertMaterial({ map: tex }));
  for (const s of [-1, 1]) {
    box(x, 0.14, z + s * 18, 6, 0.1, 1, white);
    for (let j = -1; j <= 1; j += 2) cyl(x + j * 2.6, 1.2, z + s * 18, 0.15, 2.4, 0.15, white);
    box(x, 2.4, z + s * 18, 5.4, 0.16, 0.16, white);
  }
  for (let i = 0; i < 6; i++) box(141 + i, 0.36 * i, z, 1.1, 0.86, 37, i % 2 ? white : "#5988bd");
  box(144, 5, z, 8, 0.25, 38, white);
  obstacle(144, z, 6, 37, false);
  const gx = -109,
    gz = -78;
  put("disk", gx, 6, gz, 42, 12, 40, "#a8cada");
  obstacle(gx, gz, 39, 39, true, 15);
  put("disk", gx, 12, gz, 48, 1.35, 46, white);
  put("disk", gx, 13.2, gz, 41, 1.23, 39, "#bfcfd7");
  put("disk", gx, 14.1, gz, 24, 1, 23, "#82aaba");
  for (let i = 0; i < 36; i++) {
    let a = (tau * i) / 36;
    const at = (r, h) => new V(gx + r * Math.cos(a), h, gz + r * Math.sin(a));
    bar(at(20, 0), at(22, 12), 0.48, white);
    bar(at(23.5, 12.5), at(11, 14.2), 0.33, white);
  }
}
function tree(x, z, h = 7, pink = false, thin = false) {
  const bark = pick(["#744c39", "#86553a", "#584034"]),
    r = h / 8;
  cyl(x, h * 0.26, z, 0.57 * r, h * 0.52, 0.57 * r, bark);
  shade(x, z, h, h * 0.92);
  const c = pink
    ? pick(["#ff97ab", "#ffa3bc", "#ffbbcf"])
    : pick(["#449561", "#338569", "#79b251", "#8cbd43", "#539f59", "#26745b"]);
  trees.push([x, z, h, pink, c, thin]);
  if (thin) {
    if (Math.abs(x) > 165 || Math.abs(z) > 195) put("cone", x, h * 0.65, z, h * 0.42, h * 0.87, h * 0.42, c);
    else put("crown", x, h * 0.58, z, h * 0.39, h * 0.72, h * 0.39, c);
    return;
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4 + h,
      d = h * (i === 0 ? 0 : 0.226),
      dx = d * Math.cos(a),
      dz = d * Math.sin(a),
      y = h * (i === 0 ? 0.87 : 0.6 + rand() * 0.15);
    if (!pink && z > 80 && i > 0) {
      const tint = pink ? "#ffd1da" : col(c).multiplyScalar(1.33);
      for (let j = 0; j < 3; j++) {
        const theta = a + j * 0.86 - 0.73,
          L = h * (0.15 + 0.035 * Math.cos(i + j + z)),
          D = h * (0.15 + 0.05 * Math.cos(z + j));
        put(
          "rock",
          x + dx + Math.sin(theta) * L,
          y + h * 0.095,
          z + dz + Math.cos(theta) * L,
          D,
          D * 0.9,
          D,
          tint,
          theta,
        );
      }
    }
    if (i === 1 || i === 3) bar(new V(x, h * 0.27, z), new V(x + dx, y, z + dz), r * 0.26, bark, "c");
    put(
      pink ? "bloom" : "crown",
      x + dx,
      y,
      z + dz,
      h * (0.414 + rand() * 0.108),
      h * (pink ? 0.319 : 0.426),
      h * 0.46,
      col(c).multiplyScalar(i === 0 ? 1.23 : 0.82 + rand() * 0.24),
      a,
    );
  }
}
function lamp(x, z) {
  lamps.push([x, z]);
  cyl(x, 2.24, z, 0.13, 4.45, 0.13, ink);
  cyl(x, 0.37, z, 0.32, 0.7, 0.32, ink);
  box(x, 4.56, z, 0.66, 0.54, 0.66, "#ffeab4");
  box(x, 4.87, z, 0.87, 0.15, 0.87, ink);
  put("glow", x, 4.59, z, 0.71, 0.4, 0.71, "#fff2b9");
}
function bench(x, z) {
  for (let j = 0; j < 4; j++) box(x, 0.55, z + j * 0.18, 3, 0.12, 0.165, "#bf7245");
  for (let i of [-1, 1]) {
    box(x + i, 0.27, z + 0.24, 0.16, 0.57, 0.72, ink);
    box(x + i, 0.88, z, 0.1, 0.84, 0.13, ink);
  }
  for (let j = 0; j < 2; j++) box(x, 1 + j * 0.25, z, 3, 0.2, 0.1, "#ce8756");
}
function bed(x, z, w, d) {
  flowerBeds.push([x, z, w, d]);
  box(x, 0.23, z, w, 0.45, d, stone);
  box(x, 0.55, z, w - 0.26, 0.59, d - 0.25, "#589337");
  for (let i = 0; i < w * d * 0.93; i++)
    put(
      "rock",
      x + (rand() - 0.5) * (w - 0.6),
      0.8 + rand() * 0.21,
      z + (rand() - 0.5) * (d - 0.65),
      0.41,
      0.25,
      0.42,
      pick(["#ef4378", "#ff889b", "#ffca46", "#fffbd5"]),
    );
}
function shopClearance(x, z) {
  return (
    (x < -103 && z < -109) ||
    (x > 94 && x < 120 && z < -110 && z > -145) ||
    (z < -167 && x > -100 && x < 58) ||
    (x < -90 && x > -125 && z > -32 && z < 1)
  );
}
function gardens() {
  for (let side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const z = 124 + i * 8.7;
      tree(side * (22 + rand() * 3), z, 8 + rand() * 4, i === 1 || i === 3 || i === 5);
      tree(side * (31 + rand() * 2), z + 1, 9 + rand() * 5, i === 3);
      if (i !== 0 || side < 0) lamp(side * 18.5, z - 3);
      bed(side * 20, z, 2.3, 7.5);
    }
    for (let i = 0; i < 14; i++) {
      const z = 91 - i * 12;
      if (Math.abs(z - 9) < 9) continue;
      const a = side * (15 + rand() * 2);
      tree(a, z, 6.4 + rand() * 3, i % 4 === 1);
      if (i % 2 === 0) {
        bench(a, z + 4);
        lamp(side * 12.5, z + 3);
      }
      if (i < 5) bed(side * 10.8, z, 2.4, 8);
    }
    for (let i = 0; i < 9; i++) {
      const z = 47 - i * 12;
      if (Math.abs(z - 9) < 7) continue;
      tree(side * 81, z, 7 + rand() * 3, i % 3 === 0);
      lamp(side * 87, z);
    }
    for (let i = 0; i < 16; i++) {
      const x = i * 8 + 13;
      if (Math.abs(x - 78) > 10 && !(side < 0 && x >= 114) && !(side > 0 && x > 95 && x < 121))
        tree(x * side, -114, 6 + rand() * 4, i % 3 === 1);
      tree(x * side, -95, 7 + rand() * 3, i % 3 === 1);
      if (i % 2 === 1) lamp(side * x, -98);
    }
    for (let i = 0; i < 12; i++) tree(side * (12 + rand() * 3), -123 - i * 6, 6 + rand() * 3, i % 4 === 0);
    for (let i = 0; i < 6; i++) {
      if (i !== 2 && i !== 3) tree(side * (27 + i * 8), -8, 7 + rand() * 2);
      tree(side * (27 + i * 8), 24, 7 + rand() * 2);
    }
    bed(side * 17, 17, 6, 3);
    bed(side * 17, 1, 6, 3);
  }
  bed(21, 112.4, 20, 2);
  bed(-26, 111, 15, 3);
  for (let i = 0; i < 8; i++) {
    tree(-29 - i * 5, 101, 7 + rand() * 4, i % 2 === 0);
    tree(-34 - i * 6, 82, 9 + rand() * 4);
  }
  for (let i = 0; i < 23; i++) {
    let a = (i * tau) / 23;
    if (a > 2.6 && a < 4.3) continue;
    tree(73 + 44 * Math.cos(a), 102 + 36 * Math.sin(a), 7 + rand() * 4, i % 4 === 0);
  }
  for (let i = 0; i < 420; i++) {
    let x = rand() * 320 - 160,
      z = rand() * 350 - 185;
    if (
      Math.abs(x) < 28 ||
      Math.abs(z - 9) < 11 ||
      Math.abs(z + 105) < 15 ||
      Math.abs(Math.abs(x) - 86) < 6 ||
      Math.abs(z - 74) < 5
    )
      continue;
    if (shopClearance(x, z)) continue;
    if (diningHalls.some(([, u, , v]) => Math.abs(x - u) < 18 && z > v && z < v + 30)) continue;
    if (
      landmarks.some(
        ([, u, , v, , , k, n]) => k === "school" && n && Math.abs(x - u) < 12 && z > v && z < v + 29,
      )
    )
      continue;
    if ((x > 81 && z < 78 && z > -90) || Math.hypot((x - 73) / 45, (z - 102) / 36) < 1.1) continue;
    if (walls.some((b) => Math.abs(x - b.x) < b.w / 2 + 3 && Math.abs(z - b.z) < b.d / 2 + 4)) continue;
    tree(x, z, 4 + rand() * 8, rand() < 0.12, rand() < 0.35);
  }
  for (let i = 0; i < 200; i++) {
    const a = i * 2.4,
      r = 225 + rand() * 68;
    tree(r * Math.cos(a), r * Math.sin(a), 10 + rand() * 9, false, true);
  }
}
function landscaping() {
  for (const [x, z] of trees) if (Math.abs(x) < 158 && z < 180 && z > -202) obstacle(x, z, 0.32, 0.32, false);
  for (let s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = s * 14.8,
        z = 123 + j * 11;
      bed(x, z, 3.7, 9);
      for (let k = 0; k < 16; k++) {
        put(
          "leaf",
          x + rand() * 1.3 * s,
          0.94,
          z + rand() * 7.5 - 3.75,
          1.7,
          1.14,
          1.9,
          pick(["#5fac43", "#88bd41", "#519a37"]),
          k,
        );
      }
      obstacle(x, z, 3.7, 9, false);
    }
  }
  for (let i = 0; i < 145; i++) {
    let a = (i * tau) / 145,
      r = 184 + rand() * 30;
    if (
      shopClearance(Math.cos(a) * r, Math.sin(a) * r) ||
      Math.abs(Math.cos(a)) < 0.15 ||
      (Math.cos(a) * r > 100 && Math.sin(a) * r < -130)
    )
      continue;
    tree(Math.cos(a) * r, Math.sin(a) * r, 10 + rand() * 8, false, true);
  }
}
function ground() {
  stonework();
  surface(0, 140, 40, 86, "#fffdfa");
  surface(0, 25, 29, 155, white, 0.03);
  surface(0, 9, 178, 22, white, 0.033);
  surface(0, 9, 48, 38, white, 0.034);
  surface(0, -46, 42, 19, white, 0.035);
  surface(0, -149, 16, 90, white);
  surface(0, -100, 292, 15, white);
  surface(0, 75, 184, 9, white, 0.03);
  surface(30, 54, 8, 42, white, 0.04);
  for (let s of [-1, 1]) {
    surface(s * 85, -7, 9, 170, white);
    surface(s * 37, -38, 60, 10, white);
    surface(s * 33, 30, 44, 8, white);
    surface(s * 97, -49, 45, 9, white);
    for (let j = 0; j < 3; j++) surface(s * 66, -125 - j * 24, 119, 6, white, 0.033);
    for (let j = 0; j < 4; j++) box(s * (3.5 + j * 3.6), 0.051, 142, 0.14, 0.035, 76, "#b8b0a8");
    for (let i = 0; i < 6; i++) box(s * 7, 0.045, 85 - i * 11, 0.3, 0.026, 10.8, "#c7b19c");
    for (let i = 0; i < 6; i++) box(s * (2 + i * 3.1), 0.063, 129, 2.4, 0.03, 0.38, "#c2afa0");
  }
  for (let i = 0; i < 9; i++) box(0, 0.044, 117 + i * 7, 38, 0.012, 0.12, "#bdb6a7");
  box(0, 0.059, -105, 330, 0.024, 10, "#75818c");
  for (let i = 0; i < 38; i++) box(-153 + 8 * i, 0.079, -105, 5, 0.01, 0.18, white);
  for (let i = 0; i < 10; i++) box(-5 + i * 1.1, 0.087, -105, 0.5, 0.016, 9, white);
  for (const [x, z] of [
    [-48, 46],
    [47, 46],
    [-48, -18],
    [48, -18],
    [-52, -59],
    [52, -59],
  ]) {
    school(x, z, 40, 13, 5);
    school(x, z - 15, 37, 10, 5, 1);
    box(x + 13, 9, z - 8, 4, 4, 12, "#9bbdd3");
  }
  school(-110, 54, 38, 18, 7, 1);
  // Workshop west of the library, and the four buildings south of the track.
  school(-72, -88, 30, 8, 3, 1);
  surface(-75, -81.4, 21, 5, white, 0.047);
  surface(-78, -76, 5, 9, white, 0.048);
  for (const z of [21, 52]) {
    surface(118, z + 16, 68, 9, white, 0.042);
    for (const x of [104, 137]) {
      school(x, z, 26, 12, x === 137 ? 5 : 4, z === 21 ? 1 : 0);
      surface(x, z + 9, 10, 7, white, 0.045);
      for (const side of [-1, 1]) {
        tree(x + side * 12, z + 10, 6.6, side === 1);
        bed(x + side * 8, z + 9, 4, 2);
      }
    }
  }
  surface(120.5, 46, 5, 62, white, 0.047);
  surface(120, 75, 65, 7, white, 0.049);
  school(105, -79, 36, 13, 4, 1);
  for (let j = 0; j < 3; j++)
    for (let i of [-3, -2, -1, 1, 2, 3]) {
      const x = i * 40,
        z = -137 - j * 24;
      if (i === -3 || (j === 2 && [-80, -40, 40].includes(x))) continue;
      if (!diningHalls.some(([, u, , v]) => x === u && (z === v || z === v + 24)))
        school(i === 3 && j === 0 ? 134 : x, z, 31, 11, 6, 1);
    }
  for (const hall of diningHalls) diningHall(hall);
  buildShops();
  for (const x of [-80, 80]) {
    surface(x, -115, 10, 21, white, 0.048);
    for (let i = -4; i <= 4; i++) box(x + i * 1.15, 0.087, -105, 0.51, 0.016, 9, white);
  }
  surface(120, -161, 9, 26, white, 0.051);
  surface(140, -149, 31, 6, white, 0.046);
  // The distant city has a lower contrast to preserve the campus silhouette.
  for (let i = 0; i < 85; i++) {
    const a = i * 2.3999,
      r = 313 + rand() * 110,
      h = 14 + rand() * 39;
    box(
      Math.sin(a) * r,
      h / 2 - 6,
      Math.cos(a) * r,
      13 + rand() * 18,
      h,
      17,
      pick(["#acc0d0", "#9babbf", "#ccd4d9"]),
    );
  }
}
// Student shapes use stacked elliptical cross sections, with a taper at the cuffs and shoulders.
function profile(rows, n = 12) {
  const pos = [],
    index = [];
  rows.forEach(([y, r], j) => {
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n;
      pos.push(r * Math.sin(a), y, r * Math.cos(a));
      if (j) {
        const k = (j - 1) * n + i,
          l = (j - 1) * n + ((i + 1) % n);
        index.push(k, l, k + n, l, l + n, k + n);
      }
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
geo.round = profile(
  [
    [-0.5, 0],
    [-0.49, 0.31],
    [-0.4, 0.46],
    [-0.22, 0.5],
    [0.3, 0.5],
    [0.45, 0.42],
    [0.5, 0.25],
    [0.5, 0],
  ],
  10,
);
geo.coat = profile([
  [-0.5, 0],
  [-0.5, 0.39],
  [-0.4, 0.49],
  [0.28, 0.5],
  [0.39, 0.46],
  [0.5, 0.24],
  [0.5, 0],
]);
geo.ball = new T.SphereGeometry(0.5, 12, 9);
geo.rim = new T.TorusGeometry(0.445, 0.055, 5, 16);
geo.sole = profile(
  [
    [-0.5, 0],
    [-0.48, 0.44],
    [-0.31, 0.5],
    [0.21, 0.49],
    [0.45, 0.39],
    [0.5, 0],
  ],
  10,
);
geo.distant = new T.SphereGeometry(0.5, 6, 4);
geo.shadow = new T.PlaneGeometry(1, 1).rotateX(-PI / 2);
const students = [],
  crowds = [];
let player;
function student(i) {
  const hero = i === -1,
    variant = hero ? 0 : i === 26 ? 1 : i === 27 ? 2 : i % 8;
  const [coat, sleeve, pants, bag, hair, style] = [
    ["#2361d4", "#fff9e5", "#344769", "#f4b450", "#302637", "cap"],
    ["#ed9439", "#ffad48", "#37556f", "#25727b", "#452e29", "ponytail"],
    ["#286bbb", "#e6f0fc", "#303657", "#efd296", "#292338", "fringe"],
    ["#a85360", "#ffedde", "#486890", "#313956", "#402f35", "bob"],
    ["#f9ecda", "#faf1dc", "#4f7193", "#e38944", "#2f272f", "glasses"],
    ["#659780", "#639e82", "#343b51", "#5a4041", "#6b4237", "bun"],
    ["#9a91d9", "#b3abef", "#453e59", "#fce1ab", "#393346", "ponytail"],
    ["#29354e", "#374763", "#ac9274", "#697e92", "#482c27", "cap"],
  ][variant];
  const skin = ["#ffcfac", "#f9ba92", "#ffd3b4", "#ffca9b"][variant % 4],
    dark = "#28243a",
    cream = "#fff8ec";
  const group = (parent, x = 0, y = 0, z = 0) => {
    const m = new T.Group();
    m.position.set(x, y, z);
    if (parent) parent.add(m);
    return m;
  };
  const g = group(),
    pelvis = group(g, 0, 0.765),
    upper = group(pelvis),
    face = group(upper, 0, 0.82, 0.012);
  const nodes = [],
    legs = [],
    arms = [];
  function part(parent, kind, c, x, y, z, w, h, d, detail = false) {
    const m = new T.Object3D();
    parent.add(m);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.kind = kind;
    m.tint = col(c);
    m.detail = detail;
    nodes.push(m);
    return m;
  }
  const oval = (...args) => part(args[0], "ball", ...args.slice(1));
  const stripe = (...args) => part(args[0], "b", ...args.slice(1));
  const shadow = part(g, "shadow", "#ffffff", 0, 0.074, 0, 1.38, 0.8, 0.95);
  part(upper, "coat", coat, 0, 0.3, 0, 0.55, 0.61, 0.36);
  part(upper, "round", pants, 0, 0.004, 0, 0.455, 0.18, 0.316);
  part(upper, "sole", coat, 0, 0.046, 0, 0.51, 0.093, 0.35);
  part(upper, "c", cream, 0, 0.04, 0, 0.516, 0.016, 0.354, true);
  part(upper, "c", skin, 0, 0.62, 0, 0.174, 0.19, 0.176);
  part(upper, "round", cream, 0, 0.57, 0, 0.294, 0.085, 0.254);
  stripe(upper, cream, 0, 0.292, 0.18, 0.016, 0.454, 0.012, true);
  for (const s of [-1, 1]) {
    const strap = stripe(upper, bag, s * 0.166, 0.336, 0.133, 0.062, 0.465, 0.044);
    strap.rotation.z = -s * 0.07;
    stripe(upper, dark, s * 0.166, 0.28, 0.16, 0.062, 0.033, 0.018, true);
    oval(upper, bag, s * 0.156, 0.537, 0.021, 0.079, 0.084, 0.305);
    const hip = group(pelvis, 0.122 * s, -0.003),
      knee = group(hip, 0, -0.322),
      ankle = group(knee, 0, -0.323);
    legs.push({ hip, knee, ankle, s });
    part(hip, "round", pants, 0, -0.146, 0, 0.219, 0.413, 0.246);
    part(knee, "coat", pants, 0, -0.117, -0.005, 0.193, 0.341, 0.207);
    part(knee, "sole", pants, 0, -0.244, -0.005, 0.181, 0.063, 0.196);
    part(ankle, "c", cream, 0, 0.046, 0, 0.142, 0.114, 0.152);
    part(ankle, "sole", cream, 0, -0.081, 0.048, 0.205, 0.075, 0.335);
    part(ankle, "round", coat, 0, -0.037, 0.046, 0.197, 0.123, 0.302);
    oval(ankle, cream, 0, -0.048, 0.147, 0.19, 0.095, 0.146);
    for (let j = 0; j < 2; j++) stripe(ankle, cream, 0, 0.021, 0.063 + j * 0.04, 0.107, 0.014, 0.018, true);
    const shoulder = group(upper, 0.265 * s, 0.473, 0),
      elbow = group(shoulder, 0, -0.258, 0);
    shoulder.rotation.z = s * 0.125;
    arms.push({ shoulder, elbow, s });
    part(shoulder, "round", sleeve, 0, -0.097, 0, 0.187, 0.35, 0.207);
    part(elbow, "round", sleeve, 0, -0.089, 0, 0.153, 0.287, 0.172);
    part(elbow, "c", coat, 0, -0.199, 0, 0.156, 0.07, 0.166);
    part(elbow, "c", cream, 0, -0.201, 0, 0.161, 0.018, 0.172, true);
    arms[arms.length - 1].hand = oval(elbow, skin, 0, -0.275, 0.006, 0.129, 0.174, 0.149);
    oval(elbow, skin, -s * 0.052, -0.259, 0.047, 0.054, 0.08, 0.061, true);
  }
  // Backpack with a carry handle, two straps, patch, zipper and a hanging tag.
  const pack = group(upper, 0, 0.293, -0.205);
  part(pack, "rim", dark, 0, 0.229, 0, 0.135, 0.12, 0.19);
  part(pack, "round", hero ? "#b96527" : bag, 0, 0, -0.015, 0.456, 0.51, 0.244);
  part(pack, "round", bag, 0, 0.002, -0.067, 0.442, 0.49, 0.212);
  part(pack, "round", hero ? "#ffcf69" : bag, 0, -0.081, -0.151, 0.366, 0.212, 0.136);
  stripe(pack, dark, 0, -0.034, -0.219, 0.251, 0.013, 0.008, true);
  stripe(pack, cream, 0.092, -0.061, -0.228, 0.017, 0.058, 0.015, true).rotation.z = 0.16;
  stripe(pack, cream, 0, 0.095, -0.174, 0.183, 0.084, 0.022);
  if (hero) {
    for (const x of [0.073, 0.042, 0.015, -0.042])
      stripe(pack, coat, x, 0.095, -0.189, 0.01, 0.049, 0.004, true);
    stripe(pack, coat, 0.057, 0.095, -0.189, 0.035, 0.009, 0.006, true);
    for (const y of [0.074, 0.116]) stripe(pack, coat, 0, y, -0.19, 0.031, 0.008, 0.005, true);
    stripe(pack, coat, -0.015, 0.095, -0.19, 0.009, 0.038, 0.005, true);
    stripe(pack, coat, -0.072, 0.095, -0.19, 0.009, 0.049, 0.005, true);
    stripe(pack, coat, -0.057, 0.074, -0.19, 0.03, 0.009, 0.005, true);
    for (const s of [-1, 1]) {
      const { hip, knee, ankle } = legs[s === 1 ? 1 : 0],
        { shoulder } = arms[s === 1 ? 1 : 0];
      stripe(hip, "#6ca3df", s * 0.107, -0.145, 0, 0.01, 0.274, 0.022);
      stripe(knee, "#6ca3df", s * 0.092, -0.125, 0, 0.012, 0.205, 0.021);
      stripe(ankle, "#ff9e47", 0, -0.035, -0.103, 0.116, 0.029, 0.015);
      part(shoulder, "c", coat, 0, -0.146, 0, 0.193, 0.06, 0.213);
      part(shoulder, "c", "#f7ad42", 0, -0.193, 0, 0.191, 0.016, 0.211);
      stripe(pack, cream, s * 0.144, 0.093, -0.143, 0.024, 0.13, 0.02).rotation.z = s * 0.18;
      stripe(pack, "#563826", s * 0.117, -0.16, -0.212, 0.048, 0.033, 0.02);
    }
    stripe(pack, "#fff2cf", 0, -0.139, -0.219, 0.11, 0.015, 0.01);
    oval(pack, cream, -0.174, 0.024, -0.17, 0.065, 0.065, 0.018);
    oval(pack, "#2285f4", -0.174, 0.024, -0.18, 0.04, 0.04, 0.018);
    part(pack, "c", "#5fa0c1", 0.219, -0.063, -0.042, 0.081, 0.212, 0.081);
    part(pack, "c", cream, 0.219, 0.05, -0.042, 0.067, 0.043, 0.067);
  }
  // The face points along local +Z. Eyes and lids belong to the head joint.
  oval(face, skin, 0, 0, 0, 0.503, 0.505, 0.467);
  oval(face, hair, 0, 0.083, -0.044, 0.561, 0.472, 0.505);
  oval(face, hair, 0, 0.016, -0.109, 0.526, 0.43, 0.383);
  const eyes = [];
  for (const s of [-1, 1]) {
    oval(face, skin, s * 0.239, -0.025, 0, 0.095, 0.118, 0.085);
    oval(face, hair, s * 0.216, 0.085, 0.07, 0.094, 0.229, 0.165).rotation.z = s * -0.14;
    const eye = group(face, s * 0.093, -0.014, 0.214);
    eye.rotation.y = s * 0.33;
    eyes.push(eye);
    oval(eye, dark, 0, 0, 0, 0.041, 0.066, 0.024);
    oval(eye, "white", -0.006, 0.014, 0.013, 0.012, 0.014, 0.006, true);
    oval(face, hair, s * 0.09, 0.047, 0.212, 0.064, 0.012, 0.012, true).rotation.z = -s * 0.08;
    oval(face, "#f59183", s * 0.135, -0.063, 0.188, 0.061, 0.022, 0.017, true).rotation.y = s * 0.58;
    if (style === "glasses" || variant === 2)
      part(face, "rim", dark, 0.092 * s, -0.012, 0.24, 0.143, 0.139, 0.12);
  }
  if (style === "glasses" || variant === 2) stripe(face, dark, 0, -0.002, 0.243, 0.057, 0.011, 0.021);
  for (let j = -2; j <= 2; j++)
    oval(face, "#a14c40", j * 0.014, -0.098 + j * j * 0.0025, 0.216, 0.021, 0.011, 0.011, true);
  for (let j = -2; j <= 2; j++) {
    const x = 0.079 * j;
    oval(
      face,
      hair,
      x,
      0.147 + 0.015 * Math.sin(j * 4 + i),
      0.179 - x * x * 1.64,
      0.135,
      0.15 + 0.03 * Math.cos(j * 2 + i),
      0.127,
    ).rotation.z = -0.44 + j * 0.16;
  }
  if (style === "cap") {
    part(face, "coat", coat, 0, 0.218, -0.005, 0.601, 0.229, 0.565);
    part(face, "sole", coat, 0, 0.131, 0.216, 0.521, 0.039, 0.344).rotation.x = 0.082;
    oval(face, cream, 0, 0.332, 0, 0.064, 0.033, 0.064);
    for (const s of [-1, 1]) stripe(face, cream, s * 0.031, 0.22, 0.276, 0.021, 0.09, 0.016);
    stripe(face, cream, 0, 0.22, 0.278, 0.069, 0.018, 0.015);
    stripe(face, cream, 0, 0.151, -0.282, 0.163, 0.036, 0.023);
    if (hero) {
      for (const s of [-1, 1]) {
        stripe(face, "#ffcd5f", s * 0.031, 0.243, -0.285, 0.019, 0.08, 0.013);
        oval(face, "#152f67", s * 0.116, 0.246, -0.261, 0.025, 0.025, 0.021);
      }
      stripe(face, "#ffcd5f", 0, 0.243, -0.285, 0.078, 0.018, 0.015);
      stripe(face, "#f8ac33", -0.046, 0.151, -0.297, 0.029, 0.036, 0.011);
    }
  } else if (style === "ponytail" || style === "bun") {
    oval(face, coat, 0, 0.152, -0.25, 0.17, 0.14, 0.13);
    oval(face, hair, 0, 0.17, -0.34, 0.226, 0.23, 0.209);
    if (style === "ponytail") oval(face, hair, 0, 0.015, -0.405, 0.2, 0.39, 0.17).rotation.x = 0.32;
  } else if (style === "bob") {
    for (const s of [-1, 1]) oval(face, hair, s * 0.213, -0.026, -0.041, 0.17, 0.45, 0.328);
  } else {
    for (let j = -1; j <= 1; j++) oval(face, hair, 0.1 * j, 0.228, 0.015, 0.21, 0.199, 0.38).rotation.z = -0.48;
  }
  const charm = group(pack, -0.173, -0.064, -0.196);
  if (hero) {
    stripe(charm, dark, 0, -0.038, 0, 0.014, 0.082, 0.014);
    oval(charm, "#ee5432", 0, -0.111, 0, 0.093, 0.091, 0.073);
    oval(charm, cream, 0.017, -0.102, -0.031, 0.02, 0.02, 0.015);
    stripe(charm, "#46b36a", 0.02, -0.068, 0, 0.057, 0.022, 0.027).rotation.z = 0.61;
  }
  const actor = {
    g,
    pack,
    charm,
    pelvis,
    upper,
    face,
    legs,
    arms,
    eyes,
    shadow,
    nodes,
    n: i,
    step: 0,
    weight: 0,
  };
  g.scale.setScalar(hero ? 1 : [0.93, 0.96, 1.01, 0.92, 0.99, 0.955, 0.97, 1.02][variant]);
  students.push(actor);
  return actor;
}
function pedestrians() {
  player = student(-1);
  for (let i = 0; i < 28; i++) {
    const p = student(i);
    p.a = i < 16 ? ((i % 8) - 3.5) * 1.84 : 4.8 + (i % 5) * 1.13;
    p.t = rand();
    p.speed = 1.1 + rand() * 0.48;
    p.step = tau * p.t;
    peds.push(p);
  }
}
// Share a single instance buffer per shape and skip small details at a distance.
function batchPeople() {
  const sizes = new Map([["distant", students.reduce((n, a) => n + a.nodes.length, 0)]]);
  for (const a of students) for (const m of a.nodes) sizes.set(m.kind, (sizes.get(m.kind) || 0) + 1);
  for (const [kind, count] of sizes) {
    const model = new T.InstancedMesh(geo[kind], kind === "shadow" ? shadeMat : lit, count);
    model.frustumCulled = false;
    model.instanceMatrix.setUsage(T.DynamicDrawUsage);
    model.setColorAt(0, col(0xffffff));
    model.instanceColor.setUsage(T.DynamicDrawUsage);
    world.add(model);
    crowds.push(model);
  }
  const byKind = new Map([...sizes.keys()].map((k, i) => [k, crowds[i]]));
  for (const a of students) for (const m of a.nodes) m.batch = byKind.get(m.kind);
}
function pose(a, phase, w, run) {
  const stride = Math.sin(phase) * w;
  a.pelvis.position.y = 0.765 - w * 0.037 * Math.sin(phase) ** 2 + run * w * 0.043;
  a.upper.rotation.set(0.025 + 0.12 * run * w, 0.095 * stride, 0.018 * stride);
  a.face.rotation.set(
    -0.04 - 0.1 * run * w + 0.024 * Math.sin(clock * 2 + a.n),
    -0.09 * stride + 0.12 * Math.sin(clock * 1.1 + a.n),
    0,
  );
  const blink = (clock + a.n * 0.81 + 5) % 4.35;
  for (const eye of a.eyes) eye.scale.y = blink < 0.135 ? 0.15 + 0.85 * Math.abs(blink / 0.0675 - 1) : 1;
  for (const { hip, knee, ankle, s } of a.legs) {
    const swing = Math.max(0, Math.cos(phase) * s);
    const bend = w * (0.08 + (0.72 + 0.57 * run) * swing * swing);
    hip.rotation.x = -s * stride * (0.38 + 0.25 * run) - bend * 0.51;
    knee.rotation.x = bend;
    ankle.rotation.x = -(hip.rotation.x + bend) * 0.89;
  }
  for (const { shoulder, elbow, s } of a.arms) {
    shoulder.rotation.x = s * stride * (0.36 + 0.28 * run) + 0.07 + 0.34 * run * w;
    elbow.rotation.x = -0.24 - 0.74 * run * w - 0.1 * stride * s;
  }
}
function drawStudents() {
  for (const model of crowds) model.count = 0;
  for (const a of students) {
    if (!a.g.visible) continue;
    const d = a.g.position.distanceToSquared(camera.position);
    if (d > 195 * 195) continue;
    a.g.updateMatrixWorld();
    for (const m of a.nodes) {
      if (m.detail && d > 16 * 16) continue;
      const far = d > 32 * 32;
      if (far && m.kind !== "shadow" && m.scale.y < 0.116) continue;
      const model = far && m.kind !== "shadow" ? crowds[0] : m.batch,
        i = model.count++;
      model.setMatrixAt(i, m.matrixWorld);
      model.setColorAt(i, m.tint);
    }
  }
  for (const m of crowds) {
    m.instanceMatrix.needsUpdate = true;
    m.instanceColor.needsUpdate = true;
  }
}
function skySetup() {
  const uniforms = { haze: { value: 1 }, top: { value: col("#399dfa") }, bottom: { value: col("#e5f9ff") } };
  const dome = mesh(
    new T.SphereGeometry(690, 32, 24),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 v;uniform vec3 top,bottom;uniform float haze;
 float hash(vec2 p){vec3 p3=fract(p.xyx*vec3(.1031,.11369,.13787)); p3+=dot(p3,p3.yzx+19.19);return fract((p3.x+p3.y)*p3.z);}
 float puff(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
 }
 void main(){
 vec3 ray=normalize(v);float t=clamp(ray.y*1.57,0.,1.);
 vec3 color=mix(bottom,top,pow(t,.54));
 vec2 p=ray.xz/(max(ray.y,.015)+.06)*vec2(2.1,2.65)+vec2(37.,5.);
 float n=.53*puff(p)+.25*puff(p*2.32)+.143*puff(p*5.42)+.064*puff(p*12.43)+.03*puff(p*28.);
 float soft=smoothstep(.48,.72,n);
 float day=step(.01,haze);
 vec3 mist=mix(vec3(.047,.08,.16),mix(vec3(1.,.63,.46),vec3(1.,1.,1.),haze),day);
 color=mix(color,mist,(.65+.35*soft)*smoothstep(.51,.76,n)*smoothstep(.015,.17,t)*.93);
 vec3 sun=normalize(vec3(-.097,.344,-1.));
 float d=length(ray-sun);
 if(haze<.01){
  color+=vec3(.22,.34,.52)*exp(-d*16.)+vec3(.91,.95,1.)*(1.-smoothstep(.025,.026,d));
 }else if(haze<.9){
  color+=vec3(1.,.35,.065)*1.17*exp(-d*6.)+vec3(1.,.84,.36)*(1.-smoothstep(.033,.035,d));
 }
 if(haze>.9){
   color+=vec3(.74,.51,.28)*exp(-d*9.)+vec3(.86,.9,.84)*(1.-smoothstep(.021,.025,d));
 }
 float glow=pow(max(0.,dot(ray,normalize(vec3(-.43,.44,-1.)))),16.);
 color+=vec3(1.,.8,.53)*glow*.34*day;
 if(haze<.01&&ray.y>.04){
   vec2 st=vec2(atan(ray.x,ray.z),asin(ray.y))*147.;
   float stars=smoothstep(.993,1.,hash(floor(st)))*(1.-smoothstep(.04,.22,length(fract(st)-.5)));
   color+=stars*vec3(.76,.83,1.);
 }
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`,
    }),
    0,
    0,
    0,
  );
  dome.renderOrder = -5;
  for (let j = 0; j < 10; j++) {
    const g = new T.Group();
    for (let s of [-1, 1]) {
      const wing = new T.Mesh(geo.rock, new T.MeshBasicMaterial({ color: "#425975" }));
      wing.scale.set(1.35, 0.12, 0.4);
      wing.position.x = s * 0.55;
      g.add(wing);
    }
    birds.push(g);
    world.add(g);
  }
  return { uniforms, dome };
}
