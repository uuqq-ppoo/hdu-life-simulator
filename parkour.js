"use strict";
// Heights are relative to the paving. Use the same ballistic arc in both modes.
const jumpState = { y: 0, floor: 0, velocity: 0, landing: 0, queued: 0 };
// Seconds and metres. Keep the camera and the ground shadow outside the spinning joint.
const dashDuration = 3,
  dashCooldown = 4;
const dash = { left: 0, cooldown: 0, angle: 0, bounce: null, impact: 0 };
const diveDuration = 0.54;
const dive = { left: 0, cooldown: 0, angle: 0 };
function startDive() {
  if (!ready || air || travel || panel.open || dash.bounce || dive.cooldown || rooms.role()) return;
  if (race.active && (race.phase !== "run" || race.flight || race.dist < race.underGate)) return;
  const j = jumpState;
  const [right, forward] = moveInput();
  dive.angle = dash.left
    ? dash.angle
    : yaw + (Math.hypot(right, forward) > 0.1 ? Math.atan2(right, forward) : 0);
  dive.left = diveDuration;
  dive.cooldown = 1.75;
  dash.left = 0;
  goal = null;
  if (race.active) race.spin = race.slide = 0;
  // A running take-off or one short push near the apex. Never stack vertical boosts.
  if (j.y === j.floor && !j.velocity) j.velocity = 5.9;
  else j.velocity = clamp(j.velocity + 2.2, 1.8, Math.min(7, Math.sqrt(44 * Math.max(0, 3.94 - j.y))));
  j.landing = j.queued = 0;
}
function actionPose(a, seconds, role) {
  if (!seconds && !role) return;
  if (a.cup) a.cup.visible = false;
  if (seconds) {
    const t = 1 - seconds / diveDuration;
    const extension = smooth(clamp(Math.min(t / 0.22, (1 - t) / 0.28), 0, 1));
    a.pelvis.rotation.x = 1.26 * extension;
    a.face.rotation.x -= 0.56 * extension;
    a.upper.scale.y += 0.1 * extension;
    for (const { s, shoulder, elbow } of a.arms) {
      shoulder.rotation.set(-0.3 * extension, 0, s * (0.43 + 2.24 * extension));
      elbow.rotation.x = -0.16;
    }
    for (const { hip, knee, s } of a.legs) {
      hip.rotation.x = extension * (0.22 + s * 0.18);
      knee.rotation.x = extension * 0.28;
    }
  } else if (role === "base") {
    a.upper.rotation.set(0, 0, 0);
    for (const { s, shoulder, elbow } of a.arms) {
      shoulder.rotation.set(0.12, 0, s * 3.52);
      shoulder.scale.y = 2.04;
      elbow.rotation.x = -0.24;
      shoulder.position.y = 0.29;
    }
  } else {
    a.upper.rotation.z = 0.08 * Math.sin(clock * 4);
    for (const { s, shoulder } of a.arms) shoulder.rotation.z = s * (1.5 + 0.42 * Math.cos(clock * 8));
    for (const { hip, knee, s } of a.legs) {
      hip.rotation.x = -1.25 + s * 0.17 * Math.sin(clock * 6);
      knee.rotation.x = 0.66;
    }
  }
}
function clearDash(reset = false) {
  dive.left = 0;
  if (reset) dive.cooldown = 0;
  dash.left = dash.impact = 0;
  dash.bounce = null;
  if (reset) dash.cooldown = 0;
}
function rollDash() {
  if (!ready || panel.open || air || travel || dash.bounce || dive.left || rooms.role()) return;
  if (dash.left) {
    dash.left = 0;
    return;
  }
  if (dash.cooldown) return;
  if (race.active && (race.phase !== "run" || race.slide || race.flight || race.dist < race.underGate))
    return;
  dash.left = dashDuration;
  dash.cooldown = dashCooldown;
  dash.angle = yaw;
  if (!race.active) goal = null;
}
function dashTick(dt) {
  dash.left = dash.left <= dt + 1e-7 ? 0 : dash.left - dt;
  dash.cooldown = dash.cooldown <= dt + 1e-7 ? 0 : dash.cooldown - dt;
  dive.left = Math.max(0, dive.left - dt);
  dive.cooldown = Math.max(0, dive.cooldown - dt);
  dash.impact = Math.max(0, dash.impact - dt);
}
function dashHUD() {
  const b = $("#roll");
  const role = rooms.role();
  b.hidden = air || !!travel || !!role;
  $("#gait").hidden = b.hidden || race.active;
  const d = $("#dive");
  d.hidden = b.hidden;
  d.disabled = !!(
    dive.cooldown ||
    dash.bounce ||
    (race.active && (race.phase !== "run" || race.flight || race.dist < race.underGate))
  );
  const text = dive.cooldown ? Math.max(0.1, dive.cooldown).toFixed(1) + "s" : "飞扑";
  if (d.firstElementChild.textContent !== text) d.firstElementChild.textContent = text;
  rooms.actionHUD();
  const label = dash.left ? "刹车" : dash.cooldown ? dash.cooldown.toFixed(1) + "s" : "滚动";
  if (b.firstElementChild.textContent !== label) b.firstElementChild.textContent = label;
  b.classList.toggle("rolling", dash.left > 0);
  b.classList.toggle("recharging", !dash.left && dash.cooldown > 0);
  const fraction = dash.left ? dash.left / dashDuration : 1 - dash.cooldown / dashCooldown;
  b.style.setProperty("--charge", fraction * 360 + "deg");
  if (b.getAttribute("aria-label") !== (dash.left ? "停止滚动" : "滚动冲刺"))
    b.setAttribute("aria-label", dash.left ? "停止滚动" : "滚动冲刺");
  b.disabled = !!(
    dash.bounce ||
    dive.left ||
    (dash.cooldown && !dash.left) ||
    (race.active && (race.phase !== "run" || race.slide || race.flight))
  );
}
// Hold the squash for a few frames, then follow an arc under the same gravity as a jump.
// Integrating displacement from elapsed time keeps the bounce consistent on slow phones.
const squashTime = 0.065;
function rebound(x, z, force, height = 0, track = false) {
  const launch = Math.min(5.1 + force * 0.32, Math.sqrt(44 * Math.max(0, 3.88 - height)));
  const duration = (launch + Math.sqrt(launch * launch + 44 * height)) / 22;
  const hop = duration * 0.34;
  const distance = track ? (force >= 10 ? laneWidth : 1.45) : 0.65 + force * 0.49;
  return { x, z, force, height, launch, duration, hop, distance, age: 0, y: height, travel: 0 };
}
function stepRebound(b, dt) {
  b.age += dt;
  const t = Math.max(0, b.age - squashTime);
  const p = Math.min(1, t / b.duration),
    q = clamp((t - b.duration) / b.hop, 0, 1);
  b.y = p < 1 ? Math.max(0, b.height + t * (b.launch - 11 * t)) : 11 * b.hop ** 2 * q * (1 - q);
  const distance = b.distance * (0.9 * p * (1.3 - 0.3 * p) + 0.1 * q * (2 - q));
  const delta = distance - b.travel;
  b.travel = distance;
  return delta;
}
function bounceMotion(dt) {
  const b = dash.bounce;
  const delta = stepRebound(b, dt);
  jumpState.y = b.y;
  point.y = eyeHeight + b.y;
  if (b.age >= squashTime + b.duration + b.hop) {
    dash.bounce = null;
    jumpState.landing = 0.13;
  }
  return [delta * b.x, delta * b.z];
}
function bumpPlayer(x, z, force) {
  if (
    air ||
    travel ||
    panel.open ||
    dash.bounce ||
    (race.active && (race.phase !== "run" || race.flight || race.dist < race.underGate))
  )
    return;
  dash.left = 0;
  dive.left = 0;
  dash.impact = 0.42;
  goal = null;
  jumpState.velocity = jumpState.queued = jumpState.landing = 0;
  dash.bounce = rebound(x, z, force, jumpState.y, race.active);
  if (race.active) {
    race.spin = race.slide = 0;
    const current = Math.round(point.x / laneWidth);
    race.target = clamp(current + (force >= 10 ? Math.sign(x) : 0), -1, 1);
  }
}
function dashMotion(dt, vx, vz, speed) {
  const len = Math.hypot(vx, vz);
  if (dash.bounce || dive.left || dash.left) gait.vx = gait.vz = 0;
  if (dash.bounce) {
    dashTick(dt);
    return bounceMotion(dt);
  }
  if (dive.left) {
    const step = Math.min(dt, dive.left);
    const distance = step * (10 + (10 * (dive.left - step / 2)) / diveDuration);
    heading = PI - dive.angle;
    dashTick(dt);
    return [Math.sin(dive.angle) * distance, -Math.cos(dive.angle) * distance];
  }
  if (dash.left) {
    const target = len > 0.1 ? Math.atan2(vx, -vz) : yaw;
    dash.angle += clamp(shortest(target - dash.angle), -dt * 6.5, dt * 6.5);
    if (dash.left === dashDuration) dash.angle = target;
    heading = PI - dash.angle;
    const distance = 18 * Math.min(dt, dash.left);
    dashTick(dt);
    return [Math.sin(dash.angle) * distance, -Math.cos(dash.angle) * distance];
  }
  const k = speed / Math.max(1, len);
  dashTick(dt);
  return air ? [vx * k * dt, vz * k * dt] : stride(dt, vx * k, vz * k);
}
function groundPlayer() {
  stopStride();
  clearDash();
  Object.assign(jumpState, { y: 0, floor: 0, velocity: 0, landing: 0, queued: 0 });
}
function sprinting() {
  return dash.left > 0 || race.active || (!rooms.role() && (gait.run || keys.has("shift")));
}
function leap() {
  if (rooms.role() === "rider") return rooms.lift();
  if (dash.bounce || dive.left || rooms.role()) return;
  if (!ready || travel || air || panel.open || (race.active && race.phase !== "run")) return;
  if (race.active) {
    if (race.flight || race.dist < race.underGate) return;
    race.slide = 0;
    if ((jumpState.y > 0 || jumpState.velocity > 0) && !race.extra) {
      jumpState.velocity = Math.min(
        jumpState.y < 0.9 ? 11 : 9,
        Math.sqrt(44 * Math.max(0, 3.94 - jumpState.y)),
      );
      race.extra = true;
      race.spin = 0.52;
      jumpState.queued = 0;
      return;
    }
  }
  const j = jumpState;
  if (j.y > j.floor || j.velocity > 0) {
    if (j.velocity < 0 && j.y - j.floor < 0.85) j.queued = 0.13;
    return;
  }
  j.velocity = race.active ? 9.55 : Math.min(12.5, Math.sqrt(44 * (3.94 - j.floor)));
  j.landing = j.queued = 0;
}
function airborne(dt) {
  if (dash.bounce) return;
  const j = jumpState;
  j.landing = Math.max(0, j.landing - dt);
  j.queued = Math.max(0, j.queued - dt);
  if (j.y > j.floor || j.velocity) {
    j.y += dt * (j.velocity - 11 * dt);
    j.velocity -= 22 * dt;
    if (j.y <= j.floor && j.velocity < 0) {
      j.y = j.floor;
      j.velocity = 0;
      j.landing = 0.19;
      if (j.queued) leap();
    }
  }
  point.y = eyeHeight + j.y;
}
function athleticPose(a) {
  const j = jumpState,
    tuck = smooth(clamp((j.y - j.floor) / 0.96, 0, 1)),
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

// One set of reusable gates and obstacles moves between 150 m campus sections.
const laneWidth = 3.4,
  startZ = 171,
  sectorLength = 150;
const courses = [
  { name: "南门出发", length: 300, pace: 8.2, ramp: 2.3, desc: "2 段 · 约 32 秒 · 熟悉动作" },
  { name: "环校挑战", length: 1200, pace: 9, ramp: 4.6, desc: "8 段 · 约 1 分 48 秒 · 逐段加速" },
  {
    name: "无尽追星",
    length: Infinity,
    pace: 9,
    ramp: 6,
    desc: "单人 · 三次失误结束，挑战最远距离",
    endless: true,
  },
];
const runStages = [
  ["南门大道", 0, 0, 0, null],
  ["月雅湖", 73, 18, -30, 1],
  ["东田径场", 115, 24, -100, 0],
  ["生活区", -42, 32, -189, 2],
  ["体育馆", -108, 34, -110, 1],
  ["樱花大道", -12, 19, -16, 0],
  ["求新楼", 132, 30, -38, 2],
  ["问鼎广场", 0, 0, 0, 1],
];
const boosts = {
  S: ["护盾", "#1adfcb", "挡一次碰撞"],
  M: ["磁铁", "#ff5f87", "全道吸星 7 秒"],
  X: ["双倍", "#ffbc27", "收星翻倍 7 秒"],
  F: ["飞翼", "#9167ff", "飞越障碍 4 秒"],
};
const race = { active: false, phase: "idle", records: [], posts: new T.Group() };
const campusOrigin = new V();
const raceOrigin = () => (race.active ? race.model.root.position : campusOrigin);
function runningSpeed(c, d) {
  return c.pace + c.ramp * Math.min(1, d / (c.endless ? 1350 : c.length));
}
function courseDuration(c) {
  return (c.length * Math.log1p(c.ramp / c.pace)) / c.ramp;
}
// A fixed schedule gives every entrant the same items. Endless patterns use a per-run seed.
function sectionRows(r, n) {
  let seed = (r.seed + 167 * n + 37) % 2147483647 || 1;
  const draw = (k) => Math.floor(((seed = (seed * 48271) % 2147483647) / 2147483647) * k);
  const line = (lane, mark) => [0, 1, 2].map((i) => (i === lane ? mark : ".")).join("");
  const rows = [];
  let path = 1;
  const stage = n + (r.id === 0 ? 0 : 1);
  const intervals = stage < 2 ? 15 : stage < 5 ? 13 : 12;
  const count = Math.floor(126 / intervals) + 1;
  const easy = ["^^^", "vvv", "##*", "^##", "!!!", "#*#", "#v#", "^^^", "*##"];
  const deck = [
    "^^^",
    "vvv",
    "!!!",
    "#*#",
    "*##",
    "##*",
    "^#v",
    "v#^",
    "^v^",
    "v^v",
    "#!#",
    "#v#",
    "^^#",
    "#vv",
    "!#*",
    "*#!",
  ];
  let previous = "";
  for (let i = 0; i < count; i++) {
    const d = 14 + i * intervals;
    let pattern;
    if (n === 0 && i < (r.route.endless ? 2 : easy.length)) pattern = easy[i];
    else {
      do pattern = deck[draw(stage < 2 ? 10 : deck.length)];
      while (pattern === previous);
    }
    previous = pattern;
    const clear = [0, 1, 2].filter((j) => pattern[j] !== "#");
    path = clear.includes(path) && draw(3) ? path : clear[draw(clear.length)];
    // Stars lead into safe lanes, pickups sit between challenges.
    let pickup = "";
    if (i === 0) {
      pickup = "SMXF"[n % 4];
      if (n === 0) path = 1;
    }
    if (i === 3) pickup = "MXFS"[n % 4];
    if (i === 6) pickup = "XFSM"[n % 4];
    if (i === count - 1) pickup = "FSMX"[n % 4];
    const gap = i === 0 ? 14 : intervals;
    if (!pickup) rows.push([d - gap * 0.68, line(path, "*")]);
    rows.push([d - gap * 0.43, line(path, pickup || "*")], [d, pattern]);
  }
  rows.push([145, line(path, "*")]);
  return rows;
}
function stageAt(r, n) {
  const model = r.model;
  r.section = n;
  const index = n % runStages.length;
  const [place, x, y, z, day] = runStages[index];
  model.root.position.set(x, y, z);
  model.bridge.visible = !!y;
  if (dayIndex !== (day ?? r.back.day)) timeOfDay(day ?? r.back.day);
  const last = (n + 1) * sectorLength === r.route.length;
  model.finish.visible = last;
  model.portal.visible = !last;
  for (const old of model.rows) {
    old.group.visible = false;
    old.used = false;
  }
  model.rows = sectionRows(r, n).map(([d, pattern]) => {
    const row = model.getRow(pattern);
    row.center = n * sectorLength + d;
    // Score barriers on contact with the leading edge of the runner.
    row.d = row.center - (/[#^!v]/.test(pattern) ? 1.13 : 0);

    for (const part of row.parts) part.visible = true;
    row.group.position.set(0, 0, startZ - d);
    row.passed = false;
    row.used = true;
    return row;
  });

  r.cursor = 0;
  r.place = place;
  r.flash = n ? 0.38 : 0;
  if (n) r.priority = 0.85;
  if (n) feedback("第 " + (n + 1) + " 段 · " + place, false);
}
function slide() {
  const r = race;
  if (panel.open || r.phase !== "run" || r.flight > 0 || r.slide > 0) return;
  // A late slide lets the player recover before the next obstacle.
  if (dash.bounce && dash.bounce.age < squashTime + dash.bounce.duration * 0.72) return;
  dash.bounce = null;
  if (jumpState.y > 0) jumpState.velocity = -21;
  dash.left = 0;
  dive.left = 0;
  r.slide = 0.83;
  r.spin = 0;
}
function slidePose(a, t) {
  if (!t) return;
  const blend = smooth(clamp(Math.min(t, 0.83 - t) / 0.11, 0, 1));
  const mix = (v, dest) => v + (dest - v) * blend;
  a.pelvis.position.y = mix(a.pelvis.position.y, 0.33);
  a.upper.rotation.x = mix(a.upper.rotation.x, -1.06);
  a.face.rotation.x = mix(a.face.rotation.x, 0.68);
  for (const { hip, knee, ankle, s } of a.legs) {
    hip.rotation.x = mix(hip.rotation.x, s === 1 ? -1.44 : -2.18);
    knee.rotation.x = mix(knee.rotation.x, s === 1 ? 0.22 : 1.75);
    ankle.rotation.x = mix(ankle.rotation.x, 0.52);
  }
  for (const { shoulder, elbow, s } of a.arms) {
    shoulder.rotation.z = mix(shoulder.rotation.z, 0.65 * s);
    shoulder.rotation.x = mix(shoulder.rotation.x, 0.69);
    elbow.rotation.x = mix(elbow.rotation.x, -0.4);
  }
}
function runPose(a, slideTime, spinTime, flight) {
  slidePose(a, slideTime);
  if (a === player && race.shake > 0) {
    const flinch = Math.sin(PI * race.shake);
    a.upper.rotation.x += 0.26 * flinch;
    a.upper.rotation.z += 0.15 * flinch;
    a.face.rotation.x -= 0.22 * flinch;
    for (const arm of a.arms) arm.shoulder.rotation.z += arm.s * 0.57 * flinch;
  }
  if (spinTime > 0) a.g.rotation.y += tau * smooth(1 - spinTime / 0.52);
  if (flight) {
    a.upper.rotation.x = 0.48;
    for (const { shoulder, elbow, s } of a.arms) {
      shoulder.rotation.z = 1.44 * s;
      shoulder.rotation.x = 0.06;
      elbow.rotation.x = -0.16;
    }
  }
}

function bestTime(id) {
  try {
    return Number(localStorage.getItem("hdu.run.v4." + id)) || race.records[id] || 0;
  } catch {
    return race.records[id] || 0;
  }
}
function raceMenu() {
  if (rooms.active()) return rooms.lobby();
  if (!ready || race.active) return;
  modal(
    "校园跑酷",
    `<div class="runMenu"><div class="courseList">
  ${courses.map((c, i) => `<button class="route" data-race="${i}"><span><strong>${c.name}</strong> · ${c.endless ? "∞" : c.length + " 米"}<small>${c.desc}${bestTime(i) ? "　最佳 " + (c.endless ? bestTime(i) + " m" : bestTime(i).toFixed(2) + " s") : ""}</small></span>${icon("arrow")}</button>`).join("")}
  </div><div class="runRules"><b>橙栏跳跃</b><b>蓝墙换道</b><b>紫门滑铲</b><b>红栏双跳</b></div>
  <p>手机上下左右滑动或点按。电脑用方向键，连按两次空格二段跳，按 S 快速落地滑铲。</p>
  <div class="boostGuide">${Object.values(boosts)
    .map(([title, color, info]) => `<span><b style="border-color:${color}">${title}</b>${info}</span>`)
    .join("")}</div>
  <small>按 J 飞扑，按 F 滚动，滑铲可收招。按实际用时计分，每颗星减 0.2 秒，撞障碍加 2 秒。</small></div>`,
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
    race.back = { pos: point.clone(), yaw, pitch, third, air, heading, fov, day: dayIndex };
    if (!air) race.back.pos.y = eyeHeight;
  } else race.model.root.visible = false;
  const route = courses[id];
  const model = (race.model ??= buildTrack());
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
    debris: 0,
    shake: 0,
    combo: 0,
    longest: 0,

    priority: 0,
    flash: 0,
    slide: 0,
    underGate: 0,
    spin: 0,
    extra: false,
    shield: false,
    magnet: 0,
    double: 0,
    flight: 0,
    grace: 0,
    speed: route.pace,
    seed: route.endless ? Math.floor(Math.random() * 1e9) : 4507 + id * 53,
  });
  model.root.visible = true;
  stageAt(race, 0);
  model.spark.visible = false;
  race.posts.visible = false;
  light.shadow.needsUpdate = true;
  stopMoving();
  groundPlayer();
  clearDash(true);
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
  if (dayIndex !== back.day) timeOfDay(back.day);
  point.copy(back.pos);
  ({ yaw, pitch, third, heading, fov } = back);
  stopMoving();
  groundPlayer();
  clearDash(true);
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
    final = r.route.endless ? Math.floor(r.dist) : +(r.time + r.hits * 2 - r.stars * 0.2).toFixed(2);
  r.phase = "end";
  if (r.match) {
    rooms.finish();
    return;
  }
  const record = !best || (r.route.endless ? final > best : final < best);
  if (record) {
    r.records[r.id] = final;
    try {
      localStorage.setItem("hdu.run.v4." + r.id, String(final));
    } catch {}
  }
  raceDialog(
    r.route.name + " · " + (r.route.endless ? "挑战结束" : "完赛"),
    `<div class="result"><strong>${r.route.endless ? final : final.toFixed(2)}</strong> ${r.route.endless ? "米" : "秒"}<br>${record ? "本机新纪录" : "本机最佳 " + (r.route.endless ? best + " 米" : best.toFixed(2) + " 秒")}</div>
    <p>用时 ${r.time.toFixed(2)} 秒 · 最长 ${r.longest} 连星<br>★ ${r.stars} 颗${r.route.endless ? "" : "（减 " + (r.stars * 0.2).toFixed(1) + " 秒）"} · 碰撞 ${r.hits} 次${r.route.endless ? "" : "（加 " + r.hits * 2 + " 秒）"}</p>`,
    [
      ["再跑一次", () => startRace(r.id)],
      [
        "选赛道",
        () => {
          leaveRace();
          raceMenu();
        },
      ],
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
  if (["s", "arrowdown"].includes(k)) slide();
  if (k === "r" && !race.match) startRace(race.id);
  if (["a", "arrowleft"].includes(k)) lane(-1);
  if (["d", "arrowright"].includes(k)) lane(1);
  if ([" ", "w", "arrowup"].includes(k)) leap();
}
function initRun() {
  $("#run").onclick = raceMenu;
  let swipe;
  view.addEventListener("pointerdown", (e) => {
    if (!race.active || race.phase !== "run" || panel.open) return;
    view.setPointerCapture(e.pointerId);
    swipe = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  const gesture = (e) => {
    if (!swipe || swipe.id !== e.pointerId || !race.active || panel.open) return;
    const dx = e.clientX - swipe.x,
      dy = e.clientY - swipe.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 25) return;
    swipe = null;
    if (Math.abs(dx) > Math.abs(dy)) lane(Math.sign(dx));
    else if (dy < 0) leap();
    else slide();
  };
  view.addEventListener("pointermove", gesture);
  view.addEventListener("pointerup", (e) => {
    gesture(e);
    swipe = null;
  });
  view.addEventListener("pointercancel", () => (swipe = null));
  $("#pauseRun").onclick = pauseRace;
  for (const [id, action] of [
    ["jump", leap],
    ["roll", rollDash],
    ["dive", startDive],
    ["lift", rooms.lift],
    ["hop", leap],
    ["slide", slide],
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
  camera.fov = (a < 0.88 ? 71 : 60) + 5 * Math.min(1, dash.left * 4);
  camera.position.set(
    point.x * 0.36 + Math.sin(clock * 64) * r.shake * 0.18,
    3.65 + jumpState.y * 0.51,
    point.z + distance,
  );
  camera.position.add(raceOrigin());
  camera.rotation.set(-0.219, 0, 0);
  player.g.visible = true;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
function feedback(message, hit) {
  const el = $("#runFeedback");
  el.textContent = message;
  el.classList.toggle("crash", hit);
  race.cue = 1.05;
}
function collect(kind) {
  const r = race;
  if (kind === "M") r.magnet = 7;
  if (kind === "X") r.double = 7;
  if (kind === "S") r.shield = true;
  if (kind === "F") {
    dash.bounce = null;
    r.lift = jumpState.y;
    dash.left = 0;
    dive.left = 0;
    r.flight = 4;
    r.slide = r.spin = 0;
    jumpState.velocity = 0;
  }
  feedback(boosts[kind][0] + " · " + boosts[kind][2], false);
  r.priority = 1;
}
// Same clearance test for the local runner and nearby players.
function barrierTouches(block, y, slideTime) {
  return (
    block === "#" ||
    (block === "^" && y < 0.94) ||
    (block === "!" && y < 2.13) ||
    (block === "v" && (slideTime <= 0 || y > 0.1))
  );
}
function passRow(row) {
  const r = race;
  row.passed = true;
  r.cursor++;
  const x = point.x / laneWidth,
    index = Math.round(x) + 1;
  const kind = row.pattern[index];
  const aligned = Math.abs(x - index + 1) < 0.4;
  const contact = [...row.pattern].some(
    (block, i) => Math.abs(x - i + 1) < 0.61 && barrierTouches(block, jumpState.y, r.slide),
  );
  if (kind === "v" && r.slide && jumpState.y < 0.1) {
    r.underGate = row.center + 1.52;
    r.slide = clamp(r.slide, 0.12 + (r.underGate - r.dist) / r.speed, 0.71);
  }
  if (contact) {
    for (const part of row.parts) {
      if (Math.abs(point.x - part.userData.lane) < 2.16) part.visible = false;
    }

    r.model.impact.position.set(point.x, 1, row.group.position.z);
    r.debris = 0.39;
  }
  if (contact && !r.flight && !r.grace) {
    r.priority = 0;
    if (r.shield) {
      r.shield = false;
      feedback("护盾挡住了碰撞", false);
    } else {
      dash.left = 0;
      dive.left = 0;
      r.hits++;
      r.combo = 0;
      r.shake = 1;
      feedback(r.route.endless ? "碰撞 · 剩 " + (3 - r.hits) + " 次机会" : "碰撞  +2 秒", true);
    }
    r.priority = 0.55;
    return;
  }
  if (/[SMXF]/.test(row.pattern)) {
    if (aligned && boosts[kind]) collect(kind);
    else return;
  } else if (r.flight || r.magnet || (aligned && "*^!v".includes(kind))) {
    const amount = r.double ? 2 : 1;
    r.stars += amount;
    r.combo++;
    r.longest = Math.max(r.combo, r.longest);
    if (r.priority <= 0)
      feedback(
        (r.combo > 1 ? r.combo + " 连星  " : "") +
          (r.route.endless ? "★ +" + amount : "−" + (amount * 0.2).toFixed(1) + " 秒"),
        false,
      );
  } else {
    r.combo = 0;
    return;
  }
  r.model.spark.position.set(point.x, 1 + jumpState.y, point.z);
  r.burst = 0.44;
}
function raceHUD() {
  const r = race,
    endless = r.route.endless;
  $("#runTime").textContent = r.time.toFixed(1) + " s";
  $("#runDist").textContent =
    r.place + " · " + Math.floor(r.dist) + (endless ? "" : " / " + r.route.length) + " m";
  $("#runStars").textContent = "★ " + r.stars;
  $("#runHits").textContent = endless ? "♥".repeat(Math.max(0, 3 - r.hits)) : "碰撞 " + r.hits;
  $("#runFill").style.transform =
    "scaleX(" + (endless ? (r.dist % 150) / 150 : r.dist / r.route.length) + ")";
  const next = r.model.rows.find((row) => !row.passed && /[#^!v]/.test(row.pattern));
  let tip = "";
  if (r.phase === "count") tip = Math.ceil(r.count);
  else if (next && !r.flight) {
    const gap = (next.d - r.dist) / r.speed;
    const kind = next.pattern[r.target + 1];
    if (kind === "#" && gap < 1.13)
      tip = next.pattern.search(/[^#]/) < r.target + 1 ? "← 向左换道" : "向右换道 →";
    else if (kind === "^" && gap < 0.69 && !jumpState.y) tip = "↑ 跳跃";
    else if (kind === "!" && gap < 0.93 && !r.extra) tip = jumpState.y ? "↑ 再跳一次" : "↑ ↑ 二段跳";
    else if (kind === "v" && gap < 0.7 && !r.slide) tip = "↓ 滑铲";
  }
  $("#runTip").textContent = tip;
  $("#runTip").classList.toggle("count", r.phase === "count");
  $("#warp").style.opacity = r.flash / 0.38;
  const active = [
    r.shield ? "护盾" : null,
    r.magnet ? "磁铁 " + Math.ceil(r.magnet) + "s" : null,
    r.double ? "双倍 " + Math.ceil(r.double) + "s" : null,
    r.flight ? "飞翼 " + Math.ceil(r.flight) + "s" : null,
  ].filter(Boolean);
  $("#powerBar").textContent = active.join("　");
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
    dt = clamp(elapsed - r.time, 0, courseDuration(r.route) + 1);
  }
  const elapsed = dt;
  if (r.phase === "count") {
    r.count -= dt;
    if (r.count <= 0) r.phase = "run";
    raceHUD();
    return;
  }
  // Substep at obstacles and gates, even if a phone briefly stops rendering.
  const lost = () => r.route.endless && r.hits >= 3;
  while (dt > 0 && r.dist < r.route.length && !lost()) {
    const next = r.model.rows[r.cursor];
    const stop = next?.d ?? (r.section + 1) * sectorLength;
    r.speed = runningSpeed(r.route, r.dist) * (dash.left ? 1.52 : dive.left ? 1.4 : 1);
    const step = Math.min(dt, 1 / 120, (stop - r.dist) / r.speed);
    dt -= step;
    r.time += step;
    dashTick(step);
    if (dash.bounce) {
      const bounce = dash.bounce;
      const [dx] = bounceMotion(step);
      const edge = laneWidth + 0.76;
      point.x = clamp(point.x + dx, -edge, edge);
      if (Math.abs(point.x) >= edge) bounce.x *= -0.52;
    } else if (r.dist >= r.underGate) {
      point.x += clamp(laneWidth * r.target - point.x, -step * 15, step * 15);
    }
    r.dist += step * r.speed;
    point.z = startZ - (r.dist - r.section * sectorLength);
    for (const k of ["slide", "spin", "magnet", "double", "priority", "flash", "grace"])
      r[k] = Math.max(0, r[k] - step);
    if (r.flight) {
      r.flight = Math.max(0, r.flight - step);
      const h = smooth(Math.min(1, (4 - r.flight) / 0.36, r.flight / 0.38));
      jumpState.y = (r.flight > 3.64 ? r.lift * (1 - h) : 0) + h * (3.6 + 0.12 * Math.sin(r.time * 6));
      if (!r.flight) r.grace = 0.68;
      jumpState.velocity = 0;
      point.y = eyeHeight + jumpState.y;
    } else airborne(step);
    if (jumpState.y === 0 && !jumpState.velocity) r.extra = false;
    if (stop - r.dist < 1e-7) {
      r.dist = stop;
      if (next) passRow(next);
      else if (stop < r.route.length) {
        stageAt(r, r.section + 1);
        point.z = startZ;
      }
    }
  }
  r.shake = Math.max(0, r.shake - elapsed * 3);
  animateTrack(r, elapsed);
  raceHUD();
  if (lost() || r.dist >= r.route.length) finishRace();
}

function buildTrack() {
  const root = new T.Group(),
    rows = [],
    spark = new T.Group();
  const blue = "#1466ed",
    navy = "#19367a",
    orange = "#ff5428",
    ice = "#f6fcff",
    gold = "#ffd333";
  // Floating boardwalk above the campus. The lap gate masks the jump between rooftops.
  const bridge = new T.Group(),
    portal = new T.Group(),
    finishSign = new T.Group();
  root.add(bridge, portal, finishSign);
  for (let j = -4; j < 61; j++) {
    const z = startZ - 2.5 * j;
    box(0, -0.17, z, 11.2, 0.48, 2.499, j % 2 ? "#536aa1" : "#607aad");
    box(0, 0.078, z + 1.23, 10.3, 0.009, 0.048, "#92accc");
    for (const s of [-1, 1]) {
      box(s * 5.64, 0.3, z, 0.21, 0.6, 2.51, navy);
      put("glow", s * 5.64, 0.62, z, 0.2, 0.075, 2.51, "#57efff");
      if (j % 4 === 0) {
        box(6.24 * s, 1.32, z, 0.22, 2.64, 0.24, navy);
        put("glow", 6.24 * s, 2.22, z, 0.26, 0.84, 0.28, "#ffe988");
        bar(new V(s * 5.76, 0.08, z), new V(s * 6.24, 1.44, z), 0.13, blue);
      }
      if (j % 8 === 0) {
        for (let k = 0; k < 3; k++) {
          const a = z + k * 0.7;
          bar(new V(4.9 * s, 0.091, a + 0.29), new V(4.57 * s, 0.091, a), 0.046, "#65ffff");
          bar(new V(4.26 * s, 0.091, a + 0.29), new V(4.57 * s, 0.091, a), 0.046, "#65ffff");
        }
      }
    }
  }
  flush(bridge);
  const finish = startZ - sectorLength;
  for (let j = 0; j < 3; j++) {
    const z = finish + j * 1.6;
    for (const s of [-1, 1]) {
      box(5.46 * s, 3, z, 0.45, 6, 0.5, navy);
      put("glow", 5.22 * s, 3, z, 0.074, 6, 0.5, j === 1 ? "#fff2ad" : "#47f6ff");
      bar(new V(s * 5.4, 4.26, z), new V(s * 3.6, 6, z), 0.4, blue);
    }
    box(0, 6, z, 11.4, 0.53, 0.51, blue);
    put("glow", 0, 5.75, z, 10.8, 0.066, 0.54, "#7cffff");
  }
  for (let i = 0; i < 6; i++) {
    const z = finish + 1 + i * 1.1;
    for (const s of [-1, 1]) bar(new V(s * 1.22, 0.12, z + 0.42), new V(0, 0.12, z), 0.07, "#90ffff");
  }
  flush(portal);
  portal.scale.y = 1.24;
  const veil = new T.Mesh(
    new T.PlaneGeometry(10.42, 5.66),
    new T.MeshBasicMaterial({
      map: canvasTex(512, 320, (g, w, h) => {
        const grad = g.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, "#2456f5");
        grad.addColorStop(0.62, "#69eaff");
        grad.addColorStop(1, "#e6fcff");
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);
        g.fillStyle = "white";
        g.textAlign = "center";
        g.font = "italic 900 41px Arial";
        g.fillText("HDU  /  NEXT", 256, 100);
        g.font = "bold 48px Arial";
        g.fillText("»  »  »", 256, 176);
      }),
      transparent: true,
      opacity: 0.91,
    }),
  );
  veil.position.set(0, 2.91, finish);
  portal.add(veil);
  box(0, -0.18, finish - 5, 11.2, 0.49, 10.1, navy);
  flush(bridge);

  // Tape and dashed lane lines lie just above the stone paving.
  for (const s of [-1, 1]) {
    box(s * 5.17, 0.087, startZ - sectorLength / 2, 0.23, 0.013, sectorLength + 7, blue);
    box(s * 5.36, 0.087, startZ - sectorLength / 2, 0.064, 0.013, sectorLength + 7, ice);
    for (let d = -3; d < sectorLength; d += 3) {
      box(s * laneWidth * 0.5, 0.086, startZ - d, 0.092, 0.012, 1.75, ice);
      if (d % 9 === 0) {
        const x = s * 5.6,
          z = startZ - d;
        cyl(x, 0.16, z, 0.45, 0.17, 0.45, navy);
        cyl(x, 0.48, z, 0.18, 0.63, 0.18, blue);
        put("glow", x, 0.73, z, 0.19, 0.14, 0.19, "#73edff");
      }
    }
  }
  flush(root);
  for (const s of [-1, 1]) {
    const x = s * 5.54;
    box(x, 2.71, finish, 0.74, 5.42, 0.85, blue);
    box(x, 0.57, finish, 1.1, 1.14, 1.14, navy);
    for (let k = 0; k < 3; k++) box(x, 1.38 + 0.3 * k, finish, 0.79, 0.15, 0.9, ice);
    bar(new V(x, 3.3, finish), new V(x * 0.67, 5.15, finish), 0.32, blue);
  }
  box(0, 5.44, finish, 12.3, 1.44, 1.04, navy);
  box(0, 6.2, finish, 12.41, 0.14, 1.12, blue);
  box(0, 4.68, finish, 11.1, 0.1, 0.98, gold);
  flush(finishSign);
  for (let i = 0; i < 30; i++)
    for (let j = 0; j < 3; j++)
      box((i - 14.5) * 0.34, 0.093, finish + j * 0.34, 0.34, 0.013, 0.34, (i + j) % 2 ? ice : navy);
  flush(root);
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
  finishSign.add(sign);
  finishSign.scale.y = 1.46;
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
  const icons = {};
  for (const [k, [name, color]] of Object.entries(boosts)) {
    const tex = canvasTex(256, 256, (g, w, h) => {
      g.translate(128, 128);
      g.fillStyle = "#102752";
      g.strokeStyle = color;
      g.lineWidth = 14;
      g.beginPath();
      g.arc(0, 0, 110, 0, tau);
      g.fill();
      g.stroke();
      g.fillStyle = g.strokeStyle = "white";
      g.lineWidth = 20;
      g.lineJoin = g.lineCap = "round";
      if (k === "S") {
        g.beginPath();
        g.moveTo(0, -82);
        g.lineTo(45, -66);
        g.quadraticCurveTo(47, -9, 0, 11);
        g.quadraticCurveTo(-47, -9, -45, -66);
        g.closePath();
        g.fill();
        g.fillStyle = color;
        g.beginPath();
        g.moveTo(0, -65);
        g.lineTo(30, -55);
        g.lineTo(0, -6);
        g.fill();
      } else if (k === "M") {
        g.beginPath();
        g.moveTo(-36, -66);
        g.lineTo(-36, -37);
        g.arc(0, -37, 36, PI, 0, true);
        g.lineTo(36, -66);
        g.stroke();
        g.fillStyle = color;
        for (const x of [-36, 36]) g.fillRect(x - 11, -81, 22, 23);
      } else if (k === "X") {
        g.font = "italic 900 87px Arial";
        g.textAlign = "center";
        g.fillText("×2", -4, -5);
      } else
        for (const s of [-1, 1]) {
          g.save();
          g.scale(s, 1);
          for (let i = 0; i < 3; i++) {
            g.beginPath();
            g.moveTo(8, -41 + i * 21);
            g.lineTo(78 - 14 * i, -78 + i * 25);
            g.lineTo(56 - i * 12, -50 + i * 25);
            g.lineTo(8, -22 + i * 21);
            g.fill();
          }
          g.restore();
        }
      g.fillStyle = "white";
      g.font = "bold 45px sans-serif";
      g.textAlign = "center";
      g.fillText(name, 0, 68);
    });
    icons[k] = new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  }
  const fx = new T.Group(),
    wings = new T.Group();
  const shield = new T.Mesh(
    new T.SphereGeometry(1.26, 24, 16),
    new T.MeshBasicMaterial({ color: "#1af6dc", transparent: true, opacity: 0.21, depthWrite: false }),
  );
  const rim = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: "#77ffed" }));
  rim.scale.setScalar(2.4);
  shield.add(rim);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = s * (1.88 - j * 0.31);
      bar(
        new V(s * 0.17, 0.22, -0.25 + j * 0.18),
        new V(x, 0.86 - j * 0.37, 0.52 + j * 0.29),
        0.23,
        j === 1 ? "#ecffff" : "#5f83ff",
      );
      bar(
        new V(x, 0.86 - j * 0.37, 0.52 + j * 0.29),
        new V(x, 1.05 - j * 0.37, 0.99 + j * 0.29),
        0.12,
        "#4bfff8",
      );
    }
  }
  flush(wings);
  fx.add(shield, wings);
  root.add(fx);
  const pool = new Map();
  function getRow(pattern) {
    if (!pool.has(pattern)) pool.set(pattern, []);
    const list = pool.get(pattern);
    const free = list.find((row) => !row.used);
    if (free) return free;
    const group = new T.Group(),
      stars = [],
      items = [];
    root.add(group);
    const row = { group, pattern, stars, items, parts: [] };
    list.push(row);

    [...pattern].forEach((kind, i) => {
      const x = (i - 1) * laneWidth;
      if (kind === ".") return;
      if (boosts[kind]) {
        const item = new T.Sprite(icons[kind]);
        item.scale.setScalar(1.85);
        item.position.set(x, 1.39, 0);
        group.add(item);
        items.push(item);
        cyl(x, 0.15, 0, 1.26, 0.12, 1.26, boosts[kind][1]);
      } else if (kind === "#") {
        box(x, 1.32, 0, 3.27, 2.52, 0.66, navy);
        box(x, 1.32, 0.31, 3.11, 2.31, 0.12, blue);
        box(x, 2.59, 0, 3.27, 0.12, 0.71, "#66ecff");
        const dir = Math.sign(pattern.search(/[^#]/) - i);
        for (const s of [-1, 1]) {
          const u = x + s * 0.42;
          for (const y of [-1, 1])
            bar(
              new V(u - dir * 0.29, 1.34 + y * 0.55, 0.398),
              new V(u + dir * 0.29, 1.34, 0.398),
              0.174,
              ice,
            );
          box(x + s * 1.27, 0.22, 0, 0.42, 0.35, 1, navy);
        }
      } else {
        const star = new T.Mesh(starGeo, starMat),
          ring = new T.Mesh(ringGeo, ringMat),
          halo = new T.Sprite(glowMat);
        star.position.set(x, kind === "!" ? 3.05 : kind === "v" ? 0.65 : kind === "^" ? 2.13 : 1.04, 0);
        halo.scale.set(1.95, 1.95, 1);
        ring.add(halo);
        ring.position.copy(star.position);
        group.add(star, ring);
        stars.push({ star, ring, y: star.position.y });
        if (kind === "v" || kind === "!") {
          const low = kind === "v",
            c = low ? "#9828f2" : "#ee284b",
            y = low ? 2.15 : 1.79;
          for (const side of [-1, 1]) {
            box(x + side * 1.51, y / 2, 0, 0.16, y, 0.34, navy);
            box(x + side * 1.51, 0.19, 0, 0.36, 0.24, 0.73, c);
          }
          box(x, y, 0, 3.21, low ? 1.35 : 0.76, 0.44, c);
          if (!low) box(x, 0.78, 0, 3.12, 1.38, 0.26, "#a5273e");
          for (const dx of [-0.84, 0, 0.84]) {
            for (const side of [-1, 1]) {
              for (const yy of [-0.155, 0.155]) {
                const up = low ? -1 : 1;
                bar(
                  new V(x + dx + side * 0.29, y + yy - 0.107 * up, 0.25),
                  new V(x + dx, y + yy + 0.107 * up, 0.25),
                  0.096,
                  ice,
                );
              }
            }
          }
          put("glow", x, y + (low ? -0.66 : 0.38), 0, 3.22, 0.075, 0.47, low ? "#ffaeff" : "#ffbc50");
        } else if (kind === "^") {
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
      const cell = new T.Group();
      cell.userData.lane = x;
      cell.userData.kind = kind;
      row.parts.push(cell);
      group.add(cell);
      flush(cell);
      const sh = new T.Mesh(geo.shadow, shadeMat);
      sh.position.set(x, 0.106, 0);
      sh.scale.set(kind === "*" ? 1.45 : 4, 1, kind === "#" ? 2.4 : 1.21);
      cell.add(sh);
    });

    group.traverse((o) => (o.castShadow = false));
    return row;
  }
  for (let i = 0; i < 16; i++) {
    const p = new T.Mesh(geo.b, i % 2 ? ringMat : starMat);
    spark.add(p);
  }
  const impact = new T.Group();
  const chips = new T.InstancedMesh(geo.b, glow, 18);
  chips.frustumCulled = false;
  for (let i = 0; i < 18; i++) chips.setColorAt(i, col(["#ffb643", "#fffad7", "#51deff"][i % 3]));
  impact.add(chips);
  root.add(spark, impact);
  root.traverse((o) => (o.castShadow = false));
  world.add(root);
  return { root, rows, spark, impact, chips, fx, wings, shield, portal, bridge, finish: finishSign, getRow };
}
function animateTrack(r, dt) {
  r.cue -= dt;
  if (r.cue <= 0) $("#runFeedback").textContent = "";
  for (const row of r.model.rows) {
    const behind = r.dist - row.center;
    row.group.visible = behind > -68 && behind < 3;
    // Leave the overhead bar in place until the whole backpack clears it.
    row.group.position.y = 0;
    if (row.passed && row.group.visible) {
      for (const part of row.parts) {
        const { kind, lane } = part.userData;
        if (
          behind > 1.58 ||
          (kind === "v" && behind > 0.25) ||
          (Math.abs(point.x - lane) < 2.23 &&
            (barrierTouches(kind, jumpState.y, r.slide) ||
              (kind === "v" && Math.abs(point.x - lane) > 0.99) ||
              (kind === "v" && r.slide > 0.762)))
        )
          part.visible = false;
      }
    }
    if (!row.group.visible) continue;
    for (const item of row.items) {
      item.visible = !row.passed;
      item.position.y = 1.38 + 0.16 * Math.sin(clock * 4 + row.d);
    }
    for (const { star, ring, y } of row.stars) {
      const pull = r.magnet || r.flight ? smooth(clamp(1 + behind / 6, 0, 1)) : 0;
      star.userData.baseX ??= star.position.x;
      const x = star.userData.baseX;
      star.position.x = ring.position.x = x + (point.x - x) * pull;
      star.visible = ring.visible = !row.passed;
      star.rotation.y = 0.72 * Math.sin(4 * clock + row.d);
      star.position.y = ring.position.y =
        y + (1 + jumpState.y - y) * pull + 0.11 * Math.sin(3 * clock + row.d);
    }
  }
  const { spark, fx, wings, shield, impact, chips } = r.model;
  // Retract the wing tips before traversing the portal braces.
  wings.scale.x = 0.57 + 0.43 * smooth(clamp((point.z - (startZ - sectorLength) - 4) / 5, 0, 1));
  r.debris -= dt;
  impact.visible = r.debris > 0;
  if (impact.visible) {
    const t = 1 - r.debris / 0.39;
    for (let i = 0; i < 18; i++) {
      const a = (tau * i) / 18;
      dummy.position.set(
        Math.cos(a) * (0.53 + t * 2.1),
        Math.sin(a) * (0.6 + t) + t * (1.7 - 2 * t),
        -t * (2 + (i % 4)),
      );
      dummy.rotation.set(a, t * 9, a + t * 5);
      dummy.scale.setScalar((1 - t) * 0.19);
      dummy.updateMatrix();
      chips.setMatrixAt(i, dummy.matrix);
    }
    chips.instanceMatrix.needsUpdate = true;
  }
  fx.position.set(point.x, 1.1 + jumpState.y, point.z);
  wings.visible = !!r.flight;
  wings.rotation.x = 0.13 * Math.sin(clock * 11);
  shield.visible = !!(r.shield || r.grace);
  shield.scale.setScalar(r.slide ? 0.59 : 0.88);
  shield.position.y = r.slide ? -0.33 : 0.08;
  shield.material.opacity = 0.15 + 0.04 * Math.sin(clock * 7);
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
