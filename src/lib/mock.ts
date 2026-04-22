// Mock data lifted from the design handoff prototype. Lets us drive the full visual
// before the pitch detector and color-theory skill are wired up.

export type MockSuggestion = {
  sym: string;
  ext: string;
  rn: string;
  w: number;
  c: string;
  angle: number;
};

export type MockProgressionStep = {
  sym: string;
  ext: string;
  rn: string;
  c: string;
  t: string;
  now?: boolean;
};

export type MockKey = {
  sym: string;
  rel: string;
  angle: number;
};

export const MOCK_CURRENT_CHORD = {
  sym: "C",
  ext: "maj7",
  quality: "MAJOR 7 · TONIC · C MAJOR",
  notes: ["C", "E", "G", "B"],
  color: "oklch(0.78 0.14 82)",
};

export const MOCK_SUGGESTIONS: MockSuggestion[] = [
  { sym: "A♭", ext: "maj7", rn: "♭VI", w: 0.38, c: "oklch(0.58 0.12 165)", angle: -Math.PI * 3 / 4 },
  { sym: "F", ext: "maj7", rn: "IV", w: 0.88, c: "oklch(0.72 0.13 135)", angle: -Math.PI / 4 },
  { sym: "G", ext: "", rn: "V", w: 0.82, c: "oklch(0.70 0.15 205)", angle: 0 },
  { sym: "Dm", ext: "7", rn: "ii", w: 0.75, c: "oklch(0.55 0.11 280)", angle: Math.PI / 4 },
  { sym: "A", ext: "7", rn: "V/ii", w: 0.55, c: "oklch(0.66 0.14 48)", angle: Math.PI * 3 / 4 },
  { sym: "B", ext: "ø7", rn: "viiø", w: 0.42, c: "oklch(0.45 0.10 258)", angle: Math.PI },
];

export const MOCK_PROGRESSION: MockProgressionStep[] = [
  { sym: "F", ext: "maj7", rn: "IV", c: "oklch(0.72 0.13 135)", t: "0:32" },
  { sym: "Dm", ext: "7", rn: "ii", c: "oklch(0.55 0.11 280)", t: "0:48" },
  { sym: "G", ext: "", rn: "V", c: "oklch(0.70 0.15 205)", t: "1:04" },
  { sym: "C", ext: "maj7", rn: "I", c: "oklch(0.78 0.14 82)", t: "1:22" },
  { sym: "Am", ext: "", rn: "vi", c: "oklch(0.60 0.12 22)", t: "1:40" },
  { sym: "F", ext: "maj7", rn: "IV", c: "oklch(0.72 0.13 135)", t: "1:56" },
  {
    sym: "C",
    ext: "maj7",
    rn: "I",
    c: "oklch(0.78 0.14 82)",
    t: "2:12",
    now: true,
  },
];

export const MOCK_KEYS: MockKey[] = [
  { sym: "C major", rel: "I", angle: -Math.PI / 2 },
  { sym: "G major", rel: "IV", angle: -Math.PI / 2 + (Math.PI * 2) / 6 },
  { sym: "A minor", rel: "III", angle: -Math.PI / 2 + ((Math.PI * 2) * 2) / 6 },
  { sym: "D dorian", rel: "VII", angle: -Math.PI / 2 + ((Math.PI * 2) * 3) / 6 },
  { sym: "E phrygian", rel: "VI", angle: -Math.PI / 2 + ((Math.PI * 2) * 4) / 6 },
  { sym: "F lydian", rel: "V", angle: -Math.PI / 2 + ((Math.PI * 2) * 5) / 6 },
];

export function suggestionAngles(): { angle: number; color: string; weight: number }[] {
  return MOCK_SUGGESTIONS.map((s) => ({
    angle: s.angle,
    color: s.c,
    weight: s.w,
  }));
}
