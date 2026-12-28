"use strict";
// Heights are relative to the paving. Use the same ballistic arc in both modes.
const jumpState = { y: 0, velocity: 0, landing: 0, queued: 0 };
function groundPlayer() {
  Object.assign(jumpState, { y: 0, velocity: 0, landing: 0, queued: 0 });
}
function sprinting() {
  return race.active || keys.has("shift") || Math.hypot(stick.x, stick.y) > 0.86;
}
function leap() {
  if (!ready || travel || air || panel.open || (race.active && race.phase !== "run")) return;
  const j = jumpState;
  if (j.y > 0 || j.velocity > 0) {
    if (j.velocity < 0 && j.y < 0.85) j.queued = 0.13;
    return;
  }
  j.velocity = 8.7;
  j.landing = j.queued = 0;
}
function airborne(dt) {
  const j = jumpState;
  j.landing = Math.max(0, j.landing - dt);
  j.queued = Math.max(0, j.queued - dt);
  if (j.y || j.velocity) {
    j.y += dt * (j.velocity - 11 * dt);
    j.velocity -= 22 * dt;
    if (j.y <= 0 && j.velocity < 0) {
      j.y = j.velocity = 0;
      j.landing = 0.19;
      if (j.queued) leap();
    }
  }
  point.y = eyeHeight + j.y;
}
function athleticPose(a) {
  const j = jumpState,
    tuck = smooth(clamp(j.y / 0.96, 0, 1)),
    bend = Math.sin((PI * j.landing) / 0.19);
  const rise = clamp(j.velocity / 9, -1, 1);
  const idle = (1 - a.weight) * (1 - tuck);
  a.upper.position.y = idle * 0.009 * Math.sin(clock * 2.1);
  a.upper.rotation.z += idle * 0.026 * Math.sin(clock * 1.1);
  a.pelvis.position.y -= bend * 0.104;
  a.upper.rotation.x += 0.17 * tuck + 0.24 * bend;
  a.face.rotation.x -= 0.12 * tuck + 0.15 * bend;
  a.upper.rotation.y += 0.22 * tuck;
  for (const { hip, knee, ankle, s } of a.legs) {
    const forward = s === 1;
    hip.rotation.x += ((forward ? -1.39 : 0.16) - hip.rotation.x) * tuck - 0.54 * bend;
    knee.rotation.x += ((forward ? 1.14 : 1.3) - knee.rotation.x) * tuck + 1.08 * bend;
    ankle.rotation.x += ((forward ? 0.15 : -0.61) - ankle.rotation.x) * tuck - 0.54 * bend;
  }
  for (const { shoulder, elbow, s } of a.arms) {
    shoulder.rotation.x += idle * (s * 0.095 + 0.065 * Math.cos(clock * 1.5));
    shoulder.rotation.x += ((s === 1 ? 1.04 : -1.22) - rise * 0.43 - shoulder.rotation.x) * tuck + 0.3 * bend;
    shoulder.rotation.z = s * (0.125 + 0.54 * tuck + 0.2 * bend);
    elbow.rotation.x += (-0.91 - elbow.rotation.x) * tuck;
  }
  a.pack.position.y = 0.293 + 0.021 * Math.sin(2 * a.step) * a.weight + 0.049 * tuck - 0.024 * bend;
  a.charm.rotation.z = 0.18 + 0.38 * Math.sin(a.step) * a.weight + 0.56 * tuck;
  a.shadow.position.y = 0.074 - j.y;
  a.shadow.scale.set(1.38 - 0.24 * j.y, 0.8, 0.95 - 0.16 * j.y);
}

const laneWidth = 3.4,
  startZ = 171;
// Each row gives the distance from the start and the three lanes seen by the runner.
// # = high barrier, ^ = hurdle, * = star on a clear lane. A jumping star sits above each hurdle.
const courses = [
  {
    name: "南门热身",
    length: 60,
    pace: 6.8,
    rows: [
      [6, ".*."],
      [14, "^^^"],
      [21, "..*"],
      [26, "##*"],
      [33, "..*"],
      [39, "^^^"],
      [46, ".*."],
      [51, "#*#"],
      [56, ".*."],
    ],
  },
  {
    name: "问鼎冲刺",
    length: 150,
    pace: 8.4,
    rows: [
      [6, ".*."],
      [14, "^^^"],
      [20, "*.."],
      [25, "*##"],
      [31, "*.."],
      [36, "^##"],
      [43, ".*."],
      [48, "#*#"],
      [54, "..*"],
      [60, "##^"],
      [66, "..*"],
      [72, "^^^"],
      [79, ".*."],
      [84, "#*#"],
      [91, "*.."],
      [96, "*##"],
      [101, "*.."],
      [106, "^##"],
      [112, ".*."],
      [117, "#^#"],
      [123, "..*"],
      [128, "##*"],
      [133, "..*"],
      [139, "^^^"],
      [145, ".*."],
    ],
  },
];
const race = { active: false, phase: "idle", models: [], records: [], posts: new T.Group() };
function bestTime(id) {
  try {
    return Number(localStorage.getItem("hdu.run.v1." + id)) || race.records[id] || 0;
  } catch {
    return race.records[id] || 0;
  }
}
function raceMenu() {
  if (rooms.active()) return rooms.lobby();
  if (!ready || race.active) return;
  modal(
    "校园跑酷",
    `<div class="runMenu"><p>选一条路线，倒数结束后自动起跑。</p>
  ${courses.map((c, i) => `<button class="route" data-race="${i}"><span><strong>${c.name}</strong> · ${c.length} 米<small>${bestTime(i) ? "本机最佳 " + bestTime(i).toFixed(2) + " 秒" : i ? "穿过校门，冲向问鼎广场" : "直道练习，先试试跨栏"}</small></span>${icon("arrow")}</button>`).join("")}
  <div class="runRules"><b>跳过橙栏</b><b>绕开蓝墙</b><b>收集金星</b></div>
  <p>按 A / D 或 ← → 换道，空格起跳。手机直接点屏幕下方的按钮。</p><small>每颗星减 0.2 秒，碰到障碍加 2 秒。比比谁用时最短。</small></div>`,
  );
  panel.querySelectorAll("[data-race]").forEach((b) => (b.onclick = () => startRace(+b.dataset.race)));
}
function raceDialog(title, body, commands) {
  modal(
    title,
    `<div class="runMenu">${body}<div class="raceActions">${commands.map(([name]) => `<button>${name}</button>`).join("")}</div></div>`,
  );
  const buttons = panel.querySelectorAll(".raceActions button");
  buttons.forEach((b, i) => (b.onclick = commands[i][1]));
  buttons[0].focus();
  panel.querySelector(".panelHead button").onclick = leaveRace;
}
function startRace(id, match = null) {
  if (!race.active) {
    clearGoal();
    race.back = { pos: point.clone(), yaw, pitch, third, air, heading, fov };
    if (!air) race.back.pos.y = eyeHeight;
  } else race.model.root.visible = false;
  const route = courses[id];
  const model = (race.models[id] ??= buildTrack(route));
  Object.assign(race, {
    active: true,
    match,
    phase: "count",
    count: 2.6,
    id,
    route,
    model,
    time: 0,
    dist: 0,
    target: 0,
    hits: 0,
    stars: 0,
    cue: 0,
    burst: 0,
    shake: 0,
    combo: 0,
  });
  model.root.visible = true;
  model.rows.forEach((r) => {
    r.passed = false;
    r.group.visible = true;
    r.group.position.y = 0;
  });
  model.spark.visible = false;
  race.posts.visible = false;
  light.shadow.needsUpdate = true;
  stopMoving();
  groundPlayer();
  third = true;
  syncMode(false);
  point.set(0, eyeHeight, startZ);
  yaw = head = 0;
  heading = PI;
  player.weight = 0;
  document.body.classList.add("racing");
  $("#timebox").hidden = true;
  $("#toast").classList.remove("show");
  panel.close();
  document.activeElement.blur();
  $("#runName").textContent = route.name;
  $("#runFeedback").textContent = "";
  last = performance.now();
  animateTrack(race, 0);
  raceHUD();
}
function leaveRace() {
  race.match = null;
  $("#pauseRun").innerHTML = icon("pause");
  $("#pauseRun").title = "暂停 (Esc)";
  $("#pauseRun").setAttribute("aria-label", "暂停跑酷");
  const back = race.back;
  race.active = false;
  race.phase = "idle";
  race.model.root.visible = false;
  race.posts.visible = true;
  light.shadow.needsUpdate = true;
  point.copy(back.pos);
  ({ yaw, pitch, third, heading, fov } = back);
  stopMoving();
  groundPlayer();
  syncMode(back.air);
  document.body.classList.remove("racing");
  panel.close();
  document.activeElement.blur();
}
function pauseRace(event) {
  if (race.match) {
    if (event?.type !== "blur" && event?.type !== "visibilitychange") rooms.withdraw();
    return;
  }
  if (!race.active || panel.open || race.phase === "end") return;
  race.phase = "paused";
  raceDialog("已暂停", `<p>${race.route.name} · 已跑 ${Math.floor(race.dist)} 米</p>`, [
    ["继续", resumeRace],
    ["重新开始", () => startRace(race.id)],
    ["退出跑酷", leaveRace],
  ]);
}
function resumeRace() {
  panel.close();
  document.activeElement.blur();
  race.phase = "count";
  race.count = 1.5;
  last = performance.now();
}
function finishRace() {
  const r = race,
    best = bestTime(r.id),
    final = +(r.time + r.hits * 2 - r.stars * 0.2).toFixed(2);
  r.phase = "end";
  if (r.match) {
    rooms.finish();
    return;
  }
  const record = !best || final < best;
  if (record) {
    r.records[r.id] = final;
    try {
      localStorage.setItem("hdu.run.v1." + r.id, String(final));
    } catch {}
  }
  raceDialog(
    r.route.name + " · 完赛",
    `<div class="result"><strong>${final.toFixed(2)}</strong> 秒<br>${record ? (best ? "刷新本机纪录！" : "本机首个成绩") : "本机最佳 " + best.toFixed(2) + " 秒"}</div>
  <p>实际用时 ${r.time.toFixed(2)} 秒<br>收集 ${r.stars} / ${r.model.rows.length} 颗星，减 ${(r.stars * 0.2).toFixed(1)} 秒<br>碰撞 ${r.hits} 次，加 ${r.hits * 2} 秒</p>`,
    [
      ["再跑一次", () => startRace(r.id)],
      [r.id ? "南门热身" : "挑战长线", () => startRace(1 - r.id)],
      ["返回校园", leaveRace],
    ],
  );
}
function lane(dir) {
  if (race.phase !== "run") return;
  race.target = clamp(race.target + dir, -1, 1);
}
function raceInput(k) {
  if (k === "escape") pauseRace();
  if (k === "r" && !race.match) startRace(race.id);
  if (["a", "arrowleft"].includes(k)) lane(-1);
  if (["d", "arrowright"].includes(k)) lane(1);
  if ([" ", "w", "arrowup"].includes(k)) leap();
}
function initRun() {
  $("#run").onclick = raceMenu;
  $("#pauseRun").onclick = pauseRace;
  for (const [id, action] of [
    ["jump", leap],
    ["hop", leap],
    ["toLeft", () => lane(-1)],
    ["toRight", () => lane(1)],
  ]) {
    const b = $("#" + id);
    b.onpointerdown = (e) => {
      e.preventDefault();
      action();
    };
    b.onclick = (e) => {
      if (!e.detail) action();
    };
  }
  panel.addEventListener("cancel", (e) => {
    if (!race.active) return;
    e.preventDefault();
    if (race.match && race.phase !== "end") {
      panel.close();
      return;
    }
    if (race.phase === "paused") resumeRace();
    else leaveRace();
  });
  window.addEventListener("blur", pauseRace);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !race.match) pauseRace();
  });
}
function raceCamera() {
  const a = camera.aspect,
    r = race;
  const distance = a < 0.88 ? Math.max(7.6, 4.45 / a) : 6.65;
  camera.fov = a < 0.88 ? 71 : 60;
  camera.position.set(
    point.x * 0.36 + Math.sin(clock * 64) * r.shake * 0.18,
    3.65 + jumpState.y * 0.28,
    point.z + distance,
  );
  camera.rotation.set(-0.219, 0, 0);
  player.g.visible = true;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
function feedback(message, hit) {
  const el = $("#runFeedback");
  el.textContent = message;
  el.classList.toggle("crash", hit);
  race.cue = 0.69;
}
function passRow(row) {
  const r = race;
  row.passed = true;
  const x = point.x / laneWidth;
  // Test the whole width of the player, including during a lane change.
  const crash = [...row.pattern].some(
    (block, i) => Math.abs(x - (i - 1)) < 0.525 && (block === "#" || (block === "^" && jumpState.y < 0.79)),
  );
  if (crash) {
    r.hits++;
    r.combo = 0;
    r.shake = 1;
    feedback("碰撞  +2 秒", true);
    return;
  }
  const index = Math.round(x) + 1;
  if (Math.abs(x - index + 1) < 0.36 && "*^".includes(row.pattern[index])) {
    r.stars++;
    r.combo++;
    feedback((r.combo > 1 ? r.combo + " 连星  " : "★  ") + "−0.2 秒", false);
    r.model.spark.position.set(point.x, 1 + jumpState.y, point.z);
    r.burst = 0.44;
  } else r.combo = 0;
}
function raceHUD() {
  const r = race;
  $("#runTime").textContent = r.time.toFixed(2) + " s";
  $("#runDist").textContent = Math.floor(r.dist) + " / " + r.route.length + " m";
  $("#runStars").textContent = "★ " + r.stars;
  $("#runHits").textContent = "碰撞 " + r.hits;
  $("#runFill").style.transform = "scaleX(" + r.dist / r.route.length + ")";
  const next = r.model.rows.find((row) => !row.passed && /[#^]/.test(row.pattern));
  let tip = "";
  if (r.phase === "count") tip = Math.ceil(r.count);
  else if (next) {
    const gap = next.d - r.dist,
      dest = next.pattern.indexOf("#") < 0 ? null : next.pattern.search(/[^#]/) - 1;
    const blockedLane = dest !== null && r.target !== dest;
    if (gap < 10 && blockedLane) tip = dest < r.target ? "← 向左换道" : "向右换道 →";
    else if (next.pattern.includes("^") && gap > 0 && gap < r.speed * 0.66 && jumpState.y === 0) tip = "↑ 跳！";
  }
  $("#runTip").textContent = tip;
  $("#runTip").classList.toggle("count", r.phase === "count");
}
function updateRace(dt) {
  const r = race;
  if (["paused", "end"].includes(r.phase)) return;
  if (r.match) {
    const elapsed = (performance.now() - r.launch) / 1000;
    if (elapsed < 0) {
      r.count = -elapsed;
      raceHUD();
      return;
    }
    r.phase = "run";
    r.speed = r.route.pace;
    dt = clamp(elapsed - r.time, 0, 20);
  }
  const elapsed = dt;
  if (r.phase === "count") {
    r.count -= dt;
    if (r.count <= 0) {
      r.phase = "run";
      r.speed = r.route.pace;
    }
    raceHUD();
    return;
  }
  // Substep to each crossing, so jumping and lane checks also work on slower displays.
  while (dt > 0 && r.dist < r.route.length) {
    const next = r.model.rows.find((row) => !row.passed);
    r.speed = r.route.pace + (1.45 * r.dist) / r.route.length;
    const stop = next?.d ?? r.route.length;
    const step = Math.min(dt, 1 / 120, (stop - r.dist) / r.speed);
    r.time += step;
    dt -= step;
    const delta = laneWidth * r.target - point.x;
    point.x += clamp(delta, -step * 13, step * 13);
    r.dist += step * r.speed;
    point.z = startZ - r.dist;
    airborne(step);
    if (stop - r.dist < 1e-7) {
      r.dist = stop;
      if (next) passRow(next);
    }
  }
  r.shake = Math.max(0, r.shake - elapsed * 3);
  animateTrack(r, elapsed);
  raceHUD();
  if (r.dist >= r.route.length) finishRace();
}

function buildTrack(route) {
  const root = new T.Group(),
    rows = [],
    spark = new T.Group();
  const blue = "#1466ed",
    navy = "#19367a",
    orange = "#ff5428",
    ice = "#f6fcff",
    gold = "#ffd333";
  const finish = startZ - route.length;
  // Tape and dashed lane lines lie just above the stone paving.
  for (const s of [-1, 1]) {
    box(s * 5.17, 0.087, startZ - route.length / 2, 0.23, 0.013, route.length + 7, blue);
    box(s * 5.36, 0.087, startZ - route.length / 2, 0.064, 0.013, route.length + 7, ice);
    for (let d = -3; d < route.length; d += 3) {
      box(s * laneWidth * 0.5, 0.086, startZ - d, 0.092, 0.012, 1.75, ice);
      if (d % 9 === 0) {
        const x = s * 5.6,
          z = startZ - d;
        cyl(x, 0.16, z, 0.45, 0.17, 0.45, navy);
        cyl(x, 0.48, z, 0.18, 0.63, 0.18, blue);
        put("glow", x, 0.73, z, 0.19, 0.14, 0.19, "#73edff");
      }
    }
    const x = s * 5.54;
    box(x, 2.71, finish, 0.74, 5.42, 0.85, blue);
    box(x, 0.57, finish, 1.1, 1.14, 1.14, navy);
    for (let k = 0; k < 3; k++) box(x, 1.38 + 0.3 * k, finish, 0.79, 0.15, 0.9, ice);
    bar(new V(x, 3.3, finish), new V(x * 0.67, 5.15, finish), 0.32, blue);
  }
  box(0, 5.44, finish, 12.3, 1.44, 1.04, navy);
  box(0, 6.2, finish, 12.41, 0.14, 1.12, blue);
  box(0, 4.68, finish, 11.1, 0.1, 0.98, gold);
  for (let i = 0; i < 30; i++)
    for (let j = 0; j < 3; j++)
      box((i - 14.5) * 0.34, 0.093, finish + j * 0.34, 0.34, 0.013, 0.34, (i + j) % 2 ? ice : navy);
  const banner = canvasTex(1536, 176, (g, w, h) => {
    g.fillStyle = navy;
    g.fillRect(0, 0, w, h);
    g.fillStyle = ice;
    g.font = "italic 900 121px Arial";
    g.textAlign = "center";
    g.fillText("HDU   /   FINISH", 768, 132);
    for (let i = 0; i < 34; i++)
      if (i < 6 || i >= 28) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(i * 45, j * 44, 45, 44);
  });
  const sign = new T.Mesh(new T.PlaneGeometry(12.3, 1.4), new T.MeshBasicMaterial({ map: banner }));
  sign.position.set(0, 5.44, finish + 0.53);
  root.add(sign);
  flush(root);
  // Bevelled gold five-pointed stars, outlined with a translucent halo.
  const shape = new T.Shape();
  for (let k = 0; k < 10; k++) {
    const a = (k * PI) / 5,
      radius = k % 2 ? 0.192 : 0.395;
    shape[k ? "lineTo" : "moveTo"](radius * Math.sin(a), radius * Math.cos(a));
  }
  shape.closePath();
  const starGeo = new T.ExtrudeGeometry(shape, {
    depth: 0.09,
    bevelThickness: 0.043,
    bevelSize: 0.034,
    bevelSegments: 2,
  });
  starGeo.center();
  const starMat = new T.MeshStandardMaterial({
    color: "#ffdb29",
    emissive: "#ff9800",
    emissiveIntensity: 0.65,
    roughness: 0.29,
  });
  const ringGeo = new T.TorusGeometry(0.516, 0.024, 6, 32),
    ringMat = new T.MeshBasicMaterial({ color: "#fff289" });
  const glowMat = new T.SpriteMaterial({
    map: canvasTex(128, 128, (g) => {
      const a = g.createRadialGradient(64, 64, 8, 64, 64, 64);
      a.addColorStop(0, "#ffb600cc");
      a.addColorStop(0.55, "#ffe34455");
      a.addColorStop(1, "#ffcb0000");
      g.fillStyle = a;
      g.fillRect(0, 0, 128, 128);
    }),
    transparent: true,
    depthWrite: false,
  });
  for (const [d, pattern] of route.rows) {
    const group = new T.Group(),
      stars = [];
    group.position.z = startZ - d;
    root.add(group);
    rows.push({ group, d, pattern, stars });
    [...pattern].forEach((kind, i) => {
      const x = (i - 1) * laneWidth;
      if (kind === ".") return;
      if (kind === "#") {
        box(x, 1.32, 0, 3.27, 2.52, 0.66, navy);
        box(x, 1.32, 0.31, 3.11, 2.31, 0.12, blue);
        box(x, 2.59, 0, 3.27, 0.12, 0.71, "#66ecff");
        const dir = Math.sign(pattern.search(/[^#]/) - i);
        for (const s of [-1, 1]) {
          const u = x + s * 0.42;
          for (const y of [-1, 1])
            bar(new V(u - dir * 0.29, 1.34 + y * 0.55, 0.398), new V(u + dir * 0.29, 1.34, 0.398), 0.174, ice);
          box(x + s * 1.27, 0.22, 0, 0.42, 0.35, 1, navy);
        }
      } else {
        const star = new T.Mesh(starGeo, starMat),
          ring = new T.Mesh(ringGeo, ringMat),
          halo = new T.Sprite(glowMat);
        star.position.set(x, kind === "^" ? 2.13 : 1.04, 0);
        halo.scale.set(1.95, 1.95, 1);
        ring.add(halo);
        ring.position.copy(star.position);
        group.add(star, ring);
        stars.push({ star, ring, y: star.position.y });
        if (kind === "^") {
          box(x, 0.795, 0, 3.26, 0.36, 0.19, orange);
          for (const s of [-1, 1]) {
            box(x + s * 1.38, 0.435, 0, 0.115, 0.72, 0.11, navy);
            box(x + s * 1.38, 0.15, 0, 0.24, 0.15, 0.88, orange);
            bar(new V(x + s * 0.28, 0.685, 0.122), new V(x, 0.875, 0.122), 0.087, ice);
            for (let j = 0; j < 3; j++)
              bar(
                new V(x + s * (0.47 + j * 0.4), 0.64, 0.104),
                new V(x + s * (0.7 + j * 0.4), 0.95, 0.104),
                0.123,
                ice,
              );
          }
        }
      }
      const sh = new T.Mesh(geo.shadow, shadeMat);
      sh.position.set(x, 0.106, 0);
      sh.scale.set(kind === "*" ? 1.45 : 4, 1, kind === "#" ? 2.4 : 1.21);
      group.add(sh);
    });
    flush(group);
  }
  for (let i = 0; i < 16; i++) {
    const p = new T.Mesh(geo.b, i % 2 ? ringMat : starMat);
    spark.add(p);
  }
  root.add(spark);
  root.traverse((o) => (o.castShadow = false));
  world.add(root);
  return { root, rows, spark };
}
function animateTrack(r, dt) {
  r.cue -= dt;
  if (r.cue <= 0) $("#runFeedback").textContent = "";
  for (const row of r.model.rows) {
    const behind = r.dist - row.d;
    row.group.visible = behind > -68 && behind < 3;
    row.group.position.y = row.passed ? -Math.min(3, behind * 1.45) : 0;
    if (!row.group.visible) continue;
    for (const { star, ring, y } of row.stars) {
      star.visible = ring.visible = !row.passed;
      star.rotation.y = 0.72 * Math.sin(4 * clock + row.d);
      star.position.y = ring.position.y = y + 0.11 * Math.sin(3 * clock + row.d);
    }
  }
  const spark = r.model.spark;
  r.burst -= dt;
  spark.visible = r.burst > 0;
  if (spark.visible) {
    const t = 1 - r.burst / 0.44;
    spark.position.z = point.z - 0.3;
    spark.children.forEach((p, i) => {
      const a = (tau * i) / 16;
      p.position.set(Math.sin(a) * t * 1.83, Math.cos(a) * t * 1.31 + t - 0.22, (i % 3) * 0.16);
      p.rotation.z = -a;
      p.scale.set(0.082 * (1 - t), 0.32 * (1 - t), 0.075);
    });
  }
}
