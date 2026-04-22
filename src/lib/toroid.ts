import type { ToroidStyle } from "./types";
import { oklchToRgbApprox } from "./color";

export type SuggestionColor = {
  angle: number;
  color: string;
  weight: number;
};

type Particle = {
  u: number;
  v: number;
  band: "inner" | "outer";
  speed: number;
  vDrift: number;
  jitter: number;
  baseA: number;
  size: number;
  curRgb: string | null;
  curAlpha: number;
};

export class Toroid {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private particles: Particle[] = [];
  private style: ToroidStyle = "dotted";
  private count = 2000;
  private currentColor: string | null = null;
  private suggestionColors: SuggestionColor[] = [];
  private progressionColors: string[] = [];
  private rotX = 0;
  private rotY = 0;
  private lastT = 0;
  private w = 0;
  private h = 0;
  private cx = 0;
  private cy = 0;
  private R = 280;
  private r = 95;
  private rafId: number | null = null;
  private running = false;
  private onResize = () => {
    this.resize();
    this.build();
  };

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    this.canvas = canvas;
    this.ctx = ctx;
    this.resize();
    this.build();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastT = performance.now();
    window.addEventListener("resize", this.onResize);
    const tick = () => {
      if (!this.running) return;
      this.loop();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  destroy() {
    this.running = false;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    window.removeEventListener("resize", this.onResize);
  }

  setCount(n: number) {
    this.count = n;
    this.build();
  }

  setStyle(s: ToroidStyle) {
    this.style = s;
  }

  setCurrent(color: string | null) {
    this.currentColor = color;
  }

  setSuggestions(arr: SuggestionColor[]) {
    this.suggestionColors = arr;
  }

  setProgression(colors: string[]) {
    this.progressionColors = colors;
  }

  // Return screen-space anchor for a given angle + normalized radius.
  // Used to place suggestion labels and key labels outside the torus.
  anchorAt(angle: number, radialFactor = 1.18) {
    const cosU = Math.cos(angle);
    const sinU = Math.sin(angle);
    const R = this.R * radialFactor;
    const x = R * cosU;
    const y = R * sinU * Math.cos(this.rotX);
    return { sx: this.cx + x, sy: this.cy + y };
  }

  private resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = w;
    this.h = h;
    const base = Math.min(w, h);
    this.R = base * 0.28;
    this.r = base * 0.095;
    this.recenter();
  }

  // Tilting around X + perspective shifts the torus's visual bbox away from geometric
  // (w/2, h/2). Sample the surface once per resize to find the projected min/max y and
  // offset cy so the bbox sits exactly centered.
  private recenter() {
    this.cx = this.w / 2;
    this.cy = this.h / 2;
    const samples = 48;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < samples; i++) {
      const u = (i / samples) * Math.PI * 2;
      for (let j = 0; j < samples; j++) {
        const v = (j / samples) * Math.PI * 2;
        const p = this.project(u, v, 0);
        if (p.sy < minY) minY = p.sy;
        if (p.sy > maxY) maxY = p.sy;
      }
    }
    const offset = (minY + maxY) / 2 - this.h / 2;
    this.cy = this.h / 2 - offset;
  }

  private build() {
    this.particles = [];
    const N = this.count;
    for (let i = 0; i < N; i++) {
      const u = (i / N) * Math.PI * 2 + Math.random() * 0.015;
      const v = Math.random() * Math.PI * 2;
      // Strict "facing the hole": only the innermost rim of the tube cross-section
      // (cos(v) < -0.5, i.e. v near π) glows the current chord color. Everything else
      // is outer band and gets sector colors.
      const band: "inner" | "outer" = Math.cos(v) < -0.5 ? "inner" : "outer";
      this.particles.push({
        u,
        v,
        band,
        speed: (0.1 + Math.random() * 0.1) * (band === "inner" ? 0.65 : 1),
        vDrift: (Math.random() - 0.5) * 0.05,
        jitter: (Math.random() - 0.5) * 0.4,
        baseA: 0.4 + Math.random() * 0.6,
        size: Math.random() * 1.1 + 0.3,
        curRgb: null,
        curAlpha: 0,
      });
    }
  }

  private project(u: number, v: number, jitter = 0) {
    const cosU = Math.cos(u);
    const sinU = Math.sin(u);
    const cosV = Math.cos(v);
    const sinV = Math.sin(v);
    const R = this.R;
    const r = this.r + jitter * 2;
    let x = (R + r * cosV) * cosU;
    let y = (R + r * cosV) * sinU;
    let z = r * sinV;

    const cy = Math.cos(this.rotX);
    const sy = Math.sin(this.rotX);
    const y2 = y * cy - z * sy;
    const z2 = y * sy + z * cy;
    y = y2;
    z = z2;

    const cz = Math.cos(this.rotY);
    const sz = Math.sin(this.rotY);
    const x2 = x * cz + z * sz;
    const z3 = -x * sz + z * cz;
    x = x2;
    z = z3;

    const persp = 1 / (1 + z * 0.0015);
    return {
      sx: this.cx + x * persp,
      sy: this.cy + y * persp,
      depth: z,
      persp,
    };
  }

  // Inner-band particles always carry the current chord color (the donut's "eye").
  // Outer-band particles take the color of the nearest suggestion sector, with angular
  // falloff fading to near-black between sectors.
  private targetColor(p: Particle): { rgb: string; alpha: number } {
    if (p.band === "inner") {
      if (this.currentColor) {
        return {
          rgb: oklchToRgbApprox(this.currentColor),
          alpha: 0.3 + p.baseA * 0.4,
        };
      }
      return { rgb: "232,217,176", alpha: 0.35 };
    }

    if (this.suggestionColors.length > 0) {
      let best: SuggestionColor | null = null;
      let bestD = Infinity;
      for (const s of this.suggestionColors) {
        const d = Math.abs(((p.u - s.angle + Math.PI) % (Math.PI * 2)) - Math.PI);
        if (d < bestD) {
          bestD = d;
          best = s;
        }
      }
      if (!best) return { rgb: "232,217,176", alpha: 0.35 };
      const sector = (Math.PI * 2) / this.suggestionColors.length;
      const falloff = Math.max(0, 1 - bestD / (sector * 0.55));
      const boosted = falloff * best.weight;
      if (boosted < 0.05) return { rgb: "18,18,20", alpha: 0.55 };
      return {
        rgb: oklchToRgbApprox(best.color),
        alpha: 0.2 + boosted * 0.7,
      };
    }

    if (this.currentColor) {
      return {
        rgb: oklchToRgbApprox(this.currentColor),
        alpha: 0.2 + p.baseA * 0.25,
      };
    }
    return { rgb: "232,217,176", alpha: 0.35 };
  }

  private updateParticleColor(p: Particle, dt: number) {
    const t = this.targetColor(p);
    if (!p.curRgb) {
      p.curRgb = t.rgb;
      p.curAlpha = t.alpha;
      return { color: p.curRgb, alpha: p.curAlpha };
    }
    const k = Math.min(1, dt * 2.2);
    const [cr, cg, cb] = p.curRgb.split(",").map(Number);
    const [tr, tg, tb] = t.rgb.split(",").map(Number);
    const nr = Math.round(cr + (tr - cr) * k);
    const ng = Math.round(cg + (tg - cg) * k);
    const nb = Math.round(cb + (tb - cb) * k);
    p.curRgb = `${nr},${ng},${nb}`;
    p.curAlpha = p.curAlpha + (t.alpha - p.curAlpha) * k;
    return { color: p.curRgb, alpha: p.curAlpha };
  }

  private drawTrail() {
    if (!this.progressionColors || this.progressionColors.length < 2) return;
    const ctx = this.ctx;
    const N = this.progressionColors.length;
    const points: { sx: number; sy: number; color: string }[] = [];

    for (let i = 0; i < N; i++) {
      const t = i / Math.max(1, N - 1);
      const u = -Math.PI / 2 + t * Math.PI * 3.2;
      const radius = this.R * (0.55 - t * 0.4);
      const cosU = Math.cos(u);
      const sinU = Math.sin(u);
      let x = radius * cosU;
      let y = radius * sinU;
      let z = 0;
      const cy = Math.cos(this.rotX);
      const sy = Math.sin(this.rotX);
      const y2 = y * cy - z * sy;
      const z2 = y * sy + z * cy;
      y = y2;
      z = z2;
      const cz = Math.cos(this.rotY);
      const sz = Math.sin(this.rotY);
      const x2 = x * cz + z * sz;
      const persp = 1 / (1 + (-x * sz + z * cz) * 0.0015);
      points.push({
        sx: this.cx + x2 * persp,
        sy: this.cy + y * persp,
        color: this.progressionColors[i],
      });
    }

    ctx.lineWidth = 1.2;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      const grad = ctx.createLinearGradient(a.sx, a.sy, b.sx, b.sy);
      grad.addColorStop(0, `rgba(${oklchToRgbApprox(a.color)},0.55)`);
      grad.addColorStop(1, `rgba(${oklchToRgbApprox(b.color)},0.75)`);
      ctx.strokeStyle = grad;
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const isLast = i === points.length - 1;
      const rgb = oklchToRgbApprox(p.color);
      ctx.fillStyle = `rgba(${rgb}, ${isLast ? 1 : 0.55})`;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, isLast ? 3.5 : 2, 0, Math.PI * 2);
      ctx.fill();
      if (isLast) {
        ctx.shadowColor = `rgba(${rgb}, 0.9)`;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
  }

  private loop() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastT) / 3000);
    this.lastT = now;

    for (const p of this.particles) {
      p.u += p.speed * dt;
      if (p.u > Math.PI * 2) p.u -= Math.PI * 2;
      p.v += p.vDrift * dt;
    }

    const projected = this.particles
      .map((p) => {
        const pj = this.project(p.u, p.v, p.jitter);
        return { p, ...pj };
      })
      .sort((a, b) => a.depth - b.depth);

    for (const q of projected) {
      const { p, sx, sy, persp } = q;
      const { color, alpha } = this.updateParticleColor(p, dt);
      const a = alpha * (0.55 + persp * 0.6);
      ctx.fillStyle = `rgba(${color}, ${Math.min(1, a)})`;
      if (this.style === "dotted" || this.style === "stars") {
        ctx.beginPath();
        ctx.arc(
          sx,
          sy,
          p.size * persp * (this.style === "stars" ? 1.4 : 1),
          0,
          Math.PI * 2,
        );
        ctx.fill();
      } else if (this.style === "rings") {
        ctx.fillRect(sx, sy, 1.2 * persp, 0.6 * persp);
      } else if (this.style === "threads") {
        ctx.beginPath();
        ctx.arc(sx, sy, 0.6 * persp, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    this.drawTrail();
  }
}
