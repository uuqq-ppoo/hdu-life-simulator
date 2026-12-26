"use strict";
const $ = (s) => document.querySelector(s);
const app = $("#app"),
  pop = $("#popup"),
  bgm = $("#bgm");
const icons = {
  cap: "M2 9l10-5 10 5-10 5z M6 11v6q6 4 12 0v-6M22 9v7",
  book: "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14M5 9l4 1m6 0 4-1",
  map: "M2 6l6-3 8 3 6-3v15l-6 3-8-3-6 3z M8 3v15m8-12v15",
  full: "M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5",
  exit: "M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6",
  music:
    "M9 17V5l12-2v12M9 17a3.4 2.7 0 1 1-6.8 0 3.4 2.7 0 1 1 6.8 0M21 15a3.4 2.7 0 1 1-6.8 0 3.4 2.7 0 1 1 6.8 0",
  mute: "M9 17V9m0-4 12-2v11M9 17a3.4 2.7 0 1 1-6.8 0 3.4 2.7 0 1 1 6.8 0M17 17.5a3 2.5 0 0 1-2.5-3M3 2l19 20",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3.1 3 0 1 1 4.7 2.6q-1.7 1-1.7 2.4M12 17h.02",
  next: "M9 5l7 7-7 7",
  back: "M20 12H4m7-7-7 7 7 7",
  close: "M6 6l12 12m0-12L6 18",
  tick: "M4 13l5 5L20 6",
  replay: "M3 4v6h6M3 10a9 9 0 1 1 2 8",
  down: "M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5",
  house: "M2 11l10-8 10 8M5 9v12h14V9m-9 12v-7h4v7",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v1m0 18v1m10-10h-1M3 12H2M5 5l1 1m12 12 1 1m0-14-1 1M6 18l-1 1",
  cup: "M3 5h14v10q-7 7-14 0zM17 7h2a3 3 0 0 1 0 6h-2M3 21h16",
  chip: "M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3m0 14v3m-6-3v3M2 9h3m-3 6h3m14 0h3m-3-6h3",
  run: "M3 19h18v-3l-6-2L8 6 6 10H3zm0-3h12m-5-4 2-2",
  flag: "M5 22V3q4-2 8 0t7 0v10q-3 2-7 0t-8 0",
};
const icon = (k) =>
  `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
const btn = (action, label, key = "", cls = "mini") =>
  `<button class="${cls}" data-do="${action}">${key ? icon(key) : ""}${label}</button>`;
const round = (action, key, label) =>
  `<button class="round" data-do="${action}" title="${label}" aria-label="${label}">${icon(key)}</button>`;
function get(k, d) {
  try {
    return JSON.parse(localStorage.getItem("hdu1." + k)) ?? d;
  } catch {
    return d;
  }
}
function save(k, d) {
  try {
    localStorage.setItem("hdu1." + k, JSON.stringify(d));
  } catch {}
}
let mode = "",
  progress = get("story-v2", { picks: [], reveal: false }),
  stamps = get("stamps", []),
  timer;
function toast(t) {
  const n = $("#notice");
  n.textContent = t;
  n.className = "show";
  clearTimeout(timer);
  timer = setTimeout(() => (n.className = ""), 2600);
}
function tools() {
  $("#tools").innerHTML =
    round("music", bgm.paused ? "mute" : "music", bgm.paused ? "开启音乐" : "暂停音乐") +
    round("help", "help", "玩法说明") +
    (document.fullscreenEnabled
      ? round(
          "full",
          document.fullscreenElement ? "exit" : "full",
          document.fullscreenElement ? "退出全屏" : "全屏",
        )
      : "");
}
function screen(m, title) {
  mode = m;
  document.body.className = m;
  pop.close();
  app.innerHTML = "";
  window.scrollTo(0, 0);
  $("#brand").innerHTML =
    m === "home"
      ? `<div class="wordmark">${icon("cap")}<div>杭州电子科技大学<small>HANGZHOU DIANZI UNIVERSITY</small></div></div>`
      : btn("home", title, "back", "return");
  tools();
}
function modal(title, content) {
  pop.innerHTML = round("close", "close", "关闭") + `<h2 id="popTitle">${title}</h2>` + content;
  if (!pop.open) pop.showModal();
}
function home() {
  screen("home");
  const petals = Array.from(
    { length: 11 },
    (_, i) =>
      `<i style="left:${i * 10}%;animation-duration:${10 + (i % 5) * 2}s;animation-delay:-${((i * 7.2) % 13) + 1}s"></i>`,
  ).join("");
  app.innerHTML = `<div class="petals" aria-hidden="true">${petals}</div>
 <section class="menu"><div class="logo">
 <h1>杭电人生</h1>
 <svg class="trail" viewBox="0 0 500 50" aria-hidden="true"><path fill="#ffcd50" d="M5 42Q170 2 468 17Q198 18 27 46L35 42Z"/><path d="M59 46Q196 18 405 19Q216 23 59 46" fill="#ffd465"/></svg>
 <img src="plane.svg" alt=""><svg class="flight" viewBox="0 0 120 80" aria-hidden="true"><path d="M12 55C33 17 79 50 49 62S48 2 104 7" stroke-dasharray="5 5" fill="none" stroke="currentColor" stroke-width="2"/></svg>
 <div class="sub">HDU LIFE SIMULATOR</div></div>
 <div class="modes">
 ${[
   ["story", "book", "课堂剧情", "全班投票 · 一起过四年"],
   ["map", "map", "校园漫游", "自由探索 · 收集校园印章"],
 ]
   .map(
     ([a, i, t, d]) =>
       `<button data-do="${a}" class="mode">${icon(i)}<span>${t}<small>${d}</small></span>${icon("next")}</button>`,
   )
   .join("")}
 </div></section>
 <footer>${btn("about", "回访母校特别篇", "cap", "credit")}${btn("share", "课后扫码", "map", "credit")}</footer>`;
}
const semester = (n) => "大" + "一二三四"[n >> 1] + " · " + (n % 2 ? "下" : "上") + "学期";
function scores() {
  const s = [0, 0, 0, 0];
  progress.picks.forEach((p, i) => {
    const o = scenes[i][3][p];
    s[o[2]] += 2;
    s[o[3]]++;
  });
  return s;
}
function startStory() {
  const n = progress.picks.length;
  if (!n) return story();
  modal(
    "继续这段大学生活？",
    `<p>上次进度 · ${n === 8 && !progress.reveal ? "已毕业" : semester(n - Number(progress.reveal))}</p><div class="row">${btn("reset", "重新开始", "replay")}${btn("continue", "继续剧情", "book", "primary")}</div>`,
  );
}
function story() {
  screen("story", "课堂剧情");
  save("story-v2", progress);
  const { picks, reveal } = progress,
    n = picks.length - Number(reveal);
  if (n === 8) return graduate();
  const [title, img, body, choices, q] = scenes[n],
    last = choices[picks[n]];
  const from = scenes[n][5] ?? n - 1;
  const memory = body.includes("@") ? scenes[from][3][picks[from]][4] : "";
  app.innerHTML = `<div class="scenery scene${img}"></div><section class="episode">
 <div class="chapter"><b>${semester(n)}</b><div class="steps">${scenes.map((_, i) => `<i class="${i <= n ? "past" : ""}"></i>`).join("")}</div>0${n + 1} / 08</div>
 <h1>${title}</h1><p>${body.replace("@", memory)}</p>
 ${
   reveal
     ? `<div class="outcome"><b>${icon("tick")} ${last[0]}</b><p>${last[1]}</p></div>
 <details class="ask"><summary>问问大家</summary><p>${q}</p></details>`
     : `<div class="options">${choices.map(([label], i) => btn("pick" + i, `<i>${"ABC"[i]}</i>${label}${icon("next")}`, "", "option")).join("")}</div>`
 }
 <div class="row endrow">${picks.length ? btn("undo", reveal ? "重选" : "上一步", "back", "plain") : "<span></span>"}
 ${reveal ? btn("next", n === 7 ? "查看毕业纪念卡" : "下一学期", "next", "primary") : "<small>举手表决后，点击选项或按 A / B / C</small>"}</div></section>`;
}
function choose(k) {
  if (progress.reveal || progress.picks.length >= 8) return;
  progress.picks.push(k);
  progress.reveal = true;
  story();
}
function undo() {
  progress.picks.pop();
  progress.reveal = false;
  story();
}
function graduate() {
  const score = scores(),
    top = score.indexOf(Math.max(...score)),
    [title, text] = endings[top];
  app.innerHTML = `<div class="scenery scene3"></div><section class="episode grad"><div class="tag">HDU　/　毕业纪念卡</div><h1>${title}</h1><p>${text}</p>
 <div class="bars">${traits.map((t, i) => `<span>${t}</span><div><i style="width:${score[i] * 6.25}%"></i></div><b>${score[i]}</b>`).join("")}</div>
 <div class="row">${btn("history", "四年回顾", "book")}${btn("card", "保存纪念卡", "down", "primary")}</div>
 <div class="row endrow">${btn("reset", "再玩一次", "replay", "plain")}${btn("share", "课后扫码", "cap", "plain")}${btn("map", "去校园漫游", "map", "plain")}</div></section>`;
}
function historyList() {
  modal(
    "四年回顾",
    progress.picks
      .map((p, i) => `<p class="memory"><b>${semester(i)}</b>　${scenes[i][3][p][0]}</p>`)
      .join(""),
  );
}
function card() {
  const campus = mode === "map",
    score = scores();
  const c = document.createElement("canvas");
  c.width = 1080;
  c.height = 1440;
  const g = c.getContext("2d");
  const fill = (x, y, w, h, color) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  const write = (s, x, y, n, color = "#103763") => {
    g.fillStyle = color;
    g.font = "bold " + n + "px sans-serif";
    g.fillText(s, x, y, 990);
  };
  fill(0, 0, 1080, 1440, "#ecf8ff");
  const sky = g.createLinearGradient(0, 0, 1080, 670);
  sky.addColorStop(0, "#1767d7");
  sky.addColorStop(1, "#43bded");
  fill(0, 0, 1080, 510, sky);
  g.fillStyle = "#ffdb82";
  g.beginPath();
  g.arc(856, 280, 128, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#fff";
  g.beginPath();
  g.moveTo(685, 256);
  g.lineTo(1000, 143);
  g.lineTo(829, 388);
  g.lineTo(791, 292);
  g.lineTo(958, 174);
  g.lineTo(771, 284);
  g.fill();
  write("H D U   /   杭 电 人 生", 62, 100, 36, "white");
  write(campus ? "校园漫游家" : endings[score.indexOf(Math.max(...score))][0], 62, 300, 82, "white");
  write(
    campus
      ? "下沙校园 · 8 枚印章"
      : "毕业纪念 · " + traits.map((t, i) => t + " " + score[i]).join("   "),
    62,
    430,
    36,
    "white",
  );
  spots.forEach(([name], i) => {
    const y = 620 + i * 91;
    write("0" + (i + 1), 68, y, 34, "#3684de");
    write(campus ? name + "   ✓" : semester(i) + "　" + scenes[i][3][progress.picks[i]][0], 162, y, 36);
  });
  write("杭州电子科技大学   /   回访母校特别篇", 62, 1370, 36, "#2476b5");
  const a = document.createElement("a");
  a.download = "杭电人生-" + (campus ? "校园漫游" : "毕业纪念") + ".png";
  a.href = c.toDataURL();
  a.click();
}
let x = 50,
  y = 70,
  route = [],
  near = -1,
  active = 0,
  frame,
  held = new Set();
const dist = (a, b) => Math.hypot((x - a) * 1.6, y - b);
function campus() {
  screen("map", "校园漫游");
  cancelAnimationFrame(frame);
  held.clear();
  route = [];
  near = -1;
  app.innerHTML = `<div id="field"><div id="world" aria-label="下沙校园示意图">
 ${spots.map(([name, a, b], i) => `<button class="pin" style="left:${a}%;top:${b}%" data-do="walk${i}"></button>`).join("")}
 <div id="duck"><svg viewBox="0 0 70 76" aria-hidden="true"><ellipse fill="#1b335955" cx="34" cy="70" rx="25" ry="5"/>
 <g stroke="#643b26" stroke-width="2.2" stroke-linejoin="round">
 <path fill="#ff9925" d="M33 64Q5 61 19 71L34 69 49 72Q62 68 41 63Z"/>
 <path fill="#ffdf40" d="M22 40Q21 50 5 44Q6 67 33 67Q60 67 53 44Z"/>
 <path fill="#4784ee" d="M19 43L9 53 24 50Q45 60 52 44Z"/>
 <path fill="#ffd730" d="M14 27C13 0 60 2 59 31Q65 50 37 49Q9 49 14 27Z"/>
 <path fill="#f99432" d="M42 36Q46 27 52 32Q71 36 52 40Q43 42 42 36Z"/>
 <path fill="#1b3f76" d="M19 14L21 23Q33 17 49 21L51 12Z M7 13L31 2 61 9 35 17Z"/><path fill="none" d="M10 13V26"/>
 <path fill="#ffe85f" d="M30 55Q28 61 18 56"/></g>
 <g fill="#41292d"><ellipse cx="36" cy="31" rx="2.8" ry="4.2"/><ellipse cx="55" cy="29" rx="2.4" ry="3.5"/></g>
 <ellipse fill="#ff9675" cx="28" cy="38" rx="5" ry="3"/></svg></div></div></div>
 <div class="mapbar"><span id="tip">点地点前往 · 方向键移动</span>${btn("album", "", "book", "primary")}</div>`;
  stampUI();
  place(true);
  $("#world").addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    const b = $("#world").getBoundingClientRect();
    route = [[((e.clientX - b.left) * 100) / b.width, ((e.clientY - b.top) * 100) / b.height, -1]];
  });
  let prev = performance.now();
  function update(t) {
    if (mode !== "map") return;
    const step = Math.min(0.05, (t - prev) / 1000) * 44;
    prev = t;
    let dx = Number(held.has("right")) - Number(held.has("left")),
      dy = Number(held.has("down")) - Number(held.has("up"));
    let moving = false;
    if (!pop.open && (dx || dy || route.length)) {
      let done = -1;
      if (dx || dy) {
        route = [];
        dx /= 1.6;
      } else {
        const [a, b, dest] = route[0];
        dx = a - x;
        dy = b - y;
        if (dist(a, b) <= step) {
          x = a;
          y = b;
          dx = dy = 0;
          route.shift();
          done = dest;
        }
      }
      const scale = step / (Math.hypot(dx * 1.6, dy) || 1);
      x = Math.max(3, Math.min(97, x + dx * scale));
      y = Math.max(8, Math.min(98, y + dy * scale));
      if (dx) $("#duck").style.setProperty("--face", dx < 0 ? -1 : 1);
      place();
      moving = true;
      if (done >= 0) quiz(done);
    }
    $("#duck").classList.toggle("walking", moving);
    frame = requestAnimationFrame(update);
  }
  frame = requestAnimationFrame(update);
}
function place(center = false) {
  const d = $("#duck"),
    f = $("#field");
  d.style.left = x + "%";
  d.style.top = y + "%";
  if (f.scrollWidth > f.clientWidth) {
    const px = (f.scrollWidth * x) / 100 - f.scrollLeft;
    if (center || px < 60 || px > f.clientWidth - 60) f.scrollLeft += px - f.clientWidth / 2;
  }
  const closest = spots.findIndex((s, i) => dist(s[3], s[4]) < 9 || dist(s[1], s[2]) < 10);
  if (closest !== near || center) {
    near = closest;
    $("#tip").innerHTML =
      near < 0
        ? innerWidth < 760
          ? "左右滑动地图 · 点地点前往"
          : "点地点前往 · 方向键移动"
        : btn("visit", "进入" + spots[near][0] + " ↵", "flag", "mini");
  }
}
function travel(i) {
  pop.close();
  const s = spots[i];
  route = dist(s[3], s[4]) > 30 && dist(50, 48) > 8 ? [[50, 48, -1]] : [];
  route.push([s[3], s[4], i]);
}
function stampUI() {
  document.querySelectorAll(".pin").forEach((el, i) => {
    const got = stamps.includes(i);
    el.classList.toggle("got", got);
    el.innerHTML = icon(got ? "tick" : spots[i][5]) + spots[i][0];
  });
  $("[data-do=album]").innerHTML = icon("book") + "印章册 " + stamps.length + " / 8";
}
function quiz(i) {
  if (i < 0) return;
  route = [];
  held.clear();
  active = i;
  const s = spots[i];
  if (stamps.includes(i)) {
    modal(
      s[0] + " · 已点亮",
      `<p>${s[6]}</p><p>${s[9]}</p>${btn("album", "查看印章册", "book", "primary")}`,
    );
    return;
  }
  modal(
    s[0] + " · 校园挑战",
    `<p>${s[6]}</p><div class="options">${s[7].map((o, j) => btn("answer" + j, `<i>${"ABC"[j]}</i>${o}`, "", "option")).join("")}</div><div id="feedback" role="status"></div>`,
  );
}
function answer(i) {
  const s = spots[active];
  if (i !== s[8]) {
    $("[data-do=answer" + i + "]").disabled = true;
    $("#feedback").textContent = "差一点，再选一次。";
    return;
  }
  if (!stamps.includes(active)) stamps.push(active);
  save("stamps", stamps);
  stampUI();
  modal(
    "获得「" + s[0] + "」印章",
    `<p>${s[9]}</p><p>已收集 ${stamps.length} / 8 枚印章</p>` +
      (stamps.length === 8
        ? btn("album", "领取漫游纪念卡", "cap", "primary")
        : btn("close", "继续漫游", "map", "primary")),
  );
}
function album() {
  modal(
    "校园印章册 · " + stamps.length + " / 8",
    `<div class="stampgrid">${spots.map((s, i) => btn("walk" + i, s[0], s[5], stamps.includes(i) ? "stamp lit" : "stamp")).join("")}</div><p>点选印章，让小黄鸭带你去这个地点。</p>` +
      (stamps.length === 8
        ? btn("card", "保存漫游纪念卡", "down", "primary") + btn("clear", "再逛一次", "replay", "plain")
        : ""),
  );
}
window.addEventListener("resize", () => {
  if (mode === "map") place(true);
});
function help() {
  modal(
    "玩法说明",
    "<h3>课堂剧情</h3><p>邀请同学举手表决，由主持人点击选项或按 A / B / C。按回车继续，按退格键撤回。点击「问问大家」可以展开讨论题。八个学期后，保存全班的毕业纪念卡。</p><h3>校园漫游</h3><p>点击地点名让小黄鸭带路，或点地图自由走动。手机上可左右滑动地图。电脑上用方向键或 WASD 移动，靠近地点按回车。答对问题收集印章。</p><p>进度保存在当前浏览器中。按 Esc 可关闭弹窗。</p>" +
      btn("close", "知道了", "tick", "primary"),
  );
}
const actions = {
  share: () =>
    modal(
      "课后，一起逛杭电",
      '<div class="qr"><img src="play.svg" alt="校园漫游二维码"><p>用手机扫码，直接进入校园漫游。<br>也可以在 GitHub 搜索 <b>hdu-life-simulator</b></p><a href="https://uuqq-ppoo.github.io/hdu-life-simulator/#campus" target="_blank" rel="noopener">打开漫游链接 ↗</a></div>',
    ),
  home,
  story: startStory,
  continue: story,
  map: campus,
  help,
  album,
  visit: () => quiz(near),
  history: historyList,
  card,
  close: () => pop.close(),
  reset: () => {
    progress = { picks: [], reveal: false };
    story();
  },
  undo,
  next: () => {
    if (progress.reveal) {
      progress.reveal = false;
      story();
    }
  },
  full: async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      toast("请使用浏览器菜单进入全屏");
    }
  },
  music: async () => {
    try {
      bgm.volume = 0.32;
      if (bgm.paused) await bgm.play();
      else bgm.pause();
    } catch {
      toast("请检查音频文件或浏览器播放权限");
    }
    tools();
  },
  about: () =>
    modal(
      "回访母校特别篇",
      "<p>《杭电人生》是一款为高中母校宣讲设计的学生创作游戏。校园画面参考了杭州电子科技大学下沙校区，地图为艺术示意图。</p><p>剧情和角色均为虚构。游戏中的数值与学校成绩、录取及毕业要求无关。</p>" +
        btn("help", "玩法说明", "help", "primary"),
    ),
  clear: () =>
    modal(
      "重新收集印章？",
      "<p>现有八枚印章将被清空，课堂剧情进度保留。</p>" +
        btn("clearOK", "确认重置", "replay", "primary"),
    ),
  clearOK: () => {
    stamps = [];
    save("stamps", stamps);
    x = 50;
    y = 70;
    campus();
  },
};
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-do]")?.dataset.do;
  if (!a) return;
  if (a.startsWith("pick")) choose(+a.slice(-1));
  else if (a.startsWith("answer")) answer(+a.slice(-1));
  else if (a.startsWith("walk")) travel(+a.slice(-1));
  else actions[a]?.();
});
const directions = {
  arrowup: "up",
  arrowdown: "down",
  arrowleft: "left",
  arrowright: "right",
  a: "left",
  d: "right",
  w: "up",
  s: "down",
};
document.addEventListener("keydown", (e) => {
  if (pop.open || e.altKey || e.metaKey || e.ctrlKey) return;
  const k = e.key.toLowerCase();
  if (mode === "map") {
    if (directions[k]) {
      held.add(directions[k]);
      e.preventDefault();
    }
    if (k === "enter" && near >= 0 && !e.repeat) {
      e.preventDefault();
      quiz(near);
    }
  } else if (mode === "story") {
    if (k === "enter" && progress.reveal && e.target.tagName !== "SUMMARY") {
      e.preventDefault();
      if (!e.repeat) actions.next();
    }
    if (e.repeat) return;
    if (k === "backspace" && progress.picks.length) {
      e.preventDefault();
      undo();
    }
    if (["a", "b", "c"].includes(k)) choose("abc".indexOf(k));
  }
});
document.addEventListener("keyup", (e) => held.delete(directions[e.key.toLowerCase()]));
window.addEventListener("blur", () => held.clear());
document.addEventListener("fullscreenchange", tools);
if (location.hash === "#campus") campus();
else home();
