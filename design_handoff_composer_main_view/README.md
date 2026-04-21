# Handoff: AI Composing Assistant — Main View

## Overview
A web app that listens to a musician via microphone, identifies the chord they are playing, and visually surfaces:
1. The **current chord** as immense typography at the dead center of a radial-gradient cosmic stage (charcoal → black toward center).
2. A **toroidal particle field** surrounding the chord. Particles are colored in fixed *sectors* that stay locked to the corresponding suggested chord's angular position.
3. **Floating orbital labels** for every key that contains the current chord.
4. **Eight suggested next chords** anchored around the outer ring — each with a color swatch, roman-numeral function, and weight bar.
5. A **progression path** rendered as a connected spiral trail inside the torus hole, plus a horizontal ribbon at the bottom recording every chord that has been played.

The overall vibe is meditative, contemplative, cosmic — "a dark night full of stars," observatory-like.

## About the Design Files
The files in this bundle are **design references created in HTML** — a working prototype showing intended look, motion, and behavior. They are *not* production code to copy directly. The task is to **recreate these designs in the target codebase's existing environment** (React/Vue/Svelte/etc.) using its established patterns, state management, and libraries. If no environment exists yet, choose the most appropriate stack (Canvas + a reactive framework is a natural fit) and implement from scratch.

Notably, the prototype includes:
- Mock chord/suggestion/progression data in-file — replace with real values from the pitch detector + color-theory prompt.
- A hand-rolled Canvas particle system for the toroid — the renderer is the reference implementation; port its math, not its DOM wiring.
- An in-page "Tweaks" panel + a bottom "state demo" selector (Idle / Detected / With path). **The state-demo selector is a prototype affordance — do not ship it.** Tweaks are real user-facing settings.

## Fidelity
**High-fidelity.** Colors, typography, spacing, motion timings, and interaction logic are all intentional. Match them pixel-close; diverge only where the target framework's conventions demand it.

## Screens / Views
The main view has three render states, all sharing one layout.

### Shared layout (all states)
- Full-viewport stage, `overflow: hidden`.
- Background: `radial-gradient(ellipse at center, #050506 0%, #050506 15%, #0c0c0d 45%, #1b1b1c 100%)`.
- A subtle fixed star field over the background (7 `radial-gradient` dots, ~0.2–0.35 alpha, `opacity: 0.6`).
- **Top bar** (`position: fixed; top:0; padding: 22px 32px; font-size: 11px; letter-spacing: 0.18em; text-transform: uppercase`):
  - Left: brand indicator — a 7px glowing beige dot + "Observatory · v0.1".
  - Center: crumbs "Compose / Library / Theory" (Compose active).
  - Right: session timer + "Tweaks" link.
- **Left rail** (`position: fixed; left: 32px; top: 50%`): mic toggle button (44px circle, 1px border in `--fg-faint`, glows when on) + vertical 2px input-level meter (140px tall) + vertical "INPUT" label.
- **Right rail** (`position: fixed; right: 32px; top: 50%`): stacked labeled controls — Key Lock, Undo, Save. Each is a 2-line block: mono uppercase caption (8px, 0.4em letter-spacing, `--fg-faint`) above an italic serif value (18px).
- **Toroid canvas** full-bleed behind all UI (`z-index: 1`).

### State 1 — Idle (before mic picks anything up)
- Center: italic serif copy "Listening for your first chord." (clamp 32–48px) with a mono sub-label "PLAY SOMETHING. ANYTHING." (10px, 0.4em letter-spacing) below. A 120px pulsing ring breathes behind it (`pulse` 3.5s ease-in-out infinite; scale 1 ↔ 1.35; opacity 0.5 ↔ 0.15).
- Toroid: particles are all bright beige `#E8D9B0`, `0.35` alpha. No sectors yet.
- Orbital keys, suggestions, progression ribbon: hidden.

### State 2 — Detected
- Center chord name in Cormorant Garamond 300, `clamp(120px, 14vw, 220px)`, tracking `-0.02em`, `line-height: 0.9`, with `text-shadow: 0 0 60px rgba(232,217,176,0.18)`.
  - Extensions (e.g. `maj7`) rendered as `<span class="ext">` — 38% of base size, italic, `--fg-dim`, superscript, 2px left margin.
  - Below: mono caption row (10px, 0.4em letter-spacing) — "MAJOR 7 · TONIC · C MAJOR".
  - Below that: mono note list (11px, 0.25em letter-spacing) — "C · E · G · B" with `--fg-faint` dot separators.
- Orbital key labels appear on an outer orbit (radial factor 1.55 × major torus radius), 6 labels evenly spaced starting from the top. Each label: serif 11px symbol + mono 9px role (e.g. "G major  IV"). Fade in over 0.6s.
- 8 suggestions anchored on the outer ring (radial factor 2.05). Each:
  - 6px glowing color swatch (uses the chord's oklch color as both background and shadow).
  - Serif symbol 28px (22px in compact density) with italic superscript extension.
  - Mono roman numeral 9px, 0.3em letter-spacing, `--fg-faint`.
  - 32px weight bar — 1px `--fg-faint` line with a colored foreground scaled to `weight` (0–1).
  - Hover scales 1.08x.
- Toroid: particles in *inner band* (facing the hole) take the current chord color; particles in *outer band* take their nearest sector's color with angular falloff to near-invisible `rgb(18,18,20)` between sectors.

### State 3 — With path (detected + progression history)
- Everything from Detected, plus:
- Spiral trail drawn inside the torus hole: `N` nodes mapped along `u = -π/2 + t·π·3.2` (≈1.6 turns) with radius `R · (0.55 - t·0.4)` — earliest nodes furthest from center, newest nearest the eye.
- Polyline segments between nodes use a linear gradient between adjacent chord colors (0.55 → 0.75 alpha).
- Node dots: 2px faded (0.55 alpha) for past, 3.5px with 18px shadow-blur glow for the current.
- **Progression ribbon** at bottom (`position: fixed; bottom: 0; padding: 24px 32px 22px; background: linear-gradient(to top, rgba(5,5,6,0.7), transparent)`):
  - Label row: "PROGRESSION · SESSION PATH" left, "<N> chords · <time>" right.
  - Horizontal scrollable list of nodes. Each node: colored 8px dot (with matching shadow) / serif 20px symbol / mono 8px roman numeral + timestamp. Current node's dot pulses (`nodepulse` 1.4s ease-in-out infinite; scale 1 ↔ 1.35).
  - 82px min-width per node.

## Interactions & Behavior

### Microphone & detection
- Mic button toggles capture. When on, border glows beige; when off, `--fg-faint`.
- Input meter fills continuously from audio RMS (in prototype, a random walk).
- Pitch detector identifies chord; when confidence > threshold and held > ~800ms, append to progression.

### Toroid motion (critical)
- **The torus is spatially fixed.** Sectors are locked to suggestion angles — they do NOT rotate with time.
- Particles flow along the major ring by advancing their `u` parameter each frame:
  - Outer-band speed: `0.10 + random()·0.10` rad/s.
  - Inner-band speed: 75% of outer (feels calmer).
  - Small `vDrift`: `±0.025` rad/s so particles wander across bands organically.
- Each frame, each particle looks up the *target* color for its current `(u, v)` position and blends toward it (crossfade `k = min(1, dt·2.2)`), so it visibly re-colors when it crosses a sector boundary.
- Inner band is always current-chord color (the "eye" stays solid).
- Between sectors the target is near-black `rgb(18,18,20)` @ 0.55 alpha — the "almost invisible" baseline.

### Chord detection flow
```
mic frame → pitch detector → detected notes → chord matcher → Chord
Chord → color-theory skill → ChordColor (base if first, contextual if not)
ChordColor + Chord → update state.current → re-derive keys[] and suggestions[]
(if held > threshold) → append ProgressionNode → recompute suggestions relative to new "prev"
```

### Orbital labels
- Appear with `opacity 0 → 1` over 0.6s as a group when a chord is detected.
- Re-anchored on resize via `toroid.anchorAt(angle, radialFactor)`.

### Suggestions
- Same fade-in. Clickable (reserved for "accept suggestion" — not wired in prototype).
- Always exactly 8 (configurable). Sorted by angle so angular neighbors are harmonic neighbors (voice-leading distance).

### Controls
- **Key Lock** — toggles a lock on diatonic chords of a chosen key. Displays "free" when off.
- **Undo** — pops the last progression node.
- **Save** — serializes the Progression as JSON.
- Mic toggle (left rail).

### Tweaks panel
Floating panel in the bottom-right. Closed by default; toggled by the "Tweaks" crumb in the top bar or via the host protocol (`__activate_edit_mode` / `__deactivate_edit_mode` / `__edit_mode_set_keys`).
- **Density**: spacious / compact.
- **Accent palette**: ochre / aurora / ember / moonstone — swaps `--fg` and the default current-chord color when no detection.
- **Particle count**: slider 300–1800 (default 900).
- **Toroid style**: dotted / rings / threads / stars.
- **Key display**: orbital / tags (horizontal row below center) / hidden.
- **Show progression path**: boolean.

### Motion timings summary
| Element | Property | Duration | Easing |
|---|---|---|---|
| Idle pulse ring | scale + opacity | 3.5s | ease-in-out, infinite |
| Current node dot | scale | 1.4s | ease-in-out, infinite |
| Orbital keys fade-in | opacity | 0.6s | ease |
| Suggestions fade-in | opacity | 0.7s | ease |
| Suggestion hover | transform | 0.2s | ease |
| Particle color crossfade | lerp k | per-frame, `min(1, dt·2.2)` | linear |
| Particle flow around u | — | ~0.10–0.20 rad/s | constant |

## State Management

Single app store. See `data-architecture.md` for the full type map. Summary slices:

```ts
type AppState = {
  mic: { enabled: boolean; level: number; detecting: boolean };
  current: { chord: Chord | null; color: ChordColor | null; confidence: number; detectedAt: number | null };
  keys: Key[];                  // derived from current.chord
  suggestions: Suggestion[];    // 8, derived from current.chord and progression tail
  progression: Progression;     // ordered ProgressionNode[]
  ui: { density, accent, particleCount, showProgression, keyDisplay, toroidStyle };
};
```

Key design rule: **the toroid renderer consumes a flat per-frame snapshot**. It never reaches into music logic. This lets you swap the pitch detector or the color skill without touching visuals:

```ts
renderer.setCurrent(oklchString | null);
renderer.setSuggestions([{ angle, color, weight }, ...]);  // 8 entries, angles fixed in world space
renderer.setProgression([oklchString, ...]);               // ordered, newest last
```

Persistence:
- `Progression` → JSON on save/export.
- `ui` → localStorage.
- `current` → ephemeral.

## Design Tokens

### Color
```css
--bg-outer: #1b1b1c;
--bg-inner: #050506;
--fg:       #E8D9B0;                     /* bright beige — default particle + chord typography */
--fg-dim:   rgba(232, 217, 176, 0.55);
--fg-faint: rgba(232, 217, 176, 0.22);
--fg-ghost: rgba(232, 217, 176, 0.08);
--danger:   oklch(0.62 0.14 28);
```

### Accent palettes (Tweaks)
| Key | `--fg` | Default current-chord color |
|---|---|---|
| ochre | `#E8D9B0` | `oklch(0.78 0.14 82)` |
| aurora | `#BFE8D6` | `oklch(0.82 0.10 165)` |
| ember | `#E8BFA0` | `oklch(0.74 0.14 48)` |
| moonstone | `#C7CEE8` | `oklch(0.78 0.06 258)` |

### Chord colors (provided by color-theory skill, oklch)
All chord colors use the `oklch(L C h)` space — keep chroma in a tight band (~0.10–0.15) so hues feel related. The skill returns:
- `base` (used when this chord is the first in a progression).
- `contextual` (used when preceded by another chord; depends on the relation).

Mock palette used in the prototype (replace with real output):
```
C maj7  (I)      oklch(0.78 0.14 82)    warm ochre-gold
Am      (vi)     oklch(0.60 0.12 22)    warm rust
F maj7  (IV)     oklch(0.72 0.13 135)   mossy green
G       (V)      oklch(0.70 0.15 205)   cerulean
Dm7     (ii)     oklch(0.55 0.11 280)   muted violet
Em7     (iii)    oklch(0.50 0.09 320)   cool magenta
A7      (V/ii)   oklch(0.66 0.14 48)    amber
Bø7     (viiø)   oklch(0.45 0.10 258)   deep indigo
A♭maj7  (♭VI)    oklch(0.58 0.12 165)   teal
```

### Typography
- **Serif display**: Cormorant Garamond 300 (and italic 300) — Google Fonts.
  - Chord name: `clamp(120px, 14vw, 220px)`, tracking `-0.02em`, line-height 0.9.
  - Suggestion symbol: 28px (22px compact).
  - Progression node symbol: 20px.
  - Idle copy: `clamp(32px, 3.2vw, 48px)`, italic.
- **Mono**: JetBrains Mono 300/400/500 — Google Fonts.
  - All captions/labels: 8–11px, uppercase, letter-spacing `0.25em–0.4em`.

### Spacing & layout
- Page gutters: 32px sides, 22px top.
- Topbar height: ~54px.
- Rail offsets: 32px from edge, vertically centered on 50%.
- Progression ribbon: 24px/32px/22px padding.
- Suggestion radial factor: 2.05 × torus major radius `R`.
- Orbital keys radial factor: 1.55 × `R`.
- `R` (major radius): `min(w,h) · 0.28`.
- `r` (minor radius): `min(w,h) · 0.095`.

### Borders & effects
- Panel/segment borders: 1px solid `--fg-faint`.
- Tweaks panel: `backdrop-filter: blur(10px)`, `background: rgba(10,10,11,0.92)`.
- Glowing dots: `box-shadow: 0 0 8–18px <color>`.
- No rounded container accents. No gradients except the background and progression-node strokes.

## Assets
No external image assets. The only dependencies are:
- Google Fonts: Cormorant Garamond, JetBrains Mono.
- All visuals drawn with Canvas 2D + CSS.

## Files
- `Composer Main View.html` — full prototype. Contains CSS, the Canvas toroid renderer class (`Toroid`), an `oklch → rgb` converter for Canvas fills, mock state, and the Tweaks wiring. The `Toroid` class is the reference implementation for the particle system; see `loop()`, `targetColor()`, `updateParticleColor()`, and `project()`.
- `data-architecture.md` — type definitions, state slices, event flow, rendering contract, persistence rules.

## Implementation notes for the developer
- The torus is rendered in 2D Canvas with hand-rolled 3D→2D projection and per-particle depth sort. If moving to WebGL is useful for particle counts >2000, port the same `(u, v, speed, vDrift)` model — the key constraint is that **particles move, the torus does not rotate, and sectors are fixed in world space**.
- `oklchToRgbApprox()` in the prototype uses Björn Ottosson's OKLab matrix — copy it (or use a proper color library). Canvas fills can't accept `oklch()` strings directly in all browsers.
- The "inner band vs outer band" split uses `Math.abs(Math.cos(v)) > 0.55`. That's the coarse rule that keeps the hole's eye solid with current-chord color and gives outer-ring particles their sector colors. Tune if needed.
- Color-theory skill should return `{ base, contextual? }` per chord. When the chord is the first played in the session, use `base`. Otherwise use `contextual` (which should be derived *against the previous chord*). This matches the user's spec and is captured in `ChordColor` in `data-architecture.md`.
- Strip the bottom-center state-demo selector (it exists only to demonstrate Idle / Detected / With-path in the prototype) and the `__edit_mode_available` postMessage hook if you're not using the design preview host.
- Accessibility: chord name should be announced via `aria-live="polite"` on update. Mic button needs an accessible name. Suggestions should be reachable by keyboard when wired up.
