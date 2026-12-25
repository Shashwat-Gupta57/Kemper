const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const isMac = /mac/i.test(navigator.userAgentData?.platform || navigator.platform);
const modNames = { Alt: isMac ? "Option" : "Alt" };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const sleep = ms => new Promise(r => setTimeout(r, ms));
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
const ARROWS = { Left: "←", Right: "→", Up: "↑", Down: "↓" };
const keyLabel = k => modNames[k] || ARROWS[k] || k;
function keycaps(combo) {
  const box = el("span", "keys");
  combo.split("+").forEach(k => box.append(el("kbd", "k", keyLabel(k))));
  return box;
}
$$("[data-alt]").forEach(k => k.textContent = modNames.Alt);

let toastTimer;
function say(msg) {
  $("#toast").textContent = msg;
  $("#toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("#toast").classList.remove("show"), 2600);
}
// what a shortcut does, as in the app: keys it presses are in brackets
const shows = m => [...(m.before || []).map(k => `[${k}]`), ...(m.text ? [m.text] : []), ...(m.after || []).map(k => `[${k}]`)].join(" ");
const copy = text => navigator.clipboard.writeText(text).then(() => true, () => false);

// ---- pointer, eased, for parallax ----
const mouse = { x: 0, y: 0, tx: 0, ty: 0, px: innerWidth / 2, py: innerHeight / 2 };
addEventListener("pointermove", e => {
  mouse.px = e.clientX; mouse.py = e.clientY;
  if (still || e.pointerType === "touch") return;
  mouse.tx = e.clientX / innerWidth * 2 - 1;
  mouse.ty = e.clientY / innerHeight * 2 - 1;
}, { passive: true });

// ---- buttons: the light follows the pointer, and big ones lean towards it ----
$$(".btn").forEach(b => {
  b.addEventListener("pointermove", e => {
    const r = b.getBoundingClientRect();
    if (still || b.classList.contains("small")) return;
    b.style.setProperty("--tx", (e.clientX - r.left - r.width / 2) * 0.12 + "px");
    b.style.setProperty("--ty", (e.clientY - r.top - r.height / 2) * 0.16 + "px");
  });
  b.addEventListener("pointerenter", e => {
    const r = b.getBoundingClientRect();
    b.style.setProperty("--mx", e.clientX - r.left + "px");
    b.style.setProperty("--my", e.clientY - r.top + "px");
  });
  b.addEventListener("pointerleave", () => { b.style.setProperty("--tx", "0px"); b.style.setProperty("--ty", "0px"); });
});

// ---- background: signals run in from the left, meet at the keys and fan out as characters ----
const paths = (() => {
  const c = $("#paths"), x = c.getContext("2d"), N = 34, STEPS = 56;
  const INKS = { pearl: [12, 13, 18, 36, 51, 255], black: [150, 156, 220, 135, 144, 255], ultra: [255, 255, 255, 255, 255, 255] };
  const ink = [...INKS.pearl], focus = { x: 0.7, y: 0.55 };
  let w, h, surge = 0;
  const strands = Array.from({ length: N }, (_, i) => ({ v: i / (N - 1) * 2 - 1, seed: Math.random() * 100, speed: 0.05 + Math.random() * 0.07, at: Math.random() * 1.4 }));
  const point = (s, u, t) => {
    const d = u - focus.x, open = 1 - Math.exp(-d * d * 7), side = d < 0 ? 0.62 : 0.9;
    return h * (focus.y + s.v * (0.02 + open * side) + open * 0.07 * Math.sin(u * 4.2 + s.v * 2.4 + t * 0.32) + open * 0.03 * Math.sin(u * 9 - t * 0.5 + s.seed));
  };
  return {
    resize() {
      const r = Math.min(devicePixelRatio, 1.5);
      w = innerWidth; h = innerHeight;
      c.width = w * r; c.height = h * r;
      x.setTransform(r, 0, 0, r, 0, 0);
    },
    surge() { surge = 1; strands.forEach(s => { if (Math.random() < 0.7) s.at = focus.x - 0.05 - Math.random() * 0.12; }); },
    draw(t, dt, tone, target) {
      INKS[tone].forEach((v, i) => ink[i] += (v - ink[i]) * 0.05);
      focus.x += (target[0] - focus.x) * 0.035;
      focus.y += (target[1] - focus.y) * 0.035;
      surge *= 0.96;
      x.clearRect(0, 0, w, h);
      x.lineCap = "round";
      const [r, g, b, pr, pg, pb] = ink.map(Math.round);
      for (const s of strands) {
        x.beginPath();
        for (let i = 0; i <= STEPS; i++) { const u = i / STEPS; x.lineTo(u * w, point(s, u, t)); }
        x.strokeStyle = `rgba(${r},${g},${b},${0.075 + 0.07 * (1 - Math.abs(s.v))})`;
        x.lineWidth = 1;
        x.stroke();
        if (still) continue;
        s.at += dt * (s.speed + surge * 0.75);
        if (s.at > 1.25) s.at = -0.2 - Math.random() * 0.5;
        const len = 0.05 + surge * 0.07;
        for (let i = 0; i < 9; i++) {  // the travelling light, brighter towards its head
          const a = s.at - len * (1 - i / 9), e = a + len / 9;
          if (e < 0 || a > 1) continue;
          x.beginPath();
          x.moveTo(a * w, point(s, a, t));
          x.lineTo(e * w, point(s, e, t));
          x.strokeStyle = `rgba(${pr},${pg},${pb},${(i + 1) / 9 * (0.55 + surge * 0.45)})`;
          x.lineWidth = 1.6 + surge;
          x.stroke();
        }
      }
    },
  };
})();

// ---- scene 1: one set of 3D keys, from the opening to the giant characters ----
const SCENES = [
  { keys: ["Alt", "2"], parts: ["E = mc", "²", ""], size: 19 },
  { keys: ["Ctrl", "Alt", "E"], parts: ["", "€", "\u200a120"], size: 24 },
  { keys: ["Ctrl", "Alt", "→"], parts: ["A ", "→", " B"], size: 24 },
  { keys: ["Alt", "M"], parts: ["", "μ", " = 0.5"], size: 19 },
  { keys: ["Ctrl", "Alt", "Shift", "S"], parts: ["", "¯\\_(ツ)_/¯", ""], size: 15 },
  { keys: ["Ctrl", "Alt", "H"], parts: ["", "Home by six, love you.", ""], size: 8.4 },
  { keys: ["Alt", "3"], parts: ["presses ", "Ctrl + K", ""], size: 11 },
];
const HERO_KEYS = ["Alt", "2"], FIRST = 0.8, EACH = 0.76;
const lines = SCENES.map(s => {
  const p = el("p", "line");
  p.style.setProperty("--fs", s.size + "vw");
  p.append(s.parts[0], el("b", "", s.parts[1]), s.parts[2]);
  $("#lines").append(p);
  return p;
});
let keys3d = null, scene = -1;
function setScene(i) {
  if (i === scene) return;
  scene = i;
  lines.forEach((l, n) => { l.classList.toggle("on", n === i); l.classList.toggle("past", n < i); });
  const keys = i < 0 ? HERO_KEYS : SCENES[i].keys;
  keys3d?.setCombo(keys);
  if (flatKeys) { flatKeys.replaceChildren(keycaps(keys.join("+"))); flatKeys.classList.toggle("opening", i < 0); }
  paths.surge();
}
let flatKeys = null;
async function loadKeys() {
  try {
    const [{ createKeys }] = await Promise.all([import("./keys.js"), Promise.race([document.fonts.load("300 40px Geologica"), sleep(2500)])]);
    keys3d = createKeys($("#keys3d"), modNames);
    keys3d.resize();
    keys3d.setCombo(scene < 0 ? HERO_KEYS : SCENES[scene].keys);
  } catch {  // no WebGL, or the 3D library didn't load: flat keycaps do the job
    flatKeys = el("div", scene < 0 ? "flat-keys opening" : "flat-keys");
    flatKeys.append(keycaps((scene < 0 ? HERO_KEYS : SCENES[scene].keys).join("+")));
    $("#stage .pin").append(flatKeys);
  }
}
loadKeys();
const result = $("#result"), power = $("#result b");
function pressHero() {
  keys3d?.press();
  paths.surge();
  if (!still) power.animate([{ transform: "translateY(45%) scale(.5)", opacity: 0, filter: "blur(16px)" }, { transform: "none", opacity: 1, filter: "none" }],
    { duration: 1100, delay: 240, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" });
}
pressHero();

// ---- everything tied to scrolling ----
const stage = $("#stage"), hero = $("#hero"), windowSec = $("#window"), shot = $("#shot"), claims = $$(".claim"), shots = $$("#shot img");
const market = $("#marketplace"), shelf = $("#shelf"), bigKey = $("#bigKey"), nav = $("nav");
const chapters = $$("main > section").slice(1), heads = $$("h2");
const FOCUS = { window: [0.72, 0.5], try: [0.3, 0.62], marketplace: [0.5, 0.6], make: [0.74, 0.5], start: [0.2, 0.3], get: [0.5, 0.52] };
let vh = innerHeight, slide = 0, lastY = scrollY;
function measure() {
  vh = innerHeight;
  paths.resize();
  keys3d?.resize();
  const free = still || innerWidth <= 860;
  market.classList.toggle("free", free);
  if (free) shelf.style.transform = "";
  slide = free ? 0 : Math.max(0, shelf.scrollWidth - document.documentElement.clientWidth);
  market.style.height = free ? "" : `calc(100vh + ${slide}px)`;
}
addEventListener("resize", measure);
addEventListener("scroll", () => {
  const y = scrollY;
  if (Math.abs(y - lastY) > 6) { nav.classList.toggle("away", y > lastY && y > vh * 0.5); lastY = y; }
}, { passive: true });

let pose = null, last = performance.now(), tone = "pearl", eased = scrollY;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000), t = now / 1000, k = 1 - Math.exp(-dt * 7);
  last = now;
  mouse.x += (mouse.tx - mouse.x) * k * 0.7;
  mouse.y += (mouse.ty - mouse.y) * k * 0.7;
  eased = still ? scrollY : eased + (scrollY - eased) * Math.min(1, k * 1.8);

  // which chapter is under the middle of the screen
  const s = eased / vh, inStage = stage.getBoundingClientRect().bottom > vh * 0.5;
  let next = s > 0.45 ? "black" : "pearl", focus = s > 0.45 ? [0.5, 0.74] : innerWidth > 860 ? [0.71, 0.56] : [0.5, 0.36];
  if (!inStage) {
    const at = chapters.findLast(c => c.getBoundingClientRect().top <= vh * 0.55) || chapters[0];
    next = at.dataset.chapter;
    focus = FOCUS[at.id];
  }
  if (next !== tone) document.documentElement.dataset.tone = tone = next;
  paths.draw(still ? 0 : t, dt, tone, [focus[0] + mouse.x * 0.03, focus[1] + mouse.y * 0.04]);

  // scene 1
  if (stage.getBoundingClientRect().bottom > 0) {
    const out = clamp(s / 0.5), go = smooth(clamp((s - 0.1) / 0.75)), wide = innerWidth > 860;
    hero.style.opacity = 1 - out * 1.2;
    hero.style.transform = `translateY(${-s * vh * 0.35}px)`;
    hero.style.visibility = out >= 0.9 ? "hidden" : "";
    result.style.opacity = 1 - clamp(s / 0.3);
    result.style.translate = `${mouse.x * -26}px ${mouse.y * -18 - s * vh * 0.7}px`;
    setScene(s < FIRST ? -1 : Math.min(SCENES.length - 1, Math.floor((s - FIRST) / EACH)));
    lines.forEach((l, i) => l.classList.contains("on") && (l.style.marginLeft = still ? "" : `${mix(5, -5, clamp((s - FIRST - i * EACH) / EACH))}vw`));
    const from = wide ? { x: 0.755, y: 0.62, span: 0.37, max: 0.35, tilt: 0.92, yaw: -0.42, roll: 0.1 } : { x: 0.5, y: 0.35, span: 0.72, max: 0.2, tilt: 0.95, yaw: -0.35, roll: 0.08 };
    const to = wide ? { x: 0.5, y: 0.77, span: 0.46, max: 0.21, tilt: 0.8, yaw: 0, roll: 0 } : { x: 0.5, y: 0.7, span: 0.84, max: 0.16, tilt: 0.85, yaw: 0, roll: 0 };
    pose = Object.fromEntries(Object.keys(from).map(n => [n, mix(from[n], to[n], go)]));
    pose.yaw += mouse.x * 0.16;
    pose.tilt += mouse.y * 0.08;
    keys3d?.render(pose, t, still ? 1 : k, still);
  }

  // scene 2: the window turns to face you as its story goes on
  const wr = windowSec.getBoundingClientRect();
  if (wr.top < vh && wr.bottom > 0) {
    const p = clamp(-wr.top / (wr.height - vh)), i = Math.min(2, Math.floor(p * 3)), enter = clamp(1 - wr.top / vh);
    claims.forEach((c, n) => { c.classList.toggle("on", n === i); c.classList.toggle("past", n < i); });
    shots.forEach((c, n) => c.classList.toggle("on", n <= i));
    if (!still) shot.style.transform = `translate3d(0, ${(1 - smooth(enter)) * 26 + Math.sin(t * 0.8) * 0.5}vh, 0) rotateY(${mix(-34, 16, p) + mouse.x * 7}deg) rotateX(${mix(12, -3, p) - mouse.y * 5}deg) scale(${mix(0.86, 1, smooth(enter))})`;
  }

  // scene 4: scrolling down moves along the shelf
  const mr = market.getBoundingClientRect();
  if (slide && mr.top < vh && mr.bottom > 0) {
    shelf.style.transform = `translate3d(${-clamp(-mr.top / slide) * slide}px, 0, 0)`;
    for (const c of shelf.children) {
      const r = c.getBoundingClientRect(), g = c.querySelector(".cap-top span");
      if (g && r.right > 0 && r.left < innerWidth) g.style.transform = `translateX(${((r.left + r.width / 2) / innerWidth - 0.5) * -46}px)`;
    }
  }

  const br = bigKey.getBoundingClientRect();
  if (br.top < vh) { bigKey.style.setProperty("--ry", mouse.x * 11 + "deg"); bigKey.style.setProperty("--rx", mouse.y * -9 + "deg"); }

  // headlines gain weight as they arrive
  if (!still) for (const e of heads) {
    const r = e.getBoundingClientRect();
    if (r.top < vh * 1.1 && r.bottom > -50) {
      const v = Math.round(mix(110, 330, smooth(clamp((vh - r.top) / (vh * 0.62)))) / 5) * 5;
      if (e._w !== v) e.style.setProperty("--w", e._w = v);
    }
  }
}
measure();
requestAnimationFrame(frame);

// ---- scene 3: the Marketplace's combos, live in one line of text ----
const CODES = { "-": "Minus", "=": "Equal", "[": "BracketLeft", "]": "BracketRight", ";": "Semicolon", "'": "Quote", ",": "Comma", ".": "Period", "/": "Slash", "`": "Backquote", "\\": "Backslash",
  Left: "ArrowLeft", Right: "ArrowRight", Up: "ArrowUp", Down: "ArrowDown" };
const combos = new Map(), pad = $("#pad");
let shortcuts = [];
const comboId = (ctrl, alt, shift, code) => `${+ctrl}${+alt}${+shift}${code}`;
function toId(keys) {
  const parts = keys.split("+"), k = parts.at(-1);
  return comboId(parts.includes("Ctrl"), parts.includes("Alt"), parts.includes("Shift"), CODES[k] || (/^\d$/.test(k) ? "Digit" : "Key") + k);
}
function typeIn(text) {
  pad.focus({ preventScroll: true });
  pad.setRangeText(text, pad.selectionStart, pad.selectionEnd, "end");
  fit();
  paths.surge();
}
function fit() { if (!CSS.supports("field-sizing", "content")) { pad.style.height = "auto"; pad.style.height = pad.scrollHeight + "px"; } }
pad.addEventListener("input", fit);
addEventListener("keydown", e => {
  if (e.metaKey || e.repeat) return;
  const id = comboId(e.ctrlKey, e.altKey, e.shiftKey, e.code);
  if (id === "110KeyK") { e.preventDefault(); picker.hidden ? openPicker(mouse.px, mouse.py) : closePicker(); return; }
  if (document.activeElement === pad && combos.has(id)) { e.preventDefault(); typeIn(combos.get(id)); return; }
  // Alt + 2 at the top of the page. If Kemper itself is running, it takes the keys and types ² instead.
  if ((id === "010Digit2" || e.key === "²") && scrollY < vh * 0.4) { e.preventDefault(); pressHero(); }
});
for (const [keys, text] of [["Alt+2", "²"], ["Ctrl+Alt+E", "€"], ["Ctrl+Alt+Right", "→"], ["Alt+P", "π"], ["Ctrl+Alt+5", "🎉"], ["Ctrl+Alt+Shift+S", "¯\\_(ツ)_/¯"]]) {
  const b = el("button", "offer");
  b.append(keycaps(keys), el("span", "", text));
  b.onclick = () => typeIn(text);
  $("#offers").append(b);
}

// ---- the quick picker, working like the app's ----
const picker = $("#picker"), search = $("#pickerSearch"), list = $("#pickerList");
let shown = [], sel = 0;
function drawPicker() {
  const q = search.value.trim().toLowerCase();
  shown = shortcuts.filter(s => !q || shows(s).toLowerCase().includes(q) || s.keys.toLowerCase().includes(q) || s.pack.toLowerCase().includes(q));
  sel = 0;
  list.replaceChildren(...shown.map((s, i) => {
    const li = el("li");
    li.id = "pick" + i;
    li.setAttribute("role", "option");
    li.append(el("span", "", shows(s)), el("small", "", s.keys.split("+").map(keyLabel).join(" + ")));
    li.onclick = () => pick(i);
    li.onpointermove = () => sel !== i && select(i, false);
    return li;
  }));
  if (!shown.length) list.append(el("p", "", shortcuts.length ? "No shortcut matches that." : "Shortcuts are still loading."));
  select(0);
}
function select(i, scroll = true) {
  list.children[sel]?.removeAttribute("aria-selected");
  sel = clamp(i, 0, Math.max(0, shown.length - 1));
  if (!shown.length) return search.removeAttribute("aria-activedescendant");
  list.children[sel].setAttribute("aria-selected", "true");
  search.setAttribute("aria-activedescendant", "pick" + sel);
  if (scroll) list.children[sel].scrollIntoView({ block: "nearest" });
}
function openPicker(x, y) {
  picker.hidden = false;
  search.value = "";
  drawPicker();
  picker.style.left = clamp(x, 10, innerWidth - picker.offsetWidth - 10) + "px";
  picker.style.top = clamp(y, 10, innerHeight - picker.offsetHeight - 10) + "px";
  search.focus({ preventScroll: true });
}
function closePicker() { picker.hidden = true; }
function pick(i) {
  if (!shown[i]) return;
  closePicker();
  const r = pad.getBoundingClientRect();
  if (r.top < 0 || r.bottom > innerHeight) pad.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
  typeIn(shown[i].text);
}
search.oninput = drawPicker;
search.onkeydown = e => {
  if (e.key === "ArrowDown") { e.preventDefault(); select(sel + 1); }
  else if (e.key === "ArrowUp") { e.preventDefault(); select(sel - 1); }
  else if (e.key === "Enter") { e.preventDefault(); pick(sel); }
  else if (e.key === "Escape") { closePicker(); pad.focus({ preventScroll: true }); }
};
$("#openPicker").onclick = e => { const r = e.target.getBoundingClientRect(); openPicker(r.left, r.top - 420); };
addEventListener("pointerdown", e => { if (!picker.hidden && !picker.contains(e.target) && e.target.id !== "openPicker") closePicker(); });
$("#pickerBar").onpointerdown = e => {
  const r = picker.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top, bar = e.currentTarget;
  e.preventDefault();
  bar.setPointerCapture(e.pointerId);
  bar.onpointermove = m => { picker.style.left = m.clientX - dx + "px"; picker.style.top = m.clientY - dy + "px"; };
  bar.onpointerup = bar.onpointercancel = () => bar.onpointermove = null;
};

// ---- scene 4: the shelf, built from the keypack files ----
const ORDER = ["superscripts-subscripts", "greek", "emoji", "arrows", "math", "currency", "typography", "text-faces"];
const FACES = { "superscripts-subscripts": "x²", greek: "Ω", emoji: "🎉", arrows: "→", math: "√", currency: "€", typography: "“ ”", "text-faces": "ಠ_ಠ" };
const glyphSize = t => [...t].length > 6 ? "30px" : [...t].length > 2 ? "68px" : "118px";
function packTile(p) {
  const id = p.file.replace(".kmppck", ""), tile = el("article", "pack"), cap = el("button", "cap"), top = el("span", "cap-top");
  const face = FACES[id] || shows(p.mappings[0]), glyph = el("span", "", face);
  glyph.style.setProperty("--gs", glyphSize(face));
  top.append(glyph);
  cap.append(top);
  cap.setAttribute("aria-label", `See every combo in ${p.name}`);
  cap.onclick = () => showPack(p);
  let timer, n = 0;
  const stop = () => { clearInterval(timer); glyph.textContent = face; glyph.style.setProperty("--gs", glyphSize(face)); };
  tile.addEventListener("pointerenter", e => {
    if (still || e.pointerType === "touch") return;
    clearInterval(timer);
    timer = setInterval(() => { const c = shows(p.mappings[n++ % p.mappings.length]); glyph.textContent = c; glyph.style.setProperty("--gs", glyphSize(c)); }, 260);
  });
  tile.addEventListener("pointerleave", stop);
  const row = el("div", "do"), dl = el("a", "btn small", "Download"), all = el("button", "text-btn", `${p.mappings.length} combos`);
  dl.href = "marketplace/" + p.file;
  dl.download = p.file;
  dl.setAttribute("aria-label", "Download " + p.name);
  all.onclick = () => showPack(p);
  row.append(dl, all);
  tile.append(cap, el("h3", "", p.name), row);
  return tile;
}
const dialog = $("#packDialog");
function showPack(p) {
  $("#packName").textContent = p.name;
  $("#packAbout").textContent = p.description;
  $("#packList").replaceChildren(...p.mappings.map(m => { const li = el("li"); li.append(keycaps(m.keys), el("span", "", shows(m))); return li; }));
  dialog.showModal();
  $("#packList").scrollTop = 0;
}
$("#packClose").onclick = () => dialog.close();
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
shelf.addEventListener("focusin", e => {  // keyboard users: bring the focused keypack into view
  if (!slide || !e.target.matches(":focus-visible")) return;
  const tile = e.target.closest(".pack");
  scrollTo({ top: market.offsetTop + clamp(tile.offsetLeft - innerWidth / 3, 0, slide) });
});
(async () => {
  try {
    const r = await fetch("marketplace/index.json");
    if (!r.ok) throw new Error(r.status);
    const packs = await r.json(), rank = p => (ORDER.indexOf(p.file.replace(".kmppck", "")) + 99) % 99 || 0;
    packs.sort((a, b) => rank(a) - rank(b));
    for (const p of packs) for (const m of p.mappings) if (m.text) {  // the page can type, but not press keys
      combos.set(toId(m.keys), m.text);
      shortcuts.push({ ...m, pack: p.name });
    }
    shelf.append(...packs.map(packTile));
    const add = el("article", "pack add"), cap = el("a", "cap"), top = el("span", "cap-top");
    cap.href = "https://github.com/Shashwat-Gupta57/Kemper/tree/main/marketplace#adding-your-keypack";
    cap.setAttribute("aria-label", "Add your own keypack to the Marketplace");
    top.append(el("span", "", "+"));
    cap.append(top);
    add.append(cap, el("h3", "", "Yours, if you share it"));
    shelf.append(add);
  } catch {
    const p = el("p", "say", "The keypacks didn't load. Get them from ");
    const a = el("a", "", "the marketplace folder on GitHub");
    a.href = "https://github.com/Shashwat-Gupta57/Kemper/tree/main/marketplace";
    p.append(a, ".");
    shelf.append(p);
  }
  measure();
  // the shelf changes the page's height, so a link like #start has to be followed again
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
})();

// ---- scene 5: a request becomes keys, while it's on screen ----
const ASKS = [
  ["Spanish accents on Ctrl + Alt", [["A", "á"], ["E", "é"], ["I", "í"], ["O", "ó"], ["N", "ñ"]]],
  ["Chess pieces, by their first letter", [["K", "♔"], ["Q", "♕"], ["R", "♖"], ["B", "♗"], ["N", "♘"]]],
  ["Music notation for my lyrics", [["N", "♪"], ["M", "♫"], ["F", "♭"], ["S", "♯"]]],
];
let chatOn = false;
new IntersectionObserver(es => chatOn = es[0].isIntersecting, { threshold: 0.3 }).observe($("#chat"));
(async () => {
  for (let i = 0; ; i = (i + 1) % ASKS.length) {
    const [q, keys] = ASKS[i];
    while (!chatOn) await sleep(250);
    $("#answer").replaceChildren();
    $("#ask").textContent = still ? q : "";
    if (!still) for (const ch of q) { $("#ask").textContent += ch; await sleep(42); }
    await sleep(still ? 0 : 550);
    $("#answer").append(...keys.map(([k, t], n) => { const d = el("div"); d.style.animationDelay = n * 0.09 + "s"; d.append(el("strong", "", t), el("kbd", "k", k)); return d; }));
    if (still) return;
    paths.surge();
    await sleep(3800);
  }
})();
let aiText = null;
$("#copyAi").onclick = async () => {
  try {
    if (!aiText) {
      const r = await fetch("ai-instructions.txt");
      if (!r.ok) throw new Error(r.status);
      aiText = await r.text();
    }
    say(await copy(aiText) ? "Copied. Paste it into an AI chat." : "Your browser blocked copying. Use Read them first instead.");
  } catch { say("The instructions didn't load. Use Read them first instead."); }
};

// ---- scene 6: setup, for the visitor's own system first ----
function showOs(os) {
  const all = $$("#os button");
  all.forEach((b, i) => { b.setAttribute("aria-pressed", b.dataset.os === os); if (b.dataset.os === os) $("#os").style.setProperty("--os", i); });
  $$(".steps").forEach(s => s.hidden = s.dataset.for !== os);
}
$$("#os button").forEach(b => b.onclick = () => showOs(b.dataset.os));
showOs(isMac ? "mac" : /linux/i.test(navigator.platform) && !/android/i.test(navigator.userAgent) ? "linux" : "win");
$$("[data-copy]").forEach(b => b.onclick = async () => say(await copy(b.previousElementSibling.textContent) ? "Copied. Paste it into a terminal." : "Your browser blocked copying. Select the text instead."));
