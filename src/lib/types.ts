export type PitchClass =
  | "C"
  | "C#"
  | "D"
  | "D#"
  | "E"
  | "F"
  | "F#"
  | "G"
  | "G#"
  | "A"
  | "A#"
  | "B";

export type Quality =
  | "maj"
  | "min"
  | "dim"
  | "aug"
  | "maj7"
  | "min7"
  | "dom7"
  | "min7b5"
  | "sus2"
  | "sus4";

export type Chord = {
  id: string;
  root: PitchClass;
  quality: Quality;
  extensions: string[];
  notes: PitchClass[];
  symbol: string;
};

export type ChordColor = {
  baseHue: number;
  baseChroma: number;
  baseLightness: number;
  contextual?: {
    hue: number;
    chroma: number;
    lightness: number;
    previousChordId: string;
    relationLabel?: string;
  };
};

export type KeyMode =
  | "major"
  | "minor"
  | "dorian"
  | "phrygian"
  | "lydian"
  | "mixolydian"
  | "aeolian"
  | "locrian";

export type MusicalKey = {
  tonic: PitchClass;
  mode: KeyMode;
  symbol: string;
  diatonic: string[];
};

export type Suggestion = {
  chord: Chord;
  color: ChordColor;
  weight: number;
  rationale?: string;
  angle: number;
};

export type ProgressionNode = {
  id: string;
  chord: Chord;
  color: ChordColor;
  startedAt: number;
  durationMs: number;
  confidence: number;
  source: "detected" | "suggested" | "manual";
};

export type Progression = {
  nodes: ProgressionNode[];
  keyLock?: MusicalKey;
  sessionId: string;
};

export type AccentPalette = "ochre" | "aurora" | "ember" | "moonstone";
export type Density = "compact" | "spacious";
export type KeyDisplay = "orbital" | "tags" | "hidden";
export type ToroidStyle = "orbit-rings" | "dotted" | "threads" | "constellation";

export type UiState = {
  density: Density;
  accent: AccentPalette;
  particleCount: number;
  showProgression: boolean;
  keyDisplay: KeyDisplay;
  toroidStyle: ToroidStyle;
};
