// Sound (Web Audio, no files) and confetti.

import { store } from "./store.js";

let ac = null;
export const sound = {
  muted: store.get("wow:muted") === "1",

  ctx() {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === "suspended") ac.resume();
    return ac;
  },

  blip(freq, dur, type = "square", vol = 0.08, when = 0) {
    if (this.muted) return;
    const c = this.ctx();
    const t = c.currentTime + when;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  },

  tick() {
    this.blip(1400 + Math.random() * 300, 0.03, "square", 0.05);
  },

  win() {
    [523, 659, 784, 1047].forEach((f, i) => this.blip(f, 0.18, "triangle", 0.12, i * 0.09));
  },

  wompwomp() {
    [392, 370, 349, 311].forEach((f, i) => this.blip(f, i === 3 ? 0.5 : 0.22, "sawtooth", 0.06, i * 0.25));
  },

  boing() {
    if (this.muted) return;
    const c = this.ctx();
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(180, t);
    o.frequency.exponentialRampToValueAtTime(700, t + 0.25);
    g.gain.setValueAtTime(0.15, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + 0.4);
  },

  toggle() {
    this.muted = !this.muted;
    store.set("wow:muted", this.muted ? "1" : "0");
    return this.muted;
  },
};

// --- Confetti -------------------------------------------------------------

const COLORS = ["#ff3d7f", "#ffd23f", "#00d1b2", "#3a86ff", "#ff8c42", "#8338ec", "#a7e22e"];

// One shared particle list and one animation loop, so overlapping bursts add
// to each other instead of each loop clearing the other's particles.
let parts = [];
let running = false;

export function confetti(canvas, { emoji = [], count = 140 } = {}) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = canvas.getContext("2d");
  if (!running) {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const born = performance.now();
  for (let i = 0; i < count; i++) {
    parts.push({
      x: innerWidth / 2 + (Math.random() - 0.5) * 120,
      y: innerHeight * 0.45,
      vx: (Math.random() - 0.5) * 16,
      vy: -Math.random() * 16 - 6,
      rot: Math.random() * 6,
      vr: (Math.random() - 0.5) * 0.4,
      w: 7 + Math.random() * 7,
      h: 10 + Math.random() * 8,
      color: COLORS[i % COLORS.length],
      emoji: emoji.length && Math.random() < 0.25 ? emoji[i % emoji.length] : null,
      born,
    });
  }
  if (running) return;
  running = true;

  function frame(now) {
    c.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter((p) => p.y < innerHeight + 40 && now - p.born < 6000);
    for (const p of parts) {
      p.vy += 0.45;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      if (p.emoji) {
        c.font = "28px serif";
        c.fillText(p.emoji, -14, 10);
      } else {
        c.fillStyle = p.color;
        c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 2)));
      }
      c.restore();
    }
    if (parts.length) requestAnimationFrame(frame);
    else running = false;
  }
  requestAnimationFrame(frame);
}
