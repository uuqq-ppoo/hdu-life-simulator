"use strict";
// The room owner is the only clock and roster authority. The classroom relay
// just moves packets between browsers, using the same protocol as WebRTC.
const rooms = (() => {
  const max = 24,
    alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  function token(size = 8) {
    return Array.from(
      crypto.getRandomValues(new Uint8Array(size)),
      (v) => alphabet[v % alphabet.length],
    ).join("");
  }
  const lan = document.querySelector('meta[name="campus-room"]')?.content;
  const teacher = document.querySelector('meta[name="campus-owner"]')?.content;
  const publicPage = "https://uuqq-ppoo.github.io/hdu-life-simulator/";
  const palette = ["#1655ca", "#ad396a", "#047b6b", "#a04a1a", "#6846bc", "#007093"];
  const color = (id) => palette[id % palette.length];
  const clean = (s) =>
    Array.from(
      String(s || "")
        .replace(/[^\p{L}\p{N} _-]/gu, "")
        .trim(),
    )
      .slice(0, 10)
      .join("");
  const validCode = (s) => /^[2-9A-HJ-NP-Z]{8}$/.test(s);
  const nick = () =>
    ["月雅", "问鼎", "星河", "南门", "杭电", "小熊"][Math.floor(Math.random() * 6)] +
    Math.floor(100 + Math.random() * 900);
  let nickname = nick(),
    session = null;
  const now = () => performance.now();
  const active = () => Boolean(session?.joined);
  const racing = () => Boolean(race.active && race.match);

  const pageCode = () => new URLSearchParams(location.hash.slice(1)).get("room") || "";
  const setHash = (code) => {
    try {
      history.replaceState(null, "", location.pathname + location.search + (code ? "#room=" + code : ""));
    } catch {}
  };
  const roster = () => session?.people || [];
  const local = () => roster().find((p) => p.id === session.id);
  const invite = () => (lan || publicPage + "?v=19") + "#room=" + session.code;

  function show(message = "", code = pageCode()) {
    if (!ready || race.active) return;
    if (active()) return lobby();
    if (session) return;
    const joining = validCode(code);
    modal(
      joining ? "加入同学的房间" : "联机校园",
      `<form id="roomEntry" class="roomPane">
    <div class="welcome">${icon("group")}<div><b>${joining ? "同学正在等你" : "一起逛杭电"}</b><span>同步漫游 · 多人跑酷 · 最多 ${max} 人</span></div></div>
    <label>你的昵称<input id="roomNick" autocomplete="off" maxlength="10" placeholder="起个昵称，不用真名"></label>
    <label>房间码<input id="roomCode" autocapitalize="characters" spellcheck="false" maxlength="10" autocomplete="off" placeholder="输入 8 位房间码"></label>
    <div id="roomError" role="alert"></div>
    <div class="roomRow">${!lan || teacher ? '<button id="makeRoom" type="button">创建房间</button>' : ""}
     <button id="joinRoom" type="submit">加入房间</button></div>
    <small>${lan ? "课堂局域网模式 · 仅限同一网络的设备，保持电脑端窗口开启。" : "联机时通过 PeerJS 建立连接。房间成员能看到你的昵称、装扮、游戏位置和成绩。请只和同学分享房间码。"}</small>
   </form>`,
    );
    $("#roomNick").value = nickname;
    $("#roomCode").value = joining ? code : "";
    $("#roomError").textContent = message;
    const update = () => {
      const hasCode = !!$("#roomCode").value.trim();
      $("#makeRoom")?.classList.toggle("roomPrimary", !hasCode);
      $("#joinRoom").classList.toggle("roomPrimary", hasCode || !$("#makeRoom"));
    };
    update();
    $("#roomCode").oninput = update;
    const enter = (owner) => {
      const name = clean($("#roomNick").value);
      const room = owner ? token() : $("#roomCode").value.toUpperCase().replace(/[\s-]/g, "");
      if (!name || !validCode(room)) {
        $("#roomError").textContent = !name
          ? "请输入中文、字母或数字昵称"
          : "请核对 8 位房间码，或直接扫房主的二维码";
        return;
      }
      nickname = name;
      connect(owner, room);
    };
    if ($("#makeRoom")) $("#makeRoom").onclick = () => enter(true);
    $("#roomEntry").onsubmit = (e) => {
      e.preventDefault();
      enter(false);
    };
  }
  function connect(owner, code) {
    const s = (session = {
      owner,
      code,
      joined: false,
      id: owner ? 0 : null,
      serial: 0,
      pairs: [],
      actions: 0,
      request: null,
      sequence: 0,
      lastImpulse: 0,
      previous: new Map(),
      lock: new Map(),
      impulses: new Map(),
      people: [],
      links: new Map(),
      avatars: new Map(),
      last: now(),
      offset: 0,
      bestRTT: Infinity,
      course: 0,
      match: null,
      attempts: 0,
    });
    modal(
      owner ? "创建房间" : "加入房间",
      '<div class="roomPane"><p id="connecting">正在连接…</p><button id="cancelRoom">取消</button></div>',
    );
    $("#cancelRoom").onclick = () => disconnect();
    panel.querySelector(".panelHead button").onclick = () => disconnect();
    s.timer = setInterval(() => tick(s), 65);
    if (lan) classroom(s);
    else internet(s);
  }
  function disconnect(message = "") {
    const s = session;
    if (!s) return;
    session = null;
    clearInterval(s.timer);
    clearTimeout(s.retry);
    clearTimeout(s.timeout);
    if (s.owner) for (const c of s.links.keys()) send(c, { end: "房主已解散房间" });
    if (lan) s.closeLan?.();
    if (s.peer) setTimeout(() => s.peer.destroy(), 90);
    if (racing()) leaveRace();
    for (const a of s.avatars.values()) removeAvatar(a);
    if (panel.open && panel.querySelector(".roomPane")) panel.close();
    setHash("");
    button();
    if (message && !panel.open && !race.active) show(message, s.owner ? "" : s.code);
    else if (message) toast(message);
  }
  function send(c, packet) {
    if (!c?.open || c.dataChannel?.bufferedAmount > 100000) return;
    try {
      c.send(packet);
    } catch {}
  }
  function internet(s) {
    if (session !== s) return;
    if (!window.Peer || !window.RTCPeerConnection)
      return disconnect("当前浏览器不支持联机，请用系统浏览器、Chrome 或 Safari 打开。");
    const hostId = "hdu18-" + s.code;
    const peer = (s.peer = new Peer(s.owner ? hostId : "hdu18-g-" + token(18), { secure: true, debug: 0 }));
    const alive = () => session === s && s.peer === peer;
    let failed = false;
    const retry = () => {
      if (!alive() || failed) return;
      if (s.joined) {
        if (s.owner) {
          s.signaling = false;
          clearTimeout(s.retry);
          s.retry = setTimeout(() => {
            if (alive() && peer.disconnected && !peer.destroyed)
              try {
                peer.reconnect();
              } catch {}
          }, 2400);
          updatePanel();
        } else if (!s.link?.open) disconnect("已断开连接。请检查网络，或重新加入。");
        return;
      }
      failed = true;
      clearTimeout(s.timeout);
      peer.destroy();
      if (++s.attempts >= 3)
        return disconnect("连接超时。请确认房主在线，换浏览器或网络重试。同一 Wi-Fi 下也可以用课堂版开房。");
      $("#connecting").textContent = "连接不稳定，正在重试（" + (s.attempts + 1) + "/3）";
      s.retry = setTimeout(() => internet(s), 400);
    };
    s.timeout = setTimeout(retry, 11500);
    peer.on("error", (err) => {
      if (!alive() || failed) return;
      if (err.type === "peer-unavailable") {
        if (!s.owner && !s.joined) disconnect("没找到房间，请检查房间码或让房主重新开房。");
      } else if (err.type === "unavailable-id") disconnect("这个房间码已被使用，请重新创建。");
      else if (!s.joined || peer.disconnected) retry();
    });
    peer.on("disconnected", retry);
    peer.on("open", () => {
      if (!alive() || failed) return;
      s.signaling = true;
      if (s.owner) {
        clearTimeout(s.timeout);
        if (!s.joined) hostReady(s);
        else updatePanel();
        return;
      }
      const c = (s.link = peer.connect(hostId, { reliable: true, serialization: "json" }));
      c.on("open", () => {
        if (alive()) tick(s);
      });
      c.on("data", (p) => {
        if (alive() && !failed) receive(s, p);
      });
      const lost = () => {
        if (alive() && !failed) s.joined ? disconnect("与房主的连接已断开，请重新加入。") : retry();
      };
      c.on("close", lost);
      c.on("error", lost);
    });
    peer.on("connection", (c) => {
      if (!s.owner || !alive() || s.links.size >= max - 1) {
        c.on("open", () => {
          send(c, { end: "房间已满或不可用" });
          setTimeout(() => c.close(), 200);
        });
        return;
      }
      const item = { last: now() };
      s.links.set(c, item);
      c.on("data", (p) => {
        if (alive() && s.links.has(c)) input(s, c, p);
      });
      const lost = () => {
        if (alive()) drop(s, c);
      };
      c.on("close", lost);
      c.on("error", lost);
    });
  }
  // The optional local relay runs on the presentation computer. Polls carry
  // just the newest frame and never build a queue on a slow phone.
  function classroom(s) {
    const key = s.owner ? teacher : token(24);
    let busy = false;
    const channels = new Map();
    const url = new URL("sync", location.href);
    const request = (body, extra = {}) =>
      fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, code: s.code, ...body }),
        ...extra,
      });
    s.closeLan = () => {
      request({ bye: true }, { keepalive: true }).catch(() => {});
    };
    s.lanTick = async (data) => {
      if (busy || session !== s) return;
      busy = true;
      const abort = new AbortController(),
        timeout = setTimeout(() => abort.abort(), 2600);
      try {
        const res = await request({ data }, { signal: abort.signal });
        if (session !== s) return;
        if (!res.ok) return disconnect("房间已关闭或房间码不正确，请重新扫码。");
        const body = await res.json();
        if (session !== s) return;
        if (s.owner) {
          if (!s.joined) hostReady(s);
          s.last = now();
          for (const [id, c] of channels)
            if (!Object.hasOwn(body, id)) {
              drop(s, c);
              channels.delete(id);
            }
          for (const [id, packet] of Object.entries(body)) {
            let c = channels.get(id);
            if (!c) {
              c = {
                open: true,
                send: (msg) => {
                  c.packet = msg;
                },
                close: () => {
                  c.open = false;
                },
              };
              channels.set(id, c);
              s.links.set(c, { last: now() });
            }
            if (packet) input(s, c, packet);
          }
        } else if (body) receive(s, body);
      } catch {
      } finally {
        busy = false;
        clearTimeout(timeout);
      }
    };
    s.publish = () => Object.fromEntries([...channels].map(([id, c]) => [id, c.packet || null]));
    tick(s);
  }
  function hostReady(s) {
    s.people = [{ id: 0, name: nickname, ready: true, ...posePacket() }];
    joined(s);
  }
  function joined(s) {
    s.joined = true;
    clearTimeout(s.timeout);
    setHash(s.code);
    button();
    if (s.owner) lobby();
    else {
      panel.close();
      meet(0);
      toast("已加入 · 点联机人数集合或准备比赛");
    }
  }
  // Only the room owner can create a pair. Requests are repeated until acknowledged
  // so a dropped classroom snapshot cannot turn a throw into another pickup.
  const carryHeight = 1.54;
  const pairFor = (s, id) => s?.pairs.find((p) => p.base === id || p.rider === id);
  function role(id = session?.id) {
    if (!active() || race.active || travel || air) return "";
    const pair = pairFor(session, id);
    return pair ? (pair.base === id ? "base" : "rider") : "";
  }
  function available(p) {
    return p && !p[6] && !p[15] && p[13] < 0 && !p[12] && !p[18] && !p[21];
  }
  function lift() {
    if (!active() || race.active || air || travel || panel.open) return;
    const s = session;
    if (s.request) return;
    const job = role();
    if (!job && (jumpState.y || dash.left || dash.bounce || dive.left)) return toast("站稳后再举人");
    const request = {
      seq: ++s.actions,
      kind: job === "rider" ? "escape" : job === "base" ? "throw" : "pick",
      angle: yaw,
    };
    if (s.owner) {
      Object.assign(local(), posePacket());
      takeAction(s, local(), request);
      tick(s);
    } else {
      s.request = request;
      tick(s);
    }
  }
  function takeAction(s, u, req) {
    if (
      !Number.isSafeInteger(req?.seq) ||
      req.seq < 1 ||
      req.seq <= (u.ack || 0) ||
      !Number.isFinite(req.angle)
    )
      return;
    u.ack = req.seq;
    u.missed = false;
    const pair = pairFor(s, u.id);
    if (pair) {
      if (req.kind === "throw" && pair.base === u.id && available(u.state)) release(s, pair, req.angle, true);
      else if (req.kind === "escape" && pair.rider === u.id) release(s, pair, req.angle, false);
      return;
    }
    if (req.kind !== "pick") return;
    const a = u.state;
    const free = (v) =>
      available(v.state) && v.state[3] < 0.1 && !pairFor(s, v.id) && !(s.lock.get(v.id) > now());
    let best = null,
      range = 4.2;
    if (free(u))
      for (const v of s.people) {
        if (v === u || !free(v)) continue;
        const dx = v.state[0] - a[0],
          dz = v.state[1] - a[1];
        const dist = Math.hypot(dx, dz);
        if (dist > range) continue;
        let clear = true;
        for (let i = 1; i < 12; i++)
          if (blocked(a[0] + (dx * i) / 12, a[1] + (dz * i) / 12)) {
            clear = false;
            break;
          }
        if (clear) {
          best = v;
          range = dist;
        }
      }
    if (!best) {
      u.missed = true;
      if (u.id === 0) toast("靠近站稳的同学再试，距离要在 4.2 米以内");
      return;
    }
    s.pairs.push({
      base: u.id,
      rider: best.id,
      until: now() + 6000,
      fromX: best.state[0],
      fromZ: best.state[1],
    });
    s.previous.delete(u.id);
    s.previous.delete(best.id);
    if (best.id === 0) groundPlayer();
  }
  function release(s, pair, angle, thrown) {
    s.pairs = s.pairs.filter((p) => p !== pair);
    const base = s.people.find((p) => p.id === pair.base),
      rider = s.people.find((p) => p.id === pair.rider);
    if (!rider) return;
    // Separate the pair even on timeout. A short lock prevents an immediate re-grab.
    const event = {
      seq: ++s.sequence,
      x: Math.sin(angle),
      z: -Math.cos(angle),
      force: thrown ? 17 : 5,
      round: "",
      release: true,
    };
    s.lock.set(pair.rider, now() + 2400);
    s.lock.set(pair.base, now() + 700);
    s.impulses.set(pair.rider, { event, expires: now() + 900 });
    if (pair.rider === 0) applyImpulse(s, event);
    if (base && thrown) base.toss = now();
  }
  function managePairs(s) {
    for (const pair of s.pairs.slice()) {
      const a = s.people.find((p) => p.id === pair.base),
        b = s.people.find((p) => p.id === pair.rider);
      if (!available(a?.state) || !available(b?.state) || now() > pair.until)
        release(s, pair, (a?.state[2] || 0) + PI / 2, false);
    }
  }
  function raise(pair, x, z) {
    const progress = clamp((now() + session.offset - pair.until + 6000) / 260, 0, 1);
    const f = smooth(progress);
    return [
      pair.fromX + (x - pair.fromX) * f,
      pair.fromZ + (z - pair.fromZ) * f,
      carryHeight * f + 0.52 * Math.sin(PI * progress),
    ];
  }
  function tossPose(a, u = local()) {
    if (!u?.toss || race.active) return;
    const t = (now() + session.offset - u.toss) / 330;
    if (t < 0 || t > 1) return;
    a.upper.rotation.x += 0.38 * Math.sin(t * PI);
    for (const arm of a.arms) arm.shoulder.rotation.set(-1.86 * (1 - t), 0, arm.s * 0.76);
  }
  function follow(dt) {
    if (role() !== "rider") return false;
    const base = roster().find((p) => p.id === pairFor(session, session.id).base);
    if (!base) return false;
    dashTick(dt);
    goal = null;
    jumpState.velocity = jumpState.landing = jumpState.queued = 0;
    const [x, z, y] = raise(pairFor(session, session.id), base.state[0], base.state[1]);
    jumpState.y = y;
    point.set(x, eyeHeight + y, z);
    heading = base.state[2];
    return true;
  }
  let guide;
  function drawAim(enabled) {
    if (guide) guide.visible = enabled;
    if (!enabled) return;
    if (!guide) {
      guide = new T.Group();
      const mat = new T.MeshBasicMaterial({ color: 0xffef85, transparent: true, opacity: 0.93 });
      const geo = new T.SphereGeometry(0.063, 8, 6);
      for (let i = 0; i < 16; i++) guide.add(new T.Mesh(geo, mat));
      const ring = new T.Mesh(new T.RingGeometry(0.53, 0.66, 40), mat);
      ring.rotation.x = -PI / 2;
      guide.add(ring);
      world.add(guide);
    }
    const b = rebound(Math.sin(yaw), -Math.cos(yaw), 17, carryHeight);
    const step = b.duration / 16;
    b.age = squashTime;
    let x = point.x,
      z = point.z,
      clear = true;
    for (let i = 0; i < 16; i++) {
      const delta = stepRebound(b, step);
      for (let j = 0; j < 6 && clear; j++) {
        const nx = x + (b.x * delta) / 6,
          nz = z + (b.z * delta) / 6;
        if (blocked(nx, nz, b.y)) clear = false;
        else {
          x = nx;
          z = nz;
        }
      }
      const dot = guide.children[i];
      dot.visible = clear;
      dot.position.set(x, b.y + 0.72, z);
    }
    guide.children[16].position.set(x, 0.15, z);
    guide.children[16].material.color.set(clear ? 0xffef85 : 0xff7253);
  }
  function actionHUD() {
    const b = $("#lift"),
      hint = $("#aimHint"),
      job = role();
    b.hidden = !active() || race.active || air || !!travel;
    hint.hidden = !job;
    drawAim(job === "base");
    if (b.hidden) return;
    b.classList.toggle("aiming", !!job);
    const text = job === "rider" ? "挣脱" : job === "base" ? "扔出" : "举起";
    if (b.firstElementChild.textContent !== text) b.firstElementChild.textContent = text;
    b.disabled = !!session.request;
    if (job) {
      $("#toast").classList.remove("show");
      const time = Math.max(
        0,
        Math.ceil((pairFor(session, session.id).until - now() - session.offset) / 1000),
      );
      const info = (job === "rider" ? "按跳跃或点挣脱" : "转动视角瞄准，再点扔出或按 G") + " · " + time + "s";
      if (hint.textContent !== info) hint.textContent = info;
    }
  }
  function posePacket() {
    const q = (n) => Math.round(n * 100) / 100;
    const p = race.active && !race.match ? race.back.pos : point;
    const b = race.active && !race.match ? null : dash.bounce;
    const state = [
      q(p.x),
      q(p.z),
      q(heading),
      q(jumpState.y),
      q(player.weight),
      +sprinting(),
      +(air || !!travel),
      race.active ? race.stars : 0,
      race.active ? race.hits : 0,
      racing() ? q(race.slide) : 0,
      racing() ? q(race.spin) : 0,
      racing() && race.flight ? 1 : 0,
      race.active && !race.match ? 0 : q(dash.left),
      racing() ? q(race.dist) : -1,
      q(dash.impact),
      +(panel.open || (race.active && (!race.match || race.phase !== "run" || race.dist < race.underGate))),
      racing() ? q(race.time) : 0,
      // Reconstruct the squash, somersault and landing from the same arc on each screen.
      b ? q(b.age) : 0,
      b ? b.force : 0,
      b ? q(Math.atan2(b.x, b.z)) : 0,
      b ? q(b.height) : 0,
      race.active && !race.match ? 0 : q(dive.left),
    ];
    return { state, look: wardrobe.outfit() };
  }
  function validPose(o) {
    if (!Array.isArray(o?.state) || o.state.length !== 22 || !o.state.every(Number.isFinite)) return false;
    const [x, z, h, j, w, r, a, stars, hits] = o.state;
    return (
      Math.abs(x) <= 160 &&
      Math.abs(z) <= 205 &&
      Math.abs(h) < 1e6 &&
      j >= 0 &&
      j <= 4 &&
      o.state[9] >= 0 &&
      o.state[9] <= 1 &&
      o.state[10] >= 0 &&
      o.state[10] <= 1 &&
      [0, 1].includes(o.state[11]) &&
      o.state[12] >= 0 &&
      o.state[12] <= dashDuration &&
      (o.state[13] === -1 || (o.state[13] >= 0 && o.state[13] <= 1200)) &&
      o.state[14] >= 0 &&
      o.state[14] <= 0.42 &&
      [0, 1].includes(o.state[15]) &&
      o.state[16] >= 0 &&
      o.state[16] < 130 &&
      o.state[17] >= 0 &&
      o.state[17] <= 2 &&
      o.state[18] >= 0 &&
      o.state[18] <= 17 &&
      Math.abs(o.state[19]) <= 3.15 &&
      o.state[20] >= 0 &&
      o.state[20] <= 4 &&
      o.state[21] >= 0 &&
      o.state[21] <= diveDuration &&
      w >= 0 &&
      w <= 1 &&
      [0, 1].includes(r) &&
      [0, 1].includes(a) &&
      Number.isInteger(stars) &&
      stars >= 0 &&
      stars <= 640 &&
      Number.isInteger(hits) &&
      hits >= 0 &&
      hits <= 320 &&
      wardrobe.validOutfit(o.look)
    );
  }
  function input(s, c, p) {
    const item = s.links.get(c);
    if (!item || !s.joined || !validPose(p) || !Number.isFinite(p.t)) return;
    if (!item.person) {
      if (s.people.length >= max) {
        send(c, { end: "房间已满，请稍后再试" });
        return;
      }
      const id = ++s.serial;
      let name = clean(p.name) || "同学";
      if (s.people.some((u) => u.name === name)) name = name.slice(0, 7) + " " + id;
      item.person = { id, name, ready: false };
      s.people.push(item.person);
      toast(name + " 加入了房间");
    }
    item.last = now();
    item.t = p.t;
    const u = item.person;
    u.state = p.state;
    u.look = p.look;
    if (p.action) takeAction(s, u, p.action);
    if (!s.match || s.match.over) u.ready = Boolean(p.ready) && p.round === (s.match?.key || "");
    if (p.result) record(s, u.id, p.result);
  }
  function drop(s, c) {
    const u = s.links.get(c)?.person;
    s.links.delete(c);
    if (!u) return;
    s.people = s.people.filter((p) => p !== u);
    s.lock.delete(u.id);
    s.impulses.delete(u.id);
    record(s, u.id, { key: s.match?.key, quit: true });
    toast(u.name + " 离开了房间");
  }
  function receive(s, p) {
    if (session !== s || !p) return;
    if (p.end) return disconnect("房间已关闭或已满，请联系房主。");
    if (
      !Number.isFinite(p.ts) ||
      !Number.isFinite(p.echo) ||
      !Array.isArray(p.people) ||
      p.people.length > max ||
      !p.people.every((u) => Number.isSafeInteger(u?.id) && validPose(u) && typeof u.name === "string") ||
      !p.people.some((u) => u.id === p.id) ||
      !p.people.some((u) => u.id === 0)
    )
      return;
    const m = p.match;
    if (
      ![0, 1].includes(p.course) ||
      (m &&
        (![0, 1].includes(m.course) ||
          !Number.isFinite(m.start) ||
          typeof m.key !== "string" ||
          !Array.isArray(m.runners) ||
          m.runners.length > max ||
          !m.runners.every(
            (u) =>
              Number.isSafeInteger(u?.id) &&
              typeof u.name === "string" &&
              (!u.result || u.result.quit || Number.isFinite(u.result.score)),
          )))
    )
      return;
    const arrival = now(),
      delay = arrival - p.echo;
    if (delay >= 0 && delay < s.bestRTT) {
      s.bestRTT = delay;
      s.offset = p.ts - (p.echo + arrival) * 0.5;
    }
    if (s.joined && s.course !== p.course && !panel.open && !race.active)
      toast("房主选择了" + courses[p.course].name);
    s.last = arrival;
    s.id = p.id;
    s.people = p.people;
    const wasRider = role() === "rider";
    s.pairs = Array.isArray(p.pairs)
      ? p.pairs.filter(
          (pair) =>
            pair &&
            Number.isFinite(pair.until) &&
            pair.base !== pair.rider &&
            Number.isFinite(pair.fromX) &&
            Math.abs(pair.fromX) <= 160 &&
            Number.isFinite(pair.fromZ) &&
            Math.abs(pair.fromZ) <= 205 &&
            s.people.some((u) => u.id === pair.base) &&
            s.people.some((u) => u.id === pair.rider),
        )
      : [];
    if (!wasRider && role() === "rider") groundPlayer();
    if (s.request && local().ack >= s.request.seq) {
      if (local().missed) toast("靠近站稳的同学再试，距离要在 4.2 米以内");
      s.request = null;
    }
    s.course = p.course;
    const fresh = m && m.key !== s.match?.key;
    s.match = m;
    if (!s.joined) joined(s);
    if (fresh) {
      s.prepared = false;
      s.result = null;
      if (!m.over && m.runners.some((u) => u.id === s.id)) begin(s);
    }
    if (m?.over) s.result = null;
    applyImpulse(s, p.impulse);
    updatePanel();
  }
  // Align samples to the race clock so a delayed packet does not look like an overtake.
  function trackDistance(p, course, elapsed) {
    const dt = clamp(elapsed - p[16], -0.12, 0.26);
    const boost = Math.min(Math.max(0, dt), p[12]);
    const lunge = Math.min(Math.max(0, dt), p[21]);
    return Math.min(course.length, p[13] + runningSpeed(course, p[13]) * (dt + boost * 0.52 + lunge * 0.4));
  }
  // The host sweeps relative positions between packets. A short contact lock on
  // both participants prevents the same overlap from firing on successive ticks.
  function contacts(s) {
    const time = now();
    const bodies = [];
    for (const u of s.people) {
      const p = u.state;
      const track = p[13] >= 0;
      if (pairFor(s, u.id) || p[6] || p[15] || p[11] || p[14] || p[18] || time < (s.lock.get(u.id) || 0))
        continue;
      if (track && (!s.match || s.match.over || !s.match.runners.some((r) => r.id === u.id && !r.result)))
        continue;
      const elapsed = track ? (time - s.match.start) / 1000 : 0;
      if (track && Math.abs(elapsed - p[16]) > 0.45) continue;
      const z = track ? -trackDistance(p, courses[s.match.course], elapsed) : p[1];
      const body = { u, x: p[0], z, y: p[3], track, rolling: p[12] > 0 || p[21] > 0 };
      const prev = s.previous.get(u.id);
      // Reject teleports, transitions between modes and stale positions.
      if (prev && prev.track === track && Math.hypot(prev.x - body.x, prev.z - body.z) < 5) body.prev = prev;
      bodies.push(body);
    }
    s.previous.clear();
    const hit = (a, x, z, force) => {
      s.lock.set(a.u.id, time + (force >= 14 ? 1370 : 980));
      const event = { seq: ++s.sequence, x, z, force, round: a.track ? s.match.key : "" };
      s.impulses.set(a.u.id, { event, expires: time + 550 });
      if (a.u.id === 0) {
        bumpPlayer(x, z, force);
        Object.assign(a.u, posePacket());
      }
    };
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      if (!a.prev || s.lock.get(a.u.id) > time) continue;
      for (const b of bodies.slice(i + 1)) {
        if (!b.prev || a.track !== b.track || s.lock.get(b.u.id) > time) continue;
        const dx = a.prev.x - b.prev.x,
          dz = a.prev.z - b.prev.z;
        const vx = a.x - b.x - dx,
          vz = a.z - b.z - dz;
        const speed2 = vx * vx + vz * vz;
        const closing = -(dx * vx + dz * vz);
        const power = a.rolling || b.rolling;
        if (a.track && !power && Math.abs(vx) < 0.02) continue;
        // A shared starting lane or two idle classmates should not set each other off.
        if (speed2 < 0.001 || closing <= 0) {
          if (!power || Math.hypot(dx, dz) > (a.track ? 0.65 : 0.45)) continue;
        }
        const t = clamp(closing / (speed2 || 1), 0, 1);
        const height = (a.y - b.y) * t + (a.prev.y - b.prev.y) * (1 - t);
        if (Math.hypot(dx + t * vx, dz + t * vz, height) > 1.58) continue;
        // First contact, not the previous packet's centre line, sets the angle
        // of a glancing hit. Both players receive opposite normals.
        const entry = clamp(
          t -
            Math.sqrt(
              Math.max(0, 1.58 ** 2 - height ** 2 - (dx + t * vx) ** 2 - (dz + t * vz) ** 2) / (speed2 || 1),
            ),
          0,
          t,
        );
        const cx = dx + entry * vx,
          cz = dz + entry * vz;
        const d = Math.hypot(cx, cz);
        let nx = d > 0.02 ? cx / d : -1,
          nz = d > 0.02 ? cz / d : 0;
        // On a narrow track, turn a rear impact into a sideways nudge.
        if (a.track) {
          nx = Math.abs(nx) < 0.2 ? -1 : Math.sign(nx);
          nz = 0;
        }
        const strength = (self, other) => (other.rolling ? (self.rolling ? 14 : 17) : self.rolling ? 8 : 5);
        hit(a, nx, nz, strength(a, b));
        hit(b, -nx, -nz, strength(b, a));
        break;
      }
    }
    for (const { u, x, z, y, track } of bodies) s.previous.set(u.id, { x, z, y, track });
    for (const [id, item] of s.impulses) if (time >= item.expires) s.impulses.delete(id);
  }
  // The classroom relay can deliver a snapshot more than once. Consume each impulse once.
  function applyImpulse(s, event) {
    if (
      !event ||
      !Number.isSafeInteger(event.seq) ||
      event.seq <= s.lastImpulse ||
      ![event.x, event.z, event.force].every(Number.isFinite) ||
      Math.hypot(event.x, event.z) > 1.001 ||
      event.force < 0 ||
      event.force > 17
    )
      return;
    s.lastImpulse = event.seq;
    if (event.release && race.active) return;
    if (event.release && !panel.open && !air && !travel) {
      jumpState.y = carryHeight;
      point.y = eyeHeight + carryHeight;
    }
    if (event.round === (racing() ? race.match : "")) bumpPlayer(event.x, event.z, event.force);
  }
  function tick(s) {
    if (session !== s) return;
    if (lan && now() - s.last > 14000) return disconnect("课堂连接已中断，请检查 Wi-Fi 后重新扫码。");
    if (!s.owner) {
      if (s.joined && now() - s.last > 14000) return disconnect("房主暂时没有响应，请重新加入。");
      const packet = {
        ...posePacket(),
        action: s.request,
        name: nickname,
        t: now(),
        ready: s.prepared,
        round: s.match?.key || "",
        result: s.result,
      };
      if (lan) s.lanTick(packet);
      else send(s.link, packet);
      return;
    }
    if (!s.joined) {
      if (lan) s.lanTick({});
      return;
    }
    Object.assign(s.people[0], posePacket());
    for (const [c, item] of s.links)
      if (now() - item.last > 14000) {
        drop(s, c);
        c.close();
      }
    const m = s.match;
    if (m && !m.over) {
      if (now() > m.start + duration(m.course) * 1000 + 6500)
        for (const u of m.runners) u.result ??= { quit: true };
      m.over = m.runners.every((u) => u.result);
    }
    managePairs(s);
    contacts(s);
    for (const [c, item] of s.links)
      if (item.person)
        send(c, {
          ts: now(),
          echo: item.t,
          id: item.person.id,
          impulse: s.impulses.get(item.person.id)?.event,
          people: s.people,
          pairs: s.pairs,
          course: s.course,
          match: s.match,
        });
    if (lan) s.lanTick(s.publish());
    updatePanel();
  }
  function meet(id) {
    const u = roster().find((p) => p.id === id);
    if (!u || race.active) return;
    if (panel.open) panel.close();
    const [x, z] = u.state;
    const slot = (session.id + 1) % max,
      side = slot % 2 ? 1 : -1;
    clearGoal();
    syncMode(false);
    const target = land(
      x + side * (1.7 + Math.floor(slot / 8) * 1.55),
      z - 2 - Math.floor((slot % 8) / 2) * 1.55,
    );
    const direction = Math.atan2(x - target.x, target.z - z);
    heading = PI - direction;
    glide(target, direction - 0.27, -0.06, 0.72, 2);
  }
  function button() {
    $("#roomLabel").textContent = active() ? "联机 " + roster().length : "联机";
    $("#roomButton").classList.toggle("joined", active());
    $("#roomButton").classList.toggle("waiting", active() && !!local()?.ready && !session.owner && !racing());
  }

  function lobby() {
    const s = session;
    if (!active() || race.active) return;
    modal(
      "联机房间",
      `<div class="roomPane roomGrid">
    <div class="roomShare">
      <b>扫码一起逛</b><button id="roomQR" title="放大二维码" aria-label="放大房间二维码"></button>
      <strong id="roomDigits">${s.code}</strong>
      <button id="copyInvite">复制邀请链接</button>
      <small>${lan ? "连接同一个 Wi-Fi，再扫码" : "也可以在「联机」里输入房间码"}</small>
    </div>
    <div class="roomRight"><div class="roomHeading"><b id="roomCount"></b><span id="roomMode"></span></div>
     <div id="classmates"></div>
     <div id="challenge"></div>
     <div class="roomRow"><button id="leaveRoom">${s.owner ? "解散房间" : "退出房间"}</button><button class="roomPrimary" id="backCampus">回到校园</button></div>
    </div></div>`,
    );
    const qr = qrcode(0, "M");
    qr.addData(invite());
    qr.make();
    $("#roomQR").innerHTML = qr.createSvgTag({ cellSize: 8, margin: 32, scalable: true });
    $("#roomQR").onclick = () => {
      const zoom = panel.classList.toggle("bigCode");
      $("#roomQR").title = zoom ? "缩小二维码" : "放大二维码";
      $("#roomQR").setAttribute("aria-label", $("#roomQR").title);
    };
    $("#copyInvite").onclick = async () => {
      const url = invite();
      try {
        await navigator.clipboard.writeText(url);
        $("#copyInvite").textContent = "已复制链接";
      } catch {
        if (!$("#copyInvite")) return;
        const field = document.createElement("input");
        field.readOnly = true;
        field.value = url;
        $("#copyInvite").replaceWith(field);
        field.select();
        try {
          document.execCommand("copy");
        } catch {}
      }
    };
    $("#leaveRoom").onclick = () => {
      if (s.owner && s.people.length > 1 && $("#leaveRoom").textContent === "解散房间") {
        $("#leaveRoom").textContent = "确认解散";
        return;
      }
      disconnect();
    };
    $("#backCampus").onclick = () => panel.close();
    updatePanel();
  }
  function element(tag, txt, cls = "") {
    const el = document.createElement(tag);
    el.textContent = txt;
    el.className = cls;
    return el;
  }
  function updatePanel() {
    const s = session;
    if (!active()) return;
    button();
    if (racing()) liveRank();
    if (!panel.open) return;
    if ($("#teamBoard")) return results();
    if (!$("#classmates")) return;
    const data = JSON.stringify([
      s.people.map((p) => [p.id, p.name, p.ready]),
      s.prepared,
      s.course,
      s.signaling,
      s.match?.key,
      s.match?.over,
    ]);
    if ($("#classmates").dataset.frame === data) return;
    $("#classmates").dataset.frame = data;
    $("#roomCount").textContent = "在线同学 · " + s.people.length + "/" + max;
    $("#roomMode").textContent = lan ? "同一 Wi-Fi" : s.signaling === false ? "正在恢复邀请" : "在线房间";
    const m = s.match,
      busy = m && !m.over;
    const list = $("#classmates"),
      scroll = list.scrollTop;
    list.replaceChildren();
    for (const p of s.people) {
      const row = element("div", "", "friend");
      const badge = element("i", Array.from(clean(p.name))[0] || "友");
      badge.style.background = color(p.id);
      const name = element("span", p.name + (p.id === s.id ? "（我）" : ""));
      const state = element(
        "small",
        busy && m.runners.some((u) => u.id === p.id)
          ? "比赛中"
          : p.id === 0
            ? "房主"
            : p.ready
              ? "已准备"
              : "漫游中",
      );
      if (p.ready) state.className = "prepared";
      row.append(badge, name, state);
      if (p.id !== s.id && !busy) {
        const move = element("button", "集合");
        move.onclick = () => meet(p.id);
        row.append(move);
      }
      list.append(row);
    }
    list.scrollTop = scroll;
    const box = $("#challenge");
    box.replaceChildren();
    const row = element("div", "", "roomHeading");
    row.append(element("b", busy ? "比赛进行中" : "组队跑酷"));
    if (m?.over) {
      const see = element("button", "上轮排名");
      see.onclick = board;
      row.append(see);
    }
    box.append(row);
    const routes = element("div", "", "roomRow");
    courses.slice(0, 2).forEach((c, i) => {
      const b = element("button", c.name + " " + c.length + "m");
      b.classList.toggle("chosen", i === s.course);
      b.disabled = busy || !s.owner;
      b.onclick = () => {
        s.course = i;
        updatePanel();
      };
      routes.append(b);
    });
    box.append(routes);
    const n = s.people.filter((u) => u.ready).length;
    const start = element(
      "button",
      busy
        ? "本轮已开跑"
        : s.owner
          ? n > 1
            ? "一起开跑 · " + n + " 人"
            : "等待同学准备"
          : s.prepared
            ? "已准备 · 点击取消"
            : "准备参赛",
      "roomPrimary",
    );
    start.id = "startTogether";
    start.disabled = busy || (s.owner && n < 2);
    start.onclick = () => {
      if (s.owner) launch();
      else {
        s.prepared = !s.prepared;
        tick(s);
        updatePanel();
      }
    };
    box.append(
      start,
      element(
        "small",
        busy
          ? "本轮结束后即可参加下一轮。"
          : s.owner
            ? "保持页面在前台。上滑跳跃，二次上滑双跳，下滑滑铲。"
            : "准备后自动集合。左右滑换道，上滑跳跃，二次上滑双跳，下滑滑铲。",
      ),
    );
  }
  const duration = (id) => {
    const c = courses[id];
    return courseDuration(c);
  };
  function launch() {
    const s = session;
    if (!s?.owner || (s.match && !s.match.over)) return;
    const runners = s.people.filter((p) => p.ready).map(({ id, name }) => ({ id, name }));
    if (runners.length < 2) return;
    s.match = { course: s.course, key: token(), runners, start: now() + 4600, over: false };
    for (const u of s.people) u.ready = u.id === 0;
    begin(s);
    tick(s);
  }
  function begin(s) {
    if (panel.open) panel.close();
    const m = s.match;
    s.pairs = [];
    s.request = null;
    s.lock.clear();
    s.impulses.clear();
    s.previous.clear();
    startRace(m.course, m.key);
    race.launch = m.start - s.offset;
    race.count = Math.max(0, (race.launch - now()) / 1000);
    $("#pauseRun").innerHTML = icon("close");
    $("#pauseRun").title = "退出本轮";
    $("#pauseRun").setAttribute("aria-label", "退出本轮");
    $("#runName").textContent = "联机 · " + race.route.length + "m";
    raceHUD();
  }
  function record(s, id, r) {
    const m = s.match;
    if (!m || r.key !== m.key || m.over) return;
    const u = m.runners.find((p) => p.id === id);
    if (!u || u.result) return;
    if (r.quit) {
      u.result = { quit: true };
      return;
    }
    const { stars, hits, time } = r,
      limit = (courses[m.course].length / sectorLength) * 34;
    if (
      !Number.isFinite(time) ||
      time < duration(m.course) / 1.52 ||
      time > duration(m.course) + 0.2 ||
      now() < m.start + time * 1000 - 650 ||
      ![stars, hits].every((n) => Number.isInteger(n) && n >= 0) ||
      stars / 2 + hits > limit
    )
      return;
    u.result = { stars, hits, time, score: +(time + hits * 2 - stars * 0.2).toFixed(2) };
  }
  function finish(quit = false) {
    const s = session;
    if (!s || !race.match) return;
    const result = { quit, key: race.match, time: race.time, hits: race.hits, stars: race.stars };
    if (s.owner) record(s, 0, result);
    else s.result = result;
    tick(s);
    board();
  }
  function withdraw() {
    if (panel.open || race.phase === "end") return;
    raceDialog("要退出本轮吗？", "<p>联机比赛不会暂停。退出后，这一轮会记为未完赛。</p>", [
      ["继续比赛", () => panel.close()],
      [
        "退出本轮",
        () => {
          race.phase = "end";
          finish(true);
        },
      ],
    ]);
    panel.querySelector(".panelHead button").onclick = () => panel.close();
  }
  function board() {
    if (panel.open) panel.close();
    modal(
      "本轮排名",
      '<div class="roomPane"><div id="teamBoard"></div><div class="roomRow"><button id="againRoom">回到房间</button><button id="boardBack" class="roomPrimary">回到校园</button></div></div>',
    );
    const close = () => {
      if (race.active) leaveRace();
      else panel.close();
    };
    $("#boardBack").onclick = panel.querySelector(".panelHead button").onclick = close;
    $("#againRoom").onclick = () => {
      close();
      lobby();
    };
    results();
  }
  function sorted(m) {
    return m.runners.slice().sort((a, b) => (a.result?.score ?? Infinity) - (b.result?.score ?? Infinity));
  }
  function results() {
    const s = session,
      m = s.match,
      board = $("#teamBoard");
    const key = JSON.stringify(m);
    if (board.dataset.board === key) return;
    board.dataset.board = key;
    const route = courses[m.course];
    board.replaceChildren(
      element("b", route.name + " · " + route.length + " 米"),
      element("p", m.over ? "比赛结束 · 同分并列" : "正在等同学冲线…"),
    );
    const list = element("div", "", "resultList");
    let rank = 0,
      prev;
    sorted(m).forEach(({ name, id, result: r }, i) => {
      const row = element("div", "", "friend");
      if (id === s.id) row.classList.add("selfRow");
      if (r?.score !== prev) rank = i + 1;
      prev = r?.score;
      row.append(
        element("b", r?.score ? "#" + rank : "—"),
        element("span", name + (id === s.id ? "（我）" : "")),
      );
      if (r && !r.quit) row.append(element("small", "★ " + r.stars + " · 碰撞 " + r.hits));
      row.append(element("b", r?.quit ? "未完赛" : r ? r.score.toFixed(2) + " 秒" : "等待中"));
      list.append(row);
    });
    board.append(list, element("small", "按实际用时计分，每颗星减 0.2 秒，撞障碍加 2 秒。撞同学不罚时。"));
  }
  function liveRank() {
    const s = session,
      m = s.match;
    if (!m || race.phase === "end") return;
    let ahead = 0;
    for (const u of m.runners) {
      if (u.id === s.id || u.result?.quit) continue;
      const p = s.people.find((p) => p.id === u.id);
      if (
        p &&
        (u.result ||
          (race.dist - p.state[13]) / race.speed +
            (p.state[8] - race.hits) * 2 -
            (p.state[7] - race.stars) * 0.2 <
            -0.08)
      )
        ahead++;
    }
    $("#runName").textContent = "第 " + (ahead + 1) + " / " + m.runners.length + " 名";
  }
  function removeAvatar(a) {
    if (a.actor) wardrobe.dispose(a.actor);
    a.tag.remove();
  }
  function draw(dt) {
    const s = session;
    if (!s?.joined) return;
    const m = s.match;
    for (const [id, a] of s.avatars)
      if (!s.people.some((p) => p.id === id)) {
        removeAvatar(a);
        s.avatars.delete(id);
      }
    const board = roster().filter((u) => u.id !== s.id);
    const dist = (u) =>
      Math.hypot(u.state[0] - point.x, racing() ? u.state[13] - race.dist : u.state[1] - point.z);
    board.sort((a, b) => dist(a) - dist(b));
    let visible = 0,
      built = false;
    const nearLimit = innerWidth < 740 ? 4 : 7;
    const spacing = 1.69;
    const taken = [],
      occupied = [{ x: point.x, z: point.z, j: jumpState.y, id: s.id }];
    for (const p of board) {
      let [x, z, h, j, w, run, flying] = p.state;
      let a = s.avatars.get(p.id);
      if (!a) {
        const tag = element("div", p.name, "mateTag");
        tag.style.background = color(p.id);
        tag.hidden = true;
        document.body.append(tag);
        a = { tag, x, z, j, h, run, step: 0, last: -1500 };
        s.avatars.set(p.id, a);
      }
      const runner = m && !m.over && m.runners.find((u) => u.id === p.id && !u.result);
      const hidden = flying || !!runner !== racing() || dist(p) > 95;
      a.tag.hidden = true;
      if (a.actor) a.actor.g.visible = false;
      if (hidden) continue;
      if (racing()) {
        if (z < startZ - courses[m.course].length - 1 || z > startZ + 1 || Math.abs(x) > 5) continue;
        if (p.state[13] < 0 || Math.floor(p.state[13] / sectorLength) !== race.section) continue;
        z = point.z + race.dist - trackDistance(p.state, race.route, race.time);
      }
      const job = role(p.id);
      if (job === "rider") {
        const base = s.people.find((v) => v.id === pairFor(s, p.id).base);
        if (base.id === s.id) {
          x = point.x;
          z = point.z;
          h = heading;
        } else {
          x = base.state[0];
          z = base.state[1];
          h = base.state[2];
        }
        [x, z, j] = raise(pairFor(s, p.id), x, z);
      }

      const lerp = job
        ? 1
        : Math.hypot(a.x - x, a.z - z) > 8
          ? 1
          : 1 - Math.exp(-dt * (p.state[18] ? 36 : 24));
      a.x += (x - a.x) * lerp;
      a.z = racing() ? z : a.z + (z - a.z) * lerp;
      a.j += (j - a.j) * lerp;
      a.h += shortest(h - a.h) * lerp;
      let pxWorld = a.x,
        pzWorld = a.z;
      // Avoid stacking faces during interpolation. Preserve the actual contact
      // direction and let a jump pass directly over another player.
      for (const other of occupied) {
        if (job && pairFor(s, p.id) === pairFor(s, other.id)) continue;
        const dx = pxWorld - other.x,
          dz = pzWorld - other.z;
        const gap = Math.hypot(dx, dz),
          dy = a.j - other.j;
        if (Math.hypot(gap, dy) >= spacing) continue;
        const len = Math.sqrt(spacing * spacing - dy * dy);
        const side = p.id > other.id ? 1 : -1;
        const offset = gap > 0.05 && !(racing() && Math.abs(dx) < 0.25 && gap < 0.75);
        const tx = other.x + len * (offset ? dx / gap : side);
        const tz = other.z + len * (offset ? dz / gap : 0);
        if (racing()) pxWorld = clamp(tx, -4.13, 4.13);
        else if (!blocked(tx, tz, a.j)) pxWorld = tx;
        if (racing() || !blocked(tx, tz, a.j)) pzWorld = tz;
      }
      occupied.push({ x: pxWorld, z: pzWorld, j: a.j, id: p.id });
      const v = new V(pxWorld, 2.42 + a.j, pzWorld).add(raceOrigin()).project(camera);
      const px = ((v.x + 1) * innerWidth) / 2,
        py = ((1 - v.y) * innerHeight) / 2;
      if (!job && (v.z < 0 || v.z >= 1 || px < 0 || py > innerHeight || px > innerWidth || py < 0)) continue;
      if (job !== "base" && !taken.some(([x, y]) => Math.abs(x - px) < 86 && Math.abs(y - py) < 28)) {
        taken.push([px, py]);
        a.tag.hidden = false;
        a.tag.style.transform =
          "translate(-50%,-100%) translate(" + Math.round(px) + "px," + Math.round(py) + "px)";
      }
      if (dist(p) > 38 || visible++ >= nearLimit) continue;
      const key = p.look.join("-");
      if (key !== a.key && !built && now() - a.last > 1200) {
        if (a.actor) wardrobe.dispose(a.actor);
        a.actor = wardrobe.friend(p.look);
        world.add(a.actor.g);
        a.key = key;
        a.last = now();
        built = true;
      }
      if (!a.actor) continue;
      const actor = a.actor;
      actor.g.visible = true;
      actor.g.position.set(pxWorld, 0.055 + a.j, pzWorld);
      if (racing()) {
        // Remote animation samples arrive later than local contacts. Hide only
        // the overlapping obstacle on this client while a runner clears it.
        for (const row of race.model.rows) {
          if (!row.passed || Math.abs(row.center - p.state[13]) > 1.55) continue;
          for (const part of row.parts) {
            const d = Math.abs(pxWorld - part.userData.lane);
            if (
              d < 2.48 &&
              (barrierTouches(part.userData.kind, a.j, p.state[9]) ||
                (part.userData.kind === "v" && (d > 0.96 || p.state[9] > 0.72 || p.state[9] < 0.11)))
            )
              part.visible = false;
          }
        }
      }
      actor.g.rotation.y = a.h;
      a.run += (run - a.run) * (1 - Math.exp(-12 * dt));
      const top = racing() ? 0 : walkHeight(pxWorld, pzWorld);
      const lift = Number.isFinite(top) ? Math.max(0, a.j - top) : a.j;
      a.step += dt * (10 + 4 * a.run) * w;
      pose(actor, a.step, w, a.run);
      for (const arm of actor.arms) arm.shoulder.rotation.z = arm.s * (0.14 + lift * 0.26);
      for (const leg of actor.legs) {
        leg.hip.rotation.x -= lift * (leg.s > 0 ? 0.75 : 0.09);
        leg.knee.rotation.x += lift * 0.69;
      }
      actor.shadow.position.y = 0.074 - a.j;
      actor.charm.rotation.z = 0.23 + 0.35 * Math.sin(a.step);
      if (racing()) {
        actor.g.position.add(raceOrigin());
        runPose(actor, p.state[9], p.state[10], p.state[11]);
      }
      wardrobe.drape(actor, !racing() && w < 0.09 && !a.j && !p.state[12]);
      const [, force, direction, height] = p.state.slice(17);
      const b = force ? rebound(Math.sin(direction), Math.cos(direction), force, height, racing()) : null;
      if (b) {
        b.age = p.state[17];
        b.y = a.j;
      }
      wardrobe.roll(actor, p.state[12], p.state[14], b);
      actionPose(actor, p.state[21], job);
      tossPose(actor, p);
    }
  }
  function map(ctx) {
    if (!active() || racing()) return;
    for (const p of roster())
      if (p.id !== session.id) {
        ctx.beginPath();
        ctx.arc(p.state[0], p.state[1], 4.2, 0, tau);
        ctx.fillStyle = color(p.id);
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = "white";
        ctx.stroke();
      }
  }
  function init() {
    $("#roomButton").onclick = () => show();
    panel.addEventListener("close", () => {
      panel.classList.remove("bigCode");
      if (session && !session.joined && !panel.open) disconnect();
    });
    window.addEventListener("pagehide", () => {
      if (session) disconnect();
    });
    if (validCode(pageCode()) || teacher) show();
  }
  return {
    init,
    show,
    active,
    racing,
    draw,
    map,
    finish,
    withdraw,
    lobby,
    role,
    lift,
    follow,
    actionHUD,
    tossPose,
  };
})();
