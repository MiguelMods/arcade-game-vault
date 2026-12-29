// Claude Touch This: canvas, frame loop and keyboard for ROCAS (SPEC 04). The rules live in lib/rocas.ts
"use client";

import { type ComponentProps, type PointerEvent, type Ref, type RefObject, useEffect, useImperativeHandle, useRef } from "react";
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

/** Lets the touch buttons, drawn outside the screen, control the match. */
export type RocasHandle = {
  setInput: (key: keyof RocasInput, isActive: boolean) => void;
  shoot: () => void;
};

type RocasGameProps = {
  ref?: Ref<RocasHandle>;
  isRunning: boolean;
  /** Called only when a value changes, not on every frame. Must be stable. */
  onStatsChange: (stats: RocasStats) => void;
};

/** One match. Change its `key` to start another one. */
export function RocasGame({ ref, isRunning, onStatsChange }: RocasGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<RocasEngine | null>(null);
  const inputRef = useRef<RocasInput>(releasedInput());

  useImperativeHandle(ref, () => ({
    setInput: (key, isActive) => {
      inputRef.current[key] = isActive && isRunning;
    },
    shoot: () => {
      if (isRunning) engineRef.current?.shoot();
    },
  }), [isRunning]);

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

const ARROW_ROTATION = { up: 0, right: 90, left: -90 };

/** Claude Touch This: pixel arrow, because the site fonts have no matching arrows. */
export function PixelArrow({ direction }: { direction: keyof typeof ARROW_ROTATION }) {
  return (
    <svg
      className="pixel-arrow"
      viewBox="0 0 8 8"
      style={{ transform: `rotate(${ARROW_ROTATION[direction]}deg)` }}
      aria-hidden="true"
    >
      <path d="M3 2h2v1h1v1h1v1h1v1H0V5h1V4h1V3h1z" fill="currentColor" />
    </svg>
  );
}

type RocasTouchControlsProps = {
  gameRef: RefObject<RocasHandle | null>;
  isEnabled: boolean;
};

type HoldButtonProps = Omit<ComponentProps<"button">, "ref"> & {
  gameRef: RefObject<RocasHandle | null>;
  inputKey: keyof RocasInput;
};

/** Active while the finger is down, even if it slides a bit out of the button. */
function HoldButton({ gameRef, inputKey, ...buttonProps }: HoldButtonProps) {
  const handlePress = (event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    gameRef.current?.setInput(inputKey, true);
  };
  const handleRelease = () => gameRef.current?.setInput(inputKey, false);

  return (
    <button
      {...buttonProps}
      onPointerDown={handlePress}
      onPointerUp={handleRelease}
      onPointerCancel={handleRelease}
      onLostPointerCapture={handleRelease}
    />
  );
}

/** Claude Touch This: the four buttons below the screen, shown only on touch devices. */
export function RocasTouchControls({ gameRef, isEnabled }: RocasTouchControlsProps) {
  // The keyboard has its own keys, so these buttons never take the focus
  const shared = { type: "button", tabIndex: -1, disabled: !isEnabled } as const;

  return (
    <div
      className="rocas-touch"
      onMouseDown={(event) => event.preventDefault()}
      onContextMenu={(event) => event.preventDefault()}
    >
      <HoldButton {...shared} gameRef={gameRef} inputKey="left" aria-label="Girar a la izquierda">
        <PixelArrow direction="left" />
      </HoldButton>
      <HoldButton {...shared} gameRef={gameRef} inputKey="right" aria-label="Girar a la derecha">
        <PixelArrow direction="right" />
      </HoldButton>
      <HoldButton {...shared} gameRef={gameRef} inputKey="thrust" className="action">
        PROPULSAR
      </HoldButton>
      <button {...shared} onPointerDown={() => gameRef.current?.shoot()} className="action">
        DISPARAR
      </button>
    </div>
  );
}
