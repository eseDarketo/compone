# Data Architecture — AI Composing Assistant

## Core entities

### `Chord`
The atomic unit. Everything renders off this.
```ts
type Chord = {
  id: string;              // stable id, e.g. "Cmaj7"
  root: PitchClass;        // "C" | "C#" | ... | "B"
  quality: Quality;        // "maj" | "min" | "dim" | "aug" | "maj7" | ...
  extensions: string[];    // ["7", "9", "#11"] — for display and theory
  notes: PitchClass[];     // resolved pitch classes (for mic matching)
  symbol: string;          // display form, e.g. "Cmaj7", "F#m7♭5"
};
```

### `ChordColor`
The output of your color-theory skill. Never derived inline — always supplied.
```ts
type ChordColor = {
  // Base (absolute) color for this chord's emotional character.
  // Used when it is the FIRST chord in the progression.
  baseHue: number;         // 0–360
  baseChroma: number;      // oklch chroma, 0–0.4
  baseLightness: number;   // oklch L, 0–1

  // Contextual color, computed relative to the previous chord.
  // Used for every chord after the first. Your skill returns this.
  contextual?: {
    hue: number;
    chroma: number;
    lightness: number;
    previousChordId: string;   // which prev was used to derive this
    relationLabel?: string;    // "resolution" | "tension" | "modal shift" | ...
  };
};
```
Helper: `resolveChordColor(chord, prevChord) -> oklch string` picks contextual if prev exists, else base.

### `Key`
```ts
type Key = {
  tonic: PitchClass;
  mode: "major" | "minor" | "dorian" | "phrygian" | ... ;
  symbol: string;          // "C major", "A minor"
  diatonic: ChordId[];     // the 7 diatonic chords in this key, in order
};
```
A chord belongs to many keys. `keysContaining(chord) -> Key[]` drives the floating orbital labels.

### `Suggestion`
Each of the 8 suggested next chords around the ring.
```ts
type Suggestion = {
  chord: Chord;
  color: ChordColor;         // already contextual vs. current chord
  weight: number;            // 0–1, drives particle brightness + angular anchor strength
  rationale?: string;        // "V→I", "borrowed iv", "secondary dominant" — optional tooltip
  angle: number;             // 0–2π, position on the outer ring
};
```
Always exactly `suggestedCount` entries (default 8). Re-sorted by angle so adjacent suggestions on the ring are harmonically adjacent too (voice-leading distance).

### `ProgressionNode`
One step in the played path.
```ts
type ProgressionNode = {
  id: string;                // uuid
  chord: Chord;
  color: ChordColor;         // frozen at the moment it was played
  startedAt: number;         // ms since session start
  durationMs: number;        // how long it was held
  confidence: number;        // 0–1 from mic detector
  source: "detected" | "suggested" | "manual";
};

type Progression = {
  nodes: ProgressionNode[];  // ordered
  keyLock?: Key;             // if user locked a key
  sessionId: string;
};
```
The "orbit trail inside the toroid" is just this array rendered as a polyline through a spiral parametrization — earliest nodes furthest from center, newest nearest.

## State slices (single store)

```ts
type AppState = {
  // live input
  mic: { enabled: boolean; level: number; detecting: boolean };

  // current detection
  current: {
    chord: Chord | null;
    color: ChordColor | null;     // resolved (base OR contextual)
    confidence: number;
    detectedAt: number | null;
  };

  // derived from current
  keys: Key[];                    // orbital labels — keysContaining(current.chord)
  suggestions: Suggestion[];      // 8 around the ring

  // history
  progression: Progression;

  // UI
  ui: {
    density: "compact" | "spacious";
    accent: "ochre" | "aurora" | "ember" | "moonstone";
    particleCount: number;
    showProgression: boolean;
    keyDisplay: "orbital" | "tags" | "hidden";
    toroidStyle: "orbit-rings" | "dotted" | "threads" | "constellation";
  };
};
```

## Event flow

```
[mic audio frame]
     │
     ▼
[pitch detector] ──► detected notes ──► [chord matcher] ──► Chord
     │                                                         │
     │                                                         ▼
     │                                             [color skill]──► ChordColor
     │                                                         │
     │                                                         ▼
     │                                                current.chord/color set
     │                                                         │
     │                                                         ▼
     │                                      derive keys[], suggestions[]
     │                                                         │
     │                                                         ▼
     │                              [toroid renderer reads state every frame]
     │
     ▼
(if held > N ms) → append ProgressionNode → recompute suggestions relative to new "prev"
```

## Rendering contract for the toroid

The canvas renderer reads **one** snapshot per frame:
```ts
{
  currentColor: oklch | null,     // drives the "inner" band of particles
  suggestions: [{ angle, color, weight }],  // drive the "outer" band
  progressionPath: [{ color }],   // drives the trail polyline
  density, particleCount, style  // ui
}
```
This keeps the renderer dumb — it never reaches into music logic. Swap the pitch detector or the color skill freely; the visual stays identical.

## Persistence

- `Progression` serializes to JSON on save/export. One progression = one file.
- `ui` persists to localStorage so reload keeps the look.
- `current` is ephemeral — never persisted.
