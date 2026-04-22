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

type ViewState = "idle" | "detected" | "progression";

const SUGGESTION_RADIAL = 2.05;

export function ComposerView() {
  const [view, setView] = useState<ViewState>("detected");
  const [engine, setEngine] = useState<ToroidEngine | null>(null);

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
    <div className="fixed inset-0 overflow-hidden">
      <Toroid
        currentColor={currentColor}
        suggestions={suggestions}
        progression={progression}
        style="dotted"
        particleCount={900}
        onEngine={onEngine}
      />

      <main className="pointer-events-none relative z-10 flex h-full items-center justify-center">
        {view === "idle" ? <IdleCenter /> : <ChordCenter />}
      </main>

      {view !== "idle" && <SuggestionsRing engine={engine} />}
      {view === "progression" && <ProgressionRibbon />}
      <ViewSwitcher view={view} onChange={setView} />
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
          fontSize: "clamp(120px, 14vw, 220px)",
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
    return () => {
      window.removeEventListener("resize", onResize);
      clearTimeout(t);
      setVisible(false);
    };
  }, [engine]);

  if (!engine || positions.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20">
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
          fontSize: "28px",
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

function ProgressionRibbon() {
  const nodes = MOCK_PROGRESSION;
  const last = nodes[nodes.length - 1];
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-20"
      style={{
        padding: "24px 32px 22px",
        background:
          "linear-gradient(to top, rgba(5,5,6,0.7), transparent)",
      }}
    >
      <div
        className="mb-3 flex justify-between font-mono uppercase text-[color:var(--fg-faint)]"
        style={{ fontSize: "10px", letterSpacing: "0.4em" }}
      >
        <span>Progression · Session path</span>
        <span className="text-[color:var(--fg-dim)]">
          {nodes.length} chords · {last.t}
        </span>
      </div>
      <div
        className="flex items-center overflow-x-auto pb-1.5"
        style={{ scrollbarWidth: "none" }}
      >
        {nodes.map((n, i) => {
          const rgb = oklchToRgbApprox(n.c);
          const isNow = !!n.now;
          return (
            <div
              key={i}
              className="relative flex flex-col items-center"
              style={{ minWidth: "82px", padding: "0 6px" }}
            >
              <div
                className="mb-2.5 rounded-full"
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
                className="mt-1.5 font-mono uppercase text-[color:var(--fg-faint)]"
                style={{ fontSize: "8px", letterSpacing: "0.25em" }}
              >
                {n.rn} · {n.t}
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
    </div>
  );
}

function ViewSwitcher({
  view,
  onChange,
}: {
  view: ViewState;
  onChange: (v: ViewState) => void;
}) {
  const options: ViewState[] = ["idle", "detected", "progression"];
  return (
    <div
      className="fixed right-6 top-20 z-40 flex border border-[color:var(--fg-faint)]"
      style={{
        background: "rgba(10,10,11,0.9)",
        backdropFilter: "blur(8px)",
      }}
    >
      {options.map((v) => (
        <button
          key={v}
          onClick={() => onChange(v)}
          className="font-mono uppercase transition-colors"
          style={{
            fontSize: "9px",
            letterSpacing: "0.3em",
            padding: "10px 14px",
            color: view === v ? "var(--fg)" : "var(--fg-faint)",
            background:
              view === v ? "rgba(232,217,176,0.08)" : "transparent",
            border: "none",
            cursor: "pointer",
          }}
        >
          {v === "progression" ? "With path" : v}
        </button>
      ))}
    </div>
  );
}
