// Approximate oklch → rgb for Canvas fills (Canvas can't parse oklch() in all browsers).
// Björn Ottosson's OKLab → linear RGB matrix, then linear → sRGB gamma.
// Returns "r,g,b" (components only) so you can compose it as `rgba(${rgb}, ${a})`.
export function oklchToRgbApprox(oklchStr: string): string {
  const m = oklchStr.match(/oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)/);
  if (!m) return "232,217,176";
  const L = +m[1];
  const C = +m[2];
  const h = (+m[3] * Math.PI) / 180;

  const a_ = C * Math.cos(h);
  const b_ = C * Math.sin(h);
  const l_ = L + 0.3963377774 * a_ + 0.2158037573 * b_;
  const m_ = L - 0.1055613458 * a_ - 0.0638541728 * b_;
  const s_ = L - 0.0894841775 * a_ - 1.2914855480 * b_;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  let r = 4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  let g = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  let b = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3;

  const conv = (v: number) => {
    const clamped = Math.max(0, Math.min(1, v));
    return clamped <= 0.0031308
      ? 12.92 * clamped
      : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  };

  return `${Math.round(conv(r) * 255)},${Math.round(conv(g) * 255)},${Math.round(conv(b) * 255)}`;
}
