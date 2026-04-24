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
  // Angular orbit speed is scaled per-particle by tube position. Inner rim (v ≈ π,
  // closer to the screen center) uses innerSpeed; outer rim (v ≈ 0, the donut's outer
  // edge) uses outerSpeed. Linearly interpolated by (cos(v) + 1) / 2.
  // Tweak these to dial inner vs. outer rotation speed.
  private innerSpeed = 0.35;
  private outerSpeed = 1.0;
  private lastT = 0;
  private w = 0;
  private h = 0;
  private cx = 0;
  private cy = 0;
  private R = 280;
  private r = 95;
  private rafId: number | null = null;
  private running = false;
  private ro: ResizeObserver | null = null;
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
    // Observe the canvas's parent so the torus reflows when sidebars change width.
    if (typeof ResizeObserver !== "undefined" && this.canvas.parentElement) {
      this.ro = new ResizeObserver(() => this.onResize());
      this.ro.observe(this.canvas.parentElement);
    }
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
    this.ro?.disconnect();
    this.ro = null;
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

  setInnerSpeed(s: number) {
    this.innerSpeed = s;
  }

  setOuterSpeed(s: number) {
    this.outerSpeed = s;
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
    const parent = this.canvas.parentElement;
    const rect = parent?.getBoundingClientRect();
    const w = rect && rect.width > 0 ? rect.width : window.innerWidth;
    const h = rect && rect.height > 0 ? rect.height : window.innerHeight;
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
      this.particles.push({
        u,
        v,
        speed: 0.1 + Math.random() * 0.1,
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

  // The inner rim of the tube cross-section (v near π, cos(v) < -0.5) is treated as a
  // color *zone* — any particle currently passing through it picks up the current chord
  // color. Outside that zone, particles take the color of the nearest suggestion sector,
  // with angular falloff fading to near-black between sectors. Because particles drift
  // through v, they continuously cycle in/out of the inner zone — and the temporal lerp
  // in updateParticleColor smooths the transition.
  private targetColor(p: Particle): { rgb: string; alpha: number } {
    const inInnerZone = Math.cos(p.v) < -0.5;

    if (inInnerZone) {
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

  private loop() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastT) / 3000);
    this.lastT = now;

    for (const p of this.particles) {
      // cos(v) is -1 at inner rim, +1 at outer rim → t in [0,1] → scale in [innerSpeed, outerSpeed].
      const t = (Math.cos(p.v) + 1) / 2;
      const speedScale = this.innerSpeed + (this.outerSpeed - this.innerSpeed) * t;
      p.u += p.speed * dt * speedScale;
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
  }
}
