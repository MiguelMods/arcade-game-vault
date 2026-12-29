// Claude Touch This: canvas, frame loop and keyboard for ROCAS (SPEC 04). The rules live in lib/rocas.ts
"use client";

import { useEffect, useRef } from "react";
import {
  ROCAS_HEIGHT,
  ROCAS_WIDTH,
  RocasGame as RocasEngine,
  type RocasColors,
  type RocasInput,
  type RocasStats,
} from "@/lib/rocas";

const MAX_PIXEL_RATIO = 2;

const KEY_TO_INPUT: Record<string, keyof RocasInput> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "thrust",
};

const releasedInput = (): RocasInput => ({ left: false, right: false, thrust: false });

function readColors(element: Element): RocasColors {
  const styles = getComputedStyle(element);
  const read = (name: string) => styles.getPropertyValue(name).trim();
  return {
    ship: read("--cyan"),
    rock: read("--yellow"),
    bullet: read("--magenta"),
    powerUp: read("--green"),
    flame: read("--magenta"),
  };
}

type RocasGameProps = {
  isRunning: boolean;
  /** Called only when a value changes, not on every frame. Must be stable. */
  onStatsChange: (stats: RocasStats) => void;
};

/** One match. Change its `key` to start another one. */
export function RocasGame({ isRunning, onStatsChange }: RocasGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<RocasEngine | null>(null);
  const inputRef = useRef<RocasInput>(releasedInput());

  // Match the canvas resolution to its size on screen. Resizing clears it, so draw again.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const engine = (engineRef.current ??= new RocasEngine());
    const colors = readColors(canvas);

    const observer = new ResizeObserver(() => {
      if (canvas.clientWidth === 0) return;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      canvas.width = Math.round(canvas.clientWidth * pixelRatio);
      canvas.height = Math.round(canvas.clientHeight * pixelRatio);
      ctx.setTransform(canvas.width / ROCAS_WIDTH, 0, 0, canvas.height / ROCAS_HEIGHT, 0, 0);
      engine.draw(ctx, colors);
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  // Frame loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!isRunning || !canvas || !ctx) return;
    const engine = (engineRef.current ??= new RocasEngine());
    const colors = readColors(canvas);
    let lastStats = engine.stats;
    let lastTime: number | null = null;
    let frameId = 0;

    const handleFrame = (time: number) => {
      const dt = lastTime === null ? 0 : (time - lastTime) / 1000;
      lastTime = time;
      engine.update(dt, inputRef.current);
      engine.draw(ctx, colors);
      if (engine.stats !== lastStats) {
        lastStats = engine.stats;
        onStatsChange(lastStats);
      }
      frameId = requestAnimationFrame(handleFrame);
    };

    frameId = requestAnimationFrame(handleFrame);
    return () => cancelAnimationFrame(frameId);
  }, [isRunning, onStatsChange]);

  // Take the focus on start and resume, so Space shoots instead of pressing the last button
  useEffect(() => {
    if (isRunning) canvasRef.current?.focus({ preventScroll: true });
  }, [isRunning]);

  // Keyboard, only while the match runs
  useEffect(() => {
    if (!isRunning) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Leave browser shortcuts alone, such as Alt + Left
      if (event.altKey || event.ctrlKey || event.metaKey) return;

      const inputKey = KEY_TO_INPUT[event.code];
      if (inputKey) {
        event.preventDefault();
        inputRef.current[inputKey] = true;
        return;
      }

      if (event.code !== "Space") return;
      // On a focused button, Space presses the button
      if (event.target instanceof Element && event.target.closest("button, a, input")) return;
      event.preventDefault();
      if (!event.repeat) engineRef.current?.shoot();
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      const inputKey = KEY_TO_INPUT[event.code];
      if (inputKey) inputRef.current[inputKey] = false;
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      inputRef.current = releasedInput();
    };
  }, [isRunning]);

  return (
    <canvas
      ref={canvasRef}
      className="rocas-canvas"
      role="img"
      aria-label="Partida de ROCAS"
      tabIndex={-1}
    />
  );
}
