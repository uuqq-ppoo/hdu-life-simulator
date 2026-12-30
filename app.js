"use strict";
const $ = (s) => document.querySelector(s),
  view = $("#view"),
  panel = $("#panel"),
  audio = $("#music");
const paths = {
  group:
    "M15 20v-1a6 6 0 0 0-12 0v1M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7-7a3.5 3.5 0 1 1 0 7m1.5 2.5a6 6 0 0 1 4 5.5v1",
  shirt: "M8 3a4 4 0 0 0 8 0l6 3-2 6-3-1v10H7V11l-3 1-2-6z",
  spin: "M3 10a9 9 0 0 1 16-4l2 3M21 4v5h-5M21 14a9 9 0 0 1-16 4l-2-3M3 20v-5h5",
  dice: "M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM8 8h.1M16 8h.1M8 16h.1M16 16h.1M12 12h.1",
  sprint:
    "M16 5a1.75 1.75 0 1 1 0-3.5A1.75 1.75 0 0 1 16 5ZM3 11l4-4 5 .5 4 4.5h5m-8-4-4 6 6 2 2 6M10 13l-4 6H2",
  up: "M12 19V4m-7 7 7-7 7 7M5 22h14",
  pause: "M9 6v12m6-12v12",
  eye: "M2 12Q12 -2 22 12Q12 26 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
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
  gym: "M2 10v4m3-7v10m3-8v6m0-3h8m0-3v6m3-8v10m3-7v4",
  shop: "M4 10v11h16V10M2 10l3-7h14l3 7q-2 5-5 0-2 5-5 0-2 5-5 0-3 5-5 0m7 11v-6h6v6",
  food: "M4 3v6q0 3 3 3t3-3V3M7 3v18M19 21V3c-4 2-5 7-5 11h5",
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
  unlock();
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
    "<h3>在校园里走走</h3><p>拖动画面转动视角，点地面向前走。电脑用 WASD 或方向键移动，按 R 切换走路和跑步，也可以按住 Shift 临时跑。手机用左下角摇杆，轻推慢走。点「走路」或「跑步」切换，重新打开会记住上次的选择。按空格或点「跳」，向前移动就能跳过南门栏桩。按 J 或点「飞扑」向前扑出，跳起后也能接飞扑。按 F 或点「滚动」冲刺，方向键或摇杆可以转弯。滚动持续 3 秒，再按一次可刹车。每 4 秒可发动一次。撞墙会反弹，和同学对撞会一起弹飞。</p><h3>换装</h3><p>按 C 或点左上角「换装」，选套装或自由搭配。拖动人物转身，保存后漫游和跑酷都会穿上新搭配。</p><h3>校园跑酷</h3><p>按 P 选赛道，A / D 换道，空格跳栏。按 R 重跑，Esc 暂停。</p><h3>换个角度</h3><p>点底部按钮或按 V 切换第一、第三人称。第三人称可以绕着自己看，用滚轮或双指调整距离。按 Q、E 左右转，按 L 用鼠标自由环顾，Esc 释放鼠标。点“俯瞰”升到空中。点击地标可以直达，点指南针朝北，小房子带你回南门。</p><h3>扫码联机</h3><p>点「联机」建房，让同学扫码加入。点同学旁的「集合」到他身边。漫游时靠近同学按 G 举起，转动镜头瞄准，再按 G 扔出。被举起时按空格或点「挣脱」。参赛同学点「准备参赛」，房主选好赛道后点「一起开跑」。联机时不能暂停。</p><h3>分享给同学</h3><p>点击左上方的校区名显示二维码。拍照会保存一张不带按钮的风景图。</p><small>本作品为杭电回访母校活动创作。校园经艺术化建模，建筑比例与道路位置有所调整，仅供游览。</small>",
  );
$("#help").onclick = intro;
$("#closetButton").onclick = wardrobe.open;
$("#share").onclick = () =>
  rooms.active()
    ? rooms.lobby()
    : modal(
        "杭电 · 下沙校区",
        '<div class="share"><img src="play.svg" alt="校园漫游二维码"><p>扫码打开单人漫游。想和同学一起玩，请先创建联机房间。</p><a href="https://uuqq-ppoo.github.io/hdu-life-simulator/#campus" target="_blank" rel="noopener">打开在线版 ↗</a><button class="roomPrimary" id="shareRoom">扫码联机</button></div>',
      );
panel.addEventListener("click", (e) => {
  if (e.target.id === "shareRoom") rooms.show();
});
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
const entranceYaw = () =>
  innerWidth < innerHeight ? 0.395 : innerWidth / innerHeight < 1.52 ? 0.143 : 0.184;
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
  pitch = 0.047,
  fov = 52,
  clock = 0,
  head = 0;
const eyeHeight = 1.64;
let third = true,
  followDistance = 5.15,
  armLength = 5.15,
  heading = PI - entranceYaw();
const sideAxis = new V(),
  boom = new V(),
  pivot = new V(),
  backRay = new T.Ray(),
  hit = new V();
// Build a small spatial index once, after the campus is baked and before
// animated people and minigame props are added. Thin rails and posts count too.
const walkCells = new Map();
function indexCampus() {
  const boxes = walls.slice();
  const m = new T.Matrix4(),
    bounds = new T.Box3(),
    center = new V(),
    size = new V();
  for (const group of world.children) {
    group.traverse((o) => {
      if (!o.isInstancedMesh || ![geo.b, geo.c, geo.disk].includes(o.geometry) || o.material === glow) return;
      const geometry = o.geometry;
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m);
        bounds.copy(geometry.boundingBox).applyMatrix4(m);
        if (bounds.min.y > 2.24 || bounds.max.y < 0.295) continue;
        bounds.getSize(size);
        bounds.getCenter(center);
        if (size.y < 0.1 || Math.max(size.x, size.z) > 45 || Math.min(size.x, size.z) < 0.055) continue;
        if (Math.abs(center.x) > 160 || Math.abs(center.z) > 205) continue;
        if (
          walls.some(
            (b) =>
              Math.abs(center.x - b.x) + size.x * 0.5 <= b.w * 0.5 &&
              Math.abs(center.z - b.z) + size.z * 0.5 <= b.d * 0.5,
          )
        )
          continue;
        boxes.push({ x: center.x, z: center.z, w: size.x, d: size.z, h: bounds.max.y, low: bounds.min.y });
      }
    });
  }
  for (const b of boxes) {
    const pad = b.w < 0.55 && b.d < 0.55 ? 0.765 : 0.79;
    const x1 = b.x - b.w / 2 - pad,
      z1 = b.z - b.d / 2 - pad,
      x2 = b.x + b.w / 2 + pad,
      z2 = b.z + b.d / 2 + pad;
    // Low rails and bollards support landings. Buildings and tall walls remain solid.
    const cell = { x1, x2, z1, z2, top: b.h <= 1.85 ? b.h : Infinity };
    for (let x = Math.floor(x1 / 8); x <= Math.floor(x2 / 8); x++)
      for (let z = Math.floor(z1 / 8); z <= Math.floor(z2 / 8); z++) {
        const key = x * 100 + z;
        if (!walkCells.has(key)) walkCells.set(key, []);
        walkCells.get(key).push(cell);
      }
  }
  return boxes;
}

let cameraWalls = [];
function prepareCamera(campusBounds) {
  cameraWalls = campusBounds.map(
    (b) =>
      new T.Box3(
        new V(b.x - b.w / 2 - 0.36, (b.low ?? 0) - 0.2, b.z - b.d / 2 - 0.36),
        new V(b.x + b.w / 2 + 0.36, b.h + 0.35, b.z + b.d / 2 + 0.36),
      ),
  );
  for (const [x, z, h] of trees) {
    const r = h * 0.334;
    cameraWalls.push(new T.Box3(new V(x - r, h * 0.438, z - r), new V(x + r, h * 1.02, z + r)));
  }
}
function updateCamera(dt) {
  if (race.active) return raceCamera();
  const job = rooms.role();
  const stacked = !!job;
  const orbit = (third || stacked) && !air;
  const bounce = dash.bounce;
  const pull = bounce ? Math.sin((PI * bounce.age) / (squashTime + bounce.duration + bounce.hop)) : 0;
  const horizontal = innerWidth >= innerHeight;
  camera.fov =
    (orbit
      ? horizontal
        ? clamp(92 - 22 * camera.aspect, 55, 70)
        : 74
      : clamp(fov + (horizontal ? 0 : 24), 28, 96)) +
    (!air ? gait.blend * player.weight * 4 + Math.min(1, dash.left * 4) * 5 : 0);
  camera.rotation.set(pitch, -yaw, 0, "YXZ");
  camera.position.copy(point);
  camera.position.y += head;
  player.g.visible = false;
  if (orbit) {
    const targetY = stacked ? 1.95 - jumpState.y : 1.26 - 0.32 * jumpState.y;
    pivot.set(point.x, point.y - eyeHeight + targetY, point.z);
    // Place the orbit on a sphere around the upper torso. For steep upward views,
    // move the eye in towards the player before the camera can hit the ground.
    boom.set(0, 0, 1).applyQuaternion(camera.quaternion);
    // The shoulder offset keeps the path in front of the player visible.
    const side = stacked
      ? job === "base"
        ? Math.min(0.32, camera.aspect * 0.45)
        : 0.14
      : Math.min(0.229, camera.aspect * 0.308) * clamp((followDistance - 2.55) / 2, 0, 1);
    sideAxis.set(Math.cos(yaw), 0, Math.sin(yaw));
    boom.addScaledVector(sideAxis, side).normalize();
    let range = Math.min(
      stacked
        ? Math.max(job === "base" && !horizontal ? 8.4 : 6.6, followDistance)
        : followDistance + 1.75 * pull,
      boom.y < 0 ? (pivot.y - 0.26) / -boom.y : Infinity,
    );
    backRay.set(pivot, boom);
    for (const bounds of cameraWalls) {
      if (bounds.max.y < 1.55 && boom.y >= -0.12) continue;
      if (bounds.containsPoint(pivot)) continue;
      if (backRay.intersectBox(bounds, hit))
        range = Math.min(range, Math.max(0, hit.distanceTo(pivot) - 0.08));
    }
    armLength = Math.min(range, armLength + (range - armLength) * (1 - Math.exp(-10 * dt)));
    camera.position.copy(pivot).addScaledVector(boom, armLength);
    // At very close range the player would fill the frame. Tuck into eye level
    // for a clear view, then restore the same orbit when there is enough room.
    const blend = smooth(clamp((armLength - 1.3) / 0.95, 0, 1));
    camera.position.lerp(point, 1 - blend);
    player.g.visible = blend > 0.79 && !travel?.arc;
  }
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
function chooseGround(mode) {
  const wasAir = air;
  third = mode;
  syncMode(false);
  if (wasAir) glide(land(point.x, point.z), yaw, -0.035, 0.8);

  if (!third) heading = PI - yaw;
  armLength = followDistance;
}
function changePerspective() {
  chooseGround(air ? third : !third);
}
function rotateView(dx, dy, sensitivity) {
  yaw = shortest(yaw - dx * sensitivity);
  pitch = fitPitch(pitch + dy * sensitivity);
}
function unlock() {
  if (document.pointerLockElement === view) document.exitPointerLock();
}
async function mouseLook() {
  if (document.pointerLockElement === view) {
    unlock();
    return;
  }
  if (!view.requestPointerLock) {
    toast("按住画面拖动即可转动视角");
    return;
  }
  try {
    await view.requestPointerLock();
  } catch {
    toast("按住画面拖动即可转动视角");
  }
}
document.addEventListener("pointerlockchange", () => {
  touch.clear();
  if (document.pointerLockElement === view) toast("移动鼠标环顾，按 Esc 释放鼠标");
});
document.addEventListener("mousemove", (e) => {
  if (race.active || document.pointerLockElement !== view || panel.open) return;
  if (travel) clearGoal();
  rotateView(-e.movementX, -e.movementY, 0.0026);
});
// Offline, a rolling player can practice on passing students. In a room,
// only real players collide so a local pedestrian cannot interrupt a duel.
function bumpWalker(a, dt, strideX, strideZ) {
  const p = a.g.position;
  let b = a.reaction;
  if (!b && (dash.left || dive.left) && !rooms.active() && jumpState.y < 1.1) {
    const dx = p.x - point.x,
      dz = p.z - point.z;
    const distance = Math.hypot(dx, dz);
    if (distance <= 1.6 && distance > 0.001 && dx * strideX + dz * strideZ > 0) {
      const nx = dx / distance,
        nz = dz / distance;
      bumpPlayer(-nx, -nz, 8);
      b = a.reaction = { ...rebound(nx, nz, 17), px: p.x, pz: p.z };
    }
  }
  if (!b) return false;
  const delta = stepRebound(b, dt);
  const elapsed = b.age - squashTime - b.duration - b.hop;
  if (elapsed < 0) {
    const steps = Math.max(1, Math.ceil(delta / 0.14));
    for (let i = 0; i < steps; i++) {
      const x = b.px + (b.x * delta) / steps,
        z = b.pz + (b.z * delta) / steps;
      if (blocked(x, b.pz)) b.x *= -0.62;
      else b.px = x;
      if (blocked(b.px, z)) b.z *= -0.62;
      else b.pz = z;
    }
  } else {
    const gap = Math.hypot(p.x - b.px, p.z - b.pz);
    if (gap < 0.15) {
      a.reaction = null;
      return false;
    }
    const k = Math.min(1, (dt * 4.8) / gap);
    b.px += (p.x - b.px) * k;
    b.pz += (p.z - b.pz) * k;
  }
  p.set(b.px, 0.055 + b.y, b.pz);
  a.shadow.position.y = 0.074 - b.y / a.g.scale.y;
  return elapsed < 0;
}
function moveStudents(dt, strideX, strideZ) {
  const distance = Math.hypot(strideX, strideZ);
  const moving = distance > 0.0001;
  if (race.active)
    heading +=
      shortest(PI - 0.36 * clamp(race.target * laneWidth - point.x, -1, 1) - heading) *
      (1 - Math.exp(-14 * dt));
  else if (rooms.role() === "base") heading = PI - yaw;
  else if (moving && !dash.bounce)
    heading += shortest(Math.atan2(strideX, strideZ) - heading) * (1 - Math.exp(-16 * dt));
  else if (!third) heading = PI - yaw;
  player.g.position.set(point.x, 0.055 + jumpState.y, point.z);
  player.g.rotation.y = heading;
  const pace = Math.min(1, distance / Math.max(0.001, dt * 4.8));
  player.weight += (pace - player.weight) * (1 - Math.exp(-17 * dt));
  const run = race.active ? 1 : gait.blend;
  player.step +=
    Math.min(distance * (1.95 - run * 0.72), dt * (10 + 4 * run)) *
    (jumpState.y > jumpState.floor ? 0.16 : 1);
  pose(player, player.step, player.weight, run);
  athleticPose(player);
  if (race.active) {
    player.g.position.add(raceOrigin());
    runPose(player, race.slide, race.spin, race.flight);
  }
  player.tail.rotation.x = 0.18 * Math.sin(player.step) * player.weight + jumpState.y * 0.23;
  wardrobe.drape(
    player,
    !race.active && !moving && player.weight < 0.09 && !jumpState.y && !jumpState.landing,
  );
  wardrobe.roll(player, dash.left, dash.impact, dash.bounce);
  actionPose(player, dive.left, rooms.role());
  rooms.tossPose(player);
  for (const a of peds) {
    const { g, n, speed, t } = a;
    const pair = n >= 26;
    const period = pair ? 70 : 136;
    const velocity = pair ? 1.16 : speed;
    const phase = (clock * velocity + (pair ? 15 : t * period)) % period;
    const pos = Math.abs(phase - period / 2) - period / 4;
    const forward = phase > period * 0.5;
    if (pair) g.position.set(n === 26 ? -0.41 : 1.35, 0.055, 133.5 + pos + (n === 27 ? 0.35 : 0));
    else if (n < 16) {
      const x = a.a + (a.a < 0 ? -1 : 1) * (n < 8 ? 1.2 : 4.0);
      g.position.set(x, 0.055, pos + (n < 8 ? 65 : -13));
    } else g.position.set(pos * 1.7, 0.055, a.a - 100);
    const angle = n >= 16 && !pair ? (forward ? PI * 0.5 : -PI * 0.5) : forward ? 0 : PI;
    g.rotation.y += shortest(angle - g.rotation.y) * (1 - Math.exp(-12 * dt));
    a.step += dt * velocity * (n >= 16 && !pair ? 6.4 : 4.9);
    pose(a, a.step, 1, 0);
    a.pelvis.position.y += 0.13;
    a.upper.rotation.z -= 0.057 * Math.sin(a.step);
    g.visible =
      Math.hypot(camera.position.x - g.position.x, camera.position.z - g.position.z) > 0.86 ||
      camera.position.y > 2.5;
    if (race.active && Math.abs(g.position.x) < 6 && g.position.z > 12) g.visible = false;
    // Pedestrians step aside instead of walking through a stationary visitor.
    if (!race.active && !air && !travel) {
      if (bumpWalker(a, dt, strideX, strideZ) || ((dash.left || dive.left) && !rooms.active())) continue;
      const dx = g.position.x - point.x,
        dz = g.position.z - point.z;
      const across = n < 16 || pair;
      const lateral = across ? dx : dz,
        along = across ? dz : dx;
      if (Math.abs(lateral) < 1.63 && Math.abs(along) < 2.7) {
        const shift =
          (lateral < 0 ? -1 : 1) *
          (1.63 - Math.abs(lateral)) *
          smooth(clamp((2.7 - Math.abs(along)) / 1.66, 0, 1));
        if (across) g.position.x += shift;
        else g.position.z += shift;
      }
    }
  }
  wardrobe.nearby(peds);
  drawStudents();
  if (race.active && raceOrigin().y) runnerShadow.visible = false;
  else castRunnerShadow();
}

const point = new V(-8, eyeHeight, 160),
  keys = new Set(),
  touch = new Map(),
  stick = { x: 0, y: 0 };
const atmosphere = [
  ["晴昼", "sun", "#3089ed", "#cdeafa", "#d1e6ef", "#fff1d7", "#ffe2c1", 2.48, 1.54, "#199fa8"],
  ["黄昏", "dusk", "#7865ab", "#ffb582", "#ffceaf", "#ffb06a", "#f3bec2", 1.92, 1.18, "#ae8896"],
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
  sky.uniforms.haze.value = [1, 0.35, 0][i];
  artMaterials.trim.emissive.set([0, 0x782011, 0xff3619][i]);
  artMaterials.lining.emissive.set([0, 0x875623, 0xffce79][i]);
  artMaterials.leafy.emissive.set([0x191613, 0x170e09, 0x02020a][i]);
  artMaterials.halos.opacity = [0, 0.41, 0.95][i];
  artMaterials.halos.visible = i !== 0;
  artMaterials.pools.opacity = [0, 0.22, 0.48][i];
  artMaterials.pools.visible = i !== 0;
  world.fog = new T.FogExp2(fog, i === 2 ? 0.0055 : 0.00405);
  ambient.groundColor.set(ground);
  ambient.intensity = power;
  ambient.color.set(i === 0 ? "#e7f3ff" : i === 1 ? "#ffdfeb" : "#b8cdff");
  light.position.set(i === 1 ? 175 : -165, i === 1 ? 66 : 148, 75);
  light.color.set(c);
  light.intensity = sun;
  light.shadow.needsUpdate = true;
  waterUniforms.tint.value.set(water);
  waterUniforms.shine.value = i === 2 ? 0.08 : 1;
  windows.forEach((m, j) => m.emissive.set(i === 2 ? "#ffdeae" : i === 1 && j % 3 ? "#cf9663" : "#000000"));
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
  if (!travel && point.z === 160 && point.x === -8 && [0.395, 0.143, 0.184].includes(yaw)) {
    yaw = entranceYaw();
    heading = PI - yaw;
  }
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, innerWidth < 800 ? 1.42 : 1.65, Math.sqrt(2600000 / innerWidth / innerHeight)),
  );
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
  campusDetails();
  springAvenue();
  flush();
  gatePosts();
  flush(race.posts);
  world.add(race.posts);
  initRun();
  addShades();
  const campusBounds = indexCampus();
  pedestrians();
  initRunnerShadow();
  batchPeople();
  prepareCamera(campusBounds);
  sky = skySetup();
  timeOfDay(dayIndex);
  initLabels();
  ready = true;
  rooms.init();
  animate(performance.now());
  $("#loading").hidden = true;
}
function stopMoving() {
  if (!race.active) clearDash();
  stopStride();
  keys.clear();
  showGait();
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
    } else if (point.y > eyeHeight + 0.01 || blocked(point.x, point.z)) point.copy(land(point.x, point.z));
    travel = null;
  }
}
function fitPitch(v) {
  return clamp(v, -1.54, 1.53);
}
function shortest(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
function syncMode(flag) {
  air = flag;
  $("#jump").hidden = air;
  for (const b of [$("#walk"), $("#third"), $("#fly")]) {
    const selected = b.id === (air ? "fly" : third ? "third" : "walk");
    b.classList.toggle("active", selected);
    b.setAttribute("aria-pressed", String(selected));
  }
}
function glide(to, a, b, time = 1, arc = 0) {
  stopMoving();
  groundPlayer();
  travel = { start: point.clone(), to, angle: yaw, turn: shortest(a - yaw), p: pitch, b, time, t: 0, arc };
  fov = 52;
}
function jump(i) {
  if (panel.open) panel.close();
  const [name, x, y, z, u, v] = landmarks[i];
  syncMode(false);
  if (!i) glide(new V(-8, eyeHeight, 160), entranceYaw(), 0.047, 1.1, 22);
  else {
    const angle =
      i === 3
        ? -0.074
        : Math.min(third ? 0.196 : 0.52, Math.atan2(y * 0.54 - eyeHeight, Math.hypot(x - u, z - v)));
    // Aim at the door, leaving space for the avatar on the left.
    const entrance = landmarks[i][7];
    const gym = landmarks[i][6] === "gym";
    const direction = gym
      ? Math.atan2(x - u - (third ? 1.6 : 0), v - (i === 24 ? -128 : z))
      : landmarks[i][6] === "shop"
        ? Math.atan2(x - u - (third ? 1.65 : 0), v - z - 4)
        : entrance
          ? Math.atan2(x - u - (third ? 2.65 : 0), v - z - 7)
          : Math.atan2(x - u, v - z);
    glide(land(u, v), direction, gym ? (i === 23 ? 0.285 : 0.065) : angle, 1.25, 35);
    fov = 62;
  }
  heading = PI - (travel.angle + travel.turn);
  if (innerWidth < 730) toast(name);
}
function blocked(x, z, feet = 0) {
  return walkHeight(x, z) > feet;
}
function walkHeight(x, z) {
  if (Math.abs(x) > 156 || z > 177 || z < -199) return Infinity;
  if (Math.hypot((x - 73) / 37.7, (z - 102) / 29.8) < 1) return Infinity;
  if (Math.abs(x - 75) < 1.85 && Math.abs(z - 8) < 53 && [-28, 9, 38, 57].every((v) => Math.abs(z - v) > 2.4))
    return Infinity;
  const cells = walkCells.get(Math.floor(x / 8) * 100 + Math.floor(z / 8));
  let height = 0;
  if (cells)
    for (const b of cells) {
      if (x > b.x1 && x < b.x2 && z > b.z1 && z < b.z2) height = Math.max(height, b.top);
    }
  return height;
}
function land(x, z) {
  for (let r = 0; r < 52; r += 1)
    for (let a = 0; a < tau; a += 0.32) {
      const u = x + r * Math.sin(a),
        v = z + r * Math.cos(a);
      if (!blocked(u, v)) return new V(u, eyeHeight, v);
    }
  return new V(0, eyeHeight, 140);
}
function toggleAir(on) {
  if (air === on && !travel) return;
  syncMode(on);
  if (on) glide(new V(clamp(point.x, -150, 150), 87, clamp(point.z, -195, 175)), yaw, -0.82, 0.9);
  else glide(land(point.x, point.z), yaw, 0.015, 0.8);
}
$("#walk").onclick = () => chooseGround(false);
$("#third").onclick = () => chooseGround(true);
$("#fly").onclick = () => toggleAir(true);
$("#reset").onclick = () => jump(0);
$("#north").onclick = () => {
  clearGoal();
  const target = point.clone();
  if (!air) target.y = eyeHeight;
  glide(target, 0, air ? -0.83 : 0, 0.48);
};
function zoom(step) {
  if (air) {
    clearGoal();
    point.y = clamp(point.y + step * 10, 38, 175);
  } else if (third) followDistance = clamp(followDistance + step * 0.54, 2.55, 9);
  else fov = clamp(fov + step * 5, 29, 78);
}
$("#plus").onclick = () => zoom(-1);
$("#minus").onclick = () => zoom(1);
view.onwheel = (e) => {
  if (race.active) return;
  e.preventDefault();
  zoom(clamp(e.deltaY / 90, -1, 1));
};
// Keep the selected pace separate from the temporary Shift override.
const gait = { run: false, blend: 0, vx: 0, vz: 0 };
try {
  gait.run = localStorage.getItem("hdu.gait") === "run";
} catch {}
function showGait() {
  const running = gait.run || keys.has("shift");
  $("#stroll").setAttribute("aria-pressed", String(!running));
  $("#jog").setAttribute("aria-pressed", String(running));
}
function selectGait(run) {
  gait.run = run;
  showGait();
  try {
    localStorage.setItem("hdu.gait", run ? "run" : "walk");
  } catch {}
}
$("#stroll").onclick = () => selectGait(false);
$("#jog").onclick = () => selectGait(true);
showGait();
function stopStride() {
  gait.vx = gait.vz = gait.blend = 0;
}
function stride(dt, vx, vz) {
  // Integrate the easing curve so low frame rates give the same stopping distance.
  const braking = (!vx && !vz) || gait.vx * vx + gait.vz * vz < 0;
  const rate = braking ? 36 : 18;
  const mix = 1 - Math.exp(-rate * dt);
  const ax = (vx - gait.vx) * mix,
    az = (vz - gait.vz) * mix;
  gait.vx += ax;
  gait.vz += az;
  if (braking && Math.hypot(gait.vx, gait.vz) < 0.05) gait.vx = gait.vz = 0;
  return [vx * dt - ax / rate, vz * dt - az / rate];
}
const movingKeys = ["w", "a", "s", "d", "arrowleft", "arrowright", "arrowup", "arrowdown"];
document.addEventListener("keydown", (e) => {
  if (panel.open || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === "j" || k === "g") {
    e.preventDefault();
    if (!e.repeat) k === "j" ? startDive() : rooms.lift();
    return;
  }
  if (k === "f") {
    e.preventDefault();
    if (!e.repeat) rollDash();
    return;
  }
  if (race.active) {
    if (
      ["escape", "r", "a", "d", "w", "s", "arrowdown", "arrowleft", "arrowright", "arrowup", " "].includes(k)
    ) {
      e.preventDefault();
      if (!e.repeat) raceInput(k);
    }
    return;
  }
  if (k === " ") {
    e.preventDefault();
    if (!e.repeat) leap();
    return;
  }
  if (k === "c" && !e.repeat) {
    wardrobe.open();
    return;
  }
  if (k === "p" && !e.repeat) {
    raceMenu();
    return;
  }
  if (["q", "e"].includes(k) || movingKeys.includes(k)) {
    e.preventDefault();
    keys.add(k);
    clearGoal();
  }
  if (k === "shift" && !e.repeat) {
    keys.add(k);
    showGait();
  }
  if (k === "r" && !air && !e.repeat) selectGait(!gait.run);
  if (!e.repeat && k === "v") changePerspective();
  if (!e.repeat && k === "l") mouseLook();
  if (!e.repeat && k === "m") openMap();
  if (k === "escape") {
    unlock();
    $("#timebox").hidden = true;
    clearGoal();
  }
});
document.addEventListener("keyup", (e) => {
  const k = e.key.toLowerCase();
  keys.delete(k);
  if (k === "shift") showGait();
});
window.addEventListener("blur", stopMoving);
const vdist = () => {
  let [a, b] = [...touch.values()];
  return Math.hypot(a.x - b.x, a.y - b.y);
};
view.addEventListener("pointerdown", (e) => {
  if (race.active || !ready || document.pointerLockElement === view) return;
  clearGoal();
  view.setPointerCapture(e.pointerId);
  touch.set(e.pointerId, { x: e.clientX, y: e.clientY, m: e.button === 0 ? 0 : 10 });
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
  rotateView(dx, dy, e.pointerType === "touch" ? 0.0068 : 0.0046);
});
view.oncontextmenu = (e) => e.preventDefault();
view.onpointercancel = (e) => touch.delete(e.pointerId);
view.onpointerup = (e) => {
  const p = touch.get(e.pointerId);
  touch.delete(e.pointerId);
  if (!p || p.m > 7 || document.pointerLockElement === view) return;
  const ray = new T.Raycaster();
  ray.setFromCamera(
    new T.Vector2((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight),
    camera,
  );
  const end = ray.ray.intersectPlane(new T.Plane(new V(0, 1, 0), 0), new V());
  if (!end || Math.abs(end.x) > 160 || Math.abs(end.z) > 200) return;
  if (dash.bounce || dash.left || dive.left || rooms.role() === "rider") return;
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
    distance = Math.hypot(dx, dy),
    scale = clamp((distance - 4) / 27, 0, 1) / Math.max(1, distance);
  stick.x = dx * scale;
  stick.y = dy * scale;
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
function moveInput() {
  const pressed = (a, b) => Number(keys.has(a) || keys.has(b));
  return [
    pressed("d", "arrowright") - pressed("a", "arrowleft") + stick.x,
    pressed("w", "arrowup") - pressed("s", "arrowdown") - stick.y,
  ];
}
function motion(dt) {
  if (race.active) return updateRace(dt);
  const speed = air ? 44 : rooms.role() === "base" ? 6.5 : sprinting() ? 12 : 5.5;
  yaw += ((keys.has("e") ? 1 : 0) - (keys.has("q") ? 1 : 0)) * dt * 2.15;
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
  if (rooms.follow(dt)) return;
  const previousY = jumpState.y;
  if (!air) airborne(dt);
  gait.blend += ((sprinting() ? 1 : 0) - gait.blend) * (1 - Math.exp(-12 * dt));
  const [dx, dz] = moveInput();
  let vx = Math.cos(yaw) * dx + Math.sin(yaw) * dz,
    vz = Math.sin(yaw) * dx - Math.cos(yaw) * dz;
  if (goal && !dash.bounce && !dive.left) {
    vx = goal.x - point.x;
    vz = goal.z - point.z;
    if (Math.hypot(vx, vz) < 0.45) {
      goal = null;
      vx = vz = 0;
    }
  }
  const [mx, mz] = dashMotion(dt, vx, vz, speed);
  const len = Math.hypot(mx, mz);
  let moved = false;
  if (len > 0) {
    const x = clamp(point.x + mx, -155, 155),
      z = clamp(point.z + mz, -198, 176);
    const lastX = point.x,
      lastZ = point.z;
    const steps = air ? 1 : Math.max(1, Math.ceil(Math.hypot(x - lastX, z - lastZ) / 0.16));
    const stepX = (x - lastX) / steps,
      stepZ = (z - lastZ) / steps;
    for (let i = 0; i < steps; i++) {
      const feet = previousY + (jumpState.y - previousY) * ((i + 1) / steps);
      if (air || !blocked(point.x + stepX, point.z, feet)) point.x += stepX;
      if (air || !blocked(point.x, point.z + stepZ, feet)) point.z += stepZ;
    }
    moved = Math.hypot(point.x - lastX, point.z - lastZ) > 0.0001;
    const wallX = Math.abs(point.x - lastX - mx) > 0.0001,
      wallZ = Math.abs(point.z - lastZ - mz) > 0.0001;
    if (wallX) gait.vx = 0;
    if (wallZ) gait.vz = 0;
    if (dash.bounce) {
      // Reflect only the blocked component so a glancing hit keeps its tangent.
      if (wallX) dash.bounce.x *= -0.64;
      if (wallZ) dash.bounce.z *= -0.64;
    } else if ((dash.left || dive.left) && (wallX || wallZ)) {
      bumpPlayer((wallX ? -mx : mx) / len, (wallZ ? -mz : mz) / len, 6);
    }
    if (!moved && goal) {
      goal = null;
      toast("前面有障碍，换个方向试试");
    }
  }

  if (!air) {
    const top = walkHeight(point.x, point.z);
    jumpState.floor = Number.isFinite(top) ? top : 0;
    // A late landing can straddle the edge of a low obstacle mid-step.
    if (jumpState.y < jumpState.floor) {
      if (dash.bounce) {
        dash.bounce = null;
        jumpState.landing = 0.13;
      }
      jumpState.y = jumpState.floor;
      jumpState.velocity = 0;
      point.y = eyeHeight + jumpState.y;
    }
  }
  const bob =
    moved && !air && jumpState.y === jumpState.floor
      ? Math.sin(player.step * 2) * (0.018 + 0.012 * gait.blend)
      : 0;
  head += (bob - head) * Math.min(dt * 15, 1);
}
function life() {
  sky.dome.position.copy(point);
  if (race.active) sky.dome.position.add(raceOrigin());
  springWind(clock);

  waterUniforms.time.value = clock;
  birds.forEach((b, i) => {
    const a = i * 0.044 + clock * 0.036;
    b.position.set(
      -48 + i * 3 + 60 * Math.sin(a),
      31 + 9 * Math.sin(i * 56) + 2 * Math.cos(clock * 0.5 + i),
      54 + 16 * Math.sin(i * 31) + i * 4,
    );
    b.children.forEach(
      (wing, s) => (wing.rotation.z = (s ? 1 : -1) * (0.33 + Math.sin(clock * 5 + i) * 0.3)),
    );
  });
}
const placeGroups = [
  { name: "校园", color: "#326bd8" },
  { name: "教学楼", color: "#08776f" },
  { name: "食堂", color: "#bc5421" },
  { name: "店铺", color: "#7644a3" },
];
function groupOf(place) {
  if (place[6] === "shop") return 3;
  return place[6] === "food" ? 2 : place[7] ? 1 : 0;
}
const markers = [];
function initLabels() {
  landmarks.forEach(([name, x, y, z, u, v, k], i) => {
    const el = document.createElement("button");
    el.className = "marker";
    el.style.setProperty("--pin", placeGroups[groupOf(landmarks[i])].color);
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
  if (player.g.visible) {
    const face = new V(point.x, 1.61, point.z).project(camera);
    taken.push({ x: ((face.x + 1) * innerWidth) / 2, y: ((1 - face.y) * innerHeight) / 2 + 20 });
  }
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
      (landmarks[i][6] !== "gym" ||
        air ||
        Math.hypot(point.x - landmarks[i][4], point.z - landmarks[i][5]) > 5) &&
      (air || !landmarks[i][7] || Math.hypot(point.x - landmarks[i][4], point.z - landmarks[i][5]) > 6) &&
      !(i === 2 && !air && point.z > 15 && Math.abs(point.x) < 8) &&
      dist < (landmarks[i][6] === "shop" ? (air ? 175 : 45) : air ? 335 : landmarks[i][7] ? 96 : 130) &&
      x > 85 &&
      x < innerWidth - 85 &&
      y > 122 &&
      y < innerHeight - 122 &&
      !taken.some((q) => Math.abs(x - q.x) < 164 && Math.abs(y - q.y) < 63) &&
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
  const dt = clamp((now - last) / 1000, 0, race.active ? 0.22 : 0.07);
  last = now;
  clock += dt;
  if (wardrobe.active) {
    wardrobe.draw();
    requestAnimationFrame(animate);
    return;
  }
  const prevX = point.x,
    prevZ = point.z,
    walking = !air && !travel;
  motion(dt);
  dashHUD();
  updateCamera(dt);
  moveStudents(dt, walking ? point.x - prevX : 0, walking ? point.z - prevZ : 0);
  rooms.draw(dt);
  life();
  lakeView();
  renderer.render(world, camera);
  if (!race.active && now - ui > 40) {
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

// The gym and the first dining hall share a building. Paint and hit-test
// only the entrance for the current layer so their pins do not overlap.
function planPin(i, category) {
  if (category === 3 || groupOf(landmarks[i]) === 3) return false;
  if (i === 20) return category !== 0;
  if (i === 23) return category === 0;
  return true;
}
function drawPlan(c, full = false, category = 0, matching = null) {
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
  for (const z of [37, 68, 75]) rect(119, z, 68, 7, "#fffdf2");
  rect(120, 46, 5, 62, "#fffdf2");
  rect(120, -161, 9, 26, "#fffdf2");
  rect(75, 9, 3, 110, "#78cadf");
  oval(73, 102, 37, 29, "#70c6e8");
  for (const b of blocks) {
    rect(b.x + 1, b.z + 1, b.w, b.d, "#93b8a4");
    rect(b.x, b.z, b.w, b.d, "#fff9e8");
    rect(b.x, b.z, b.w - 2, b.d - 2, "#e7b690");
  }
  oval(-128, -159, 20, 30, "#e59073");
  oval(-128, -159, 15, 25, "#9bc772");
  oval(114, -25, 23, 34, "#e59073");
  oval(114, -25, 17, 28, "#9bc772");
  oval(-109, -78, 25, 24, "white");
  oval(-109, -78, 19, 18, "#a6bfce");
  rect(0, 104, 75, 4, "#dd6957");
  landmarks.forEach((place, i) => {
    const [, x, , z, , , , num] = place,
      group = groupOf(place);
    if (full && !planPin(i, category)) return;
    const active = full && group === category;
    const r = active ? 10 : full ? 4.9 : 3;
    oval(x, z, r + 1.5, r + 1.5, "#fff");
    oval(x, z, r, r, placeGroups[group].color);
    if (active) {
      g.textAlign = "center";
      g.font = "bold 12px Arial";
      g.fillStyle = "#fff";
      g.fillText(num || i + 1, x, z + 4);
    }
  });
  if (full && category === 3) {
    for (const site of shopSites) {
      const [, x, , z] = site.pin;
      const active = matching.has(site);
      oval(x, z, 15, 15, "#fff");
      oval(x, z, 13, 13, active ? placeGroups[3].color : "#928caa");
      g.textAlign = "center";
      g.font = "bold 16px Arial";
      g.fillStyle = "#fff";
      g.fillText(site.letter, x, z + 5.7);
    }
    return;
  }
  rooms.map(g);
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
    const [, , , , u, v] = landmarks[i];
    const arrival = Math.hypot(point.x - u, point.z - v);
    if (!air && arrival < 10) d = arrival - 10;
    if (i === 3 && Math.hypot((point.x - 73) / 37, (point.z - 102) / 29) < 1.24) d = Math.min(d, 1);
    if (d < dist) {
      dist = d;
      near = i;
    }
  });
  $("#mini b").textContent = landmarks[near][0];
  $("#north svg").style.transform = "rotate(" + -yaw + "rad)";
  if (innerWidth > 730 && innerHeight > 560 && !matchMedia("(pointer:coarse)").matches) drawPlan($("#map"));
}

// The map uses one letter per building or row so neighbouring shop pins never overlap.
function shopDirectory(c, list, search, filter) {
  const normalize = (s) => s.toLowerCase().replace(/[\s-]/g, "");
  const word = normalize(search.value);
  const match = (...parts) => normalize(parts.join(" ")).includes(word);
  const shown = shops.filter((s) => {
    const aliases =
      s.name === "7-Eleven"
        ? "711 便利店"
        : s.name === "师生驿站" || s.name === "教育超市"
          ? "教超 教育超市 超市"
          : "";
    const zone = s.site.pin[3] < -105 ? "生活区" : "教学区";
    return (
      (!filter || s.site === filter) && match(s.name, s.nearby ? "" : s.type, s.site.name, aliases, zone)
    );
  });
  const others = filter
    ? []
    : otherShops.flatMap(({ area, names }) => names.filter((n) => match(n, area)).map((n) => ({ area, n })));
  const sites = new Set(shown.map((s) => s.site));
  drawPlan(c, true, 3, sites);
  list.innerHTML =
    shown
      .map(
        ({ name, site, type, dest }) =>
          `<button data-place="${dest}"><b>${site.letter}</b><span>${name}<small>${site.name} · ${type}</small></span></button>`,
      )
      .join("") +
    (others.length
      ? `<div class="unlocated"><strong>具体铺位待核实</strong>${otherShops
          .map(({ area }) => {
            const names = others.filter((s) => s.area === area).map((s) => s.n);
            return names.length ? `<p><b>${area}</b>${names.join("、")}</p>` : "";
          })
          .join("")}</div>`
      : "");
  if (!shown.length && !others.length)
    list.innerHTML = '<div class="noShops">没找到这家店，试试「咖啡」或「打印」</div>';
  $("#matchCount").textContent =
    shown.length + " 条可前往" + (others.length ? " · " + others.length + " 条位置待核实" : "");
  list.scrollTop = 0;
  list.querySelectorAll("button").forEach(
    (el, i) =>
      (el.onclick = () => {
        const s = shown[i];
        jump(s.dest);
        toast(
          s.nearby
            ? "瑞幸咖啡 · 仅定位到教超附近"
            : s.name + " · " + s.site.name + (s.width ? "" : " " + s.type),
        );
      }),
  );
}

function openMap() {
  if (!ready) return;
  modal(
    "校园地标",
    `<div class="places">
    <canvas id="plan" width="700" height="808" aria-label="下沙校区示意图"></canvas>
    <div class="directory">
      <div class="filters" role="group" aria-label="地点分类">${placeGroups
        .map(({ name, color }, i) => `<button data-group="${i}" style="--pin:${color}">${name}</button>`)
        .join("")}</div>
      <div class="shopTools" hidden>
        <input id="shopQuery" type="search" aria-label="搜索店铺或地点" placeholder="搜店名、品类或地点，如咖啡、七教" autocomplete="off" />
        <button id="allShops">全部</button>
      </div>
      <div id="matchCount" role="status" hidden></div><div class="list"></div>
    </div>
    </div><small id="mapNote"></small>`,
  );
  const c = $("#plan"),
    list = panel.querySelector(".list");
  const buttons = panel.querySelectorAll("[data-group]");
  const tools = panel.querySelector(".shopTools"),
    search = $("#shopQuery");
  let current = 0,
    filter = null;
  function refreshShops() {
    if (!filter) search.placeholder = "搜店名、品类或地点，如咖啡、七教";
    shopDirectory(c, list, search, filter);
    $("#mapNote").textContent = "点字母筛选，点店名到附近 · 根据往年资料整理，营业情况以现场为准";
    $("#allShops").disabled = !filter && !search.value;
  }
  search.oninput = () => {
    filter = null;
    refreshShops();
  };
  $("#allShops").onclick = () => {
    filter = null;
    search.value = "";
    refreshShops();
  };
  function select(group) {
    current = group;
    tools.hidden = group !== 3;
    $("#matchCount").hidden = tools.hidden;
    list.classList.toggle("shops", group === 3);
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === group)));
    list.style.setProperty("--pin", placeGroups[group].color);
    list.classList.toggle("dining", group === 2);
    if (group === 3) {
      filter = null;
      search.value = "";
      refreshShops();
      return;
    }
    const ids = landmarks.map((_, i) => i).filter((i) => groupOf(landmarks[i]) === group);
    if (group) ids.sort((a, b) => landmarks[a][7] - landmarks[b][7]);
    list.innerHTML = ids
      .map((i) => {
        const [name, , , , , , , n, detail] = landmarks[i];
        return `<button data-place="${i}"><b>${n || i + 1}</b><span>${name}${detail ? `<small>${detail}</small>` : ""}</span>${icon("arrow")}</button>`;
      })
      .join("");
    list.querySelectorAll("button").forEach((el) => (el.onclick = () => jump(+el.dataset.place)));
    $("#mapNote").textContent = [
      "点选地点直接前往 · 位置为校园示意",
      "共 11 栋 · 按杭电教学区指南编号，四教之后是六教",
      "共 3 栋 · 点选可到楼前，楼层参考杭电生活区指南",
    ][group];
    drawPlan(c, true, group);
  }
  buttons.forEach((button, i) => (button.onclick = () => select(i)));
  select(0);
  c.onclick = (e) => {
    const r = c.getBoundingClientRect(),
      x = ((e.clientX - r.left) * 350) / r.width - 175,
      z = ((e.clientY - r.top) * 404) / r.height - 210;
    if (current === 3) {
      const site = shopSites
        .map((site) => ({ site, distance: Math.hypot(site.pin[1] - x, site.pin[3] - z) }))
        .filter((p) => p.distance < 18)
        .sort((a, b) => a.distance - b.distance)[0]?.site;
      if (site) {
        filter = filter === site ? null : site;
        search.value = "";
        search.placeholder = filter ? site.letter + " · " + site.name : "搜店名、品类或地点，如咖啡、七教";
        refreshShops();
      }
      return;
    }
    const nearest = landmarks
      .map((l, i) => [Math.hypot(l[1] - x, l[3] - z), i])
      .filter(([, i]) => planPin(i, current))
      .sort((a, b) => a[0] - b[0])[0];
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
