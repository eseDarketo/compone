"use client";

import { useEffect, useRef } from "react";
import type { ToroidStyle } from "@/lib/types";
import { Toroid as ToroidEngine, type SuggestionColor } from "@/lib/toroid";

type Props = {
  currentColor: string | null;
  suggestions: SuggestionColor[];
  progression: string[];
  style: ToroidStyle;
  particleCount: number;
  innerSpeed: number;
  outerSpeed: number;
  onEngine?: (engine: ToroidEngine | null) => void;
};

export function Toroid({
  currentColor,
  suggestions,
  progression,
  style,
  particleCount,
  innerSpeed,
  outerSpeed,
  onEngine,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ToroidEngine | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new ToroidEngine(canvas);
    engineRef.current = engine;
    engine.start();
    onEngine?.(engine);
    return () => {
      engine.destroy();
      engineRef.current = null;
      onEngine?.(null);
    };
  }, [onEngine]);

  useEffect(() => {
    engineRef.current?.setCurrent(currentColor);
  }, [currentColor]);

  useEffect(() => {
    engineRef.current?.setSuggestions(suggestions);
  }, [suggestions]);

  useEffect(() => {
    engineRef.current?.setProgression(progression);
  }, [progression]);

  useEffect(() => {
    engineRef.current?.setStyle(style);
  }, [style]);

  useEffect(() => {
    engineRef.current?.setCount(particleCount);
  }, [particleCount]);

  useEffect(() => {
    engineRef.current?.setInnerSpeed(innerSpeed);
  }, [innerSpeed]);

  useEffect(() => {
    engineRef.current?.setOuterSpeed(outerSpeed);
  }, [outerSpeed]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0"
      style={{ zIndex: 1 }}
      aria-hidden
    />
  );
}
