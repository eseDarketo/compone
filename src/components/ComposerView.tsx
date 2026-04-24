"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Toroid } from "./Toroid";
import {
  MOCK_CURRENT_CHORD,
  MOCK_PROGRESSION,
  MOCK_SUGGESTIONS,
  suggestionAngles,
} from "@/lib/mock";
import { oklchToRgbApprox } from "@/lib/color";
import type { Toroid as ToroidEngine } from "@/lib/toroid";
import type { ToroidStyle } from "@/lib/types";

type ViewState = "idle" | "detected" | "progression";

const SUGGESTION_RADIAL = 1.5;

const STYLE_OPTIONS: { value: ToroidStyle; label: string }[] = [
  { value: "dotted", label: "Dot" },
  { value: "rings", label: "Ring" },
  { value: "threads", label: "Thread" },
  { value: "stars", label: "Star" },
];

export function ComposerView() {
  const [view, setView] = useState<ViewState>("detected");
  const [engine, setEngine] = useState<ToroidEngine | null>(null);
  const [style, setStyle] = useState<ToroidStyle>("dotted");
  const [particleCount, setParticleCount] = useState(900);
  const [innerSpeed, setInnerSpeed] = useState(0.35);
  const [outerSpeed, setOuterSpeed] = useState(1.0);

  const onEngine = useCallback(
    (e: ToroidEngine | null) => setEngine(e),
    [],
  );

  const suggestions = useMemo(
    () => (view === "idle" ? [] : suggestionAngles()),
    [view],
  );
  const progression = useMemo(
    () => (view === "progression" ? MOCK_PROGRESSION.map((p) => p.c) : []),
    [view],
  );
  const currentColor = view === "idle" ? null : MOCK_CURRENT_CHORD.color;

  return (
    <div className="fixed inset-0 flex overflow-hidden">
      {view === "progression" && <ProgressionColumn />}

      <div className="relative flex-1 min-w-0">
        <Toroid
          currentColor={currentColor}
          suggestions={suggestions}
          progression={progression}
          style={style}
          particleCount={particleCount}
          innerSpeed={innerSpeed}
          outerSpeed={outerSpeed}
          onEngine={onEngine}
        />

        <main className="pointer-events-none relative z-10 flex h-full items-center justify-center">
          {view === "idle" ? <IdleCenter /> : <ChordCenter />}
        </main>

        {view !== "idle" && <SuggestionsRing engine={engine} />}
      </div>

      <ControlPanel
        view={view}
        onView={setView}
        style={style}
        onStyle={setStyle}
        particleCount={particleCount}
        onParticleCount={setParticleCount}
        innerSpeed={innerSpeed}
        onInnerSpeed={setInnerSpeed}
        outerSpeed={outerSpeed}
        onOuterSpeed={setOuterSpeed}
      />
    </div>
  );
}

function IdleCenter() {
  return (
    <div className="relative text-center">
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[120px] w-[120px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[color:var(--fg-faint)]"
        style={{ animation: "pulse 3.5s ease-in-out infinite" }}
      />
      <p
        className="relative font-serif italic text-[color:var(--fg-dim)]"
        style={{ fontSize: "clamp(32px, 3.2vw, 48px)", lineHeight: 1.25 }}
      >
        Listening.
      </p>
      <p
        className="relative mt-7 font-mono uppercase text-[color:var(--fg-faint)]"
        style={{ fontSize: "10px", letterSpacing: "0.4em" }}
      >
        Play something. Anything.
      </p>
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.5; transform: translate(-50%,-50%) scale(1); }
          50% { opacity: 0.15; transform: translate(-50%,-50%) scale(1.35); }
        }
      `}</style>
    </div>
  );
}

function ChordCenter() {
  return (
    <div className="text-center">
      <div
        className="font-serif font-light text-[color:var(--fg)]"
        style={{
          fontSize: "clamp(80px, 10vw, 140px)",
          lineHeight: 0.9,
          letterSpacing: "-0.02em",
          textShadow: "0 0 60px rgba(232,217,176,0.18)",
        }}
      >
        {MOCK_CURRENT_CHORD.sym}
        <span
          className="italic text-[color:var(--fg-dim)]"
          style={{
            fontSize: "0.38em",
            verticalAlign: "super",
            marginLeft: "2px",
            letterSpacing: 0,
          }}
        >
          {MOCK_CURRENT_CHORD.ext}
        </span>
      </div>
      <div
        className="mt-5 font-mono uppercase text-[color:var(--fg-faint)]"
        style={{ fontSize: "10px", letterSpacing: "0.4em" }}
      >
        {MOCK_CURRENT_CHORD.quality}
      </div>
      <div
        className="mt-2.5 font-mono text-[color:var(--fg-dim)]"
        style={{ fontSize: "11px", letterSpacing: "0.25em" }}
      >
        {MOCK_CURRENT_CHORD.notes.map((n, i) => (
          <span key={i}>
            {n}
            {i < MOCK_CURRENT_CHORD.notes.length - 1 && (
              <span
                className="text-[color:var(--fg-faint)]"
                style={{ margin: "0 10px" }}
              >
                ·
              </span>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}

function SuggestionsRing({ engine }: { engine: ToroidEngine | null }) {
  const [positions, setPositions] = useState<{ sx: number; sy: number }[]>([]);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!engine) return;
    const update = () => {
      const angles = suggestionAngles();
      setPositions(angles.map((s) => engine.anchorAt(s.angle, SUGGESTION_RADIAL)));
    };
    update();
    const onResize = () => requestAnimationFrame(update);
    window.addEventListener("resize", onResize);
    const t = setTimeout(() => setVisible(true), 50);
    // Re-anchor periodically — covers parent-driven resizes (sidebars toggling) that
    // don't fire window resize.
    const interval = setInterval(update, 250);
    return () => {
      window.removeEventListener("resize", onResize);
      clearTimeout(t);
      clearInterval(interval);
      setVisible(false);
    };
  }, [engine]);

  if (!engine || positions.length === 0) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {MOCK_SUGGESTIONS.map((s, i) => {
        const p = positions[i];
        if (!p) return null;
        return (
          <SuggestionLabel
            key={`${s.sym}-${s.ext}-${i}`}
            s={s}
            pos={p}
            visible={visible}
          />
        );
      })}
    </div>
  );
}

function SuggestionLabel({
  s,
  pos,
  visible,
}: {
  s: (typeof MOCK_SUGGESTIONS)[number];
  pos: { sx: number; sy: number };
  visible: boolean;
}) {
  const rgb = oklchToRgbApprox(s.c);
  return (
    <div
      className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer text-center"
      style={{
        left: pos.sx,
        top: pos.sy,
        opacity: visible ? 1 : 0,
        transition: "opacity 0.7s ease, transform 0.2s ease",
      }}
      onMouseEnter={(e) =>
        (e.currentTarget.style.transform =
          "translate(-50%, -50%) scale(1.08)")
      }
      onMouseLeave={(e) =>
        (e.currentTarget.style.transform = "translate(-50%, -50%)")
      }
    >
      <div
        className="mx-auto mb-2.5 rounded-full"
        style={{
          width: "6px",
          height: "6px",
          background: `rgb(${rgb})`,
          boxShadow: `0 0 12px rgb(${rgb})`,
        }}
      />
      <div
        className="font-serif font-light text-[color:var(--fg)]"
        style={{
          fontSize: "26px",
          letterSpacing: "-0.01em",
          lineHeight: 1,
        }}
      >
        {s.sym}
        {s.ext && (
          <span
            className="italic text-[color:var(--fg-dim)]"
            style={{
              fontSize: "0.55em",
              verticalAlign: "super",
              marginLeft: "1px",
            }}
          >
            {s.ext}
          </span>
        )}
      </div>
      <div
        className="mt-2 font-mono uppercase text-[color:var(--fg-faint)]"
        style={{ fontSize: "9px", letterSpacing: "0.3em" }}
      >
        {s.rn}
      </div>
      <div
        className="relative mx-auto mt-2.5"
        style={{ width: "32px", height: "1px", background: "var(--fg-faint)" }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            height: "100%",
            width: `${s.w * 100}%`,
            background: `rgb(${rgb})`,
            boxShadow: `0 0 4px rgb(${rgb})`,
          }}
        />
      </div>
    </div>
  );
}

function ProgressionColumn() {
  const nodes = MOCK_PROGRESSION;
  const last = nodes[nodes.length - 1];
  return (
    <aside
      className="relative z-30 flex h-full flex-col border-r border-[color:var(--fg-faint)] overflow-x-visible"
      style={{
        width: "200px",
        background: "rgba(10,10,11,0.78)",
        backdropFilter: "blur(8px)",
        padding: "20px 18px 22px",
      }}
    >
      <div
        className="mb-1 font-mono uppercase text-[color:var(--fg-faint)]"
        style={{ fontSize: "10px", letterSpacing: "0.4em" }}
      >
        Progression
      </div>
      <div
        className="mb-5 font-mono text-[color:var(--fg-dim)]"
        style={{ fontSize: "9px", letterSpacing: "0.25em" }}
      >
        {nodes.length} chords · {last.t}
      </div>

      <div
        className="flex-1 space-y-3 overflow-visible"
        style={{ scrollbarWidth: "none" }}
      >
        {nodes.map((n, i) => {
          const rgb = oklchToRgbApprox(n.c);
          const isNow = !!n.now;
          return (
            <div
              key={i}
              className="flex items-center gap-3"
              style={{ opacity: isNow ? 1 : 0.85 }}
            >
              <div
                className="shrink-0 rounded-full"
                style={{
                  width: "8px",
                  height: "8px",
                  background: `rgb(${rgb})`,
                  boxShadow: `0 0 10px rgb(${rgb})`,
                  animation: isNow
                    ? "nodepulse 1.4s ease-in-out infinite"
                    : undefined,
                }}
              />
              <div className="min-w-0 flex-1">
                <div
                  className="font-serif font-light text-[color:var(--fg)]"
                  style={{ fontSize: "20px", lineHeight: 1 }}
                >
                  {n.sym}
                  {n.ext && (
                    <span
                      className="italic text-[color:var(--fg-dim)]"
                      style={{ fontSize: "0.55em", verticalAlign: "super" }}
                    >
                      {n.ext}
                    </span>
                  )}
                </div>
                <div
                  className="mt-1 font-mono uppercase text-[color:var(--fg-faint)]"
                  style={{ fontSize: "8px", letterSpacing: "0.25em" }}
                >
                  {n.rn} · {n.t}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <style>{`
        @keyframes nodepulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.35); }
        }
      `}</style>
    </aside>
  );
}

function ControlPanel({
  view,
  onView,
  style,
  onStyle,
  particleCount,
  onParticleCount,
  innerSpeed,
  onInnerSpeed,
  outerSpeed,
  onOuterSpeed,
}: {
  view: ViewState;
  onView: (v: ViewState) => void;
  style: ToroidStyle;
  onStyle: (s: ToroidStyle) => void;
  particleCount: number;
  onParticleCount: (n: number) => void;
  innerSpeed: number;
  onInnerSpeed: (n: number) => void;
  outerSpeed: number;
  onOuterSpeed: (n: number) => void;
}) {
  return (
    <aside
      className="relative z-30 flex h-full flex-col overflow-y-auto border-l border-[color:var(--fg-faint)]"
      style={{
        width: "240px",
        background: "rgba(10,10,11,0.78)",
        backdropFilter: "blur(8px)",
        padding: "20px 18px",
        scrollbarWidth: "thin",
      }}
    >
      <Section label="View · dev">
        <ToggleGroup
          value={view}
          onChange={onView}
          options={[
            { value: "idle", label: "Idle" },
            { value: "detected", label: "Detected" },
            { value: "progression", label: "Path" },
          ]}
        />
      </Section>

      <Section label="Particles">
        <div className="space-y-4">
          <ToggleGroup
            value={style}
            onChange={onStyle}
            options={STYLE_OPTIONS}
          />
          <Slider
            label="Count"
            value={particleCount}
            min={200}
            max={3000}
            step={50}
            display={String(particleCount)}
            onChange={onParticleCount}
          />
        </div>
      </Section>

      <Section label="Speed" last>
        <div className="space-y-4">
          <Slider
            label="Inner"
            value={innerSpeed}
            min={0}
            max={2}
            step={0.05}
            display={innerSpeed.toFixed(2)}
            onChange={onInnerSpeed}
          />
          <Slider
            label="Outer"
            value={outerSpeed}
            min={0}
            max={2}
            step={0.05}
            display={outerSpeed.toFixed(2)}
            onChange={onOuterSpeed}
          />
        </div>
      </Section>
    </aside>
  );
}

function Section({
  label,
  children,
  last,
}: {
  label: string;
  children: React.ReactNode;
  last?: boolean;
}) {
  return (
    <section
      className={
        last
          ? "py-5"
          : "border-b border-[color:var(--fg-faint)]/40 py-5 first:pt-0"
      }
    >
      <div
        className="mb-3 font-mono uppercase text-[color:var(--fg-faint)]"
        style={{ fontSize: "9px", letterSpacing: "0.4em" }}
      >
        {label}
      </div>
      {children}
    </section>
  );
}

function ToggleGroup<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div className="flex border border-[color:var(--fg-faint)]">
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className="flex-1 font-mono uppercase transition-colors"
            style={{
              fontSize: "9px",
              letterSpacing: "0.2em",
              padding: "8px 6px",
              background: active ? "rgba(232,217,176,0.08)" : "transparent",
              color: active ? "var(--fg)" : "var(--fg-faint)",
              border: "none",
              cursor: "pointer",
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (n: number) => void;
}) {
  return (
    <div>
      <div
        className="mb-2 flex justify-between font-mono uppercase text-[color:var(--fg-faint)]"
        style={{ fontSize: "9px", letterSpacing: "0.3em" }}
      >
        <span>{label}</span>
        <span
          className="text-[color:var(--fg-dim)]"
          style={{ letterSpacing: "0.1em" }}
        >
          {display}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="compone-slider w-full cursor-pointer"
      />
    </div>
  );
}
