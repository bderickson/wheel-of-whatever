import { MODES, DEFAULT_MODE, PUPPY_LINES } from "./modes.js";
import { Wheel, mod } from "./wheel.js";
import { sound, confetti } from "./fx.js";
import { store } from "./store.js";

const TAU = Math.PI * 2;
const $ = (id) => document.getElementById(id);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const rand = (a, b) => a + Math.random() * (b - a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Spin physics: when you let go at speed v (rad/s), the wheel travels v/FRICTION
// radians, easing out over 3/FRICTION seconds. (For an ease-out-cubic curve the
// starting speed is 3·distance/duration, so this keeps your flick's speed.)
const FRICTION = 0.75;
const MIN_SPEED = 9;
const MAX_SPEED = 36;

const ease = {
  outCubic: (t) => 1 - (1 - t) ** 3,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  outBack: (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2,
};

const wheel = new Wheel($("wheel"));
const pointerEl = $("pointer");
const stage = $("stage");
let modeKey = DEFAULT_MODE;
let mode = MODES[modeKey];
let lastIndex = 0;

// Drag/fling input state
let dragging = false;
let lastPointerAngle = 0;
let moved = 0;
let samples = [];
let activePointer = null; // ignore extra fingers while one is dragging

// ---------------------------------------------------------------------------
// Modes & slices

function itemsFor(key) {
  const m = MODES[key];
  if (m.editable) {
    const saved = store.get(`wow:items:${key}`);
    if (saved) {
      try {
        const items = JSON.parse(saved);
        if (Array.isArray(items) && items.length >= 2) return items;
      } catch {}
    }
  }
  return m.items;
}

function setMode(key) {
  if (!MODES[key]) key = DEFAULT_MODE;
  modeKey = key;
  mode = MODES[key];
  history.replaceState(null, "", `#${key}`);
  document.querySelectorAll(".mode-btn").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === key)));
  $("tagline").textContent = mode.tagline;
  $("edit").hidden = !mode.editable;
  wheel.hubEmoji = mode.hub || "🎡";
  wheel.angle = rand(0, TAU);
  wheel.setItems(itemsFor(key));
  lastIndex = wheel.indexAt();
  updateStat();
}

function buildModeButtons() {
  const nav = $("modes");
  for (const [key, m] of Object.entries(MODES)) {
    const b = document.createElement("button");
    b.className = "mode-btn";
    b.dataset.mode = key;
    b.textContent = m.short;
    b.title = m.name;
    b.onclick = () => !wheel.spinning && setMode(key);
    nav.append(b);
  }
}

function updateStat(msg) {
  if (msg) return ($("stat").textContent = msg);
  if (mode.rigged) {
    const n = Number(store.get("wow:puppies") || 0);
    $("stat").textContent = n ? `Puppies chosen: ${n} out of ${n} spins 🐾` : "";
  } else {
    $("stat").textContent = "";
  }
}

// ---------------------------------------------------------------------------
// Animation

function onFrame() {
  const i = wheel.indexAt();
  if (i !== lastIndex) {
    lastIndex = i;
    sound.tick();
    pointerEl.classList.add("flick");
    requestAnimationFrame(() => pointerEl.classList.remove("flick"));
  }
  wheel.draw();
}

function animateTo(target, seconds, curve = ease.outCubic) {
  const from = wheel.angle;
  const ms = Math.max(seconds, 0.05) * 1000;
  const start = performance.now();
  return new Promise((resolve) => {
    function frame(now) {
      const t = Math.min((now - start) / ms, 1);
      wheel.angle = from + (target - from) * curve(t);
      onFrame();
      if (t < 1) requestAnimationFrame(frame);
      else resolve();
    }
    requestAnimationFrame(frame);
  });
}

// Keep the bulbs blinking while idle.
(function idle() {
  if (!wheel.spinning && !dragging) wheel.draw();
  setTimeout(() => requestAnimationFrame(idle), 120);
})();

// ---------------------------------------------------------------------------
// Spinning

async function spin(speed) {
  if (wheel.spinning) return;
  hideResult();
  wheel.spinning = true;
  $("spin").disabled = $("edit").disabled = true;
  updateStat(" ");

  const dir = Math.sign(speed) || 1;
  const v = dir * Math.min(Math.max(Math.abs(speed), MIN_SPEED), MAX_SPEED);
  const start = wheel.angle;
  const naturalEnd = start + v / FRICTION;
  const naturalIdx = wheel.indexAt(naturalEnd);

  try {
    if (mode.rigged) await riggedSpin(v, start, naturalEnd, naturalIdx);
    else {
      await animateTo(naturalEnd, 3 / FRICTION);
      reveal(wheel.items[naturalIdx]);
    }
  } finally {
    wheel.spinning = false;
    $("spin").disabled = $("edit").disabled = false;
  }
}

async function riggedSpin(v, start, naturalEnd, naturalIdx) {
  const items = wheel.items;
  const target = items.findIndex((it) => it.label === mode.rigged);
  const n = items.length;
  const gap = Math.min(mod(naturalIdx - target, n), mod(target - naturalIdx, n)); // slices away

  // Honest win, or close enough that we can quietly steer it there.
  if (gap === 0 || (gap === 1 && Math.random() < 0.5)) {
    const end = wheel.angleFor(target, rand(0.2, 0.8), naturalEnd);
    await animateTo(end, (3 * (end - start)) / v);
    return reveal(items[target], { rigged: true });
  }

  // Otherwise: let it land on the "wrong" thing first, then fix that.
  await animateTo(naturalEnd, 3 / FRICTION);
  const wrong = items[naturalIdx];
  updateStat(`${wrong.label}? Hmm…`);
  await sleep(900);

  const variant = gap <= 2 ? pick(["creep", "nope"]) : pick(["nope", "paw", "paw"]);
  const f = rand(0.3, 0.7);
  let kicker;

  if (variant === "creep") {
    kicker = "WAIT FOR IT…";
    updateStat("…wait for it…");
    const end = wheel.angleFor(target, f, wheel.angle); // shortest way there
    await animateTo(end, 1.2 + gap * 0.9, ease.inOut);
  } else if (variant === "nope") {
    kicker = "NOPE.";
    updateStat("Nope.");
    stage.classList.add("shake");
    sound.boing();
    await sleep(450);
    stage.classList.remove("shake");
    // Whip back the other way, one extra lap for drama.
    let end = wheel.angleFor(target, f, wheel.angle);
    end += -Math.sign(v) * TAU;
    if (Math.sign(end - wheel.angle) === Math.sign(v)) end -= Math.sign(v) * TAU;
    await animateTo(end, 1.9, ease.outBack);
  } else {
    kicker = "A WILD PAW APPEARED!";
    updateStat("🐾 !!!");
    const paw = $("paw");
    paw.classList.remove("swipe");
    void paw.offsetWidth; // restart the CSS animation
    paw.classList.add("swipe");
    await sleep(480);
    sound.boing();
    // The paw swipes left→right across the middle, which spins the wheel counter-clockwise.
    let end = wheel.angleFor(target, f, wheel.angle - 2 * TAU);
    if (end > wheel.angle - 1.5 * TAU) end -= TAU;
    await animateTo(end, 2.6, ease.outCubic);
  }

  reveal(items[target], { rigged: true, fake: wrong, kicker });
}

// ---------------------------------------------------------------------------
// Result card

function reveal(item, { rigged = false, fake = null, kicker = null } = {}) {
  $("result").inert = false; // before writing, so screen readers announce the result
  const text = item.text || item.label;
  $("resultFake").textContent = fake ? fake.label : "";
  $("resultMain").textContent = rigged ? `🐶 ${text}! 🐶` : text;
  $("resultMain").classList.toggle("long", text.length > 24);

  if (rigged) {
    const n = Number(store.get("wow:puppies") || 0) + 1;
    store.set("wow:puppies", n);
    $("resultKicker").textContent = kicker || mode.kicker || "THE WHEEL HAS SPOKEN";
    $("resultSub").textContent = pick(PUPPY_LINES);
    confetti($("confetti"), { emoji: ["🐶", "🐾", "🦴"] });
  } else {
    $("resultKicker").textContent = "THE WHEEL HAS SPOKEN";
    $("resultSub").textContent = "";
    confetti($("confetti"), { emoji: ["🔥", "😂"] });
  }
  sound.win();
  updateStat();
  $("result").classList.add("show");
  $("again").focus({ preventScroll: true });
}

function hideResult() {
  const r = $("result");
  if (!r.classList.contains("show")) return;
  const hadFocus = r.contains(document.activeElement);
  r.classList.remove("show");
  r.inert = true; // out of the Tab order and the accessibility tree
  if (hadFocus) $("spin").focus({ preventScroll: true });
}

$("result").addEventListener("click", (e) => {
  if (e.target === $("result")) hideResult();
});
$("again").onclick = () => spin(rand(18, 30));

// ---------------------------------------------------------------------------
// Input: click, drag/fling, button, spacebar

function pointerAngle(e) {
  const r = wheel.canvas.getBoundingClientRect();
  return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
}

wheel.canvas.addEventListener("pointerdown", (e) => {
  if (wheel.spinning || dragging) return;
  dragging = true;
  activePointer = e.pointerId;
  moved = 0;
  samples = [{ t: performance.now(), a: wheel.angle }];
  lastPointerAngle = pointerAngle(e);
  wheel.canvas.setPointerCapture(e.pointerId);
  wheel.canvas.classList.add("grabbing");
  sound.ctx(); // browsers only allow audio after a user gesture
});

wheel.canvas.addEventListener("pointermove", (e) => {
  if (!dragging || e.pointerId !== activePointer) return;
  const a = pointerAngle(e);
  let d = a - lastPointerAngle;
  d = mod(d + Math.PI, TAU) - Math.PI; // unwrap across the ±PI seam
  lastPointerAngle = a;
  wheel.angle += d;
  moved += Math.abs(d);
  const now = performance.now();
  samples.push({ t: now, a: wheel.angle });
  while (samples.length > 2 && now - samples[0].t > 100) samples.shift();
  onFrame();
});

function endDrag(e) {
  if (!dragging || e.pointerId !== activePointer) return;
  dragging = false;
  activePointer = null;
  wheel.canvas.classList.remove("grabbing");
  const now = performance.now();
  const first = samples[0];
  const last = samples[samples.length - 1];
  const dt = (last.t - first.t) / 1000;
  const v = dt > 0 && now - last.t < 80 ? (last.a - first.a) / dt : 0;

  if (moved < 0.06) spin(rand(18, 30)); // it was a click
  else if (Math.abs(v) < 3) updateStat("Put some muscle into it! 💪");
  else spin(v);
}
wheel.canvas.addEventListener("pointerup", endDrag);
wheel.canvas.addEventListener("pointercancel", endDrag);

$("spin").onclick = () => {
  sound.ctx();
  spin(rand(18, 30));
};

document.addEventListener("keydown", (e) => {
  if ($("editor").open) return;
  if (e.code === "Space" || e.code === "Enter") {
    // Let focused buttons/fields handle their own keys (Space presses a button).
    if (document.activeElement?.matches("button, a, input, textarea, select")) return;
    e.preventDefault();
    spin(rand(18, 30));
  } else if (e.code === "Escape") hideResult();
});

$("mute").onclick = () => {
  $("mute").textContent = sound.toggle() ? "🔇" : "🔊";
};
$("mute").textContent = sound.muted ? "🔇" : "🔊";

// ---------------------------------------------------------------------------
// Slice editor (editable modes only)

const toLines = (items) => items.map((it) => (it.text && it.text !== it.label ? `${it.label} | ${it.text}` : it.label)).join("\n");

$("edit").onclick = () => {
  $("editorText").value = toLines(wheel.items);
  $("editor").showModal();
};
$("editorReset").onclick = () => {
  $("editorText").value = toLines(mode.items);
};
$("editor").addEventListener("close", () => {
  if ($("editor").returnValue !== "save" || wheel.spinning) return;
  const items = $("editorText")
    .value.split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [rawLabel, ...rest] = line.split("|");
      const text = rest.join("|").trim();
      const label = rawLabel.trim() || text; // "| some text" → use the text as the label
      return { label, text: text || label };
    })
    .filter((it) => it.label);
  if (items.length < 2) return alert("A wheel needs at least two slices!");
  store.set(`wow:items:${modeKey}`, JSON.stringify(items));
  wheel.setItems(items);
  lastIndex = wheel.indexAt();
});

// ---------------------------------------------------------------------------
// Boot

function fit() {
  const size = Math.max(260, Math.min(innerWidth - 40, innerHeight - 340, 560));
  wheel.resize(size);
}

buildModeButtons();
setMode(location.hash.slice(1) || DEFAULT_MODE);
fit();
addEventListener("resize", fit);
// Moving between a 1x and 2x screen changes devicePixelRatio without a resize event.
(function watchDpr() {
  matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener(
    "change",
    () => {
      fit();
      watchDpr();
    },
    { once: true },
  );
})();
addEventListener("hashchange", () => {
  if (wheel.spinning) history.replaceState(null, "", `#${modeKey}`); // no swapping mid-spin
  else setMode(location.hash.slice(1));
});
// Re-draw labels once the web font has loaded.
document.fonts?.ready.then(() => wheel.setItems(wheel.items));
