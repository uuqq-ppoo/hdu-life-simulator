"use strict";
const $ = (s) => document.querySelector(s),
  view = $("#view"),
  panel = $("#panel"),
  audio = $("#music");
const paths = {
  pin: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  mute: "M3 9h4l5-4v14l-5-4H3zM17 10l5 5m0-5-5 5",
  sound: "M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2m10-10h-2M4 12H2M5 5l1.4 1.4m11.2 11.2L19 19m0-14-1.4 1.4M6.4 17.6L5 19",
  dusk: "M3 17h18M6 20h12M7 14a5 5 0 0 1 10 0M12 2v3m-8 1 2 2m12 0 2-2M2 13h2m16 0h2",
  moon: "M21 15A9 9 0 0 1 9 3a9 9 0 1 0 12 12ZM17 3v5m-2.5-2.5h5",
  chevron: "M6 10l6 6 6-6",
  close: "M5 5l14 14M5 19 19 5",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  full: "M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5",
  exit: "M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3.1 3 0 1 1 4.7 2.6q-1.7 1-1.7 2.4M12 17h.02",
  camera: "M3 7h4l2-3h6l2 3h4q1 0 1 1v11q0 1-1 1H3q-1 0-1-1V8q0-1 1-1M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  walk: "M15 4a1.6 1.6 0 1 1-3.2 0A1.6 1.6 0 1 1 15 4M6 12l1-4 5-1 4 5 3 1m-7-6-2 7 5 3 1 5m-6-8-2 5-4 2",
  map: "M2 6l6-3 8 3 6-3v15l-6 3-8-3-6 3z M8 3v15m8-12v15",
  fly: "M3 10 21 3l-7 18-3-8zM11 13 21 3",
  mouse: "M5 10a7 7 0 1 1 14 0v5a7 7 0 1 1-14 0v-5M12 6v4",
  home: "M2 11l10-8 10 8M5 9v12h14V9m-9 12v-7h4v7",
  gate: "M2 20h20M4 20V8h16v12M2 8l2-4h16l2 4M9 20v-5a3 3 0 0 1 6 0v5",
  tower: "M4 21h16M7 19V7m10 12V7M5 7h14l-1-3H6zM12 9v10",
  book: "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",
  lake: "M2 9q3 2 5 0t5 0 5 0 5 0M2 14q3 2 5 0t5 0 5 0 5 0M2 19q3 2 5 0t5 0 5 0 5 0M9 5l3-3 3 3",
  school: "M2 20h20M4 10h16M5 10v10m5-10v10m4-10v10m5-10v10M2 7l10-5 10 5z",
  flag: "M5 22V3q4-2 8 0t7 0v10q-3 2-7 0t-8 0",
  ball: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 2v20M2 12h20M5 5q6 7 0 14M19 5q-6 7 0 14",
  star: "m12 2 3.3 6.6 7.2 1-5.3 5.2 1.3 7.1-6.5-3.4L5.4 22l1.3-7.2-5.2-5.2 7.2-1z",
  arrow: "M12 4l8 8-8 8m7-8H3",
};
const icon = (k) =>
  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[k] + '"/></svg>';
document.querySelectorAll("[data-icon]").forEach((n) => (n.innerHTML = icon(n.dataset.icon)));
let toastTimer;
function toast(t) {
  clearTimeout(toastTimer);
  $("#toast").innerText = t;
  $("#toast").classList.add("show");
  toastTimer = setTimeout(() => $("#toast").classList.remove("show"), 2300);
}
function modal(title, html) {
  stopMoving();
  panel.innerHTML =
    '<div class="panelHead"><h2 id="heading">' +
    title +
    '</h2><button aria-label="关闭">' +
    icon("close") +
    "</button></div>" +
    html;
  panel.querySelector("button").onclick = () => panel.close();
  panel.showModal();
}
const intro = () =>
  modal(
    "漫游指南",
    "<h3>在校园里走走</h3><p>拖动画面环顾四周，点地面向前走。电脑用 WASD 或方向键移动，按住 Shift 加速。手机用左下角摇杆移动。</p><h3>换个角度</h3><p>点“俯瞰”升到空中，滚轮或双指缩放。点击地标可以直达，点指南针朝北，小房子带你回南门。</p><h3>分享给同学</h3><p>点击左上方的校区名显示二维码。拍照会保存一张不带按钮的风景图。</p><small>本作品为杭电回访母校活动创作。校园经艺术化建模，建筑比例与道路位置有所调整，仅供游览。</small>",
  );
$("#help").onclick = intro;
$("#share").onclick = () =>
  modal(
    "杭电 · 下沙校区",
    '<div class="share"><img src="play.svg" alt="校园漫游二维码"><p>扫码进入校园，和同学们一起逛杭电。</p><a href="https://uuqq-ppoo.github.io/hdu-life-simulator/#campus" target="_blank" rel="noopener">打开在线版 ↗</a></div>',
  );
$("#audio").onclick = async () => {
  if (audio.paused) {
    audio.volume = 0.28;
    try {
      await audio.play();
    } catch {
      toast("当前设备无法播放音乐");
      return;
    }
  } else audio.pause();
  $("#audio").innerHTML = icon(audio.paused ? "mute" : "sound");
  $("#audio").title = audio.paused ? "开启音乐" : "关闭音乐";
  $("#audio").setAttribute("aria-label", $("#audio").title);
};
if (!document.fullscreenEnabled) $("#full").hidden = true;
$("#full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    toast("请使用浏览器的全屏选项");
  }
};
document.onfullscreenchange = () => {
  $("#full").innerHTML = icon(document.fullscreenElement ? "exit" : "full");
};
const entranceYaw = () => (innerWidth < innerHeight ? 0.395 : 0.208);
let renderer,
  sky,
  light,
  ambient,
  ready = false,
  dayIndex = 0,
  air = false,
  travel = null,
  goal = null,
  yaw = entranceYaw(),
  pitch = 0.076,
  fov = 52,
  clock = 0,
  head = 0;
const point = new V(-8, 4.6, 160),
  keys = new Set(),
  touch = new Map(),
  stick = { x: 0, y: 0 };
const atmosphere = [
  ["晴昼", "sun", "#3c9eff", "#edfaff", "#daf1fa", "#ffffff", "#ffe4c2", 2.06, 1.85, "#36bed6"],
  ["黄昏", "dusk", "#766cba", "#ffcb93", "#ffceaf", "#ffb06a", "#f3bec2", 1.92, 1.18, "#ae8896"],
  ["夜晚", "moon", "#0d1946", "#39579a", "#273963", "#82afff", "#5265a4", 0.56, 0.61, "#184575"],
];
function timeOfDay(i) {
  dayIndex = i;
  const [name, k, up, low, fog, c, ground, sun, power, water] = atmosphere[i];
  $("#day").innerHTML = icon(k) + "<span>" + name + "</span>" + icon("chevron");
  $("#timebox").hidden = true;
  $("#timebox")
    .querySelectorAll("button")
    .forEach((b, j) => b.classList.toggle("on", i === j));
  if (!sky) return;
  sky.uniforms.top.value.set(up);
  sky.uniforms.bottom.value.set(low);
  sky.clouds.children.forEach((o) => {
    o.material.color.set(i === 0 ? "#ffffff" : i === 1 ? "#ffbc94" : "#415e9c");
    o.material.opacity = i === 2 ? 0.45 : 0.93;
  });
  world.fog = new T.FogExp2(fog, i === 2 ? 0.006 : 0.0048);
  ambient.groundColor.set(ground);
  ambient.intensity = power;
  ambient.color.set(i === 0 ? "#e7f3ff" : i === 1 ? "#ffdfeb" : "#b8cdff");
  light.position.set(i === 1 ? 160 : -110, i === 1 ? 69 : 175, 103);
  light.color.set(c);
  light.intensity = sun;
  light.shadow.needsUpdate = true;
  waterUniforms.tint.value.set(water);
  waterUniforms.shine.value = i === 2 ? 0.08 : 1;
  windows.forEach((m, j) => m.emissive.set(i === 2 && j % 3 !== 1 ? "#edaa5d" : "#000000"));
}
$("#timebox").innerHTML = atmosphere
  .map(([name, k], i) => '<button data-time="' + i + '">' + icon(k) + name + "</button>")
  .join("");
$("#timebox").onclick = (e) => {
  let b = e.target.closest("button");
  if (b) timeOfDay(+b.dataset.time);
};
$("#day").onclick = () => ($("#timebox").hidden = !$("#timebox").hidden);
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest("#timebox,#day")) $("#timebox").hidden = true;
});
function resize() {
  if (!renderer) return;
  if (!travel && point.z === 160 && point.x === -8 && (yaw === 0.395 || yaw === 0.208)) yaw = entranceYaw();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65, Math.sqrt(3000000 / innerWidth / innerHeight)));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
}
window.addEventListener("resize", resize);
function setup() {
  renderer = new T.WebGLRenderer({
    canvas: view,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  resize();
  light = new T.DirectionalLight("white", 2);
  light.castShadow = true;
  light.shadow.autoUpdate = false;
  const res = Math.min(innerWidth < 800 ? 2048 : 4096, renderer.capabilities.maxTextureSize);
  light.shadow.mapSize.set(res, res);
  Object.assign(light.shadow.camera, { left: -252, right: 252, top: 255, bottom: -255, near: 0.5, far: 600 });
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.normalBias = 0.145;
  light.shadow.bias = -0.00018;
  ambient = new T.HemisphereLight();
  world.add(ambient, light);
  ground();
  gate();
  library();
  monument();
  stadium();
  lake();
  gardens();
  landscaping();
  flush();
  addShades();
  pedestrians();
  batchPeople();
  sky = skySetup();
  timeOfDay(dayIndex);
  initLabels();
  ready = true;
  animate(performance.now());
  $("#loading").hidden = true;
}
function stopMoving() {
  keys.clear();
  goal = null;
  touch.clear();
  stick.x = stick.y = 0;
  $("#joy div").style.transform = "none";
}
function clearGoal() {
  goal = null;
  if (travel) {
    if (air) {
      point.y = Math.max(38, point.y);
      pitch = Math.min(-0.22, pitch);
    } else if (point.y > 5 || blocked(point.x, point.z)) point.copy(land(point.x, point.z));
    travel = null;
  }
}
function fitPitch(v) {
  return clamp(v, -1.5, 1.32);
}
function shortest(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
function syncMode(flag) {
  air = flag;
  for (const b of [$("#walk"), $("#fly")]) {
    const selected = (b.id === "fly") === air;
    b.classList.toggle("active", selected);
    b.setAttribute("aria-pressed", String(selected));
  }
}
function glide(to, a, b, time = 1, arc = 0) {
  stopMoving();
  travel = { start: point.clone(), to, angle: yaw, turn: shortest(a - yaw), p: pitch, b, time, t: 0, arc };
  fov = 52;
}
function jump(i) {
  if (panel.open) panel.close();
  const [name, x, y, z, u, v] = landmarks[i];
  syncMode(false);
  if (!i) glide(new V(-8, 4.6, 160), entranceYaw(), 0.076, 1.1, 22);
  else {
    const angle = Math.atan2(y * 0.57 - 2.35, Math.hypot(x - u, z - v));
    glide(new V(u, 2.35, v), Math.atan2(x - u, v - z), angle, 1.25, 35);
    fov = 62;
  }
  if (innerWidth < 730) toast(name);
}
function blocked(x, z) {
  if (Math.abs(x) > 156 || z > 177 || z < -199) return true;
  if (Math.hypot((x - 73) / 37.7, (z - 102) / 29.8) < 1) return true;
  if (Math.abs(x - 75) < 1.85 && Math.abs(z - 8) < 53 && [-28, 9, 38, 57].every((v) => Math.abs(z - v) > 2.4))
    return true;
  return walls.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.49 && Math.abs(z - b.z) < b.d / 2 + 0.49);
}
function land(x, z) {
  for (let r = 0; r < 52; r += 1)
    for (let a = 0; a < tau; a += 0.32) {
      const u = x + r * Math.sin(a),
        v = z + r * Math.cos(a);
      if (!blocked(u, v)) return new V(u, 2.04, v);
    }
  return new V(0, 2.04, 140);
}
function toggleAir(on) {
  if (air === on && !travel) return;
  syncMode(on);
  if (on) glide(new V(clamp(point.x, -150, 150), 87, clamp(point.z, -195, 175)), yaw, -0.82, 0.9);
  else glide(land(point.x, point.z), yaw, 0.015, 0.8);
}
$("#walk").onclick = () => toggleAir(false);
$("#fly").onclick = () => toggleAir(true);
$("#reset").onclick = () => jump(0);
$("#north").onclick = () => glide(point.clone(), 0, air ? -0.83 : 0, 0.48);
function zoom(step) {
  if (air) {
    clearGoal();
    point.y = clamp(point.y + step * 10, 38, 175);
  } else fov = clamp(fov + step * 5, 29, 78);
}
$("#plus").onclick = () => zoom(-1);
$("#minus").onclick = () => zoom(1);
view.onwheel = (e) => {
  e.preventDefault();
  zoom(clamp(e.deltaY / 90, -1, 1));
};
const movingKeys = ["w", "a", "s", "d", "arrowleft", "arrowright", "arrowup", "arrowdown"];
document.addEventListener("keydown", (e) => {
  if (panel.open || e.metaKey || e.ctrlKey || e.altKey) return;
  let k = e.key.toLowerCase();
  if (movingKeys.includes(k)) {
    e.preventDefault();
    keys.add(k);
    clearGoal();
  }
  if (k === "shift") keys.add(k);
  if (!e.repeat && k === "m") openMap();
  if (k === "escape") {
    $("#timebox").hidden = true;
    clearGoal();
  }
});
document.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener("blur", stopMoving);
const vdist = () => {
  let [a, b] = [...touch.values()];
  return Math.hypot(a.x - b.x, a.y - b.y);
};
view.addEventListener("pointerdown", (e) => {
  if (!ready) return;
  clearGoal();
  view.setPointerCapture(e.pointerId);
  touch.set(e.pointerId, { x: e.clientX, y: e.clientY, m: 0 });
  if (touch.size > 1) touch.forEach((p) => (p.m = 20));
});
view.addEventListener("pointermove", (e) => {
  const p = touch.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p.x,
    dy = e.clientY - p.y,
    dist = touch.size > 1 ? vdist() : 0;
  p.x = e.clientX;
  p.y = e.clientY;
  p.m += Math.abs(dx) + Math.abs(dy);
  if (touch.size > 1) {
    zoom((dist - vdist()) * 0.05);
    return;
  }
  yaw -= dx * 0.004;
  pitch = fitPitch(pitch + dy * 0.004);
});
view.onpointercancel = (e) => touch.delete(e.pointerId);
view.onpointerup = (e) => {
  const p = touch.get(e.pointerId);
  touch.delete(e.pointerId);
  if (!p || p.m > 7) return;
  const ray = new T.Raycaster();
  ray.setFromCamera(new T.Vector2((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight), camera);
  const end = ray.ray.intersectPlane(new T.Plane(new V(0, 1, 0), 0), new V());
  if (!end || Math.abs(end.x) > 160 || Math.abs(end.z) > 200) return;
  if (air) {
    syncMode(false);
    glide(land(end.x, end.z), yaw, 0, 0.9);
  } else goal = end;
};
const joy = $("#joy");
function moveJoy(e) {
  const r = joy.getBoundingClientRect(),
    dx = e.clientX - r.x - r.width * 0.5,
    dy = e.clientY - r.y - r.height * 0.5,
    scale = Math.max(31, Math.hypot(dx, dy));
  stick.x = dx / scale;
  stick.y = dy / scale;
  joy.firstElementChild.style.transform = "translate(" + stick.x * 28 + "px," + stick.y * 28 + "px)";
}
joy.onpointerdown = (e) => {
  clearGoal();
  joy.setPointerCapture(e.pointerId);
  moveJoy(e);
};
joy.onpointermove = (e) => {
  if (joy.hasPointerCapture(e.pointerId)) moveJoy(e);
};
joy.onlostpointercapture = () => {
  stick.x = stick.y = 0;
  joy.firstElementChild.style.transform = "none";
};
function motion(dt) {
  const speed = air ? 44 : keys.has("shift") ? 16 : 7.6;
  if (travel) {
    const a = travel,
      t = smooth(clamp((a.t += dt) / a.time, 0, 1));
    point.lerpVectors(a.start, a.to, t);
    point.y += Math.sin(PI * t) * a.arc;
    yaw = a.angle + a.turn * t;
    pitch = a.p + (a.b - a.p) * t - a.arc * 0.014 * Math.sin(PI * t);
    if (t >= 1) travel = null;
    return;
  }
  const pressed = (a, b) => Number(keys.has(a) || keys.has(b));
  let dx = pressed("d", "arrowright") - pressed("a", "arrowleft") + stick.x,
    dz = pressed("w", "arrowup") - pressed("s", "arrowdown") - stick.y;
  let vx = Math.cos(yaw) * dx + Math.sin(yaw) * dz,
    vz = Math.sin(yaw) * dx - Math.cos(yaw) * dz;
  if (goal) {
    vx = goal.x - point.x;
    vz = goal.z - point.z;
    if (Math.hypot(vx, vz) < 0.45) {
      goal = null;
      return;
    }
  }
  const len = Math.hypot(vx, vz);
  if (len > 0) {
    const k = (speed * dt) / Math.max(1, len),
      x = clamp(point.x + k * vx, -155, 155),
      z = clamp(point.z + k * vz, -198, 176);
    let moved = false;
    const lastX = point.x,
      lastZ = point.z;
    if (air || !blocked(x, point.z)) {
      point.x = x;
      moved = Math.abs(point.x - lastX) > 0.0001;
    }
    if (air || !blocked(point.x, z)) {
      point.z = z;
      moved = moved || Math.abs(point.z - lastZ) > 0.0001;
    }
    if (!moved && goal) {
      goal = null;
      toast("前面有障碍，换个方向试试");
    }
    if (!air) point.y += (2.04 - point.y) * Math.min(1, dt * 4);
  }
  if (!air && point.y > 5) point.y += (2.04 - point.y) * Math.min(1, dt * 4);
  head += (len > 0 && !air ? Math.sin(clock * 10) * 0.052 - head : -head) * Math.min(dt * 15, 1);
}
function life() {
  sky.dome.position.copy(point);
  sky.clouds.position.set(point.x, 0, point.z);
  waterUniforms.time.value = clock;
  peds.forEach(({ g, parts, a, n, t, speed }) => {
    const freq = (clock * speed + t * 136) % 136,
      pos = Math.abs(freq - 68) - 34;
    if (n >= 26) {
      const phase = (clock * 1.15 + 17) % 70;
      g.position.set(n === 26 ? -10.1 : -8.82, 0.08, 116 + Math.abs(phase - 35) + (n === 27 ? 0.4 : 0));
      g.rotation.y = phase > 35 ? 0 : PI;
    } else if (n < 16) {
      g.position.set(a + (a < 0 ? -1 : 1) * 1.5, 0.08, pos + (n < 8 ? 65 : -13));
      g.rotation.y = freq > 68 ? 0 : PI;
    } else {
      g.position.set(pos * 1.95, 0.08, a - 100);
      g.rotation.y = freq > 68 ? PI * 0.5 : -PI * 0.5;
    }
    const s = Math.sin(clock * speed * 6);
    parts.forEach((p, i) => {
      p.rotation.x = s * (i < 2 ? 1 : -1) * (i % 2 ? 0.36 : -0.46);
    });
    g.updateMatrixWorld();
  });
  crowds.forEach(({ model, pieces }) => {
    pieces.forEach((p, i) => model.setMatrixAt(i, p.matrixWorld));
    model.instanceMatrix.needsUpdate = true;
  });
  birds.forEach((b, i) => {
    const a = i * 0.044 + clock * 0.036;
    b.position.set(
      -48 + i * 3 + 60 * Math.sin(a),
      31 + 9 * Math.sin(i * 56) + 2 * Math.cos(clock * 0.5 + i),
      54 + 16 * Math.sin(i * 31) + i * 4,
    );
    b.children.forEach((wing, s) => (wing.rotation.z = (s ? 1 : -1) * (0.33 + Math.sin(clock * 5 + i) * 0.3)));
  });
}
const markers = [];
function initLabels() {
  landmarks.forEach(([name, x, y, z, u, v, k], i) => {
    const el = document.createElement("button");
    el.className = "marker";
    el.innerHTML = "<i>" + icon(k) + "</i>" + name;
    el.onclick = () => jump(i);
    $("#labels").appendChild(el);
    markers.push({ el, v: new V(x, y + 1, z), i });
  });
}
// Hide labels behind a nearer facade even if their screen positions do not overlap.
function obscured(v, dist) {
  if (air || dist < 30) return false;
  return blocks.some((b) => {
    if (Math.abs(b.x - v.x) < b.w / 2 && Math.abs(b.z - v.z) < b.d / 2) return false;
    const dx = v.x - point.x,
      dz = v.z - point.z;
    const t = clamp(((b.x - point.x) * dx + (b.z - point.z) * dz) / (dx * dx + dz * dz), 0, 1);
    return (
      point.y + t * (v.y - point.y) < b.h &&
      Math.abs(point.x + dx * t - b.x) < b.w / 2 &&
      Math.abs(point.z + dz * t - b.z) < b.d / 2
    );
  });
}
function updateLabels() {
  const taken = [];
  markers.forEach(({ el, v, i }) => {
    const dist = point.distanceTo(v),
      p = v.clone().project(camera);
    const x = ((p.x + 1) * innerWidth) / 2,
      y = ((1 - p.y) * innerHeight) / 2;
    const show =
      !travel &&
      p.z < 1 &&
      p.z > 0 &&
      dist > 12 &&
      !obscured(v, dist) &&
      dist < (air ? 335 : 130) &&
      x > 62 &&
      x < innerWidth - 62 &&
      y > 122 &&
      y < innerHeight - 122 &&
      !taken.some((q) => Math.abs(x - q.x) < 128 && Math.abs(y - q.y) < 63) &&
      !(x < 255 && y > innerHeight - 220);
    el.hidden = !show;
    if (show) {
      taken.push({ x, y });
      el.style.left = x + "px";
      el.style.top = y + "px";
    }
  });
}
let last = 0,
  ui = 0;
function animate(now) {
  const dt = clamp((now - last) / 1000, 0, 0.07);
  last = now;
  clock += dt;
  motion(dt);
  camera.position.copy(point);
  camera.position.y += head;
  camera.rotation.set(pitch, -yaw, 0, "YXZ");
  camera.fov = clamp(fov + (innerWidth < innerHeight ? 24 : 0), 28, 90);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  life();
  renderer.render(world, camera);
  if (now - ui > 40) {
    updateLabels();
    miniMap();
    ui = now;
  }
  requestAnimationFrame(animate);
}
$("#shot").onclick = () => {
  if (!ready) return;
  renderer.render(world, camera);
  view.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.download = "杭电漫游-" + $("#mini b").textContent + ".png";
    a.href = url;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    toast("校园照片已生成");
  });
};

function drawPlan(c, full = false) {
  const g = c.getContext("2d"),
    w = c.width,
    h = c.height;
  const scale = full ? Math.min(w / 350, h / 404) : 1.46,
    cx = full ? 0 : clamp(point.x, -55, 55),
    cz = full ? -8 : clamp(point.z, -105, 109);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#d7edc7";
  g.fillRect(0, 0, w, h);
  g.translate(w / 2, h / 2);
  g.scale(scale, scale);
  g.translate(-cx, -cz);
  const rect = (x, y, a, b, col) => {
    g.fillStyle = col;
    g.fillRect(x - a / 2, y - b / 2, a, b);
  };
  const oval = (x, y, a, b, col) => {
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(x, y, a, b, 0, 0, tau);
    g.fill();
  };
  for (const [x, z, H] of trees) oval(x, z, H * 0.6, H * 0.55, "#a6d99d");
  for (const [x, z, a, b] of [
    [0, 45, 26, 270],
    [0, 9, 170, 20],
    [0, 75, 185, 10],
    [0, -99, 350, 15],
    [0, -148, 14, 105],
    [0, -40, 173, 10],
    [0, 30, 170, 8],
    [-85, -4, 10, 176],
    [85, -4, 10, 176],
  ])
    rect(x, z, a, b, "#fffdf2");
  for (let j = 0; j < 3; j++) rect(0, -125 - j * 24, 250, 5, "#fffdf2");
  rect(75, 9, 3, 110, "#78cadf");
  oval(73, 102, 37, 29, "#70c6e8");
  for (const b of blocks) {
    rect(b.x + 1, b.z + 1, b.w, b.d, "#93b8a4");
    rect(b.x, b.z, b.w, b.d, "#fff9e8");
    rect(b.x, b.z, b.w - 2, b.d - 2, "#e7b690");
  }
  oval(114, -25, 23, 34, "#e59073");
  oval(114, -25, 17, 28, "#9bc772");
  oval(-109, -78, 25, 24, "white");
  oval(-109, -78, 19, 18, "#a6bfce");
  rect(0, 104, 75, 4, "#dd6957");
  landmarks.forEach(([name, x, _, z], i) => {
    oval(x, z, full ? 9 : 4.2, full ? 9 : 4.2, "#fff");
    oval(x, z, full ? 7.7 : 2.8, full ? 7.7 : 2.8, "#326bd8");
    if (full) {
      g.textAlign = "center";
      g.font = "bold 9px Arial";
      g.fillStyle = "#fff";
      g.fillText(i + 1, x, z + 3);
    }
  });
  g.translate(point.x, point.z);
  g.rotate(yaw);
  oval(0, 0, 14, 14, "#1869ed33");
  g.beginPath();
  g.moveTo(0, -12);
  g.lineTo(8, 9);
  g.lineTo(0, 5);
  g.lineTo(-8, 9);
  g.closePath();
  g.strokeStyle = "white";
  g.lineWidth = 3;
  g.lineJoin = "round";
  g.stroke();
  g.fillStyle = "#1968ec";
  g.fill();
}
function miniMap() {
  let near = 0,
    dist = Infinity;
  landmarks.forEach(([name, x, _, z], i) => {
    let d = Math.hypot(point.x - x, point.z - z);
    if (i === 0) d = Math.hypot(point.x, point.z - 104);
    if (d < dist) {
      dist = d;
      near = i;
    }
  });
  $("#mini b").textContent = landmarks[near][0];
  $("#north svg").style.transform = "rotate(" + -yaw + "rad)";
  if (innerWidth > 730 && innerHeight > 560 && !matchMedia("(pointer:coarse)").matches) drawPlan($("#map"));
}
function openMap() {
  if (!ready) return;
  modal(
    "校园地标",
    '<div class="places"><canvas id="plan" width="700" height="808"></canvas><div class="list">' +
      landmarks
        .map(
          ([name], i) =>
            '<button data-place="' + i + '"><b>' + (i + 1) + "</b>" + name + icon("arrow") + "</button>",
        )
        .join("") +
      "</div></div><small>点选地点直接前往 · 位置为校园示意</small>",
  );
  const c = $("#plan");
  drawPlan(c, true);
  panel.querySelectorAll("[data-place]").forEach((el) => (el.onclick = () => jump(+el.dataset.place)));
  c.onclick = (e) => {
    const r = c.getBoundingClientRect(),
      x = ((e.clientX - r.left) * 350) / r.width - 175,
      z = ((e.clientY - r.top) * 404) / r.height - 210;
    const nearest = landmarks.map((l, i) => [Math.hypot(l[1] - x, l[3] - z), i]).sort((a, b) => a[0] - b[0])[0];
    if (nearest[0] < 23) jump(nearest[1]);
    else {
      panel.close();
      syncMode(false);
      glide(land(x, z), yaw, 0.05, 1, 36);
    }
  };
}
$("#mini").onclick = $("#dest").onclick = openMap;
document.fonts
  .load("96px HDU")
  .catch(() => {})
  .finally(() => {
    try {
      setup();
    } catch (e) {
      console.error(e);
      $("#loading").innerHTML =
        '<strong>无法启动 3D 画面</strong><p>请在支持 WebGL 的浏览器中打开，并检查硬件加速。</p><button onclick="location.reload()">重试</button>';
    }
  });
