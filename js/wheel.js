// Draws the wheel and does the angle math.
//
// Angles: the wheel is rotated by `angle` radians (clockwise, canvas style).
// Slice i covers wheel-space angles [i*slice, (i+1)*slice), starting at +x.
// The pointer sits at the top of the screen, which is canvas angle -PI/2.

const TAU = Math.PI * 2;
const COLORS = ["#ff3d7f", "#ffd23f", "#00d1b2", "#3a86ff", "#ff8c42", "#8338ec", "#a7e22e", "#ff5ec4"];
const INK = "#1a0b3b";
const POINTER_ANGLE = -Math.PI / 2;

export const mod = (a, n) => ((a % n) + n) % n;

export class Wheel {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.angle = 0;
    this.items = [];
    this.size = 400;
    this.spinning = false;
    this.face = document.createElement("canvas"); // pre-rendered slices
  }

  get slice() {
    return TAU / this.items.length;
  }

  setItems(items) {
    this.items = items;
    this.renderFace();
    this.draw();
  }

  resize(size) {
    this.size = size;
    const dpr = window.devicePixelRatio || 1;
    this.dpr = dpr;
    this.canvas.width = this.canvas.height = Math.round(size * dpr);
    this.canvas.style.width = this.canvas.style.height = size + "px";
    this.renderFace();
    this.draw();
  }

  /** Which slice index is under the pointer at a given rotation. */
  indexAt(angle = this.angle) {
    return Math.floor(mod(POINTER_ANGLE - angle, TAU) / this.slice) % this.items.length;
  }

  /**
   * The rotation (closest to `near`) that puts slice `index` under the pointer,
   * at fraction `f` (0..1) of the way across the slice.
   */
  angleFor(index, f, near) {
    const base = POINTER_ANGLE - (index + f) * this.slice;
    return base + TAU * Math.round((near - base) / TAU);
  }

  // Draw the slices once into an offscreen canvas; each frame just rotates it.
  renderFace() {
    const n = this.items.length;
    if (!n) return;
    const px = this.canvas.width;
    const r = px / 2;
    const rim = r * 0.1; // space for the light-bulb ring
    const R = r - rim;
    this.face.width = this.face.height = px;
    const c = this.face.getContext("2d");
    c.clearRect(0, 0, px, px);
    c.translate(r, r);

    for (let i = 0; i < n; i++) {
      const a0 = i * this.slice;
      const a1 = a0 + this.slice;
      // Avoid two neighbors sharing a color when n isn't a multiple of the palette.
      let color = COLORS[i % COLORS.length];
      if (i === n - 1 && n % COLORS.length === 1) color = COLORS[3];
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, R, a0, a1);
      c.closePath();
      c.fillStyle = color;
      c.fill();
      c.lineWidth = r * 0.012;
      c.strokeStyle = INK;
      c.stroke();

      // Label, reading from the hub outward.
      c.save();
      c.rotate(a0 + this.slice / 2);
      c.fillStyle = this.textColorFor(color);
      c.textAlign = "right";
      c.textBaseline = "middle";
      const maxW = R * 0.7;
      const maxH = Math.min(R * this.slice * 0.55, r * 0.11);
      let fs = maxH;
      const label = this.items[i].label;
      c.font = `700 ${fs}px Fredoka, sans-serif`;
      while (c.measureText(label).width > maxW && fs > r * 0.038) {
        fs -= 1;
        c.font = `700 ${fs}px Fredoka, sans-serif`;
      }
      let text = label;
      while (c.measureText(text).width > maxW && text.length > 3) text = text.slice(0, -2) + "…";
      c.fillText(text, R * 0.92, 0);
      c.restore();
    }

    // Outer rim
    c.beginPath();
    c.arc(0, 0, R, 0, TAU);
    c.lineWidth = r * 0.025;
    c.strokeStyle = INK;
    c.stroke();
  }

  textColorFor(hex) {
    const v = parseInt(hex.slice(1), 16);
    const lum = 0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255);
    return lum > 150 ? INK : "#ffffff";
  }

  draw(time = performance.now()) {
    const c = this.ctx;
    const px = this.canvas.width;
    const r = px / 2;
    const rim = r * 0.1;
    c.clearRect(0, 0, px, px);

    // Bulb ring (doesn't rotate — the lights chase while spinning)
    c.save();
    c.translate(r, r);
    c.beginPath();
    c.arc(0, 0, r - 1, 0, TAU);
    c.fillStyle = INK;
    c.fill();
    const bulbs = 24;
    const chase = this.spinning ? Math.floor(time / 70) : Math.floor(time / 450);
    for (let i = 0; i < bulbs; i++) {
      const a = (i / bulbs) * TAU;
      const on = (i + chase) % 3 === 0;
      c.beginPath();
      c.arc(Math.cos(a) * (r - rim / 2), Math.sin(a) * (r - rim / 2), rim * 0.24, 0, TAU);
      c.fillStyle = on ? "#fff6b0" : "#7a5a1e";
      if (on) {
        c.shadowColor = "#ffd23f";
        c.shadowBlur = rim * 0.6;
      }
      c.fill();
      c.shadowBlur = 0;
    }
    c.restore();

    // Spinning face
    c.save();
    c.translate(r, r);
    c.rotate(this.angle);
    c.drawImage(this.face, -r, -r);
    c.restore();

    // Hub
    c.save();
    c.translate(r, r);
    c.beginPath();
    c.arc(0, 0, r * 0.13, 0, TAU);
    c.fillStyle = "#fff8e7";
    c.fill();
    c.lineWidth = r * 0.025;
    c.strokeStyle = INK;
    c.stroke();
    c.font = `${r * 0.13}px serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(this.hubEmoji || "🎡", 0, r * 0.01);
    c.restore();
  }
}
