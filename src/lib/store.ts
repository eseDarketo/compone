import { create } from "zustand";
import type {
  Chord,
  ChordColor,
  MusicalKey,
  Progression,
  Suggestion,
  UiState,
} from "./types";

type MicState = {
  enabled: boolean;
  level: number;
  detecting: boolean;
};

type CurrentState = {
  chord: Chord | null;
  color: ChordColor | null;
  confidence: number;
  detectedAt: number | null;
};

type AppState = {
  mic: MicState;
  current: CurrentState;
  keys: MusicalKey[];
  suggestions: Suggestion[];
  progression: Progression;
  ui: UiState;
};

type AppActions = {
  setMicEnabled: (enabled: boolean) => void;
  setMicLevel: (level: number) => void;
  setCurrent: (current: CurrentState) => void;
  setKeys: (keys: MusicalKey[]) => void;
  setSuggestions: (suggestions: Suggestion[]) => void;
  setUi: (patch: Partial<UiState>) => void;
};

const initialUi: UiState = {
  density: "spacious",
  accent: "ochre",
  particleCount: 900,
  showProgression: true,
  keyDisplay: "orbital",
  toroidStyle: "dotted",
};

const initialProgression: Progression = {
  nodes: [],
  sessionId:
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `session-${Date.now()}`,
};

export const useAppStore = create<AppState & AppActions>((set) => ({
  mic: { enabled: false, level: 0, detecting: false },
  current: { chord: null, color: null, confidence: 0, detectedAt: null },
  keys: [],
  suggestions: [],
  progression: initialProgression,
  ui: initialUi,

  setMicEnabled: (enabled) =>
    set((s) => ({ mic: { ...s.mic, enabled } })),
  setMicLevel: (level) =>
    set((s) => ({ mic: { ...s.mic, level } })),
  setCurrent: (current) => set({ current }),
  setKeys: (keys) => set({ keys }),
  setSuggestions: (suggestions) => set({ suggestions }),
  setUi: (patch) => set((s) => ({ ui: { ...s.ui, ...patch } })),
}));
