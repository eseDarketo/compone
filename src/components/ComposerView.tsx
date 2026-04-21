"use client";

import { Toroid } from "./Toroid";

export function ComposerView() {
  return (
    <div className="fixed inset-0 overflow-hidden">
      <Toroid />
      <main className="relative z-10 flex h-full items-center justify-center">
        <div className="text-center">
          <p
            className="font-serif italic text-[var(--fg)]"
            style={{ fontSize: "clamp(32px, 3.2vw, 48px)" }}
          >
            Listening for your first chord.
          </p>
          <p
            className="mt-4 font-mono uppercase text-[var(--fg-dim)]"
            style={{ fontSize: "10px", letterSpacing: "0.4em" }}
          >
            Play something. Anything.
          </p>
        </div>
      </main>
    </div>
  );
}
